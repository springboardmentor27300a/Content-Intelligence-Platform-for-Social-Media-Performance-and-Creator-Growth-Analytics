CREATOR DASHBOARD — OFFLINE RUN GUIDE (NO INTERNET REQUIRED)
==============================================================

1. QUICK ONE-COMMAND LAUNCH (VS Code / Mac Terminal)
----------------------------------------------------
Unzip the folder anywhere on your Mac (e.g., Desktop or Documents), open Terminal inside the `infosys 2nd` folder, and run:

    ./start.sh

This automatically starts both:
- Backend (FastAPI + SQLite): http://127.0.0.1:8000
- Frontend (React + Vite):    http://localhost:5173
and opens http://localhost:5173 in your browser.


2. MANUAL LAUNCH (Two Terminals in VS Code)
-------------------------------------------
Terminal 1 (Backend):
    cd backend
    python3 -m uvicorn app.main:app --reload --port 8000

Terminal 2 (Frontend):
    cd frontend
    npm run dev


3. INCLUDED DOCUMENTATION & PRESENTATION (`docs/` folder)
---------------------------------------------------------
- Creator_Dashboard_Presentation.pptx      (5-slide PowerPoint presentation)
- Creator_Dashboard_Presentation.pdf       (5-slide PDF version)
- Creator_Dashboard_Explanation_Guide.pdf  (7-page guide with screenshots & explanation text)


4. DATABASE & ZERO EXTERNAL DEPENDENCIES
----------------------------------------
- Database (`backend/users.db`) is included locally with SQLite persistence.
- `frontend/node_modules/` is already included, so NO `npm install` or internet is required.
- All render-blocking external font links were removed so pages load instantaneously offline.
