import os
from datetime import date, timedelta
from types import SimpleNamespace
from unittest.mock import patch

from werkzeug.security import generate_password_hash

from app import (
    ApplicationStatus,
    Job,
    JobAnalysis,
    JobApplication,
    JobMatch,
    Role,
    User,
    UserResumeAnalysis,
    db,
)

def _make_user(email, role=Role.USER, approval_status="ACTIVE"):
    user = User(
        username=email.split("@")[0],
        email=email,
        password_hash=generate_password_hash("StrongPass123!"),
        role=role,
        approval_status=approval_status,
    )
    db.session.add(user)
    db.session.flush()
    return user


def _login(client, email):
    resp = client.post("/api/auth/login", json={"email": email, "password": "StrongPass123!"})
    assert resp.status_code == 200, resp.get_json()
    return resp.get_json()["access_token"]


def _make_job(hr_id, title="Backend Engineer", status="PUBLISHED", deadline_days=10):
    job = Job(
        hr_user_id=hr_id,
        company_name="Acme AI",
        title=title,
        description="Python Flask APIs",
        required_skills="Python, Flask",
        experience_level="1-3 years",
        employment_type="Full-time",
        work_mode="Remote",
        location="Bengaluru",
        vacancies=2,
        application_deadline=date.today() + timedelta(days=deadline_days),
        status=status,
    )
    db.session.add(job)
    db.session.flush()
    return job


def test_ai_endpoints_auth_and_role_restrictions(client, app):
    with app.app_context():
        _make_user("ai_hr@example.com", Role.HR, "APPROVED")
        _make_user("ai_admin@example.com", Role.ADMIN, "ACTIVE")
        db.session.commit()

    anon = app.test_client()
    assert anon.get("/api/ai/resume/status").status_code == 401
    assert anon.get("/api/ai/recommended-jobs").status_code == 401
    assert anon.post("/api/ai/resume/analyze", json={}).status_code == 401

    for email in ("ai_hr@example.com", "ai_admin@example.com"):
        tok = _login(client, email)
        hdr = {"Authorization": f"Bearer {tok}"}
        assert client.get("/api/ai/resume/status", headers=hdr).status_code == 403
        assert client.get("/api/ai/recommended-jobs", headers=hdr).status_code == 403
        assert client.post("/api/ai/resume/analyze", headers=hdr, json={}).status_code == 403


def test_ai_resume_analyze_status_and_recommended_jobs(client, app):
    with app.app_context():
        u1 = _make_user("ai_u1@example.com", Role.USER, "ACTIVE")
        u2 = _make_user("ai_u2@example.com", Role.USER, "ACTIVE")
        hr = _make_user("ai_hr2@example.com", Role.HR, "APPROVED")

        os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
        u1_rel = f"uploads/u{u1.id}_mycv.pdf"
        with open(os.path.join(app.config["UPLOAD_FOLDER"], os.path.basename(u1_rel)), "wb") as f:
            f.write(b"%PDF-1.4 sample")

        pub_job = _make_job(hr.id, title="Live Job", status="PUBLISHED", deadline_days=10)
        draft_job = _make_job(hr.id, title="Draft Job", status="DRAFT", deadline_days=10)
        closed_job = _make_job(hr.id, title="Closed Job", status="CLOSED", deadline_days=10)
        expired_job = _make_job(hr.id, title="Expired Job", status="PUBLISHED", deadline_days=-2)

        ra = UserResumeAnalysis(
            user_id=u1.id,
            resume_path=u1_rel,
            resume_hash="c" * 64,
            status="COMPLETED",
            skills_json=["Python", "Flask"],
            analysis_version="v1",
        )
        db.session.add(ra)
        db.session.flush()

        from services.job_matching_service import build_candidate_profile, generate_candidate_version
        u1_cv = generate_candidate_version(build_candidate_profile(resume_analysis=ra))

        for j, score in ((pub_job, 88.0), (draft_job, 90.0), (closed_job, 85.0), (expired_job, 92.0)):
            ja = JobAnalysis(job_id=j.id, analysis_version="v1", status="COMPLETED", required_skills_json=["Python"])
            db.session.add(ja)
            db.session.flush()
            db.session.add(
                JobMatch(
                    user_id=u1.id,
                    job_id=j.id,
                    resume_analysis_id=ra.id,
                    job_analysis_id=ja.id,
                    candidate_version=u1_cv,
                    score=score,
                    matched_skills_json=["Python"],
                    missing_skills_json=[],
                    explanation_json={"skills_score": 100.0},
                )
            )
                # u1 has already applied to the published job.
        db.session.add(
            JobApplication(
                company=pub_job.company_name,
                role=pub_job.title,
                user_id=u1.id,
                job_id=pub_job.id,
                status=ApplicationStatus.APPLIED,
                applied_date=date.today(),
            )
        )

        # u2 has a separate application to another job.
        db.session.add(
            JobApplication(
                company=pub_job.company_name,
                role=pub_job.title,
                user_id=u2.id,
                job_id=pub_job.id,
                status=ApplicationStatus.APPLIED,
                applied_date=date.today(),
            )
        )

        db.session.commit()
        pub_id = pub_job.id
        u1_id = u1.id

    u1_hdr = {"Authorization": f"Bearer {_login(client, 'ai_u1@example.com')}"}
    u2_hdr = {"Authorization": f"Bearer {_login(client, 'ai_u2@example.com')}"}

    # u2 cannot analyze u1's resume or path traversal -> 403
    assert client.post("/api/ai/resume/analyze", headers=u2_hdr, json={"resume_path": u1_rel}).status_code == 403
    assert client.post("/api/ai/resume/analyze", headers=u1_hdr, json={"resume_path": f"uploads/u{u1_id}_../secret.pdf"}).status_code == 403

    # u1 queues own resume analysis (Celery .delay mocked)
    with patch("tasks.analyze_user_resume_task.delay", return_value=SimpleNamespace(id="fake-task-123")):
        res = client.post("/api/ai/resume/analyze", headers=u1_hdr, json={"resume_path": u1_rel})
        assert res.status_code == 202
        assert res.get_json()["task_id"] == "fake-task-123"

    # Status returns COMPLETED analysis
    st = client.get("/api/ai/resume/status", headers=u1_hdr)
    assert st.status_code == 200
    assert st.get_json()["status"] == "COMPLETED"

    # Recommended jobs returns ONLY active PUBLISHED job
    rec = client.get("/api/ai/recommended-jobs?page=1&per_page=10", headers=u1_hdr)
    assert rec.status_code == 200
    recommendations = rec.get_json()["recommendations"]
    assert len(recommendations) == 1

    recommendation = recommendations[0]
    assert recommendation["job"]["title"] == "Live Job"
    assert recommendation["already_applied"] is True

    # Match detail: u1 gets 200, u2 gets 404
    assert client.get(f"/api/ai/jobs/{pub_id}/match", headers=u1_hdr).status_code == 200
    assert client.get(f"/api/ai/jobs/{pub_id}/match", headers=u2_hdr).status_code == 404


