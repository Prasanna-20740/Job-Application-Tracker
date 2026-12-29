# OWASP Top 10 Security Checklist

Assessment scope: Local JobTrack AI application
Reference: OWASP Top 10 (2021)

| ID | Security Category | Status | Evidence / Notes |
|---|---|---|---|
| A01 | Broken Access Control | PARTIAL | Reviewed user application ownership checks, HR job ownership checks, ADMIN-only routes, and public HR registration/status endpoints. HR registration is limited to 5 requests/minute and registration-status checks to 30 requests/minute. HR verification tests: 2 passed; full backend tests: 197 passed. Full endpoint authorization coverage and HTTP 429 enforcement testing remain pending. |
| A02 | Cryptographic Failures | PARTIAL | Werkzeug password hashing verified; JWT access expiry 15 minutes and refresh expiry 7 days. Development fallback JWT secret exists and HTTPS enforcement is disabled for local testing. Production secret and TLS configuration require verification. |
| A03 | Injection | PARTIAL | Reviewed application status-filter SQL injection alert; classified as false positive after code review and authenticated regression tests (10 passed). Full injection review pending. |
| A04 | Insecure Design | PARTIAL | Authentication, role-based access, ownership checks, and rate limits reviewed. Full threat modelling and business-logic abuse testing remain pending. |
| A05 | Security Misconfiguration | PARTIAL | Dockerfile uses Gunicorn. Development JWT secret fallback remains in docker-compose.yml; local CSP configuration is not reflected by the running Docker API. Production HTTPS and deployment hardening require verification. |
| A06 | Vulnerable and Outdated Components | PASS | npm audit: 0 vulnerabilities; pip_audit: no known vulnerabilities. |
| A07 | Identification and Authentication Failures | PARTIAL | Authentication tests: 10 passed. Register/login rate limits and JWT expiry configured; logout revocation regression tested. Password changes do not yet revoke all existing sessions. |
| A08 | Software and Data Integrity Failures | PARTIAL | Resume uploads use a 5 MB limit, secure_filename, PDF signature validation, UUID filenames, and user-scoped file access. Full software and deployment integrity review pending. |
| A09 | Security Logging and Monitoring Failures | PARTIAL | Centralized INFO-level logging and exception logging reviewed in app.py. Centralized log aggregation, alerting, retention, and audit-log coverage remain unverified. |
| A10 | Server-Side Request Forgery (SSRF) | PARTIAL | Slack webhook URLs are restricted to HTTPS hooks.slack.com; outbound redirects disabled. General WEBHOOK_URL is deployment-controlled; DNS/IP egress restrictions require verification. |

## Assessment Notes

- Only authorized local or staging systems are in scope.
- Findings must include reproducible evidence.
- Do not mark an item PASS without verification.
- Record unresolved risks and remediation actions.
- Attach before-and-after security scan reports.








