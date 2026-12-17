import os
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


def _login(client, email):
    resp = client.post("/api/auth/login", json={"email": email, "password": "StrongPass123!"})
    assert resp.status_code == 200, resp.get_json()
    return resp.get_json()["access_token"]


def _create_job(hr_user_id, title="Backend Engineer", company="Acme Corp"):
    job = Job(
        hr_user_id=hr_user_id,
        company_name=company,
        title=title,
        description="Build APIs",
        required_skills="Python, Flask",
        experience_level="1-3 years",
        employment_type="Full-time",
        work_mode="Remote",
        location="Bengaluru",
        vacancies=2,
        application_deadline=(datetime.now(timezone.utc) + timedelta(days=10)).date(),
        status="PUBLISHED",
        published_at=datetime.now(timezone.utc),
    )
    db.session.add(job)
    db.session.flush()
    return job


def test_apply_with_and_without_resume_and_hr_review(client, app):
    with app.app_context():
        hr1 = _create_user("hr1_rev@example.com", Role.HR, "APPROVED")
        hr2 = _create_user("hr2_rev@example.com", Role.HR, "APPROVED")
        user1 = _create_user("user1_rev@example.com", Role.USER, "ACTIVE")
        user2 = _create_user("user2_rev@example.com", Role.USER, "ACTIVE")

        job1 = _create_job(hr1.id, title="Python Dev", company="Acme")
        job2 = _create_job(hr2.id, title="Java Dev", company="Beta")

        # Create a dummy resume file for user1
        os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
        resume_rel = "uploads/test_resume_rev.pdf"
        with open(os.path.join(app.root_path, resume_rel), "wb") as f:
            f.write(b"%PDF-1.4 test resume")

        prev_app = JobApplication(
            company="OldCo",
            role="Intern",
            user_id=user1.id,
            resume_path=resume_rel,
            resume_skills='["Python", "Flask"]',
        )
        db.session.add(prev_app)
        db.session.commit()
        job1_id, job2_id = job1.id, job2.id

    u1_token = _login(client, "user1_rev@example.com")
    u2_token = _login(client, "user2_rev@example.com")
    hr1_token = _login(client, "hr1_rev@example.com")
    hr2_token = _login(client, "hr2_rev@example.com")

    # user1 applies with existing resume
    res1 = client.post(
        f"/api/jobs/{job1_id}/apply",
        headers={"Authorization": f"Bearer {u1_token}"},
        json={},
    )
    assert res1.status_code == 201
    app1 = res1.get_json()["application"]
    assert app1["resume_filename"] == "test_resume_rev.pdf"
    app1_id = app1["id"]

    # user2 applies without a resume
    res2 = client.post(
        f"/api/jobs/{job2_id}/apply",
        headers={"Authorization": f"Bearer {u2_token}"},
        json={},
    )
    assert res2.status_code == 201
    app2_id = res2.get_json()["application"]["id"]

    # user2 cannot access user1's resume via /files/
    assert client.get(
        "/files/uploads/test_resume_rev.pdf",
        headers={"Authorization": f"Bearer {u2_token}"},
    ).status_code == 404

    # hr1 sees app1, not app2
    hr1_list = client.get("/api/hr/applications", headers={"Authorization": f"Bearer {hr1_token}"})
    assert hr1_list.status_code == 200
    hr1_ids = [a["id"] for a in hr1_list.get_json()["applications"]]
    assert app1_id in hr1_ids
    assert app2_id not in hr1_ids

    # hr1 can view app1 detail and download resume
    detail = client.get(f"/api/hr/applications/{app1_id}", headers={"Authorization": f"Bearer {hr1_token}"})
    assert detail.status_code == 200
    assert detail.get_json()["application"]["parsed_resume"]["skills"] == ["Python", "Flask"]

    dl = client.get(f"/api/hr/applications/{app1_id}/resume", headers={"Authorization": f"Bearer {hr1_token}"})
    assert dl.status_code == 200

    # hr2 is blocked from hr1's applicant detail, status update, and resume
    assert client.get(f"/api/hr/applications/{app1_id}", headers={"Authorization": f"Bearer {hr2_token}"}).status_code == 403
    assert client.patch(
        f"/api/hr/applications/{app1_id}/status",
        headers={"Authorization": f"Bearer {hr2_token}"},
        json={"status": "INTERVIEW"},
    ).status_code == 403
    assert client.get(f"/api/hr/applications/{app1_id}/resume", headers={"Authorization": f"Bearer {hr2_token}"}).status_code == 403

    # hr1 updates status and private notes
    upd = client.patch(
        f"/api/hr/applications/{app1_id}/status",
        headers={"Authorization": f"Bearer {hr1_token}"},
        json={"status": "INTERVIEW", "hr_notes": "Strong Python skills"},
    )
    assert upd.status_code == 200
    assert upd.get_json()["application"]["status"] == "INTERVIEW"
    assert upd.get_json()["application"]["hr_notes"] == "Strong Python skills"


