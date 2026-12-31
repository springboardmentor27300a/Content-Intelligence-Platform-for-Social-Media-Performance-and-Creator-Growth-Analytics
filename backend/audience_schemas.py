
from pydantic import BaseModel, Field
from typing import Literal, Optional
from datetime import datetime


class AudienceAnalyticsCreate(BaseModel):

    platform: Literal[
      "instagram",
      "youtube",
      "tiktok",
      "facebook",
      "x",
      "linkedin",
      "snapchat"
    ]

    followers: int = Field(default=0, ge=0)
    new_followers: int = Field(default=0, ge=0)
    reach: int = Field(default=0, ge=0)
    impressions: int = Field(default=0, ge=0)
    profile_visits: int = Field(default=0, ge=0)


class AudienceAnalyticsResponse(BaseModel):

    audience_id: int
    user_id: int
    platform: str
    recorded_at: datetime

    followers: int
    new_followers: int
    reach: int
    impressions: int
    profile_visits: int

    class Config:
        from_attributes = True
