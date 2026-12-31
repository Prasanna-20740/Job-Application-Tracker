from datetime import date, timedelta

from app import Job, JobMatch, ProfessionalProfile, Role, UserResumeAnalysis
from tasks import compute_user_matches_task


def _make_active_job(db, hr_id, title="Python Backend Developer", deadline_days=10, status="PUBLISHED"):
    job = Job(
        hr_user_id=hr_id,
        company_name="Acme Corp",
        title=title,
        description="Build Flask APIs",
        required_skills="Python, Flask",
        experience_level="1-3 years",
        employment_type="Full-time",
        work_mode="Remote",
        location="Chennai",
        vacancies=2,
        application_deadline=date.today() + timedelta(days=deadline_days),
        status=status,
    )
    db.session.add(job)
    db.session.flush()
    return job


def test_compute_user_matches_manual_profile_only(app, db, factories):
    user = factories["user"].create(role=Role.USER)
    hr = factories["user"].create(role=Role.HR, approval_status="APPROVED")
    db.session.flush()

    profile = ProfessionalProfile(
        user_id=user.id,
        technical_skills=["Python", "Flask"],
        degree="B.Tech",
        experience_years=2.0,
        preferred_role="Python Backend Developer",
        preferred_location=["Chennai"],
    )
    db.session.add(profile)
    job = _make_active_job(db, hr.id)
    db.session.commit()
    user_id, profile_id, job_id = user.id, profile.id, job.id

    with app.app_context():
        result = compute_user_matches_task.run(user_id)

    assert result["status"] == "COMPLETED"
    assert result["matches"] == 1
    assert result["failed"] == 0
    match = JobMatch.query.filter_by(user_id=user_id, job_id=job_id).one()
    assert match.professional_profile_id == profile_id
    assert match.resume_analysis_id is None
    assert match.candidate_version == result["candidate_version"]


def test_compute_user_matches_resume_only_and_idempotency(app, db, factories):
    user = factories["user"].create(role=Role.USER)
    hr = factories["user"].create(role=Role.HR, approval_status="APPROVED")
    db.session.flush()

    ra = UserResumeAnalysis(
        user_id=user.id,
        resume_path=f"uploads/u{user.id}_cv.pdf",
        resume_hash="1" * 64,
        status="COMPLETED",
        skills_json=["Python"],
        analysis_version="v1",
    )
    db.session.add(ra)
    job = _make_active_job(db, hr.id)
    db.session.commit()
    user_id, ra_id, job_id = user.id, ra.id, job.id

    with app.app_context():
        r1 = compute_user_matches_task.run(user_id, ra_id)
        r2 = compute_user_matches_task.run(user_id, ra_id)

    assert r1["status"] == "COMPLETED" and r1["matches"] == 1
    assert r2["candidate_version"] == r1["candidate_version"]
    matches = JobMatch.query.filter_by(user_id=user_id, job_id=job_id).all()
    assert len(matches) == 1
    assert matches[0].resume_analysis_id == ra_id
    assert matches[0].professional_profile_id is None


def test_compute_user_matches_combined_and_skips_when_empty(app, db, factories):
    u_empty = factories["user"].create(role=Role.USER)
    u_combo = factories["user"].create(role=Role.USER)
    hr = factories["user"].create(role=Role.HR, approval_status="APPROVED")
    db.session.flush()

    # Failed resume analysis should not trigger matching
    ra_failed = UserResumeAnalysis(
        user_id=u_empty.id,
        resume_path=f"uploads/u{u_empty.id}_bad.pdf",
        resume_hash="2" * 64,
        status="FAILED",
        analysis_version="v1",
    )
    db.session.add(ra_failed)

    profile = ProfessionalProfile(user_id=u_combo.id, technical_skills=["React"])
    ra_ok = UserResumeAnalysis(
        user_id=u_combo.id,
        resume_path=f"uploads/u{u_combo.id}_ok.pdf",
        resume_hash="3" * 64,
        status="COMPLETED",
        skills_json=["Python", "Flask"],
        analysis_version="v1",
    )
    db.session.add_all([profile, ra_ok])

    _make_active_job(db, hr.id, title="Job One")
    _make_active_job(db, hr.id, title="Job Two")
    _make_active_job(db, hr.id, title="Expired", deadline_days=-1)
    _make_active_job(db, hr.id, title="Draft", status="DRAFT")
    db.session.commit()
    u_empty_id, u_combo_id = u_empty.id, u_combo.id

    with app.app_context():
        skipped = compute_user_matches_task.run(u_empty_id)
        combo = compute_user_matches_task.run(u_combo_id)

    assert skipped["status"] == "SKIPPED"
    assert combo["status"] == "COMPLETED"
    assert combo["matches"] == 2
    assert JobMatch.query.filter_by(user_id=u_combo_id).count() == 2


def test_compute_user_matches_no_eligible_jobs(app, db, factories):
    user = factories["user"].create(role=Role.USER)
    db.session.flush()
    db.session.add(ProfessionalProfile(user_id=user.id, technical_skills=["Python"]))
    db.session.commit()

    with app.app_context():
        result = compute_user_matches_task.run(user.id)

    assert result["status"] == "COMPLETED"
    assert result["matches"] == 0
    assert result["failed"] == 0
