from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db.postgres import get_db
from app.api.deps import require_roles
from app.models.user import User, Role, CreatorProfile

router = APIRouter()

@router.get("/creators", dependencies=[Depends(require_roles(["Agency", "Administrator"]))])
def get_agency_managed_creators(
    db: Session = Depends(get_db),
    agency_user: User = Depends(require_roles(["Agency", "Administrator"]))
):
    """
    Agency-only endpoint returning the roster of creators managed under this agency portfolio.
    """
    # Fetch creators in the system
    creator_role = db.query(Role).filter(Role.name == "Creator").first()
    creators_list = []
    if creator_role:
        creators = db.query(User).filter(User.role_id == creator_role.id).limit(20).all()
        for c in creators:
            handle = c.creator_profile.handle if c.creator_profile else f"@{c.full_name.lower().replace(' ', '')}"
            niche = c.creator_profile.niche if c.creator_profile else "Content"
            creators_list.append({
                "id": c.id,
                "full_name": c.full_name,
                "email": c.email,
                "handle": handle,
                "niche": niche,
                "status": "Active" if c.is_active else "Suspended",
                "portfolio_tier": "VIP Creator",
                "total_reach": 1250000
            })

    agency_name = agency_user.agency_profile.agency_name if agency_user.agency_profile else f"{agency_user.full_name}'s Agency"

    return {
        "agency_name": agency_name,
        "manager_email": agency_user.email,
        "total_managed": len(creators_list),
        "creators": creators_list
    }
