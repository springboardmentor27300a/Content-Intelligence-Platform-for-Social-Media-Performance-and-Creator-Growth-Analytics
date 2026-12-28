import logging
from datetime import date, datetime, timedelta, timezone
from celery.schedules import crontab
from app.worker.celery_app import celery_app
from app.db.postgres import SessionLocal
from app.models.user import User
from app.models.metrics import ContentMetricsSummary
from app.models.revenue import RevenueEntry
from app.models.notifications import Notification
from app.services.notifications_service import evaluate_kpi_alerts_for_user

logger = logging.getLogger(__name__)

# Register Milestone 3 periodic Celery Beat schedules
celery_app.conf.beat_schedule.update({
    "evaluate-kpi-alert-rules-every-15-mins": {
        "task": "workers.reporting_tasks.evaluate_all_kpi_alerts",
        "schedule": crontab(minute="*/15"),
    },
    "generate-weekly-analytics-reports": {
        "task": "workers.reporting_tasks.generate_weekly_analytics_reports",
        "schedule": crontab(day_of_week="mon", hour=8, minute=0),
    },
})


@celery_app.task(name="workers.reporting_tasks.evaluate_all_kpi_alerts")
def evaluate_all_kpi_alerts():
    """
    Periodic Celery task evaluating active KPI threshold AlertRules for all users
    and dispatching Performance, Engagement, and Revenue notifications.
    """
    db = SessionLocal()
    try:
        users = db.query(User).filter(User.is_active == True).all()
        total_triggered = 0
        for u in users:
            triggered = evaluate_kpi_alerts_for_user(db, u.id)
            total_triggered += len(triggered)
        logger.info("KPI alert evaluation complete: %d notification(s) dispatched.", total_triggered)
        return {"status": "completed", "alerts_triggered": total_triggered}
    finally:
        db.close()


@celery_app.task(name="workers.reporting_tasks.generate_weekly_analytics_reports")
def generate_weekly_analytics_reports():
    """
    Weekly Celery Beat task summarizing 7-day creator views, engagement, and earnings
    and emitting Weekly Analytics Report notifications.
    """
    db = SessionLocal()
    try:
        cutoff = date.today() - timedelta(days=7)
        users = db.query(User).filter(User.is_active == True).all()
        created_count = 0

        for u in users:
            metrics = db.query(ContentMetricsSummary).filter(
                ContentMetricsSummary.user_id == u.id,
                ContentMetricsSummary.metric_date >= cutoff,
            ).all()
            if not metrics:
                continue

            weekly_views = sum(m.total_views for m in metrics)
            valid_ers = [float(m.engagement_rate) for m in metrics if m.engagement_rate]
            avg_er = round(sum(valid_ers) / len(valid_ers), 2) if valid_ers else 0.0

            rev_entries = db.query(RevenueEntry).filter(
                RevenueEntry.creator_id == u.id,
                RevenueEntry.transaction_date >= cutoff,
            ).all()
            weekly_rev = round(sum(float(e.amount) for e in rev_entries), 2)

            notif = Notification(
                user_id=u.id,
                category="weekly_report",
                title="Weekly Analytics Report Ready",
                message=(
                    f"7-Day Digest: {weekly_views:,} views, {avg_er:.2f}% avg engagement rate, "
                    f"and ${weekly_rev:,.2f} recorded revenue."
                ),
                severity="info",
                is_read=False,
                created_at=datetime.now(timezone.utc),
            )
            db.add(notif)
            created_count += 1

        db.commit()
        logger.info("Weekly analytics report digest generated for %d user(s).", created_count)
        return {"status": "completed", "reports_generated": created_count}
    finally:
        db.close()
