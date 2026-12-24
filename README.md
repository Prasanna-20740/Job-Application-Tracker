# Job Application Tracker – JobTrack AI

A full-stack AI-powered Job Application Tracker built with **Python, Flask, PostgreSQL, Redis, React, and Docker**. JobTrack AI helps job seekers organize applications, discover opportunities, analyze resumes, match jobs, track application progress, and manage their career journey.

**Developer:** Prasanna P  
**Project Duration:** Day 1 – Day 41  
**Current Stage:** Full-stack development, AI-powered job matching, role-based portals, browser extension, and landing page completed.

---

## Table of Contents

1. Project Overview
2. Features
3. Technology Stack
4. Development Progress
5. AI Job Matching
6. System Architecture
7. Project Structure
8. Installation and Setup
9. Running the Application
10. API Documentation
11. Testing
12. Performance and SEO
13. Security
14. Future Enhancements
15. Developer

---

## 1. Project Overview

JobTrack AI is a full-stack web application designed to simplify the job search and application management process.

The platform provides:

- Job application tracking.
- External job search integration.
- AI-powered resume analysis.
- AI-powered job description analysis.
- Resume and job matching.
- Recommended job opportunities.
- Resume upload and management.
- Real-time notifications.
- Analytics dashboard.
- Separate User, HR, and Admin portals.
- LinkedIn Job Saver Chrome Extension.
- Public marketing landing page.

The backend is developed using Flask and PostgreSQL, with Redis for caching, messaging, and background task processing.

The frontend is developed using React and Vite with responsive UI, authentication, role-based navigation, interactive analytics, and AI-powered features.

---

## 2. Features

### Backend Features

- RESTful API development using Flask.
- PostgreSQL database integration.
- JWT authentication with access and refresh tokens.
- User, HR, and Admin role management.
- Role-based authorization.
- HR registration and approval workflow.
- Job application CRUD operations.
- Application status tracking and history.
- External job search using Adzuna API.
- Redis caching.
- Redis Pub/Sub messaging.
- Application analytics and statistics.
- Resume upload and deletion APIs.
- PDF validation with a 5 MB file-size limit.
- Asynchronous resume parsing using Celery.
- Real-time notification APIs.
- Authenticated Server-Sent Events (SSE).
- Slack webhook integration.
- Encrypted Slack webhook storage.
- User timezone settings.
- API rate limiting and security configuration.
- Audit logging.
- Docker containerization.
- PostgreSQL integration testing using Testcontainers.
- API performance testing using Locust.

### Frontend Features

- React application built with Vite.
- Responsive UI using Tailwind CSS v4.
- React Router navigation.
- JWT authentication flow.
- Protected routes.
- Role-based dashboards.
- Separate Admin and HR layouts.
- User dashboard.
- Application management.
- Add and update applications.
- Applications data table using TanStack Table.
- Sorting, searching, pagination, and row selection.
- CSV export.
- Analytics dashboard using Recharts.
- Resume upload with drag-and-drop support.
- Resume upload progress and delete confirmation.
- External job search.
- Job application form pre-filling.
- AI resume analysis interface.
- AI job description analysis.
- Job matching score.
- Recommended jobs.
- Real-time notification bell.
- Notification dropdown.
- Light and dark theme.
- Profile and settings management.
- Public marketing landing page.
- Mock pricing section.
- SEO metadata and Open Graph tags.
- Dynamic page titles using React Helmet.
- Mobile-first landing page design.

### Role-Based Portals

**USER Portal**
- Manage job applications.
- Search for jobs.
- Analyze resumes and job descriptions.
- View recommended jobs.
- Track application progress.
- Manage profile and settings.

**HR Portal**
- HR registration and approval workflow.
- HR dashboard.
- Manage job openings.
- View applications.
- Review candidate applications.

**ADMIN Portal**
- Admin dashboard.
- User management.
- HR verification and approval.
- Application management.
- Administrative activity monitoring.

### LinkedIn Job Saver Chrome Extension

- Capture selected LinkedIn job information.
- Extract relevant job details.
- Send job information to JobTrack.
- Pre-fill the Job Application form.
- Allow users to review and manually submit applications.

The extension does not automatically submit job applications.

---

## 3. Technology Stack

