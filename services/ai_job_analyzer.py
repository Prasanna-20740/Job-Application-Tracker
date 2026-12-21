import re
from datetime import datetime

from services.skill_normalizer import normalize_skills

from services.education_matcher import normalize_qualification

DEFAULT_JOB_ANALYSIS_VERSION = "v1"


def _split_skills(raw_skills):
    if not raw_skills:
        return []
    return normalize_skills([part for part in re.split(r"[,;/|\n]+", str(raw_skills))])


def parse_experience_range(experience_level):
    """Extract (min_years, max_years) from HR experience_level strings."""
    if not experience_level:
        return None, None
    text = str(experience_level).strip().lower()
    if "fresher" in text:
        return 0.0, 1.0
    plus = re.search(r"(\d+(?:\.\d+)?)\s*\+", text)
    if plus:
        return float(plus.group(1)), None
    rng = re.search(r"(\d+(?:\.\d+)?)\s*(?:-|–|to)\s*(\d+(?:\.\d+)?)", text)
    if rng:
        return float(rng.group(1)), float(rng.group(2))
    single = re.search(r"(\d+(?:\.\d+)?)", text)
    if single:
        val = float(single.group(1))
        return val, val
    return None, None


def analyze_job(job):
    """Extract normalized structured requirements from an existing Job model."""
    required_skills = _split_skills(job.required_skills)
    qualifications = [
        normalize_qualification(item)
        for item in re.split(r"[,;/|\n]+", str(job.qualification or ""))
        if normalize_qualification(item)
    ]
    min_exp, max_exp = parse_experience_range(job.experience_level)

    preferred_skills = []
    desc_text = f"{job.description or ''} {job.responsibilities or ''}"
    for skill in ("Docker", "Kubernetes", "AWS", "Redis", "TypeScript", "GraphQL", "CI/CD", "Celery"):
        if (
            re.search(r"(?<!\w)" + re.escape(skill) + r"(?!\w)", desc_text, re.IGNORECASE)
            and skill.lower() not in {s.lower() for s in required_skills}
        ):
            preferred_skills.append(skill)

    return {
        "required_skills": required_skills,
        "preferred_skills": preferred_skills,
        "min_experience_years": min_exp,
        "max_experience_years": max_exp,
        "qualifications": qualifications,
    }


def analyze_and_store_job(db, JobAnalysis, job, analysis_version=DEFAULT_JOB_ANALYSIS_VERSION):
    """Idempotently store JobAnalysis without modifying the existing Job row."""
    parsed = analyze_job(job)
    record = JobAnalysis.query.filter_by(
        job_id=job.id,
        analysis_version=analysis_version,
    ).first()
    if record is None:
        record = JobAnalysis(job_id=job.id, analysis_version=analysis_version)
        db.session.add(record)

    record.required_skills_json = parsed["required_skills"]
    record.preferred_skills_json = parsed["preferred_skills"]
    record.min_experience_years = parsed["min_experience_years"]
    record.max_experience_years = parsed["max_experience_years"]
    record.qualification_json = parsed["qualifications"]
    record.status = "COMPLETED"
    record.analyzed_at = datetime.utcnow()
    db.session.commit()
    return record
