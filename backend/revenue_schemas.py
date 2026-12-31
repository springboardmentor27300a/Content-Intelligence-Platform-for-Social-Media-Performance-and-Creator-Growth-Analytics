
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime,date
from decimal import Decimal


class RevenueCreate(BaseModel):
    platform: str = Field(min_length=2, max_length=30)
    revenue_type: str = Field(min_length=2, max_length=50)
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    currency: str = Field(default="INR", min_length=3, max_length=3)
    exchange_rate: Decimal | None = None
    amount_in_inr: Decimal | None = None
    rate_date: date | None = None
    rate_provider: str | None = None
    description: str | None = Field(default=None, max_length=250)
    earned_at: datetime | None = None


class RevenueResponse(BaseModel):
    revenue_id: int
    user_id: int
    platform: str
    revenue_type: str
    amount: Decimal
    currency: str
    exchange_rate: Decimal | None
    amount_in_inr: Decimal | None
    rate_date: date | None
    rate_provider: str | None
    description: str | None
    earned_at: datetime
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
