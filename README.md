# Job Application Tracker

A full-stack Job Application Tracker built with **Python, Flask, PostgreSQL, Redis, React, and Docker**. The application helps users manage job applications, track application statuses, monitor progress, organize their job search, and receive real-time notifications in one place.

**Developer:** Prasanna P  
**Project Duration:** Day 1 – Day 32  
**Current Stage:** Backend development completed through Day 20; frontend development completed through Day 32, including analytics dashboard, resume management, external job search, and real-time notifications.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Features](#features)
3. [Technology Stack](#technology-stack)
4. [Development Progress](#development-progress)
5. [System Architecture](#system-architecture)
6. [Project Structure](#project-structure)
7. [Installation and Setup](#installation-and-setup)
8. [Running the Application](#running-the-application)
9. [API Documentation](#api-documentation)
10. [Testing](#testing)
11. [Security](#security)
12. [Future Enhancements](#future-enhancements)
13. [Developer](#developer)

---

## Project Overview

The Job Application Tracker is a full-stack web application designed to simplify and organize the job search process.

Users can maintain job application records, update application statuses, view analytics, upload resumes, search for external job opportunities, and receive real-time notifications when their application status changes.

The backend is developed using Flask and PostgreSQL, with Redis for caching, Pub/Sub messaging, and background task support. The frontend is built using React and Vite, with client-side routing, authentication, state management, form validation, interactive data tables, analytics charts, resume management, and job search functionality.

The project follows a day-by-day development approach covering backend development, API design, authentication, database management, testing, Docker containerization, and frontend development.

## Features

### Backend Features

- RESTful API development using Flask.
- PostgreSQL database integration.
- JWT-based authentication.
- Access and refresh token support.
- Job application CRUD operations.
- Application status tracking and status history.
- Job search API integration using Adzuna.
- Redis caching.
- Redis Pub/Sub for real-time notification events.
- Email reminders using Mailtrap.
- CSV application export.
- Application analytics and statistics.
- Resume upload and delete APIs (PDF only, maximum 5 MB).
- Asynchronous resume parsing using Celery.
- Admin and user roles.
- Audit logging and user impersonation functionality.
- Webhook integration with HMAC verification.
- Slack webhook notifications and retry handling.
- API rate limiting and security configuration.
- API versioning (V1 and V2).
- Celery background task processing and scheduling.
- Flower task monitoring.
- Persistent notification storage using PostgreSQL.
- Notification APIs for retrieving notifications and unread counts.
- Mark individual notifications as read.
- Mark all notifications as read.
- Authenticated Server-Sent Events (SSE) endpoint for real-time updates.
- Docker containerization with Docker Compose.
- PostgreSQL integration testing using Testcontainers.
- API performance testing using Locust.

### Frontend Features

- React application built with Vite.
- React Router navigation.
- Login and authentication flow.
- JWT access/refresh token handling.
- Protected routes.
- Logout functionality.
- Axios API integration with request and response interceptors.
- Zustand global state management with DevTools support.
- Dashboard with application statistics and application records.
- Add Application form using React Hook Form and Zod.
- Client-side form validation and inline error messages.
- Responsive UI using Tailwind CSS v4.
- Reusable UI components and shadcn UI components.
- Light/dark theme support.
- Toast notifications using Sonner.
- Applications data table using TanStack Table v8.
- Column sorting and company-name search.
- Pagination with 10 applications per page.
- Individual row selection and current-page select-all.
- Partial-selection (indeterminate) checkbox state.
- Selection retained while navigating between pages.
- CSV export for all displayed data, filtered data, or selected rows.
- Analytics dashboard with interactive Recharts visualizations.
- Weekly applications bar chart.
- Application status distribution pie chart.
- Average days per status chart.
- Weekday application count chart.
- Resume upload with drag-and-drop support.
- Resume upload progress indicator and delete confirmation.
- External job search using Adzuna API.
- Debounced keyword and location search.
- Track This Job workflow with application form pre-filling.
- Real-time notification delivery using SSE.
- Notification Bell with unread count badge.
- Notification dropdown with notification details.
- Mark as Read and Mark All as Read functionality.
- Real-time toast alerts when new notifications arrive.
- Authenticated notification stream integration.
- Responsive notification interface.

---

## Technology Stack

| Category | Technologies |
|---|---|
| Backend | Python, Flask |
| Frontend | React, JavaScript |
| Build Tool | Vite |
| Routing | React Router DOM |
| API Client | Axios |
| State Management | Zustand |
| Data Table | TanStack Table v8 |
| Charts | Recharts |
| File Upload | React Dropzone |
| UI Styling | Tailwind CSS v4 |
| UI Components | shadcn UI, Base UI |
| Forms | React Hook Form |
| Validation | Zod |
| Notifications | Sonner |
| Theme Management | next-themes |
| Database | PostgreSQL |
| Cache and Messaging | Redis |
| Authentication | JWT |
| Real-Time Communication | Server-Sent Events (SSE) |
| Background Tasks | Celery |
| Task Monitoring | Flower |
| API Testing | Swagger / OpenAPI |
| Automated Backend Testing | Pytest |
| Integration Testing | Testcontainers |
| Performance Testing | Locust |
| Containerization | Docker, Docker Compose |
| Version Control | Git, GitHub |
| Frontend Code Quality | ESLint, Prettier |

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
- Added query- and location-based job searches.
- Implemented Redis caching with a 30-minute TTL.

Example:

```http
GET /api/jobs/search?q=python&location=chennai
```

#### Day 10: Email Notifications

- Integrated Mailtrap for email testing.
- Implemented email reminder functionality.
- Added automated test coverage.

#### Day 11: CSV Export

- Implemented backend CSV export functionality.
- Added application data export.
- Expanded backend test coverage.

#### Day 12: Analytics and Status History

- Implemented application analytics.
- Added application status history.
- Created a database migration for tracking status changes.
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
- Created Docker Compose services for PostgreSQL, Redis, Flask Web Application, Celery Worker, Celery Beat, and Flower.
- Added `.env.example` and `.dockerignore`.
- Verified container health and Celery connectivity.

#### Day 20: Integration and Load Testing

- Integrated Testcontainers for PostgreSQL integration testing.
- Added Locust performance testing.
- Created a custom `JobTrackerUser` load-testing class.
- Configured test credentials through environment variables.
- Executed a smoke test with five users for 30 seconds.
- Generated OpenAPI documentation.
- Performed API load testing and reviewed performance reports.

### Frontend Development — Days 21 to 32

#### Day 21: React Application Setup

- Initialized the React application using Vite.
- Installed React Router DOM.
- Configured application routing.
- Created initial pages: Home, Login, Dashboard, and Applications.
- Configured ESLint and Prettier.
- Created the frontend project structure.

#### Day 22: Component Architecture

- Developed reusable React components.
- Created Button, Input, Card, and Badge components.
- Implemented StatusBadge and ApplicationCard.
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
- Added fields for company name, job role, application status, application date, and notes.
- Implemented inline validation errors.
- Added client-side validation before API submission.
- Integrated the login API and application creation API.
- Configured the Vite API proxy.
- Tested successful login and application creation.

#### Day 24: Axios API Integration and Dashboard Data

- Configured an Axios API instance with a base URL.
- Added a JWT request interceptor to attach the access token.
- Added a response interceptor to handle unauthorized responses.
- Created and integrated authentication and application hooks.
- Added loading and error states.
- Implemented optimistic application-status updates.
- Connected the Dashboard to the Flask backend.
- Displayed real application data from the API.
- Verified ESLint and the production build.

#### Day 25: Frontend Authentication Flow

- Implemented the frontend login flow using the backend login API.
- Added authentication context and a reusable authentication hook.
- Managed access token, refresh token, and user session data using session storage.
- Restored the session when the application is refreshed.
- Integrated token refresh handling.
- Added protected-route handling for authenticated pages.
- Implemented logout functionality.
- Connected the logout action to the backend token-revocation endpoint.
- Cleared the client-side session and redirected the user to the login page.

#### Day 26: Zustand State Management

- Installed and integrated Zustand.
- Created a centralized application store.
- Managed application records, loading state, and error state.
- Added application fetching and creation actions.
- Implemented application-status updates with optimistic update and rollback handling.
- Added status filtering and pagination state.
- Added selectors for filtered applications, paginated applications, and total pages.
- Integrated the store with the Dashboard and Application form.
- Added Zustand DevTools support.

#### Day 27: Tailwind CSS and shadcn UI

- Integrated Tailwind CSS v4 with Vite.
- Added and configured shadcn UI components using the Base UI approach.
- Added Dialog, Table, Select, Sonner, and Button UI components.
- Integrated `next-themes` for light and dark theme support.
- Added a theme toggle.
- Rebuilt the Dashboard with responsive styling.
- Added summary cards and an Add Application dialog.
- Implemented Grid and Table view switching.
- Added application filters and pagination.
- Integrated toast notifications.
- Improved the Application form and Application card UI.
- Tested application creation, status updates, view switching, filtering, and mobile responsiveness.

#### Day 28: TanStack Table and CSV Export

- Installed and integrated TanStack Table v8.
- Implemented an applications data table.
- Added column sorting, including Applied Date sorting.
- Added global company-name search.
- Implemented client-side pagination with 10 applications per page.
- Added manual page-number navigation.
- Implemented individual row selection.
- Added a header checkbox to select or deselect all rows on the current page.
- Added the indeterminate checkbox state for partial selection.
- Preserved selected rows while navigating between pages.
- Displayed the selected-row count.
- Implemented CSV export for all records, filtered records, and selected records.
- Verified CSV downloads and checked exported data in Excel.

**Day 28 validation results:**

| Check | Result |
|---|---|
| Vite production build | Passed |
| ESLint errors | 0 |
| ESLint warning | 1 non-blocking React Compiler compatibility warning |
| Company search | Tested |
| Column sorting | Tested |
| Pagination and manual navigation | Tested |
| Individual and page-level row selection | Tested |
| Partial and multi-page selection | Tested |
| Full, filtered, and selected-row CSV export | Tested |

#### Day 29: Analytics Dashboard and Data Visualization

- Integrated the Analytics API with the React frontend.
- Created interactive charts using Recharts.
- Implemented a weekly applications bar chart.
- Added an application status distribution pie chart.
- Created an average days per status chart.
- Added a weekday application count chart.
- Implemented analytics summary cards.
- Added a loading skeleton and error handling with retry.
- Improved responsive design for mobile devices.
- Added UI animations and visual enhancements.

**Testing results:**

| Check | Result |
|---|---|
| Backend tests | 135 passed, 0 failed |
| Code coverage | 77% |
| Frontend production build | Successful |

#### Day 30: Resume Upload and Management

Implemented a Resume Upload and Management feature that allows users to upload, view, and delete PDF resumes directly from their job applications.

**Backend**

- Developed the Resume Upload API using Flask.
- Implemented the Resume Delete API.
- Added PDF file type validation.
- Restricted maximum file size to 5 MB.
- Added JWT authentication and application ownership validation.
- Integrated Celery for asynchronous resume parsing.
- Stored resume metadata in the PostgreSQL database.
- Added automatic cleanup of deleted resume files.

**Frontend**

- Created a reusable `ResumeUpload` React component.
- Implemented drag-and-drop file upload using React Dropzone.
- Added an upload progress indicator.
- Displayed the uploaded resume filename and file size.
- Implemented resume deletion with confirmation.
- Integrated optional resume upload into the New Application form.
- Added success and error notifications using Sonner.
- Added responsive styling for the resume upload interface.

**Testing and validation**

| Check | Result |
|---|---|
| Backend test file | `test_file_upload.py` |
| Tests passed | 16 |
| PDF file validation | Verified |
| 5 MB size restriction | Verified |
| Resume upload and deletion | Tested |
| Application submission with and without a resume | Tested |
| Frontend production build | Successful |

#### Day 31: Job Search Integration

- Integrated the Adzuna API for external job search.
- Implemented debounced job search by keyword and location.
- Displayed job title, company, location, salary, and description.
- Added external job application links.
- Implemented "Track This Job" functionality.
- Added automatic pre-filling of the application form.
- Successfully saved tracked jobs to the application tracker.
- Configured the Vite API proxy for job search requests.

**Testing**

- Job search API integration verified.
- Track This Job workflow tested successfully.
- Frontend production build successful.

#### Day 32: Real-Time Notifications and SSE

Implemented a real-time notification system that informs users whenever their job application status changes.

**Backend**

- Created a persistent Notification database model.
- Added a database migration for the notifications table.
- Implemented REST APIs to retrieve notifications and unread counts.
- Added endpoints to mark individual notifications as read and mark all notifications as read.
- Integrated Redis Pub/Sub to publish notification events.
- Implemented an authenticated Server-Sent Events (SSE) endpoint for real-time updates.
- Configured Gunicorn with threaded workers to support long-lived SSE connections.

**Frontend**

- Created a reusable `NotificationBell` component.
- Displayed notifications with an unread count badge.
- Integrated the notification API service.
- Created a custom React hook to connect to the SSE stream using authenticated fetch requests.
- Added toast alerts using Sonner when new notifications arrive.
- Implemented Mark as Read and Mark All as Read functionality.

**Testing and Validation**

- Notification API endpoints tested successfully.
- SSE authentication and connection verified.
- Real-time notification delivery tested across two browser tabs.
- Mark as Read and Mark All as Read tested successfully.
- Frontend production build successful.
- Docker web service health check verified.

**Status:** Completed

---

## System Architecture

The application uses a frontend-backend architecture with Redis supporting caching, Pub/Sub messaging, and background task processing.

```text
                    React Frontend
                         |
                     Vite Dev Server
                         |
                     Axios API Client
                         |
                     Flask Backend
                         |
             +-----------+-----------+
             |           |           |
         PostgreSQL    Redis       Celery
             |           |           |
         App Data    Cache / Pub   Background
                     Sub Events     Tasks
                         |             |
                    SSE Events       Flower
                         |
                  React Frontend
                  Notification UI
```

### Architecture Components

**React Frontend**

- Handles the user interface and navigation.
- Manages authentication, forms, validation, and application state.
- Displays application records, analytics charts, and job search results.
- Receives real-time notification events through SSE.
- Communicates with backend APIs.

**Flask Backend**

- Provides REST APIs.
- Handles authentication and business logic.
- Manages application data and resume uploads.
- Creates and stores notifications.
- Provides authenticated SSE connections.

**PostgreSQL**

- Stores application, user, notification, and resume metadata.
- Supports analytics and status history.

**Redis**

- Provides caching.
- Supports Celery background task processing.
- Provides Pub/Sub messaging for real-time notification events.

**Celery**

- Executes background tasks such as resume parsing and stale application alerts.
- Supports scheduled and asynchronous processing.

**Server-Sent Events (SSE)**

- Delivers real-time notification events from the backend to connected frontend clients.
- Supports notification updates without manually refreshing the page.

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
│   │   │   │   ├── ApplicationForm.jsx
│   │   │   │   └── ResumeUpload.jsx
│   │   │   ├── common/
│   │   │   │   └── NotificationBell.jsx
│   │   │   └── ui/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── store/
│   │   ├── App.jsx
│   │   └── index.css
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

*Note: This is a simplified overview of the main project directories and files. Actual filenames and folders may vary as development continues.*

---

## Installation and Setup

### Prerequisites

Install the following tools:

- Python 3.12
- Node.js and npm
- Docker Desktop
- Git
- VS Code
- PostgreSQL (optional for local development because Docker Compose provides the database)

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

Configure the database, Redis, JWT, email, external API (Adzuna), and other required settings.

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

Return to the project root when required:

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

The current local backend port is **5002**.

Open:

```text
http://127.0.0.1:5002/api/health
```

Expected response:

```json
{
  "database": "connected",
  "redis": "connected",
  "status": "healthy"
}
```

### Swagger API Documentation

Open:

```text
http://127.0.0.1:5002/openapi/swagger
```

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

```text
http://localhost:5173
```

---

## API Documentation

The backend provides REST API endpoints for authentication, application management, job search, analytics, resume upload, notifications, and other operations.

### Main API Routes

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/login` | User login |
| GET | `/api/jobs/search` | Search external jobs |
| GET | `/api/v1/applications` | Retrieve applications |
| POST | `/api/v1/applications` | Create application |
| GET | `/api/v1/applications/{application_id}` | Retrieve application details |
| PUT/PATCH | `/api/v1/applications/{application_id}` | Update application |
| DELETE | `/api/v1/applications/{application_id}` | Delete application |
| GET | `/api/v1/applications/export` | Export applications as CSV |
| GET | `/api/v1/applications/stats` | Application statistics |
| GET | `/api/analytics` | Analytics |
| GET | `/api/notifications` | Retrieve notifications |
| GET | `/api/notifications/unread-count` | Retrieve unread notification count |
| PATCH | `/api/notifications/{notification_id}/read` | Mark an individual notification as read |
| PATCH | `/api/notifications/read-all` | Mark all notifications as read |
| GET | `/api/notifications/stream` | Authenticated real-time SSE notification stream |

V2 endpoints (`/api/v2/applications`) return summary-formatted responses; V1 endpoints return a deprecation header.

Resume upload and delete endpoints (PDF only, maximum 5 MB) are also available. Refer to Swagger for their exact routes.

Notification stream authentication and API access require a valid JWT access token.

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

### Frontend Quality Checks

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

### Real-Time Notification Testing

- Open the application in two browser tabs.
- Log in using the same test account.
- Keep the notification stream connected.
- Change a job application's status from one tab.
- Verify that the notification appears in the other tab without refreshing.
- Verify unread count updates.
- Test Mark as Read and Mark All as Read.

### Performance Testing

The project uses Locust for API load testing.

Run from the project root:

```powershell
locust -f locustfile.py
```

The Locust web interface is generally available at:

```text
http://localhost:8089
```

Configure test credentials using environment variables. Never place real passwords directly in the Locust source code.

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
- Resume upload validation (PDF only, 5 MB limit) and ownership checks.
- Authenticated notification stream.
- Notification ownership validation.
- Non-root Docker container execution.
- Environment-based configuration.
- Audit logging.

Never upload passwords, JWT tokens, secret keys, or production credentials to GitHub.

---

## Future Enhancements

Potential future improvements:

- Add frontend automated testing.
- Improve CI/CD workflows.
- Prepare production deployment.
- Improve application monitoring and logging.
- Continue accessibility and performance improvements.
- Enhance notification preferences and user controls.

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


---

## Day 35 – React Advanced Performance Optimization

### Completed
- **Applications Table Pagination**: `frontend/src/pages/Applications.jsx` retains the original TanStack Table pagination with **10 applications per page** (`PAGE_SIZE = 10`), preserving search, sorting, row selection, CSV export, and resume upload/delete.
- **React Rendering Optimization**:
  - Wrapped `ApplicationCard`, `StatusBadge`, and `ProfileDetailCard` with `React.memo`.
  - Added `useCallback` (`handleStatusChange`, `handleCardStatusChange` in `Dashboard.jsx`; `loadProfile` in `Profile.jsx`) and `useMemo` (`initials`, `details` in `Profile.jsx`) to avoid unnecessary re-renders.
- **Route-Level Code Splitting**: Lazy-loaded route pages using `React.lazy` and `Suspense` (`PageLoading`), preserving `ErrorBoundary` and `PrivateRoute` in `frontend/src/App.jsx`.
- **Production Build (`npm run build`)**: Succeeded cleanly:
  - Initial route JS (`index-*.js`): **104.53 KB gzip** (target: `< 250 KB`)
  - `Analytics-*.js`: **135.14 KB gzip** (lazy-loaded on `/analytics` only)
  - `ApplicationForm-*.js`: **41.39 KB gzip**
  - `ApplicationCard-*.js`: **27.28 KB gzip**
  - `Applications-*.js`: **23.04 KB gzip**
  - `Dashboard-*.js`: **3.14 KB gzip**
- **Image & SEO Optimization**:
  - Resized `JobTrack_Logo_Square.png` (`290.08 KB`) to `JobTrack_Logo_Square_128.png` (`33.37 KB`, ~88.5% reduction) in `frontend/src/layouts/Layout.jsx`.
  - Added `<meta name="description" ...>` in `frontend/index.html` and `frontend/public/robots.txt`.
- **Linting**: `eslint` on modified files passed with **0 new errors** (1 pre-existing `react-hooks/set-state-in-effect` in `Layout.jsx`, 1 pre-existing `react-hooks/incompatible-library` warning in `Applications.jsx`).

### Pending / Partial
- **Lighthouse Audit**: Performance measured at **79 (initial test)** (Accessibility: 90, Best Practices: 100, SEO: 83, FCP: 1.9s, LCP: 5.0s, TBT: 110ms, CLS: 0.059); 90+ Performance target not yet re-verified in Chrome DevTools after the logo/SEO optimizations.
- **React DevTools Profiler**: Interactive profiling in Chrome DevTools was not run in this terminal session.
