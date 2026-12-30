
# JobTrack AI – Job Application Tracker

A full-stack AI-powered Job Application Tracker built using **Python, Flask, PostgreSQL, Redis, React, and Docker**.

JobTrack AI helps job seekers manage job applications, discover job opportunities, analyze resumes, match resumes with job descriptions, receive job recommendations, and track their career progress through an interactive dashboard.

**Developer:** Prasanna P  
**Project Duration:** Day 01 – Day 45  
**Project Type:** Full-Stack Web Application  
**Current Stage:** Full-stack development, AI-powered job matching, role-based portals, Chrome Extension, deployment, and monitoring.

---

## Table of Contents

1. Project Overview
2. Features
3. Technology Stack
4. Development Progress – Day 01 to Day 45
5. AI Job Matching
6. System Architecture
7. Project Structure
8. Installation and Setup
9. Running the Application
10. API Documentation
11. Testing
12. Performance and SEO
13. Deployment
14. Monitoring
15. Security
16. Future Enhancements
17. Developer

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
- Separate USER, HR, and ADMIN portals.
- LinkedIn Job Saver Chrome Extension.
- Public marketing landing page.
- Cloud deployment.
- Application health monitoring.

The backend is developed using Flask and PostgreSQL, with Redis for caching, messaging, and background task processing.

The frontend is developed using React and Vite with responsive UI, authentication, role-based navigation, interactive analytics, and AI-powered features.

---

## 2. Features

### Backend Features

- RESTful API development using Flask.
- PostgreSQL database integration.
- SQLAlchemy ORM.
- JWT authentication with access and refresh tokens.
- USER, HR, and ADMIN role management.
- Role-based authorization.
- HR registration and approval workflow.
- Job application CRUD operations.
- Application status tracking and history.
- External job search using Adzuna API.
- Redis caching.
- Redis Pub/Sub messaging.
- Application analytics and statistics.
- CSV export.
- Resume upload and deletion APIs.
- PDF validation with a 5 MB file-size limit.
- Asynchronous resume parsing using Celery.
- Real-time notification APIs.
- Authenticated Server-Sent Events (SSE).
- Slack webhook integration.
- Encrypted Slack webhook storage.
- HMAC webhook signature verification.
- User timezone settings.
- API rate limiting.
- Audit logging.
- API versioning.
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
- SEO metadata and Open Graph tags.
- Dynamic page titles using React Helmet Async.
- Mobile-first landing page design.

### USER Portal

- Manage job applications.
- Search for jobs.
- Upload and manage resumes.
- Analyze resumes and job descriptions.
- View recommended jobs.
- Check job matching scores.
- Track application progress.
- View analytics.
- Manage profile and settings.
- Receive real-time notifications.

### HR Portal

- HR registration.
- Admin approval workflow.
- HR dashboard.
- Manage job openings.
- View candidate applications.
- Review candidate applications.

### ADMIN Portal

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

**Note:** The extension does not automatically submit job applications.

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
| ORM | SQLAlchemy |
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
| Frontend Deployment | Vercel |
| Backend Deployment | Render |
| Cloud Database | Render PostgreSQL |
| Managed Redis | Upstash Redis |
| Error Monitoring | Sentry |
| Uptime Monitoring | Better Stack |
| Metrics Monitoring | Prometheus, Blackbox Exporter |

---

## 4. Development Progress – Day 01 to Day 45

### Backend Development – Days 01 to 20

**Day 01 – Project Initialization**
- Created the Job Application Tracker project.
- Set up the Python development environment.
- Initialized the Flask application.
- Configured the initial project structure.

**Day 02 – REST API Development**
- Created Flask API routes.
- Implemented request and response handling.
- Organized backend application modules.

**Day 03 – PostgreSQL Integration**
- Configured PostgreSQL database.
- Integrated SQLAlchemy ORM.
- Created database models.

**Day 04 – Job Application CRUD**
- Implemented Create, Read, Update, and Delete operations.
- Added job application management APIs.
- Integrated database operations.

**Day 05 – JWT Authentication**
- Implemented user registration and login.
- Configured JWT authentication.
- Added protected API routes.

**Day 06 – External Job Search**
- Integrated Adzuna Job Search API.
- Implemented external job data retrieval.
- Added job search functionality.

**Day 07 – Redis Caching**
- Integrated Redis.
- Implemented caching for external job search.
- Improved API response efficiency.

**Day 08 – Email Reminders**
- Integrated Mailtrap for email testing.
- Implemented application reminder functionality.

**Day 09 – CSV Export**
- Implemented job application CSV export.
- Added downloadable application records.

**Day 10 – Application Analytics**
- Developed analytics APIs.
- Added application statistics and summaries.

**Day 11 – Application Status History**
- Implemented application status tracking.
- Added status history management.

**Day 12 – Admin Functionality**
- Added administrative functionality.
- Implemented audit logging.

**Day 13 – Webhook Integration**
- Implemented webhook functionality.
- Added HMAC signature verification.

**Day 14 – API Security**
- Improved API security.
- Added request validation and rate limiting.

**Day 15 – Celery Background Tasks**
- Integrated Celery.
- Configured Redis as the task broker.
- Implemented background task processing.

**Day 16 – API Versioning**
- Organized API versioning.
- Implemented versioned API routes.

**Day 17 – Analytics Optimization**
- Improved analytics API performance.
- Optimized database queries and caching.

**Day 18 – Docker Containerization**
- Created Docker configuration.
- Added Docker Compose services.
- Containerized the application environment.

**Day 19 – Integration Testing**
- Integrated Testcontainers.
- Tested PostgreSQL database operations.
- Improved backend test coverage.