| Category | Technologies |
|---|---|
| Backend | Python, Flask |
| Frontend | React 18, JavaScript |
| Build Tool | Vite 8 |
| Routing | React Router DOM |
| API Client | Axios |
| State Management | Zustand |
| Data Table | TanStack Table |
| Charts | Recharts |
| UI Styling | Tailwind CSS v4 |
| UI Components | shadcn UI, Base UI |
| Forms | React Hook Form |
| Validation | Zod |
| Notifications | Sonner |
| SEO | React Helmet Async |
| Database | PostgreSQL |
| Cache and Messaging | Redis |
| Authentication | JWT |
| Real-Time Communication | SSE |
| Background Tasks | Celery |
| Task Monitoring | Flower |
| API Documentation | Swagger / OpenAPI |
| Backend Testing | Pytest |
| Integration Testing | Testcontainers |
| Performance Testing | Locust |
| Containerization | Docker, Docker Compose |
| Browser Extension | Chrome Extension |
| Version Control | Git, GitHub |
| Code Quality | ESLint, Prettier |
| Performance Auditing | Lighthouse |

---

## 4. Development Progress

### Backend Development – Days 1 to 20

- Flask application setup.
- REST API development.
- PostgreSQL integration.
- Job application CRUD operations.
- JWT authentication.
- External job search integration using Adzuna.
- Redis caching.
- Email reminders using Mailtrap.
- CSV export.
- Application analytics.
- Application status history.
- Admin functionality and audit logging.
- Webhook integration and HMAC verification.
- API security and rate limiting.
- Celery background tasks.
- API versioning.
- Analytics performance optimization.
- Docker containerization.
- Testcontainers integration testing.
- Locust API performance testing.

### Frontend Development – Days 21 to 32

**Day 21 – React Application Setup**
- Initialized React with Vite.
- Configured React Router.
- Created initial pages and project structure.

**Day 22 – Component Architecture**
- Developed reusable React components.
- Created common UI components.
- Configured PropTypes and ESLint.

**Day 23 – Forms and Validation**
- Integrated React Hook Form.
- Integrated Zod validation.
- Developed Add Application form.

**Day 24 – Axios Integration**
- Configured Axios API client.
- Implemented JWT interceptors.
- Connected dashboard to backend APIs.

**Day 25 – Authentication**
- Implemented login and logout.
- Added authentication context.
- Implemented protected routes and token refresh.

**Day 26 – Zustand**
- Integrated Zustand global state management.
- Added application state and actions.
- Implemented optimistic updates.

**Day 27 – Tailwind CSS**
- Integrated Tailwind CSS v4.
- Added reusable UI components.
- Implemented responsive dashboard and theme switching.

**Day 28 – TanStack Table**
- Implemented application data table.
- Added sorting, searching, pagination, and row selection.
- Implemented CSV export.

**Day 29 – Analytics Dashboard**
- Integrated analytics APIs.
- Added interactive Recharts visualizations.
- Implemented loading and error states.

**Day 30 – Resume Management**
- Implemented resume upload and deletion.
- Added PDF validation and 5 MB restriction.
- Integrated asynchronous resume parsing.
- Added drag-and-drop upload interface.

**Day 31 – Job Search Integration**
- Integrated Adzuna job search.
- Implemented keyword and location search.
- Added Track This Job workflow.
- Implemented application form pre-filling.

**Day 32 – Real-Time Notifications**
- Implemented persistent notifications.
- Integrated Redis Pub/Sub.
- Implemented authenticated SSE.
- Added notification bell and unread count.
- Added real-time toast alerts.

### Advanced Full-Stack Development – Days 33 to 41

**Day 33 – Slack Webhook Security and User Settings**
- Implemented encrypted Slack webhook storage.
- Added webhook URL validation.
- Added user timezone settings.
- Integrated settings APIs.

**Day 34 – Role-Based Portals and HR Workflow**
- Implemented USER, HR, and ADMIN roles.
- Created separate Admin and HR portals.
- Implemented role-based route protection.
- Added HR registration and approval workflow.
- Added Admin user management and HR verification.
- Implemented HR application management.

**Day 35 – React Performance Optimization**
- Implemented route-level code splitting.
- Optimized React component rendering.
- Added React.memo, useMemo, and useCallback where appropriate.
- Optimized frontend assets.
- Improved SEO basics.
- Added robots.txt.
- Improved production build performance.

