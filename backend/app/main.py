import logging
import time
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from app.core.config import settings
from app.db.indexes import ensure_indexes
from app.db.session import Base, engine
from app.routers import auth, dashboard, admin, integrations, analytics, revenue, notifications, kpis, reports
from app.seed import seed_demo_data
from app.bootstrap import ensure_admin

logging.basicConfig(level=getattr(logging, settings.log_level.upper(), logging.INFO), format="%(asctime)s %(levelname)s %(name)s: %(message)s")
logging.getLogger("httpx").setLevel(logging.WARNING)
log = logging.getLogger("creatoriq")

app = FastAPI(title=settings.app_name, version="4.0.0",
              description="CreatorIQ API: Milestone 1 (auth, dashboard), Milestone 2 (content analytics, social integration), "
                          "Milestone 3 (revenue analytics, reporting, notifications, KPIs), Milestone 4 (testing, optimisation, deployment).")
app.add_middleware(GZipMiddleware, minimum_size=1000)
app.add_middleware(CORSMiddleware, allow_origins=settings.allowed_origins, allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
                   expose_headers=["Content-Disposition", "X-Process-Time-Ms"])


@app.middleware("http")
async def timing_and_security_headers(request: Request, call_next):
    start = time.perf_counter()
    response = await call_next(request)
    response.headers["X-Process-Time-Ms"] = f"{(time.perf_counter() - start) * 1000:.1f}"
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "same-origin")
    return response


app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(admin.router)
app.include_router(integrations.router)
app.include_router(analytics.router)
app.include_router(revenue.router)
app.include_router(revenue.sponsorships)
app.include_router(notifications.router)
app.include_router(kpis.router)
app.include_router(reports.router)


@app.on_event("startup")
def startup():
    settings.validate_for_production()
    Base.metadata.create_all(bind=engine)
    n = ensure_indexes(engine)
    if settings.seed_demo_data:
        seed_demo_data()
    if settings.bootstrap_admin_email and ensure_admin(settings.bootstrap_admin_email, settings.bootstrap_admin_password):
        log.info("Bootstrap administrator created: %s", settings.bootstrap_admin_email)
    log.info("CreatorIQ started (env=%s, db=%s, indexes=%d, demo_seed=%s)", settings.app_env, engine.dialect.name, n, settings.seed_demo_data)


@app.get("/")
def root():
    return {"message": "CreatorIQ API is running", "docs": "/docs", "health": "/api/health"}


@app.get("/api/health", tags=["Operations"])
def health():
    """Liveness/readiness probe used by Docker and cloud load balancers. Checks the database connection."""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as exc:  # noqa: BLE001
        log.error("health check failed: %s", exc)
        return JSONResponse(status_code=503, content={"status": "unavailable", "database": "down"})
    return {"status": "ok", "database": "up", "version": app.version, "environment": settings.app_env}