**Day 20 – Performance Testing**
- Integrated Locust.
- Created API performance testing scenarios.
- Tested backend endpoint performance.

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

### Advanced Full-Stack Development – Days 33 to 42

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
- Continued full-stack project development.
- Integrated frontend and backend functionality.
- Improved application workflows.
- Worked on feature integration and application stability.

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

**Day 42 – Full-Stack Integration and Review**
- Continued full-stack integration and project review.
- Reviewed frontend and backend workflows.
- Worked on application stability and feature integration.

*Note: Individual Day 42 task-level records are not available; this entry is a general project-progress summary.*

### Deployment and Monitoring – Days 43 to 45

**Day 43 – Frontend Deployment Using Vercel**
- Prepared the React frontend for production.
- Configured the Vercel deployment.
- Connected the GitHub repository.
- Deployed the frontend application.
- Verified the deployed frontend.
- Configured production frontend environment settings.

**Live Frontend:**

https://job-application-tracker-pv-5cc7.vercel.app/

**Day 44 – Backend Deployment Using Render**
- Prepared the Flask backend for production deployment.
- Configured Docker-based backend deployment.
- Configured Gunicorn application server.
- Deployed the backend using Render.
- Configured Render PostgreSQL.
- Integrated Upstash Redis.
- Configured frontend-to-backend API communication.
- Updated Vercel API rewrite configuration.
- Verified backend health and service connectivity.

**Live Backend:**

https://jobtrack-api-a335.onrender.com

**Backend Health Check:**

https://jobtrack-api-a335.onrender.com/api/health

**Day 45 – Application Monitoring and Observability**
- Integrated Sentry for frontend error monitoring.
- Configured Sentry backend monitoring.
- Configured Better Stack uptime monitoring.
- Added backend health-check monitoring.
- Configured periodic health checks.
- Added Prometheus monitoring configuration.
- Integrated Blackbox Exporter.
- Configured monitoring targets for the deployed frontend and backend.
- Worked on Grafana monitoring setup.

*Note: Grafana verification was blocked by Docker Desktop storage issues during this stage.*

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
          +---------------+---------------+
          |               |               |
       PostgreSQL       Redis           Celery
          |               |               |
       App Data       Cache / Pub       Background
                      Sub Events         Tasks
                          |               |
                         SSE            Flower
                          |
                 React Notification UI

                 External Integrations
                          |
              +-----------+-----------+
              |           |           |
            Adzuna      Slack       Sentry
              |
          Job Search

                 Deployment
                      |
          +-----------+-----------+
          |                       |
        Vercel                  Render
      Frontend                  Backend
                                  |
                         PostgreSQL / Redis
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

```powershell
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

The configured local backend host port is 5003.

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

### Frontend Dependency Audit

```powershell
npm audit --prefix .\frontend
```

### Python Dependency Audit

```powershell
python -m pip_audit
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

### Performance Metrics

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

## 13. Deployment

JobTrack AI is deployed using Vercel, Render, and Upstash.

### Frontend Deployment – Vercel

- React frontend deployed using Vercel.
- GitHub repository connected.
- Production build configured.
- Frontend API communication configured.

**Live Frontend:**

https://job-application-tracker-pv-5cc7.vercel.app/

### Backend Deployment – Render

- Flask backend deployed using Docker.
- Gunicorn used as the production application server.
- Render PostgreSQL configured.
- Production Redis configured through Upstash.
- API communication configured with the frontend.

**Live Backend:**

https://jobtrack-api-a335.onrender.com

### Database – Render PostgreSQL

- Configured PostgreSQL database.
- Connected backend to the production database.
- Used environment-based database configuration.

### Redis – Upstash

- Integrated managed Redis.
- Configured Redis connections for caching and application services.

### Production Health Check

```text
https://jobtrack-api-a335.onrender.com/api/health
```

The health endpoint is used to check backend service and dependency connectivity.

---

## 14. Monitoring

Monitoring and observability were introduced during Day 45.

### Sentry

- Configured frontend error monitoring.
- Configured backend error monitoring.
- Added application error tracking.

### Better Stack

- Configured backend uptime monitoring.
- Added periodic health-check monitoring.
- Verified monitoring using a test notification.

### Prometheus

- Added Prometheus monitoring configuration.
- Configured monitoring targets for frontend and backend services.

### Blackbox Exporter

- Integrated Blackbox Exporter.
- Configured HTTP endpoint monitoring.

### Grafana

- Started Grafana monitoring setup.
- Dashboard verification remained pending because of Docker Desktop storage issues.

---

## 15. Security

Security measures implemented during the first 45 days include:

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

## 16. Future Enhancements

- Complete and improve monitoring dashboards.
- Expand frontend automated test coverage.
- Improve application monitoring and logging.
- Enhance AI job matching and recommendations.
- Improve accessibility and performance.
- Add additional notification preferences.
- Expand HR recruitment workflows.
- Improve CI/CD automation.
- Continue security testing and audit improvements.

---

## 17. Developer

**Prasanna P**

B.Tech – Artificial Intelligence and Data Science

- **GitHub:** https://github.com/Prasanna-20740
- **LinkedIn:** https://www.linkedin.com/in/prasanna-p20/
- **Portfolio:** https://prasanna-p.vercel.app/

### Project Repository

https://github.com/Prasanna-20740/Job-Application-Tracker

### Live Application

- **Frontend:** https://job-application-tracker-pv-5cc7.vercel.app/
- **Backend:** https://jobtrack-api-a335.onrender.com

---

**Built with Python, Flask, React, PostgreSQL, Redis, Celery, and Docker.**

*Developed incrementally through 45 days of hands-on full-stack software engineering.*