**Days 36–39 – Full-Stack Feature Development**
- Continued full-stack project development and feature integration.
- Improved frontend and backend functionality.

**Day 40 – AI Job Matching and LinkedIn Job Saver**
- Implemented AI-powered resume analysis.
- Implemented job description analysis.
- Added weighted resume-to-job matching.
- Integrated background processing using Celery.
- Implemented job recommendations.
- Added preferred location support.
- Developed LinkedIn Job Saver Chrome Extension.
- Integrated job capture and application form pre-filling.

**Day 41 – Landing Page and Marketing**
- Developed a public marketing landing page.
- Implemented hero section and registration CTA.
- Added features section.
- Added mock pricing section.
- Integrated SEO meta tags.
- Added Open Graph and Twitter metadata.
- Integrated React Helmet Async for dynamic page titles.
- Created sitemap.xml and robots.txt.
- Improved mobile-first landing page performance.
- Added semantic HTML main landmark.
- Tested using Chrome Lighthouse on mobile with Slow 4G simulation.

### Day 41 Lighthouse Results

| Category | Score |
|---|---:|
| Performance | 98 |
| Accessibility | 100 |
| Best Practices | 100 |
| SEO | 100 |

**Performance Metrics**

| Metric | Result |
|---|---:|
| First Contentful Paint | 1.3 s |
| Largest Contentful Paint | 1.3 s |
| Total Blocking Time | 160 ms |
| Cumulative Layout Shift | 0 |
| Speed Index | 2.1 s |

Test environment:
- Chrome Lighthouse 13.6.0.
- Emulated Moto G Power.
- Slow 4G throttling.
- Mobile initial page load.

---

## 5. AI Job Matching

JobTrack AI includes a weighted matching system to evaluate the relevance of a resume against a job description.

### Matching Weights

| Matching Factor | Weight |
|---|---:|
| Skills | 50% |
| Role | 20% |
| Experience | 15% |
| Location | 10% |
| Education | 5% |
| **Total** | **100%** |

### AI Features

- Resume analysis.
- Job description analysis.
- Skill comparison.
- Role relevance evaluation.
- Experience matching.
- Location preference matching.
- Education matching.
- Overall job matching score.
- Recommended job opportunities.

The matching score represents estimated job relevance and is not a guarantee of interview selection or employment.

---

## 6. System Architecture

The application follows a full-stack frontend-backend architecture.

```text
                 React Frontend
                       |
                 React Router
                       |
                 Axios API Client
                       |
                 Flask Backend
                       |
        +--------------+--------------+
        |              |              |
     PostgreSQL      Redis          Celery
        |              |              |
     App Data       Cache / Pub     Background
                    Sub Events       Tasks
                       |              |
                      SSE           Flower
                       |
                React Notification UI
```

### Architecture Components

**React Frontend**
- Handles UI and navigation.
- Manages authentication and application state.
- Displays analytics and job recommendations.
- Communicates with backend APIs.

**Flask Backend**
- Provides REST APIs.
- Handles authentication and authorization.
- Manages business logic and database operations.
- Handles AI analysis and application workflows.

**PostgreSQL**
- Stores user information.
- Stores job applications and notification records.
- Stores resume metadata and other application data.

**Redis**
- Provides caching.
- Supports Celery task processing.
- Provides Pub/Sub messaging.

**Celery**
- Handles asynchronous background tasks.
- Supports scheduled task processing.

**Docker**
- Containerizes the backend and supporting services.

---

## 7. Project Structure

```text
Job-Application-Tracker/
│
├── api/
│   ├── v1/
│   └── v2/
│
├── frontend/
│   ├── public/
│   │   ├── robots.txt
│   │   └── sitemap.xml
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── store/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
│
├── chrome-extension/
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

*Note: This is a simplified project structure. Actual directories and filenames may vary.*

---

## 8. Installation and Setup

### Prerequisites

- Python 3.12
- Node.js and npm
- Docker Desktop
- Git
- VS Code

### 1. Clone Repository

```bash
git clone https://github.com/Prasanna-20740/Job-Application-Tracker.git
cd Job-Application-Tracker
```

### 2. Backend Setup

Create a virtual environment:

```powershell
python -m venv .venv
```

Activate:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r requirements.txt
```

### 3. Environment Configuration

Create a local `.env` file using `.env.example`.

Configure required database, Redis, JWT, email, external API, and other application settings.

