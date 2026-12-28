# CreatorIQ REST API Reference (`/api/v1`)

Base URL (Local): `http://localhost:8000/api/v1`  
Interactive OpenAPI Docs: `http://localhost:8000/api/v1/docs`  
All protected endpoints require header: `Authorization: Bearer <access_token>`

---

## 1. Health & Telemetry
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/health` | Public | Checks PostgreSQL/SQLite, MongoDB, and Redis connectivity. |

*(Every API response includes `X-Process-Time` header reporting server execution latency in seconds.)*

---

## 2. Authentication & Profile Management (`/auth`, `/users`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a new user (`Creator`, `Agency`, `Marketing Team`, `Administrator`) and return JWT tokens. |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and return `access_token`, `refresh_token`, and user profile. |
| `POST` | `/api/v1/auth/refresh` | Public | Exchange a valid `refresh_token` for a fresh access/refresh token pair. |
| `GET` | `/api/v1/auth/me` | Bearer | Return currently authenticated user and Creator/Agency profile. |
| `PUT` | `/api/v1/users/profile` | Bearer | Update user profile details, creator handle/niche, target revenue, or agency info. |

---

## 3. Creator Overview Dashboard (`/dashboard`)
| Method | Endpoint | Params | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/dashboard/overview` | `platform`, `range` (`7d`/`30d`/`90d`) | KPI cards: Followers, Views, Engagement Rate %, Estimated Revenue (synced with Revenue API), and growth deltas. |
| `GET` | `/api/v1/dashboard/engagement-trends` | `platform`, `range` | Continuous daily time-series of Views, Likes, Comments, Shares, Reach, and ER%. |
| `GET` | `/api/v1/dashboard/platform-breakdown` | `range` | Platform-level share %, followers, views, and engagement comparison. |
| `GET` | `/api/v1/dashboard/top-content` | `platform`, `limit` | Top-performing posts/videos across connected social accounts. |

---

## 4. Social Media Integrations (`/integrations`)
| Method | Endpoint | Params / Body | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/integrations/accounts` | — | List connected accounts (`YouTube`, `Instagram`, `TikTok`, `Facebook`, `X`, `LinkedIn`) and follower counts. |
| `POST` | `/api/v1/integrations/connect` | `{ platform, handle, access_token? }` | Connect account (live YouTube Data API v3 or X mock/sandbox adapters) and trigger sync. |
| `POST` | `/api/v1/integrations/{account_id}/sync` | — | Trigger immediate profile, post, demographic, and 90-day backfill sync + Redis cache purge. |
| `DELETE` | `/api/v1/integrations/{account_id}` | — | Disconnect a linked social account. |
| `GET` | `/api/v1/integrations/sync-logs` | `limit` | Audit history of sync job executions. |

---

## 5. Content Analytics (`/analytics/content`)
| Method | Endpoint | Params | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/analytics/content/overview` | `platform`, `range` | 8-metric summary: Views, Likes, Comments, Shares, Saves, Watch Time, Reach, Avg ER%. |
| `GET` | `/api/v1/analytics/content/posts` | `platform`, `post_type`, `sort_by`, `sort_order`, `page`, `limit` | Paginated, sortable post catalog from MongoDB `raw_social_posts`. |
| `GET` | `/api/v1/analytics/content/compare` | `post_ids` (comma-separated) | Side-by-side comparison of 2–4 content items. |
| `GET` | `/api/v1/analytics/content/top-performing` | `metric`, `limit` | Ranked leaderboard by `views`, `engagement_rate`, or `reach`. |
| `GET` | `/api/v1/analytics/content/trends` | `platform`, `range` | Daily content engagement velocity series. |

---

