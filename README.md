# CreatorIQ — Content Intelligence Platform for Social Media Performance & Creator Growth Analytics

![Python](https://img.shields.io/badge/Python-3.13-blue?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-UI-38B2AC?logo=tailwind-css&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-Railway-4479A1?logo=mysql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-Caching-DC382D?logo=redis&logoColor=white)

**CreatorIQ** is a full-stack **Content Intelligence & Creator Growth Analytics Platform** built during the **Infosys Springboard Virtual Internship 7.0 (Batch 5 — Python Tech Stack)**. It empowers content creators, agencies, marketing teams, and administrators to connect social media accounts, track cross-platform performance metrics, analyze audience growth, and generate actionable content insights through a unified dashboard.

---

## Live Deployments

| Component | Platform | URL |
| :--- | :--- | :--- |
| **Frontend (UI)** | Vercel | [https://creator-iq-xi-fawn.vercel.app](https://creator-iq-xi-fawn.vercel.app) |
| **Backend (API)** | Render | [https://creatoriq-p5gv.onrender.com](https://creatoriq-p5gv.onrender.com) |
| **Health Check** | Render | [https://creatoriq-p5gv.onrender.com/health](https://creatoriq-p5gv.onrender.com/health) |

---

## Key Features

### 1. Authentication & 4-Tier Role-Based Access Control (RBAC)
* Secure **JWT-based authentication** with password hashing (`bcrypt`).
* Dedicated role management supporting 4 access tiers:
  * **`creator`**: Connect personal social accounts, view performance trends, and track growth.
  * **`agency`**: Manage and monitor multiple creator profiles and comparative analytics.
  * **`marketing_team`**: Analyze campaign performance, reach, engagement, and revenue insights.
  * **`admin`**: Platform-wide oversight, user management, and system health monitoring.

### 2. Multi-Platform OAuth2 Integrations
* **YouTube OAuth Integration**: Connect YouTube channels to fetch views, watch time, subscribers, and content performance analytics.
* **Instagram OAuth Integration**: Connect Instagram accounts via Meta Graph API workflows (`oauth.py` & `instagram_service.py`) for reach and engagement tracking.
* Extensible service architecture designed for multi-platform analytics (YouTube, Instagram, X, TikTok, Facebook, and LinkedIn).

### 3. Analytics & Content Performance Dashboard
* **Overview Dashboard**: High-level KPI cards (Views, Watch Time, Reach, Engagement Rate).
* **Content Performance**: Deep-dive analytics, comparison bar charts (`comparisonBarChart`), and reach analysis (`Reachanalysis`).
* **Growth & Revenue Modules**: Track growth trends, revenue metrics, notifications, and downloadable reports (`.xlsx` via `openpyxl`).
* **Caching & Performance**: Redis integration for faster analytics retrieval and reduced external API load.

---

## Tech Stack

### Backend
* **Framework**: FastAPI (Python)
* **ORM & Database**: SQLAlchemy + MySQL (hosted on Railway)
* **Caching**: Redis (hosted on Railway)
* **Auth & Security**: JWT, OAuth2, `bcrypt`, `pydantic-settings`
* **Data & Reporting**: `requests`, `openpyxl`

### Frontend
* **Framework**: React + Vite
* **Styling**: Tailwind CSS
* **Data Visualization**: Recharts & Chart.js
* **HTTP Client**: Axios (`axiosClient.js`)

### Deployment & Infrastructure
* **Frontend**: Vercel
* **Backend**: Render
* **Database & Cache**: Railway (MySQL & Redis)

---

## Project Structure

```text
creatoriq/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── v1/              # Auth, OAuth, Analytics, and Admin routes
│   │   ├── core/                # Config (config.py), Security, Dependencies (deps.py)
│   │   ├── db/                  # Database session (session.py) & SQLAlchemy models
│   │   ├── services/
│   │   │   ├── connectors/      # Platform connectors
│   │   │   ├── admin_service.py
│   │   │   ├── analytics_service.py
│   │   │   ├── auth_service.py
│   │   │   ├── growth_service.py
│   │   │   ├── instagram_service.py
│   │   │   ├── notification_service.py
│   │   │   ├── reports_services.py
│   │   │   └── revenue_service.py
│   │   ├── utils/               # Helper utilities
│   │   ├── main.py              # FastAPI entry point & CORS middleware
│   │   └── tests/               # Backend tests
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── api/                 # axiosClient.js, analyticsApi.js
    │   ├── components/          # Charts (comparisonBarChart, Reachanalysis), Layout
    │   ├── hooks/               # usePlatformAnalytics.js
    │   └── pages/               # Overview, Content Performance, Social Integrations
    └── package.json

