import hashlib
import json
from datetime import datetime

from services.education_matcher import compute_education_relevance, normalize_qualification
from services.location_matcher import compute_location_relevance, normalize_location
from services.role_matcher import compute_role_relevance
from services.skill_normalizer import normalize_skill

WEIGHT_SKILLS = 0.50
WEIGHT_ROLE = 0.20
WEIGHT_EXPERIENCE = 0.15
WEIGHT_LOCATION = 0.10
WEIGHT_EDUCATION = 0.05


def _parse_non_negative_float(value):
    """Return a finite non-negative float, or None if missing/invalid/negative."""
    if value is None or isinstance(value, bool):
        return None
    try:
        parsed = float(value)
    except (TypeError, ValueError):
        return None
    if parsed < 0 or parsed != parsed or parsed == float("inf"):
        return None
    return parsed


def _dedupe_normalized_strings(items, normalizer=None):
    seen = set()
    result = []
    for item in items or []:
        raw = str(item).strip() if item is not None else ""
        if not raw:
            continue
        cleaned = normalizer(raw) if normalizer else raw
        cleaned = str(cleaned).strip() if cleaned else ""
        if not cleaned:
            continue
        key = cleaned.lower()
        if key not in seen:
            seen.add(key)
            result.append(cleaned)
    return result


def _as_list(value):
    if value is None or isinstance(value, bool):
        return []
    if isinstance(value, str):
        stripped = value.strip()
        return [stripped] if stripped else []
    if isinstance(value, (list, tuple, set)):
        return list(value)
    return []


def build_candidate_profile(resume_analysis=None, professional_profile=None, preferred_location=None):
    """Build a normalized unified candidate dict from manual profile and/or resume analysis."""
    if resume_analysis is None and professional_profile is None:
        raise ValueError("At least one of resume_analysis or professional_profile is required.")

    # Skills: merge manual + resume technical skills, deduplicated after normalization
    raw_skills = []
    if professional_profile is not None:
        raw_skills.extend(_as_list(getattr(professional_profile, "technical_skills", None)))
    if resume_analysis is not None:
        raw_skills.extend(_as_list(getattr(resume_analysis, "skills_json", None)))
    skills = _dedupe_normalized_strings(raw_skills, normalizer=normalize_skill)

    # Education: combine manual degree/department with resume education without duplicates
    raw_education = []
    if professional_profile is not None:
        degree = (getattr(professional_profile, "degree", None) or "").strip()
        department = (getattr(professional_profile, "department", None) or "").strip()
        if degree and department:
            raw_education.append(f"{degree} in {department}")
        elif degree:
            raw_education.append(degree)
    if resume_analysis is not None:
        raw_education.extend(_as_list(getattr(resume_analysis, "education_json", None)))
    education = _dedupe_normalized_strings(raw_education, normalizer=normalize_qualification)

    # Certifications: from resume analysis
    raw_certs = []
    if resume_analysis is not None:
        raw_certs.extend(_as_list(getattr(resume_analysis, "certifications_json", None)))
    certifications = _dedupe_normalized_strings(raw_certs)

    # Experience years: prefer explicit manual profile value; missing stays None (never 0)
    experience_years = None
    if professional_profile is not None:
        experience_years = _parse_non_negative_float(getattr(professional_profile, "experience_years", None))
    if experience_years is None and resume_analysis is not None:
        exp_data = getattr(resume_analysis, "experience_json", None)
        if isinstance(exp_data, dict) and "estimated_years" in exp_data:
            experience_years = _parse_non_negative_float(exp_data.get("estimated_years"))

    # Role / summary context: prefer explicit manual preferred_role combined with resume summary
    preferred_role = ""
    if professional_profile is not None:
        preferred_role = (getattr(professional_profile, "preferred_role", None) or "").strip()
    resume_summary = ""
    if resume_analysis is not None:
        resume_summary = (getattr(resume_analysis, "summary", None) or "").strip()
    summary = " ".join(part for part in (preferred_role, resume_summary) if part).strip()

    # Location preference: prefer explicit manual profile preference over fallback argument
    pref_loc_raw = []
    if professional_profile is not None:
        pref_loc_raw = _as_list(getattr(professional_profile, "preferred_location", None))
    if not pref_loc_raw and preferred_location is not None:
        pref_loc_raw = _as_list(preferred_location)
    preferred_locations = _dedupe_normalized_strings(pref_loc_raw, normalizer=normalize_location)

    # Work mode preference: from manual profile
    work_modes = []
    if professional_profile is not None:
        work_modes = _dedupe_normalized_strings(
            _as_list(getattr(professional_profile, "work_mode", None)),
            normalizer=lambda v: v.lower(),
        )

    return {
        "skills": skills,
        "education": education,
        "certifications": certifications,
        "experience_years": experience_years,
        "preferred_role": preferred_role,
        "summary": summary,
        "preferred_locations": preferred_locations,
        "work_modes": work_modes,
        "resume_analysis_id": getattr(resume_analysis, "id", None) if resume_analysis is not None else None,
        "professional_profile_id": getattr(professional_profile, "id", None) if professional_profile is not None else None,
    }


