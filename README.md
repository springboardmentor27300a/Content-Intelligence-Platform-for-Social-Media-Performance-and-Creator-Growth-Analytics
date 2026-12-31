# CreatorIQ — Week 1 Frontend

## Requirements
- Node.js 18 or newer
- VS Code

## Run locally
1. Extract this ZIP.
2. Open the extracted `creatoriq-week1-light` folder in VS Code.
3. Open Terminal → New Terminal.
4. Run `npm install`.
5. Run `npm run dev`.
6. Open the localhost URL printed by Vite (usually http://localhost:5173).

## Week 1 scope
- Login and registration UI with role selector
- Creator dashboard overview
- Sidebar navigation
- Four KPI cards
- Follower growth line chart
- Audience distribution donut chart
- Top-performing content table

The UI uses sample data. Login is a frontend demonstration only; no real authentication or backend is connected yet. Other navigation destinations are placeholders for later milestones.

## Demo account behaviour
- Create an account with your name, email, password (minimum 6 characters), and role.
- After successful registration, the form returns to sign-in.
- Sign in using the same email and password; the dashboard displays the registered name and role.
- Demo account data is stored in browser localStorage. This is for frontend demonstration only, not secure production authentication.


## Week 2 additions
- Content Analytics page with platform/date filters, comparison chart, and metrics table.
- Audience Analytics page with age, gender, location, and active-hours visualizations.
- Sidebar navigation now opens the Content and Audience pages.
- Added a minimal FastAPI backend starter in `backend/`.

### Run the frontend
```bash
npm install
npm run dev
```

### Run the FastAPI starter (optional)
Open a second terminal:
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload
```
API health check: `http://127.0.0.1:8000/api/health`

**Important:** Analytics figures are illustrative demo data. Social-media APIs, database persistence,
secure server-side authentication, and live analytics are not connected yet. The browser-local
registration prototype from Week 1 is for demonstration only and must not be used with real passwords.
