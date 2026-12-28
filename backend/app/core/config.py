import os
from typing import List, Optional, Union
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", case_sensitive=True, extra="ignore")

    PROJECT_NAME: str = "CreatorIQ Analytics"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = (
        os.getenv("SECRET_KEY")
        or os.getenv("JWT_SECRET_KEY")
        or "creatoriq-super-secret-jwt-signing-key-for-milestone-1-production"
    )
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    ALGORITHM: str = "HS256"

    # CORS settings
    CORS_ORIGINS: Union[List[str], str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:80",
        "http://localhost",
    ]
    CORS_ORIGIN_REGEX: Optional[str] = os.getenv(
        "CORS_ORIGIN_REGEX",
        r"https://.*\.vercel\.app",
    )
    FRONTEND_URL: Optional[str] = os.getenv("FRONTEND_URL", None)
    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "http://localhost:80",
        "http://localhost",
    ]

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        base_origins = [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ]
        frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
        if frontend_url:
            base_origins.append(frontend_url)
        if isinstance(v, str):
            raw = v.strip()
            if raw.startswith("["):
                import json
                try:
                    parsed = [str(i).strip().rstrip("/") for i in json.loads(raw) if str(i).strip()]
                except Exception:
                    parsed = []
            else:
                parsed = [i.strip().rstrip("/") for i in raw.split(",") if i.strip()]
        elif isinstance(v, list):
            parsed = [str(i).strip().rstrip("/") for i in v if str(i).strip()]
        else:
            parsed = []
        return list(dict.fromkeys([*base_origins, *parsed]))

    # Relational Database (PostgreSQL with SQLite fallback)
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL", 
        "postgresql://postgres:postgres@localhost:5432/creatoriq"
    )

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, v: str) -> str:
        if isinstance(v, str) and v.startswith("postgres://"):
            return "postgresql://" + v[len("postgres://"):]
        return v

    # Enable automatic fallback to SQLite if PostgreSQL is unavailable locally
    SQLITE_FALLBACK_URL: str = f"sqlite:///{os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'creatoriq.db')}"
    USE_SQLITE_FALLBACK: bool = os.getenv("USE_SQLITE_FALLBACK", "true").lower() in ("true", "1", "yes")

    # MongoDB
    MONGODB_URL: str = os.getenv("MONGODB_URL") or os.getenv("MONGODB_URI") or "mongodb://localhost:27017"
    MONGODB_DB_NAME: str = os.getenv("MONGODB_DB_NAME", "creatoriq")

    # Redis
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")

    # Celery
    CELERY_BROKER_URL: str = os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/0")
    CELERY_RESULT_BACKEND: str = os.getenv("CELERY_RESULT_BACKEND", "redis://localhost:6379/1")

    # Social Media API Credentials (Live API vs Sandbox Fallback)
    SANDBOX_MODE: bool = os.getenv("SANDBOX_MODE", "true").lower() in ("true", "1", "yes")
    YOUTUBE_API_KEY: Optional[str] = os.getenv("YOUTUBE_API_KEY", None)
    INSTAGRAM_ACCESS_TOKEN: Optional[str] = os.getenv("INSTAGRAM_ACCESS_TOKEN", None)
    TIKTOK_ACCESS_TOKEN: Optional[str] = os.getenv("TIKTOK_ACCESS_TOKEN", None)
    FACEBOOK_ACCESS_TOKEN: Optional[str] = os.getenv("FACEBOOK_ACCESS_TOKEN", None)
    X_ADAPTER_MODE: str = os.getenv("X_ADAPTER_MODE", "mock")
    X_BEARER_TOKEN: Optional[str] = os.getenv("X_BEARER_TOKEN", None)
    TWITTER_API_KEY: Optional[str] = os.getenv("TWITTER_API_KEY", None)
    TWITTER_API_SECRET: Optional[str] = os.getenv("TWITTER_API_SECRET", None)
    TWITTER_BEARER_TOKEN: Optional[str] = os.getenv("TWITTER_BEARER_TOKEN", None)
    LINKEDIN_ACCESS_TOKEN: Optional[str] = os.getenv("LINKEDIN_ACCESS_TOKEN", None)

settings = Settings()
