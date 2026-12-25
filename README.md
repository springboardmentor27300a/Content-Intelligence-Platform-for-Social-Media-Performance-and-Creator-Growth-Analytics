# CreatorIQ: Creator Analytics & Content Performance Dashboard

A full-stack analytics platform for creators, agencies and marketing teams: social media analytics, audience insights,
revenue and sponsorship tracking, alerts, KPI monitoring, and PDF/Excel reporting.

**Status: Milestone 4 (final).** Built in four milestones on one codebase: M1 authentication and dashboard, M2 content analytics and
social integration, M3 revenue analytics and reporting, M4 testing, optimisation, Docker deployment and documentation.

| | |
|---|---|
| Backend | Python 3.12, FastAPI, SQLAlchemy, Pydantic, JWT (python-jose), reportlab, openpyxl |
| Frontend | React 18, Vite, React Router, Recharts, Axios |
| Database | SQLite by default (zero setup); PostgreSQL 16 supported and tested via `DATABASE_URL` |
| Deployment | Docker, Docker Compose (nginx + FastAPI + PostgreSQL), GitHub Actions CI |

## Important: what is real data and what is demo data
- **Social media metrics run in DEMO mode** unless you add API credentials. Demo data is generated locally, is fictional, and is labelled "DEMO" in the interface and reports. The live connectors (YouTube, Instagram, TikTok, Facebook, LinkedIn) are implemented but **have not been tested against real accounts**.
- **Revenue data is entered by the user.** The demo creator account ships with generated **SAMPLE** revenue and deals (labelled, removable). The platforms' own earnings APIs are not integrated.
- **The application has not been deployed to AWS or Azure** by the author. Docker/Compose, nginx and CI files are provided and the production configuration was verified locally with real nginx and PostgreSQL (see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)); the Docker images themselves have not been built in the authoring environment.

## Quick start (local development)
Requirements: Python 3.12+, Node.js 20+.

```bash
# 1. Backend  (http://localhost:8000, API docs at /docs)
cd backend
python -m venv .venv && source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                     # Windows: copy .env.example .env
uvicorn app.main:app --reload

# 2. Frontend  (http://localhost:5173)  - in a second terminal
cd frontend
npm install
npm run dev
```
Open http://localhost:5173 and sign in with a demo account (created automatically on first start):

| Role | Email | Password |
|---|---|---|
| Creator | creator@creatoriq.local | Creator123! |
| Agency | agency@creatoriq.local | Agency123! |
| Marketing Team | marketing@creatoriq.local | Marketing123! |
| Administrator | admin@creatoriq.local | Admin123! |

The Creator account has pre-connected demo social accounts and sample revenue. See [docs/USER_GUIDE.md](docs/USER_GUIDE.md).

## Run with Docker (frontend + backend + PostgreSQL)
```bash
cp .env.docker.example .env      # set POSTGRES_PASSWORD and SECRET_KEY (and the admin login or demo seeding)
docker compose up --build -d
# open http://localhost:8080      API docs: http://localhost:8080/docs      health: http://localhost:8080/api/health
```
Production defaults: `APP_ENV=production` (refuses a weak `SECRET_KEY`), no demo users/data (`SEED_DEMO_DATA=false`), first administrator created from `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD`. For a demonstration deployment set `SEED_DEMO_DATA=true`. Cloud steps for AWS and Azure: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Tests
```bash
cd backend
pip install -r requirements-dev.txt
python -m pytest -q                       # 72 tests, temporary SQLite database, no network needed
python -m pytest -q --cov=app             # coverage report (95% at release)
TEST_DATABASE_URL=postgresql+psycopg://user:pass@localhost:5432/testdb python -m pytest -q    # same suite on PostgreSQL
python scripts/benchmark.py               # API latency and concurrency benchmark
```
Details and results: [docs/TESTING.md](docs/TESTING.md).

## Features by milestone
- **M1:** registration/login (JWT), four roles with role-based access, creator dashboard with charts.
- **M2:** engagement tracking, audience reports, growth and trend charts, connectors for 5 platforms, sync pipeline, multi-platform account management. Endpoints: `/api/integrations/*`, `/api/analytics/*`.
- **M3:** revenue entries (5 sources), sponsorship deals, monetization trends, report generation, PDF/Excel export, 7 configurable alert rules with notifications, KPI monitoring with targets. Endpoints: `/api/revenue/*`, `/api/sponsorships/*`, `/api/notifications/*`, `/api/kpis/*`, `/api/reports/*`.
- **M4:** `/api/health`, composite database indexes, gzip, security headers, production settings, bootstrap administrator, code-split frontend, responsive fixes, Docker/Compose/nginx/CI, 72 tests.

Full API reference: [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md) (also live at `/docs`).

## Configuration (environment variables, see `backend/.env.example`)
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | `sqlite:///./creatoriq.db` (default) or `postgresql+psycopg://user:pass@host:5432/db` |
| `SECRET_KEY` | JWT signing key. Must be 32+ random characters when `APP_ENV=production` |
| `APP_ENV` | `development` or `production` |
| `CORS_ORIGINS` / `FRONTEND_ORIGIN` | Allowed browser origins (comma-separated) |
| `SEED_DEMO_DATA` | Create demo users and sample data at startup (disable in production) |
| `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD` | Create the first administrator (password 12+ characters). Or run `python scripts/create_admin.py EMAIL PASSWORD` |
| `YOUTUBE_API_KEY`, `INSTAGRAM_ACCESS_TOKEN`, `FACEBOOK_ACCESS_TOKEN`, `TIKTOK_ACCESS_TOKEN`, `LINKEDIN_ACCESS_TOKEN` | Optional live social API credentials (empty = demo mode) |
| `FORCE_DEMO_MODE` | Ignore configured social credentials |

## Project structure
```
backend/app/        FastAPI app: routers/ (API), services/ (analytics, revenue, alerts, KPIs, reports, exporters, social connectors), models.py, seed.py
backend/tests/      72 tests (milestones 2-4)     backend/scripts/   benchmark.py, create_admin.py
frontend/src/       React app: pages/, Layout.jsx, App.jsx        frontend/nginx.conf  production web server config
docker-compose.yml  db + backend + frontend       .github/workflows/ci.yml   CI pipeline
docs/               user guide, API, deployment, testing, demo script, milestone reports
```

## Known limitations
No email/push notification delivery (alerts are in-app); no scheduled/automatic reports; no background scheduler (syncs are manual); single currency (USD); no Redis cache or MongoDB (not needed at this scale; the PostgreSQL/SQLite database serves all data); no OAuth login flow for social platforms (tokens are server-side environment variables); no Alembic migrations (tables and indexes are created at startup); live social connectors untested against real accounts; no real-cloud deployment performed.

## Troubleshooting
- **App fails to start with `ModuleNotFoundError: httpx`/bcrypt errors:** reinstall with `pip install -r requirements.txt` from the `backend` folder of this release (earlier milestone packages shipped an incomplete requirements file).
- **Login works but the dashboard bounces to the login page:** make sure the backend is running and `FRONTEND_ORIGIN`/`CORS_ORIGINS` matches the URL you opened (e.g. `http://localhost:5173`).
- **`SECRET_KEY must be set ...` at startup:** you are in `APP_ENV=production`; set a random key of 32+ characters.
