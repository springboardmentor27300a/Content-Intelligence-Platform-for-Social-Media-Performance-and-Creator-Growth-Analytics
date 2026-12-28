from typing import List, Optional
from pydantic import BaseModel

class GrowthMetrics(BaseModel):
    followers_pct: float
    views_pct: float
    engagement_rate_pct: float
    revenue_pct: float

class OverviewStats(BaseModel):
    total_followers: int
    total_views: int
    engagement_rate: float
    estimated_revenue: float
    growth_deltas: GrowthMetrics

class EngagementTrendPoint(BaseModel):
    date: str
    views: int
    likes: int
    comments: int
    shares: int
    reach: int
    engagement_rate: float
    platform: str

class PlatformBreakdownItem(BaseModel):
    platform: str
    followers: int
    views: int
    likes: int
    comments: int
    shares: int
    engagement_rate: float
    share_pct: float
    color: str

class TopContentItem(BaseModel):
    id: str
    title: str
    platform: str
    post_type: str
    published_at: str
    views: int
    likes: int
    comments: int
    shares: int
    engagement_rate: float
    thumbnail_url: Optional[str] = None
    url: Optional[str] = None

class DashboardSummaryResponse(BaseModel):
    overview: OverviewStats
    platform_breakdown: List[PlatformBreakdownItem]
    top_content: List[TopContentItem]
