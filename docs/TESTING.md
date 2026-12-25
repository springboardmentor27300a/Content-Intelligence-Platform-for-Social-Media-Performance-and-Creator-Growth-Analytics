# Testing and validation

## Test plan
| Area | Method | Where |
|---|---|---|
| Authentication, roles, access control | Automated API tests: missing/garbage/expired/forged tokens, wrong passwords, role matrix for all four roles, registration cannot create administrators | `tests/test_milestone4.py` |
| Milestone 2 features | Seeded data, analytics endpoints, connect/sync/disconnect, live-mode with mocked HTTP, failure handling | `tests/test_milestone2.py` |
| Milestone 3 features | Revenue CRUD and validation, sponsorships, trends, alerts and de-duplication, KPIs and targets, report content, PDF/Excel files contain real values | `tests/test_milestone3.py` |
| End-to-end workflow | register, sign in, connect 3 platforms, sync, analytics, revenue and deal, KPI target, alerts, 8 report exports | `test_full_creator_workflow` |
| Input safety | SQL-injection-style inputs, HTML in text fields, invalid dates/amounts/enums | `tests/test_milestone4.py` |
| Concurrency | 60 parallel dashboard reads; 15 parallel revenue writes; found and fixed a race when default alert rules were created concurrently | `tests/test_milestone4.py` |
| Operations | `/api/health`, security headers, gzip, DB indexes, CORS parsing, production-secret enforcement, bootstrap administrator, complete requirements file | `tests/test_milestone4.py` |
| Database portability | Entire suite run on SQLite and PostgreSQL 16 | `TEST_DATABASE_URL` |
| UI | Headless Chromium: sign in and open all 10 screens at 1400, 820 and 390 px wide, check for JavaScript errors and horizontal overflow; download PDF and Excel from the Reports screen; production build served by real nginx | manual script, results below |
| Performance | In-process latency and concurrency benchmark | `scripts/benchmark.py` |

## Results (release build)
- **72 automated tests passed** on SQLite and on PostgreSQL 16. Statement coverage **95%** (1,624 statements, 79 not covered).
- **UI:** all 10 screens loaded without JavaScript errors at desktop, tablet and phone widths. Horizontal overflow was found on Revenue (tablet and phone) and Notifications (phone) and fixed; re-test shows 0 px overflow on every screen at every width.
- **Production stack (local):** nginx served the SPA and deep links, proxied `/api` and `/docs`, gzip and immutable asset caching worked; with demo seeding off, demo logins were rejected and the bootstrap administrator could sign in; a fresh account worked through the browser with no errors.

## Defects found and fixed during Milestone 4
| Defect | Fix |
|---|---|
| Earlier packages shipped an incomplete `backend/requirements.txt` (the correct file was in `backend/app/`): `httpx` and the `bcrypt` pin were missing, so a clean install could fail at start-up or at login | Correct root requirements file; regression test |
| Concurrent first requests could crash while creating default alert rules (unique-constraint race) | Race-safe creation; concurrency test |
| Revenue (tablet/phone) and Notifications (phone) layouts overflowed horizontally | CSS fixes; re-tested |

## Performance benchmark
Method: `python scripts/benchmark.py` runs each endpoint 30 times in-process (no network) for the demo creator (about 190 posts, 14 months of sample revenue). Latency is server processing time only and depends on the machine and data size.

| Endpoint | SQLite p50 / p95 (ms) | PostgreSQL 16 p50 / p95 (ms) |
|---|---|---|
| Dashboard summary | 2.0 / 2.1 | 2.8 / 3.0 |
| Engagement analytics | 4.4 / 4.8 | 5.5 / 5.8 |
| Audience analytics | 6.9 / 7.8 | 9.0 / 9.2 |
| Growth (90 days) | 7.2 / 7.5 | 8.2 / 8.3 |
| Trends (60 days) | 7.6 / 8.0 | 9.2 / 9.4 |
| Revenue summary | 5.4 / 5.7 | 7.7 / 8.4 |
| Revenue trends | 3.7 / 3.8 | 5.2 / 5.3 |
| KPIs | 8.0 / 8.9 | 11.9 / 13.2 |
| Notifications | 2.0 / 2.2 | 3.0 / 3.2 |
| PDF report (revenue) | 31.1 / 31.5 | 35.9 / 38.2 |
| Excel report (engagement) | 17.5 / 18.5 | 19.9 / 20.4 |
| 100 requests, 20 threads | 100 OK, 161 req/s | 100 OK, 80 req/s |

Frontend: the previous single JavaScript bundle was 727 KB (207 KB gzipped). It is now split: the sign-in screen loads about 242 KB (82 KB gzipped), the charting library (458 KB, 121 KB gzipped) loads when the first chart page opens, and each screen is a separate 3-9 KB chunk loaded on demand.

## Not tested
Real social platform APIs; real AWS/Azure deployment; Docker image builds; GitHub Actions execution; browsers other than Chromium; load beyond the figures above; data volumes far larger than the demo data.
