from werkzeug.security import generate_password_hash

from app import app, db, User, Role


def _make_user(username, email, role, approval_status="APPROVED"):
    with app.app_context():
        user = User.query.filter_by(email=email).first()
        if not user:
            user = User(
                username=username,
                email=email,
                password_hash=generate_password_hash("TestPass123!"),
                role=role,
                approval_status=approval_status,
            )
            db.session.add(user)
            db.session.commit()
        return user.id


def _login(anon, email):
    return anon.post("/api/auth/login", json={"email": email, "password": "TestPass123!"})


def _job_payload(title="Backend Engineer"):
    return {
        "title": title,
        "company_name": "Acme Corp",
        "description": "Build scalable APIs",
        "required_skills": "Python, Flask, PostgreSQL",
        "experience_level": "1-3 years",
        "employment_type": "Full-time",
        "work_mode": "Remote",
        "location": "Bengaluru",
        "vacancies": 2,
        "application_deadline": "2027-01-31",
    }


def test_hr_job_crud_ownership_and_authorization(app, db):
    anon = app.test_client()
    _make_user("hr_job_1", "hr_job_1@example.com", Role.HR, "APPROVED")
    _make_user("hr_job_2", "hr_job_2@example.com", Role.HR, "APPROVED")
    _make_user("hr_job_pending", "hr_job_pending@example.com", Role.HR, "PENDING")
    _make_user("user_job_1", "user_job_1@example.com", Role.USER, "APPROVED")
    _make_user("admin_job_1", "admin_job_1@example.com", Role.ADMIN, "APPROVED")

    hr1_token = _login(anon, "hr_job_1@example.com").get_json()["access_token"]
    hr2_token = _login(anon, "hr_job_2@example.com").get_json()["access_token"]
    user_token = _login(anon, "user_job_1@example.com").get_json()["access_token"]
    admin_token = _login(anon, "admin_job_1@example.com").get_json()["access_token"]

    # Pending HR cannot log in
    assert _login(anon, "hr_job_pending@example.com").status_code == 403

    # USER cannot access HR job APIs
    assert anon.post("/api/hr/jobs", json=_job_payload(), headers={"Authorization": f"Bearer {user_token}"}).status_code == 403
    assert anon.get("/api/hr/jobs", headers={"Authorization": f"Bearer {user_token}"}).status_code == 403

    # Approved HR creates DRAFT job
    create_res = anon.post(
        "/api/hr/jobs",
        json=_job_payload("Python Developer"),
        headers={"Authorization": f"Bearer {hr1_token}"},
    )
    assert create_res.status_code == 201
    job_id = create_res.get_json()["job"]["id"]
    assert create_res.get_json()["job"]["status"] == "DRAFT"

    # HR2 cannot view or edit HR1's job
    assert anon.get(f"/api/hr/jobs/{job_id}", headers={"Authorization": f"Bearer {hr2_token}"}).status_code == 403
    assert anon.put(f"/api/hr/jobs/{job_id}", json=_job_payload("Hacked"), headers={"Authorization": f"Bearer {hr2_token}"}).status_code == 403

    # HR1 can edit, publish, close, archive
    assert anon.put(f"/api/hr/jobs/{job_id}", json=_job_payload("Senior Python Developer"), headers={"Authorization": f"Bearer {hr1_token}"}).status_code == 200
    pub_res = anon.post(f"/api/hr/jobs/{job_id}/publish", headers={"Authorization": f"Bearer {hr1_token}"})
    assert pub_res.status_code == 200
    assert pub_res.get_json()["job"]["status"] == "PUBLISHED"

    close_res = anon.post(f"/api/hr/jobs/{job_id}/close", headers={"Authorization": f"Bearer {hr1_token}"})
    assert close_res.status_code == 200
    assert close_res.get_json()["job"]["status"] == "CLOSED"

    arch_res = anon.post(f"/api/hr/jobs/{job_id}/archive", headers={"Authorization": f"Bearer {hr1_token}"})
    assert arch_res.status_code == 200
    assert arch_res.get_json()["job"]["status"] == "ARCHIVED"

    # ADMIN can view HR jobs
    assert anon.get(f"/api/hr/jobs/{job_id}", headers={"Authorization": f"Bearer {admin_token}"}).status_code == 200
