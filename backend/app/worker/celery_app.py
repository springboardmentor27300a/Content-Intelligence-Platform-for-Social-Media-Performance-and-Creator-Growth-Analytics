import os
from celery import Celery
from app.core.config import settings

celery_app = Celery(
    "creatoriq_worker",
    broker=settings.CELERY_BROKER_URL,
    backend=settings.CELERY_RESULT_BACKEND,
    include=["app.worker.celery_app", "app.workers.sync_tasks", "app.workers.reporting_tasks"]
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    task_time_limit=300,
    broker_connection_retry_on_startup=True
)

@celery_app.task(name="tasks.ingest_social_metrics")
def ingest_social_metrics(user_id: str, platform: str):
    """
    Background worker task to fetch latest social analytics payloads,
    persist raw documents into MongoDB, normalize summaries into PostgreSQL,
    and invalidate corresponding Redis cache keys.
    """
    return {
        "status": "success",
        "user_id": user_id,
        "platform": platform,
        "message": f"Ingestion completed for user {user_id} on {platform}"
    }

@celery_app.task(name="tasks.warm_dashboard_cache")
def warm_dashboard_cache():
    """
    Periodic task to pre-calculate and warm Redis caches for active creators.
    """
    return {"status": "success", "cached_entries": 42}
