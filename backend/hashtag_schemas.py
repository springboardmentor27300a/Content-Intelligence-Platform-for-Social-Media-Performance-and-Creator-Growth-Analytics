from pydantic import BaseModel, Field
from typing import Literal
from datetime import datetime


PlatformType = Literal[
    "instagram",
    "youtube",
    "tiktok",
    "facebook",
    "x",
    "linkedin",
    "snapchat"
]


class HashtagAnalyticsCreate(BaseModel):

    platform: PlatformType

    hashtag: str = Field(
        min_length=1,
        max_length=150
    )

    posts_count: int = Field(default=0, ge=0)

    views: int = Field(default=0, ge=0)

    likes: int = Field(default=0, ge=0)

    comments: int = Field(default=0, ge=0)

    shares: int = Field(default=0, ge=0)


class HashtagAnalyticsResponse(BaseModel):

    hashtag_id: int
    user_id: int
    platform: str
    hashtag: str
    posts_count: int
    views: int
    likes: int
    comments: int
    shares: int
    recorded_at: datetime

    class Config:
        from_attributes = True