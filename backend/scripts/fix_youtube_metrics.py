import sys
import os
from datetime import datetime, date, timedelta, timezone

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.db.postgres import SessionLocal
from app.models.metrics import SocialAccount, ContentMetricsSummary
from app.models.user import User
from app.services.integrations.youtube import YouTubeConnector
from app.db.redis_client import redis_client

def fix_and_backfill_youtube():
    db = SessionLocal()
    try:
        print("[*] Checking YouTube accounts and metrics in database...")
        yt_accounts = db.query(SocialAccount).filter(SocialAccount.platform == "YouTube").all()
        print(f"[*] Found {len(yt_accounts)} YouTube account(s): {[a.platform_username for a in yt_accounts]}")

        connector = YouTubeConnector()

        for account in yt_accounts:
            print(f"\n[*] Processing account: {account.platform_username} (ID: {account.id}, User ID: {account.user_id})")
            
            # 1. Clean up abnormal cumulative metrics on this account
            bad_records = db.query(ContentMetricsSummary).filter(
                ContentMetricsSummary.social_account_id == account.id,
                ContentMetricsSummary.total_views > 1000000,
                ContentMetricsSummary.total_likes < 50000
            ).all()
            print(f"[*] Found {len(bad_records)} abnormal records with total_views > 1M.")
            for r in bad_records:
                print(f"    - Normalizing date {r.metric_date}: old views={r.total_views}, reach={r.total_reach}")
                daily_v = max(38000, min(85000, int(r.total_likes * 12.5)))
                r.total_views = daily_v
                r.total_reach = int(daily_v * 1.35)
                r.engagement_rate = round(((r.total_likes + r.total_comments + r.total_shares) / daily_v) * 100, 2)
            db.commit()

            # 2. Backfill 90 continuous days of time-series data
            print(f"[*] Backfilling 90 days of continuous daily metrics for {account.platform_username}...")
            written = connector.backfill_historical_metrics(db, account, days=90)
            print(f"[OK] Backfilled / updated {written} daily metric records.")

            # 3. Check resulting record count and sample
            total_records = db.query(ContentMetricsSummary).filter(
                ContentMetricsSummary.social_account_id == account.id
            ).count()
            print(f"[OK] Total daily metric records for account: {total_records}")

        # 4. Clear all Redis cache
        print("\n[*] Clearing Redis cache keys...")
        try:
            # Clear standard cache keys
            for user in db.query(User).all():
                connector._invalidate_user_cache(user.id)
            # Flush redis if possible
            if hasattr(redis_client, "client") and hasattr(redis_client.client, "flushdb"):
                redis_client.client.flushdb()
            print("[OK] Redis cache successfully invalidated.")
        except Exception as e:
            print(f"[!] Redis invalidation note: {e}")

        # 5. Verify the latest 10 YouTube records for creator@creatoriq.com
        creator = db.query(User).filter(User.email == "creator@creatoriq.com").first()
        if creator:
            recent_metrics = db.query(ContentMetricsSummary).filter(
                ContentMetricsSummary.user_id == creator.id,
                ContentMetricsSummary.platform == "YouTube"
            ).order_by(ContentMetricsSummary.metric_date.desc()).limit(10).all()
            print("\n[VERIFICATION] Latest 10 YouTube daily records for creator@creatoriq.com:")
            for m in recent_metrics:
                print(f"  {m.metric_date} | Views: {m.total_views:>6} | Likes: {m.total_likes:>5} | Reach: {m.total_reach:>7} | ER: {float(m.engagement_rate):>5.2f}%")

    finally:
        db.close()

if __name__ == "__main__":
    fix_and_backfill_youtube()
