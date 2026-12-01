# Job Application Tracker SaaS

A Python Flask-based Job Application Tracker SaaS designed to help users manage job applications, track application progress, upload and analyze resumes, discover external job opportunities, monitor application analytics, and manage interview schedules.

The application follows a modular backend architecture and includes secure authentication, versioned RESTful APIs, database management, external integrations, automated notifications, background jobs, performance optimization, containerisation, and comprehensive testing.

**GitHub Repository:** https://github.com/Prasanna-20740/Job-Application-Tracker

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Development Progress (Day 1–Day 22)](#project-development-progress)
- [API Endpoints](#api-endpoints)
- [Project Structure](#project-structure)
- [Installation and Setup](#installation-and-setup)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [Email Notification System](#email-notification-system)
- [Security Implementation](#security-implementation)
- [Automated Testing](#automated-testing)
- [Load Testing](#load-testing)
- [Project Status](#project-status)
- [Developer](#developer)

---

## Overview

The Job Application Tracker helps users maintain job application records, monitor application statuses, upload resumes, review extracted skills, analyze application progress, and receive automated reminders.

## Features

- User registration and login using JWT authentication.
- Access token and refresh token management.
- Job application CRUD operations.
- Application status tracking and history.
- PDF resume upload, text extraction, and skill extraction.
- Asynchronous resume parsing using Celery.
- Application statistics, pagination, filtering, and analytics.
- API versioning (V1 and V2) with V1 deprecation headers.
- External job search using the Adzuna API.
- Redis caching for job search results and analytics, and Redis-backed rate limiting.
- Interactive Swagger API documentation and Postman collection.
- CSV import, export, and bulk application status updates.
- Weekly job application digest emails.
- Automated interview reminder emails.
- Admin role management, protected admin APIs, user impersonation, and audit logging.
- Outbound webhooks with HMAC-SHA256 signature verification.
- Slack notifications and automatic webhook retries.
- API rate limiting, security headers, input sanitization, and restricted CORS.
- Scheduled stale application email alerts using Celery Beat.
- Background task monitoring using Flower.
- Optimized analytics queries with a composite PostgreSQL index and performance benchmarking.
- Multi-stage Docker image, full Docker Compose stack, and a `/api/health` health check endpoint.
- PostgreSQL integration testing with Testcontainers and load testing with Locust.
- Automated testing using Pytest and CI using GitHub Actions.

---

## Technology Stack

### Frontend
- React 18
- Vite
- React Router DOM v6
- PropTypes
- React Hooks (`useState`, `useEffect`)
- ESLint
- Prettier

### Backend
- Python
- Flask
- Flask-OpenAPI3
- Gunicorn

### Database and ORM
- PostgreSQL
- SQLite (Testing)
- Flask-SQLAlchemy
- Flask-Migrate
- Alembic

### Authentication and Security
- JWT
- Flask-JWT-Extended
- Token Blocklist
- Flask-Limiter
- Flask-Talisman
- Flask-CORS
- nh3

### Validation and Serialization
- Marshmallow
- Pydantic

### External Integrations
- Adzuna Job Search API
- Slack Incoming Webhooks
- Python Requests

### Caching and Background Processing
- Redis
- Flask-Caching
- Celery
- Celery Beat
- Flower

### Email and Scheduling
- Flask-Mail
- Mailtrap SMTP
- Jinja2
- APScheduler

### PDF Processing
- PyPDF2
- PDF Text Extraction
- Resume Skill Extraction

### Testing and DevOps
- Pytest
- Factory Boy
- Pytest-Cov
- Testcontainers (PostgreSQL integration tests)
- Locust (load testing)
- GitHub Actions
- Docker (multi-stage build)
- Docker Compose
- Postman
- Git and GitHub

## Project Development Progress (Day 1–Day 22)

> **Documentation note:** The supplied README contained detailed day-wise records from Day 12 onward, but did not include individual Day 1–Day 11 entries. The Day 1–Day 8 summary below is therefore a high-level overview of the initial backend foundation, not a reconstructed daily changelog.

## Day 1–Day 8 – Initial Backend Foundation

- Started the Job Application Tracker backend using Python and Flask.
- Established the modular backend structure and REST API foundation.
- Built the core job application management workflow and database-backed application records.
- Developed the initial authentication, validation, and application service foundations.
- Prepared the project for later resume processing, integrations, analytics, and automated testing.

## Day 9 – External Job Search Integration

- Integrated the Adzuna Job Search API.
- Added `GET /api/jobs/search` to search external job opportunities using query and location parameters.
- Added Redis caching for job search results with a 30-minute cache duration.

## Day 10 – Email Notifications

- Integrated Mailtrap SMTP for development email testing.
- Implemented email notification functionality for the application workflow.
- Verified email-related functionality through automated tests.

**Test Results recorded for Day 10:** 92 passed.

## Day 11 – CSV Data Management

- Implemented CSV export for job application records.
- Added CSV import and bulk application status update functionality.
- Added automated tests in `tests/test_csv_api.py`.

**Test Results recorded for Day 11:** 100 passed.

## Day 21 - React 18 Setup & Frontend Tooling

### Features Implemented

**1. React Frontend Setup**
- Created a React 18 application using Vite.
- Configured JavaScript-based frontend development.
- Installed React 18.3.1 and React DOM 18.3.1.
- Installed React Router DOM 6.30.6.

**2. Frontend Folder Structure**
- Created reusable components directory.
- Created pages directory for application screens.
- Created hooks directory for custom React hooks.
- Created services directory for API integration.

**3. React Router Configuration**
- Configured BrowserRouter, Routes, and Route.
- Created four page components:
  - Home (`/`)
  - Login (`/login`)
  - Dashboard (`/dashboard`)
  - Applications (`/applications`)

**4. Code Quality & Formatting**
- Configured ESLint with recommended JavaScript and React Hooks rules.
- Installed Prettier and created `.prettierrc.json`.
- Added formatting and formatting-check scripts.
- Verified ESLint and Prettier.

### Day 21 Verification Results

| Verification | Result |
|---|---|
| React version | 18.3.1 |
| React Router | 6.30.6 |
| ESLint | Passed |
| Prettier | Passed |
| Production build | Successful |
| Home route | Passed |
| Login route | Passed |
| Dashboard route | Passed |
| Applications route | Passed |

### Day 21 Security Note

- `npm audit` reports two moderate vulnerabilities in the React Router v6 dependency.
- Kept React Router v6 to satisfy the Day 21 requirement.
- Avoided force-upgrading to React Router v7 because it would change the requested major version.

### Day 21 Deliverable

Completed React 18 frontend initialization, Vite tooling, React Router v6 configuration, frontend folder structure, ESLint and Prettier setup, and verification of all four application routes.

---

## Day 22 – Reusable React Component Architecture

### Component Architecture

- Created reusable common components:
  - `Button.jsx` – configurable button variants, button types, disabled state, and click handling.
  - `Input.jsx` – reusable labelled input with controlled value and change handling.
  - `Card.jsx` – reusable content card with optional title and custom class name.
  - `Badge.jsx` – reusable badge with configurable visual variants.
- Added application-specific components:
  - `StatusBadge.jsx` – maps application statuses to badge variants.
  - `ApplicationCard.jsx` – displays job title, company, location, applied date, and application status.
- Added PropTypes validation for component props.

### Layout and Routing

- Created a shared `Layout.jsx` component with header, navigation, page content, and footer.
- Used React Router nested routes and `Outlet` to render pages inside the shared layout.
- Kept the Login route outside the common application layout.
- Added a `/components-demo` route.

### React Hooks and Component Demo

- Created `ComponentsDemo.jsx` to demonstrate all reusable components.
- Used `useState` to manage a controlled name input.
- Used `useEffect` to update the browser document title when the name changes.
- Added interactive button handling and sample application data.

### Styling and Verification

- Added reusable component and layout styles in `App.css`.
- Added responsive styling for the application layout.
- Verified the Components Demo page in the browser.
- Tested controlled input updates, document title changes, button click handling, badge variants, and application card rendering.
- Installed `prop-types`.

### Day 22 Verification Results

| Verification | Result |
|---|---|
| Components Demo route | Passed |
| Controlled input with `useState` | Passed |
| Document title update with `useEffect` | Passed |
| Button interaction | Passed |
| Badge and StatusBadge variants | Passed |
| ApplicationCard rendering | Passed |
| Prettier format check | Passed |
| ESLint | Passed |
| Production build | Successful |

### Day 22 Deliverable

Completed reusable React common components, application-specific components, PropTypes validation, shared layout, nested routing, a component showcase page, interactive React Hooks examples, and responsive styling.

# API Endpoints
- `GET /applications/export`
- `POST /applications/import`
- `POST /applications/bulk-status-update`

Added `tests/test_csv_api.py` with eight automated tests.

**Deliverable:** CSV data management and bulk update functionality.

## Day 12 – Analytics Dashboard Backend

### Application Status History
- Created the `ApplicationStatusHistory` database model.
- Stored status entry and exit timestamps and recorded the initial application status.
- Updated status history when the application status changed.
- Integrated history tracking into application creation, updates, CSV import, and bulk status updates.
- Created and executed an Alembic database migration.

### Response Rate Calculation

`Response Rate = (Interview Applications / Total Applications) × 100`

The API calculates the percentage of applications that reached `INTERVIEW` status.

### Time-in-Stage Analysis
- Calculated the average days spent in each application status.
- Used status entry and exit timestamps.
- Used the current time as the end time when no exit timestamp existed (current stage).
- Provided average duration for `APPLIED`, `PHONE_SCREEN`, `INTERVIEW`, `OFFER`, and `REJECTED`.

### Best Day to Apply
- Grouped applications by weekday of the application date.
- Calculated the number of applications submitted on each weekday.
- Identified the weekday with the highest number of applications.

### Analytics API

`GET /api/analytics`

Returns:
- `total_applications`
- `response_rate`
- `average_days_per_status`
- `best_day_to_apply`
- `weekday_application_counts`
- `status_distribution`

**Deliverable:** Application analytics API and status history tracking.

## Day 13 – Admin API and Role Management

### User Role Management
- Added `USER` and `ADMIN` roles to the User model.
- Created and applied database migrations for user roles and audit logs.
- Assigned ADMIN privileges to the administrator account.

### Admin Authorization
- Implemented the `@admin_required` decorator.
- Protected administrator-only endpoints using JWT authentication and role verification.
- Restricted `GET /users` to administrators.

### Admin User Management
- Implemented administrator user deletion.
- Prevented administrators from deleting their own accounts.
- Prevented deletion of the last administrator.
- Implemented user impersonation with dedicated JWT claims.

### Audit Logging
- Created the `AuditLog` model and `record_audit()` helper.
- Recorded user deletion and impersonation actions.
- Stored administrator, target user, action, and timestamp details.
- Preserved audit records after user deletion.

### Automated Testing
Added `tests/test_admin_api.py` with seven tests covering admin authorization, user deletion and related record cleanup, self-deletion prevention, missing user handling, impersonation, impersonation authorization restrictions, and audit log verification.

**Test Results:** 109 passed, 0 failed.

**Deliverable:** Admin role management, protected admin APIs, impersonation, and audit logging.

## Day 14 – Webhooks and Integrations

### Outbound Webhooks
- Triggered webhook events when an application status changed.
- Stored webhook delivery details in the database.

### HMAC Security
- Implemented HMAC-SHA256 signature generation.
- Added signature verification to validate webhook messages.
- Rejected invalid signatures.

### Slack Integration
- Integrated Slack using Incoming Webhooks.
- Automatically sends a Slack notification when an application status changes to `OFFER`.

### Retry Mechanism
- Implemented automatic retries for failed webhook deliveries.
- Configured a maximum of three retries.
- Marks delivery as `FAILED` after all retry attempts fail.

### Background Scheduler and Delivery Tracking
- Integrated APScheduler to process pending webhook deliveries automatically.
- Created the `WebhookDelivery` database model.
- Tracks `PENDING`, `PROCESSING`, `DELIVERED`, and `FAILED` statuses.
- Stores delivery attempts and error details.

### Automated Testing
Added `tests/test_webhook_service.py` with ten tests covering HMAC signature generation, valid and invalid signature verification, webhook event creation, Slack notification queueing, successful delivery, failed delivery and retry scheduling, and the maximum retry limit.

**Test Results:** 119 passed, 0 failed.

**Deliverable:** Webhook integration, HMAC security, Slack notifications, retry handling, and delivery tracking.

## Day 15 – Rate Limiting and Security

### API Rate Limiting
- Integrated Flask-Limiter.
- Configured Redis as the rate-limit storage backend.
- Implemented a limit of 100 requests per minute.
- Used authenticated user identity for rate-limit keys when a bearer token is available.
- Enabled rate-limit response headers.

### Security Headers
- Integrated Flask-Talisman.
- Configured `X-Frame-Options` as `DENY`.
- Configured `X-Content-Type-Options` as `nosniff`.
- Configured `Referrer-Policy` as `strict-origin-when-cross-origin`.
- Kept HTTPS enforcement disabled for local HTTP development.

### XSS Prevention
- Integrated nh3 for input sanitization.
- Created `services/security_service.py`.
- Implemented `sanitize_notes()` to remove HTML tags and attributes from application notes.
- Applied sanitization during application creation and updates.
- Integrated sanitization into Marshmallow schema validation.

### CORS Configuration
- Integrated Flask-CORS.
- Restricted the allowed frontend origin to `http://localhost:3000`.
- Configured permitted request methods and headers.
- Exposed rate-limit response headers.

### Security Testing
- Created `tests/test_security.py`.
- Tested normal text and HTML sanitization.
- Tested script and malicious image tag removal.
- Tested security headers and allowed/blocked CORS origins.
- Verified rate limiting: the first 100 requests succeeded and subsequent requests returned HTTP 429.

**Deliverable:** API rate limiting, Redis-backed request tracking, security headers, XSS protection, CORS configuration, and security tests.

## Day 16 – Background Jobs and Asynchronous Processing

### Celery and Redis Integration
- Integrated Celery for asynchronous background task processing.
- Configured Redis as the message broker and task result backend.
- Added Flask application context support for Celery tasks.

### Asynchronous Resume Parsing
- Updated the resume upload workflow to trigger background processing.
- Implemented the `tasks.parse_resume` Celery task.
- Extracted text from uploaded PDF resumes and identified skills automatically.
- Saved extracted resume text and skills in PostgreSQL.
- Added resume parsing status and parsed timestamp tracking.

### Stale Application Alerts
- Implemented the `tasks.send_stale_application_alerts` task.
- Identifies applications that have not been updated for more than 14 days.
- Sends email reminders to users with eligible stale applications.
- Tracks alert delivery using the `stale_alert_sent_at` field to prevent repeated alerts.
- Excludes applications with `OFFER` and `REJECTED` statuses.

### Celery Beat Scheduling
- Configured Celery Beat for periodic background tasks.
- Scheduled stale application alerts to run daily at 9:00 AM.
- Configured the Asia/Kolkata timezone.

### Flower Monitoring
- Integrated Flower for Celery task monitoring.
- Monitored worker availability and task execution.
- Verified successful background task execution through the Flower dashboard.

### Verification
- Verified the Redis connection and Celery worker availability.
- Uploaded a PDF resume and verified asynchronous parsing through worker logs.
- Confirmed task status as `SUCCESS` in Flower.
- Verified extracted skills were saved in PostgreSQL and parsing status was `COMPLETED`.
- Tested the stale application alert task.

**Test Results:** 128 passed, 0 failed.

**Deliverable:** Asynchronous resume parsing, scheduled stale application email alerts, and Flower-based task monitoring.

## Day 17 – API Versioning and Deprecation

### API Versioning
- Implemented API versioning using Flask `APIBlueprint`.
- Created separate V1 and V2 API blueprints.
- Added `/api/v1/` and `/api/v2/` URL prefixes.
- Enabled V1 and V2 to operate simultaneously.

### V1 Deprecation
- Added a `Deprecation: true` response header to V1 endpoints to notify API consumers.

### V2 Enhancements
- Implemented the V2 applications endpoint with full application responses.
- Added a compact summary response using `?format=summary` (ID, company, role, status, applied date).
- Added input validation for response formats.

### Pagination and Filtering
- Implemented pagination for V1 and V2 endpoints using `page` and `per_page` query parameters.
- Added application status filtering.
- Added pagination metadata to API responses.

### Documentation
- Created `CHANGELOG.md` following Semantic Versioning.
- Created a V1 to V2 API migration guide.
- Documented versioned endpoints and response formats.

### Automated Testing
Created `tests/test_api_versioning.py` covering the V1 response and deprecation header, V2 full and summary responses, invalid response formats, and authentication requirements.

**Test Results:** 133 passed, 0 failed. Overall coverage: 82% (V1: 82%, V2: 79%).

**Deliverable:** Versioned V1/V2 APIs, V1 deprecation headers, compact V2 summary responses, pagination, filtering, migration documentation, and API versioning tests.

## Day 18 – API and Web Performance Optimization

### SQL Query Optimization
- Optimized `GET /api/analytics` using SQL-level aggregation.
- Used `GROUP BY` and `COUNT()` for application status distribution.
- Used `AVG()` for average application duration.
- Used database-level date aggregation for weekday application counts.
- Reduced unnecessary ORM object loading and Python-side processing.

### Composite Database Index
- Added the composite index `ix_job_application_user_status_applied_date` on `user_id`, `status`, and `applied_date`.
- Created and applied an Alembic migration.
- Verified index creation in PostgreSQL.

### Redis Analytics Caching
- Implemented Redis cache HIT and MISS handling.
- Configured a 300-second (5-minute) cache TTL.
- Added cache invalidation when applications are created, updated, or deleted.

### Database Query Profiling
- Measured SQL query count and execution time.
- Captured executed SQL statements.
- Separated analytics aggregation queries from JWT blocklist queries.

### Performance Benchmarking
- Created `scripts/benchmark_analytics.py`.
- Generated 10,000 temporary applications and 10,000 history records.
- Benchmarked cache MISS and cache HIT response times.
- Added automatic benchmark data cleanup.

### Performance Results

| Metric | Result |
|---|---:|
| Benchmark applications | 10,000 |
| Benchmark history records | 10,000 |
| Cache MISS response time | 93.72 ms |
| Cache HIT average | 6.64 ms |
| Cache HIT minimum | 5.06 ms |
| Cache HIT maximum | 10.07 ms |
| SQL queries during profiling | 9 |
| Total SQL execution time | 58.52 ms |

**SQL Query Profile:**
- 3 analytics aggregation queries during a cache MISS.
- 6 JWT blocklist queries across 6 benchmark requests.
- Analytics aggregation queries were skipped on cache HIT requests.

### Verification
- Verified analytics status distribution, average duration, and weekday application counts.
- Tested Redis cache HIT and MISS behavior and cache invalidation.
- Confirmed the PostgreSQL composite index and Alembic migration head.
- Completed the 10,000-record benchmark and confirmed benchmark data cleanup.

**Test Results:** 135 passed, 0 failed (3.15 seconds).

**Deliverable:** SQL analytics optimization, PostgreSQL composite indexing, Redis caching, SQL query profiling, and 10,000-record performance benchmarking.

## Day 19 – Containerisation and Environment Configuration

### Multi-Stage Dockerfile
- Created a multi-stage Dockerfile using Python 3.12 slim.
- Separated dependency installation and runtime stages.
- Used a Python virtual environment inside the container.
- Configured the application to run as a non-root user.
- Used Gunicorn to serve the Flask application.

### Docker Compose Services

| Service | Purpose |
|---|---|
| Flask Web | Runs the Flask REST API |
| PostgreSQL | Stores application data |
| Redis | Provides caching and message broker support |
| Celery Worker | Executes background tasks |
| Celery Beat | Schedules periodic tasks |
| Flower | Monitors Celery workers and tasks |

### Environment Configuration
- Created `.env.example` as an environment variable template.
- Configured database connection using `DATABASE_URL`.
- Configured Redis using `REDIS_URL`.
- Configured Celery broker and result backend URLs.
- Configured JWT, email, and webhook settings using environment variables.
- Added `.dockerignore` to exclude secrets, virtual environments, and unnecessary files from Docker builds.

### Health Check API
- Implemented `GET /api/health`.
- Checks PostgreSQL connectivity using `SELECT 1`.
- Checks Redis connectivity using Redis PING.
- Returns service status as `healthy` or `unhealthy`.
- Returns HTTP 200 when both services are connected and HTTP 503 otherwise.

### Docker Volumes and Health Checks
- Configured persistent PostgreSQL storage using a named volume.
- Configured persistent upload storage.
- Added PostgreSQL and Redis health checks.
- Configured Flask Web and Flower health checks.
- Used Docker Compose service dependencies to control startup order.

### Verification
- Successfully built all four application Docker images.
- Started all six services using Docker Compose.
- Verified PostgreSQL and Redis health.
- Verified the Flask API health endpoint.
- Verified Celery Worker connectivity using `inspect ping`.
- Confirmed one online worker in the Flower dashboard.
- Successfully executed the automated test suite inside the Docker Web container.

**Test Results:**

| Metric | Result |
|---|---:|
| Total tests passed | 135 |
| Failed tests | 0 |
| Execution time | 21.97 seconds |
| Warnings | 180 |

**Deliverable:** Docker containerisation, multi-stage image building, environment configuration, Docker Compose orchestration, service health checks, Celery monitoring, and container-based automated testing.

## Day 20 – Integration Testing, API Versioning Tests and Load Testing

### PostgreSQL Integration Testing
- Integrated Testcontainers for PostgreSQL-based integration testing.
- Added an environment variable to enable PostgreSQL integration tests.
- Verified application database operations against a real PostgreSQL container.
- Kept SQLite-based tests available for faster local testing.

### API Versioning Tests
- Added automated tests for V1 and V2 API endpoints.
- Verified V1 deprecation response headers.
- Tested V2 full and summary response formats.
- Tested invalid format handling.
- Verified JWT authentication for versioned endpoints.

### Load Testing with Locust
- Created `locustfile.py` for API performance testing.
- Configured authenticated test users.
- Executed a five-minute load test with 50 concurrent users.
- Tested API endpoints under concurrent requests.

**Test Results:**

| Metric | Result |
|---|---:|
| Automated tests passed | 135 |
| Failed tests | 0 |
| PostgreSQL integration tests | 135 passed |
| API versioning tests | 5 passed |
| Concurrent Locust users | 50 |
| Load test duration | 5 minutes |
| Total load test requests | 7,395 |
| Load test failures | 0 |
| Aggregate P95 response time | 32 ms |
| Aggregate P99 response time | 100 ms |
| Maximum response time | 860 ms |

**Deliverable:** PostgreSQL integration testing, automated API versioning tests, and Locust-based load testing. Verified the application with 135 passing tests and completed a 50-user load test with zero failures.

---

# API Endpoints

## Authentication APIs
| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a user |
| POST | `/auth/login` | User login |
| POST | `/auth/refresh` | Refresh access token |
| POST | `/auth/logout` | Revoke authentication token |

## Job Application APIs
| Method | Endpoint | Description |
|---|---|---|
| GET | `/applications` | Retrieve applications with pagination |
| POST | `/applications` | Create application |
| GET | `/applications/stats` | Application statistics |
| GET | `/applications/{application_id}` | Retrieve application |
| PATCH | `/applications/{application_id}` | Update application |
| DELETE | `/applications/{application_id}` | Delete application |

## Versioned Application APIs
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/v1/applications` | V1 applications list (deprecated, returns `Deprecation: true`) |
| GET | `/api/v2/applications` | V2 applications list with pagination and status filtering |
| GET | `/api/v2/applications?format=summary` | Compact summary response (ID, company, role, status, applied date) |

Query parameters: `page`, `per_page`, `status`, `format` (V2 only).

## Resume APIs
| Method | Endpoint | Description |
|---|---|---|
| POST | `/applications/{application_id}/resume` | Upload PDF resume |
| GET | `/applications/{application_id}/skills` | Retrieve extracted resume skills |
| GET | `/files/{filename}` | Access uploaded file where supported |

## External Job Search API
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/jobs/search` | Search external jobs using Adzuna |

## CSV APIs
| Method | Endpoint | Description |
|---|---|---|
| GET | `/applications/export` | Export applications as CSV |
| POST | `/applications/import` | Import applications using CSV |
| POST | `/applications/bulk-status-update` | Update multiple application statuses |

## Analytics API
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/analytics` | Retrieve application analytics (Redis cached, 5-minute TTL) |

## Health Check API
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | Checks PostgreSQL and Redis connectivity. Returns `200` (healthy) or `503` (unhealthy) |

## Admin APIs
| Method | Endpoint | Description |
|---|---|---|
| GET | `/users` | List all users (Admin only) |
| DELETE | `/admin/users/<user_id>` | Delete a user (Admin only) |
| POST | `/admin/users/<user_id>/impersonate` | Impersonate a user (Admin only) |

All protected endpoints require JWT authentication. Admin endpoints additionally require administrator authorization.

---

# Project Structure

```text
Job-Application-Tracker/
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   │   ├── Button.jsx
│   │   │   │   ├── Input.jsx
│   │   │   │   ├── Card.jsx
│   │   │   │   └── Badge.jsx
│   │   │   └── applications/
│   │   │       ├── StatusBadge.jsx
│   │   │       └── ApplicationCard.jsx
│   │   ├── layouts/
│   │   │   └── Layout.jsx
│   │   ├── pages/
│   │   │   └── ComponentsDemo.jsx
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│
├── .github/
│   └── workflows/
│       └── tests.yml
│
├── api/
├── auth/
├── migrations/
│   └── versions/
├── models/
├── schemas/
├── scripts/
│   └── benchmark_analytics.py
├── services/
├── templates/
│   └── emails/
├── tests/
├── postman/
├── uploads/
│
├── app.py
├── run.py
├── celery_app.py
├── tasks.py
├── seed.py
├── locustfile.py
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env.example
├── requirements.txt
├── CHANGELOG.md
├── .coveragerc
├── .gitignore
└── README.md
```

*Note: This is a representative project structure. Some folders and files may vary as the project evolves.*

---

# Installation and Setup

## Prerequisites
- Python 3.10+ (the Docker image uses Python 3.12)
- Docker Desktop
- Git
- PostgreSQL and Redis (provided by Docker Compose; install locally only if you are not using Docker)

You can run the project in two ways: **with Docker (recommended)** or **locally with a virtual environment**.

## 1. Clone Repository

```bash
git clone https://github.com/Prasanna-20740/Job-Application-Tracker.git
cd Job-Application-Tracker
```

## 2. Configure Environment Variables

Copy the template and fill in your own values (see [Environment Configuration](#environment-configuration)):

```bash
cp .env.example .env
```

On Windows PowerShell: `Copy-Item .env.example .env`

## Option A – Run with Docker (Recommended)

Build and start all services (Flask Web, PostgreSQL, Redis, Celery Worker, Celery Beat, Flower):

```bash
docker compose up -d --build
docker compose ps
```

Apply database migrations (if they are not applied automatically on startup):

```bash
docker compose exec web flask --app app db upgrade
```

Check the health endpoint:

```bash
curl http://127.0.0.1:5000/api/health
```

> `web` is the Flask service name in `docker-compose.yml`. Adjust it if your service is named differently.

## Option B – Run Locally

### Create and activate a virtual environment

```bash
python -m venv .venv
```

Windows PowerShell:

```powershell
.venv\Scripts\Activate.ps1
```

### Install dependencies

```bash
pip install -r requirements.txt
```

### Start PostgreSQL and Redis

```bash
docker compose up -d postgres redis
docker compose ps
```

Verify Redis:

```bash
docker exec job_tracker_redis redis-cli ping
```

Expected output:

```text
PONG
```

### Run database migrations

```bash
flask --app app db upgrade
```

### Start the Flask application

```bash
python app.py
```

Application URL: `http://127.0.0.1:5000`

Swagger UI: `http://127.0.0.1:5000/openapi/swagger`

---

# Environment Configuration

Copy `.env.example` to `.env` in the project root and replace the placeholders.

Example placeholders:

```env
# Database
DATABASE_URL=postgresql://your_db_user:your_db_password@localhost:5432/your_db_name

# Redis
REDIS_URL=redis://localhost:6379/0

# Celery
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0

# JWT
JWT_SECRET_KEY=your_jwt_secret_key

# Adzuna API
ADZUNA_APP_ID=your_adzuna_app_id
ADZUNA_APP_KEY=your_adzuna_app_key

# Mailtrap SMTP
MAIL_SERVER=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USERNAME=your_mailtrap_username
MAIL_PASSWORD=your_mailtrap_password
MAIL_USE_TLS=True
MAIL_USE_SSL=False
MAIL_DEFAULT_SENDER=testing@example.com

# Webhooks
WEBHOOK_SECRET=your_webhook_signing_secret
SLACK_WEBHOOK_URL=your_slack_incoming_webhook_url
```

> Inside Docker Compose, use the service hostnames (for example `postgres` and `redis`) instead of `localhost` in `DATABASE_URL`, `REDIS_URL`, and the Celery URLs. Keep the variable names consistent with your `.env.example`.

**Security:** Never commit `.env` or real API credentials to GitHub. Use placeholder values in `.env.example`. `.dockerignore` keeps secrets out of Docker builds.

---

# Running the Application

## With Docker Compose

```bash
docker compose up -d --build
```

This starts all six services:

| Service | Purpose |
|---|---|
| Flask Web | REST API (served with Gunicorn) |
| PostgreSQL | Database |
| Redis | Cache, rate limiting, and Celery broker |
| Celery Worker | Background tasks |
| Celery Beat | Scheduled tasks |
| Flower | Task monitoring at `http://127.0.0.1:5555` |

Useful commands:

```bash
docker compose logs -f
docker compose down
```

## Locally (without Docker for the app)

Start Docker services for PostgreSQL and Redis, then apply migrations:

```bash
docker compose up -d postgres redis
flask --app app db upgrade
```

Start the Flask application:

```bash
python app.py
```

Start the Celery worker (Windows):

```bash
celery -A celery_app.celery worker --loglevel=info --pool=solo
```

Start Celery Beat:

```bash
celery -A celery_app.celery beat --loglevel=info
```

Start Flower monitoring:

```bash
celery -A celery_app.celery flower --port=5555
```

Flower Dashboard: `http://127.0.0.1:5555`

Run Flask, the Celery worker, and Celery Beat in separate terminals. Start Flower in another terminal when task monitoring is required.

Run the analytics benchmark (optional):

```bash
python scripts/benchmark_analytics.py
```

---

# Email Notification System

## Weekly Digest
- Runs every Monday at 9:00 AM.
- Retrieves applications updated during the previous seven days.
- Sends an HTML summary email with application details.

## Interview Reminder
- The scheduler checks every five minutes.
- Finds interviews approximately 24 hours before their scheduled time.
- Sends an HTML reminder email.
- Updates the `reminder_sent` database field after successful delivery.

## Stale Application Alert
- Celery Beat schedules the alert task daily at 9:00 AM (Asia/Kolkata).
- Finds applications that have not been updated for more than 14 days.
- Excludes `OFFER` and `REJECTED` applications.
- Uses `stale_alert_sent_at` to prevent duplicate alerts.

Mailtrap Email Sandbox was used to verify SMTP connectivity, weekly digest delivery, interview reminder delivery, Jinja2 dynamic content, and HTML email rendering.

---

# Security Implementation

| Security Feature | Implementation |
|---|---|
| Authentication | Flask-JWT-Extended |
| Token Revocation | JWT Token Blocklist |
| Role-Based Access | Admin Authorization |
| API Rate Limiting | Flask-Limiter and Redis |
| Security Headers | Flask-Talisman |
| Input Sanitization | nh3 |
| Cross-Origin Protection | Flask-CORS |
| Webhook Verification | HMAC-SHA256 |
| Container Security | Non-root user in Docker image, `.dockerignore` for secrets |

The local development configuration uses HTTP. HTTPS enforcement should be configured appropriately when deploying to production.

---

# Automated Testing

Run all tests:

```bash
pytest -q
```

Run tests with coverage:

```bash
pytest --cov=app --cov=services --cov-report=term-missing
```

Run tests inside the Docker Web container:

```bash
docker compose exec web pytest -q
```

Run individual test modules:

```bash
pytest tests/test_auth.py -v
pytest tests/test_csv_api.py -v
pytest tests/test_analytics_api.py -v
pytest tests/test_admin_api.py -v
pytest tests/test_webhook_service.py -v
pytest tests/test_security.py -v
pytest tests/test_api_versioning.py -v
```

## PostgreSQL Integration Tests

Integration tests run against a real PostgreSQL container using Testcontainers. Docker must be running. Enable them with the environment variable defined in your test configuration (for example in `tests/conftest.py`), then run:

```bash
pytest -q
```

SQLite-based tests remain the default for faster local runs.

## Backend Test Results – Day 20

| Metric | Result |
|---|---:|
| Total Tests Passed | 135 |
| Tests Failed | 0 |
| PostgreSQL Integration Tests | 135 passed |
| Overall Coverage (Day 17) | 82% |
| Security Tests | Passed |
| Webhook Tests | Passed |
| Admin API Tests | Passed |
| Authentication Tests | Passed |
| API Versioning Tests | 5 passed |
| Application API Tests | Passed |

### Frontend Verification – Day 22

| Check | Result |
|---|---|
| ESLint | Passed |
| Prettier format check | Passed |
| Vite production build | Successful |
| Components Demo interaction checks | Passed |

---

# Load Testing

Load testing is done with Locust using `locustfile.py`.

Start the application, then run:

```bash
locust -f locustfile.py --host http://127.0.0.1:5000
```

Open the Locust web UI at `http://localhost:8089`.

### Load Test Results (50 concurrent users, 5 minutes)

| Metric | Result |
|---|---:|
| Total requests | 7,395 |
| Failures | 0 |
| Aggregate P95 response time | 32 ms |
| Aggregate P99 response time | 100 ms |
| Maximum response time | 860 ms |

---

# Project Status

**Development Progress: Day 1 – Day 22 completed.** The backend milestones and React frontend foundation, reusable component architecture, and component demo page have been completed.

### Major Milestones
- Modular Flask backend architecture with a service layer.
- PostgreSQL database and SQLAlchemy ORM with Alembic migrations.
- RESTful CRUD APIs and Swagger documentation.
- PDF resume upload, text extraction, and skill extraction.
- JWT authentication and token revocation.
- Redis caching and external job search.
- Automated email notifications and interview reminders.
- CSV import, export, and bulk updates.
- Application analytics and status history.
- Admin role management and audit logging.
- Webhook and Slack integration with HMAC signature verification and retry handling.
- API rate limiting and security hardening.
- Celery and Redis background task processing with Flower monitoring.
- Asynchronous resume parsing and scheduled stale application alerts.
- API versioning (V1/V2) with deprecation headers and a migration guide.
- SQL query optimization, composite indexing, Redis analytics caching, and performance benchmarking.
- Docker containerisation with a multi-stage Dockerfile, six-service Docker Compose stack, and a health check API.
- PostgreSQL integration testing with Testcontainers and Locust load testing (50 users, zero failures).
- Automated testing and GitHub Actions CI.
- React 18 frontend initialized with Vite and React Router v6.
- Frontend code quality configured with ESLint and Prettier.
- Reusable React components with PropTypes, shared layout, nested routing, React Hooks demonstrations, and a Components Demo page.

### Future Enhancements
- Deployment and production configuration (HTTPS enforcement, production settings).
- Monitoring and logging improvements.
- Further security hardening.

---

# Developer

**Prasanna P**

- **GitHub:** https://github.com/Prasanna-20740
- **LinkedIn:** https://www.linkedin.com/in/prasanna-p20/
- **Portfolio:** https://prasanna-p.vercel.app/

---

*Developed as a hands-on Python Flask SaaS project, focusing on backend development, REST API design, API versioning, database management and optimization, authentication, external API integration, caching, email automation, analytics, webhooks, security implementation, background processing, containerisation, automated testing, load testing, and CI/CD.*
