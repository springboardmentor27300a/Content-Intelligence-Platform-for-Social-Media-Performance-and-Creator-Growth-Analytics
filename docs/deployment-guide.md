# CreatorIQ Production Deployment Guide (AWS & Azure)

This guide covers deploying **CreatorIQ** using `docker-compose.prod.yml` across **AWS** and **Microsoft Azure**, including environment security, TLS/HTTPS termination, and managed vs. containerized database options.

---

## 1. Pre-Deployment Checklist

1. Copy `.env.example` to `.env` on your server and set production values:
   - `SECRET_KEY`: Generate a strong random 64-byte hex key (`openssl rand -hex 32`).
   - `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`: Non-default database credentials.
   - `CORS_ORIGINS`: Set to your production HTTPS domain (e.g., `https://creatoriq.example.com`).
   - `YOUTUBE_API_KEY`: Optional YouTube Data API v3 key (or keep blank for sandbox mode).
   - `X_ADAPTER_MODE=mock` & `X_BEARER_TOKEN=mock_x_token` (or configure `live` with paid X API v2 credentials).
2. Confirm `.env` is **not** committed to Git (`.gitignore` excludes `.env`, `backend/.env`, `frontend/.env`).

---

## 2. Option A: Deploy on AWS (EC2 + Docker Compose + HTTPS)

### Step 1: Provision Infrastructure
1. Launch an **Ubuntu 24.04 LTS EC2** instance (`t3.medium` or larger, 30 GB GP3 EBS).
2. Configure Security Group inbound rules:
   - `22` (SSH — restricted to your IP)
   - `80` (HTTP — public, redirected to HTTPS)
   - `443` (HTTPS — public)
3. *(Optional Managed DBs)*: Provision **Amazon RDS for PostgreSQL 15**, **MongoDB Atlas** (or EC2 container), and **Amazon ElastiCache Redis 7**, then point `DATABASE_URL`, `MONGODB_URL`, and `REDIS_URL` in `.env` to those endpoints.

### Step 2: Install Docker & Launch Stack
```bash
sudo apt-get update && sudo apt-get install -y docker.io docker-compose-plugin nginx certbot python3-certbot-nginx
sudo usermod -aG docker $USER && newgrp docker

git clone <your-repo-url> /opt/creatoriq
cd /opt/creatoriq
cp .env.example .env
# Edit .env with production secrets
nano .env

docker compose -f docker-compose.prod.yml up -d --build
```

### Step 3: Enable HTTPS with Let's Encrypt
1. Point your DNS `A` record to the EC2 Elastic IP.
2. Either terminate TLS on an **AWS Application Load Balancer (ACM Certificate)** forwarding to port `80` of `creatoriq-nginx-prod`, or bind `creatoriq-nginx-prod` to `127.0.0.1:8080:80` and run host Nginx + Certbot:
```bash
sudo certbot --nginx -d creatoriq.example.com
```
3. Verify health:
```bash
curl -f https://creatoriq.example.com/api/v1/health
```

---

## 3. Option B: Deploy on Microsoft Azure

### Deployment Path 1: Azure VM (Fastest Full-Stack Docker Compose)
1. Provision an **Azure Ubuntu 24.04 VM** (`Standard_B2ms` or `Standard_D2s_v3`).
2. Open NSG inbound ports `22`, `80`, `443`.
3. Follow the exact Docker Compose + Certbot steps above.
4. *(Optional Managed Services)*: Use **Azure Database for PostgreSQL Flexible Server**, **Azure Cosmos DB for MongoDB**, and **Azure Cache for Redis**, updating `.env` connection strings accordingly.

### Deployment Path 2: Azure Container Apps / Azure App Service
1. Push container images to **Azure Container Registry (ACR)**:
   ```bash
   az acr login --name <your_acr_name>
   docker build -t <your_acr_name>.azurecr.io/creatoriq-backend:latest ./backend
   docker build --build-arg VITE_API_URL=https://<your-api-domain>/api/v1 -t <your_acr_name>.azurecr.io/creatoriq-frontend:latest ./frontend
   docker push <your_acr_name>.azurecr.io/creatoriq-backend:latest
   docker push <your_acr_name>.azurecr.io/creatoriq-frontend:latest
   ```
2. Deploy `creatoriq-backend`, `creatoriq-celery-worker`, `creatoriq-celery-beat`, and `creatoriq-frontend` into an **Azure Container Apps Environment** with managed PostgreSQL, MongoDB Atlas, and Azure Cache for Redis secrets injected via Container App environment variables.

---

## 4. Operations & Verification Commands

```bash
# Inspect service health
docker compose -f docker-compose.prod.yml ps

# Tail backend or Celery logs
docker compose -f docker-compose.prod.yml logs -f backend celery_worker celery_beat

# Run database migrations & seed manually
docker compose -f docker-compose.prod.yml exec backend python -m alembic upgrade head
docker compose -f docker-compose.prod.yml exec backend python scripts/seed_data.py
```
