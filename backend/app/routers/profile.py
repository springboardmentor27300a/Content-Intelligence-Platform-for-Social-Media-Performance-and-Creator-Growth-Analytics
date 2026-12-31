from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.dependencies import require_roles
from app.db.session import get_db
from app.models.user import User, CreatorProfile
from app.schemas.profile import ProfileUpdate, ProfileResponse

router = APIRouter(prefix="/profile", tags=["Creator Profile"])


@router.get("/me", response_model=ProfileResponse)
def get_my_profile(
    current_user: User = Depends(require_roles("creator")),
    db: Session = Depends(get_db),
):
    profile = db.query(CreatorProfile).filter(CreatorProfile.user_id == current_user.id).first()
    if profile is None:
        profile = CreatorProfile(user_id=current_user.id, display_name=current_user.name)
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


@router.put("/me", response_model=ProfileResponse)
def update_my_profile(
    data: ProfileUpdate,
    current_user: User = Depends(require_roles("creator")),
    db: Session = Depends(get_db),
):
    profile = db.query(CreatorProfile).filter(CreatorProfile.user_id == current_user.id).first()
    if profile is None:
        profile = CreatorProfile(user_id=current_user.id, display_name=current_user.name)
        db.add(profile)
    profile.display_name = data.display_name
    profile.niche = data.niche
    profile.platform = data.platform
    db.commit()
    db.refresh(profile)
    return profile
