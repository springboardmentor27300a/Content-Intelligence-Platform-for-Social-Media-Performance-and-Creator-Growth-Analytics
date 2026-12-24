"""Small CreatorIQ Milestone 1 API for local presentation use."""

import os
from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Annotated, Literal

import jwt
from fastapi import Depends, FastAPI, HTTPException, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from pwdlib import PasswordHash
from sqlalchemy import Boolean, DateTime, ForeignKey, String, Text, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship, sessionmaker


DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+psycopg://creatoriq:creatoriq@localhost:5433/creatoriq",
)
SECRET_KEY = os.getenv("SECRET_KEY", "local-demo-secret-change-before-sharing")
ALGORITHM = "HS256"
TOKEN_MINUTES = 60
ROLES = {"creator", "agency", "marketing", "admin"}

engine = create_engine(DATABASE_URL, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, expire_on_commit=False)
password_hash = PasswordHash.recommended()
bearer = HTTPBearer(auto_error=False)


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120))
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(24), default="creator")
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))
    profile: Mapped["CreatorProfile | None"] = relationship(
        back_populates="user", cascade="all, delete-orphan", uselist=False
    )
    workspace_profile: Mapped["WorkspaceProfile | None"] = relationship(
        back_populates="user", cascade="all, delete-orphan", uselist=False
    )


class CreatorProfile(Base):
    __tablename__ = "creator_profiles"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    handle: Mapped[str] = mapped_column(String(80), default="@yourhandle")
    niche: Mapped[str] = mapped_column(String(100), default="Lifestyle")
    bio: Mapped[str] = mapped_column(Text, default="")
    time_zone: Mapped[str] = mapped_column(String(80), default="Asia/Kolkata")
    user: Mapped[User] = relationship(back_populates="profile")


class WorkspaceProfile(Base):
    __tablename__ = "workspace_profiles"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), unique=True)
    organization_name: Mapped[str] = mapped_column(String(140), default="")
    website: Mapped[str] = mapped_column(String(255), default="")
    industry: Mapped[str] = mapped_column(String(100), default="")
    team_size: Mapped[int] = mapped_column(default=1)
    focus: Mapped[str] = mapped_column(Text, default="")
    user: Mapped[User] = relationship(back_populates="workspace_profile")


class RegisterInput(BaseModel):
    email: str = Field(min_length=5, max_length=255)
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    role: Literal["creator", "agency", "marketing"] = "creator"
    organization_name: str | None = Field(default=None, max_length=140)


class LoginInput(BaseModel):
    email: str
    password: str


class ProfileInput(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    handle: str | None = Field(default=None, max_length=80)
    niche: str | None = Field(default=None, max_length=100)
    bio: str | None = Field(default=None, max_length=500)
    time_zone: str | None = Field(default=None, max_length=80)
    organization_name: str | None = Field(default=None, max_length=140)
    website: str | None = Field(default=None, max_length=255)
    industry: str | None = Field(default=None, max_length=100)
    team_size: int | None = Field(default=None, ge=1, le=100000)
    focus: str | None = Field(default=None, max_length=500)


class RoleInput(BaseModel):
    role: str


def get_db():
    with SessionLocal() as db:
        yield db


Db = Annotated[Session, Depends(get_db)]


def user_view(user: User) -> dict:
    if user.role in {"agency", "marketing"}:
        profile = user.workspace_profile
        profile_data = {
            "organization_name": profile.organization_name,
            "website": profile.website,
            "industry": profile.industry,
            "team_size": profile.team_size,
            "focus": profile.focus,
        } if profile else {
            "organization_name": "",
            "website": "",
            "industry": "",
            "team_size": 1,
            "focus": "",
        }
    else:
        profile = user.profile
        profile_data = {
            "handle": profile.handle,
            "niche": profile.niche,
            "bio": profile.bio,
            "time_zone": profile.time_zone,
        } if profile else None
    return {
        "id": user.id,
        "email": user.email,
        "full_name": user.full_name,
        "role": user.role,
        "active": user.active,
        "profile": profile_data,
    }


def access_token(user: User) -> str:
    expires = datetime.now(timezone.utc) + timedelta(minutes=TOKEN_MINUTES)
    return jwt.encode({"sub": str(user.id), "exp": expires}, SECRET_KEY, algorithm=ALGORITHM)


def current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    db: Db,
) -> User:
    if not credentials:
        raise HTTPException(status_code=401, detail="Please sign in to continue")
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = int(payload["sub"])
    except (jwt.InvalidTokenError, KeyError, ValueError):
        raise HTTPException(status_code=401, detail="Your session has expired")
    user = db.get(User, user_id)
    if not user or not user.active:
        raise HTTPException(status_code=401, detail="This account is unavailable")
    return user


