from werkzeug.security import generate_password_hash

from app import app, db, User, Role, HRRegistration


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


def _login(anon_client, email):
    return anon_client.post(
        "/api/auth/login",
        json={"email": email, "password": "TestPass123!"},
    )


def test_hr_registration_validation_and_duplicate_cin(app, db):
    anon = app.test_client()

    # Missing CIN for Private Limited
    res = anon.post(
        "/api/auth/register-hr",
        json={
            "company_name": "Acme Pvt Ltd",
            "company_type": "Private Limited",
            "company_address": "Bengaluru",
            "hr_name": "Priya",
            "hr_email": "priya@acme.com",
            "password": "Password123!",
        },
    )
    assert res.status_code == 400

    # Invalid CIN format
    res = anon.post(
        "/api/auth/register-hr",
        json={
            "company_name": "Acme Pvt Ltd",
            "company_type": "Private Limited",
            "cin_number": "INVALIDCIN",
            "company_address": "Bengaluru",
            "hr_name": "Priya",
            "hr_email": "priya@acme.com",
            "password": "Password123!",
        },
    )
    assert res.status_code == 400

    # Valid HR registration -> 201, PENDING, no tokens issued
    res = anon.post(
        "/api/auth/register-hr",
        json={
            "company_name": "Acme Pvt Ltd",
            "company_type": "Private Limited",
            "cin_number": "U12345KA2020PTC123456",
            "company_address": "Bengaluru",
            "hr_name": "Priya",
            "hr_email": "priya@acme.com",
            "password": "Password123!",
        },
    )
    assert res.status_code == 201
    data = res.get_json()
    assert data["approval_status"] == "PENDING"
    assert "access_token" not in data
    assert "reference_token" in data

    # Duplicate CIN -> 409
    dup = anon.post(
        "/api/auth/register-hr",
        json={
            "company_name": "Other Pvt Ltd",
            "company_type": "Private Limited",
            "cin_number": "U12345KA2020PTC123456",
            "company_address": "Chennai",
            "hr_name": "Ravi",
            "hr_email": "ravi@other.com",
            "password": "Password123!",
        },
    )
    assert dup.status_code == 409


def test_hr_approval_rejection_and_login_enforcement(app, db):
    anon = app.test_client()
    _make_user("hr_ver_admin", "hr_ver_admin@example.com", Role.ADMIN)
    _make_user("hr_ver_user", "hr_ver_user@example.com", Role.USER)

    admin_token = _login(anon, "hr_ver_admin@example.com").get_json()["access_token"]
    user_token = _login(anon, "hr_ver_user@example.com").get_json()["access_token"]

    # Register HR 1 (will be approved)
    r1 = anon.post(
        "/api/auth/register-hr",
        json={
            "company_name": "Beta Corp",
            "company_type": "LLP",
            "company_address": "Mumbai",
            "hr_name": "Anita",
            "hr_email": "anita@beta.com",
            "password": "TestPass123!",
        },
    )
    assert r1.status_code == 201
    token1 = r1.get_json()["reference_token"]

    # PENDING HR cannot log in
    assert _login(anon, "anita@beta.com").status_code == 403

    # Status check by reference token
    st = anon.get(f"/api/auth/registration-status?token={token1}")
    assert st.status_code == 200
    assert st.get_json()["approval_status"] == "PENDING"

    # Non-admin cannot list or approve HR requests
    assert anon.get("/api/admin/hr-requests", headers={"Authorization": f"Bearer {user_token}"}).status_code == 403

    # Admin lists requests
    lst = anon.get("/api/admin/hr-requests", headers={"Authorization": f"Bearer {admin_token}"})
    assert lst.status_code == 200
    req_id = lst.get_json()["requests"][0]["id"]

    # Non-admin cannot approve
    assert anon.post(
        f"/api/admin/hr-requests/{req_id}/approve",
        headers={"Authorization": f"Bearer {user_token}"},
    ).status_code == 403

    # Admin approves
    app_res = anon.post(
        f"/api/admin/hr-requests/{req_id}/approve",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert app_res.status_code == 200

    # Cannot approve twice
    assert anon.post(
        f"/api/admin/hr-requests/{req_id}/approve",
        headers={"Authorization": f"Bearer {admin_token}"},
    ).status_code == 409

    # Approved HR can now log in
    hr_login = _login(anon, "anita@beta.com")
    assert hr_login.status_code == 200
    assert hr_login.get_json()["user"]["role"] == "HR"

    # Register HR 2 (will be rejected)
    r2 = anon.post(
        "/api/auth/register-hr",
        json={
            "company_name": "Gamma LLC",
            "company_type": "Other",
            "company_address": "Delhi",
            "hr_name": "Kiran",
            "hr_email": "kiran@gamma.com",
            "password": "TestPass123!",
        },
    )
    assert r2.status_code == 201
    token2 = r2.get_json()["reference_token"]

    with app.app_context():
        reg2 = HRRegistration.query.join(User, HRRegistration.user_id == User.id).filter(User.email == "kiran@gamma.com").first()
        reg2_id = reg2.id

    # Reject without reason -> 400
    assert anon.post(
        f"/api/admin/hr-requests/{reg2_id}/reject",
        json={"rejection_reason": ""},
        headers={"Authorization": f"Bearer {admin_token}"},
    ).status_code == 400

    # Reject with reason -> 200
    rej = anon.post(
        f"/api/admin/hr-requests/{reg2_id}/reject",
        json={"rejection_reason": "Incomplete company address"},
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert rej.status_code == 200

    # Rejected HR cannot log in
    assert _login(anon, "kiran@gamma.com").status_code == 403

    # Status check shows REJECTED + reason
    st2 = anon.get(f"/api/auth/registration-status?token={token2}")
    assert st2.status_code == 200
    assert st2.get_json()["approval_status"] == "REJECTED"
    assert st2.get_json()["rejection_reason"] == "Incomplete company address"
