from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.dependencies import get_current_user, require_roles
from app.models import User, RevenueEntry, SponsorshipDeal
from app.schemas import RevenueEntryIn, SponsorshipIn, REVENUE_SOURCES, PLATFORMS
from app.services import alerts, revenue as svc

# Creators, agencies and administrators can change financial records; Marketing Team has read-only access.
writers = require_roles("Creator", "Agency", "Administrator")
router = APIRouter(prefix="/api/revenue", tags=["Revenue Analytics"])
sponsorships = APIRouter(prefix="/api/sponsorships", tags=["Sponsorship Tracking"])


def _dt(d):
    return datetime(d.year, d.month, d.day) if d else None


def _own_deal(db, user, deal_id):
    if deal_id is None:
        return None
    d = db.query(SponsorshipDeal).filter(SponsorshipDeal.id == deal_id, SponsorshipDeal.user_id == user.id).first()
    if not d:
        raise HTTPException(400, "deal_id does not match one of your sponsorship deals")
    return d


@router.get("/sources")
def sources(user: User = Depends(get_current_user)):
    return {"sources": REVENUE_SOURCES, "platforms": PLATFORMS, "currency": "USD"}


@router.get("/entries")
def list_entries(source: Optional[str] = None, platform: Optional[str] = None, status: Optional[str] = None,
                 days: int = Query(365, ge=7, le=3650), limit: int = Query(100, ge=1, le=500),
                 user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    s, e = svc.window(days)
    rows = svc.entries_between(db, user.id, s, e, source or None, platform or None, status or None)[:limit]
    return [svc.entry_dict(r) for r in rows]


@router.post("/entries", status_code=201)
def create_entry(p: RevenueEntryIn, user: User = Depends(writers), db: Session = Depends(get_db)):
    _own_deal(db, user, p.deal_id)
    e = RevenueEntry(user_id=user.id, source=p.source, platform=p.platform, title=p.title.strip(), amount=p.amount,
                     earned_on=_dt(p.earned_on), status=p.status, deal_id=p.deal_id, is_sample=False)
    db.add(e); db.commit(); db.refresh(e)
    alerts.on_revenue_entry(db, user, e)
    alerts.evaluate(db, user)
    return svc.entry_dict(e)


def _owned_entry(db, user, entry_id):
    e = db.query(RevenueEntry).filter(RevenueEntry.id == entry_id, RevenueEntry.user_id == user.id).first()
    if not e:
        raise HTTPException(404, "Revenue entry not found")
    return e


@router.put("/entries/{entry_id}")
def update_entry(entry_id: int, p: RevenueEntryIn, user: User = Depends(writers), db: Session = Depends(get_db)):
    e = _owned_entry(db, user, entry_id)
    _own_deal(db, user, p.deal_id)
    e.source, e.platform, e.title, e.amount, e.earned_on, e.status, e.deal_id = p.source, p.platform, p.title.strip(), p.amount, _dt(p.earned_on), p.status, p.deal_id
    db.commit(); db.refresh(e)
    return svc.entry_dict(e)


@router.delete("/entries/{entry_id}", status_code=204)
def delete_entry(entry_id: int, user: User = Depends(writers), db: Session = Depends(get_db)):
    db.delete(_owned_entry(db, user, entry_id)); db.commit()


@router.get("/summary")
def summary(days: int = Query(90, ge=7, le=730), user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return svc.summary(db, user.id, days)


@router.get("/trends")
def trends(granularity: str = Query("monthly", pattern="^(monthly|yearly)$"), periods: int = Query(12, ge=3, le=36),
           user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return svc.trends(db, user.id, granularity, periods)


@router.delete("/sample")
def remove_sample(user: User = Depends(writers), db: Session = Depends(get_db)):
    """Delete the clearly-labelled SAMPLE revenue entries and deals for the signed-in user."""
    n = db.query(RevenueEntry).filter(RevenueEntry.user_id == user.id, RevenueEntry.is_sample.is_(True)).delete()
    m = db.query(SponsorshipDeal).filter(SponsorshipDeal.user_id == user.id, SponsorshipDeal.is_sample.is_(True)).delete()
    db.commit()
    return {"deleted_entries": n, "deleted_deals": m}


@sponsorships.get("")
def list_deals(user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return svc.deals_overview(db, user.id)


@sponsorships.post("", status_code=201)
def create_deal(p: SponsorshipIn, user: User = Depends(writers), db: Session = Depends(get_db)):
    d = SponsorshipDeal(user_id=user.id, brand=p.brand.strip(), title=p.title.strip(), value=p.value, status=p.status,
                        start_date=_dt(p.start_date), end_date=_dt(p.end_date), deliverables=p.deliverables, is_sample=False)
    db.add(d); db.commit(); db.refresh(d)
    return svc.deal_dict(d, [])


def _owned_deal(db, user, deal_id):
    d = db.query(SponsorshipDeal).filter(SponsorshipDeal.id == deal_id, SponsorshipDeal.user_id == user.id).first()
    if not d:
        raise HTTPException(404, "Sponsorship deal not found")
    return d


@sponsorships.put("/{deal_id}")
def update_deal(deal_id: int, p: SponsorshipIn, user: User = Depends(writers), db: Session = Depends(get_db)):
    d = _owned_deal(db, user, deal_id)
    d.brand, d.title, d.value, d.status, d.start_date, d.end_date, d.deliverables = p.brand.strip(), p.title.strip(), p.value, p.status, _dt(p.start_date), _dt(p.end_date), p.deliverables
    db.commit(); db.refresh(d)
    return svc.deal_dict(d, db.query(RevenueEntry).filter(RevenueEntry.deal_id == d.id).all())


@sponsorships.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, user: User = Depends(writers), db: Session = Depends(get_db)):
    d = _owned_deal(db, user, deal_id)
    db.query(RevenueEntry).filter(RevenueEntry.deal_id == d.id).update({"deal_id": None})  # keep earnings, unlink the deal
    db.delete(d); db.commit()
