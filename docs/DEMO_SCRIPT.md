# Demonstration script (about 10 minutes)

Preparation: start the backend and frontend (README quick start) or open the Docker deployment with `SEED_DEMO_DATA=true`. Sign in as **creator@creatoriq.local / Creator123!**.

| Min | Show | Say / point out |
|---|---|---|
| 0:00 | Sign-in, **Overview** | Four roles; JWT login. Live KPIs with change vs previous period, recent alerts, bell with unread count |
| 1:30 | **Social accounts** | Five platforms connected in **demo mode**; API availability table shows what real APIs provide; click Sync all, show sync history. State clearly that live connectors are untested with real accounts |
| 3:00 | **Content analytics** | Engagement over time, by platform and content type, top and lowest posts (filter by platform) |
| 4:00 | **Audience insights**, **Growth & trends** | Demographics, active hours; follower growth, weekly views trend, platform comparison |
| 5:30 | **Revenue** | SAMPLE banner, monthly stacked trend, yearly view, by source and platform. Add a real entry live and show the totals change and a new notification |
| 7:00 | **Sponsorships**, **KPI monitoring** | Deal received / pending / outstanding; set a revenue target and show progress |
| 8:00 | **Notifications** | Alert rules, thresholds, "Check now" |
| 8:45 | **Reports & export** | Generate revenue report, download PDF and Excel, open them: real figures and the sample-data note |
| 9:30 | Phone-width view (browser dev tools, 390 px) and `/docs` | Responsive layout; interactive API documentation, `/api/health` |
| 10:00 | Wrap-up | 72 tests on SQLite and PostgreSQL, Docker/nginx/CI files; limitations: demo social data, not deployed to a cloud, no email alerts |

Other roles: sign in as **marketing@creatoriq.local / Marketing123!** and show that adding revenue is refused (read-only); **admin@creatoriq.local / Admin123!** for the admin API.
