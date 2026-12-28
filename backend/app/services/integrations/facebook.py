import random
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta, timezone
from app.services.integrations.base import BasePlatformConnector

class FacebookConnector(BasePlatformConnector):
    platform_name = "Facebook"

    def fetch_profile(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        return {
            "username": handle,
            "display_name": f"{handle.replace('@', '')} Engineering Hub",
            "avatar_url": "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150",
            "followers": 185000,
            "total_views": 4120000,
            "video_count": 86
        }

    def fetch_recent_posts(self, handle: str, access_token: Optional[str] = None, limit: int = 10) -> List[Dict[str, Any]]:
        now = datetime.now(timezone.utc)
        fb_posts = [
            ("Demystifying System Design: Microservice Patterns for Enterprise Apps", "video", 142000, 11200, 840, 2900, 3100, 1250.0, 7.25, "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600"),
            ("Comprehensive Guide to Database Sharding & Read Replicas", "article", 98000, 7800, 560, 1850, 4200, 420.0, 6.80, "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600"),
            ("Why We Migrated from Kubernetes to Cloud Run for Our Core Microservices", "post", 115000, 9400, 720, 2400, 2800, 310.0, 7.15, "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600")
        ]

        posts = []
        for idx, (title, p_type, views, likes, comments, shares, saves, watch_time, er, thumb) in enumerate(fb_posts[:limit]):
            pub_date = (now - timedelta(days=idx * 3 + 2)).isoformat()
            posts.append({
                "external_post_id": f"fb_{handle.replace('@', '')}_{idx+601}",
                "title": title,
                "post_type": p_type,
                "url": f"https://facebook.com/watch/mock_fb_{idx+601}",
                "thumbnail_url": thumb,
                "published_at": pub_date,
                "metrics": {
                    "views": views + random.randint(-300, 800),
                    "likes": likes + random.randint(-50, 150),
                    "comments": comments + random.randint(-10, 30),
                    "shares": shares + random.randint(-20, 70),
                    "saves": saves + random.randint(-20, 60),
                    "watch_time_hours": watch_time,
                    "reach": int(views * 1.30),
                    "engagement_rate": er
                },
                "tags": ["softwareengineering", "techcommunity", "cloudarchitecture", "databases"]
            })
        return posts

    def fetch_metrics_summary(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        return {
            "followers": 185000,
            "views": 980000,
            "likes": 74000,
            "comments": 6200,
            "shares": 14200,
            "saves": 11800,
            "watch_time_hours": 6800.0,
            "reach": 1380000,
            "engagement_rate": 5.92,
            "estimated_revenue": 2940.00
        }

    def fetch_audience_demographics(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        return {
            "gender_distribution": {"male": 61.4, "female": 35.8, "other": 2.8},
            "age_distribution": {
                "13-17": 1.8,
                "18-24": 22.4,
                "25-34": 44.5,
                "35-44": 21.2,
                "45-54": 7.4,
                "55+": 2.7
            },
            "top_countries": [
                {"country": "United States", "code": "US", "percentage": 31.5, "flag": "🇺🇸"},
                {"country": "India", "code": "IN", "percentage": 28.2, "flag": "🇮🇳"},
                {"country": "Philippines", "code": "PH", "percentage": 11.2, "flag": "🇵🇭"},
                {"country": "United Kingdom", "code": "GB", "percentage": 8.4, "flag": "🇬🇧"},
                {"country": "Canada", "code": "CA", "percentage": 5.9, "flag": "🇨🇦"}
            ],
            "top_cities": [
                {"city": "Manila", "percentage": 9.4},
                {"city": "New York", "percentage": 8.7},
                {"city": "Bengaluru", "percentage": 8.2},
                {"city": "Chicago", "percentage": 6.1},
                {"city": "London", "percentage": 5.5}
            ],
            "device_usage": {
                "Mobile": 84.5,
                "Desktop": 13.2,
                "Tablet": 2.3,
                "Connected TV": 0.0
            }
        }

    def fetch_hourly_activity(self, handle: str) -> List[Dict[str, Any]]:
        days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        matrix = []
        for d_idx, day in enumerate(days):
            for h in range(24):
                base = 22
                if 12 <= h <= 17:
                    base += 48
                intensity = min(100, max(5, int(base + random.randint(-8, 10))))
                matrix.append({
                    "day": day,
                    "hour": h,
                    "intensity": intensity
                })
        return matrix
