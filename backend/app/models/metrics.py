import uuid
from datetime import datetime, date, timezone
from sqlalchemy import Column, String, Boolean, DateTime, Date, Integer, BigInteger, ForeignKey, Text, Numeric
from sqlalchemy.orm import relationship
from app.db.postgres import Base

def generate_uuid() -> str:
    return str(uuid.uuid4())

class SocialAccount(Base):
    __tablename__ = "social_accounts"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    platform = Column(String(50), nullable=False)  # YouTube, Instagram, TikTok, Facebook, X, LinkedIn
    platform_user_id = Column(String(150), nullable=False)
    platform_username = Column(String(150), nullable=False)
    profile_avatar_url = Column(Text, nullable=True)
    access_token_enc = Column(Text, nullable=True)
    refresh_token_enc = Column(Text, nullable=True)
    token_expires_at = Column(DateTime, nullable=True)
    is_connected = Column(Boolean, default=True)
    sync_status = Column(String(50), default="idle")  # idle, syncing, success, failed
    connected_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    last_synced_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="social_accounts")
    metrics_summaries = relationship("ContentMetricsSummary", back_populates="social_account", cascade="all, delete-orphan")
    sync_logs = relationship("SyncJobLog", back_populates="social_account", cascade="all, delete-orphan")

class ContentMetricsSummary(Base):
    __tablename__ = "content_metrics_summary"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    social_account_id = Column(String(36), ForeignKey("social_accounts.id"), nullable=True, index=True)
    platform = Column(String(50), nullable=False, index=True)
    metric_date = Column(Date, nullable=False, index=True)
    followers_count = Column(BigInteger, default=0)
    total_views = Column(BigInteger, default=0)
    total_likes = Column(BigInteger, default=0)
    total_comments = Column(BigInteger, default=0)
    total_shares = Column(BigInteger, default=0)
    total_saves = Column(BigInteger, default=0)
    watch_time_hours = Column(Numeric(10, 2), default=0.00)
    total_reach = Column(BigInteger, default=0)
    engagement_rate = Column(Numeric(5, 2), default=0.00)
    estimated_revenue = Column(Numeric(12, 2), default=0.00)
    recorded_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    user = relationship("User", back_populates="metrics_summaries")
    social_account = relationship("SocialAccount", back_populates="metrics_summaries")

class SyncJobLog(Base):
    __tablename__ = "sync_job_logs"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    social_account_id = Column(String(36), ForeignKey("social_accounts.id"), nullable=False, index=True)
    platform = Column(String(50), nullable=False)
    status = Column(String(50), default="pending")  # pending, in_progress, completed, failed
    items_synced = Column(Integer, default=0)
    error_message = Column(Text, nullable=True)
    started_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    completed_at = Column(DateTime, nullable=True)

    user = relationship("User", back_populates="sync_logs")
    social_account = relationship("SocialAccount", back_populates="sync_logs")
