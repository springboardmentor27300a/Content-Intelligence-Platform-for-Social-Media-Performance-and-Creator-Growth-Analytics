# CreatorIQ — Project Objectives and Milestone 1 Scope

## 1. Project objective
Build a creator analytics dashboard that helps content creators track social media performance,
audience engagement, content growth and monetization insights through a centralized platform.

The platform is intended for creators, influencers, agencies and digital marketing teams. The
long-term brief includes analytics visualization, content performance, audience insights,
engagement monitoring, revenue analytics and social media integration.

## 2. Milestone 1 objective (Week 1 & 2)
Establish the project foundation and a working creator dashboard prototype.

### Deliverables
1. Define project objectives and analytics workflows.
2. Design dashboard architecture and database schema.
3. Create UI wireframes and dashboard workflow planning.
4. Set up React frontend and FastAPI backend.
5. Implement authentication and role-based access.
6. Build creator dashboard UI.
7. Develop analytics visualization components.

## 3. User roles
| Role | Intended responsibility |
|---|---|
| Creator | View own creator profile and performance dashboard |
| Agency | Manage/oversee creator accounts in an agency context |
| Marketing Team | Review campaign and creator performance |
| Administrator | Manage platform users and access |

The Milestone 1 application provides role selection and JWT-protected sign-in. The administrator
user-list endpoint is restricted to the Administrator role. Fine-grained agency and marketing
workflows are planned for later milestones.

## 4. In-scope vs later scope
**Milestone 1:** application skeleton, authentication, role model, database foundation, dashboard
shell, KPI cards, charts, sample content table and design documentation.

**Later milestones:** live social network API integrations, real audience demographics, revenue
and sponsorship tracking, notifications, exportable reports, deployment and full testing.

## 5. Assumptions and limitations
- Dashboard chart series are illustrative sample data.
- The seeded creator account has sample content metrics for demonstration.
- No social platform API is connected in this milestone.
- Local development uses SQLite by default; PostgreSQL can be configured through `DATABASE_URL`.
- A production-ready deployment and full OAuth integration are outside this milestone.
