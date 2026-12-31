from sqlalchemy import (
    Column,
    Integer,
    String,
    BigInteger,
    DateTime,
    ForeignKey
)
from sqlalchemy.sql import func

from database import Base


class HashtagAnalytics(Base):

    __tablename__ = "hashtag_analytics"

    hashtag_id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False
    )

    platform = Column(
        String(30),
        nullable=False
    )

    hashtag = Column(
        String(150),
        nullable=False
    )

    posts_count = Column(
        Integer,
        nullable=False,
        default=0
    )

    views = Column(
        BigInteger,
        nullable=False,
        default=0
    )

    likes = Column(
        BigInteger,
        nullable=False,
        default=0
    )

    comments = Column(
        BigInteger,
        nullable=False,
        default=0
    )

    shares = Column(
        BigInteger,
        nullable=False,
        default=0
    )

    recorded_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )