from datetime import date, datetime, timedelta, timezone
from typing import List, Dict, Any
from sqlalchemy.orm import Session

from app.models.metrics import ContentMetricsSummary
from app.models.revenue import RevenueEntry
from app.models.notifications import AlertRule, Notification


def evaluate_kpi_alerts_for_user(db: Session, user_id: str) -> List[Notification]:
    """
    Evaluates all active KPI AlertRules for a user against latest metrics & revenue,
    creating Notifications when thresholds are crossed (deduplicated per day/title).
    """
    rules = db.query(AlertRule).filter(
        AlertRule.user_id == user_id,
        AlertRule.is_active == True,
    ).all()
    if not rules:
        return []

    today = date.today()
    cutoff_30d = today - timedelta(days=30)

    recent_metrics = db.query(ContentMetricsSummary).filter(
        ContentMetricsSummary.user_id == user_id,
        ContentMetricsSummary.metric_date >= cutoff_30d,
    ).all()

    if not recent_metrics:
        return []

    latest_date = max(r.metric_date for r in recent_metrics)
    latest_day_rows = [r for r in recent_metrics if r.metric_date == latest_date]

    latest_followers = sum(r.followers_count for r in latest_day_rows)
    total_views_30d = sum(r.total_views for r in recent_metrics)
    valid_ers = [float(r.engagement_rate) for r in recent_metrics if r.engagement_rate and float(r.engagement_rate) > 0]
    avg_er = round(sum(valid_ers) / len(valid_ers), 2) if valid_ers else 0.0

    rev_rows = db.query(RevenueEntry).filter(
        RevenueEntry.creator_id == user_id,
        RevenueEntry.transaction_date >= cutoff_30d,
    ).all()
    total_revenue = round(sum(float(r.amount) for r in rev_rows), 2) if rev_rows else round(
        sum(float(r.estimated_revenue or 0) for r in recent_metrics), 2
    )

    metric_values: Dict[str, float] = {
        "engagement_rate": avg_er,
        "views": float(total_views_30d),
        "followers": float(latest_followers),
        "revenue": total_revenue,
    }

    category_map = {
        "engagement_rate": "engagement",
        "views": "performance",
        "followers": "performance",
        "revenue": "revenue",
    }

    created_notifications: List[Notification] = []
    today_start = datetime.combine(today, datetime.min.time())

    for rule in rules:
        current_val = metric_values.get(rule.metric)
        if current_val is None:
            continue

        threshold = float(rule.threshold_value)
        triggered = (
            current_val >= threshold if rule.condition == "above" else current_val <= threshold
        )
        if not triggered:
            continue

        title = f"KPI Alert: {rule.metric.replace('_', ' ').title()} {rule.condition} {threshold:,.2f}"

        existing = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.title == title,
            Notification.created_at >= today_start,
        ).first()
        if existing:
            continue

        severity = "warning" if rule.condition == "below" else "success"
        unit = "%" if rule.metric == "engagement_rate" else (" USD" if rule.metric == "revenue" else "")
        msg = (
            f"Your {rule.metric.replace('_', ' ')} reached {current_val:,.2f}{unit}, "
            f"crossing your configured {rule.condition} threshold of {threshold:,.2f}{unit}."
        )
        notif = Notification(
            user_id=user_id,
            category=category_map.get(rule.metric, "performance"),
            title=title,
            message=msg,
            severity=severity,
            is_read=False,
            created_at=datetime.now(timezone.utc),
        )
        db.add(notif)
        created_notifications.append(notif)

    if created_notifications:
        db.commit()
        for n in created_notifications:
            db.refresh(n)

    return created_notifications
