# CreatorIQ Final Live Demonstration Checklist

Follow this step-by-step script during the final project presentation to showcase every CreatorIQ module end-to-end.

---

## Pre-Demo Startup (2 Minutes Before Demo)
1. Start backend & frontend in VS Code (`Ctrl + Shift + B` $\rightarrow$ **Start Full Stack**) or via Docker:
   - Frontend: `http://localhost:5173`
   - Backend Swagger UI: `http://localhost:8000/api/v1/docs`
   - Health Endpoint: `http://localhost:8000/api/v1/health`
2. Confirm `/api/v1/health` returns `200 healthy` and X/Twitter startup log displays:
   `X/Twitter service initialized with MOCK/SANDBOX adapter (no live HTTP calls).`

---

## Live Walkthrough Script

### Step 1: Login & Role-Based Access Control (RBAC)
1. Open `http://localhost:5173/login` — highlight the **White & Sky-Blue Glassmorphism** UI.
2. Sign in with a registered **Creator** account (or register a new account via `/register`) and click **Sign In to Dashboard**.
3. *(Optional RBAC proof)*: Show that a `Creator` account's sidebar hides **Agency Roster** and **System Governance**, while an **Administrator** account unlocks `/admin` telemetry.

### Step 2: Creator Overview Dashboard (`/dashboard`)
1. Point out the 4 KPI Stat Cards (`Total Followers`, `Total Views`, `Avg. Engagement Rate`, `Estimated Revenue` synced live from `/api/v1/revenue/overview`).
2. Switch **Platform** filter in the top navbar between `All Platforms`, `YouTube`, and `X (Twitter)`, and switch **Range** (`7d`, `30d`, `90d`).
3. Hover over the **Engagement & Reach Velocity** area chart, **Channel Audience Share** donut, and **Platform Performance Comparison** bar chart to demonstrate frosted white glass tooltips.

### Step 3: Live YouTube Data API v3 & Mock X Sync (`/integrations`)
1. Open **Social Integrations** (`/integrations`).
2. Click **Sync Now** on **YouTube** (`@GoogleDevelopers`) to show live YouTube Data API v3 telemetry updating channel subscribers, uploads, and engagement rates.
3. Click **Sync Now** on **X (Twitter)** (`@creatoriq_demo`) to demonstrate instant mock/sandbox synchronization with zero paid API calls or `401`/`402` errors, reflected immediately in **Recent Synchronization Job Logs**.

### Step 4: Content, Audience & Growth Analytics
1. Open **Content Analytics** (`/content-analytics`): check/uncheck 2–4 posts in the catalog to demonstrate live **Side-by-Side Content Comparison**.
2. Open **Audience Analytics** (`/audience`): highlight Follower Growth vs. Impressions, Age/Gender/Geo/Device breakdowns, and the **7×24 Active Engagement Heatmap**.
3. Open **Growth & Trends** (`/growth-trends`): toggle `Followers` vs. `Total Reach` and `+14d` / `+30d` / `+45d` horizons on the regression forecast chart, and copy a top-performing hashtag.

### Step 5: Revenue & Sponsorship Pipeline (`/revenue`)
1. Open **Revenue & Deals** (`/revenue`): showcase all 5 revenue pillars (`Sponsorships`, `Ad Revenue`, `Affiliate Marketing`, `Brand Collaborations`, `Subscription Revenue`) and RPM/CPM monetization insights.
2. Click **New Sponsorship Deal** or change a deal status (`Proposed` $\rightarrow$ `Active` $\rightarrow$ `Paid`) in the pipeline table.
3. Click **Add Earning**, log a new payout, and verify **Estimated Revenue** updates across both `/revenue` and `/dashboard`.

### Step 6: Notifications & KPI Threshold Alerts (`/notifications` + Navbar Bell)
1. Click the **Notification Bell** in the top navbar to inspect unread alerts in the frosted dropdown.
2. Navigate to **Alerts & Rules** (`/notifications`), filter by `Performance` / `Revenue`, create a custom KPI threshold rule, and click **Evaluate Rules Now**.

### Step 7: PDF & Excel Export Center (`/reports`)
1. Open **Reports & Export** (`/reports`).
2. Select **Revenue & Sponsorship Monetization Report**, choose **PDF**, and click **Generate & Download PDF Report**; open the downloaded `.pdf` to show styled CreatorIQ branding, KPI strip, and telemetry table.
3. Switch format to **Excel**, download the `.xlsx` workbook, and show the **Recent Exports History** table + **Scheduled Reports** toggle.

### Step 8: Database & API Verification
1. Open `http://localhost:8000/api/v1/docs` to show auto-generated OpenAPI documentation across all modules.
2. Show `docs/performance-report.md` and `python -m pytest -v` passing all automated tests.
