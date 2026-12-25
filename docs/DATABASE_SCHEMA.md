# Database Schema — Milestone 1

## Entity relationship
```mermaid
erDiagram
  USERS ||--o{ CONTENT_METRICS : owns
  USERS {
    int id PK
    string full_name
    string email UK
    string hashed_password
    string role
    datetime created_at
  }
  CONTENT_METRICS {
    int id PK
    int user_id FK
    string content_title
    string platform
    int views
    int likes
    int comments
    int shares
    int reach
    float engagement_rate
    datetime recorded_at
  }
```

## Table: users
| Column | Type | Rule | Purpose |
|---|---|---|---|
| id | Integer | Primary key | User identifier |
| full_name | String(120) | Required | Display name |
| email | String(255) | Unique, indexed | Login identity |
| hashed_password | String(255) | Required | Password hash; never store plaintext |
| role | String(30) | Required | Creator, Agency, Marketing Team, Administrator |
| created_at | DateTime | Default UTC | Account creation time |

## Table: content_metrics
| Column | Type | Rule | Purpose |
|---|---|---|---|
| id | Integer | Primary key | Metric record identifier |
| user_id | Integer | Foreign key to users.id | Owner |
| content_title | String(200) | Required | Post/video title |
| platform | String(40) | Required | Social platform |
| views, likes, comments, shares, reach | Integer | Default 0 | Performance measures |
| engagement_rate | Float | Default 0 | Engagement percentage |
| recorded_at | DateTime | Default UTC | Record timestamp |

## Notes
The initial schema is intentionally small and supports authentication and the first creator dashboard.
Audience demographics, follower history, revenue, sponsorships, campaign records and platform
credentials should be introduced with their corresponding later milestones and access controls.

## Tables added in Milestones 2-4 (created automatically at start-up)
- **Milestone 2:** `social_accounts`, `platform_posts`, `account_daily_metrics`, `audience_profiles`, `sync_logs`.
- **Milestone 3:** `sponsorship_deals`, `revenue_entries` (amounts in USD, `is_sample` flag), `notifications` (unique per user and `dedupe_key`), `alert_rules`, `kpi_targets`, `report_records`.
- **Milestone 4 indexes:** `ix_posts_user_published`, `ix_posts_user_platform_published`, `ix_revenue_user_earned`, `ix_revenue_user_status`, `ix_daily_account_day`, `ix_notifications_user_read`, `ix_synclogs_user_id` (created idempotently at start-up).
