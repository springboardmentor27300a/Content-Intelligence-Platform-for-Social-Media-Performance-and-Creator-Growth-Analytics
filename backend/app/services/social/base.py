from dataclasses import dataclass, field
from datetime import datetime, timezone


class ConnectorError(Exception):
    """Raised when a platform API call fails. Never silently replaced with demo data."""


@dataclass
class FetchResult:
    followers: int
    display_name: str | None = None
    posts: list[dict] = field(default_factory=list)
    # [{"day": date, "followers": int, "impressions": int|None}]
    daily: list[dict] = field(default_factory=list)
    # {"age": {...}, "gender": {...}, "geo": {...}, "device": {...}, "active_hours": [24 ints]} or None
    audience: dict | None = None
    notes: list[str] = field(default_factory=list)


# What each live API can / cannot provide (shown in the UI so nothing is implied that isn't there).
LIVE_CAPABILITIES = {
    "YouTube": {
        "provides": ["subscribers", "views", "likes", "comments"],
        "missing": ["shares", "saves", "watch time", "reach", "impressions", "audience demographics (needs YouTube Analytics API + OAuth)"],
        "id_label": "Channel ID (UC...)", "id_required": True,
    },
    "Instagram": {
        "provides": ["followers", "likes", "comments"],
        "missing": ["views", "reach", "impressions", "saves", "audience demographics (not fetched in this milestone)"],
        "id_label": "Instagram Business account ID", "id_required": True,
    },
    "Facebook": {
        "provides": ["followers", "likes", "comments", "shares"],
        "missing": ["views", "reach", "impressions", "audience demographics (not fetched in this milestone)"],
        "id_label": "Facebook Page ID", "id_required": True,
    },
    "TikTok": {
        "provides": ["followers", "views", "likes", "comments", "shares"],
        "missing": ["reach", "impressions", "saves", "audience demographics (not fetched in this milestone)"],
        "id_label": "Not required (token identifies the user)", "id_required": False,
    },
    "LinkedIn": {
        "provides": ["followers"],
        "missing": ["post-level metrics (needs Community Management API approval)", "audience demographics (not fetched in this milestone)"],
        "id_label": "Organization ID (numeric)", "id_required": True,
    },
}


def parse_dt(value) -> datetime | None:
    if isinstance(value, datetime):
        return value.astimezone(timezone.utc).replace(tzinfo=None) if value.tzinfo else value
    if isinstance(value, (int, float)):
        return datetime.utcfromtimestamp(value)
    if isinstance(value, str):
        try:
            dt = datetime.fromisoformat(value.replace("Z", "+00:00").replace("+0000", "+00:00"))
            return dt.astimezone(timezone.utc).replace(tzinfo=None) if dt.tzinfo else dt
        except ValueError:
            return None
    return None
