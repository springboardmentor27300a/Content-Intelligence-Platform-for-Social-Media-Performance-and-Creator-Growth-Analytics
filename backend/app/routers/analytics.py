from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.dependencies import get_current_user
from app.models import User, PlatformPost, SocialAccount
from app.schemas import PLATFORMS
from app.services import analytics as svc

router = APIRouter(prefix="/api/analytics", tags=["Content & Audience Analytics"])


def _plat(platform: Optional[str]) -> Optional[str]:
    if platform in (None, "", "all"):
        return None
    if platform not in PLATFORMS:
        raise HTTPException(400, f"Unknown platform. Use one of: {', '.join(PLATFORMS)}")
    return platform


Days = Query(30, ge=7, le=365, description="Look-back window in days")


def _meta(db, user):
    accs = db.query(SocialAccount).filter(SocialAccount.user_id == user.id).all()
    return {"has_accounts": bool(accs), "modes": sorted({a.mode for a in accs})}


@router.get("/engagement")
def engagement(platform: Optional[str] = None, days: int = Days, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {**svc.engagement(db, user.id, _plat(platform), days), "meta": _meta(db, user)}


@router.get("/audience")
def audience(platform: Optional[str] = None, days: int = Days, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {**svc.audience(db, user.id, _plat(platform), days), "meta": _meta(db, user)}


@router.get("/growth")
def growth(platform: Optional[str] = None, days: int = Days, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {**svc.growth(db, user.id, _plat(platform), days), "meta": _meta(db, user)}


@router.get("/trends")
def trends(platform: Optional[str] = None, days: int = Query(60, ge=7, le=365), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return {**svc.trends(db, user.id, _plat(platform), days), "meta": _meta(db, user)}


@router.get("/posts")
def posts(platform: Optional[str] = None, days: int = Days, sort: Literal["published_at", "views", "engagement_rate", "likes"] = "published_at",
          limit: int = Query(50, ge=1, le=200), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Unified multi-platform content list."""
    p = _plat(platform)
    q = db.query(PlatformPost).filter(PlatformPost.user_id == user.id, PlatformPost.published_at >= svc._since(days))
    if p:
        q = q.filter(PlatformPost.platform == p)
    rows = q.order_by(getattr(PlatformPost, sort).desc()).limit(limit).all()
    return [svc.post_dict(r) for r in rows]
