from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.postgres import get_db
from app.core.security import verify_password, get_password_hash, create_access_token, create_refresh_token, decode_token
from app.models.user import User, Role, CreatorProfile, AgencyProfile
from app.schemas.auth import RegisterRequest, LoginRequest, RefreshTokenRequest, TokenResponse, UserResponse, CreatorProfileSchema, AgencyProfileSchema
from app.api.deps import get_current_user

router = APIRouter()

PUBLIC_REGISTER_ROLES = ["Creator", "Agency", "Marketing Team"]
VALID_ROLES = [*PUBLIC_REGISTER_ROLES, "Administrator"]

def build_user_response(user: User) -> UserResponse:
    creator_p = None
    if user.creator_profile:
        creator_p = CreatorProfileSchema(
            id=user.creator_profile.id,
            handle=user.creator_profile.handle,
            bio=user.creator_profile.bio,
            niche=user.creator_profile.niche,
            primary_platform=user.creator_profile.primary_platform,
            target_monthly_revenue=float(user.creator_profile.target_monthly_revenue or 0.0),
            website_url=user.creator_profile.website_url
        )
    agency_p = None
    if user.agency_profile:
        agency_p = AgencyProfileSchema(
            id=user.agency_profile.id,
            agency_name=user.agency_profile.agency_name,
            company_registration=user.agency_profile.company_registration,
            managed_creators_count=user.agency_profile.managed_creators_count,
            contact_phone=user.agency_profile.contact_phone
        )
    return UserResponse(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        role_name=user.role.name if user.role else "Unknown",
        is_active=user.is_active,
        is_verified=user.is_verified,
        creator_profile=creator_p,
        agency_profile=agency_p
    )

@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    if req.role.strip().lower() in ("administrator", "admin"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Public registration for Administrator accounts is disabled. Contact an existing administrator."
        )
    if req.role not in PUBLIC_REGISTER_ROLES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid role '{req.role}'. Valid public roles are: {PUBLIC_REGISTER_ROLES}"
        )

    # Check existing user
    existing_user = db.query(User).filter(User.email == req.email.lower()).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )

    # Get or create Role
    role_obj = db.query(Role).filter(Role.name == req.role).first()
    if not role_obj:
        role_obj = Role(name=req.role, description=f"Role for {req.role}")
        db.add(role_obj)
        db.flush()

    hashed_pw = get_password_hash(req.password)
    new_user = User(
        email=req.email.lower(),
        hashed_password=hashed_pw,
        full_name=req.full_name,
        role_id=role_obj.id,
        is_active=True,
        is_verified=True
    )
    db.add(new_user)
    db.flush()

    # Create associated profile
    if req.role == "Creator":
        handle = req.handle or f"@{req.full_name.lower().replace(' ', '')}"
        creator_prof = CreatorProfile(
            user_id=new_user.id,
            handle=handle,
            niche=req.niche or "Content Creation",
            primary_platform="YouTube",
            target_monthly_revenue=5000.00
        )
        db.add(creator_prof)
    elif req.role == "Agency":
        agency_prof = AgencyProfile(
            user_id=new_user.id,
            agency_name=req.agency_name or f"{req.full_name}'s Agency",
            managed_creators_count=1
        )
        db.add(agency_prof)

    db.commit()
    db.refresh(new_user)

    # Generate tokens
    access_token = create_access_token(new_user.id, extra_claims={"role": role_obj.name})
    refresh_token = create_refresh_token(new_user.id, extra_claims={"role": role_obj.name})

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=build_user_response(new_user)
    )

@router.post("/login", response_model=TokenResponse)
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email.lower()).first()
    if not user or not verify_password(req.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Account is inactive"
        )

    role_name = user.role.name if user.role else "Creator"
    access_token = create_access_token(user.id, extra_claims={"role": role_name})
    refresh_token = create_refresh_token(user.id, extra_claims={"role": role_name})

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=build_user_response(user)
    )

@router.get("/me", response_model=UserResponse)
def get_current_authenticated_user(current_user: User = Depends(get_current_user)):
    return build_user_response(current_user)


@router.post("/refresh", response_model=TokenResponse)
def refresh_access_token(req: RefreshTokenRequest, db: Session = Depends(get_db)):
    payload = decode_token(req.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found or inactive",
        )

    role_name = user.role.name if user.role else "Creator"
    new_access = create_access_token(user.id, extra_claims={"role": role_name})
    new_refresh = create_refresh_token(user.id, extra_claims={"role": role_name})

    return TokenResponse(
        access_token=new_access,
        refresh_token=new_refresh,
        token_type="bearer",
        user=build_user_response(user),
    )