Never commit actual credentials or secret keys.

### 4. Frontend Setup

```powershell
cd frontend
npm install
```

---

## 9. Running the Application

### Start Docker Services

From the project root:

```powershell
docker compose up -d --build
```

Check containers:

```powershell
docker compose ps
```

### Backend Health Check

The configured local backend host port is **5003**.

```text
http://127.0.0.1:5003/api/health
```

### Swagger API Documentation

```text
http://127.0.0.1:5003/openapi/swagger
```

### Start Frontend

From the project root:

```powershell
npm run dev --prefix .\frontend
```

Vite usually runs at:

```text
http://localhost:5173
```

---

## 10. API Documentation

The backend provides APIs for authentication, job applications, job search, analytics, resumes, notifications, and role-based functionality.

### Main API Routes

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/auth/login` | User login |
| GET | `/api/jobs/search` | External job search |
| GET | `/api/v1/applications` | Retrieve applications |
| POST | `/api/v1/applications` | Create application |
| PUT/PATCH | `/api/v1/applications/{id}` | Update application |
| DELETE | `/api/v1/applications/{id}` | Delete application |
| GET | `/api/v1/applications/export` | CSV export |
| GET | `/api/analytics` | Application analytics |
| GET | `/api/notifications` | Retrieve notifications |
| GET | `/api/notifications/unread-count` | Unread notification count |
| PATCH | `/api/notifications/read-all` | Mark all notifications as read |
| GET | `/api/notifications/stream` | Real-time SSE stream |
| GET | `/api/admin/dashboard` | Admin dashboard |
| GET | `/api/hr/dashboard` | HR dashboard |

Refer to Swagger for complete request and response details, including AI, resume, and registration endpoints.

---

## 11. Testing

### Backend Testing

Run:

```powershell
python -m pytest -q
```

Run with coverage:

```powershell
python -m pytest --cov=. --cov-report=term-missing
```

### Frontend Lint

```powershell
npm run lint --prefix .\frontend
```

### Frontend Production Build

```powershell
npm run build --prefix .\frontend
```

### Performance Testing

```powershell
locust -f locustfile.py
```

Locust interface:

```text
http://localhost:8089
```

---

## 12. Performance and SEO

### Frontend Optimization

- React lazy loading and Suspense.
- Component memoization.
- Optimized asset delivery.
- Responsive mobile-first styling.
- Production build optimization.
- Semantic HTML landmarks.

### SEO Implementation

- Meta description.
- Robots metadata.
- Open Graph title and description.
- Open Graph image.
- Twitter card metadata.
- Dynamic page titles using React Helmet Async.
- robots.txt.
- sitemap.xml.

### Lighthouse Results – Day 41

| Category | Score |
|---|---:|
| Performance | 98 |
| Accessibility | 100 |
| Best Practices | 100 |
| SEO | 100 |

Mobile Slow 4G LCP: **1.3 seconds**.

---

## 13. Security

Security measures implemented:

- JWT authentication.
- Access and refresh token handling.
- Role-based authorization.
- HR approval workflow.
- API rate limiting.
- CORS configuration.
- Security headers.
- HTML sanitization.
- HMAC webhook signature verification.
- Encrypted Slack webhook storage.
- Resume upload validation.
- Application ownership validation.
- Authenticated notification stream.
- Notification ownership validation.
- Environment-based configuration.
- Non-root Docker container execution.
- Audit logging.

Never upload passwords, tokens, secret keys, or production credentials to GitHub.

---

## 14. Future Enhancements

- Production deployment and CI/CD improvements.
- Expand frontend automated test coverage.
- Improve application monitoring and logging.
- Enhance AI job matching and recommendations.
- Improve accessibility and performance.
- Add additional notification preferences.
- Expand HR recruitment workflows.

---

## 15. Developer

**Prasanna P**

B.Tech – Artificial Intelligence and Data Science

- **GitHub:** https://github.com/Prasanna-20740
- **LinkedIn:** https://www.linkedin.com/in/prasanna-p20/
- **Portfolio:** https://prasanna-p.vercel.app/

### Project Repository

https://github.com/Prasanna-20740/Job-Application-Tracker

---

**Built with Python, Flask, React, PostgreSQL, Redis, Celery, and Docker.**

*Developed incrementally through 41 days of hands-on full-stack software engineering.*

<!-- Render auto-deploy verification -->
