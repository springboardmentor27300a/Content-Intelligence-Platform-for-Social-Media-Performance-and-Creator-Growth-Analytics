
from sqlalchemy import (
    Column,
    Integer,
    BigInteger,
    String,
    DateTime,
    ForeignKey
)
from sqlalchemy.sql import func
from database import Base


class AudienceAnalytics(Base):
    __tablename__ = "audience_analytics"

    audience_id = Column(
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

    recorded_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    followers = Column(BigInteger, default=0, nullable=False)
    new_followers = Column(BigInteger, default=0, nullable=False)
    reach = Column(BigInteger, default=0, nullable=False)
    impressions = Column(BigInteger, default=0, nullable=False)
    profile_visits = Column(BigInteger, default=0, nullable=False)
