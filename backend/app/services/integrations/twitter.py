import hashlib
import logging
import random
from typing import List, Dict, Any, Optional
from datetime import datetime, date, timedelta, timezone
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models.metrics import SocialAccount, ContentMetricsSummary
from app.services.integrations.base import BasePlatformConnector

logger = logging.getLogger(__name__)


class TwitterConnector(BasePlatformConnector):
    """
    X (Twitter) integration connector supporting Sandbox/Mock mode (default)
    so local syncing and analytics run cleanly without paid X API v2 calls
    or 401/402 errors.
    """

    platform_name = "X"

    def _effective_token(self, access_token: Optional[str] = None) -> Optional[str]:
        return access_token or settings.X_BEARER_TOKEN or settings.TWITTER_BEARER_TOKEN

    def is_mock_mode(self, access_token: Optional[str] = None) -> bool:
        mode = (settings.X_ADAPTER_MODE or "mock").strip().lower()
        if mode == "mock" or settings.SANDBOX_MODE:
            return True

        token = (self._effective_token(access_token) or "").strip()
        if not token or token == "mock_x_token" or token.lower().startswith("mock_"):
            return True

        return mode != "live"

    def _seed_rng(self, handle: str) -> random.Random:
        clean = handle.strip().lower().lstrip("@") or "creatoriq"
        digest = hashlib.sha256(clean.encode("utf-8")).hexdigest()
        return random.Random(int(digest[:12], 16))

    def _format_handle(self, handle: str) -> str:
        clean = handle.strip()
        return clean if clean.startswith("@") else f"@{clean}"

    def _base_followers(self, handle: str) -> int:
        clean = handle.strip().lower().lstrip("@")
        if clean == "alexrivera":
            return 98500
        rng = self._seed_rng(clean)
        return rng.randint(48000, 185000)

    def fetch_profile(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        formatted_handle = self._format_handle(handle)
        clean_handle = formatted_handle.lstrip("@")
        followers_count = self._base_followers(clean_handle)

        if self.is_mock_mode(access_token):
            rng = self._seed_rng(f"profile:{clean_handle}")
            total_impressions = rng.randint(1800000, 4600000)
            return {
                "username": formatted_handle,
                "display_name": clean_handle,
                "channel_id": f"x_mock_{clean_handle}",
                "avatar_url": "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150",
                "followers": followers_count,
                "followers_count": followers_count,
                "total_views": total_impressions,
                "impression_count": total_impressions,
                "video_count": rng.randint(240, 680),
                "adapter_mode": "mock",
            }

        # Live path intentionally disabled unless X_ADAPTER_MODE=live and real bearer token provided
        logger.warning("Live X API mode requested but blocked/not configured; returning sandbox profile.")
        return {
            "username": formatted_handle,
            "display_name": clean_handle,
            "channel_id": f"x_mock_{clean_handle}",
            "avatar_url": "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150",
            "followers": followers_count,
            "followers_count": followers_count,
            "total_views": 3200000,
            "impression_count": 3200000,
            "video_count": 420,
            "adapter_mode": "mock",
        }

    def fetch_recent_posts(
        self, handle: str, access_token: Optional[str] = None, limit: int = 10
    ) -> List[Dict[str, Any]]:
        formatted_handle = self._format_handle(handle)
        clean_handle = formatted_handle.lstrip("@")
        rng = self._seed_rng(f"posts:{clean_handle}")
        now = datetime.now(timezone.utc)
        followers_count = self._base_followers(clean_handle)

        templates = [
            (
                f"{formatted_handle} Thread: The Real Reason Most Tech Debt Isn't Bad Code, It's Bad Abstractions",
                "thread",
                "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600",
                ["techdebt", "systemdesign", "architecture", "engineering"],
            ),
            (
                "10 architectural anti-patterns that will silently bottleneck your high-throughput API:",
                "thread",
                "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600",
                ["fastapi", "api", "performance", "backend"],
            ),
            (
                "Hot take: microservices before 1M users is organizational self-sabotage. Start modular.",
                "post",
                "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600",
                ["microservices", "monolith", "startups", "systemdesign"],
            ),
            (
                "How we cut Redis cache miss latency by 64% using pipelined batch invalidation.",
                "thread",
                "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=600",
                ["redis", "caching", "latency", "python"],
            ),
            (
                "Creator analytics tip: watch-time retention beats raw impressions every single week.",
                "post",
                "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=600",
                ["creatoreconomy", "analytics", "growth", "content"],
            ),
            (
                "PostgreSQL + MongoDB polyglot persistence: when to split relational state from raw payloads.",
                "thread",
                "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=600",
                ["postgres", "mongodb", "databases", "python"],
            ),
        ]

        posts: List[Dict[str, Any]] = []
        for idx, (title, p_type, thumb, tags) in enumerate(templates[:limit]):
            pub_date = (now - timedelta(days=idx * 2 + 1)).isoformat()
            scale = max(0.7, followers_count / 100000.0)
            impression_count = int(rng.randint(85000, 265000) * scale)
            like_count = int(impression_count * rng.uniform(0.042, 0.075))
            retweet_count = int(impression_count * rng.uniform(0.011, 0.022))
            reply_count = int(impression_count * rng.uniform(0.004, 0.009))
            bookmark_count = int(like_count * rng.uniform(0.28, 0.45))
            watch_time_hours = round(impression_count * 0.0009, 1)
            reach = int(impression_count * 1.15)
            engagement_rate = round(
                ((like_count + retweet_count + reply_count) / max(impression_count, 1)) * 100, 2
            )

            posts.append({
                "external_post_id": f"x_{clean_handle}_{idx + 401}",
                "title": title,
                "post_type": p_type,
                "url": f"https://x.com/{clean_handle}/status/mock_{clean_handle}_{idx + 401}",
                "thumbnail_url": thumb,
                "published_at": pub_date,
                "adapter_mode": "mock",
                "metrics": {
                    # Unified CreatorIQ metrics keys
                    "views": impression_count,
                    "likes": like_count,
                    "comments": reply_count,
                    "shares": retweet_count,
                    "saves": bookmark_count,
                    "watch_time_hours": watch_time_hours,
                    "reach": reach,
                    "engagement_rate": engagement_rate,
                    # X API v2 public_metrics aliases
                    "followers_count": followers_count,
                    "impression_count": impression_count,
                    "like_count": like_count,
                    "retweet_count": retweet_count,
                    "reply_count": reply_count,
                },
                "tags": tags,
            })

        return posts

    def fetch_metrics_summary(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        clean_handle = self._format_handle(handle).lstrip("@")
        rng = self._seed_rng(f"summary:{clean_handle}")
        followers_count = self._base_followers(clean_handle)
        scale = max(0.75, followers_count / 100000.0)

        # Daily active X metrics (aligned with multi-day time series scale)
        impression_count = int(rng.randint(18000, 34000) * scale)
        like_count = int(impression_count * rng.uniform(0.048, 0.068))
        reply_count = int(impression_count * rng.uniform(0.005, 0.010))
        retweet_count = int(impression_count * rng.uniform(0.011, 0.019))
        saves = int(like_count * 0.35)
        reach = int(impression_count * 1.18)
        engagement_rate = round(
            ((like_count + reply_count + retweet_count) / max(impression_count, 1)) * 100, 2
        )
        estimated_revenue = round((impression_count / 1000.0) * 1.85, 2)

        return {
            "followers": followers_count,
            "followers_count": followers_count,
            "views": impression_count,
            "impression_count": impression_count,
            "likes": like_count,
            "like_count": like_count,
            "comments": reply_count,
            "reply_count": reply_count,
            "shares": retweet_count,
            "retweet_count": retweet_count,
            "saves": saves,
            "watch_time_hours": round(impression_count * 0.0012, 1),
            "reach": reach,
            "engagement_rate": engagement_rate,
            "estimated_revenue": estimated_revenue,
            "adapter_mode": "mock",
        }

    def backfill_historical_metrics(
        self, db: Session, account: SocialAccount, days: int = 90
    ) -> int:
        """
        Generates a continuous 90-day daily ContentMetricsSummary time series for the X account
        using realistic handle-seeded impressions, likes, retweets, replies, and engagement rates.
        """
        clean_handle = account.platform_username.strip().lower().lstrip("@")
        rng = self._seed_rng(f"history:{clean_handle}")
        followers_target = self._base_followers(clean_handle)
        scale = max(0.75, followers_target / 100000.0)
        today = date.today()

        existing_records = {
            r.metric_date: r
            for r in db.query(ContentMetricsSummary).filter(
                ContentMetricsSummary.user_id == account.user_id,
                ContentMetricsSummary.social_account_id == account.id,
            ).all()
        }

        base_daily_impressions = int(19500 * scale)
        records_written = 0

        for i in range(days, -1, -1):
            cur_date = today - timedelta(days=i)
            progress = (days - i) / max(days, 1)
            dow = cur_date.weekday()
            dow_factor = 1.18 if dow in [1, 2, 3] else (0.86 if dow in [5, 6] else 1.0)
            wave = 1.0 + 0.16 * (((i + len(clean_handle)) % 9) - 4) / 4.0
            noise = rng.uniform(0.90, 1.12)

            impressions = max(8500, int(base_daily_impressions * dow_factor * wave * noise * (0.9 + 0.15 * progress)))
            likes = int(impressions * rng.uniform(0.048, 0.068))
            replies = int(impressions * rng.uniform(0.005, 0.010))
            retweets = int(impressions * rng.uniform(0.012, 0.020))
            saves = int(likes * 0.34)
            reach = int(impressions * 1.18)
            er = round(((likes + replies + retweets) / max(impressions, 1)) * 100, 2)
            watch_time = round(impressions * 0.0012, 1)
            est_rev = round((impressions / 1000.0) * 1.85, 2)
            followers_cur = int(followers_target * (0.92 + 0.08 * progress))

            rec = existing_records.get(cur_date)
            if rec:
                if rec.engagement_rate == 0.0 or rec.total_views == 0:
                    rec.total_views = impressions
                    rec.total_likes = likes
                    rec.total_comments = replies
                    rec.total_shares = retweets
                    rec.total_saves = saves
                    rec.watch_time_hours = watch_time
                    rec.total_reach = reach
                    rec.engagement_rate = er
                    rec.estimated_revenue = est_rev
                    rec.followers_count = followers_cur
                    records_written += 1
            else:
                db.add(
                    ContentMetricsSummary(
                        user_id=account.user_id,
                        social_account_id=account.id,
                        platform=account.platform,
                        metric_date=cur_date,
                        followers_count=followers_cur,
                        total_views=impressions,
                        total_likes=likes,
                        total_comments=replies,
                        total_shares=retweets,
                        total_saves=saves,
                        watch_time_hours=watch_time,
                        total_reach=reach,
                        engagement_rate=er,
                        estimated_revenue=est_rev,
                        recorded_at=datetime.now(timezone.utc),
                    )
                )
                records_written += 1

        db.commit()
        return records_written

    def fetch_audience_demographics(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        return {
            "gender_distribution": {"male": 74.2, "female": 22.5, "other": 3.3},
            "age_distribution": {
                "13-17": 1.5,
                "18-24": 28.4,
                "25-34": 52.8,
                "35-44": 12.8,
                "45-54": 3.5,
                "55+": 1.0,
            },
            "top_countries": [
                {"country": "United States", "code": "US", "percentage": 45.8, "flag": "🇺🇸"},
                {"country": "United Kingdom", "code": "GB", "percentage": 14.2, "flag": "🇬🇧"},
                {"country": "India", "code": "IN", "percentage": 12.5, "flag": "🇮🇳"},
                {"country": "Germany", "code": "DE", "percentage": 7.4, "flag": "🇩🇪"},
                {"country": "Canada", "code": "CA", "percentage": 6.8, "flag": "🇨🇦"},
            ],
            "top_cities": [
                {"city": "San Francisco", "percentage": 18.4},
                {"city": "New York", "percentage": 14.2},
                {"city": "London", "percentage": 11.5},
                {"city": "Seattle", "percentage": 8.6},
                {"city": "Austin", "percentage": 6.2},
            ],
            "device_usage": {
                "Mobile": 78.2,
                "Desktop": 20.4,
                "Tablet": 1.4,
                "Connected TV": 0.0,
            },
        }

    def fetch_hourly_activity(self, handle: str) -> List[Dict[str, Any]]:
        rng = self._seed_rng(f"hourly:{handle}")
        days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
        matrix = []
        for day in days:
            for h in range(24):
                base = 25
                if 14 <= h <= 19:
                    base += 50
                intensity = min(100, max(5, int(base + rng.randint(-8, 12))))
                matrix.append({
                    "day": day,
                    "hour": h,
                    "intensity": intensity,
                })
        return matrix