def test_preferred_location_update_enqueues_match_refresh(client, app):
    with app.app_context():
        user = _make_user("pref_loc_u@example.com", Role.USER, "ACTIVE")
        ra = UserResumeAnalysis(
            user_id=user.id,
            resume_path=f"uploads/u{user.id}_cv.pdf",
            resume_hash="d" * 64,
            status="COMPLETED",
            skills_json=["Python"],
            analysis_version="v1",
        )
        db.session.add(ra)
        db.session.commit()
        user_id = user.id
        ra_id = ra.id

    hdr = {"Authorization": f"Bearer {_login(client, 'pref_loc_u@example.com')}"}

    with patch("tasks.compute_user_matches_task.delay") as mock_delay:
        resp = client.put(
            "/api/settings/profile",
            headers=hdr,
            json={
                "username": "pref_loc_u",
                "email": "pref_loc_u@example.com",
                "timezone": "Asia/Kolkata",
                "preferred_location": "Chennai, Bengaluru",
            },
        )
        assert resp.status_code == 200, resp.get_json()
        assert resp.get_json()["user"]["preferred_location"] == "Chennai, Bengaluru"
        mock_delay.assert_called_once_with(user_id, ra_id)

    # Omitting preferred_location preserves existing value and does not re-enqueue
    with patch("tasks.compute_user_matches_task.delay") as mock_delay:
        resp2 = client.put(
            "/api/settings/profile",
            headers=hdr,
            json={
                "username": "pref_loc_u",
                "email": "pref_loc_u@example.com",
                "timezone": "UTC",
            },
        )
        assert resp2.status_code == 200, resp2.get_json()
        assert resp2.get_json()["user"]["preferred_location"] == "Chennai, Bengaluru"
        mock_delay.assert_not_called()


def test_already_applied_isolation_between_users(client, app):
    with app.app_context():
        u1 = _make_user("iso_u1@example.com", Role.USER, "ACTIVE")
        u2 = _make_user("iso_u2@example.com", Role.USER, "ACTIVE")
        hr = _make_user("iso_hr@example.com", Role.HR, "APPROVED")
        job = _make_job(hr.id, title="Shared Job", status="PUBLISHED", deadline_days=10)
        ja = JobAnalysis(job_id=job.id, analysis_version="v1", status="COMPLETED", required_skills_json=["Python"])
        db.session.add(ja)
        db.session.flush()

        from services.job_matching_service import build_candidate_profile, generate_candidate_version
        for u in (u1, u2):
            ra = UserResumeAnalysis(
                user_id=u.id,
                resume_path=f"uploads/u{u.id}_cv.pdf",
                resume_hash=("e" if u.id == u1.id else "f") * 64,
                status="COMPLETED",
                skills_json=["Python"],
                analysis_version="v1",
            )
            db.session.add(ra)
            db.session.flush()
            cv = generate_candidate_version(build_candidate_profile(resume_analysis=ra))
            db.session.add(
                JobMatch(
                    user_id=u.id,
                    job_id=job.id,
                    resume_analysis_id=ra.id,
                    job_analysis_id=ja.id,
                    candidate_version=cv,
                    score=80.0,
                    matched_skills_json=["Python"],
                    missing_skills_json=[],
                    explanation_json={"skills_score": 100.0},
                )
            )

        # Only u1 applies
        db.session.add(
            JobApplication(
                company=job.company_name,
                role=job.title,
                user_id=u1.id,
                job_id=job.id,
                status=ApplicationStatus.APPLIED,
                applied_date=date.today(),
            )
        )
        db.session.commit()

    u1_hdr = {"Authorization": f"Bearer {_login(client, 'iso_u1@example.com')}"}
    u2_hdr = {"Authorization": f"Bearer {_login(client, 'iso_u2@example.com')}"}

    u1_recs = client.get("/api/ai/recommended-jobs", headers=u1_hdr).get_json()["recommendations"]
    u2_recs = client.get("/api/ai/recommended-jobs", headers=u2_hdr).get_json()["recommendations"]
    assert len(u1_recs) == 1 and u1_recs[0]["already_applied"] is True
    assert len(u2_recs) == 1 and u2_recs[0]["already_applied"] is False


