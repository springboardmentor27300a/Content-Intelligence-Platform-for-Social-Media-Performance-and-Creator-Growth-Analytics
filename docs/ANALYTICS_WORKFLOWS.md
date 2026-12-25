# Analytics and User Workflows

## A. Authentication workflow
1. User opens CreatorIQ.
2. New user selects Register, enters name, email, password and role.
3. Backend validates the role and email uniqueness.
4. Password is hashed and the user record is stored.
5. User signs in; backend validates credentials and issues a JWT.
6. Frontend stores the token locally and attaches it to protected API requests.
7. User signs out; frontend clears the local token.

## B. Creator dashboard workflow
1. Authenticated creator opens Overview.
2. Frontend requests `/api/auth/me`, `/api/dashboard/summary` and
   `/api/dashboard/content-performance`.
3. Backend identifies the user from the JWT.
4. Backend returns summary metrics and the user's stored content metric records.
5. Frontend renders KPI cards, trend visualizations and a top-content table.

## C. Authorization workflow
- All dashboard endpoints require a valid JWT.
- `/api/admin/users` requires the `Administrator` role.
- The API rejects unauthenticated requests with HTTP 401 and unauthorized roles with HTTP 403.

## D. Analytics data flow
Social platform connectors (future milestone) → data collection/ingestion → validation and
transformation → analytics storage → aggregation/API → dashboard charts and reports.

For Milestone 1, the ingestion/API connector stage is represented as a future integration point;
seeded sample content metrics are used to demonstrate the dashboard and chart components.
