# CreatorIQ: Creator Analytics & Content Performance Dashboard
### Milestone 1–4 Complete — Production-Ready Multi-Platform Creator Analytics Platform

[![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18.3+-61DAFB.svg?logo=react&logoColor=black)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.2+-646CFF.svg?logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4+-38B2AC.svg?logo=tailwind-css&logoColor=white)](https://tailwindcss.com)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-15-4169E1.svg?logo=postgresql&logoColor=white)](https://www.postgresql.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-6.0-47A248.svg?logo=mongodb&logoColor=white)](https://www.mongodb.com)
[![Redis](https://img.shields.io/badge/Redis-7-DC382D.svg?logo=redis&logoColor=white)](https://redis.io)
[![Celery](https://img.shields.io/badge/Celery-5.3+-37814A.svg?logo=celery&logoColor=white)](https://docs.celeryq.dev)

CreatorIQ is a production-grade, multi-platform creator analytics and content intelligence platform designed to aggregate, normalize, synchronize, and visualize reach, engagement, audience demographics, and predictive growth metrics across **YouTube**, **Instagram**, **TikTok**, **Facebook**, **X (Twitter)**, and **LinkedIn**.

---

## System Documentation Index

Comprehensive design specifications, API references, deployment guides, and evaluation reports are available in the `/docs` directory:
- [**Objectives & Core Workflows**](docs/objectives-and-workflows.md): Detailed problem statement, role permission matrix (`Creator`, `Agency`, `Marketing Team`, `Administrator`), and end-to-end user workflows.
- [**Architecture & Schema Specification**](docs/architecture-and-schema.md): Full-stack architectural blueprints, ASCII & Mermaid diagrams, relational PostgreSQL ER schema, and secondary MongoDB document models.
- [**UI Wireframes & User Navigation Flow**](docs/ui-wireframes-and-flow.md): Screen-by-screen wireframe layouts and routing specifications for all application screens.
- [**Final Project Report**](docs/final-project-report.md): Complete Milestones 1–4 summary covering implemented modules (1–10), schema optimizations, test results, and deployment readiness.
- [**Complete API Reference**](docs/api-reference.md): Organized endpoint catalog across Auth, Dashboard, Integrations, Content, Audience, Growth, Revenue, Notifications, Reports, Agency, and Admin.
- [**Cloud Deployment Guide (AWS & Azure)**](docs/deployment-guide.md): Step-by-step production deployment instructions using `docker-compose.prod.yml`, Nginx HTTPS/TLS, and managed databases.
- [**Performance Benchmark Report**](docs/performance-report.md): Measured cold vs. Redis-cached API latencies, PDF/Excel generation speed, and concurrency stability (`backend/scripts/verify_performance.py`).
- [**Live Demo Checklist**](docs/demo-checklist.md): End-to-end demonstration walkthrough across RBAC, live YouTube & mock X sync, analytics, revenue, alerts, and exports.

---

## Milestones Completion Checklist

- [x] **Milestone 1 (Weeks 1–2):** System design docs, FastAPI + SQLAlchemy + Alembic + MongoDB + Redis core, JWT + RBAC (`Creator`, `Agency`, `Marketing Team`, `Administrator`), Initial Dashboard UI.
- [x] **Milestone 2 (Weeks 3–4):** Multi-platform social integrations (Live **YouTube Data API v3** + **X Mock/Sandbox Adapter** + Instagram/TikTok/Facebook/LinkedIn), Celery Beat sync, Content Analytics, Audience Demographics & 7×24 Heatmap, Growth Forecasting.
- [x] **Milestone 3 (Weeks 5–6):** White & Sky-Blue Glassmorphism UI, 5-Source Revenue & Sponsorship CRUD, Navbar Notification Bell & KPI Alert Rules, Branded **PDF** (`reportlab`) & **Excel `.xlsx`** (`openpyxl`) Reports & Scheduling.
- [x] **Milestone 4 (Weeks 7–8):** Composite DB indexes (`004_milestone4`), Redis caching + `X-Process-Time` telemetry, 48 automated `pytest` tests, multi-viewport responsive UI, multi-stage production Dockerfiles (`gunicorn` + Nginx reverse proxy), `docker-compose.prod.yml`, `.github/workflows/ci-cd.yml`, and final documentation.

---

## What's New in Milestone 2

Milestone 2 advances CreatorIQ with 4 core production modules:

### 1. Multi-Platform Social Media Integration (Module 6)
- **Supported Platforms**: YouTube Data API v3, Instagram Graph API, TikTok API, Facebook Graph API, X (Twitter) API v2, and LinkedIn Marketing API.
- **Unified Architecture**: Extensible `BasePlatformConnector` interface with concrete adapters for all 6 networks, supporting **live API data extraction** with credentials or a high-fidelity **sandbox mock fallback** for local offline testing.
- **Synchronization Orchestration**: On-demand manual sync (`POST /api/v1/integrations/{account_id}/sync`) and scheduled background sync via **Celery Worker + Celery Beat** (hourly crontab).
- **Audit Logging**: PostgreSQL `sync_job_logs` tracking sync triggers, duration, status, and error diagnostics.
- **Cache Invalidation**: Automatic Redis cache purging on completed sync jobs.

### 2. Content Analytics & Deep Engagement Tracking (Module 2)
- **Key Metrics Tracked**: Views, Likes, Comments, Shares, Saves, Watch Time (Hours), Reach, and normalized `Engagement Rate %`.
- **Side-by-Side Content Comparison**: Select any 2–4 content pieces to dynamically generate comparative bar charts across Views, Likes, Shares, Saves, and Engagement Rate.
- **Paginated Content Catalog**: Searchable, platform-filterable, and sortable post catalog with thumbnail preview, metric badges, and comparison checkboxes.
- **Top-Performing Leaderboard**: Ranks creator content by Views, Engagement Rate, Reach, or Shares.

### 3. Audience Analytics & Demographics (Module 3)
- **Follower Growth vs. Reach**: Dual-metric area charts tracking follower momentum against total impressions and reach.
- **Demographic Breakdowns**:
  - Age Distribution (13–17, 18–24, 25–34, 35–44, 45–54, 55+).
  - Gender Distribution (Male, Female, Non-binary / Other).
  - Geographic Reach (Top Countries & Top Cities).
  - Device Usage (Mobile, Desktop, Tablet, Connected TV).
- **7x24 Active Hours Heatmap**: 168-cell matrix mapping viewer activity across days of the week and hours of the day (0–23h) to identify peak posting windows.

### 4. Growth & Trend Analysis Module (Module 4)
- **Time-Series Growth Forecasting**: Linear regression modeling with expanding variance bands (95% confidence intervals) forecasting 7 to 60 days of follower or reach growth.
- **Niche Trend Detection**: Cross-platform topic momentum scores (0–100), growth velocity %, and recommended creator content angles.
- **Hashtag Performance Leaderboard**: Top-performing tags with usage volume, average reach, and computed Engagement Rate Lift %.

---

## Tech Stack & Polyglot Architecture

- **Backend**: Python 3.11+, FastAPI (ASGI), SQLAlchemy ORM, Pydantic v2, Alembic (migrations), Celery (asynchronous ingestion), Redis (caching & broker), JWT + OAuth2 (bcrypt password hashing).
- **Frontend**: React 18, Vite, Tailwind CSS, React Router v6, Axios (with auth interceptors), Recharts data visualization library, Lucide icons.
- **Databases & Storage**:
  - **PostgreSQL**: Primary relational store for users, RBAC roles, creator & agency profiles, social account connections, sync audit logs, and daily metric summaries. *(Seamlessly falls back to local SQLite if PostgreSQL is unavailable in standalone mode).*
  - **MongoDB**: Secondary document store for high-volume raw social media API payloads (`raw_social_posts`), post engagement snapshots, and audience demographic snapshots (`audience_demographics_snapshots`).
  - **Redis**: High-speed cache for overview metrics (TTL: 300s) and Celery message broker. *(Fakeredis memory fallback enabled for standalone dev).*
- **DevOps**: Docker, Docker Compose (Postgres, Mongo, Redis, Backend, Celery Worker, Celery Beat, Frontend), `.env.example`.

---

## User Roles & Permissions

CreatorIQ enforces role-based access control (`require_roles([...])`) across four distinct account roles:

| Role | Primary Responsibilities & Permissions |
|---|---|
| **Creator** | View personal multi-platform analytics, engagement velocity charts, revenue benchmarks, social integrations, content comparisons, and export reports. |
| **Agency** | Manage multi-creator talent rosters, aggregate portfolio reach, and monitor creator performance benchmarks (`/agency`). |
| **Marketing Team** | Track brand campaigns, evaluate cross-platform engagement rates, and inspect audience demographics. |
| **Administrator** | Full governance, RBAC management, database cluster telemetry, and audit logging (`/admin`). *(Restricted to seeded/admin-provisioned accounts; public signup disabled.)* |

---

## Quickstart Guide

### Option A: Using Docker & Docker Compose (Recommended for Full Stack)

Clone the repository and launch all 7 services with a single command:

```bash
# 1. Clone repository
git clone https://github.com/your-org/creatoriq.git
cd creatoriq

# 2. Copy environment template
cp .env.example .env

# 3. Build and launch all containers (Postgres, Mongo, Redis, Backend, Celery Worker, Celery Beat, Frontend)
docker compose up --build
```

**Accessing Services:**
- **Frontend Application**: [http://localhost:3000](http://localhost:3000)
- **FastAPI Backend Swagger Docs**: [http://localhost:8000/api/v1/docs](http://localhost:8000/api/v1/docs)
- **System Health Endpoint**: [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health)

### Option B: Production Docker Deployment (`docker-compose.prod.yml`)

```bash
# 1. Configure production environment variables (PostgreSQL creds, strong SECRET_KEY, YouTube key, X_ADAPTER_MODE)
cp .env.example .env

# 2. Validate compose configuration and launch production containers (Nginx + Gunicorn/Uvicorn + DBs + Celery)
docker compose -f docker-compose.prod.yml config
docker compose -f docker-compose.prod.yml up --build -d
```

See [docs/deployment-guide.md](docs/deployment-guide.md) for AWS EC2/RDS, Azure App Service/Container Apps, and Let's Encrypt HTTPS setup.

### Environment Variables Highlights
- `YOUTUBE_API_KEY`: Set a YouTube Data API v3 key in `.env` / `backend/.env` for live channel & video syncing (automatically falls back to realistic mock data if blank).
- `X_ADAPTER_MODE=mock` & `X_BEARER_TOKEN=mock_x_token`: Enables the built-in X (Twitter) sandbox/mock adapter for zero-cost local testing without live HTTP calls or `401`/`402` errors.

---

### Option B: Local Standalone Setup (Without Docker)

#### 1. Backend Setup (`/backend`)

```bash
# Navigate to backend
cd backend

# Create and activate virtual environment (optional)
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Run Alembic database migrations (creates SocialAccount, SyncJobLog, etc.)
python -m alembic upgrade head

# Seed initial roles, sample accounts (set SEED_DEMO_PASSWORD in .env first), 6 platforms, and 90 days of metrics
python scripts/seed_data.py

# Start FastAPI server
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

#### 2. Frontend Setup (`/frontend`)

In a new terminal window:

```bash
# Navigate to frontend
cd frontend

# Install npm dependencies
npm install

# Start Vite development server
npm run dev
```

The frontend will be live at [http://localhost:5173](http://localhost:5173).

---

## Automated Testing, Performance & CI/CD

A comprehensive automated test suite (**48 tests**) validates authentication & token refresh, RBAC dependencies across all 4 roles, live YouTube & mock X integrations, content analytics, audience demographics, growth forecasting, revenue & sponsorships, KPI alerts, PDF/Excel exports, and `X-Process-Time` telemetry:

```bash
# 1. Run backend test suite
cd backend
python -m pytest -v

# 2. Build production frontend bundle
cd ../frontend
npm run build

# 3. Run API performance benchmark (saves docs/performance-report.md)
cd ..
python backend/scripts/verify_performance.py
```

CI/CD automation is defined in [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml) (runs `pytest`, `npm ci && npm run build`, and Docker image builds on push/PR to `main`).

### Test Coverage Highlights:
- `tests/test_revenue.py`: Tests revenue overview across all 5 sources, trends, monetization insights, earning logging + Dashboard `Estimated Revenue` sync, and sponsorship deal CRUD.
- `tests/test_notifications.py`: Tests alert feeds, unread counts, read-state updates, and KPI threshold rule creation & evaluation.
- `tests/test_reports.py`: Tests report types, PDF (`%PDF`) & Excel (`.xlsx`) binary file generation/download, export history, and report scheduling.
- `tests/test_integrations.py`: Tests social account listing, manual sync triggers, sync audit log generation, and account disconnects.
- `tests/test_content_analytics.py`: Tests content overview aggregates, paginated post lists, side-by-side content comparison, top-performing post rankings, and time-series trends.
- `tests/test_audience_analytics.py`: Tests follower growth time-series, full demographic breakdowns (age, gender, geos, devices), and 7x24 active hours heatmap.
- `tests/test_growth_analytics.py`: Tests algorithmic niche trend detection, top hashtag engagement lifts, and regression growth forecasting with confidence intervals.
- `tests/test_auth.py` & `tests/test_rbac.py`: Tests JWT authentication, registration, profile updates, and role-based permissions (`require_roles`).
- `tests/test_health.py`: Verifies `/api/v1/health` connectivity to relational, document, and cache services.

---

## Core API Endpoints

### 1. Social Media Integrations (`/api/v1/integrations`)
- `GET /api/v1/integrations/accounts`: List connected social media channels and sync statuses.
- `POST /api/v1/integrations/connect`: Connect or link a platform account (supports YouTube, Instagram, TikTok, Facebook, X, LinkedIn).
- `POST /api/v1/integrations/{account_id}/sync`: Trigger an immediate synchronous/background platform sync.
- `DELETE /api/v1/integrations/{account_id}`: Disconnect a social channel.
- `GET /api/v1/integrations/sync-logs`: Fetch audit logs of synchronization jobs.

### 2. Content Analytics (`/api/v1/analytics/content`)
- `GET /api/v1/analytics/content/overview`: 8-metric KPI strip (Views, Likes, Comments, Shares, Saves, Watch Time, Reach, ER%).
- `GET /api/v1/analytics/content/posts`: Paginated, sortable, and filterable list of creator posts with computed ER.
- `GET /api/v1/analytics/content/compare`: Multi-post comparative analytics matrix.
- `GET /api/v1/analytics/content/top-performing`: Top posts ranked by views, reach, or engagement rate.
- `GET /api/v1/analytics/content/trends`: Daily engagement velocity time-series.

### 3. Audience Analytics (`/api/v1/analytics/audience`)
- `GET /api/v1/analytics/audience/growth`: Follower growth vs. impressions/reach time-series.
- `GET /api/v1/analytics/audience/demographics`: Age, gender, top countries, top cities, and device usage breakdowns.
- `GET /api/v1/analytics/audience/active-hours`: 7x24 heatmap matrix of audience activity.

### 4. Growth & Trend Analysis (`/api/v1/analytics/growth`)
- `GET /api/v1/analytics/growth/trends`: Niche content trends with algorithmic momentum scores.
- `GET /api/v1/analytics/growth/hashtags`: Top hashtags ranked by average reach and engagement lift %.
- `GET /api/v1/analytics/growth/forecast`: Historical regression model projecting 7–60 days of audience growth.

### 5. Authentication & Dashboard
- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `PUT /api/v1/users/profile`
- `GET /api/v1/dashboard/overview`, `GET /api/v1/dashboard/engagement-trends`, `GET /api/v1/dashboard/platform-breakdown`, `GET /api/v1/dashboard/top-content`

### 6. Revenue & Sponsorship Analytics (`/api/v1/revenue`) — Milestone 3
- `GET /api/v1/revenue/overview`: Total earnings, monthly recurring/ad revenue, sponsorship pipeline value, average deal size, and breakdowns by 5 sources (`Sponsorships`, `Ad Revenue`, `Affiliate Marketing`, `Brand Collaborations`, `Subscription Revenue`) and platform.
- `GET /api/v1/revenue/trends`: Multi-source daily revenue trajectory.
- `GET /api/v1/revenue/entries` & `POST /api/v1/revenue/entries`: List and record earnings entries.
- `GET /api/v1/revenue/sponsorships`, `POST /api/v1/revenue/sponsorships`, `PUT /api/v1/revenue/sponsorships/{id}`, `DELETE /api/v1/revenue/sponsorships/{id}`: Full CRUD for sponsorship deal tracking (`Proposed` → `Active` → `Completed` → `Paid`).
- `GET /api/v1/revenue/insights`: RPM, CPM, top-earning platform/source, and sponsorship conversion rate insights.

### 7. Notifications & KPI Threshold Alerts (`/api/v1/notifications`) — Milestone 3
- `GET /api/v1/notifications/`: User alert feed (`performance`, `engagement`, `revenue`, `weekly_report`) + unread count.
- `PUT /api/v1/notifications/{id}/read` & `PUT /api/v1/notifications/read-all`: Mark notifications read.
- `GET /api/v1/notifications/rules`, `POST /api/v1/notifications/rules`, `DELETE /api/v1/notifications/rules/{id}`: Custom KPI threshold rules evaluated automatically by Celery Beat (`app/workers/reporting_tasks.py`).

### 8. Reports & Export Center (`/api/v1/reports`) — Milestone 3
- `GET /api/v1/reports/types`: Available report types (`analytics`, `audience`, `revenue`, `growth`, `platform_comparison`), platforms, ranges, and formats (`pdf`, `xlsx`).
- `POST /api/v1/reports/generate`: Immediately generate and download styled **PDF** (`reportlab`) or multi-sheet **Excel (`.xlsx`)** (`openpyxl`) reports.
- `GET /api/v1/reports/history` & `GET /api/v1/reports/history/{id}/download`: View and re-download past exports.
- `GET /api/v1/reports/schedule` & `POST /api/v1/reports/schedule`: Configure weekly or monthly scheduled reporting preferences.

---

## Frontend Navigation & Visualization Views

1. **Creator Overview Dashboard (`/dashboard`)**: White & Sky-Blue glassmorphism KPI overview (with live `Estimated Revenue` synced from Revenue API), engagement velocity, channel share, and top content.
2. **Social Integrations (`/integrations`)**: Visual channel cards for YouTube (live Data API v3), Instagram, TikTok, Facebook, X (mock/sandbox adapter), and LinkedIn.
3. **Content Analytics (`/content-analytics`)**: 8-metric KPI strip, dynamic side-by-side post comparator, and filterable content catalog.
4. **Audience Insights (`/audience`)**: Follower growth vs. impressions, age & gender distributions, geographic breakdown, device usage, and 7x24 active hours heatmap.
5. **Growth & Forecasting (`/growth-trends`)**: Regression audience growth forecast with confidence intervals, trending niche topics, and hashtag leaderboard.
6. **Revenue & Deals (`/revenue`)**: Monetization KPIs, multi-source revenue trend & donut charts, financial RPM/CPM insights, sponsorship deal CRUD tracker, and earnings ledger.
7. **Alerts & Rules (`/notifications` + Navbar Bell)**: Real-time top-navbar notification bell dropdown + dedicated alert feed and KPI threshold rule builder.
8. **Reports & Export Center (`/reports`)**: Interactive report builder for one-click PDF & Excel (`.xlsx`) downloads, weekly/monthly report scheduling, and export history table.
