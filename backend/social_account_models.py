
from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    ForeignKey,
    UniqueConstraint
)
from sqlalchemy.sql import func

from database import Base

from sqlalchemy import Text


class SocialAccount(Base):

    __tablename__ = "social_accounts"

    account_id = Column(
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

    platform_account_id = Column(
        String(150),
        nullable=True
    )

    username = Column(
        String(150),
        nullable=False
    )

    display_name = Column(
        String(150),
        nullable=True
    )

    connection_status = Column(
        String(30),
        nullable=False,
        default="disconnected"
    )

    connected_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    last_synced_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now()
    )

        # Encrypted OAuth tokens
    access_token_encrypted = Column(
        Text,
        nullable=True
    )

    refresh_token_encrypted = Column(
        Text,
        nullable=True
    )

    token_expires_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    token_scopes = Column(
        Text,
        nullable=True
    )

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "platform",
            name="unique_user_social_platform"
        ),
    )
