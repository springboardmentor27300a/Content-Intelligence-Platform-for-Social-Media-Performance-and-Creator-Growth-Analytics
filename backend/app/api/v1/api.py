from fastapi import APIRouter
from app.api.v1.routes import (
    auth,
    users,
    dashboard,
    health,
    admin,
    agency,
    integrations,
    content_analytics,
    audience_analytics,
    growth_analytics,
    revenue,
    notifications,
    reports
)

api_router = APIRouter()

api_router.include_router(health.router, tags=["Health"])
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(users.router, prefix="/users", tags=["Users & Profiles"])
api_router.include_router(dashboard.router, prefix="/dashboard", tags=["Creator Dashboard"])
api_router.include_router(agency.router, prefix="/agency", tags=["Agency Operations"])
api_router.include_router(admin.router, prefix="/admin", tags=["Administrator Governance"])

# Milestone 2: Modules 2, 3, 4, 6
api_router.include_router(integrations.router, prefix="/integrations", tags=["Social Media Integrations"])
api_router.include_router(content_analytics.router, prefix="/analytics/content", tags=["Content Analytics"])
api_router.include_router(audience_analytics.router, prefix="/analytics/audience", tags=["Audience Analytics"])
api_router.include_router(growth_analytics.router, prefix="/analytics/growth", tags=["Growth & Trend Analysis"])

# Milestone 3: Modules 5, 8, 9
api_router.include_router(revenue.router, prefix="/revenue", tags=["Revenue & Sponsorships"])
api_router.include_router(notifications.router, prefix="/notifications", tags=["Notifications & Alerts"])
api_router.include_router(reports.router, prefix="/reports", tags=["Reports & Export"])
