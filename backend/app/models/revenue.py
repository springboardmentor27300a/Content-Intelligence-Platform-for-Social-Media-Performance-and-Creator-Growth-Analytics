import uuid
from datetime import datetime, date, timezone
from sqlalchemy import Column, String, DateTime, Date, ForeignKey, Text, Numeric
from sqlalchemy.orm import relationship
from app.db.postgres import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


class RevenueEntry(Base):
    __tablename__ = "revenue_entries"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    creator_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    platform = Column(String(50), nullable=False, index=True)
    source_type = Column(String(50), nullable=False, index=True)  # Sponsorships, Ad Revenue, Affiliate Marketing, Brand Collaborations, Subscription Revenue
    amount = Column(Numeric(12, 2), nullable=False, default=0.00)
    currency = Column(String(10), default="USD")
    transaction_date = Column(Date, nullable=False, index=True)
    status = Column(String(50), default="Paid")  # Pending, Processing, Paid
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    creator = relationship("User", back_populates="revenue_entries")


class SponsorshipDeal(Base):
    __tablename__ = "sponsorship_deals"

    id = Column(String(36), primary_key=True, default=generate_uuid)
    creator_id = Column(String(36), ForeignKey("users.id"), nullable=False, index=True)
    brand_name = Column(String(150), nullable=False)
    campaign_title = Column(String(200), nullable=False)
    platform = Column(String(50), nullable=False)
    deal_value = Column(Numeric(12, 2), nullable=False, default=0.00)
    status = Column(String(50), default="Proposed")  # Proposed, Active, Completed, Paid
    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)
    deliverables = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    updated_at = Column(
        DateTime,
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc)
    )

    creator = relationship("User", back_populates="sponsorship_deals")
