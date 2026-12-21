from datetime import datetime

from services.education_matcher import compute_education_relevance
from services.location_matcher import compute_location_relevance
from services.role_matcher import compute_role_relevance
from services.skill_normalizer import normalize_skill

WEIGHT_SKILLS = 0.50
WEIGHT_ROLE = 0.20
WEIGHT_EXPERIENCE = 0.15
WEIGHT_LOCATION = 0.10
WEIGHT_EDUCATION = 0.05


def _norm_set(items):
    return {str(x).strip().lower() for x in (items or []) if str(x).strip()}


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


def _compute_experience_ratio(experience_json, min_experience_years):
    """Score candidate experience against job minimum experience (0.0 to 1.0)."""
    min_req = _parse_non_negative_float(min_experience_years)
    if min_req is None:
        return 0.5
    if min_req == 0.0:
        return 1.0

    user_years = None
    if isinstance(experience_json, dict) and "estimated_years" in experience_json:
        user_years = _parse_non_negative_float(experience_json.get("estimated_years"))

    if user_years is None:
        return 0.5
    if user_years >= min_req:
        return 1.0
    return max(0.0, min(1.0, user_years / min_req))


def compute_job_match(resume_analysis, job_analysis, job, preferred_location=None):
    """Deterministically score a resume analysis against a job analysis (0-100)."""
    user_skills_map = {
        normalize_skill(s).lower(): normalize_skill(s)
        for s in (resume_analysis.skills_json or [])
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

    # Role relevance (meaningful non-generic job title keywords against summary & normalized skills)
    role_ratio = compute_role_relevance(
        job.title,
        resume_analysis.summary,
        list(user_skills_map.values()),
    )

    # Experience match
    exp_ratio = _compute_experience_ratio(
        resume_analysis.experience_json,
        job_analysis.min_experience_years,
    )

    # Location match (Remote jobs always score 1.0)
    loc_ratio = compute_location_relevance(
        job.location,
        job.work_mode,
        preferred_location=preferred_location,
    )

    # Education match
    edu_ratio = compute_education_relevance(
        job_analysis.qualification_json,
        resume_analysis.education_json,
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
    }


def compute_and_store_match(db, JobMatch, user_id, job, resume_analysis, job_analysis, preferred_location=None):
    """Idempotently compute and persist JobMatch."""
    result = compute_job_match(resume_analysis, job_analysis, job, preferred_location=preferred_location)
    record = JobMatch.query.filter_by(
        user_id=user_id,
        job_id=job.id,
        resume_analysis_id=resume_analysis.id,
        job_analysis_id=job_analysis.id,
    ).first()
    if record is None:
        record = JobMatch(
            user_id=user_id,
            job_id=job.id,
            resume_analysis_id=resume_analysis.id,
            job_analysis_id=job_analysis.id,
        )
        db.session.add(record)

    record.score = result["score"]
    record.matched_skills_json = result["matched_skills"]
    record.missing_skills_json = result["missing_skills"]
    record.explanation_json = result["explanation"]
    record.computed_at = datetime.utcnow()
    db.session.commit()
    return record
