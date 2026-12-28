from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
from datetime import datetime, date, timezone
from sqlalchemy.orm import Session
from app.models.metrics import SocialAccount, ContentMetricsSummary, SyncJobLog
from app.db.mongo import mongo_manager
from app.db.redis_client import redis_client

class BasePlatformConnector(ABC):
    platform_name: str = "Base"

    @abstractmethod
    def fetch_profile(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        """Fetch remote profile info (username, display name, avatar, bio, follower count)."""
        pass

    @abstractmethod
    def fetch_recent_posts(self, handle: str, access_token: Optional[str] = None, limit: int = 10) -> List[Dict[str, Any]]:
        """Fetch latest posts with metrics (views, likes, comments, shares, saves, watch time)."""
        pass

    @abstractmethod
    def fetch_metrics_summary(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        """Fetch aggregate engagement metrics snapshot."""
        pass

    @abstractmethod
    def fetch_audience_demographics(self, handle: str, access_token: Optional[str] = None) -> Dict[str, Any]:
        """Fetch demographic breakdown (age, gender, top countries, devices)."""
        pass

    @abstractmethod
    def fetch_hourly_activity(self, handle: str) -> List[Dict[str, Any]]:
        """Fetch hourly engagement intensity for optimal posting heatmap."""
        pass

    def sync_account(self, db: Session, account: SocialAccount) -> Dict[str, Any]:
        """
        Orchestrates full sync:
        1. Logs sync job start
        2. Pulls profile, posts, metrics summary & demographics
        3. Updates PostgreSQL (SocialAccount, ContentMetricsSummary)
        4. Upserts MongoDB (raw_social_posts, audience_demographics_snapshots, audience_active_hours_snapshots)
        5. Invalidates Redis cache
        """
        now = datetime.now(timezone.utc)
        account.sync_status = "syncing"
        db.commit()

        sync_log = SyncJobLog(
            user_id=account.user_id,
            social_account_id=account.id,
            platform=account.platform,
            status="in_progress",
            started_at=now
        )
        db.add(sync_log)
        db.commit()
        db.refresh(sync_log)

        try:
            # 1. Fetch Profile
            profile = self.fetch_profile(account.platform_username, account.access_token_enc)
            if profile.get("avatar_url"):
                account.profile_avatar_url = profile["avatar_url"]
            if profile.get("username"):
                account.platform_username = profile["username"]
            if profile.get("channel_id"):
                account.platform_user_id = profile["channel_id"]

            # 2. Fetch Metrics Summary & Update PostgreSQL
            summary = self.fetch_metrics_summary(account.platform_username, account.access_token_enc)
            today = date.today()

            # Find or create today's summary record
            daily_record = db.query(ContentMetricsSummary).filter(
                ContentMetricsSummary.user_id == account.user_id,
                ContentMetricsSummary.social_account_id == account.id,
                ContentMetricsSummary.metric_date == today
            ).first()

            if not daily_record:
                daily_record = ContentMetricsSummary(
                    user_id=account.user_id,
                    social_account_id=account.id,
                    platform=account.platform,
                    metric_date=today
                )
                db.add(daily_record)

            daily_record.followers_count = summary.get("followers", account.metrics_summaries[-1].followers_count if account.metrics_summaries else 10000)
            daily_record.total_views = summary.get("views", 0)
            daily_record.total_likes = summary.get("likes", 0)
            daily_record.total_comments = summary.get("comments", 0)
            daily_record.total_shares = summary.get("shares", 0)
            daily_record.total_saves = summary.get("saves", 0)
            daily_record.watch_time_hours = summary.get("watch_time_hours", 0.0)
            daily_record.total_reach = summary.get("reach", 0)
            daily_record.engagement_rate = summary.get("engagement_rate", 5.0)
            daily_record.estimated_revenue = summary.get("estimated_revenue", 0.0)
            daily_record.recorded_at = now
            db.flush()

            # 3. Fetch Posts & Upsert to MongoDB
            posts = self.fetch_recent_posts(account.platform_username, account.access_token_enc, limit=12)
            posts_coll = mongo_manager.get_collection("raw_social_posts")
            items_synced = 0
            if posts_coll is not None and posts:
                for post in posts:
                    post["user_id"] = account.user_id
                    post["social_account_id"] = account.id
                    post["platform"] = account.platform
                    post["synced_at"] = now.isoformat()
                    posts_coll.update_one(
                        {"external_post_id": post["external_post_id"], "user_id": account.user_id},
                        {"$set": post},
                        upsert=True
                    )
                    items_synced += 1

            # 4. Fetch Audience Demographics & Upsert to MongoDB
            demo = self.fetch_audience_demographics(account.platform_username, account.access_token_enc)
            demo_coll = mongo_manager.get_collection("audience_demographics_snapshots")
            if demo_coll is not None and demo:
                demo["user_id"] = account.user_id
                demo["platform"] = account.platform
                demo["snapshot_date"] = today.isoformat()
                demo_coll.update_one(
                    {"user_id": account.user_id, "platform": account.platform, "snapshot_date": today.isoformat()},
                    {"$set": demo},
                    upsert=True
                )

            # 5. Fetch Hourly Activity & Upsert to MongoDB
            hourly = self.fetch_hourly_activity(account.platform_username)
            hourly_coll = mongo_manager.get_collection("audience_active_hours_snapshots")
            if hourly_coll is not None and hourly:
                hourly_doc = {
                    "user_id": account.user_id,
                    "platform": account.platform,
                    "snapshot_date": today.isoformat(),
                    "heatmap": hourly
                }
                hourly_coll.update_one(
                    {"user_id": account.user_id, "platform": account.platform},
                    {"$set": hourly_doc},
                    upsert=True
                )

            # Check and run historical time-series backfill if supported by connector
            if hasattr(self, "backfill_historical_metrics"):
                try:
                    self.backfill_historical_metrics(db, account, days=90)
                except Exception as b_err:
                    import logging
                    logging.getLogger(__name__).warning(f"Backfill warning for {account.platform}: {b_err}")

            # Update account status
            account.sync_status = "success"
            account.last_synced_at = now
            sync_log.status = "completed"
            sync_log.items_synced = items_synced
            sync_log.completed_at = datetime.now(timezone.utc)

            db.commit()

            # Invalidate Redis cache
            self._invalidate_user_cache(account.user_id)

            return {
                "status": "success",
                "platform": account.platform,
                "account_id": account.id,
                "items_synced": items_synced,
                "followers": daily_record.followers_count,
                "views": daily_record.total_views,
                "synced_at": now.isoformat()
            }

        except Exception as e:
            db.rollback()
            account.sync_status = "failed"
            sync_log.status = "failed"
            sync_log.error_message = str(e)
            sync_log.completed_at = datetime.now(timezone.utc)
            db.commit()
            return {
                "status": "failed",
                "platform": account.platform,
                "account_id": account.id,
                "error": str(e)
            }

    def _invalidate_user_cache(self, user_id: str):
        try:
            # Delete common cache keys across time windows and platforms
            platforms = ["All", "YouTube", "Instagram", "TikTok", "Facebook", "X", "LinkedIn"]
            for r in ["7d", "30d", "90d"]:
                for p in platforms:
                    redis_client.delete(
                        f"creatoriq:cache:dashboard:overview:{user_id}:{p}:{r}",
                        f"creatoriq:cache:dashboard:trends:{user_id}:{p}:{r}",
                        f"creatoriq:cache:content:overview:{user_id}:{p}:{r}",
                        f"creatoriq:cache:audience:growth:{user_id}:{p}:{r}",
                        f"creatoriq:cache:revenue:overview:{user_id}:{p}:{r}",
                    )
                redis_client.delete(f"creatoriq:cache:dashboard:breakdown:{user_id}:{r}")
            for m in ["followers", "reach"]:
                for h in [14, 30, 45]:
                    redis_client.delete(f"creatoriq:cache:growth:forecast:{user_id}:{m}:{h}")
        except Exception:
            pass
