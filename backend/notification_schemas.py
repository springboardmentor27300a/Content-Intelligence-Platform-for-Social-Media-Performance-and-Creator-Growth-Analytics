
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime


class NotificationCreate(BaseModel):
    title: str = Field(min_length=2, max_length=150)

    message: str = Field(min_length=2, max_length=500)

    notification_type: str = Field(
        default="general",
        max_length=50
    )


class NotificationResponse(BaseModel):
    notification_id: int
    user_id: int
    title: str
    message: str
    notification_type: str
    is_read: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
