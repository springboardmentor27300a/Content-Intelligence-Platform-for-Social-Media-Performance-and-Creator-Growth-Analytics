from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings
from app.routers import (
    auth_router,
    billing_router,
    analytics_router,
    content_router,
    audience_router,
    trends_router,
    revenue_router,
    social_router,
    notifications_router,
    reports_router,
    milestones_router,
)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Creator Dashboard API: SQLite Auth + Multi-Module Analytics",
    version=settings.VERSION,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=".*",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register Project 1 SQLite auth routes (/api/register, /api/login, /api/users)
app.include_router(auth_router.legacy_auth_router, prefix=settings.API_V1_STR)
# Register Project 2 modular routes
app.include_router(auth_router.router, prefix=settings.API_V1_STR)
app.include_router(billing_router.router, prefix=settings.API_V1_STR)
app.include_router(analytics_router.router, prefix=settings.API_V1_STR)
app.include_router(content_router.router, prefix=settings.API_V1_STR)
app.include_router(audience_router.router, prefix=settings.API_V1_STR)
app.include_router(trends_router.router, prefix=settings.API_V1_STR)
app.include_router(revenue_router.router, prefix=settings.API_V1_STR)
app.include_router(social_router.router, prefix=settings.API_V1_STR)
app.include_router(notifications_router.router, prefix=settings.API_V1_STR)
app.include_router(reports_router.router, prefix=settings.API_V1_STR)
app.include_router(milestones_router.router, prefix=settings.API_V1_STR)


@app.get("/")
def root():
    return {
        "message": "Creator Dashboard API is running",
        "app": settings.PROJECT_NAME,
        "status": "online",
        "docs": "/docs",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "services": {
            "auth": "ok",
            "analytics_engine": "ok",
            "social_sync_pipeline": "ok",
            "revenue_tracker": "ok",
            "milestone_validator": "ok",
        },
    }