def generate_candidate_version(candidate_data):
    """Return a deterministic SHA-256 hex digest for normalized candidate data."""
    fingerprint_payload = {
        "skills": sorted(s.lower() for s in (candidate_data.get("skills") or [])),
        "education": sorted(e.lower() for e in (candidate_data.get("education") or [])),
        "certifications": sorted(c.lower() for c in (candidate_data.get("certifications") or [])),
        "experience_years": candidate_data.get("experience_years"),
        "preferred_role": (candidate_data.get("preferred_role") or "").strip().lower(),
        "preferred_locations": sorted(loc.lower() for loc in (candidate_data.get("preferred_locations") or [])),
        "work_modes": sorted(wm.lower() for wm in (candidate_data.get("work_modes") or [])),
        "summary": (candidate_data.get("summary") or "").strip().lower(),
    }
    canonical = json.dumps(fingerprint_payload, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(canonical.encode("utf-8")).hexdigest()


def _compute_experience_ratio(experience_years, min_experience_years):
    """Score candidate experience against job minimum experience (0.0 to 1.0)."""
    min_req = _parse_non_negative_float(min_experience_years)
    if min_req is None:
        return 0.5
    if min_req == 0.0:
        return 1.0

    user_years = _parse_non_negative_float(experience_years)
    if user_years is None:
        return 0.5
    if user_years >= min_req:
        return 1.0
    return max(0.0, min(1.0, user_years / min_req))


def compute_job_match_for_candidate(candidate_data, job_analysis, job, preferred_location=None):
    """Deterministically score unified candidate data against a job analysis (0-100)."""
    user_skills_map = {
        normalize_skill(s).lower(): normalize_skill(s)
        for s in (candidate_data.get("skills") or [])
        if normalize_skill(s)
    }
    req_skills = [str(s).strip() for s in (job_analysis.required_skills_json or []) if str(s).strip()]

    matched_skills = []
    missing_skills = []
    for skill in req_skills:
        if normalize_skill(skill).lower() in user_skills_map:
            matched_skills.append(skill)
        else:
            missing_skills.append(skill)

    skills_ratio = (len(matched_skills) / len(req_skills)) if req_skills else 1.0

    role_ratio = compute_role_relevance(
        job.title,
        candidate_data.get("summary", ""),
        list(user_skills_map.values()),
    )

    exp_ratio = _compute_experience_ratio(
        candidate_data.get("experience_years"),
        job_analysis.min_experience_years,
    )

    pref_locations = candidate_data.get("preferred_locations") or preferred_location
    loc_ratio = compute_location_relevance(
        job.location,
        job.work_mode,
        preferred_location=pref_locations,
    )

    edu_ratio = compute_education_relevance(
        job_analysis.qualification_json,
        candidate_data.get("education") or [],
    )

    total_score = round(
        (
            skills_ratio * WEIGHT_SKILLS
            + role_ratio * WEIGHT_ROLE
            + exp_ratio * WEIGHT_EXPERIENCE
            + loc_ratio * WEIGHT_LOCATION
            + edu_ratio * WEIGHT_EDUCATION
        )
        * 100,
        1,
    )

    explanation = {
        "skills_score": round(skills_ratio * 100, 1),
        "role_score": round(role_ratio * 100, 1),
        "experience_score": round(exp_ratio * 100, 1),
        "location_score": round(loc_ratio * 100, 1),
        "education_score": round(edu_ratio * 100, 1),
        "weights": {
            "skills": WEIGHT_SKILLS,
            "role": WEIGHT_ROLE,
            "experience": WEIGHT_EXPERIENCE,
            "location": WEIGHT_LOCATION,
            "education": WEIGHT_EDUCATION,
        },
    }

    return {
        "score": total_score,
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "explanation": explanation,
        "candidate_version": generate_candidate_version(candidate_data),
    }


def compute_job_match(
    resume_analysis,
    job_analysis,
    job,
    preferred_location=None,
    professional_profile=None,
):
    """Backward-compatible wrapper supporting resume-only, manual-only, or combined input."""
    candidate_data = build_candidate_profile(
        resume_analysis=resume_analysis,
        professional_profile=professional_profile,
        preferred_location=preferred_location,
    )
    return compute_job_match_for_candidate(
        candidate_data,
        job_analysis,
        job,
        preferred_location=preferred_location,
    )


def compute_and_store_match(
    db,
    JobMatch,
    user_id,
    job,
    resume_analysis=None,
    job_analysis=None,
    preferred_location=None,
    professional_profile=None,
):
    """Idempotently compute and persist JobMatch keyed by candidate_version."""
    candidate_data = build_candidate_profile(
        resume_analysis=resume_analysis,
        professional_profile=professional_profile,
        preferred_location=preferred_location,
    )
    result = compute_job_match_for_candidate(
        candidate_data,
        job_analysis,
        job,
        preferred_location=preferred_location,
    )
    candidate_version = result["candidate_version"]

    record = JobMatch.query.filter_by(
        user_id=user_id,
        job_id=job.id,
        job_analysis_id=job_analysis.id,
        candidate_version=candidate_version,
    ).first()
    if record is None:
        record = JobMatch(
            user_id=user_id,
            job_id=job.id,
            job_analysis_id=job_analysis.id,
            candidate_version=candidate_version,
            resume_analysis_id=candidate_data["resume_analysis_id"],
            professional_profile_id=candidate_data["professional_profile_id"],
        )
        db.session.add(record)
    else:
        if record.resume_analysis_id is None and candidate_data["resume_analysis_id"] is not None:
            record.resume_analysis_id = candidate_data["resume_analysis_id"]
        if record.professional_profile_id is None and candidate_data["professional_profile_id"] is not None:
            record.professional_profile_id = candidate_data["professional_profile_id"]

    record.score = result["score"]
    record.matched_skills_json = result["matched_skills"]
    record.missing_skills_json = result["missing_skills"]
    record.explanation_json = result["explanation"]
    record.computed_at = datetime.utcnow()
    db.session.commit()
    return record
