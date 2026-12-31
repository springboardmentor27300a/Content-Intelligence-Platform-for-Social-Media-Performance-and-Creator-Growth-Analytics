from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.db.session import Base, engine
from app import models  # register all SQLAlchemy models before create_all
from app.routers import auth, dashboard, profile, admin, analytics, monetization, workspace

Base.metadata.create_all(bind=engine)
# Add the newer optional channel summary fields to existing PostgreSQL installs.
# IF NOT EXISTS keeps this safe to run on every local development startup.
from sqlalchemy import text
with engine.begin() as connection:
    connection.execute(text("ALTER TABLE social_connections ADD COLUMN IF NOT EXISTS channel_subscribers INTEGER DEFAULT 0"))
    connection.execute(text("ALTER TABLE social_connections ADD COLUMN IF NOT EXISTS channel_total_views INTEGER DEFAULT 0"))
    connection.execute(text("ALTER TABLE social_connections ADD COLUMN IF NOT EXISTS channel_video_count INTEGER DEFAULT 0"))
    connection.execute(text("ALTER TABLE social_connections ADD COLUMN IF NOT EXISTS followers_count INTEGER DEFAULT 0"))
    connection.execute(text("ALTER TABLE social_connections ADD COLUMN IF NOT EXISTS account_views_count INTEGER DEFAULT 0"))
    connection.execute(text("ALTER TABLE social_connections ADD COLUMN IF NOT EXISTS media_count INTEGER DEFAULT 0"))
    connection.execute(text("ALTER TABLE social_connections ADD COLUMN IF NOT EXISTS followers_available BOOLEAN DEFAULT TRUE"))
    connection.execute(text("ALTER TABLE audience_segments ADD COLUMN IF NOT EXISTS audience_value FLOAT"))
    connection.execute(text("ALTER TABLE audience_segments ADD COLUMN IF NOT EXISTS metric_unit VARCHAR(20) DEFAULT 'people'"))
    connection.execute(text("ALTER TABLE audience_activity ADD COLUMN IF NOT EXISTS metric_unit VARCHAR(20) DEFAULT 'people'"))
    # Per-record availability flags distinguish a real zero from a metric the API did not return.
    for column in ("shares_available", "saves_available", "impressions_available", "reach_available", "unique_viewers_available", "watch_time_available"):
        connection.execute(text(f"ALTER TABLE content_posts ADD COLUMN IF NOT EXISTS {column} BOOLEAN DEFAULT FALSE"))

app = FastAPI(title=settings.app_name, version="3.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin, "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(profile.router, prefix="/api")
app.include_router(admin.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")
app.include_router(monetization.router, prefix="/api")
app.include_router(workspace.router, prefix="/api")

@app.get("/")
def root():
    return {"message": "CreatorIQ Milestone 3 API is running", "database": "configured via DATABASE_URL"}

@app.get("/health")
def health():
    from sqlalchemy import text
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return {"status":"ok","database":"connected"}
