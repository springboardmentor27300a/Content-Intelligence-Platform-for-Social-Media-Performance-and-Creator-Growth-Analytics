
from pydantic import BaseModel, Field
from typing import Literal, Optional
from datetime import datetime


PlatformType = Literal[
    "youtube",
    "instagram",
    "tiktok",
    "facebook",
    "x",
    "linkedin",
    "snapchat"
]


class SocialAccountCreate(BaseModel):

    platform: PlatformType

    username: str = Field(
        min_length=1,
        max_length=150
    )

    platform_account_id: Optional[str] = Field(
        default=None,
        max_length=150
    )

    display_name: Optional[str] = Field(
        default=None,
        max_length=150
    )


class SocialAccountUpdate(BaseModel):

    username: Optional[str] = Field(
        default=None,
        min_length=1,
        max_length=150
    )

    display_name: Optional[str] = Field(
        default=None,
        max_length=150
    )


class SocialAccountResponse(BaseModel):

    account_id: int
    user_id: int
    platform: str
    platform_account_id: Optional[str]
    username: str
    display_name: Optional[str]
    connection_status: str
    connected_at: Optional[datetime]
    last_synced_at: Optional[datetime]
    created_at: datetime
    updated_at: Optional[datetime]

    class Config:
        from_attributes = True
