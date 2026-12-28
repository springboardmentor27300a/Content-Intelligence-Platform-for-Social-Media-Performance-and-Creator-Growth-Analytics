from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


class NotificationResponse(BaseModel):
    id: str
    user_id: str
    category: str
    title: str
    message: str
    severity: str
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class NotificationsListResponse(BaseModel):
    unread_count: int
    total: int
    notifications: List[NotificationResponse]


class AlertRuleCreate(BaseModel):
    metric: str = Field(..., description="engagement_rate, views, followers, revenue")
    threshold_value: float = Field(..., ge=0)
    condition: str = Field(default="above", description="above or below")
    is_active: bool = True


class AlertRuleResponse(BaseModel):
    id: str
    user_id: str
    metric: str
    threshold_value: float
    condition: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}
