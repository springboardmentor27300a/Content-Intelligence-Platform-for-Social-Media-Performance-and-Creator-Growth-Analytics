"""Composite indexes for the most common analytics queries (idempotent; works on SQLite and PostgreSQL)."""
from sqlalchemy import text

INDEXES = [
    ("ix_posts_user_published", "platform_posts", "user_id, published_at"),
    ("ix_posts_user_platform_published", "platform_posts", "user_id, platform, published_at"),
    ("ix_revenue_user_earned", "revenue_entries", "user_id, earned_on"),
    ("ix_revenue_user_status", "revenue_entries", "user_id, status"),
    ("ix_daily_account_day", "account_daily_metrics", "account_id, day"),
    ("ix_notifications_user_read", "notifications", "user_id, is_read, created_at"),
    ("ix_synclogs_user_id", "sync_logs", "user_id, id"),
]


def ensure_indexes(engine) -> int:
    with engine.begin() as conn:
        for name, table, cols in INDEXES:
            conn.execute(text(f"CREATE INDEX IF NOT EXISTS {name} ON {table} ({cols})"))
    return len(INDEXES)
