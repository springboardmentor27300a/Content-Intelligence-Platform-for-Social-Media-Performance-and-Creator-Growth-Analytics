# CreatorIQ — Milestone 1

A compact CreatorIQ workspace for creators, agencies, and marketing teams. It uses React, FastAPI, PostgreSQL, SQLAlchemy, and Pydantic. Alembic is deferred; the demo creates its account and profile tables on launch.

## Milestone 1 features

- Account registration and sign-in with hashed passwords and JWT access tokens
- Role selection at registration for creator, agency, and marketing accounts; administrators are assigned by an existing admin
- Separate creator, agency, marketing, and administrator dashboards, each focused on its role
- Administrator workspace overview with current account counts, role distribution, and recent members
- Role-specific creator, agency, and marketing profiles
- Creator content performance, audience, and publishing schedule
- Agency portfolio, partnership, and deliverable views
- Marketing campaign, channel, and budget views
- Administrator role management and member removal
- Persistent light and dark appearance modes
- Responsive dashboards; creator, agency, and marketing analytics use clearly labeled illustrative sample metrics

## Run it

1. Start Docker Desktop, then start this project's PostgreSQL database from the project folder: `docker compose up -d db`. It uses port `5433` on your computer to avoid clashing with a local PostgreSQL installation on `5432`.
2. In a terminal, install and start the API:

   ```bash
   cd backend
   python -m venv .venv
   ./.venv/Scripts/python.exe -m pip install -r requirements.txt
   ./.venv/Scripts/python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000
   ```

3. In another terminal, start the frontend:

   ```bash
   cd frontend
   npm install
   npm run dev -- --host 127.0.0.1
   ```

4. Open `http://localhost:5173`.

The API connects to the demo database on port `5433` by default. If you want to use an existing PostgreSQL server instead, set `DATABASE_URL` in the same terminal before starting Uvicorn. For pgAdmin, the Docker database connection is host `localhost`, port `5433`, database `creatoriq`, user `creatoriq`, password `creatoriq`.

If startup still reports `password authentication failed`, stop Uvicorn and check that the same terminal is not overriding `DATABASE_URL` with the old `localhost:5432` connection. You can explicitly set the demo connection before restarting:

```bash
export DATABASE_URL='postgresql+psycopg://creatoriq:creatoriq@localhost:5433/creatoriq'
```

The local demo seeds these accounts on first launch:

| Name | Role | Email | Password |
|---|---|---|---|
| Joyita Mukherjee | Creator | `joyita@creatoriq.demo` | `CreatorIQ1!` |
| Admin User | Administrator | `admin@creatoriq.demo` | `CreatorIQ1!` |

These credentials and the development secret are for a local presentation only. Set `DATABASE_URL` and a strong `SECRET_KEY` before any shared or deployed use. The demo stores an access token in browser local storage.

## Simple architecture

```mermaid
flowchart LR
  Browser[React dashboard] -->|JSON + bearer token| API[FastAPI]
  API --> Auth[JWT and role checks]
  API --> DB[(PostgreSQL)]
  DB --> Data[Users and role-specific profiles]
  API --> Demo[Illustrative sample analytics for creator, agency, and marketing]
  DB --> Admin[Administrator account summary]
  API --> Admin
  Data --> Browser
  Demo --> Browser
  Admin --> Browser
```

The administrator overview is calculated from the current users in PostgreSQL. Other role dashboards use illustrative metrics until social platform connections are implemented.

## Terminal 1:
docker compose up -d db
docker compose ps

cd backend
./.venv/Scripts/python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000

## Terminal 2:
cd frontend
npm run dev -- --host 127.0.0.1