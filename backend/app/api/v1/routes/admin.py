from datetime import datetime, timezone
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.db.postgres import get_db
from app.api.deps import require_roles
from app.models.user import User, Role
from app.models.metrics import ContentMetricsSummary, SocialAccount

router = APIRouter()

@router.get("/system-stats", dependencies=[Depends(require_roles(["Administrator"]))])
def get_system_stats(
    db: Session = Depends(get_db),
    admin_user: User = Depends(require_roles(["Administrator"]))
):
    """
    Administrator-only endpoint displaying system-wide aggregate statistics,
    user counts by role, and database storage telemetry.
    """
    total_users = db.query(User).count()
    active_users = db.query(User).filter(User.is_active == True).count()
    total_social_accounts = db.query(SocialAccount).count()
    total_metric_records = db.query(ContentMetricsSummary).count()

    roles_breakdown = db.query(
        Role.name,
        func.count(User.id).label("count")
    ).outerjoin(User, Role.id == User.role_id).group_by(Role.name).all()

    return {
        "status": "success",
        "requested_by": admin_user.email,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "metrics": {
            "total_users": total_users,
            "active_users": active_users,
            "total_connected_social_accounts": total_social_accounts,
            "total_metrics_records": total_metric_records,
            "role_distribution": [
                {"role": r[0], "user_count": r[1]} for r in roles_breakdown
            ]
        }
    }