def administrator(user: Annotated[User, Depends(current_user)]) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Administrator access required")
    return user


def seed_demo_accounts(db: Session) -> None:
    examples = [
        ("joyita@creatoriq.demo", "Joyita Mukherjee", "creator", "@joyitamukherjee", "Lifestyle & wellness"),
        ("admin@creatoriq.demo", "Admin User", "admin", "@adminuser", "Creator partnerships"),
    ]

    if db.scalar(select(User.id).limit(1)) is None:
        for email, name, role, handle, niche in examples:
            user = User(email=email, full_name=name, password_hash=password_hash.hash("CreatorIQ1!"), role=role)
            user.profile = CreatorProfile(handle=handle, niche=niche)
            db.add(user)
    else:
        # Rename the earlier presentation account in existing local databases.
        previous_creator = db.scalar(select(User).where(User.email == "aisha@creatoriq.demo"))
        creator = db.scalar(select(User).where(User.email == "joyita@creatoriq.demo"))
        if creator is None:
            creator = previous_creator
            if creator:
                creator.email = "joyita@creatoriq.demo"
                creator.full_name = "Joyita Mukherjee"
                if creator.profile:
                    creator.profile.handle = "@joyitamukherjee"
        elif creator.full_name == "Aisha Verma":
            creator.full_name = "Joyita Mukherjee"
            if creator.profile and creator.profile.handle == "@aishacreates":
                creator.profile.handle = "@joyitamukherjee"

        admin = db.scalar(select(User).where(User.email == "admin@creatoriq.demo"))
        if admin and admin.full_name == "Jordan Lee":
            admin.full_name = "Admin User"
            if admin.profile and admin.profile.handle == "@creatoriq":
                admin.profile.handle = "@adminuser"
    db.commit()


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        seed_demo_accounts(db)
    yield


app = FastAPI(title="CreatorIQ API", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    return {"status": "ok", "service": "CreatorIQ API"}


@app.post("/api/auth/register", status_code=status.HTTP_201_CREATED)
def register(payload: RegisterInput, db: Db):
    email = payload.email.strip().lower()
    if "@" not in email:
        raise HTTPException(status_code=422, detail="Enter a valid email address")
    if payload.role in {"agency", "marketing"} and not (payload.organization_name or "").strip():
        raise HTTPException(status_code=422, detail="Enter your agency or company name")
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    user = User(
        email=email,
        full_name=payload.full_name.strip(),
        password_hash=password_hash.hash(payload.password),
        role=payload.role,
    )
    if payload.role == "creator":
        user.profile = CreatorProfile()
    else:
        user.workspace_profile = WorkspaceProfile(
            organization_name=payload.organization_name.strip(),
            industry="Creator management" if payload.role == "agency" else "Marketing",
        )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"access_token": access_token(user), "token_type": "bearer", "user": user_view(user)}


