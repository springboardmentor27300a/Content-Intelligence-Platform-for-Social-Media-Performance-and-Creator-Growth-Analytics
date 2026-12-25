# Milestone 1 Test Checklist

Use this checklist after starting the API and frontend.

| ID | Test | Expected result | Status |
|---|---|---|---|
| T01 | Open `GET /` | API running message | To verify locally |
| T02 | Open `/docs` | FastAPI Swagger documentation loads | To verify locally |
| T03 | Login with demo creator account | JWT token returned | To verify locally |
| T04 | Call `/api/auth/me` with token | Current user profile returned | To verify locally |
| T05 | Open frontend without token | Redirects to login | To verify locally |
| T06 | Sign in through frontend | Creator dashboard appears | To verify locally |
| T07 | Check KPI cards and charts | Sample values and charts render | To verify locally |
| T08 | Call dashboard endpoint without token | HTTP 401 | To verify locally |
| T09 | Call `/api/admin/users` as Creator | HTTP 403 | To verify locally |
| T10 | Call `/api/admin/users` as Administrator | User list returned | To verify locally |
| T11 | Register with an existing email | HTTP 409 | To verify locally |
| T12 | Resize browser to mobile width | Dashboard layout adapts | To verify locally |

## Manual verification commands
```bash
# API health
curl http://127.0.0.1:8000/

# Register (example)
curl -X POST http://127.0.0.1:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"full_name":"Test Creator","email":"test@example.com","password":"TestPass123!","role":"Creator"}'
```

## Evidence to capture for mentor review
1. VS Code project tree showing `frontend`, `backend` and `docs`.
2. FastAPI `/docs` page.
3. Login screen.
4. Creator dashboard showing KPI cards and charts.
5. Registration screen / role selection.
6. Swagger response for `/api/auth/me`.
7. A 403 response when a Creator tries the administrator-only endpoint.

Do not mark a test as passed until it has been run in your own environment.
