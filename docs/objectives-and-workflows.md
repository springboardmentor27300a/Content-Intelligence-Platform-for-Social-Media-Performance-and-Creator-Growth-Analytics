# CreatorIQ: Objectives & Core Analytics Workflows

## 1. Project Overview & Objectives
**CreatorIQ** is a full-stack, enterprise-grade multi-platform creator analytics and content performance intelligence dashboard. The modern creator economy spans diverse platforms—YouTube, Instagram, TikTok, X (formerly Twitter), and LinkedIn—each with distinct metric definitions, APIs, and audience dynamics.

### Core Objectives:
1. **Unified Cross-Platform Intelligence**: Aggregate and normalize diverse engagement, audience, and revenue metrics across YouTube, Instagram, TikTok, X, and LinkedIn into a single unified analytics pane.
2. **Actionable Content Performance Insights**: Provide creators and agencies with granular, post-level performance indicators, virality scores, and engagement trends.
3. **Multi-Role & Agency Enablement**: Support tiered user roles (`Creator`, `Agency`, `Marketing Team`, `Administrator`) with custom access boundaries, multi-creator roster management, and agency aggregation.
4. **Hybrid Polyglot Data Architecture**:
   - **PostgreSQL**: Robust relational storage for users, roles, authentication, profile metadata, social account OAuth linkages, and aggregated metric summaries.
   - **MongoDB**: Schema-flexible document storage for raw API payloads, platform-specific metadata, varied post formats (Reels, Shorts, Tweets, Carousels), and demographic snapshots.
   - **Redis**: High-speed caching for real-time dashboard KPIs, rate limiting, and message brokering for asynchronous background ingestion workers via Celery.
5. **Real-Time Visualization & Responsive UX**: Modern, reactive frontend built with React, Vite, Tailwind CSS, and Recharts, offering responsive charts, dark/light styling, and role-adaptive dashboards.

---

## 2. Supported User Roles & Permissions Matrix

CreatorIQ employs strict Role-Based Access Control (RBAC) enforced at both the API gateway/dependency layer and the UI component layer.

| User Role | Target Persona | Primary Responsibilities & Permissions |
|---|---|---|
| **Creator** | Solo influencers, content creators, vloggers, thought leaders | - Connect own social platform accounts (YouTube, IG, TikTok, X, LinkedIn)<br>- View personal KPI overview, audience trends, and top content<br>- Filter personal metrics across platforms and date windows (7d, 30d, 90d)<br>- Manage personal profile, niche tags, and monetization settings |
| **Agency** | Talent management agencies, influencer networks | - View multi-creator roster and aggregate portfolio KPIs<br>- Drill down into individual managed creator analytics<br>- Export performance summaries for brand deals and talent benchmarking<br>- Manage client account links and agency branding |
| **Marketing Team** | Brand marketing teams, campaign strategists, PR | - Analyze cross-creator campaign engagement metrics<br>- Track brand hashtag/mention reach and engagement benchmark ratios<br>- Evaluate audience demographic overlaps and top-performing creative assets |
| **Administrator** | System admins, DevOps, platform managers | - Full system governance and audit logs<br>- System health monitoring (PostgreSQL, MongoDB, Redis, Worker queues)<br>- User and role management, account verification, and API quota monitoring |

---

## 3. Core Analytics Workflows

### Workflow 1: Authentication & Role-Based Onboarding
```mermaid
sequenceDiagram
    autonumber
    actor User as User / Creator
    participant FE as React Frontend (Vite)
    participant AuthAPI as FastAPI Auth Service
    participant PG as PostgreSQL (Users & Profiles)
    
    User->>FE: Fill Registration Form (Email, Password, Name, Role)
    FE->>AuthAPI: POST /api/v1/auth/register
    AuthAPI->>AuthAPI: Validate payload & Hash password (bcrypt)
    AuthAPI->>PG: Insert User & Role-Specific Profile (CreatorProfile / AgencyProfile)
    PG-->>AuthAPI: User record created
    AuthAPI-->>FE: HTTP 201 (User created successfully)
    
    User->>FE: Submit Login Credentials
    FE->>AuthAPI: POST /api/v1/auth/login
    AuthAPI->>PG: Verify user credentials & active status
    AuthAPI->>AuthAPI: Generate JWT Access & Refresh Tokens
    AuthAPI-->>FE: Return Tokens + User Role + Profile Summary
    FE->>FE: Store JWT in secure memory / storage & initialize Auth State
    FE->>User: Route to Role-Specific Dashboard (/dashboard)
```