@app.post("/api/auth/login")
def login(payload: LoginInput, db: Db):
    user = db.scalar(select(User).where(User.email == payload.email.strip().lower()))
    if not user or not password_hash.verify(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Email or password is incorrect")
    if not user.active:
        raise HTTPException(status_code=403, detail="This account is inactive")
    return {"access_token": access_token(user), "token_type": "bearer", "user": user_view(user)}


@app.get("/api/auth/me")
def who_am_i(user: Annotated[User, Depends(current_user)]):
    return user_view(user)


@app.get("/api/users/me")
def read_profile(user: Annotated[User, Depends(current_user)]):
    return user_view(user)


@app.patch("/api/users/me")
def update_profile(payload: ProfileInput, user: Annotated[User, Depends(current_user)], db: Db):
    changes = payload.model_dump(exclude_unset=True)
    if "full_name" in changes:
        user.full_name = changes.pop("full_name").strip()
    if user.role in {"agency", "marketing"}:
        if user.workspace_profile is None:
            user.workspace_profile = WorkspaceProfile(organization_name=user.full_name)
        fields = {"organization_name", "website", "industry", "team_size", "focus"}
        for field in fields & changes.keys():
            value = changes[field]
            setattr(user.workspace_profile, field, value.strip() if isinstance(value, str) else value)
    elif user.role in {"creator", "admin"}:
        if user.profile is None:
            user.profile = CreatorProfile()
        fields = {"handle", "niche", "bio", "time_zone"}
        for field in fields & changes.keys():
            value = changes[field]
            setattr(user.profile, field, value.strip() if isinstance(value, str) else value)
    db.commit()
    db.refresh(user)
    return user_view(user)


@app.get("/api/dashboard/overview")
def dashboard(user: Annotated[User, Depends(current_user)], db: Db):
    if user.role == "admin":
        members = list(db.scalars(select(User).order_by(User.created_at.desc())).all())
        role_labels = {
            "creator": "Creators",
            "agency": "Agencies",
            "marketing": "Marketing teams",
            "admin": "Administrators",
        }
        role_counts = {
            role: sum(member.role == role for member in members)
            for role in role_labels
        }
        active_count = sum(member.active for member in members)

        return {
            "role": "admin",
            "is_sample": False,
            "metrics": [
                {"label": "Workspace members", "value": str(len(members)), "detail": "Across all roles"},
                {"label": "Active accounts", "value": str(active_count), "detail": "Currently enabled"},
                {"label": "Creator accounts", "value": str(role_counts["creator"]), "detail": "Individual workspaces"},
                {"label": "Organization accounts", "value": str(role_counts["agency"] + role_counts["marketing"]), "detail": "Agencies and marketing teams"},
            ],
            "role_breakdown": [
                {"role": role, "label": label, "count": role_counts[role]}
                for role, label in role_labels.items()
            ],
            "recent_members": [
                {
                    "id": member.id,
                    "full_name": member.full_name,
                    "email": member.email,
                    "role": member.role,
                    "active": member.active,
                    "created_at": member.created_at.isoformat() if member.created_at else None,
                }
                for member in members[:5]
            ],
        }

    if user.role == "agency":
        return {
            "role": "agency",
            "is_sample": True,
            "metrics": [
                {"label": "Managed creators", "value": "12", "change": "+2", "change_label": "this month", "icon": "users"},
                {"label": "Combined audience", "value": "1.28M", "change": "+6.4%", "change_label": "vs previous period", "icon": "eye"},
                {"label": "Average engagement", "value": "5.7%", "change": "+0.8 pts", "change_label": "vs previous period", "icon": "heart"},
                {"label": "Deliverables due", "value": "8", "change": "3 need review", "icon": "check", "attention": True},
            ],
            "weekly": [
                {"day": "Mon", "value": 38}, {"day": "Tue", "value": 45},
                {"day": "Wed", "value": 43}, {"day": "Thu", "value": 58},
                {"day": "Fri", "value": 66}, {"day": "Sat", "value": 72},
                {"day": "Sun", "value": 89},
            ],
            "platforms": [
                {"name": "Instagram", "followers": "642K", "share": 50, "color": "#26736d"},
                {"name": "TikTok", "followers": "421K", "share": 33, "color": "#5c8797"},
                {"name": "YouTube", "followers": "217K", "share": 17, "color": "#a9b9c1"},
            ],
            "portfolio": [
                {"name": "Joyita Mukherjee", "niche": "Lifestyle & wellness", "followers": "128.4K", "engagement": "6.8%", "status": "Active"},
                {"name": "Creator profile 02", "niche": "Fashion", "followers": "86.2K", "engagement": "5.9%", "status": "Active"},
                {"name": "Creator profile 03", "niche": "Food & beverage", "followers": "64.8K", "engagement": "4.7%", "status": "Review"},
            ],
            "deliverables": [
                {"campaign": "Partnership 01", "creator": "Joyita Mukherjee", "item": "Short-form video", "due": "Today", "status": "Review"},
                {"campaign": "Partnership 02", "creator": "Creator profile 02", "item": "Story set", "due": "Tomorrow", "status": "In progress"},
                {"campaign": "Partnership 03", "creator": "Creator profile 03", "item": "Product photos", "due": "Nov 18", "status": "Upcoming"},
            ],
        }

    if user.role == "marketing":
        return {
            "role": "marketing",
            "is_sample": True,
            "metrics": [
                {"label": "Active campaigns", "value": "6", "change": "+2", "change_label": "this month", "icon": "campaigns"},
                {"label": "Creator partners", "value": "18", "change": "+4", "change_label": "this month", "icon": "users"},
                {"label": "Total reach", "value": "2.4M", "change": "+12.5%", "change_label": "vs previous period", "icon": "eye"},
                {"label": "Average ROAS", "value": "3.8×", "change": "+0.4×", "change_label": "vs previous period", "icon": "chart"},
            ],
            "weekly": [
                {"day": "Mon", "value": 31}, {"day": "Tue", "value": 47},
                {"day": "Wed", "value": 42}, {"day": "Thu", "value": 61},
                {"day": "Fri", "value": 58}, {"day": "Sat", "value": 79},
                {"day": "Sun", "value": 92},
            ],
            "platforms": [
                {"name": "Instagram", "followers": "1.1M reach", "share": 46, "color": "#26736d"},
                {"name": "TikTok", "followers": "812K reach", "share": 34, "color": "#5c8797"},
                {"name": "YouTube", "followers": "488K reach", "share": 20, "color": "#a9b9c1"},
            ],
            "budget": {"planned": "₹18.0L", "spent": "₹12.4L", "remaining": "₹5.6L", "progress": 69},
            "campaigns": [
                {"name": "Campaign 01", "channel": "Instagram", "partners": "5 creators", "reach": "482K", "engagement": "6.4%", "status": "Live", "progress": 82},
                {"name": "Campaign 02", "channel": "TikTok", "partners": "7 creators", "reach": "361K", "engagement": "5.8%", "status": "Live", "progress": 64},
                {"name": "Campaign 03", "channel": "YouTube", "partners": "3 creators", "reach": "218K", "engagement": "4.9%", "status": "Planning", "progress": 28},
            ],
        }

    return {
        "role": user.role,
        "is_sample": True,
        "metrics": [
            {"label": "Total followers", "value": "128.4K", "change": "+8.2%", "change_label": "vs previous period", "icon": "users"},
            {"label": "Engagement rate", "value": "6.8%", "change": "+1.4 pts", "change_label": "vs previous period", "icon": "heart"},
            {"label": "Content published", "value": "24", "change": "+6", "change_label": "this month", "icon": "play"},
            {"label": "Estimated reach", "value": "312K", "change": "+12.5%", "change_label": "vs previous period", "icon": "eye"},
        ],
        "weekly": [
            {"day": "Mon", "value": 34}, {"day": "Tue", "value": 46},
            {"day": "Wed", "value": 40}, {"day": "Thu", "value": 62},
            {"day": "Fri", "value": 54}, {"day": "Sat", "value": 78},
            {"day": "Sun", "value": 91},
        ],
        "platforms": [
            {"name": "Instagram", "followers": "68.2K", "share": 53, "color": "#26736d"},
            {"name": "TikTok", "followers": "42.6K", "share": 33, "color": "#5c8797"},
            {"name": "YouTube", "followers": "17.6K", "share": 14, "color": "#a9b9c1"},
        ],
        "content": [
            {"title": "A slow Sunday reset", "platform": "Instagram", "date": "Nov 10", "views": "42.8K", "engagement": "8.4%", "tone": "sage"},
            {"title": "Three small ways to reset", "platform": "TikTok", "date": "Nov 08", "views": "31.2K", "engagement": "7.1%", "tone": "blue"},
            {"title": "A mindful morning routine", "platform": "YouTube", "date": "Nov 05", "views": "18.6K", "engagement": "6.3%", "tone": "sand"},
        ],
        "schedule": [
            {"date": "Today · 4:30 PM", "title": "Weekly reset routine", "channel": "Instagram Reel", "status": "Ready"},
            {"date": "Tomorrow · 11:00 AM", "title": "Three small ways to reset", "channel": "TikTok video", "status": "Draft"},
            {"date": "Monday · 6:00 PM", "title": "A mindful morning routine", "channel": "YouTube Short", "status": "Planned"},
        ],
        "audience_segments": [
            {"label": "New viewers", "share": 38, "color": "#26736d"},
            {"label": "Returning viewers", "share": 62, "color": "#a9b9c1"},
        ],
    }


@app.get("/api/admin/users")
def list_users(_: Annotated[User, Depends(administrator)], db: Db):
    users = db.scalars(select(User).order_by(User.created_at.desc())).all()
    return [user_view(user) for user in users]


@app.patch("/api/admin/users/{user_id}/role")
def set_role(
    user_id: int,
    payload: RoleInput,
    admin: Annotated[User, Depends(administrator)],
    db: Db,
):
    if payload.role not in ROLES:
        raise HTTPException(status_code=422, detail="Choose a valid workspace role")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if user.id == admin.id and payload.role != "admin":
        raise HTTPException(status_code=400, detail="You cannot remove your own administrator role")
    user.role = payload.role
    if payload.role == "creator" and user.profile is None:
        user.profile = CreatorProfile()
    if payload.role in {"agency", "marketing"} and user.workspace_profile is None:
        user.workspace_profile = WorkspaceProfile(
            organization_name=user.full_name,
            industry="Creator management" if payload.role == "agency" else "Marketing",
        )
    db.commit()
    db.refresh(user)
    return user_view(user)


@app.delete("/api/admin/users/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_user(
    user_id: int,
    admin: Annotated[User, Depends(administrator)],
    db: Db,
):
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="You cannot remove your own account")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
