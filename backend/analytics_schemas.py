
from pydantic import BaseModel, Field
from typing import Literal, Optional
from datetime import datetime


class ContentAnalyticsCreate(BaseModel):
    platform: Literal[
      "instagram",
      "youtube",
      "tiktok",
      "facebook",
      "x",
      "linkedin",
      "snapchat"
    ]

    platform_post_id: Optional[str] = Field(
        default=None,
        max_length=150
    )

    content_title: str = Field(
        min_length=1,
        max_length=200
    )

    content_type: Optional[str] = Field(
        default=None,
        max_length=50
    )

    published_at: Optional[datetime] = None

    views: int = Field(default=0, ge=0)
    likes: int = Field(default=0, ge=0)
    comments: int = Field(default=0, ge=0)
    shares: int = Field(default=0, ge=0)

    reach: int = Field(default=0, ge=0)
    impressions: int = Field(default=0, ge=0)


class ContentAnalyticsResponse(BaseModel):
    content_id: int
    user_id: int
    platform: str
    data_source: str
    platform_post_id: Optional[str]
    content_title: str
    content_type: Optional[str]
    published_at: Optional[datetime]

    views: int
    likes: int
    comments: int
    shares: int
    reach: int
    impressions: int

    created_at: datetime

    class Config:
        from_attributes = True


class ContentAnalyticsSummary(BaseModel):
    total_posts: int
    total_views: int
    total_likes: int
    total_comments: int
    total_shares: int
    total_reach: int
    total_impressions: int
    engagement_rate: float