### Workflow 2: Platform Connection & OAuth Linkage
```mermaid
sequenceDiagram
    autonumber
    actor Creator as Creator
    participant FE as React Frontend
    participant API as FastAPI Backend
    participant PG as PostgreSQL (SocialAccounts)
    participant Ext as Social Platform API (YouTube / IG / etc.)

    Creator->>FE: Click "Connect YouTube / Instagram / TikTok"
    FE->>API: GET /api/v1/platforms/oauth/authorize?platform=youtube
    API-->>FE: Return OAuth redirect URL with secure state token
    FE->>Ext: Redirect creator to Social Platform OAuth consent screen
    Creator->>Ext: Approve permissions (Read profile & analytics)
    Ext-->>FE: Redirect back with Auth Code & state
    FE->>API: POST /api/v1/platforms/oauth/callback (code, state)
    API->>Ext: Exchange code for Access & Refresh Tokens
    Ext-->>API: Return access_token, refresh_token, platform_user_id
    API->>PG: Persist encrypted tokens in `social_accounts` table
    API-->>FE: Return connection status (Connected & Active)
```

### Workflow 3: Asynchronous Data Ingestion & Storage Pipeline
```mermaid
flowchart LR
    Schedule([Celery Beat / Cron Trigger]) --> Worker[Celery Ingestion Worker]
    Worker --> ExtAPI[External Social APIs\nYouTube / IG / TikTok / X]
    ExtAPI -->|Raw Payloads| Mongo[(MongoDB\nraw_social_posts\naudience_snapshots)]
    Worker --> Normalizer[Data Normalization Engine]
    Normalizer -->|Aggregated KPIs & Trends| PG[(PostgreSQL\ncontent_metrics_summary)]
    Normalizer -->|Invalidate & Warm Cache| Redis[(Redis Cache)]
```

### Workflow 4: Dashboard KPI & Visualization Serving
```mermaid
sequenceDiagram
    autonumber
    actor User as User
    participant FE as React Frontend (Recharts)
    participant DashAPI as FastAPI Dashboard API
    participant Cache as Redis Cache
    participant PG as PostgreSQL
    participant Mongo as MongoDB

    User->>FE: Navigate to Creator Overview (Platform="All", Range="30d")
    FE->>DashAPI: GET /api/v1/dashboard/overview (Bearer JWT)
    DashAPI->>DashAPI: Verify JWT & extract user_id & role
    DashAPI->>Cache: Check cached overview: `cache:dashboard:overview:{user_id}:{range}`
    alt Cache Hit
        Cache-->>DashAPI: Return cached KPI payload
    else Cache Miss
        DashAPI->>PG: Query ContentMetricsSummary & Aggregate Follower Counts
        DashAPI->>Cache: Set cache with 300s TTL
    end
    DashAPI-->>FE: Return Overview KPIs (Followers, Views, Eng. Rate, Revenue)
    
    FE->>DashAPI: GET /api/v1/dashboard/engagement-trends?platform=All&range=30d
    FE->>DashAPI: GET /api/v1/dashboard/platform-breakdown
    FE->>DashAPI: GET /api/v1/dashboard/top-content?limit=5
    DashAPI->>PG: Fetch normalized trend & breakdown records
    DashAPI->>Mongo: Fetch rich post snippets & thumbnail links
    DashAPI-->>FE: Return structured JSON payloads
    FE->>User: Render interactive Recharts (Area, Bar, Donut) & Sortable Table
```
