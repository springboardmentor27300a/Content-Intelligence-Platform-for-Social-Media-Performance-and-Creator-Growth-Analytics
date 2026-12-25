from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.dependencies import get_current_user
from app.models import User, Notification
from app.schemas import AlertRuleUpdate
from app.services import alerts

router = APIRouter(prefix="/api/notifications", tags=["Notifications & Alerts"])


def _n(n: Notification) -> dict:
    return {"id": n.id, "category": n.category, "severity": n.severity, "title": n.title, "message": n.message,
            "is_read": n.is_read, "created_at": n.created_at.isoformat()}


@router.get("")
def list_notifications(unread_only: bool = False, category: Optional[str] = None, limit: int = Query(50, ge=1, le=200),
                       user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(Notification).filter(Notification.user_id == user.id)
    if unread_only:
        q = q.filter(Notification.is_read.is_(False))
    if category:
        q = q.filter(Notification.category == category)
    return [_n(n) for n in q.order_by(Notification.created_at.desc(), Notification.id.desc()).limit(limit)]


@router.get("/unread-count")
def unread_count(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {"unread": db.query(Notification).filter(Notification.user_id == user.id, Notification.is_read.is_(False)).count()}


@router.post("/evaluate")
def evaluate(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Run all enabled alert rules against current data. Safe to call repeatedly (alerts are de-duplicated)."""
    created = alerts.evaluate(db, user)
    return {"created": len(created), "notifications": [_n(n) for n in created]}


@router.post("/read-all")
def read_all(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    n = db.query(Notification).filter(Notification.user_id == user.id, Notification.is_read.is_(False)).update({"is_read": True})
    db.commit()
    return {"updated": n}


@router.get("/rules")
def rules(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return [alerts.rule_dict(r) for r in alerts.get_rules(db, user.id).values()]


@router.put("/rules/{rule_type}")
def update_rule(rule_type: str, p: AlertRuleUpdate, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if rule_type not in alerts.RULES:
        raise HTTPException(404, "Unknown alert rule")
    r = alerts.get_rules(db, user.id)[rule_type]
    if p.enabled is not None:
        r.enabled = p.enabled
    if p.threshold is not None:
        r.threshold = p.threshold
    db.commit()
    return alerts.rule_dict(r)


def _owned(db, user, nid):
    n = db.query(Notification).filter(Notification.id == nid, Notification.user_id == user.id).first()
    if not n:
        raise HTTPException(404, "Notification not found")
    return n


@router.post("/{notification_id}/read")
def mark_read(notification_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    n = _owned(db, user, notification_id); n.is_read = True; db.commit()
    return _n(n)


@router.delete("/{notification_id}", status_code=204)
def delete_notification(notification_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(_owned(db, user, notification_id)); db.commit()
