from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models.user import User, CreatorProfile
from app.schemas.auth import RegisterRequest, LoginRequest, AuthResponse, UserResponse
from app.core.security import hash_password, verify_password, create_access_token
from app.core.dependencies import get_current_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    email = data.email.lower()
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    # Public registration is deliberately creator-only.
    user = User(
        name=data.name.strip(),
        email=email,
        hashed_password=hash_password(data.password),
        role="creator",
    )
    db.add(user)
    db.flush()
    db.add(CreatorProfile(user_id=user.id, display_name=data.name.strip()))
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=AuthResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email.lower()).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    # Never trust the role dropdown to grant permissions. Compare it with DB role.
    if user.role != data.selected_role:
        raise HTTPException(
            status_code=403,
            detail=f"This account belongs to the {user.role.replace('_', ' ')} role. Select that role to continue.",
        )

    token = create_access_token(str(user.id))
    return AuthResponse(access_token=token, user=user)


@router.get("/me", response_model=UserResponse)
def me(current_user: User = Depends(get_current_user)):
    return current_user
