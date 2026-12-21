import hashlib
import json
import logging
import os
import re
import urllib.error
import urllib.request
from datetime import datetime

from services.education_matcher import normalize_qualification
from services.skill_normalizer import normalize_skills

logger = logging.getLogger(__name__)

DEFAULT_ANALYSIS_VERSION = "v1"

EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
PHONE_RE = re.compile(r"(?<!\w)(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}(?!\w)")

KNOWN_TECH_SKILLS = [
    "Python", "Flask", "Django", "FastAPI", "Java", "Spring Boot",
    "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Express",
    "HTML", "CSS", "Tailwind CSS", "SQL", "PostgreSQL", "MySQL", "MongoDB",
    "Redis", "Docker", "Kubernetes", "Git", "GitHub", "REST API", "GraphQL",
    "Machine Learning", "Pandas", "NumPy", "AWS", "Azure", "GCP", "Celery",
    "Playwright", "Pytest", "Linux",
]


def redact_pii(text):
    """Strip email addresses and phone numbers before sending text to an AI provider."""
    if not text:
        return ""
    cleaned = EMAIL_RE.sub("[REDACTED_EMAIL]", text)
    cleaned = PHONE_RE.sub("[REDACTED_PHONE]", cleaned)
    return cleaned


def compute_resume_hash(file_path):
    """Compute SHA-256 hex digest of a resume file."""
    sha256 = hashlib.sha256()
    with open(file_path, "rb") as f:
        for chunk in iter(lambda: f.read(8192), b""):
            sha256.update(chunk)
    return sha256.hexdigest()


def resolve_user_resume_path(user_id, explicit_resume_path, upload_folder):
    """Validate an explicit user-owned resume path without guessing from JobApplication."""
    if not explicit_resume_path:
        raise ValueError("An explicit user-owned resume_path is required for analysis.")
    normalized = os.path.normpath(str(explicit_resume_path).strip()).replace("\\", "/")
    expected_prefix = f"uploads/u{int(user_id)}_"
    if not normalized.startswith(expected_prefix) or "/" in normalized[len("uploads/"):]:
        raise PermissionError("Resume path does not belong to the authenticated user.")
    abs_path = os.path.join(upload_folder, os.path.basename(normalized))
    if not os.path.isfile(abs_path):
        raise FileNotFoundError("Resume file not found in upload storage.")
    return normalized, abs_path


def _normalize_str_list(value):
    return normalize_skills(value)


def _normalize_education_list(value):
    if not isinstance(value, list):
        return []
    seen = set()
    result = []
    for item in value:
        canonical = normalize_qualification(item)
        if canonical and canonical not in seen:
            seen.add(canonical)
            result.append(canonical)
    return result


def _fallback_extract(text):
    """Deterministic keyword-based fallback when OPENAI_API_KEY is unset or fails."""
    found = []
    for skill in KNOWN_TECH_SKILLS:
        pattern = r"(?<!\w)" + re.escape(skill) + r"(?!\w)"
        if re.search(pattern, text or "", re.IGNORECASE):
            found.append(skill)

    years = 0.0
    exp_match = re.search(r"(\d+(?:\.\d+)?)\s*\+?\s*years?", text or "", re.IGNORECASE)
    if exp_match:
        try:
            years = float(exp_match.group(1))
        except ValueError:
            years = 0.0

    education = []
    for degree in ("PhD", "M.Tech", "M.Sc", "MCA", "MBA", "B.Tech", "B.E", "B.Sc", "BCA", "Bachelor", "Master"):
        if re.search(r"(?<!\w)" + re.escape(degree) + r"(?!\w)", text or "", re.IGNORECASE):
            education.append(degree)

    return {
        "technical_skills": found,
        "soft_skills": [],
        "education": education,
        "experience": {"estimated_years": years, "highlights": []},
        "certifications": [],
        "summary": "",
        "provider": "fallback",
    }


def analyze_resume_text(text, api_key=None, model=None, timeout=20):
    """Analyze resume text via OpenAI if configured, else deterministic fallback."""
    redacted = redact_pii(text)
    key = api_key if api_key is not None else os.getenv("OPENAI_API_KEY", "").strip()
    if not key:
        return _fallback_extract(redacted)

    model_name = model or os.getenv("OPENAI_MODEL", "gpt-4o-mini")
    payload = {
        "model": model_name,
        "response_format": {"type": "json_object"},
        "temperature": 0,
        "messages": [
            {
                "role": "system",
                "content": (
                    "Extract factual resume details only. Do not invent skills, qualifications, or experience. "
                    "Return JSON with keys: technical_skills (string[]), soft_skills (string[]), "
                    "education (string[]), experience ({estimated_years: number, highlights: string[]}), "
                    "certifications (string[]), summary (string)."
                ),
            },
            {"role": "user", "content": redacted[:12000]},
        ],
    }

    req = urllib.request.Request(
        "https://api.openai.com/v1/chat/completions",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )

    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            body = json.loads(resp.read().decode("utf-8"))
        content = body["choices"][0]["message"]["content"]
        parsed = json.loads(content)
        exp = parsed.get("experience") if isinstance(parsed.get("experience"), dict) else {}
        return {
            "technical_skills": _normalize_str_list(parsed.get("technical_skills")),
            "soft_skills": _normalize_str_list(parsed.get("soft_skills")),
            "education": _normalize_education_list(parsed.get("education")),
            "experience": {
                "estimated_years": float(exp.get("estimated_years") or 0.0),
                "highlights": _normalize_str_list(exp.get("highlights")),
            },
            "certifications": _normalize_str_list(parsed.get("certifications")),
            "summary": str(parsed.get("summary") or "").strip(),
            "provider": "openai",
        }
    except (urllib.error.HTTPError, urllib.error.URLError, TimeoutError, KeyError, ValueError, json.JSONDecodeError) as exc:
        logger.warning("AI resume analysis failed (%s); falling back to deterministic parser", type(exc).__name__)
        return _fallback_extract(redacted)


def analyze_and_store_resume(
    db,
    UserResumeAnalysis,
    user_id,
    resume_path,
    resume_hash,
    resume_text,
    analysis_version=DEFAULT_ANALYSIS_VERSION,
):
    """Idempotently analyze and store UserResumeAnalysis respecting uniqueness constraint."""
    existing = UserResumeAnalysis.query.filter_by(
        user_id=user_id,
        resume_hash=resume_hash,
        analysis_version=analysis_version,
    ).first()
    if existing and existing.status == "COMPLETED":
        return existing

    record = existing or UserResumeAnalysis(
        user_id=user_id,
        resume_path=resume_path,
        resume_hash=resume_hash,
        analysis_version=analysis_version,
        status="PROCESSING",
    )
    record.status = "PROCESSING"
    record.error_message = None
    db.session.add(record)
    db.session.flush()

    try:
        result = analyze_resume_text(resume_text)
        record.skills_json = result["technical_skills"] + result["soft_skills"]
        record.education_json = result["education"]
        record.experience_json = result["experience"]
        record.certifications_json = result["certifications"]
        record.summary = result["summary"] or None
        record.status = "COMPLETED"
        record.analyzed_at = datetime.utcnow()
        db.session.commit()
        return record
    except Exception as exc:
        db.session.rollback()
        record.status = "FAILED"
        record.error_message = str(exc)
        db.session.add(record)
        db.session.commit()
        raise