## 6. Audience Analytics (`/analytics/audience`)
| Method | Endpoint | Params | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/analytics/audience/growth` | `platform`, `range` | Follower trajectory, impressions, reach, and net new followers. |
| `GET` | `/api/v1/analytics/audience/demographics` | `platform` | Age brackets, gender split, top countries/cities, and device breakdown. |
| `GET` | `/api/v1/analytics/audience/active-hours` | `platform` | 7×24 day-hour activity intensity matrix for optimal posting. |

---

## 7. Growth & Trend Analysis (`/analytics/growth`)
| Method | Endpoint | Params | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/analytics/growth/trends` | `platform` | Niche topic momentum scores, growth rates, and content angle tips. |
| `GET` | `/api/v1/analytics/growth/hashtags` | `platform` | Top hashtags ranked by usage, average reach, and engagement lift %. |
| `GET` | `/api/v1/analytics/growth/forecast` | `metric`, `horizon_days` (`7`–`60`) | Linear regression follower/reach forecast with ±95% confidence bands. |

---

## 8. Revenue & Sponsorships (`/revenue`)
| Method | Endpoint | Params / Body | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/revenue/overview` | `platform`, `range` | Total earnings, recurring ad/sub revenue, pipeline value, avg deal size, source & platform splits. |
| `GET` | `/api/v1/revenue/trends` | `platform`, `range` | Daily multi-source revenue time-series. |
| `GET` | `/api/v1/revenue/entries` | `platform`, `source_type`, `limit` | List logged earnings entries. |
| `POST` | `/api/v1/revenue/entries` | `RevenueEntryCreate` | Record new earning across 5 sources and invalidate caches. |
| `GET` | `/api/v1/revenue/sponsorships` | `platform`, `status` | List sponsorship & brand collaboration deals. |
| `POST` | `/api/v1/revenue/sponsorships` | `SponsorshipDealCreate` | Create new sponsorship deal. |
| `PUT` | `/api/v1/revenue/sponsorships/{id}` | `SponsorshipDealUpdate` | Update deal fields or pipeline status (`Proposed` → `Active` → `Completed` → `Paid`). |
| `DELETE` | `/api/v1/revenue/sponsorships/{id}` | — | Delete sponsorship deal. |
| `GET` | `/api/v1/revenue/insights` | `platform`, `range` | RPM, CPM, top-earning channel/source, and sponsorship conversion rate. |

---

## 9. Notifications & KPI Threshold Alerts (`/notifications`)
| Method | Endpoint | Params / Body | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/notifications/` | `category`, `limit` | List notifications + `unread_count`. |
| `PUT` | `/api/v1/notifications/{id}/read` | — | Mark single alert as read. |
| `PUT` | `/api/v1/notifications/read-all` | — | Mark all user notifications read. |
| `GET` | `/api/v1/notifications/rules` | — | List active KPI alert rules. |
| `POST` | `/api/v1/notifications/rules` | `{ metric, threshold_value, condition, is_active }` | Create & immediately evaluate a custom KPI alert rule. |
| `DELETE` | `/api/v1/notifications/rules/{id}` | — | Remove an alert rule. |
| `POST` | `/api/v1/notifications/evaluate` | — | Trigger KPI threshold evaluation immediately. |

---

## 10. Reports & Export Center (`/reports`)
| Method | Endpoint | Params / Body | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/reports/types` | — | Supported report types, platforms, ranges, and export formats. |
| `POST` | `/api/v1/reports/generate` | `{ report_type, format, platform, date_range }` | Generate & stream downloadable PDF or Excel (`.xlsx`) report and record history. |
| `GET` | `/api/v1/reports/history` | — | List past generated reports. |
| `GET` | `/api/v1/reports/history/{id}/download` | — | Re-download an existing report from history. |
| `GET` | `/api/v1/reports/schedule` | — | Get saved scheduled reporting preferences. |
| `POST` | `/api/v1/reports/schedule` | `{ report_type, format, platform, frequency, is_enabled }` | Save weekly or monthly automated report schedule. |

---

## 11. Role-Protected Governance (`/agency`, `/admin`)
| Method | Endpoint | Required Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/agency/creators` | `Agency`, `Administrator` | Multi-creator roster and portfolio reach summary. |
| `GET` | `/api/v1/admin/system-stats` | `Administrator` | Global user counts, role distribution, and cluster telemetry. |
