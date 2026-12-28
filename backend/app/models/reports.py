import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.db.postgres import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


class ReportHistory(Base):
    __tablename__ = "report_history"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    report_type = Column(String(50), nullable=False)  # analytics, audience, revenue, growth, platform_comparison
    format = Column(String(20), nullable=False)  # pdf, xlsx
    platform = Column(String(50), default="All")
    date_range = Column(String(20), default="30d")
    filename = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    user = relationship("User", back_populates="report_histories")


class ReportSchedule(Base):
    __tablename__ = "report_schedules"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    user_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    report_type = Column(String(50), nullable=False, default="analytics")
    format = Column(String(20), nullable=False, default="pdf")
    platform = Column(String(50), default="All")
    frequency = Column(String(30), nullable=False, default="weekly")  # weekly, monthly
    is_enabled = Column(Boolean, default=True)
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc)
    )

    user = relationship("User", back_populates="report_schedules")
