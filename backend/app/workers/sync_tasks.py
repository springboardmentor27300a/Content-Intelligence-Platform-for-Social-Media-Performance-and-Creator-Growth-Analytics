import logging
from celery.schedules import crontab
from app.worker.celery_app import celery_app
from app.db.postgres import SessionLocal
from app.models.metrics import SocialAccount
from app.services.integrations.factory import get_platform_connector

logger = logging.getLogger(__name__)

# Configure Celery Beat periodic schedule
celery_app.conf.beat_schedule = {
    "sync-active-social-accounts-every-hour": {
        "task": "workers.sync_tasks.sync_all_active_accounts",
        "schedule": crontab(minute=0, hour="*"),  # Every hour
    },
    "warm-cache-every-30-mins": {
        "task": "tasks.warm_dashboard_cache",
        "schedule": crontab(minute="*/30"),
    }
}

@celery_app.task(name="workers.sync_tasks.sync_single_social_account")
def sync_single_social_account(account_id: str):
    """
    Celery task to asynchronously synchronize a single social account.
    """
    db = SessionLocal()
    try:
        account = db.query(SocialAccount).filter(SocialAccount.id == account_id).first()
        if not account:
            logger.error("SocialAccount not found: %s", account_id)
            return {"status": "error", "message": f"Account {account_id} not found"}

        connector = get_platform_connector(account.platform)
        result = connector.sync_account(db, account)
        logger.info("Asynchronous sync completed for %s (%s): %s", account.platform, account.platform_username, result)
        return result
    except Exception as e:
        logger.exception("Failed to sync account %s: %s", account_id, e)
        return {"status": "error", "error": str(e)}
    finally:
        db.close()

@celery_app.task(name="workers.sync_tasks.sync_all_active_accounts")
def sync_all_active_accounts():
    """
    Celery task invoked periodically by Celery Beat to sync all connected platform accounts.
    """
    db = SessionLocal()
    try:
        accounts = db.query(SocialAccount).filter(SocialAccount.is_connected == True).all()
        synced_count = 0
        failed_count = 0

        for acc in accounts:
            try:
                connector = get_platform_connector(acc.platform)
                res = connector.sync_account(db, acc)
                if res.get("status") == "success":
                    synced_count += 1
                else:
                    failed_count += 1
            except Exception as e:
                logger.error("Error syncing %s: %s", acc.id, e)
                failed_count += 1

        logger.info("Batch sync completed: %d succeeded, %d failed", synced_count, failed_count)
        return {"status": "completed", "synced": synced_count, "failed": failed_count}
    finally:
        db.close()
