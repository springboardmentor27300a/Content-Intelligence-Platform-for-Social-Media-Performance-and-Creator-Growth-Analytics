import random
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta, timezone
from app.services.integrations.base import BasePlatformConnector

class InstagramConnector(BasePlatformConnector):
    platform_name = "Instagram"

    def fetch_profile(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        return {
            "username": handle,
            "display_name": f"{handle.replace('@', '')} • Dev Insights",
            "avatar_url": "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150",
            "followers": 385000,
            "total_views": 8450000,
            "video_count": 210
        }

    def fetch_recent_posts(self, handle: str, access_token: Optional[str] = None, limit: int = 10) -> List[Dict[str, Any]]:
        now = datetime.now(timezone.utc)
        reels = [
            ("5 Clean Code Patterns Every Senior Developer Uses in 2026", "reel", 315400, 28700, 980, 8400, 14200, 1420.0, 9.12, "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600"),
            ("Stop Using print() for Debugging: Use Structured Logging Instead", "reel", 280000, 24500, 890, 7100, 11800, 1280.0, 8.85, "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600"),
            ("How PostgreSQL Indexes ACTUALLY Work Under The Hood (Carousel)", "carousel", 195000, 19200, 1120, 6400, 15400, 950.0, 11.20, "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600"),
            ("My Minimalist 3-Monitor Engineering Setup for Maximum Focus", "reel", 168000, 15800, 640, 4800, 6200, 810.0, 8.21, "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600"),
            ("Why Async Python is 10x Faster for I/O Bound APIs", "reel", 242000, 21900, 790, 6900, 10500, 1150.0, 8.65, "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600")
        ]

        posts = []
        for idx, (title, p_type, views, likes, comments, shares, saves, watch_time, er, thumb) in enumerate(reels[:limit]):
            pub_date = (now - timedelta(days=idx * 2 + 1)).isoformat()
            posts.append({
                "external_post_id": f"ig_{handle.replace('@', '')}_{idx+201}",
                "title": title,
                "post_type": p_type,
                "url": f"https://instagram.com/p/mock_ig_{idx+201}",
                "thumbnail_url": thumb,
                "published_at": pub_date,
                "metrics": {
                    "views": views + random.randint(-400, 1200),
                    "likes": likes + random.randint(-80, 250),
                    "comments": comments + random.randint(-15, 40),
                    "shares": shares + random.randint(-40, 110),
                    "saves": saves + random.randint(-50, 120),
                    "watch_time_hours": watch_time,
                    "reach": int(views * 1.28),
                    "engagement_rate": er
                },
                "tags": ["cleancode", "programming", "python", "devtips", "software"]
            })
        return posts

    def fetch_metrics_summary(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        return {
            "followers": 385000,
            "views": 2450000,
            "likes": 215000,
            "comments": 13400,
            "shares": 27800,
            "saves": 38900,
            "watch_time_hours": 12800.0,
            "reach": 3120000,
            "engagement_rate": 7.45,
            "estimated_revenue": 9250.00
        }

    def fetch_audience_demographics(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        return {
            "gender_distribution": {"male": 52.8, "female": 43.7, "other": 3.5},
            "age_distribution": {
                "13-17": 5.2,
                "18-24": 42.4,
                "25-34": 39.1,
                "35-44": 9.8,
                "45-54": 2.5,
                "55+": 1.0
            },
            "top_countries": [
                {"country": "United States", "code": "US", "percentage": 34.2, "flag": "🇺🇸"},
                {"country": "India", "code": "IN", "percentage": 25.6, "flag": "🇮🇳"},
                {"country": "United Kingdom", "code": "GB", "percentage": 11.4, "flag": "🇬🇧"},
                {"country": "Brazil", "code": "BR", "percentage": 8.2, "flag": "🇧🇷"},
                {"country": "Germany", "code": "DE", "percentage": 6.8, "flag": "🇩🇪"}
            ],
            "top_cities": [
                {"city": "New York", "percentage": 12.1},
                {"city": "London", "percentage": 10.4},
                {"city": "Mumbai", "percentage": 9.8},
                {"city": "San Francisco", "percentage": 8.2},
                {"city": "Sao Paulo", "percentage": 5.1}
            ],
            "device_usage": {
                "Mobile": 91.2,
                "Desktop": 6.5,
                "Tablet": 2.3,
                "Connected TV": 0.0
            }
        }

    def fetch_hourly_activity(self, handle: str) -> List[Dict[str, Any]]:
        days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        matrix = []
        for d_idx, day in enumerate(days):
            for h in range(24):
                base = 25
                if 17 <= h <= 22:  # Evening peak on IG
                    base += 55
                if d_idx in [3, 4, 5]:  # Thu, Fri, Sat
                    base += 15
                intensity = min(100, max(5, int(base + random.randint(-8, 12))))
                matrix.append({
                    "day": day,
                    "hour": h,
                    "intensity": intensity
                })
        return matrix
