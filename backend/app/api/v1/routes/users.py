from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.postgres import get_db
from app.api.deps import get_current_user
from app.models.user import User, CreatorProfile, AgencyProfile
from app.schemas.auth import ProfileUpdateRequest, UserResponse
from app.api.v1.routes.auth import build_user_response

router = APIRouter()

@router.get("/profile", response_model=UserResponse)
def get_profile(current_user: User = Depends(get_current_user)):
    return build_user_response(current_user)

@router.put("/profile", response_model=UserResponse)
def update_profile(
    update_data: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    if update_data.full_name is not None:
        current_user.full_name = update_data.full_name

    role_name = current_user.role.name if current_user.role else ""

    if role_name == "Creator" or current_user.creator_profile is not None:
        if not current_user.creator_profile:
            current_user.creator_profile = CreatorProfile(user_id=current_user.id)
            db.add(current_user.creator_profile)
        
        if update_data.handle is not None:
            current_user.creator_profile.handle = update_data.handle
        if update_data.bio is not None:
            current_user.creator_profile.bio = update_data.bio
        if update_data.niche is not None:
            current_user.creator_profile.niche = update_data.niche
        if update_data.primary_platform is not None:
            current_user.creator_profile.primary_platform = update_data.primary_platform
        if update_data.target_monthly_revenue is not None:
            current_user.creator_profile.target_monthly_revenue = update_data.target_monthly_revenue
        if update_data.website_url is not None:
            current_user.creator_profile.website_url = update_data.website_url

    if role_name == "Agency" or current_user.agency_profile is not None:
        if not current_user.agency_profile:
            current_user.agency_profile = AgencyProfile(
                user_id=current_user.id,
                agency_name=update_data.agency_name or f"{current_user.full_name}'s Agency"
            )
            db.add(current_user.agency_profile)

        if update_data.agency_name is not None:
            current_user.agency_profile.agency_name = update_data.agency_name
        if update_data.contact_phone is not None:
            current_user.agency_profile.contact_phone = update_data.contact_phone

    db.commit()
    db.refresh(current_user)
    return build_user_response(current_user)
