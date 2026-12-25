# CreatorIQ — High-Level Architecture

```mermaid
flowchart TB
  U[Creator / Agency / Marketing / Admin] --> UI[React + Vite Dashboard]
  UI -->|HTTPS in production / HTTP local| API[FastAPI REST API]
  UI -->|JWT Bearer token| API
  API --> AUTH[Authentication & RBAC]
  API --> ORM[SQLAlchemy data access]
  ORM --> DB[(Relational Database)]
  API --> AGG[Dashboard aggregation endpoints]
  AGG --> UI
  SOCIAL[YouTube / Instagram / TikTok / Facebook / X / LinkedIn APIs]
  SOCIAL -. planned ingestion in later milestone .-> ING[Validation and ingestion pipeline]
  ING -. planned .-> DB
```

## Component responsibilities
- **React frontend:** registration/login, protected creator workspace, KPI cards, charts and content table.
- **FastAPI backend:** REST endpoints, request validation, JWT authentication and role checks.
- **SQLAlchemy:** database model and query layer.
- **Relational database:** user identities and content performance metrics.
- **External platform APIs:** planned integrations; not active in Milestone 1.

## Technology choices from the project brief
- Backend: Python, FastAPI, SQLAlchemy, Pydantic.
- Frontend: JavaScript, React.js, Tailwind CSS in the project brief; this starter uses custom CSS
  for the initial UI styling.
- Visualization: Recharts.
- Database target: PostgreSQL primary, MongoDB secondary, Redis cache.
- Authentication: JWT (OAuth2/API integrations can be added later).
- Development: VS Code, Git and GitHub.

## Local prototype implementation
SQLite is the default local database to reduce setup friction. Set `DATABASE_URL` to a PostgreSQL
SQLAlchemy URL and install the matching PostgreSQL driver to use PostgreSQL. MongoDB and Redis
are architectural future components, not implemented in this milestone.
