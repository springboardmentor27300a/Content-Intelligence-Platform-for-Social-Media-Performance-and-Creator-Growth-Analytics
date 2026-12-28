"""001_initial_schema

Revision ID: 001_initial
Revises: 
Create Date: 2026-11-16 20:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '001_initial'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

def upgrade() -> None:
    # 1. roles table
    op.create_table(
        'roles',
        sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True, nullable=False),
        sa.Column('name', sa.String(length=50), nullable=False),
        sa.Column('description', sa.String(length=255), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_roles_id'), 'roles', ['id'], unique=False)
    op.create_index(op.f('ix_roles_name'), 'roles', ['name'], unique=True)

    # 2. users table
    op.create_table(
        'users',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('email', sa.String(length=255), nullable=False),
        sa.Column('hashed_password', sa.String(length=255), nullable=False),
        sa.Column('full_name', sa.String(length=150), nullable=False),
        sa.Column('role_id', sa.Integer(), nullable=False),
        sa.Column('is_active', sa.Boolean(), default=True),
        sa.Column('is_verified', sa.Boolean(), default=False),
        sa.Column('created_at', sa.DateTime(), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['role_id'], ['roles.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_users_email'), 'users', ['email'], unique=True)

    # 3. creator_profiles table
    op.create_table(
        'creator_profiles',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('user_id', sa.String(length=36), nullable=False),
        sa.Column('handle', sa.String(length=100), nullable=True),
        sa.Column('bio', sa.Text(), nullable=True),
        sa.Column('niche', sa.String(length=100), nullable=True),
        sa.Column('primary_platform', sa.String(length=50), nullable=True),
        sa.Column('target_monthly_revenue', sa.Numeric(precision=12, scale=2), default=0.00),
        sa.Column('website_url', sa.String(length=255), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id')
    )
    op.create_index(op.f('ix_creator_profiles_handle'), 'creator_profiles', ['handle'], unique=False)

    # 4. agency_profiles table
    op.create_table(
        'agency_profiles',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('user_id', sa.String(length=36), nullable=False),
        sa.Column('agency_name', sa.String(length=200), nullable=False),
        sa.Column('company_registration', sa.String(length=100), nullable=True),
        sa.Column('managed_creators_count', sa.Integer(), default=0),
        sa.Column('contact_phone', sa.String(length=50), nullable=True),
        sa.Column('updated_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('user_id')
    )

    # 5. social_accounts table
    op.create_table(
        'social_accounts',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('user_id', sa.String(length=36), nullable=False),
        sa.Column('platform', sa.String(length=50), nullable=False),
        sa.Column('platform_user_id', sa.String(length=150), nullable=False),
        sa.Column('platform_username', sa.String(length=150), nullable=False),
        sa.Column('profile_avatar_url', sa.Text(), nullable=True),
        sa.Column('access_token_enc', sa.Text(), nullable=True),
        sa.Column('refresh_token_enc', sa.Text(), nullable=True),
        sa.Column('token_expires_at', sa.DateTime(), nullable=True),
        sa.Column('is_connected', sa.Boolean(), default=True),
        sa.Column('connected_at', sa.DateTime(), nullable=True),
        sa.Column('last_synced_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_social_accounts_user_id'), 'social_accounts', ['user_id'], unique=False)

    # 6. content_metrics_summary table
    op.create_table(
        'content_metrics_summary',
        sa.Column('id', sa.String(length=36), nullable=False),
        sa.Column('user_id', sa.String(length=36), nullable=False),
        sa.Column('social_account_id', sa.String(length=36), nullable=True),
        sa.Column('platform', sa.String(length=50), nullable=False),
        sa.Column('metric_date', sa.Date(), nullable=False),
        sa.Column('followers_count', sa.BigInteger(), default=0),
        sa.Column('total_views', sa.BigInteger(), default=0),
        sa.Column('total_likes', sa.BigInteger(), default=0),
        sa.Column('total_comments', sa.BigInteger(), default=0),
        sa.Column('total_shares', sa.BigInteger(), default=0),
        sa.Column('total_reach', sa.BigInteger(), default=0),
        sa.Column('engagement_rate', sa.Numeric(precision=5, scale=2), default=0.00),
        sa.Column('estimated_revenue', sa.Numeric(precision=12, scale=2), default=0.00),
        sa.Column('recorded_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['social_account_id'], ['social_accounts.id'], ),
        sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_content_metrics_summary_metric_date'), 'content_metrics_summary', ['metric_date'], unique=False)
    op.create_index(op.f('ix_content_metrics_summary_platform'), 'content_metrics_summary', ['platform'], unique=False)
    op.create_index(op.f('ix_content_metrics_summary_user_id'), 'content_metrics_summary', ['user_id'], unique=False)


def downgrade() -> None:
    op.drop_table('content_metrics_summary')
    op.drop_table('social_accounts')
    op.drop_table('agency_profiles')
    op.drop_table('creator_profiles')
    op.drop_table('users')
    op.drop_table('roles')
