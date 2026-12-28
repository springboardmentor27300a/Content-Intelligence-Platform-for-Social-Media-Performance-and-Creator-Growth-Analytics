"""002_milestone2_schema

Revision ID: 002_milestone2
Revises: 001_initial
Create Date: 2026-11-27 17:15:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '002_milestone2'
down_revision: Union[str, None] = '001_initial'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # 1. Add columns to social_accounts
    try:
        op.add_column('social_accounts', sa.Column('sync_status', sa.String(length=50), server_default='idle', nullable=True))
    except Exception:
        pass

    # 2. Add columns to content_metrics_summary
    try:
        op.add_column('content_metrics_summary', sa.Column('total_saves', sa.BigInteger(), server_default='0', nullable=True))
        op.add_column('content_metrics_summary', sa.Column('watch_time_hours', sa.Numeric(precision=10, scale=2), server_default='0.00', nullable=True))
    except Exception:
        pass

    # 3. Create sync_job_logs table
    try:
        op.create_table(
            'sync_job_logs',
            sa.Column('id', sa.String(length=36), nullable=False),
            sa.Column('user_id', sa.String(length=36), nullable=False),
            sa.Column('social_account_id', sa.String(length=36), nullable=False),
            sa.Column('platform', sa.String(length=50), nullable=False),
            sa.Column('status', sa.String(length=50), server_default='pending', nullable=True),
            sa.Column('items_synced', sa.Integer(), server_default='0', nullable=True),
            sa.Column('error_message', sa.Text(), nullable=True),
            sa.Column('started_at', sa.DateTime(), nullable=True),
            sa.Column('completed_at', sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(['social_account_id'], ['social_accounts.id'], ),
            sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index(op.f('ix_sync_job_logs_social_account_id'), 'sync_job_logs', ['social_account_id'], unique=False)
        op.create_index(op.f('ix_sync_job_logs_user_id'), 'sync_job_logs', ['user_id'], unique=False)
    except Exception:
        pass

def downgrade() -> None:
    op.drop_table('sync_job_logs')
    try:
        op.drop_column('content_metrics_summary', 'watch_time_hours')
        op.drop_column('content_metrics_summary', 'total_saves')
    except Exception:
        pass
    try:
        op.drop_column('social_accounts', 'sync_status')
    except Exception:
        pass