def test_celery_retry_on_transient_error_only(app):
    import pytest
    from sqlalchemy.exc import OperationalError
    from tasks import analyze_job_task

    class RetryCalled(Exception):
        pass

    with app.app_context():
        # Transient OperationalError triggers self.retry()
        with patch.object(db.session, "get", side_effect=OperationalError("stmt", {}, Exception("conn lost"))):
            with patch.object(analyze_job_task, "retry", side_effect=RetryCalled("retried")) as mock_retry:
                with pytest.raises(RetryCalled):
                    analyze_job_task.run(999)
                mock_retry.assert_called_once()

        # Non-transient RuntimeError does NOT call self.retry()
        with patch.object(db.session, "get", side_effect=RuntimeError("unexpected")):
            with patch.object(analyze_job_task, "retry") as mock_retry:
                result = analyze_job_task.run(999)
                assert result["status"] == "FAILED"
                mock_retry.assert_not_called()


def test_recommended_jobs_manual_profile_only_and_outdated_version_excluded(client, app):
    from app import ProfessionalProfile
    from services.job_matching_service import build_candidate_profile, generate_candidate_version

    with app.app_context():
        user = _make_user("manual_api_u@example.com", Role.USER, "ACTIVE")
        empty_user = _make_user("empty_api_u@example.com", Role.USER, "ACTIVE")
        hr = _make_user("manual_api_hr@example.com", Role.HR, "APPROVED")
        job = _make_job(hr.id, title="React Developer", status="PUBLISHED", deadline_days=10)
        ja = JobAnalysis(job_id=job.id, analysis_version="v1", status="COMPLETED", required_skills_json=["React"])
        db.session.add(ja)

        profile = ProfessionalProfile(
            user_id=user.id,
            technical_skills=["React"],
            preferred_role="React Developer",
        )
        db.session.add(profile)
        db.session.flush()

        current_cv = generate_candidate_version(build_candidate_profile(professional_profile=profile))
        db.session.add(
            JobMatch(
                user_id=user.id,
                job_id=job.id,
                professional_profile_id=profile.id,
                resume_analysis_id=None,
                job_analysis_id=ja.id,
                candidate_version=current_cv,
                score=90.0,
                matched_skills_json=["React"],
                missing_skills_json=[],
                explanation_json={"skills_score": 100.0},
            )
        )
        # Outdated match row should never be returned
        db.session.add(
            JobMatch(
                user_id=user.id,
                job_id=job.id,
                professional_profile_id=profile.id,
                resume_analysis_id=None,
                job_analysis_id=ja.id,
                candidate_version="outdated-version-hash",
                score=10.0,
                matched_skills_json=[],
                missing_skills_json=["React"],
                explanation_json={"skills_score": 0.0},
            )
        )
        db.session.commit()
        job_id = job.id

    hdr = {"Authorization": f"Bearer {_login(client, 'manual_api_u@example.com')}"}
    empty_hdr = {"Authorization": f"Bearer {_login(client, 'empty_api_u@example.com')}"}

    # Manual-profile-only user gets current match only (not outdated row)
    res = client.get("/api/ai/recommended-jobs", headers=hdr)
    assert res.status_code == 200
    recs = res.get_json()["recommendations"]
    assert len(recs) == 1
    assert recs[0]["match"]["score"] == 90.0
    assert recs[0]["match"]["candidate_version"] == current_cv
    assert recs[0]["already_applied"] is False

    # Detail endpoint matches current candidate_version
    detail = client.get(f"/api/ai/jobs/{job_id}/match", headers=hdr)
    assert detail.status_code == 200
    assert detail.get_json()["match"]["score"] == 90.0

    # User with neither profile nor completed resume gets empty list
    empty_res = client.get("/api/ai/recommended-jobs", headers=empty_hdr)
    assert empty_res.status_code == 200
    assert empty_res.get_json()["recommendations"] == []
