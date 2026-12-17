from datetime import datetime, timedelta, timezone

from werkzeug.security import generate_password_hash

from app import Job, JobApplication, Role, User, db


def _create_user(email, role=Role.USER, approval_status="ACTIVE"):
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


def _login(client, email, password="StrongPass123!"):
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.get_json()
    return resp.get_json()["access_token"]


def _create_job(hr_user_id, title="Backend Engineer", status="PUBLISHED", deadline_days=10, company="Acme Corp"):
    job = Job(
        hr_user_id=hr_user_id,
        company_name=company,
        title=title,
        description="Build scalable APIs and services.",
        required_skills="Python, Flask, PostgreSQL",
        experience_level="1-3 years",
        employment_type="Full-time",
        work_mode="Hybrid",
        location="Bengaluru",
        vacancies=2,
        application_deadline=(datetime.now(timezone.utc) + timedelta(days=deadline_days)).date(),
        status=status,
        published_at=datetime.now(timezone.utc) if status == "PUBLISHED" else None,
    )
    db.session.add(job)
    db.session.flush()
    return job


def test_user_can_view_published_jobs_and_excludes_others(client, app):
    with app.app_context():
        hr = _create_user("hr_openings@example.com", Role.HR, "APPROVED")
        user = _create_user("user_openings@example.com", Role.USER, "ACTIVE")
        pub = _create_job(hr.id, title="Published Role", status="PUBLISHED", deadline_days=7)
        draft = _create_job(hr.id, title="Draft Role", status="DRAFT", deadline_days=7)
        closed = _create_job(hr.id, title="Closed Role", status="CLOSED", deadline_days=7)
        archived = _create_job(hr.id, title="Archived Role", status="ARCHIVED", deadline_days=7)
        expired = _create_job(hr.id, title="Expired Role", status="PUBLISHED", deadline_days=-2)
        db.session.commit()
        pub_id, draft_id, closed_id, archived_id, expired_id = pub.id, draft.id, closed.id, archived.id, expired.id

    token = _login(client, "user_openings@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    res = client.get("/api/jobs", headers=headers)
    assert res.status_code == 200
    titles = [j["title"] for j in res.get_json()["jobs"]]
    assert "Published Role" in titles
    assert "Draft Role" not in titles
    assert "Closed Role" not in titles
    assert "Archived Role" not in titles
    assert "Expired Role" not in titles

    assert client.get(f"/api/jobs/{pub_id}", headers=headers).status_code == 200
    for hidden_id in (draft_id, closed_id, archived_id, expired_id):
        assert client.get(f"/api/jobs/{hidden_id}", headers=headers).status_code == 404


def test_user_apply_success_and_duplicate_rejected(client, app):
    with app.app_context():
        hr = _create_user("hr_apply@example.com", Role.HR, "APPROVED")
        user = _create_user("user_apply@example.com", Role.USER, "ACTIVE")
        job = _create_job(hr.id, title="Python Developer", status="PUBLISHED", deadline_days=5, company="Zoho")
        db.session.commit()
        job_id = job.id
        user_id = user.id

    token = _login(client, "user_apply@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    res = client.post(f"/api/jobs/{job_id}/apply", headers=headers)
    assert res.status_code == 201
    app_data = res.get_json()["application"]
    assert app_data["company"] == "Zoho"
    assert app_data["role"] == "Python Developer"

    dup = client.post(f"/api/jobs/{job_id}/apply", headers=headers)
    assert dup.status_code == 409

    with app.app_context():
        count = JobApplication.query.filter_by(user_id=user_id, job_id=job_id).count()
        assert count == 1


def test_closed_and_expired_jobs_reject_applications(client, app):
    with app.app_context():
        hr = _create_user("hr_reject@example.com", Role.HR, "APPROVED")
        _create_user("user_reject@example.com", Role.USER, "ACTIVE")
        closed = _create_job(hr.id, title="Closed Job", status="CLOSED", deadline_days=5)
        expired = _create_job(hr.id, title="Expired Job", status="PUBLISHED", deadline_days=-1)
        db.session.commit()
        closed_id, expired_id = closed.id, expired.id

    token = _login(client, "user_reject@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    assert client.post(f"/api/jobs/{closed_id}/apply", headers=headers).status_code == 400
    assert client.post(f"/api/jobs/{expired_id}/apply", headers=headers).status_code == 400


def test_hr_cannot_apply_and_unauthenticated_rejected(client, app):
    with app.app_context():
        hr = _create_user("hr_noapply@example.com", Role.HR, "APPROVED")
        job = _create_job(hr.id, title="Open Job", status="PUBLISHED", deadline_days=5)
        db.session.commit()
        job_id = job.id

    anonymous_client = app.test_client()
    assert anonymous_client.post(f"/api/jobs/{job_id}/apply").status_code == 401

    hr_token = _login(client, "hr_noapply@example.com")
    res = client.post(f"/api/jobs/{job_id}/apply", headers={"Authorization": f"Bearer {hr_token}"})
    assert res.status_code == 403


def test_manual_application_creation_still_works(client, app):
    with app.app_context():
        _create_user("user_manual@example.com", Role.USER, "ACTIVE")
        db.session.commit()

    token = _login(client, "user_manual@example.com")
    res = client.post(
        "/applications",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "company": "Manual Corp",
            "role": "Software Engineer",
            "status": "APPLIED",
            "applied_date": "2026-12-17",
        },
    )
    assert res.status_code == 201
    data = res.get_json()
    app_obj = data.get("application", data)
    assert app_obj["company"] == "Manual Corp"
