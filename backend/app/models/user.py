import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, Integer, ForeignKey, Text, Numeric
from sqlalchemy.orm import relationship
from app.db.postgres import Base

def generate_uuid() -> str:
    return str(uuid.uuid4())

class Role(Base):
    __tablename__ = "roles"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(50), unique=True, nullable=False, index=True)  # Creator, Agency, Marketing Team, Administrator
    description = Column(String(255), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    users = relationship("User", back_populates="role")

class User(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(150), nullable=False)
    role_id = Column(Integer, ForeignKey("roles.id"), nullable=False)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    role = relationship("Role", back_populates="users")
    creator_profile = relationship("CreatorProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    agency_profile = relationship("AgencyProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    social_accounts = relationship("SocialAccount", back_populates="user", cascade="all, delete-orphan")
    metrics_summaries = relationship("ContentMetricsSummary", back_populates="user", cascade="all, delete-orphan")
    sync_logs = relationship("SyncJobLog", back_populates="user", cascade="all, delete-orphan")
    revenue_entries = relationship("RevenueEntry", back_populates="creator", cascade="all, delete-orphan")
    sponsorship_deals = relationship("SponsorshipDeal", back_populates="creator", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
    alert_rules = relationship("AlertRule", back_populates="user", cascade="all, delete-orphan")
    report_histories = relationship("ReportHistory", back_populates="user", cascade="all, delete-orphan")
    report_schedules = relationship("ReportSchedule", back_populates="user", cascade="all, delete-orphan")

class CreatorProfile(Base):
    __tablename__ = "creator_profiles"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), unique=True, nullable=False)
    handle = Column(String(100), nullable=True, index=True)
    bio = Column(Text, nullable=True)
    niche = Column(String(100), nullable=True)  # Tech, Gaming, Lifestyle, etc.
    primary_platform = Column(String(50), nullable=True)
    target_monthly_revenue = Column(Numeric(12, 2), default=0.00)
    website_url = Column(String(255), nullable=True)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="creator_profile")

class AgencyProfile(Base):
    __tablename__ = "agency_profiles"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), unique=True, nullable=False)
    agency_name = Column(String(200), nullable=False)
    company_registration = Column(String(100), nullable=True)
    managed_creators_count = Column(Integer, default=0)
    contact_phone = Column(String(50), nullable=True)
    updated_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), onupdate=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="agency_profile")
