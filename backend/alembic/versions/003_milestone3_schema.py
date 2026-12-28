"""003_milestone3_schema

Revision ID: 003_milestone3
Revises: 002_milestone2
Create Date: 2026-12-10 20:22:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '003_milestone3'
down_revision: Union[str, None] = '002_milestone2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    try:
        op.create_table(
            'revenue_entries',
            sa.Column('id', sa.String(length=36), nullable=False),
            sa.Column('creator_id', sa.String(length=36), nullable=False),
            sa.Column('platform', sa.String(length=50), nullable=False),
            sa.Column('source_type', sa.String(length=50), nullable=False),
            sa.Column('amount', sa.Numeric(precision=12, scale=2), nullable=False),
            sa.Column('currency', sa.String(length=10), server_default='USD', nullable=True),
            sa.Column('transaction_date', sa.Date(), nullable=False),
            sa.Column('status', sa.String(length=50), server_default='Paid', nullable=True),
            sa.Column('notes', sa.Text(), nullable=True),
            sa.Column('created_at', sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(['creator_id'], ['users.id']),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index(op.f('ix_revenue_entries_creator_id'), 'revenue_entries', ['creator_id'], unique=False)
        op.create_index(op.f('ix_revenue_entries_platform'), 'revenue_entries', ['platform'], unique=False)
        op.create_index(op.f('ix_revenue_entries_source_type'), 'revenue_entries', ['source_type'], unique=False)
        op.create_index(op.f('ix_revenue_entries_transaction_date'), 'revenue_entries', ['transaction_date'], unique=False)
    except Exception:
        pass

    try:
        op.create_table(
            'sponsorship_deals',
            sa.Column('id', sa.String(length=36), nullable=False),
            sa.Column('creator_id', sa.String(length=36), nullable=False),
            sa.Column('brand_name', sa.String(length=150), nullable=False),
            sa.Column('campaign_title', sa.String(length=200), nullable=False),
            sa.Column('platform', sa.String(length=50), nullable=False),
            sa.Column('deal_value', sa.Numeric(precision=12, scale=2), nullable=False),
            sa.Column('status', sa.String(length=50), server_default='Proposed', nullable=True),
            sa.Column('start_date', sa.Date(), nullable=True),
            sa.Column('end_date', sa.Date(), nullable=True),
            sa.Column('deliverables', sa.Text(), nullable=True),
            sa.Column('created_at', sa.DateTime(), nullable=True),
            sa.Column('updated_at', sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(['creator_id'], ['users.id']),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index(op.f('ix_sponsorship_deals_creator_id'), 'sponsorship_deals', ['creator_id'], unique=False)
    except Exception:
        pass

    try:
        op.create_table(
            'notifications',
            sa.Column('id', sa.String(length=36), nullable=False),
            sa.Column('user_id', sa.String(length=36), nullable=False),
            sa.Column('category', sa.String(length=50), nullable=False),
            sa.Column('title', sa.String(length=200), nullable=False),
            sa.Column('message', sa.Text(), nullable=False),
            sa.Column('severity', sa.String(length=30), server_default='info', nullable=True),
            sa.Column('is_read', sa.Boolean(), server_default='0', nullable=True),
            sa.Column('created_at', sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(['user_id'], ['users.id']),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index(op.f('ix_notifications_user_id'), 'notifications', ['user_id'], unique=False)
        op.create_index(op.f('ix_notifications_category'), 'notifications', ['category'], unique=False)
        op.create_index(op.f('ix_notifications_created_at'), 'notifications', ['created_at'], unique=False)
    except Exception:
        pass

    try:
        op.create_table(
            'alert_rules',
            sa.Column('id', sa.String(length=36), nullable=False),
            sa.Column('user_id', sa.String(length=36), nullable=False),
            sa.Column('metric', sa.String(length=50), nullable=False),
            sa.Column('threshold_value', sa.Numeric(precision=12, scale=2), nullable=False),
            sa.Column('condition', sa.String(length=30), server_default='above', nullable=True),
            sa.Column('is_active', sa.Boolean(), server_default='1', nullable=True),
            sa.Column('created_at', sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(['user_id'], ['users.id']),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index(op.f('ix_alert_rules_user_id'), 'alert_rules', ['user_id'], unique=False)
    except Exception:
        pass

    try:
        op.create_table(
            'report_history',
            sa.Column('id', sa.String(length=36), nullable=False),
            sa.Column('user_id', sa.String(length=36), nullable=False),
            sa.Column('report_type', sa.String(length=50), nullable=False),
            sa.Column('format', sa.String(length=20), nullable=False),
            sa.Column('platform', sa.String(length=50), server_default='All', nullable=True),
            sa.Column('date_range', sa.String(length=20), server_default='30d', nullable=True),
            sa.Column('filename', sa.String(length=255), nullable=False),
            sa.Column('created_at', sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(['user_id'], ['users.id']),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index(op.f('ix_report_history_user_id'), 'report_history', ['user_id'], unique=False)
        op.create_index(op.f('ix_report_history_created_at'), 'report_history', ['created_at'], unique=False)
    except Exception:
        pass

    try:
        op.create_table(
            'report_schedules',
            sa.Column('id', sa.String(length=36), nullable=False),
            sa.Column('user_id', sa.String(length=36), nullable=False),
            sa.Column('report_type', sa.String(length=50), nullable=False),
            sa.Column('format', sa.String(length=20), nullable=False),
            sa.Column('platform', sa.String(length=50), server_default='All', nullable=True),
            sa.Column('frequency', sa.String(length=30), nullable=False),
            sa.Column('is_enabled', sa.Boolean(), server_default='1', nullable=True),
            sa.Column('updated_at', sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(['user_id'], ['users.id']),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index(op.f('ix_report_schedules_user_id'), 'report_schedules', ['user_id'], unique=False)
    except Exception:
        pass


def downgrade() -> None:
    op.drop_table('report_schedules')
    op.drop_table('report_history')
    op.drop_table('alert_rules')
    op.drop_table('notifications')
    op.drop_table('sponsorship_deals')
    op.drop_table('revenue_entries')
