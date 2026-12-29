# OWASP Top 10 Security Checklist

Assessment scope: Local JobTrack AI application
Reference: OWASP Top 10 (2021)

| ID | Security Category | Status | Evidence / Notes |
|---|---|---|---|
| A01 | Broken Access Control | PARTIAL | User application ownership, HR job ownership, and ADMIN-only routes reviewed. HR registration (`/api/auth/register-hr`) limited to `5/min` and `/api/auth/registration-status` limited to `30/min`; HTTP `429` enforcement tested via isolated in-memory limiter (`tests/test_security_hardening.py`). Full automated matrix for every route remains recommended. |
| A02 | Cryptographic Failures | PARTIAL | Werkzeug password hashing verified; JWT access expiry 15 minutes and refresh expiry 7 days. `app.py` now uses explicit `APP_ENV`/`ENVIRONMENT`/`FLASK_ENV` production detection, fails closed on missing/default `JWT_SECRET_KEY` in production, and defaults `FORCE_HTTPS=true` in production (`tests/test_security_hardening.py`). Production TLS termination and secret provisioning remain deployment-level checks. |
| A03 | Injection | PASS | Only `db.session.execute(text(...))` in backend is the static health check (`SELECT 1`). No `pickle`, `yaml.load`, `eval`, `exec`, or `subprocess` usage. `sanitize_notes()` (`nh3`) active in both `schemas/application_schema.py` and `services/application_service.py`. SQLi regression tests for GET filters and POST `status`/`notes` pass (`tests/test_application_api.py`). |
| A04 | Insecure Design | PARTIAL | Role-based access, HR approval workflow, hashed reference tokens (`_hash_reference_token`), and per-endpoint rate limits verified. Formal threat modeling and abuse-case testing across all business workflows remain ongoing. |
| A05 | Security Misconfiguration | PARTIAL | `ENABLE_SWAGGER_UI` defaults to `false` (commit `2cd2a80`), preventing public exposure of bundled `DOMPurify 3.2.6`. `Talisman` CSP header verified in Flask test client. Remaining risks: `docker-compose.yml` still contains a dev fallback `JWT_SECRET_KEY`, `CORS` origin is hardcoded to `http://localhost:3000`, and the running Docker container was not rebuilt due to low C: disk space. |
| A06 | Vulnerable and Outdated Components | PASS | `npm audit`: `found 0 vulnerabilities`. `python -m pip_audit`: `No known vulnerabilities found`. |
| A07 | Identification and Authentication Failures | PARTIAL | Login/register/HR-register rate limits (`5/min`), JWT expiry, and logout `TokenBlocklist` revocation verified. `/api/settings/password` now enforces `5/min` rate limiting and revokes the caller's current JWT `jti` on password change (`tests/test_security_hardening.py`). Revoking *other* active sessions across devices requires a schema-level `token_version`/`password_changed_at` field (deferred to avoid unsolicited migrations). |
| A08 | Software and Data Integrity Failures | PARTIAL | Resume uploads enforce 5 MB limit, `secure_filename`, PDF signature validation, UUID filenames, and user-scoped prefix checks (`resolve_user_resume_path`). No unsafe deserialization found. Deployment artifact signing / supply-chain verification remain unverified. |
| A09 | Security Logging and Monitoring Failures | PARTIAL | Centralized INFO-level logging and exception handlers avoid logging passwords, tokens, or Slack webhook URLs. External log aggregation, alerting, and retention policies remain deployment-level items. |
| A10 | Server-Side Request Forgery (SSRF) | PARTIAL | Slack webhook URLs restricted to `https://hooks.slack.com`; outbound `requests.post` enforces `allow_redirects=False`. Added `validate_outbound_webhook_url()` in `services/webhook_service.py` blocking non-http(s) schemes, localhost, metadata hostnames, IPv4/IPv6 private, loopback, link-local, unspecified, multicast, reserved ranges, and DNS rebinding to disallowed IPs (`tests/test_security_hardening.py`). **Remaining risk:** network-level egress firewalls and connect-time IP pinning are still recommended in production to fully mitigate TOCTOU DNS rebinding. |

## Assessment Notes

- Only authorized local or staging systems are in scope.
- Findings must include reproducible evidence.
- Do not mark an item PASS without verification.
- Record unresolved risks and remediation actions.
- OWASP ZAP reports (`E:\Tools\OWASP-ZAP\zap-before.html`, `zap-after.html`) were not accessible inside this sandbox session (`Access is denied`), so no ZAP findings are claimed resolved until a fresh scan is run and verified against the updated running server.
