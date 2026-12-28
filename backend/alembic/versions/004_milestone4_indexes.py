"""004_milestone4_indexes

Revision ID: 004_milestone4
Revises: 003_milestone3
Create Date: 2026-12-25 19:53:00.000000

"""
from typing import Sequence, Union
from alembic import op

revision: str = '004_milestone4'
down_revision: Union[str, None] = '003_milestone3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    index_specs = [
        ("ix_metrics_user_platform_date", "content_metrics_summary", ["user_id", "platform", "metric_date"]),
        ("ix_social_accounts_user_platform", "social_accounts", ["user_id", "platform"]),
        ("ix_revenue_entries_creator_date", "revenue_entries", ["creator_id", "transaction_date"]),
        ("ix_revenue_entries_status", "revenue_entries", ["status"]),
        ("ix_sponsorship_deals_creator_status", "sponsorship_deals", ["creator_id", "status"]),
        ("ix_notifications_user_read", "notifications", ["user_id", "is_read"]),
    ]
    for idx_name, table_name, cols in index_specs:
        try:
            op.create_index(idx_name, table_name, cols, unique=False)
        except Exception:
            pass


def downgrade() -> None:
    index_specs = [
        ("ix_notifications_user_read", "notifications"),
        ("ix_sponsorship_deals_creator_status", "sponsorship_deals"),
        ("ix_revenue_entries_status", "revenue_entries"),
        ("ix_revenue_entries_creator_date", "revenue_entries"),
        ("ix_social_accounts_user_platform", "social_accounts"),
        ("ix_metrics_user_platform_date", "content_metrics_summary"),
    ]
    for idx_name, table_name in index_specs:
        try:
            op.drop_index(idx_name, table_name=table_name)
        except Exception:
            pass
