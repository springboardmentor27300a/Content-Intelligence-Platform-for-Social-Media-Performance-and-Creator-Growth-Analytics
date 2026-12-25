# File Guide
- `README.md`: installation, run commands and demo accounts.
- `backend/app/main.py`: FastAPI app and startup initialization.
- `backend/app/models.py`: SQLAlchemy database entities.
- `backend/app/routers/`: authentication, dashboard and admin API routes.
- `frontend/src/App.jsx`: login, registration and creator dashboard screens.
- `frontend/src/styles.css`: responsive visual styling.
- `docs/`: milestone requirements, workflows, architecture, schema, wireframes and tests.
- `presentation/MILESTONE_1_PRESENTATION.md`: slide-by-slide presentation content.

## Milestone 2 additions
- `backend/app/services/social/{base,demo,live}.py`: connector contract, demo generator, live API connectors.
- `backend/app/services/sync.py`: fetch/normalise/store pipeline. `backend/app/services/analytics.py`: engagement, audience, growth, trend calculations.
- `backend/app/routers/{integrations,analytics}.py`: new API routes. `backend/tests/`: Milestone 2 tests.
- `frontend/src/Layout.jsx`: shared shell/navigation. `frontend/src/pages/`: Overview (M1), ContentAnalytics, Audience, Growth, Integrations.
- `docs/MILESTONE_2_REPORT.md`: completion report.

## Milestone 3 additions
- `backend/app/services/{revenue,alerts,kpi,reports,exporters}.py`: revenue analytics, alert rules, KPI calculation, report builder, PDF/Excel export.
- `backend/app/routers/{revenue,notifications,kpis,reports}.py`: new API routes (revenue.py also holds sponsorships). `backend/app/seed.py` adds labelled SAMPLE revenue for the demo creator.
- `backend/tests/test_milestone3.py`: 28 Milestone 3 tests.
- `frontend/src/pages/{Revenue,Sponsorships,Kpis,Reports,Notifications}.jsx`: new screens; `Layout.jsx` adds navigation and the notification bell; `Overview.jsx` shows live KPIs and recent alerts.
- `docs/API_DOCUMENTATION.md`, `docs/MILESTONE_3_REPORT.md`.

## Milestone 4 additions
- `backend/app/main.py`: health endpoint, gzip, security/timing headers, production checks. `backend/app/db/indexes.py`: composite indexes. `backend/app/bootstrap.py`, `backend/scripts/create_admin.py`: first administrator.
- `backend/scripts/benchmark.py`: latency benchmark. `backend/tests/test_milestone4.py`: workflow, security, concurrency and operations tests.
- `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `docker-compose.yml`, `.env.docker.example`, `.github/workflows/ci.yml`: deployment and CI.
- `docs/DEPLOYMENT.md`, `docs/TESTING.md`, `docs/USER_GUIDE.md`, `docs/DEMO_SCRIPT.md`, `docs/MILESTONE_4_REPORT.md/.pdf`.
