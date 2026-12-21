from datetime import date, timedelta

import pytest
from sqlalchemy.exc import IntegrityError

from app import Job, JobAnalysis, JobMatch, Role, UserResumeAnalysis


def test_ai_models_crud_and_uniqueness(db, factories):
    user = factories["user"].create(role=Role.USER)
    hr_user = factories["user"].create(role=Role.HR, approval_status="APPROVED")
    db.session.flush()

    job = Job(
        hr_user_id=hr_user.id,
        company_name="Acme AI",
        title="Python Developer",
        description="Build APIs and ML pipelines",
        required_skills="Python, Flask, PostgreSQL",
        experience_level="1-3 years",
        employment_type="Full-time",
        work_mode="Remote",
        location="Bengaluru",
        vacancies=2,
        application_deadline=date.today() + timedelta(days=15),
        status="PUBLISHED",
    )
    db.session.add(job)
    db.session.flush()

    # 1. Create UserResumeAnalysis (nullable fields omitted)
    ra = UserResumeAnalysis(
        user_id=user.id,
        resume_path=f"uploads/u{user.id}_resume.pdf",
        resume_hash="a" * 64,
        status="COMPLETED",
        skills_json=["Python", "Flask"],
        analysis_version="v1",
    )
    db.session.add(ra)
    db.session.flush()
    assert ra.to_dict()["skills"] == ["Python", "Flask"]
    assert ra.summary is None
    assert ra.error_message is None

    # Uniqueness: (user_id, resume_hash, analysis_version)
    dup_ra = UserResumeAnalysis(
        user_id=user.id,
        resume_path=f"uploads/u{user.id}_resume_copy.pdf",
        resume_hash="a" * 64,
        status="PENDING",
        analysis_version="v1",
    )
    with pytest.raises(IntegrityError):
        with db.session.begin_nested():
            db.session.add(dup_ra)
            db.session.flush()

    # 2. Create JobAnalysis
    ja = JobAnalysis(
        job_id=job.id,
        required_skills_json=["Python", "Flask"],
        preferred_skills_json=["Docker"],
        min_experience_years=1.0,
        max_experience_years=None,
        qualification_json=["B.Tech"],
        analysis_version="v1",
        status="COMPLETED",
    )
    db.session.add(ja)
    db.session.flush()
    assert ja.to_dict()["required_skills"] == ["Python", "Flask"]
    assert ja.max_experience_years is None

    # Uniqueness: (job_id, analysis_version)
    dup_ja = JobAnalysis(
        job_id=job.id,
        analysis_version="v1",
        status="PENDING",
    )
    with pytest.raises(IntegrityError):
        with db.session.begin_nested():
            db.session.add(dup_ja)
            db.session.flush()

    # 3. Create JobMatch
    jm = JobMatch(
        user_id=user.id,
        job_id=job.id,
        resume_analysis_id=ra.id,
        job_analysis_id=ja.id,
        score=85.5,
        matched_skills_json=["Python", "Flask"],
        missing_skills_json=["PostgreSQL"],
        explanation_json={"skills_score": 0.67},
    )
    db.session.add(jm)
    db.session.flush()
    assert jm.to_dict()["score"] == 85.5

    # Uniqueness: (user_id, job_id, resume_analysis_id, job_analysis_id)
    dup_jm = JobMatch(
        user_id=user.id,
        job_id=job.id,
        resume_analysis_id=ra.id,
        job_analysis_id=ja.id,
        score=90.0,
    )
    with pytest.raises(IntegrityError):
        with db.session.begin_nested():
            db.session.add(dup_jm)
            db.session.flush()
