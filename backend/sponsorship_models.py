
from sqlalchemy import (
    Column,
    Integer,
    String,
    Numeric,
    DateTime,
    ForeignKey
)
from sqlalchemy.sql import func
from database import Base


class Sponsorship(Base):
    __tablename__ = "sponsorships"

    sponsorship_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False
    )

    brand_name = Column(
        String(100),
        nullable=False
    )

    campaign_name = Column(
        String(150),
        nullable=False
    )

    platform = Column(
        String(30),
        nullable=False
    )

    deal_amount = Column(
        Numeric(12, 2),
        nullable=False
    )

    currency = Column(
        String(3),
        default="INR",
        nullable=False
    )

    status = Column(
        String(30),
        default="pending",
        nullable=False
    )

    start_date = Column(DateTime(timezone=True))

    deadline = Column(DateTime(timezone=True))

    description = Column(String(500))

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
