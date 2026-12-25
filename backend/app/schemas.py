from pydantic import BaseModel, EmailStr, ConfigDict, Field

ROLES = ["Creator", "Agency", "Marketing Team", "Administrator"]

class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8)
    role: str = "Creator"

class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str  # plain str: stored addresses (e.g. the seeded *.local demo users) must not be re-validated on output
    role: str
    model_config = ConfigDict(from_attributes=True)

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"

class ContentMetricResponse(BaseModel):
    content_title: str
    platform: str
    views: int
    likes: int
    comments: int
    shares: int
    reach: int
    engagement_rate: float
    model_config = ConfigDict(from_attributes=True)


# --- Milestone 2 ---
from typing import Literal, Optional  # noqa: E402

PLATFORMS = ["YouTube", "Instagram", "TikTok", "Facebook", "LinkedIn"]

class ConnectAccountRequest(BaseModel):
    platform: Literal["YouTube", "Instagram", "TikTok", "Facebook", "LinkedIn"]
    handle: str = Field(min_length=1, max_length=120)
    external_id: Optional[str] = Field(default=None, max_length=120)
    mode: Literal["auto", "demo", "live"] = "auto"


# --- Milestone 3 ---
from datetime import date as _date  # noqa: E402
from pydantic import field_validator, model_validator  # noqa: E402

REVENUE_SOURCES = ["Sponsorship", "Ad Revenue", "Affiliate Marketing", "Brand Collaboration", "Subscription"]
DEAL_STATUSES = ["Proposed", "Negotiating", "Active", "Completed", "Cancelled"]

class RevenueEntryIn(BaseModel):
    source: Literal["Sponsorship", "Ad Revenue", "Affiliate Marketing", "Brand Collaboration", "Subscription"]
    platform: Optional[Literal["YouTube", "Instagram", "TikTok", "Facebook", "LinkedIn"]] = None
    title: str = Field(min_length=1, max_length=200)
    amount: float = Field(gt=0, le=1_000_000_000)
    earned_on: _date
    status: Literal["received", "pending"] = "received"
    deal_id: Optional[int] = None

    @field_validator("earned_on")
    @classmethod
    def not_future(cls, v):
        if v > _date.today():
            raise ValueError("earned_on cannot be in the future")
        return v

class SponsorshipIn(BaseModel):
    brand: str = Field(min_length=1, max_length=120)
    title: str = Field(min_length=1, max_length=200)
    value: float = Field(ge=0, le=1_000_000_000)
    status: Literal["Proposed", "Negotiating", "Active", "Completed", "Cancelled"] = "Proposed"
    start_date: Optional[_date] = None
    end_date: Optional[_date] = None
    deliverables: Optional[str] = Field(default=None, max_length=2000)

    @model_validator(mode="after")
    def dates_ok(self):
        if self.start_date and self.end_date and self.end_date < self.start_date:
            raise ValueError("end_date cannot be before start_date")
        return self

class AlertRuleUpdate(BaseModel):
    enabled: Optional[bool] = None
    threshold: Optional[float] = Field(default=None, gt=0, le=1_000_000_000)

class KpiTargetIn(BaseModel):
    target_value: float = Field(gt=0, le=1_000_000_000_000)

class ReportRequest(BaseModel):
    report_type: Literal["revenue", "audience", "engagement", "content"]
    days: int = Field(default=30, ge=7, le=365)
