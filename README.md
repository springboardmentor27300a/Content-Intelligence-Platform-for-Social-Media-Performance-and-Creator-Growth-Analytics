# Creator Dashboard – CreatorIQ

**Submitted By:** Monu Kumar  
**Mentor:** Harshitha  

CreatorIQ is a full-stack, role-based **Creator Analytics, Agency Roster, PR Campaign & Monetization Dashboard** built with **React + Vite**, **Python FastAPI**, **SQLite (`users.db`)**, and **Live Social APIs** (YouTube Data API v3 + Meta Graph API).

---

## Core Features (Zero Fake Data)

### 1. Role-Based Access Control (4 Roles)
- **Creator:** Links personal social handles (and personal Instagram/Facebook access tokens) to view real-time Subscribers, Channel Views, **5-Video Live Analysis**, **Peak Reach Time**, **Best Upload Day BarChart**, **Likes vs Comments Ratio**, **Head-to-Head Video Comparator**, and **Earnings & Deals**.
- **Agency:** Tracks unlimited creator handles, compares subscribers side-by-side, and manages **Brand Deals & Deliverables** with auto-calculated commission splits.
- **Marketing Team:** Launches **PR & Influencer Campaigns**, tracks budgets, and monitors unlimited creator/brand handles live.
- **Administrator:** Manages users, roles, API plan approvals, global API keys (YouTube/X/LinkedIn/TikTok), and Live/Disconnect controls for Instagram & Facebook.

### 2. Milestones Completed (M1 – M4)
- **Milestone 1 (Week 1 & 2):** Project setup, SQLite schema, FastAPI + React/Vite architecture, PBKDF2 + JWT auth, 4-role RBAC.
- **Milestone 2 (Week 3 & 4):** Live YouTube Data API v3 integration, per-user handles & IG/FB access tokens, dynamic 7/30/90-day video charts, multi-handle tracking.
- **Milestone 3 (Week 5 & 6):** SQLite-backed Earnings & Sponsorship Deals tracker, 5-pillar revenue summary, dynamic notifications, Executive Report Summary, and 1-click CSV/PDF exports.
- **Milestone 4 (Week 7 & 8):** Automated API & workflow test suite (`backend/tests/test_milestone4.py`), responsive Tailwind UI, Docker & Docker Compose deployment, and complete documentation.

---

## Running Locally

### Backend (Port 8000)
```bash
cd backend
python3 -m uvicorn app.main:app --reload --port 8000
```

### Frontend (Port 5173)
```bash
cd frontend
npm run dev
```

---

## Running with Docker Compose
```bash
docker compose up --build
```
- Frontend: `http://localhost:5173`
- Backend API Docs: `http://127.0.0.1:8000/docs`

---

## Running Automated Tests (Milestone 4)
```bash
cd backend
python3 -m unittest discover -s tests -v
```
