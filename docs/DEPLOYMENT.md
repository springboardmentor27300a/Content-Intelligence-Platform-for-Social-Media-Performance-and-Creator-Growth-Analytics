# Deployment guide

> **Verification status.** The production configuration (`APP_ENV=production`, PostgreSQL 16, the real `frontend/nginx.conf` serving the built frontend and proxying `/api`) was run and tested locally. The **Docker images and `docker-compose.yml` were not built or run** in the authoring environment (no Docker daemon), and **nothing has been deployed to AWS or Azure**. Treat the commands below as a tested-configuration, untested-packaging starting point.

## 1. Architecture
```
Browser --> nginx (frontend container, port 80)
              |-- /            static React build (SPA fallback to index.html)
              |-- /assets/     long-lived cache
              |-- /api, /docs  --> FastAPI backend container (port 8000) --> PostgreSQL
```
The browser only talks to nginx (same origin), so the frontend is built with `VITE_API_URL=/api`.

## 2. Docker Compose (any VM or server with Docker)
1. `cp .env.docker.example .env`
2. Set `POSTGRES_PASSWORD`; set `SECRET_KEY` (`python -c "import secrets; print(secrets.token_urlsafe(48))"`); set `CORS_ORIGINS` to the public URL (e.g. `https://creatoriq.example.com`).
3. Choose data mode: production (`SEED_DEMO_DATA=false`, set `BOOTSTRAP_ADMIN_EMAIL` and a 12+ character `BOOTSTRAP_ADMIN_PASSWORD`) or demo (`SEED_DEMO_DATA=true`).
4. `docker compose up --build -d`, then `docker compose ps` (all healthy) and open `http://<host>:8080`.
5. Logs: `docker compose logs -f backend`. Backup: `docker compose exec db pg_dump -U creatoriq creatoriq > backup.sql`.

Put a TLS terminator (cloud load balancer, Caddy, or nginx with certificates) in front for HTTPS. Do not expose PostgreSQL publicly.
Keep the backend at one worker/container replica per start-up cycle: start-up creates tables and indexes. To scale, run additional backend replicas after the first one is healthy.

## 3. AWS (suggested)
- **Database:** Amazon RDS for PostgreSQL 16 (private subnet). `DATABASE_URL=postgresql+psycopg://USER:PASS@RDS_ENDPOINT:5432/creatoriq`.
- **Images:** `aws ecr create-repository --repository-name creatoriq-backend` (and `creatoriq-frontend`); `docker build`, `docker tag`, `docker push` after `aws ecr get-login-password | docker login ...`.
- **Run:** Amazon ECS on Fargate with two services behind an Application Load Balancer: frontend (port 80, health check `/`) and backend (port 8000, health check `/api/health`). Route `/api/*` and `/docs` to the backend target group and everything else to the frontend (and then the nginx `proxy_pass` host should point at the backend service DNS name, or skip proxying in nginx and rely on ALB path rules). Alternative: one EC2 instance running Docker Compose with RDS.
- **Secrets:** store `SECRET_KEY`, DB password and API tokens in AWS Secrets Manager or SSM Parameter Store and inject as task environment variables.
- **TLS/DNS:** ACM certificate on the ALB; Route 53 record.

## 4. Azure (suggested)
- **Database:** Azure Database for PostgreSQL Flexible Server (private access). Same `DATABASE_URL` format.
- **Images:** Azure Container Registry (`az acr build --registry <acr> --image creatoriq-backend:1 ./backend`, same for the frontend).
- **Run:** Azure Container Apps (two apps; backend internal ingress on port 8000, frontend external ingress on port 80) or App Service for Containers. Backend health probe: `/api/health`.
- **Secrets:** Container Apps secrets or Key Vault references for `SECRET_KEY`, DB password, API tokens.
- **TLS/DNS:** managed certificate and custom domain on the frontend app.
- In nginx, change `proxy_pass http://backend:8000` to the backend app's internal FQDN if the service name differs.

## 5. CI (GitHub Actions)
`.github/workflows/ci.yml` runs the test suite on SQLite and PostgreSQL, builds the frontend, and builds both Docker images. It was not executed (no GitHub repository in the authoring environment). Add a deploy job (push images to ECR/ACR, update the service) once cloud credentials exist.

## 6. Production checklist
- [ ] Strong `SECRET_KEY`, `APP_ENV=production`, `SEED_DEMO_DATA=false`
- [ ] First administrator created; default demo passwords not in use
- [ ] HTTPS enabled; database not publicly reachable; backups scheduled
- [ ] `CORS_ORIGINS` set to the real site URL
- [ ] Social API credentials supplied only if live data is wanted; test each connector with a real account first
- [ ] Monitor `/api/health`; review backend logs
