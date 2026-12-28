# CreatorIQ: Architecture & Schema Specification

## 1. System Architecture Overview

CreatorIQ follows a decoupled, service-oriented full-stack architecture designed for high availability, analytical performance, and schema adaptability.

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Layer (Presentation)"]
        Browser["React 18 SPA (Vite + Tailwind CSS + Recharts)"]
    end

    subgraph Gateway ["API & Application Gateway"]
        CORS["FastAPI ASGI Server (Uvicorn / Gunicorn)"]
        AuthMiddleware["JWT & OAuth2 RBAC Middleware"]
        Router["API v1 Endpoints (/auth, /dashboard, /users, /health)"]
    end

    subgraph CoreServices ["Core Services Layer"]
        AuthService["Auth & Profile Service (bcrypt/passlib)"]
        AnalyticsService["Analytics & Aggregation Engine"]
        IngestionService["Ingestion & Normalization Service"]
    end

    subgraph AsyncWorker ["Asynchronous Processing"]
        CeleryWorker["Celery Worker Pool (Background Tasks)"]
        CeleryBeat["Celery Beat (Periodic Ingestion Trigger)"]
    end

    subgraph StorageLayer ["Polyglot Storage & Caching Layer"]
        PG[("PostgreSQL\n(Relational: Users, Roles, Profiles,\nSocialAccounts, MetricSummaries)")]
        Mongo[("MongoDB\n(Raw JSON: Posts, Media Payloads,\nDemographics Snapshots)")]
        RedisClient[("Redis\n(Cache Store & Celery Message Broker)")]
    end

    Browser <-->|HTTPS / REST API (JWT)| CORS
    CORS --> AuthMiddleware
    AuthMiddleware --> Router
    Router --> AuthService
    Router --> AnalyticsService
    Router --> IngestionService

    IngestionService -.->|Dispatch Tasks| RedisClient
    CeleryBeat -.->|Schedule Ingestion| RedisClient
    RedisClient --> CeleryWorker
    CeleryWorker --> Mongo
    CeleryWorker --> PG

    AnalyticsService <-->|Cache Hit/Miss| RedisClient
    AnalyticsService --> PG
    AnalyticsService --> Mongo
    AuthService --> PG
