from datetime import date, datetime
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field


REVENUE_SOURCES = [
    "Sponsorships",
    "Ad Revenue",
    "Affiliate Marketing",
    "Brand Collaborations",
    "Subscription Revenue",
]


class RevenueEntryCreate(BaseModel):
    platform: str = Field(..., min_length=1, max_length=50)
    source_type: str = Field(..., min_length=1, max_length=50)
    amount: float = Field(..., ge=0)
    currency: str = Field(default="USD", max_length=10)
    transaction_date: date
    status: str = Field(default="Paid", max_length=50)
    notes: Optional[str] = None


class RevenueEntryResponse(BaseModel):
    id: str
    creator_id: str
    platform: str
    source_type: str
    amount: float
    currency: str
    transaction_date: date
    status: str
    notes: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class SponsorshipDealCreate(BaseModel):
    brand_name: str = Field(..., min_length=1, max_length=150)
    campaign_title: str = Field(..., min_length=1, max_length=200)
    platform: str = Field(..., min_length=1, max_length=50)
    deal_value: float = Field(..., ge=0)
    status: str = Field(default="Proposed", max_length=50)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    deliverables: Optional[str] = None


class SponsorshipDealUpdate(BaseModel):
    brand_name: Optional[str] = None
    campaign_title: Optional[str] = None
    platform: Optional[str] = None
    deal_value: Optional[float] = Field(default=None, ge=0)
    status: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    deliverables: Optional[str] = None


class SponsorshipDealResponse(BaseModel):
    id: str
    creator_id: str
    brand_name: str
    campaign_title: str
    platform: str
    deal_value: float
    status: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    deliverables: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class RevenueSourceBreakdown(BaseModel):
    source_type: str
    amount: float
    share_pct: float
    color: str


class RevenuePlatformBreakdown(BaseModel):
    platform: str
    amount: float
    share_pct: float


class RevenueOverviewResponse(BaseModel):
    total_earnings: float
    monthly_recurring_ad_revenue: float
    sponsorship_pipeline_value: float
    avg_deal_size: float
    growth_delta_pct: float
    by_source: List[RevenueSourceBreakdown]
    by_platform: List[RevenuePlatformBreakdown]


class RevenueTrendPoint(BaseModel):
    date: str
    total: float
    sponsorships: float = 0.0
    ad_revenue: float = 0.0
    affiliate_marketing: float = 0.0
    brand_collaborations: float = 0.0
    subscription_revenue: float = 0.0


class RevenueInsightsResponse(BaseModel):
    estimated_rpm: float
    estimated_cpm: float
    top_earning_platform: str
    top_earning_source: str
    sponsorship_conversion_rate_pct: float
    active_deals_count: int
    paid_deals_count: int
    insights: List[str]
