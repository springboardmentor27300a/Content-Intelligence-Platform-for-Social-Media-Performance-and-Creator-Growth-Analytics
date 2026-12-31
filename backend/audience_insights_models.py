
from sqlalchemy import (
    Column,
    Integer,
    String,
    BigInteger,
    Numeric,
    DateTime,
    ForeignKey
)
from sqlalchemy.sql import func

from database import Base


class AudienceInsight(Base):
    __tablename__ = "audience_insights"

    insight_id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False
    )

    platform = Column(String(30), nullable=False)

    insight_type = Column(String(30), nullable=False)

    category = Column(String(150), nullable=False)

    audience_count = Column(BigInteger, nullable=False, default=0)

    percentage = Column(Numeric(5, 2), nullable=False, default=0)

    recorded_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )
