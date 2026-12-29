import socket
from unittest.mock import patch

import pytest
from werkzeug.security import generate_password_hash

from app import Role, TokenBlocklist, User, db, limiter
from services.webhook_service import validate_outbound_webhook_url


def test_production_jwt_secret_fails_closed(monkeypatch):
    import app as app_module

    monkeypatch.setattr(app_module, "IS_PRODUCTION", True)
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)
    with pytest.raises(RuntimeError, match="JWT_SECRET_KEY"):
        app_module._resolve_jwt_secret()

    monkeypatch.setenv("JWT_SECRET_KEY", app_module.DEFAULT_DEV_JWT_SECRET)
    with pytest.raises(RuntimeError, match="JWT_SECRET_KEY"):
        app_module._resolve_jwt_secret()

    monkeypatch.setenv("JWT_SECRET_KEY", "a-strong-random-production-secret-value-12345")
    assert app_module._resolve_jwt_secret() == "a-strong-random-production-secret-value-12345"


def test_password_change_revokes_current_token(client, app):
    with app.app_context():
        user = User(
            username="pw_revoke_user",
            email="pw_revoke@example.com",
            password_hash=generate_password_hash("OldPassword123!"),
            role=Role.USER,
            approval_status="ACTIVE",
        )
        db.session.add(user)
        db.session.commit()

    login_res = client.post(
        "/api/auth/login",
        json={"email": "pw_revoke@example.com", "password": "OldPassword123!"},
    )
    assert login_res.status_code == 200
    token = login_res.get_json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Change password succeeds
    change_res = client.post(
        "/api/settings/password",
        headers=headers,
        json={"current_password": "OldPassword123!", "new_password": "NewPassword456!"},
    )
    assert change_res.status_code == 200

    # Old access token is now revoked in TokenBlocklist
    after_res = client.get("/api/settings", headers=headers)
    assert after_res.status_code == 401

    with app.app_context():
        assert TokenBlocklist.query.count() >= 1


def test_hr_registration_and_status_rate_limits_isolated(app, db):
    """Verify 5/min and 30/min HTTP 429 enforcement using an isolated in-memory limiter."""
    from limits.storage import MemoryStorage
    from limits.strategies import FixedWindowRateLimiter

    prev_enabled = limiter.enabled
    orig_storage = limiter._storage
    orig_limiter = limiter._limiter
    orig_dead = limiter._storage_dead
    mem_storage = MemoryStorage()
    mem_limiter = FixedWindowRateLimiter(mem_storage)

    limiter.enabled = True
    limiter._storage = mem_storage
    limiter._limiter = mem_limiter
    limiter._storage_dead = False
    try:
        anon = app.test_client()
        with (
            patch("sentry_sdk.transport.HttpTransport.capture_envelope", return_value=None),
            patch("time.time", return_value=1_700_000_000.0),
        ):
            # HR registration: 5 requests/minute
            hr_statuses = [
                anon.post("/api/auth/register-hr", json={}).status_code
                for _ in range(6)
            ]
            assert hr_statuses.count(429) == 1, f"Expected 6th HR register to be 429, got {hr_statuses}"
            assert hr_statuses[-1] == 429

            # Registration status: 30 requests/minute
            status_codes = [
                anon.get("/api/auth/registration-status?token=invalid").status_code
                for _ in range(31)
            ]
            assert status_codes.count(429) == 1, f"Expected 31st status check to be 429, got {status_codes}"
            assert status_codes[-1] == 429
    finally:
        limiter._storage = orig_storage
        limiter._limiter = orig_limiter
        limiter._storage_dead = orig_dead
        limiter.enabled = prev_enabled


@pytest.mark.parametrize(
    "blocked_url",
    [
        "ftp://example.com/hook",
        "file:///etc/passwd",
        "http://localhost/hook",
        "http://127.0.0.1/hook",
        "http://10.0.0.1/hook",
        "http://172.16.0.1/hook",
        "http://192.168.1.1/hook",
        "http://169.254.169.254/latest/meta-data/",
        "http://0.0.0.0/hook",
        "http://224.0.0.1/hook",
        "http://[::1]/hook",
        "http://[fe80::1]/hook",
        "http://[fc00::1]/hook",
        "http://[ff02::1]/hook",
        "http://metadata.google.internal/computeMetadata/v1/",
    ],
)
def test_webhook_ssrf_blocks_forbidden_destinations(blocked_url):
    with pytest.raises(ValueError):
        validate_outbound_webhook_url(blocked_url)


def test_webhook_ssrf_blocks_dns_rebinding_to_private_ip():
    fake_private_dns = [
        (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("127.0.0.1", 443)),
    ]
    with patch("services.webhook_service.socket.getaddrinfo", return_value=fake_private_dns):
        with pytest.raises(ValueError, match="disallowed IP"):
            validate_outbound_webhook_url("https://rebind.example.test/webhook")

    fake_ipv6_loopback = [
        (socket.AF_INET6, socket.SOCK_STREAM, 6, "", ("::1", 443, 0, 0)),
    ]
    with patch("services.webhook_service.socket.getaddrinfo", return_value=fake_ipv6_loopback):
        with pytest.raises(ValueError, match="disallowed IP"):
            validate_outbound_webhook_url("https://rebind6.example.test/webhook")


def test_webhook_ssrf_allows_public_ip_and_resolved_domain():
    assert validate_outbound_webhook_url("https://93.184.216.34/webhook") == "https://93.184.216.34/webhook"

    fake_public_dns = [
        (socket.AF_INET, socket.SOCK_STREAM, 6, "", ("93.184.216.34", 443)),
    ]
    with patch("services.webhook_service.socket.getaddrinfo", return_value=fake_public_dns):
        assert validate_outbound_webhook_url("https://hooks.example.org/event") == "https://hooks.example.org/event"
