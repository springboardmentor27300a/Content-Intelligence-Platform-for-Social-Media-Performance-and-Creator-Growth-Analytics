from datetime import datetime, timezone
from sqlalchemy import String, Integer, Float, DateTime, ForeignKey, Text, UniqueConstraint, Boolean
from sqlalchemy.orm import Mapped, mapped_column
from app.db.session import Base

class SocialConnection(Base):
    __tablename__ = "social_connections"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    platform: Mapped[str] = mapped_column(String(30), index=True)
    external_account_id: Mapped[str] = mapped_column(String(180))
    account_name: Mapped[str] = mapped_column(String(180), default="")
    connection_status: Mapped[str] = mapped_column(String(30), default="configured")
    last_synced_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    channel_subscribers: Mapped[int] = mapped_column(Integer, default=0)
    channel_total_views: Mapped[int] = mapped_column(Integer, default=0)
    channel_video_count: Mapped[int] = mapped_column(Integer, default=0)
    # Platform-neutral account metrics. Labels differ by platform:
    # YouTube=Subscribers, Instagram=Followers, Facebook=Page followers.
    followers_count: Mapped[int] = mapped_column(Integer, default=0)
    followers_available: Mapped[bool] = mapped_column(Boolean, default=True)
    account_views_count: Mapped[int] = mapped_column(Integer, default=0)
    media_count: Mapped[int] = mapped_column(Integer, default=0)
    __table_args__ = (UniqueConstraint("user_id", "platform", "external_account_id", name="uq_user_platform_account"),)

class ContentPost(Base):
    __tablename__ = "content_posts"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    platform: Mapped[str] = mapped_column(String(30), index=True)
    external_post_id: Mapped[str] = mapped_column(String(180))
    title: Mapped[str] = mapped_column(String(500), default="")
    content_type: Mapped[str] = mapped_column(String(40), default="post")
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    views: Mapped[int] = mapped_column(Integer, default=0)
    likes: Mapped[int] = mapped_column(Integer, default=0)
    comments: Mapped[int] = mapped_column(Integer, default=0)
    shares: Mapped[int] = mapped_column(Integer, default=0)
    saves: Mapped[int] = mapped_column(Integer, default=0)
    impressions: Mapped[int] = mapped_column(Integer, default=0)
    reach: Mapped[int] = mapped_column(Integer, default=0)
    unique_viewers: Mapped[int] = mapped_column(Integer, default=0)
    watch_time_seconds: Mapped[int] = mapped_column(Integer, default=0)
    shares_available: Mapped[bool] = mapped_column(Boolean, default=False)
    saves_available: Mapped[bool] = mapped_column(Boolean, default=False)
    impressions_available: Mapped[bool] = mapped_column(Boolean, default=False)
    reach_available: Mapped[bool] = mapped_column(Boolean, default=False)
    unique_viewers_available: Mapped[bool] = mapped_column(Boolean, default=False)
    watch_time_available: Mapped[bool] = mapped_column(Boolean, default=False)
    hashtags: Mapped[str] = mapped_column(Text, default="")
    source: Mapped[str] = mapped_column(String(20), default="demo")
    __table_args__ = (UniqueConstraint("user_id", "platform", "external_post_id", name="uq_user_platform_post"),)

class AudienceSegment(Base):
    __tablename__ = "audience_segments"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    platform: Mapped[str] = mapped_column(String(30), default="all")
    country: Mapped[str] = mapped_column(String(100), default="Unknown")
    age_group: Mapped[str] = mapped_column(String(30), default="Unknown")
    gender: Mapped[str] = mapped_column(String(30), default="Unknown")
    audience_count: Mapped[int] = mapped_column(Integer, default=0)
    audience_value: Mapped[float | None] = mapped_column(Float, nullable=True)
    metric_unit: Mapped[str] = mapped_column(String(20), default="people")
    source: Mapped[str] = mapped_column(String(20), default="demo")

class AudienceActivity(Base):
    __tablename__ = "audience_activity"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    platform: Mapped[str] = mapped_column(String(30), default="all")
    hour: Mapped[int] = mapped_column(Integer)
    active_audience: Mapped[int] = mapped_column(Integer, default=0)
    metric_unit: Mapped[str] = mapped_column(String(20), default="people")
    source: Mapped[str] = mapped_column(String(20), default="demo")
