from werkzeug.security import generate_password_hash

from app import app, db, User, Role


def _make_user(username, email, role):
    with app.app_context():
        user = User.query.filter_by(email=email).first()
        if not user:
            user = User(
                username=username,
                email=email,
                password_hash=generate_password_hash("TestPass123!"),
                role=role,
            )
            db.session.add(user)
            db.session.commit()
        return user.id


def _login(client, email):
    return client.post(
        "/api/auth/login",
        json={"email": email, "password": "TestPass123!"},
    )


def test_unauthenticated_access_returns_401(app, db):
    anon_client = app.test_client()
    assert anon_client.get("/api/admin/dashboard").status_code == 401
    assert anon_client.get("/api/hr/dashboard").status_code == 401
    assert (
        anon_client.get(
            "/api/admin/dashboard",
            headers={"Authorization": "Bearer invalid.token.value"},
        ).status_code
        in (401, 422)
    )


def test_public_registration_cannot_assign_admin_or_hr(client):
    res = client.post(
        "/api/auth/register",
        json={
            "username": "reg_role_test",
            "email": "reg_role_test@example.com",
            "password": "TestPass123!",
            "role": "ADMIN",
        },
    )
    assert res.status_code == 201
    assert res.get_json()["user"]["role"] == "USER"


def test_three_role_login_refresh_and_authorization(client):
    _make_user("role_test_admin", "role_test_admin@example.com", Role.ADMIN)
    _make_user("role_test_hr", "role_test_hr@example.com", Role.HR)
    _make_user("role_test_user", "role_test_user@example.com", Role.USER)

    admin_res = _login(client, "role_test_admin@example.com")
    assert admin_res.status_code == 200
    assert admin_res.get_json()["user"]["role"] == "ADMIN"
    admin_token = admin_res.get_json()["access_token"]
    admin_refresh = admin_res.get_json()["refresh_token"]

    hr_res = _login(client, "role_test_hr@example.com")
    assert hr_res.status_code == 200
    assert hr_res.get_json()["user"]["role"] == "HR"
    hr_token = hr_res.get_json()["access_token"]
    hr_refresh = hr_res.get_json()["refresh_token"]

    user_res = _login(client, "role_test_user@example.com")
    assert user_res.status_code == 200
    assert user_res.get_json()["user"]["role"] == "USER"
    user_token = user_res.get_json()["access_token"]
    user_refresh = user_res.get_json()["refresh_token"]

    # Refresh preserves role for ADMIN, HR, and USER
    for refresh_tok, expected_role in [
        (admin_refresh, "ADMIN"),
        (hr_refresh, "HR"),
        (user_refresh, "USER"),
    ]:
        ref_res = client.post(
            "/api/auth/refresh",
            headers={"Authorization": f"Bearer {refresh_tok}"},
        )
        assert ref_res.status_code == 200
        assert ref_res.get_json()["user"]["role"] == expected_role

    # Admin endpoint: ADMIN=200, HR=403, USER=403
    assert client.get("/api/admin/dashboard", headers={"Authorization": f"Bearer {admin_token}"}).status_code == 200
    assert client.get("/api/admin/dashboard", headers={"Authorization": f"Bearer {hr_token}"}).status_code == 403
    assert client.get("/api/admin/dashboard", headers={"Authorization": f"Bearer {user_token}"}).status_code == 403

    # HR endpoint: ADMIN=200, HR=200, USER=403
    assert client.get("/api/hr/dashboard", headers={"Authorization": f"Bearer {admin_token}"}).status_code == 200
    assert client.get("/api/hr/dashboard", headers={"Authorization": f"Bearer {hr_token}"}).status_code == 200
    assert client.get("/api/hr/dashboard", headers={"Authorization": f"Bearer {user_token}"}).status_code == 403


def test_admin_users_and_hr_applications_security(app, db):
    anon_client = app.test_client()
    assert anon_client.get("/api/admin/users").status_code == 401
    assert anon_client.get("/api/hr/applications").status_code == 401

    _make_user("sec_admin", "sec_admin@example.com", Role.ADMIN)
    _make_user("sec_hr", "sec_hr@example.com", Role.HR)
    _make_user("sec_user", "sec_user@example.com", Role.USER)

    admin_token = _login(anon_client, "sec_admin@example.com").get_json()["access_token"]
    hr_token = _login(anon_client, "sec_hr@example.com").get_json()["access_token"]
    user_token = _login(anon_client, "sec_user@example.com").get_json()["access_token"]

    # /api/admin/users: ADMIN=200, HR=403, USER=403, no password fields
    admin_users_res = anon_client.get(
        "/api/admin/users",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert admin_users_res.status_code == 200
    for u in admin_users_res.get_json()["users"]:
        assert "password" not in u
        assert "password_hash" not in u

    assert anon_client.get("/api/admin/users", headers={"Authorization": f"Bearer {hr_token}"}).status_code == 403
    assert anon_client.get("/api/admin/users", headers={"Authorization": f"Bearer {user_token}"}).status_code == 403

    # /api/hr/applications: ADMIN=200, HR=200, USER=403, no password fields
    hr_apps_res = anon_client.get(
        "/api/hr/applications",
        headers={"Authorization": f"Bearer {hr_token}"},
    )
    assert hr_apps_res.status_code == 200
    for item in hr_apps_res.get_json()["applications"]:
        assert "password" not in item
        assert "password_hash" not in item

    assert anon_client.get("/api/hr/applications", headers={"Authorization": f"Bearer {admin_token}"}).status_code == 200
    assert anon_client.get("/api/hr/applications", headers={"Authorization": f"Bearer {user_token}"}).status_code == 403
