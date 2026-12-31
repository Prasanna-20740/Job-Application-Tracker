from datetime import date, timedelta
from unittest.mock import patch

from werkzeug.security import generate_password_hash

from app import Job, JobAnalysis, ProfessionalProfile, Role, User, UserResumeAnalysis, db
from tasks import match_job_for_eligible_candidates_task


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


def _job_payload(title="Python Developer", status="DRAFT", benefits="Health insurance"):
    return {
        "title": title,
        "company_name": "Acme Corp",
        "description": "Build backend APIs",
        "required_skills": "Python, Flask",
        "experience_level": "1-3 years",
        "employment_type": "Full-time",
        "work_mode": "Remote",
        "location": "Chennai",
        "vacancies": 2,
        "application_deadline": (date.today() + timedelta(days=10)).isoformat(),
        "status": status,
        "benefits": benefits,
    }


def test_hr_job_endpoints_trigger_matching_correctly(client, app):
    with app.app_context():
        _make_user("trig_hr@example.com", Role.HR, "APPROVED")
        db.session.commit()

    hdr = {"Authorization": f"Bearer {_login(client, 'trig_hr@example.com')}"}

    # 1. Draft job does NOT trigger matching
    with patch("tasks.match_job_for_eligible_candidates_task.delay") as mock_delay:
        res = client.post("/api/hr/jobs", headers=hdr, json=_job_payload(status="DRAFT"))
        assert res.status_code == 201
        draft_id = res.get_json()["job"]["id"]
        mock_delay.assert_not_called()

    # 2. Publishing draft triggers matching once; re-publishing does NOT duplicate
    with patch("tasks.match_job_for_eligible_candidates_task.delay") as mock_delay:
        pub = client.post(f"/api/hr/jobs/{draft_id}/publish", headers=hdr)
        assert pub.status_code == 200
        mock_delay.assert_called_once_with(draft_id)

    with patch("tasks.match_job_for_eligible_candidates_task.delay") as mock_delay:
        repub = client.post(f"/api/hr/jobs/{draft_id}/publish", headers=hdr)
        assert repub.status_code == 200
        mock_delay.assert_not_called()

    # 3. Updating unrelated field (benefits) does NOT trigger matching
    with patch("tasks.match_job_for_eligible_candidates_task.delay") as mock_delay:
        upd_unrel = client.put(f"/api/hr/jobs/{draft_id}", headers=hdr, json=_job_payload(benefits="Free lunch"))
        assert upd_unrel.status_code == 200
        mock_delay.assert_not_called()

    # 4. Updating relevant field (required_skills) triggers matching
    payload_rel = _job_payload(benefits="Free lunch")
    payload_rel["required_skills"] = "Python, Flask, PostgreSQL"
    with patch("tasks.match_job_for_eligible_candidates_task.delay") as mock_delay:
        upd_rel = client.put(f"/api/hr/jobs/{draft_id}", headers=hdr, json=payload_rel)
        assert upd_rel.status_code == 200
        mock_delay.assert_called_once_with(draft_id)

    # 5. Creating directly as PUBLISHED triggers matching
    with patch("tasks.match_job_for_eligible_candidates_task.delay") as mock_delay:
        res_pub = client.post("/api/hr/jobs", headers=hdr, json=_job_payload(title="Direct Live", status="PUBLISHED"))
        assert res_pub.status_code == 201
        mock_delay.assert_called_once_with(res_pub.get_json()["job"]["id"])


def test_match_job_task_dispatches_only_eligible_users(app, db, factories):
    hr = factories["user"].create(role=Role.HR, approval_status="APPROVED")
    u_manual = factories["user"].create(role=Role.USER)
    u_resume = factories["user"].create(role=Role.USER)
    u_combo = factories["user"].create(role=Role.USER)
    u_none = factories["user"].create(role=Role.USER)
    db.session.flush()

    db.session.add(ProfessionalProfile(user_id=u_manual.id, technical_skills=["Python"]))
    db.session.add(
        UserResumeAnalysis(
            user_id=u_resume.id,
            resume_path=f"uploads/u{u_resume.id}_cv.pdf",
            resume_hash="a" * 64,
            status="COMPLETED",
            skills_json=["Python"],
            analysis_version="v1",
        )
    )
    db.session.add(ProfessionalProfile(user_id=u_combo.id, technical_skills=["React"]))
    db.session.add(
        UserResumeAnalysis(
            user_id=u_combo.id,
            resume_path=f"uploads/u{u_combo.id}_cv.pdf",
            resume_hash="b" * 64,
            status="COMPLETED",
            skills_json=["Python"],
            analysis_version="v1",
        )
    )
    # HR account with a profile should still be excluded
    db.session.add(ProfessionalProfile(user_id=hr.id, technical_skills=["Python"]))

    job = Job(
        hr_user_id=hr.id,
        company_name="Acme",
        title="Backend Dev",
        description="Flask APIs",
        required_skills="Python",
        experience_level="1-3 years",
        employment_type="Full-time",
        work_mode="Remote",
        location="Chennai",
        vacancies=1,
        application_deadline=date.today() + timedelta(days=5),
        status="PUBLISHED",
    )
    db.session.add(job)
    db.session.commit()
    job_id = job.id
    u_none_id, hr_id = u_none.id, hr.id
    expected_ids = {u_manual.id, u_resume.id, u_combo.id}

    with app.app_context(), patch("tasks.compute_user_matches_task.delay") as mock_delay:
        result = match_job_for_eligible_candidates_task.run(job_id)

    assert result["status"] == "COMPLETED"
    assert result["dispatched"] == 3
    dispatched_ids = {call.args[0] for call in mock_delay.call_args_list}
    assert dispatched_ids == expected_ids
    assert u_none_id not in dispatched_ids
    assert hr_id not in dispatched_ids
    assert JobAnalysis.query.filter_by(job_id=job_id).count() == 1
