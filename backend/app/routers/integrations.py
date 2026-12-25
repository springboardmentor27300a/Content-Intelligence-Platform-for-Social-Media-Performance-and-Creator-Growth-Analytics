from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.config import settings
from app.db.session import get_db
from app.dependencies import get_current_user
from app.models import User, SocialAccount, PlatformPost, AccountDailyMetric, AudienceProfile, SyncLog
from app.schemas import ConnectAccountRequest, PLATFORMS
from app.services.social.base import LIVE_CAPABILITIES
from app.services.sync import sync_account
from app.services import alerts

router = APIRouter(prefix="/api/integrations", tags=["Social Media Integration"])


def _acc(a: SocialAccount) -> dict:
    return {"id": a.id, "platform": a.platform, "handle": a.handle, "external_id": a.external_id, "mode": a.mode,
            "status": a.status, "followers": a.followers, "last_error": a.last_error,
            "last_synced_at": a.last_synced_at.isoformat() if a.last_synced_at else None}


def _log(l: SyncLog) -> dict:
    return {"id": l.id, "platform": l.platform, "mode": l.mode, "status": l.status, "records_processed": l.records_processed,
            "message": l.message, "started_at": l.started_at.isoformat(), "finished_at": l.finished_at.isoformat() if l.finished_at else None}


def _owned(db: Session, user: User, account_id: int) -> SocialAccount:
    a = db.query(SocialAccount).filter(SocialAccount.id == account_id, SocialAccount.user_id == user.id).first()
    if not a:
        raise HTTPException(404, "Account not found")
    return a


@router.get("/platforms")
def platforms(user: User = Depends(get_current_user)):
    """Which platforms have credentials configured in the environment (live possible) vs demo only."""
    return [{"platform": p, "live_configured": settings.live_available(p), "mode_available": "live+demo" if settings.live_available(p) else "demo only",
             **LIVE_CAPABILITIES[p]} for p in PLATFORMS]


@router.get("/accounts")
def list_accounts(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return [_acc(a) for a in db.query(SocialAccount).filter(SocialAccount.user_id == user.id).order_by(SocialAccount.id)]


@router.post("/accounts", status_code=201)
def connect(payload: ConnectAccountRequest, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if db.query(SocialAccount).filter(SocialAccount.user_id == user.id, SocialAccount.platform == payload.platform).first():
        raise HTTPException(409, f"{payload.platform} is already connected. Disconnect it first to reconnect.")
    live_ok = settings.live_available(payload.platform)
    mode = payload.mode if payload.mode != "auto" else ("live" if live_ok and payload.external_id else "demo")
    if mode == "live":
        if not live_ok:
            raise HTTPException(400, f"Live mode unavailable: no {payload.platform} credentials are configured on the server (or FORCE_DEMO_MODE is on). Use demo mode.")
        if LIVE_CAPABILITIES[payload.platform]["id_required"] and not (payload.external_id or "").strip():
            raise HTTPException(400, f"{LIVE_CAPABILITIES[payload.platform]['id_label']} is required for live mode")
    acc = SocialAccount(user_id=user.id, platform=payload.platform, handle=payload.handle.strip(),
                        external_id=(payload.external_id or "").strip() or None, mode=mode)
    db.add(acc); db.commit(); db.refresh(acc)
    log = sync_account(db, acc)
    db.refresh(acc)
    return {"account": _acc(acc), "sync": _log(log)}


@router.delete("/accounts/{account_id}", status_code=204)
def disconnect(account_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    a = _owned(db, user, account_id)
    for m in (PlatformPost, AccountDailyMetric, AudienceProfile):
        db.query(m).filter(m.account_id == a.id).delete()
    db.delete(a); db.commit()


@router.post("/accounts/{account_id}/sync")
def sync_one(account_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    a = _owned(db, user, account_id)
    log = sync_account(db, a); db.refresh(a)
    alerts.evaluate(db, user)
    return {"account": _acc(a), "sync": _log(log)}


@router.post("/sync-all")
def sync_all(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    results = []
    for a in db.query(SocialAccount).filter(SocialAccount.user_id == user.id).order_by(SocialAccount.id).all():
        log = sync_account(db, a); db.refresh(a)
        results.append({"account": _acc(a), "sync": _log(log)})
    alerts.evaluate(db, user)
    return {"synced": len(results), "failed": sum(1 for r in results if r["sync"]["status"] == "failed"), "results": results}


@router.get("/sync-logs")
def sync_logs(limit: int = 20, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = db.query(SyncLog).filter(SyncLog.user_id == user.id).order_by(SyncLog.id.desc()).limit(max(1, min(limit, 100)))
    return [_log(l) for l in q]


@router.get("/overview")
def multi_platform_overview(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Multi-platform data management summary: per-platform followers, stored posts and sync state."""
    out = []
    for a in db.query(SocialAccount).filter(SocialAccount.user_id == user.id).order_by(SocialAccount.id):
        n = db.query(PlatformPost).filter(PlatformPost.account_id == a.id).count()
        out.append({**_acc(a), "stored_posts": n})
    return {"accounts": out, "total_followers": sum(x["followers"] for x in out), "total_posts": sum(x["stored_posts"] for x in out),
            "demo_accounts": sum(1 for x in out if x["mode"] == "demo"), "live_accounts": sum(1 for x in out if x["mode"] == "live")}
