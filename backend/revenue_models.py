
from sqlalchemy import (
    Column,
    Integer,
    String,
    Numeric,
    DateTime,
    ForeignKey,
    Date,
    DateTime
)
from sqlalchemy.sql import func
from database import Base


class Revenue(Base):
    __tablename__ = "revenue"

    revenue_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False
    )

    platform = Column(String(30), nullable=False)

    revenue_type = Column(
        String(50),
        nullable=False
    )

    amount = Column(
        Numeric(12, 2),
        nullable=False
    )

    currency = Column(
        String(3),
        default="INR",
        nullable=False
    )
        # Currency conversion details
    exchange_rate = Column(
        Numeric(18, 8),
        nullable=True
    )

    amount_in_inr = Column(
        Numeric(14, 2),
        nullable=True
    )

    rate_date = Column(
        Date,
        nullable=True
    )

    rate_provider = Column(
        String(30),
        nullable=True
    )
    
    description = Column(String(250))

    earned_at = Column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now()
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    exchange_rate = Column(
        Numeric(18, 8),
        nullable=True
    )

    amount_in_inr = Column(
        Numeric(14, 2),
        nullable=True
    )

    rate_date = Column(
        Date,
        nullable=True
    )