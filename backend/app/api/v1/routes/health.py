from datetime import datetime, timezone
from fastapi import APIRouter
from app.db.postgres import check_db_health
from app.db.mongo import mongo_manager
from app.db.redis_client import redis_client

router = APIRouter()

@router.get("/health")
def health_check():
    pg_health = check_db_health()
    mongo_health = mongo_manager.check_health()
    redis_health = redis_client.check_health()

    all_ok = (
        pg_health.get("connected", False) and
        (mongo_health.get("connected", False) or mongo_health.get("status") == "fallback_mock") and
        redis_health.get("connected", False)
    )

    return {
        "status": "healthy" if all_ok else "degraded",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "services": {
            "database_relational": pg_health,
            "database_document_mongo": mongo_health,
            "cache_redis": redis_health
        }
    }
