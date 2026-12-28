from typing import List, Optional, Dict, Any
from pydantic import BaseModel, ConfigDict

class ContentOverviewStats(BaseModel):
    total_views: int
    total_likes: int
    total_comments: int
    total_shares: int
    total_saves: int
    total_watch_time_hours: float
    total_reach: int
    avg_engagement_rate: float
    platform_breakdown: List[Dict[str, Any]]

class PostItem(BaseModel):
    id: str
    external_post_id: str
    platform: str
    title: str
    post_type: str
    url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    published_at: str
    views: int
    likes: int
    comments: int
    shares: int
    saves: int
    watch_time_hours: float
    reach: int
    engagement_rate: float
    tags: List[str] = []

class PaginatedPostsResponse(BaseModel):
    total: int
    page: int
    limit: int
    posts: List[PostItem]

class PostComparisonItem(BaseModel):
    id: str
    title: str
    platform: str
    post_type: str
    published_at: str
    thumbnail_url: Optional[str] = None
    metrics: Dict[str, Any]

class CompareResponse(BaseModel):
    items: List[PostComparisonItem]
    averages: Dict[str, float]

class TopPerformingReport(BaseModel):
    metric_ranked: str
    top_posts: List[PostItem]

class AudienceGrowthPoint(BaseModel):
    date: str
    followers: int
    impressions: int
    reach: int
    net_new_followers: int
    platform: str

class AudienceDemographicsResponse(BaseModel):
    gender_distribution: Dict[str, float]
    age_distribution: Dict[str, float]
    top_countries: List[Dict[str, Any]]
    top_cities: List[Dict[str, Any]]
    device_usage: Dict[str, float]

class ActiveHourCell(BaseModel):
    day: str
    hour: int
    intensity: int

class TrendingTopicItem(BaseModel):
    topic: str
    platform: str
    momentum_score: int
    growth_rate_pct: float
    volume: int
    recommended_angle: str

class HashtagPerformanceItem(BaseModel):
    hashtag: str
    usage_count: int
    avg_reach: int
    avg_views: int
    engagement_lift_pct: float

class ForecastDataPoint(BaseModel):
    date: str
    value: int
    lower_bound: Optional[int] = None
    upper_bound: Optional[int] = None
    is_projected: bool

class ForecastResponse(BaseModel):
    metric: str
    historical_points: int
    projected_points: int
    data: List[ForecastDataPoint]
    growth_rate_pct: float
    model_type: str
