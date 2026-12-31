
from sqlalchemy import (
    Column,
    Integer,
    String,
    BigInteger,
    DateTime,
    ForeignKey,
    UniqueConstraint
)
from sqlalchemy.sql import func
from database import Base


class ContentAnalytics(Base):
    __tablename__ = "content_analytics"

    content_id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.user_id", ondelete="CASCADE"),
        nullable=False
    )

    platform = Column(String(30), nullable=False)
    data_source = Column(
    String(50),
    default="demo",
    nullable=False
)
    platform_post_id = Column(String(150))
    content_title = Column(String(200), nullable=False)
    content_type = Column(String(50))

    published_at = Column(DateTime(timezone=True))

    views = Column(BigInteger, default=0, nullable=False)
    likes = Column(BigInteger, default=0, nullable=False)
    comments = Column(BigInteger, default=0, nullable=False)
    shares = Column(BigInteger, default=0, nullable=False)

    reach = Column(BigInteger, default=0, nullable=False)
    impressions = Column(BigInteger, default=0, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "platform",
            "platform_post_id",
            name="unique_creator_platform_post"
        ),
    )
