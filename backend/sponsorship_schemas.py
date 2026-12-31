
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime
from decimal import Decimal


class SponsorshipCreate(BaseModel):
    brand_name: str = Field(min_length=2, max_length=100)
    campaign_name: str = Field(min_length=2, max_length=150)
    platform: str = Field(min_length=2, max_length=30)

    deal_amount: Decimal = Field(
        gt=0,
        max_digits=12,
        decimal_places=2
    )

    currency: str = Field(
        default="INR",
        min_length=3,
        max_length=3
    )

    status: str = Field(default="pending")

    start_date: datetime | None = None
    deadline: datetime | None = None

    description: str | None = Field(
        default=None,
        max_length=500
    )


class SponsorshipUpdate(BaseModel):
    brand_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=100
    )

    campaign_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150
    )

    platform: str | None = Field(
        default=None,
        min_length=2,
        max_length=30
    )

    deal_amount: Decimal | None = Field(
        default=None,
        gt=0,
        max_digits=12,
        decimal_places=2
    )

    currency: str | None = Field(
        default=None,
        min_length=3,
        max_length=3
    )

    status: str | None = None

    start_date: datetime | None = None
    deadline: datetime | None = None

    description: str | None = Field(
        default=None,
        max_length=500
    )


class SponsorshipResponse(BaseModel):
    sponsorship_id: int
    user_id: int
    brand_name: str
    campaign_name: str
    platform: str
    deal_amount: Decimal
    currency: str
    status: str
    start_date: datetime | None
    deadline: datetime | None
    description: str | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
