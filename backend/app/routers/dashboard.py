from sqlalchemy import func
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.dependencies import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.models.workspace import WorkspaceItem

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary")
def dashboard_summary(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return database-backed dashboard counts for the authenticated role."""
    if current_user.role == "administrator":
        total_users = db.query(User).count()
        role_counts = dict(
            db.query(User.role, func.count(User.id)).group_by(User.role).all()
        )
        return {
            "role": current_user.role,
            "user_name": current_user.name,
            "title": "Administrator Dashboard",
            "description": "Manage CreatorIQ accounts and review platform access.",
            "metrics": [
                {"label": "Total users", "value": total_users},
                {"label": "Creators", "value": role_counts.get("creator", 0)},
                {"label": "Agency accounts", "value": role_counts.get("agency", 0)},
                {"label": "Marketing teams", "value": role_counts.get("marketing_team", 0)},
            ],
            "sections": ["User management", "Role overview", "Access control"],
        }

    if current_user.role in {"agency", "marketing_team"}:
        query = db.query(WorkspaceItem).filter(
            WorkspaceItem.owner_user_id == current_user.id,
            WorkspaceItem.owner_role == current_user.role,
        )
        total = query.count()
        in_progress = query.filter(WorkspaceItem.status == "in_progress").count()
        completed = query.filter(WorkspaceItem.status == "completed").count()
        planned = query.filter(WorkspaceItem.status == "planned").count()
        is_agency = current_user.role == "agency"
        return {
            "role": current_user.role,
            "user_name": current_user.name,
            "title": "Agency Workspace" if is_agency else "Marketing Team Workspace",
            "description": (
                "Organize creator partnerships and track collaboration progress."
                if is_agency else
                "Plan marketing campaigns and track their execution."
            ),
            "metrics": [
                {"label": "Total " + ("partnerships" if is_agency else "campaigns"), "value": total},
                {"label": "Planned", "value": planned},
                {"label": "In progress", "value": in_progress},
                {"label": "Completed", "value": completed},
            ],
            "sections": (
                ["Creator partnerships", "Partner details", "Progress tracking"]
                if is_agency else
                ["Campaign planner", "Platform coordination", "Campaign progress"]
            ),
        }

    return {
        "role": current_user.role,
        "user_name": current_user.name,
        "title": "Creator Dashboard",
        "description": "Track your content performance and audience growth.",
        "metrics": [],
        "sections": ["Content performance", "Audience overview", "Growth trends"],
    }


@router.get("/agency")
def agency_dashboard(current_user: User = Depends(get_current_user)):
    if current_user.role != "agency":
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Agency role required")
    return {"message": "Agency workspace available", "user": current_user.name}


@router.get("/marketing")
def marketing_dashboard(current_user: User = Depends(get_current_user)):
    if current_user.role != "marketing_team":
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Marketing Team role required")
    return {"message": "Marketing workspace available", "user": current_user.name}


@router.get("/creator")
def creator_dashboard(current_user: User = Depends(get_current_user)):
    if current_user.role != "creator":
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Creator role required")
    return {"message": "Creator workspace available", "user": current_user.name}


@router.get("/administrator")
def administrator_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "administrator":
        from fastapi import HTTPException
        raise HTTPException(status_code=403, detail="Administrator role required")
    return {"message": "Administrator workspace available", "total_users": db.query(User).count()}
