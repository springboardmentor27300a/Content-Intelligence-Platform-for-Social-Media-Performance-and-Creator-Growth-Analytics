from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from enum import Enum


class RoleEnum(str, Enum):
    CREATOR = "Creator"
    AGENCY = "Agency"
    MARKETING_TEAM = "Marketing Team"
    ADMINISTRATOR = "Administrator"


class PlatformEnum(str, Enum):
    YOUTUBE = "YouTube"
    INSTAGRAM = "Instagram"
    TIKTOK = "TikTok"
    FACEBOOK = "Facebook"
    TWITTER = "X (Twitter)"
    LINKEDIN = "LinkedIn"


# Project 1 compatible auth schemas with Strict RBAC role support
class RegisterRequest(BaseModel):
    name: str
    email: str
    password: str
    role: RoleEnum = RoleEnum.CREATOR
    channel_name: Optional[str] = None


class LoginRequest(BaseModel):
    email: str
    password: str
    role: Optional[RoleEnum] = None


class UserRegister(BaseModel):
    username: Optional[str] = None
    name: Optional[str] = None
    email: str
    password: str
    role: RoleEnum = RoleEnum.CREATOR
    channel_name: Optional[str] = None
    bio: Optional[str] = None


class UserLogin(BaseModel):
    email: str
    password: str
    role: Optional[RoleEnum] = None


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: Dict[str, Any]


class RoleSwitchRequest(BaseModel):
    role: RoleEnum


class ProfileUpdateRequest(BaseModel):
    channel_name: Optional[str] = None
    bio: Optional[str] = None


class ContentMetric(BaseModel):
    views: int
    likes: int
    comments: int
    shares: int
    saves: int
    watch_time_hours: float
    reach: int
    engagement_rate: float


class ContentItem(BaseModel):
    id: str
    title: str
    platform: PlatformEnum
    content_type: str
    url: str
    thumbnail: str
    published_at: str
    metrics: ContentMetric
    status: str
    hook_score: int
    hashtags: List[str]


class ContentComparisonRequest(BaseModel):
    content_id_1: str
    content_id_2: str


class SponsorshipDeal(BaseModel):
    id: str
    brand_name: str
    campaign_title: str
    platform: PlatformEnum
    deal_value: float
    status: str
    deliverables: str
    due_date: str
    payout_date: Optional[str] = None
    genz_roi: str


class ConnectedPlatform(BaseModel):
    platform: PlatformEnum
    connected: bool
    handle: str
    avatar_url: str
    followers_count: int
    last_synced: str
    sync_frequency: str
    api_health: str


class NotificationItem(BaseModel):
    id: str
    title: str
    message: str
    category: str
    timestamp: str
    read: bool = False
    badge: str


class ReportRequest(BaseModel):
    report_type: str
    date_range: str
    format: str
