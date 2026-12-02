# Job Application Tracker

A full-stack Job Application Tracker built with **Flask, Python, PostgreSQL, Redis, React, and Docker**. This application helps users manage job applications, track application statuses, monitor progress, and organize their job search in one place.

**Developer:** Prasanna P  
**Project Duration:** Day 1 – Day 23  
**Current Stage:** Backend development completed through Day 20; frontend development completed through Day 23.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Features](#features)
3. [Technology Stack](#technology-stack)
4. [Development Progress](#development-progress)
5. [System Architecture](#system-architecture)
6. [Project Structure](#project-structure)
7. [Installation and Setup](#installation-and-setup)
8. [Environment Variables](#environment-variables)
9. [Running the Application](#running-the-application)
10. [API Documentation](#api-documentation)
11. [Testing](#testing)
12. [Frontend Development](#frontend-development)
13. [Security](#security)
14. [Future Enhancements](#future-enhancements)
15. [Developer](#developer)

---

## Project Overview

The Job Application Tracker is a full-stack web application designed to simplify the job search process.

Users can maintain job application records, update application statuses, view analytics, and manage their job search activities.

The backend is developed using Flask and PostgreSQL, with Redis for caching and background task support. The frontend is built using React and Vite.

The project follows a day-by-day development approach, covering backend development, API design, authentication, database management, testing, Docker deployment preparation, and frontend development.

## Features

### Backend Features

- RESTful API development using Flask.
- PostgreSQL database integration.
- JWT-based authentication.
- Access and refresh token support.
- Job application CRUD operations.
- Application status tracking.
- Job search API integration using Adzuna.
- Redis caching.
- Email reminders using Mailtrap.
- CSV application export.
- Application analytics and statistics.
- Application status history.
- Admin role and audit logging.
- Webhook integration with HMAC verification.
- API rate limiting.
- API versioning (V1 and V2).
- Celery background task processing.
- Docker containerization.
- PostgreSQL integration testing.
- Locust performance testing.

### Frontend Features

- React 18 with Vite.
- React Router DOM navigation.
- Reusable UI components.
- Login page.
- Dashboard page.
- Applications page.
- Controlled form inputs.
- React Hook Form integration.
- Zod schema validation.
- Inline validation error messages.
- API integration for login and application creation.
- Responsive form styling.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Backend | Python, Flask |
| Frontend | React 18, JavaScript |
| Build Tool | Vite |
| Routing | React Router DOM |
| Form Management | React Hook Form |
| Validation | Zod |
| Database | PostgreSQL |
| Cache | Redis |
| Authentication | JWT |
| Background Tasks | Celery |
| Task Monitoring | Flower |
| API Testing | Postman |
| Automated Testing | Pytest |
| Performance Testing | Locust |
| Integration Testing | Testcontainers |
| Containerization | Docker, Docker Compose |
| API Documentation | OpenAPI, Swagger |
| Version Control | Git, GitHub |
| Code Quality | ESLint, Prettier |

---

## Development Progress

### Backend Development — Days 1 to 20

#### Day 1–5: Project Foundation

- Started the Job Application Tracker project.
- Established the Python backend development environment.
- Created the Flask application structure.
- Started backend API development.
- Prepared database integration and application foundations.

#### Day 6–8: Backend Development

- Continued REST API development.
- Developed application management functionality.
- Worked on database operations and backend integration.
- Prepared authentication and application workflows.

#### Day 9: External Job Search API

- Integrated the Adzuna Job Search API.
- Implemented job search functionality.
- Added query and location-based job searches.
- Implemented Redis caching with a 30-minute TTL.

Example:

`GET /api/jobs/search?q=python&location=chennai`

#### Day 10: Email Notifications

- Integrated Mailtrap for email testing.
- Implemented email reminder functionality.
- Added automated test coverage.

#### Day 11: CSV Export

- Implemented CSV export functionality.
- Added application data export.
- Expanded backend test coverage.

#### Day 12: Analytics and Status History

- Implemented application analytics.
- Added application status history.
- Created database migration for tracking status changes.
- Added database support for analytics.

#### Day 13: Admin Functionality

- Implemented USER and ADMIN roles.
- Added admin-related functionality.
- Implemented audit logging.
- Added user impersonation functionality.

#### Day 14: Webhooks

- Implemented webhook functionality.
- Added HMAC signature verification.
- Integrated Slack webhook notifications.
- Implemented retry handling with a maximum of three retries.

#### Day 15: API Security

- Implemented API rate limiting.
- Configured a limit of 100 requests per minute.
- Added security headers using Flask-Talisman.
- Configured CORS.
- Added HTML sanitization using nh3.

#### Day 16: Background Tasks

- Integrated Celery.
- Configured Redis as the Celery broker and result backend.
- Added Flower for task monitoring.
- Implemented resume parsing and stale application alert tasks.
- Configured the Asia/Kolkata timezone.

#### Day 17: API Versioning

- Implemented API V1 and V2.
- Added versioned application endpoints.
- Added a deprecation header for V1.
- Implemented summary response formatting in V2.
- Updated API documentation.

Example endpoints:

- `/api/v1/applications`
- `/api/v2/applications`

#### Day 18: Analytics Optimization

- Implemented Redis caching for analytics.
- Added cache invalidation when applications are created, updated, or deleted.
- Added SQL aggregation for analytics.
- Created a database index for application analytics.
- Benchmarked analytics using 10,000 application records and history records.

Performance observations:

| Metric | Result |
|---|---:|
| Cache miss | 93.72 ms |
| Cache hit average | 6.64 ms |
| Cache hit range | 5.06–10.07 ms |

#### Day 19: Docker Containerization

- Created a multi-stage Dockerfile.
- Used Python 3.12 slim as the base image.
- Configured Gunicorn.
- Configured non-root container execution.
- Created Docker Compose services for:
  - PostgreSQL
  - Redis
  - Flask Web Application
  - Celery Worker
  - Celery Beat
  - Flower
- Added `.env.example`.
- Added `.dockerignore`.
- Verified container health and Celery connectivity.

#### Day 20: Integration and Load Testing

- Integrated Testcontainers for PostgreSQL integration testing.
- Added Locust performance testing.
- Created a custom `JobTrackerUser` load-testing class.
- Configured test credentials through environment variables.
- Executed a smoke test with five users for 30 seconds.
- Generated OpenAPI documentation.
- Performed API load testing and reviewed performance reports.

### Frontend Development — Days 21 to 23

#### Day 21: React Application Setup

- Initialized React 18 using Vite.
- Installed React Router DOM.
- Configured application routing.
- Created initial pages:
  - Home
  - Login
  - Dashboard
  - Applications
- Configured ESLint and Prettier.
- Created the frontend project structure.

#### Day 22: Component Architecture

- Developed reusable React components.
- Created Button, Input, Card, and Badge components.
- Implemented StatusBadge.
- Implemented ApplicationCard.
- Created a components demonstration page.
- Added PropTypes.
- Practiced React `useState` and `useEffect`.
- Verified ESLint and production build.

#### Day 23: React Forms and Validation

- Implemented controlled form inputs using `useState`.
- Integrated React Hook Form.
- Implemented Zod schema validation.
- Integrated Zod with React Hook Form using `zodResolver`.
- Created the Add Application form.
- Added fields for:
  - Company name
  - Job role
  - Application status
  - Application date
  - Notes
- Implemented inline validation errors.
- Added client-side validation before API submission.
- Integrated the login API.
- Integrated the application creation API.
- Configured Vite API proxy.
- Tested successful login and application creation.

**Day 23 validation results:**

- ESLint: Passed
- Vite production build: Passed
- Login API: Tested successfully
- Add Application API: Tested successfully
- GitHub commit: `08c3b91`

---

## System Architecture

The application uses a frontend-backend architecture.

```text
                 React Frontend
                      |
                 Vite Dev Server
                      |
                 API Requests
                      |
                 Flask Backend
                      |
          +-----------+-----------+
          |           |           |
      PostgreSQL    Redis      Celery
          |           |           |
      App Data      Cache     Background
                              Tasks
                                  |
                                Flower
```

### Architecture Components

**React Frontend**
- Handles user interface and navigation.
- Manages forms and validation.
- Communicates with backend APIs.

**Flask Backend**
- Provides REST APIs.
- Handles authentication and business logic.
- Manages application data.

**PostgreSQL**
- Stores application and user data.
- Supports analytics and status history.

**Redis**
- Provides caching.
- Supports Celery background task processing.

**Celery**
- Executes background tasks.
- Supports scheduled and asynchronous processing.

**Docker**
- Runs the backend and supporting services in containers.

---

## Project Structure

```text
Job-Application-Tracker/
│
├── api/
│   ├── v1/
│   └── v2/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── applications/
│   │   │   │   └── ApplicationForm.jsx
│   │   │   ├── Button.jsx
│   │   │   ├── Input.jsx
│   │   │   ├── Card.jsx
│   │   │   └── Badge.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── Home.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   └── Applications.jsx
│   │   │
│   │   ├── schemas/
│   │   │   └── applicationSchema.js
│   │   │
│   │   ├── services/
│   │   │   ├── authService.js
│   │   │   └── applicationService.js
│   │   │
│   │   ├── App.jsx
│   │   └── App.css
│   │
│   ├── package.json
│   └── vite.config.js
│
├── migrations/
├── tests/
├── reports/
├── Dockerfile
├── docker-compose.yml
├── .dockerignore
├── .env.example
├── locustfile.py
├── requirements.txt
└── README.md
```

*Note: This is a simplified overview of the main project directories and files.*

---

## Installation and Setup

### Prerequisites

Install the following tools:

- Python 3.12
- Node.js and npm
- Docker Desktop
- Git
- PostgreSQL (optional for local development because Docker Compose provides the database)
- VS Code

### 1. Clone the Repository

```bash
git clone https://github.com/Prasanna-20740/Job-Application-Tracker.git
```

Navigate to the project:

```bash
cd Job-Application-Tracker
```

### 2. Backend Setup

Create a virtual environment:

```powershell
python -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r requirements.txt
```

### 3. Environment Configuration

Create your local `.env` file using `.env.example`.

Configure the database, Redis, JWT, email, external API, and other required settings.

Do not commit your actual `.env` file or expose credentials.

### 4. Frontend Setup

Navigate to the frontend:

```powershell
cd frontend
```

Install dependencies:

```powershell
npm install
```

Return to the root directory when required:

```powershell
cd ..
```

---

## Running the Application

### Start Docker Services

From the project root:

```powershell
docker compose up -d --build
```

Check running containers:

```powershell
docker compose ps
```

### Backend Health Check

Open:

`http://127.0.0.1:5000/api/health`

### Swagger API Documentation

Open:

`http://127.0.0.1:5000/openapi/swagger`

### Start the React Frontend

Open another terminal:

```powershell
cd frontend
```

Run:

```powershell
npm run dev
```

Vite will display the local frontend URL in the terminal, usually:

`http://localhost:5173`

---

## API Documentation

The backend provides REST API endpoints for authentication, application management, job search, analytics, and other operations.

### Main API Routes

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/login` | User login |
| GET | `/api/jobs/search` | Search external jobs |
| GET | `/applications` | Retrieve applications |
| POST | `/applications` | Create application |
| GET | `/applications/{application_id}` | Retrieve application details |
| PUT/PATCH | `/applications/{application_id}` | Update application |
| DELETE | `/applications/{application_id}` | Delete application |
| GET | `/applications/export` | Export applications |
| GET | `/applications/stats` | Application statistics |
| GET | `/api/analytics` | Analytics |

Authentication and other API routes may require a valid JWT access token.

For complete request and response details, use the Swagger documentation.

---

## Testing

### Backend Testing

The project uses Pytest for automated backend testing.

Run:

```powershell
pytest -v
```

Run with coverage:

```powershell
pytest --cov=. --cov-report=term-missing
```

Run PostgreSQL integration tests when Docker is available:

```powershell
$env:RUN_POSTGRES_INTEGRATION="1"
pytest -v
```

### Frontend Testing

Navigate to the frontend:

```powershell
cd frontend
```

Run ESLint:

```powershell
npm run lint
```

Create a production build:

```powershell
npm run build
```

### Performance Testing

The project uses Locust for API load testing.

Run:

```powershell
locust -f locustfile.py
```

The Locust web interface is generally available at:

`http://localhost:8089`

Configure the test credentials using environment variables. Never place real passwords directly in the Locust source code.

---

## Security

Security measures implemented in the project include:

- JWT-based authentication.
- Access and refresh token handling.
- Role-based authorization.
- API rate limiting.
- CORS configuration.
- Security headers.
- HTML sanitization.
- HMAC webhook signature verification.
- Non-root Docker container execution.
- Environment-based configuration.
- Audit logging.

Never upload passwords, JWT tokens, secret keys, or production credentials to GitHub.

---

## Future Enhancements

Planned improvements for future development:

- Complete frontend dashboard integration.
- Display job application records dynamically.
- Implement application update and delete forms.
- Add protected frontend routes.
- Implement authentication state management.
- Add dashboard analytics charts.
- Improve responsive UI design.
- Add frontend automated testing.
- Add CI/CD improvements.
- Prepare production deployment.
- Improve application monitoring and logging.

---

## Developer

**Prasanna P**

B.Tech — Artificial Intelligence and Data Science

- **GitHub:** https://github.com/Prasanna-20740
- **LinkedIn:** https://www.linkedin.com/in/prasanna-p20/
- **Portfolio:** https://prasanna-p.vercel.app/

---

## Project Repository

GitHub: https://github.com/Prasanna-20740/Job-Application-Tracker

---

**Built with Python, Flask, React, PostgreSQL, Redis, and Docker.**

*This project is being developed incrementally as a practical full-stack software engineering project.*
