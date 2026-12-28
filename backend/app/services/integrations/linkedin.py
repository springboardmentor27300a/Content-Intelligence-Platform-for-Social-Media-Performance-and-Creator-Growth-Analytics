import random
from typing import List, Dict, Any, Optional
from datetime import datetime, timedelta, timezone
from app.services.integrations.base import BasePlatformConnector

class LinkedInConnector(BasePlatformConnector):
    platform_name = "LinkedIn"

    def fetch_profile(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        return {
            "username": handle,
            "display_name": f"{handle.replace('@', '')} • Staff Engineer & Creator",
            "avatar_url": "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150",
            "followers": 48500,
            "total_views": 1850000,
            "video_count": 64
        }

    def fetch_recent_posts(self, handle: str, access_token: Optional[str] = None, limit: int = 10) -> List[Dict[str, Any]]:
        now = datetime.now(timezone.utc)
        articles = [
            ("How Creator Economy Analytics Mirrors Enterprise B2B SaaS Funnels", "article", 84300, 5900, 430, 950, 2400, 480.0, 5.82, "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600"),
            ("The Transition from Senior Engineer to Tech Lead: 4 Mental Shifts You Must Make", "article", 112000, 7800, 680, 1420, 3800, 560.0, 6.45, "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600"),
            ("Why We Sunsetted Our Legacy Data Lake for a Polyglot SQL + MongoDB Setup", "post", 96500, 6400, 510, 1150, 2900, 390.0, 6.10, "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600")
        ]

        posts = []
        for idx, (title, p_type, views, likes, comments, shares, saves, watch_time, er, thumb) in enumerate(articles[:limit]):
            pub_date = (now - timedelta(days=idx * 3 + 2)).isoformat()
            posts.append({
                "external_post_id": f"li_{handle.replace('@', '')}_{idx+501}",
                "title": title,
                "post_type": p_type,
                "url": f"https://linkedin.com/posts/mock_li_{idx+501}",
                "thumbnail_url": thumb,
                "published_at": pub_date,
                "metrics": {
                    "views": views + random.randint(-200, 600),
                    "likes": likes + random.randint(-40, 120),
                    "comments": comments + random.randint(-10, 25),
                    "shares": shares + random.randint(-15, 45),
                    "saves": saves + random.randint(-30, 70),
                    "watch_time_hours": watch_time,
                    "reach": int(views * 1.22),
                    "engagement_rate": er
                },
                "tags": ["leadership", "careers", "engineeringmanagement", "startups", "b2b"]
            })
        return posts

    def fetch_metrics_summary(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        return {
            "followers": 48500,
            "views": 320000,
            "likes": 22400,
            "comments": 2800,
            "shares": 4900,
            "saves": 9200,
            "watch_time_hours": 1820.0,
            "reach": 440000,
            "engagement_rate": 5.12,
            "estimated_revenue": 3840.00
        }

    def fetch_audience_demographics(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        return {
            "gender_distribution": {"male": 64.5, "female": 32.8, "other": 2.7},
            "age_distribution": {
                "13-17": 0.5,
                "18-24": 14.8,
                "25-34": 56.4,
                "35-44": 21.5,
                "45-54": 5.2,
                "55+": 1.6
            },
            "top_countries": [
                {"country": "United States", "code": "US", "percentage": 42.4, "flag": "🇺🇸"},
                {"country": "India", "code": "IN", "percentage": 20.8, "flag": "🇮🇳"},
                {"country": "United Kingdom", "code": "GB", "percentage": 13.5, "flag": "🇬🇧"},
                {"country": "Germany", "code": "DE", "percentage": 8.2, "flag": "🇩🇪"},
                {"country": "Netherlands", "code": "NL", "percentage": 5.1, "flag": "🇳🇱"}
            ],
            "top_cities": [
                {"city": "San Francisco", "percentage": 16.5},
                {"city": "London", "percentage": 12.8},
                {"city": "New York", "percentage": 11.2},
                {"city": "Bengaluru", "percentage": 9.4},
                {"city": "Amsterdam", "percentage": 6.1}
            ],
            "device_usage": {
                "Desktop": 52.8,
                "Mobile": 43.4,
                "Tablet": 3.8,
                "Connected TV": 0.0
            }
        }

    def fetch_hourly_activity(self, handle: str) -> List[Dict[str, Any]]:
        days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        matrix = []
        for d_idx, day in enumerate(days):
            for h in range(24):
                base = 20
                if 12 <= h <= 17:  # Mid-workday peaks
                    base += 55
                if d_idx in [1, 2, 3]:  # Tue, Wed, Thu peak
                    base += 20
                intensity = min(100, max(5, int(base + random.randint(-8, 10))))
                matrix.append({
                    "day": day,
                    "hour": h,
                    "intensity": intensity
                })
        return matrix