def test_user_resume_upload_validation(client, app):
    import io

    with app.app_context():
        _create_user("user_upload_val@example.com", Role.USER, "ACTIVE")
        db.session.commit()

    token = _login(client, "user_upload_val@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    # Invalid extension -> 400
    bad_ext = client.post(
        "/api/user/resume",
        headers=headers,
        data={"file": (io.BytesIO(b"hello"), "resume.txt")},
        content_type="multipart/form-data",
    )
    assert bad_ext.status_code == 400

    # Invalid PDF signature -> 400
    bad_sig = client.post(
        "/api/user/resume",
        headers=headers,
        data={"file": (io.BytesIO(b"not a pdf"), "resume.pdf")},
        content_type="multipart/form-data",
    )
    assert bad_sig.status_code == 400

    # Valid PDF -> 201
    good_pdf = client.post(
        "/api/user/resume",
        headers=headers,
        data={"file": (io.BytesIO(b"%PDF-1.4 valid"), "resume.pdf")},
        content_type="multipart/form-data",
    )
    assert good_pdf.status_code == 201
    assert good_pdf.get_json()["resume_path"].startswith("uploads/")


def test_user_my_applications_tracking_and_privacy(client, app):
    with app.app_context():
        hr = _create_user("hr_track@example.com", Role.HR, "APPROVED")
        u1 = _create_user("u1_track@example.com", Role.USER, "ACTIVE")
        u2 = _create_user("u2_track@example.com", Role.USER, "ACTIVE")
        job = _create_job(hr.id, title="Full Stack Dev", company="Zoho")
        db.session.commit()
        job_id = job.id

    u1_token = _login(client, "u1_track@example.com")
    u2_token = _login(client, "u2_track@example.com")
    hr_token = _login(client, "hr_track@example.com")

    apply_res = client.post(
        f"/api/jobs/{job_id}/apply",
        headers={"Authorization": f"Bearer {u1_token}"},
        json={},
    )
    assert apply_res.status_code == 201
    app_id = apply_res.get_json()["application"]["id"]

    # HR updates status with private note and candidate-visible message
    upd = client.patch(
        f"/api/hr/applications/{app_id}/status",
        headers={"Authorization": f"Bearer {hr_token}"},
        json={
            "status": "INTERVIEW",
            "hr_notes": "SECRET_HR_NOTE",
            "candidate_message": "Technical round scheduled for Friday.",
        },
    )
    assert upd.status_code == 200

    # u1 sees candidate_message and timeline, NEVER hr_notes
    my_list = client.get("/api/my-applications", headers={"Authorization": f"Bearer {u1_token}"})
    assert my_list.status_code == 200
    items = my_list.get_json()["applications"]
    assert len(items) == 1
    assert items[0]["status"] == "INTERVIEW"
    assert items[0]["candidate_message"] == "Technical round scheduled for Friday."
    assert "hr_notes" not in items[0]

    my_detail = client.get(f"/api/my-applications/{app_id}", headers={"Authorization": f"Bearer {u1_token}"})
    assert my_detail.status_code == 200
    detail = my_detail.get_json()["application"]
    assert "hr_notes" not in detail
    assert detail["candidate_message"] == "Technical round scheduled for Friday."
    assert len(detail["timeline"]) == 1
    assert detail["timeline"][0]["previous_status"] == "APPLIED"
    assert detail["timeline"][0]["status"] == "INTERVIEW"

    # u2 cannot access u1's application
    assert client.get(f"/api/my-applications/{app_id}", headers={"Authorization": f"Bearer {u2_token}"}).status_code == 404


def test_resume_ownership_validation_on_apply(client, app):
    import io

    with app.app_context():
        hr = _create_user("hr_own@example.com", Role.HR, "APPROVED")
        u1 = _create_user("u1_own@example.com", Role.USER, "ACTIVE")
        u2 = _create_user("u2_own@example.com", Role.USER, "ACTIVE")
        j1 = _create_job(hr.id, title="Role 1", company="Co1")
        j2 = _create_job(hr.id, title="Role 2", company="Co2")
        db.session.commit()
        j1_id, j2_id, u1_id = j1.id, j2.id, u1.id

    u1_token = _login(client, "u1_own@example.com")
    u2_token = _login(client, "u2_own@example.com")
    u1_headers = {"Authorization": f"Bearer {u1_token}"}
    u2_headers = {"Authorization": f"Bearer {u2_token}"}

    # u1 uploads their own resume
    up = client.post(
        "/api/user/resume",
        headers=u1_headers,
        data={"file": (io.BytesIO(b"%PDF-1.4 u1"), "u1.pdf")},
        content_type="multipart/form-data",
    )
    assert up.status_code == 201
    u1_resume_path = up.get_json()["resume_path"]

    # u2 cannot attach u1's resume -> 403
    forged = client.post(
        f"/api/jobs/{j1_id}/apply",
        headers=u2_headers,
        json={"resume_path": u1_resume_path},
    )
    assert forged.status_code == 403

    # u2 cannot attach a fabricated/nonexistent path -> 403 or 400
    bad_path = client.post(
        f"/api/jobs/{j1_id}/apply",
        headers=u2_headers,
        json={"resume_path": "uploads/nonexistent.pdf"},
    )
    assert bad_path.status_code in (400, 403)

    nonexistent_own = client.post(
        f"/api/jobs/{j1_id}/apply",
        headers=u1_headers,
        json={"resume_path": f"uploads/u{u1_id}_missing.pdf"},
    )
    assert nonexistent_own.status_code == 400

    # u1 attaches their own newly uploaded resume -> 201
    ok1 = client.post(
        f"/api/jobs/{j1_id}/apply",
        headers=u1_headers,
        json={"resume_path": u1_resume_path},
    )
    assert ok1.status_code == 201

    # u1 reuses their previously uploaded resume on another job -> 201
    ok2 = client.post(
        f"/api/jobs/{j2_id}/apply",
        headers=u1_headers,
        json={"resume_path": u1_resume_path},
    )
    assert ok2.status_code == 201
