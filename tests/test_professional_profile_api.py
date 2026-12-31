from unittest.mock import patch

from werkzeug.security import generate_password_hash

from app import Role, User, db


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


FULL_PROFILE = {
    "full_name": "Arun Kumar",
    "phone": "+91 9876543210",
    "current_city": "Chennai",
    "current_state": "Tamil Nadu",
    "degree": "B.Tech",
    "department": "Computer Science",
    "college": "Anna University",
    "graduation_year": 2025,
    "cgpa": 8.5,
    "technical_skills": ["Python", "Flask", "React"],
    "soft_skills": ["Communication"],
    "experience_type": "FRESHER",
    "experience_years": 0.5,
    "experience_details": [
        {
            "company": "Acme",
            "role": "Intern",
            "start_date": "2024-06",
            "end_date": "2024-12",
            "description": "Built REST APIs",
        }
    ],
    "projects": [
        {
            "title": "JobTrack",
            "description": "Tracker app",
            "tech_stack": ["Python", "React"],
            "url": "https://github.com/example/jobtrack",
        }
    ],
    "preferred_role": "Backend Developer",
    "preferred_industry": "Software",
    "preferred_location": ["Chennai", "Bengaluru"],
    "work_mode": ["Remote", "Hybrid"],
    "employment_type": ["Full-time"],
    "expected_salary": 600000,
    "languages": ["English", "Tamil"],
    "linkedin_url": "https://linkedin.com/in/arun",
    "github_url": "https://github.com/arun",
    "portfolio_url": "https://arun.dev",
}


def test_profile_auth_and_role_restrictions(client, app):
    with app.app_context():
        _make_user("pp_hr@example.com", Role.HR, "APPROVED")
        db.session.commit()

    anon = app.test_client()
    assert anon.get("/api/user/professional-profile").status_code == 401
    assert anon.put("/api/user/professional-profile", json={}).status_code == 401
    assert anon.get("/api/user/professional-profile/completion").status_code == 401
    assert anon.post("/api/user/professional-profile/submit").status_code == 401

    hr_hdr = {"Authorization": f"Bearer {_login(client, 'pp_hr@example.com')}"}
    assert client.get("/api/user/professional-profile", headers=hr_hdr).status_code == 403


def test_profile_crud_partial_update_completion_submit_and_match_trigger(client, app):
    with app.app_context():
        u1 = _make_user("pp_u1@example.com", Role.USER, "ACTIVE")
        _make_user("pp_u2@example.com", Role.USER, "ACTIVE")
        db.session.commit()
        u1_id = u1.id

    u1_hdr = {"Authorization": f"Bearer {_login(client, 'pp_u1@example.com')}"}
    u2_hdr = {"Authorization": f"Bearer {_login(client, 'pp_u2@example.com')}"}

    # Initially empty draft
    empty = client.get("/api/user/professional-profile", headers=u1_hdr)
    assert empty.status_code == 200
    assert empty.get_json()["exists"] is False
    assert empty.get_json()["profile"]["profile_status"] == "DRAFT"
    assert empty.get_json()["completion"]["completion_percentage"] == 0

    # Incomplete submit rejected
    bad_submit = client.post("/api/user/professional-profile/submit", headers=u1_hdr)
    assert bad_submit.status_code == 400
    assert "full_name" in bad_submit.get_json()["missing_fields"]

    # Partial draft save triggers match refresh
    with patch("tasks.compute_user_matches_task.delay") as mock_delay:
        draft = client.put(
            "/api/user/professional-profile",
            headers=u1_hdr,
            json={"full_name": "Arun <b>Kumar</b>", "technical_skills": ["Python"], "user_id": 9999},
        )
        assert draft.status_code == 200
        assert draft.get_json()["profile"]["full_name"] == "Arun Kumar"
        assert draft.get_json()["match_refresh_queued"] is True
        mock_delay.assert_called_once_with(u1_id)

    # User isolation: u2 still has no profile
    u2_res = client.get("/api/user/professional-profile", headers=u2_hdr)
    assert u2_res.status_code == 200
    assert u2_res.get_json()["exists"] is False

    # Unchanged candidate data avoids unnecessary matching enqueue
    with patch("tasks.compute_user_matches_task.delay") as mock_delay:
        same = client.put(
            "/api/user/professional-profile",
            headers=u1_hdr,
            json={"phone": "+91 9876543210"},
        )
        assert same.status_code == 200
        assert same.get_json()["profile"]["full_name"] == "Arun Kumar"  # preserved
        assert same.get_json()["match_refresh_queued"] is False
        mock_delay.assert_not_called()

    # Save complete profile & submit
    with patch("tasks.compute_user_matches_task.delay") as mock_delay:
        full = client.put("/api/user/professional-profile", headers=u1_hdr, json=FULL_PROFILE)
        assert full.status_code == 200
        assert full.get_json()["completion"]["completion_percentage"] == 100
        assert full.get_json()["completion"]["is_complete"] is True
        mock_delay.assert_called_once_with(u1_id)

    with patch("tasks.compute_user_matches_task.delay") as mock_delay:
        submitted = client.post("/api/user/professional-profile/submit", headers=u1_hdr)
        assert submitted.status_code == 200
        assert submitted.get_json()["profile"]["profile_status"] == "COMPLETED"
        mock_delay.assert_called_once_with(u1_id)


def test_profile_validation_rejects_invalid_fields_and_json_shapes(client, app):
    with app.app_context():
        _make_user("pp_val@example.com", Role.USER, "ACTIVE")
        db.session.commit()

    hdr = {"Authorization": f"Bearer {_login(client, 'pp_val@example.com')}"}
    bad = client.put(
        "/api/user/professional-profile",
        headers=hdr,
        json={
            "phone": "not-a-phone!!!",
            "cgpa": 12.5,
            "graduation_year": 1800,
            "experience_years": -2,
            "expected_salary": -100,
            "linkedin_url": "ftp://invalid.url",
            "work_mode": ["INVALID_MODE"],
            "experience_details": [{"unexpected_key": "x"}],
            "projects": "not-a-list",
        },
    )
    assert bad.status_code == 400
    details = bad.get_json()["details"]
    for key in (
        "phone",
        "cgpa",
        "graduation_year",
        "experience_years",
        "expected_salary",
        "linkedin_url",
        "work_mode",
        "experience_details",
        "projects",
    ):
        assert key in details
