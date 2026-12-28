import logging
from sqlalchemy import create_engine, text
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

logger = logging.getLogger(__name__)

Base = declarative_base()

def get_engine():
    target_url = settings.DATABASE_URL
    if target_url.startswith("postgres://"):
        target_url = "postgresql://" + target_url[len("postgres://"):]
    is_sqlite = False

    # First attempt the configured DATABASE_URL (usually PostgreSQL)
    try:
        # If postgresql URL, check quick connection (10s timeout handles Neon cold starts)
        if target_url.startswith("postgresql"):
            test_engine = create_engine(target_url, connect_args={"connect_timeout": 10}, pool_pre_ping=True)
            with test_engine.connect() as conn:
                conn.execute(text("SELECT 1"))
            logger.info("Successfully connected to PostgreSQL at %s", target_url.split("@")[-1])
            return test_engine
    except Exception as e:
        if settings.USE_SQLITE_FALLBACK:
            logger.warning("PostgreSQL unreachable (%s). Seamlessly falling back to local SQLite database: %s", e, settings.SQLITE_FALLBACK_URL)
            target_url = settings.SQLITE_FALLBACK_URL
            is_sqlite = True
        else:
            raise e

    if "sqlite" in target_url:
        is_sqlite = True

    if is_sqlite:
        engine = create_engine(
            target_url,
            connect_args={"check_same_thread": False},
            pool_pre_ping=True
        )
        # Enable WAL mode and foreign key constraints for SQLite
        try:
            with engine.connect() as conn:
                conn.execute(text("PRAGMA journal_mode=WAL;"))
                conn.execute(text("PRAGMA foreign_keys=ON;"))
        except Exception:
            pass
        return engine
    
    return create_engine(target_url, pool_pre_ping=True)

engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def check_db_health() -> dict:
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        dialect = engine.dialect.name
        return {
            "status": "healthy",
            "dialect": dialect,
            "connected": True
        }
    except Exception as exc:
        return {
            "status": "unhealthy",
            "error": str(exc),
            "connected": False
        }
