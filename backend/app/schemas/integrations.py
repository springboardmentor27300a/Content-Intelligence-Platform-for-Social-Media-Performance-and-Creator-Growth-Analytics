from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, ConfigDict

class SocialAccountResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    platform: str
    platform_username: str
    platform_user_id: str
    profile_avatar_url: Optional[str] = None
    is_connected: bool = True
    sync_status: str = "idle"
    connected_at: Optional[datetime] = None
    last_synced_at: Optional[datetime] = None
    followers_count: Optional[int] = 0

class ConnectAccountRequest(BaseModel):
    platform: str
    handle: str
    access_token: Optional[str] = None
    avatar_url: Optional[str] = None

class SyncJobLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    social_account_id: str
    platform: str
    status: str
    items_synced: int = 0
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

class SyncTriggerResponse(BaseModel):
    status: str
    message: str
    details: Optional[Dict[str, Any]] = None