```

### Architectural Key Attributes:
1. **Separation of Concerns**: Relational integrity and financial/user metrics are maintained in PostgreSQL; unstructured, dynamic API payloads with arbitrary nested properties are persisted in MongoDB.
2. **Predictable Query Latency**: High-frequency dashboard overview endpoints are served through Redis caching with smart invalidation upon data ingestion completion.
3. **Stateless Scalability**: The FastAPI backend remains entirely stateless; session identity is carried via digitally signed cryptographically verified JWT tokens.

---

## 2. PostgreSQL Relational Entity-Relationship (ER) Schema

```mermaid
erDiagram
    ROLES ||--o{ USERS : assigned_to
    USERS ||--o| CREATOR_PROFILES : has_one
    USERS ||--o| AGENCY_PROFILES : has_one
    USERS ||--o{ SOCIAL_ACCOUNTS : connects
    USERS ||--o{ CONTENT_METRICS_SUMMARY : owns
    SOCIAL_ACCOUNTS ||--o{ CONTENT_METRICS_SUMMARY : records

    ROLES {
        int id PK
        string name UK "Creator | Agency | Marketing Team | Administrator"
        string description
        datetime created_at
    }

    USERS {
        uuid id PK
        string email UK
        string hashed_password
        string full_name
        int role_id FK
        boolean is_active
        boolean is_verified
        datetime created_at
        datetime updated_at
    }

    CREATOR_PROFILES {
        uuid id PK
        uuid user_id FK,UK
        string handle
        string bio
        string niche "Tech, Lifestyle, Gaming, etc."
        string primary_platform "YouTube, Instagram, etc."
        decimal target_monthly_revenue
        string website_url
        datetime updated_at
    }

    AGENCY_PROFILES {
        uuid id PK
        uuid user_id FK,UK
        string agency_name
        string company_registration
        int managed_creators_count
        string contact_phone
        datetime updated_at
    }

    SOCIAL_ACCOUNTS {
        uuid id PK
        uuid user_id FK
        string platform "YouTube, Instagram, TikTok, X, LinkedIn"
        string platform_user_id
        string platform_username
        string profile_avatar_url
        string access_token_enc
        string refresh_token_enc
        datetime token_expires_at
        boolean is_connected
        datetime connected_at
        datetime last_synced_at
    }

    CONTENT_METRICS_SUMMARY {
        uuid id PK
        uuid user_id FK
        uuid social_account_id FK
        string platform
        date metric_date
        bigint followers_count
        bigint total_views
        bigint total_likes
        bigint total_comments
        bigint total_shares
        bigint total_reach
        decimal engagement_rate "Percentage (e.g. 4.85%)"
        decimal estimated_revenue "USD Currency"
        datetime recorded_at
    }
```

### Table Definitions & Field Constraints

#### 1. `roles`
- `id` (INTEGER, Primary Key, Auto-increment)
- `name` (VARCHAR(50), Unique, Not Null): `Creator`, `Agency`, `Marketing Team`, `Administrator`
- `description` (VARCHAR(255))
- `created_at` (TIMESTAMP WITH TIME ZONE, Default NOW())

#### 2. `users`
- `id` (UUID, Primary Key, Default `gen_random_uuid()`)
- `email` (VARCHAR(255), Unique, Indexed, Not Null)
- `hashed_password` (VARCHAR(255), Not Null)
- `full_name` (VARCHAR(150), Not Null)
- `role_id` (INTEGER, Foreign Key referencing `roles.id`, Not Null)
- `is_active` (BOOLEAN, Default True)
- `is_verified` (BOOLEAN, Default False)
- `created_at` (TIMESTAMP WITH TIME ZONE, Default NOW())
- `updated_at` (TIMESTAMP WITH TIME ZONE, Default NOW())

#### 3. `creator_profiles`
- `id` (UUID, Primary Key, Default `gen_random_uuid()`)
- `user_id` (UUID, Foreign Key referencing `users.id`, Unique, Not Null)
- `handle` (VARCHAR(100), Indexed)
- `bio` (TEXT)
- `niche` (VARCHAR(100))
- `primary_platform` (VARCHAR(50))
- `target_monthly_revenue` (NUMERIC(12, 2), Default 0.00)
- `website_url` (VARCHAR(255))
- `updated_at` (TIMESTAMP WITH TIME ZONE, Default NOW())

#### 4. `agency_profiles`
- `id` (UUID, Primary Key, Default `gen_random_uuid()`)
- `user_id` (UUID, Foreign Key referencing `users.id`, Unique, Not Null)
- `agency_name` (VARCHAR(200), Not Null)
- `company_registration` (VARCHAR(100))
- `managed_creators_count` (INTEGER, Default 0)
- `contact_phone` (VARCHAR(50))
- `updated_at` (TIMESTAMP WITH TIME ZONE, Default NOW())

#### 5. `social_accounts`
- `id` (UUID, Primary Key, Default `gen_random_uuid()`)
- `user_id` (UUID, Foreign Key referencing `users.id`, Not Null)
- `platform` (VARCHAR(50), Not Null): Enum values: `YouTube`, `Instagram`, `TikTok`, `X`, `LinkedIn`
- `platform_user_id` (VARCHAR(150), Not Null)
- `platform_username` (VARCHAR(150), Not Null)
- `profile_avatar_url` (TEXT)
- `access_token_enc` (TEXT, Encrypted)
- `refresh_token_enc` (TEXT, Encrypted)
- `token_expires_at` (TIMESTAMP WITH TIME ZONE)
- `is_connected` (BOOLEAN, Default True)
- `connected_at` (TIMESTAMP WITH TIME ZONE, Default NOW())
- `last_synced_at` (TIMESTAMP WITH TIME ZONE)

#### 6. `content_metrics_summary`
- `id` (UUID, Primary Key, Default `gen_random_uuid()`)
- `user_id` (UUID, Foreign Key referencing `users.id`, Not Null, Indexed)
- `social_account_id` (UUID, Foreign Key referencing `social_accounts.id`, Nullable)
- `platform` (VARCHAR(50), Not Null, Indexed)
- `metric_date` (DATE, Not Null, Indexed)
- `followers_count` (BIGINT, Default 0)
- `total_views` (BIGINT, Default 0)
- `total_likes` (BIGINT, Default 0)
- `total_comments` (BIGINT, Default 0)
- `total_shares` (BIGINT, Default 0)
- `total_reach` (BIGINT, Default 0)
- `engagement_rate` (NUMERIC(5, 2), Default 0.00)
- `estimated_revenue` (NUMERIC(12, 2), Default 0.00)
- `recorded_at` (TIMESTAMP WITH TIME ZONE, Default NOW())

---

## 3. MongoDB Secondary Document Collections

MongoDB stores raw payloads from social media APIs, allowing dynamic evolution as third-party APIs update their responses without requiring SQL migrations.

### Collection 1: `raw_social_posts`
Stores individual post-level metrics, captions, media links, and raw API responses.

```json
{
  "_id": "ObjectId('672b1234a9b8c7d6e5f41001')",
  "user_id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "social_account_id": "4bb95f64-5717-4562-b3fc-2c963f66afa7",
  "platform": "YouTube",
  "external_post_id": "dQw4w9WgXcQ",
  "title": "Mastering Full-Stack System Design in 2026",
  "post_type": "video",
  "url": "https://youtube.com/watch?v=dQw4w9WgXcQ",
  "thumbnail_url": "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&auto=format&fit=crop&q=60",
  "published_at": "2026-11-10T14:30:00Z",
  "metrics": {
    "views": 482500,
    "likes": 32100,
    "comments": 1420,
    "shares": 5230,
    "engagement_rate": 8.03,
    "watch_time_hours": 38200.5,
    "retention_rate_pct": 68.4
  },
  "tags": ["system-design", "fastapi", "react", "fullstack"],
  "raw_api_payload": {
    "kind": "youtube#video",
    "etag": "ab12cd34ef56",
    "snippet": { ... }
  },
  "ingested_at": "2026-11-15T08:00:00Z"
}
```

### Collection 2: `audience_demographics_snapshots`
Stores audience distribution data including age groups, gender ratios, geographical locations, and active engagement hours.

```json
{
  "_id": "ObjectId('672b1234a9b8c7d6e5f41002')",
  "user_id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",
  "platform": "Instagram",
  "snapshot_date": "2026-11-15",
  "gender_distribution": {
    "female": 54.2,
    "male": 42.8,
    "other": 3.0
  },
  "age_distribution": {
    "13-17": 4.1,
    "18-24": 38.5,
    "25-34": 42.2,
    "35-44": 11.0,
    "45+": 4.2
  },
  "top_countries": [
    { "country_code": "US", "percentage": 38.2 },
    { "country_code": "IN", "percentage": 22.4 },
    { "country_code": "UK", "percentage": 14.1 },
    { "country_code": "DE", "percentage": 7.5 },
    { "country_code": "CA", "percentage": 6.8 }
  ],
  "peak_activity_hours_utc": [14, 15, 18, 19, 20],
  "created_at": "2026-11-15T09:15:00Z"
}
```

---

## 4. Redis Caching & Message Broker Strategy

1. **Dashboard Cache Invalidation**:
   - Cache Key Format: `creatoriq:cache:dashboard:{endpoint}:{user_id}:{filters_hash}`
   - Time To Live (TTL): 300 seconds (5 minutes) for overview KPIs; 600 seconds (10 minutes) for engagement trends.
2. **Celery Worker Broker**:
   - Celery Queue: `celery` using Redis DB 0 (`redis://redis:6379/0`).
   - Results Backend: Redis DB 1 (`redis://redis:6379/1`).
