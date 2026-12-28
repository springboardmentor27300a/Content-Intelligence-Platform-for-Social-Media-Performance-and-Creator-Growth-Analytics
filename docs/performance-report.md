# CreatorIQ Performance Benchmark Report

- **Generated At:** 2026-12-25 14:26:53 UTC
- **Target Base URL:** `http://127.0.0.1:8000/api/v1`
- **Middleware Telemetry:** `X-Process-Time` header active on all API responses

## 1. API Response Time & Redis Cache Speedup

| Endpoint | Status | Cold (1st Call) | Warm Cache Avg | Overall Avg | P95 / Max |
| :--- | :---: | :---: | :---: | :---: | :---: |
| `GET /health` | 200 | 18.61 ms | 5.34 ms (3.5x) | 7.55 ms | 18.61 ms |
| `GET /dashboard/overview (30d)` | 200 | 33.7 ms | 5.22 ms (6.5x) | 9.97 ms | 33.7 ms |
| `GET /dashboard/engagement-trends (30d)` | 200 | 16.88 ms | 5.76 ms (2.9x) | 7.62 ms | 16.88 ms |
| `GET /dashboard/platform-breakdown (30d)` | 200 | 11.51 ms | 5.38 ms (2.1x) | 6.4 ms | 11.51 ms |
| `GET /analytics/content/overview (30d)` | 200 | 28.81 ms | 5.66 ms (5.1x) | 9.52 ms | 28.81 ms |
| `GET /analytics/audience/growth (30d)` | 200 | 15.36 ms | 5.29 ms (2.9x) | 6.97 ms | 15.36 ms |
| `GET /analytics/growth/forecast (14d)` | 200 | 15.64 ms | 6.64 ms (2.4x) | 8.14 ms | 15.64 ms |
| `GET /revenue/overview (30d)` | 200 | 24.81 ms | 5.34 ms (4.6x) | 8.58 ms | 24.81 ms |
| `GET /notifications/` | 200 | 28.71 ms | 8.57 ms (3.4x) | 11.92 ms | 28.71 ms |

## 2. Export Generation Latency (PDF & Excel)

| Export Type | Status | Avg Latency | Min Latency | Max Latency |
| :--- | :---: | :---: | :---: | :---: |
| `POST /reports/generate` (PDF via ReportLab) | 200 | 26.5 ms | 19.86 ms | 39.56 ms |
| `POST /reports/generate` (Excel `.xlsx` via OpenPyXL) | 200 | 46.97 ms | 45.25 ms | 48.93 ms |

## 3. Concurrent Stability Check

- **Total Parallel Requests:** 20 (10 concurrent workers)
- **Success Rate:** 20/20 HTTP 200 OK
- **Total Wall Time:** 5607.52 ms
- **Mean Per-Request Latency Under Load:** 2695.95 ms

## 4. Database & Caching Optimizations Applied

- **Composite Relational Indexes (`004_milestone4_indexes`):** Added indexes on `(user_id, platform, metric_date)`, `(user_id, platform)`, `(creator_id, transaction_date)`, `(creator_id, status)`, and `(user_id, is_read)`.
- **Redis Query Caching (TTL 300s):** Enabled across Dashboard Overview, Engagement Trends, Platform Breakdown, Content Overview, Audience Growth, Growth Forecasting, and Revenue Overview with automatic invalidation upon social sync or revenue mutation.
