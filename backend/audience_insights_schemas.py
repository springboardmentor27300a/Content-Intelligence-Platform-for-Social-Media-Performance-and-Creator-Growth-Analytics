
from pydantic import BaseModel, Field
from typing import Literal
from datetime import datetime
from decimal import Decimal


PlatformType = Literal[
    "instagram",
    "youtube",
    "tiktok",
    "facebook",
    "x",
    "linkedin",
    "snapchat"
]

InsightType = Literal[
    "age",
    "gender",
    "location",
    "device",
    "active_hours"
]


class AudienceInsightCreate(BaseModel):
    platform: PlatformType
    insight_type: InsightType
    category: str = Field(min_length=1, max_length=150)
    audience_count: int = Field(default=0, ge=0)
    percentage: Decimal = Field(default=0, ge=0, le=100)


class AudienceInsightResponse(BaseModel):
    insight_id: int
    user_id: int
    platform: str
    insight_type: str
    category: str
    audience_count: int
    percentage: Decimal
    recorded_at: datetime

    class Config:
        from_attributes = True
