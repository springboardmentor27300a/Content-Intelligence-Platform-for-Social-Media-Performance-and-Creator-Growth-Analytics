import random
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta, timezone
from app.services.integrations.base import BasePlatformConnector

class TikTokConnector(BasePlatformConnector):
    platform_name = "TikTok"

    def fetch_profile(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        return {
            "username": handle,
            "display_name": f"{handle.replace('@', '')} Codes",
            "avatar_url": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150",
            "followers": 298000,
            "total_views": 6920000,
            "video_count": 98
        }

    def fetch_recent_posts(self, handle: str, access_token: Optional[str] = None, limit: int = 10) -> List[Dict[str, Any]]:
        now = datetime.now(timezone.utc)
        shorts = [
            ("Why Polyglot Persistence (SQL + MongoDB) Destroys Monolithic Stores", "short", 274900, 24300, 1210, 11500, 8400, 680.0, 8.84, "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600"),
            ("3 VS Code Extensions I Cannot Live Without in 2026", "short", 312000, 29800, 1450, 14200, 9900, 780.0, 9.45, "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600"),
            ("Junior vs Senior Dev Debugging an Infinite Loop", "short", 389000, 36200, 1820, 18900, 11200, 970.0, 10.20, "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600"),
            ("The Exact Architecture Behind Discord's 10 Trillion Message Database", "short", 245000, 21900, 980, 8700, 7100, 610.0, 8.52, "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600")
        ]

        posts = []
        for idx, (title, p_type, views, likes, comments, shares, saves, watch_time, er, thumb) in enumerate(shorts[:limit]):
            pub_date = (now - timedelta(days=idx * 2 + 1)).isoformat()
            posts.append({
                "external_post_id": f"tt_{handle.replace('@', '')}_{idx+301}",
                "title": title,
                "post_type": p_type,
                "url": f"https://tiktok.com/@creator/video/mock_tt_{idx+301}",
                "thumbnail_url": thumb,
                "published_at": pub_date,
                "metrics": {
                    "views": views + random.randint(-500, 1500),
                    "likes": likes + random.randint(-100, 300),
                    "comments": comments + random.randint(-20, 50),
                    "shares": shares + random.randint(-50, 200),
                    "saves": saves + random.randint(-30, 150),
                    "watch_time_hours": watch_time,
                    "reach": int(views * 1.42),
                    "engagement_rate": er
                },
                "tags": ["codetok", "programming", "softwareengineer", "tech", "webdev"]
            })
        return posts

    def fetch_metrics_summary(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        return {
            "followers": 298000,
            "views": 1820000,
            "likes": 162000,
            "comments": 10500,
            "shares": 34800,
            "saves": 22400,
            "watch_time_hours": 4540.0,
            "reach": 2580000,
            "engagement_rate": 8.12,
            "estimated_revenue": 3280.00
        }

    def fetch_audience_demographics(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        return {
            "gender_distribution": {"male": 58.2, "female": 38.6, "other": 3.2},
            "age_distribution": {
                "13-17": 9.4,
                "18-24": 49.2,
                "25-34": 32.1,
                "35-44": 6.8,
                "45-54": 1.9,
                "55+": 0.6
            },
            "top_countries": [
                {"country": "United States", "code": "US", "percentage": 42.1, "flag": "🇺🇸"},
                {"country": "United Kingdom", "code": "GB", "percentage": 16.4, "flag": "🇬🇧"},
                {"country": "Canada", "code": "CA", "percentage": 10.2, "flag": "🇨🇦"},
                {"country": "Australia", "code": "AU", "percentage": 8.1, "flag": "🇦🇺"},
                {"country": "Germany", "code": "DE", "percentage": 6.4, "flag": "🇩🇪"}
            ],
            "top_cities": [
                {"city": "Los Angeles", "percentage": 15.2},
                {"city": "London", "percentage": 12.4},
                {"city": "Toronto", "percentage": 9.1},
                {"city": "Chicago", "percentage": 7.8},
                {"city": "Sydney", "percentage": 6.2}
            ],
            "device_usage": {
                "Mobile": 97.5,
                "Tablet": 2.0,
                "Desktop": 0.5,
                "Connected TV": 0.0
            }
        }

    def fetch_hourly_activity(self, handle: str) -> List[Dict[str, Any]]:
        days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        matrix = []
        for d_idx, day in enumerate(days):
            for h in range(24):
                base = 20
                if 19 <= h <= 23:  # Late night TikTok spike
                    base += 60
                if d_idx in [4, 5, 6]:  # Weekend surge
                    base += 15
                intensity = min(100, max(5, int(base + random.randint(-10, 10))))
                matrix.append({
                    "day": day,
                    "hour": h,
                    "intensity": intensity
                })
        return matrix
