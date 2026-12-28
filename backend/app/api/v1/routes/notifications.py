from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.db.postgres import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.notifications import Notification, AlertRule
from app.schemas.notifications import (
    NotificationResponse,
    NotificationsListResponse,
    AlertRuleCreate,
    AlertRuleResponse,
)
from app.services.notifications_service import evaluate_kpi_alerts_for_user

router = APIRouter()


@router.get("/", response_model=NotificationsListResponse)
def list_notifications(
    category: Optional[str] = Query("All"),
    limit: int = Query(30, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    base_q = db.query(Notification).filter(Notification.user_id == current_user.id)
    unread_count = base_q.filter(Notification.is_read == False).count()

    if category and category != "All":
        base_q = base_q.filter(Notification.category == category)

    total = base_q.count()
    items = base_q.order_by(Notification.created_at.desc()).limit(limit).all()

    return NotificationsListResponse(
        unread_count=unread_count,
        total=total,
        notifications=items,
    )


@router.put("/{notification_id}/read", response_model=NotificationResponse)
def mark_notification_read(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notif = db.query(Notification).filter(
        Notification.id == notification_id,
        Notification.user_id == current_user.id,
    ).first()
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found")

    notif.is_read = True
    db.commit()
    db.refresh(notif)
    return notif


@router.put("/read-all")
def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    updated = db.query(Notification).filter(
        Notification.user_id == current_user.id,
        Notification.is_read == False,
    ).update({"is_read": True})
    db.commit()
    return {"status": "success", "marked_read": updated}


@router.get("/rules", response_model=List[AlertRuleResponse])
def list_alert_rules(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return (
        db.query(AlertRule)
        .filter(AlertRule.user_id == current_user.id)
        .order_by(AlertRule.created_at.desc())
        .all()
    )


@router.post("/rules", response_model=AlertRuleResponse, status_code=status.HTTP_201_CREATED)
def create_alert_rule(
    payload: AlertRuleCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    allowed_metrics = {"engagement_rate", "views", "followers", "revenue"}
    if payload.metric not in allowed_metrics:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported metric '{payload.metric}'. Allowed: {sorted(allowed_metrics)}",
        )
    if payload.condition not in {"above", "below"}:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Condition must be 'above' or 'below'",
        )

    rule = AlertRule(
        user_id=current_user.id,
        metric=payload.metric,
        threshold_value=payload.threshold_value,
        condition=payload.condition,
        is_active=payload.is_active,
    )
    db.add(rule)
    db.commit()
    db.refresh(rule)

    # Evaluate immediately so matching thresholds generate an alert right away
    evaluate_kpi_alerts_for_user(db, current_user.id)
    return rule


@router.delete("/rules/{rule_id}")
def delete_alert_rule(
    rule_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rule = db.query(AlertRule).filter(
        AlertRule.id == rule_id,
        AlertRule.user_id == current_user.id,
    ).first()
    if not rule:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Alert rule not found")
    db.delete(rule)
    db.commit()
    return {"status": "success", "message": "Alert rule deleted"}


@router.post("/evaluate")
def trigger_alert_evaluation(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    created = evaluate_kpi_alerts_for_user(db, current_user.id)
    return {"status": "success", "alerts_triggered": len(created)}
