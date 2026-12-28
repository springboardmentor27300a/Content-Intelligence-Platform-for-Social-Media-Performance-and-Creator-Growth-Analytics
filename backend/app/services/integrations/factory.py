from typing import Dict
from app.services.integrations.base import BasePlatformConnector
from app.services.integrations.youtube import YouTubeConnector
from app.services.integrations.instagram import InstagramConnector
from app.services.integrations.tiktok import TikTokConnector
from app.services.integrations.facebook import FacebookConnector
from app.services.integrations.twitter import TwitterConnector
from app.services.integrations.linkedin import LinkedInConnector

_CONNECTOR_REGISTRY: Dict[str, BasePlatformConnector] = {
    "youtube": YouTubeConnector(),
    "instagram": InstagramConnector(),
    "tiktok": TikTokConnector(),
    "facebook": FacebookConnector(),
    "x": TwitterConnector(),
    "twitter": TwitterConnector(),
    "linkedin": LinkedInConnector(),
}

def get_platform_connector(platform: str) -> BasePlatformConnector:
    key = platform.strip().lower()
    if key not in _CONNECTOR_REGISTRY:
        raise ValueError(f"Unsupported platform '{platform}'. Supported: YouTube, Instagram, TikTok, Facebook, X, LinkedIn")
    return _CONNECTOR_REGISTRY[key]
