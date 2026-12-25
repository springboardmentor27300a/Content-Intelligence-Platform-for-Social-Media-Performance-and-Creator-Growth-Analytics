"""KPI monitoring: current value vs previous period and user-defined targets."""
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models import KpiTarget, PlatformPost, SocialAccount, SponsorshipDeal
from app.services import analytics, revenue as rev

TARGETABLE = {"followers": "Total followers", "views_30d": "Views (30 days)", "engagement_rate_30d": "Engagement rate (30 days)", "revenue_30d": "Revenue (30 days)"}


def _post_stats(db, uid, start, end):
    ps = db.query(PlatformPost).filter(PlatformPost.user_id == uid, PlatformPost.published_at >= start, PlatformPost.published_at < end).all()
    views = sum(p.views for p in ps)
    inter = sum(p.likes + p.comments + p.shares + (p.saves or 0) for p in ps)
    return views, (round(inter / views * 100, 2) if views else 0.0)


def _status(value, target):
    if target is None:
        return None, "No target set"
    prog = round(value / target * 100, 1) if target else None
    return prog, "Target met" if prog >= 100 else "On track" if prog >= 75 else "Behind"


def compute(db: Session, uid: int) -> dict:
    now = datetime.utcnow()
    accounts = db.query(SocialAccount).filter(SocialAccount.user_id == uid).all()
    targets = {t.kpi_key: t.target_value for t in db.query(KpiTarget).filter(KpiTarget.user_id == uid)}
    v, er = _post_stats(db, uid, now - timedelta(days=30), now)
    pv, per = _post_stats(db, uid, now - timedelta(days=60), now - timedelta(days=30))
    followers = sum(a.followers for a in accounts)
    g = analytics.growth(db, uid, None, 30)["summary"]
    (s, e), (ps, pe) = rev.window(30), rev.window(30, 1)
    cur_e, prev_e = rev.entries_between(db, uid, s, e), rev.entries_between(db, uid, ps, pe)
    r, pr = rev.total(cur_e), rev.total(prev_e)
    pending = rev.total(rev.entries_between(db, uid, status="pending"))
    deals = db.query(SponsorshipDeal).filter(SponsorshipDeal.user_id == uid, SponsorshipDeal.status == "Active").count()
    rpm = round(r / (v / 1000), 2) if v and r else None
    rows = [
        ("followers", "Total followers", followers, "count", g["start_followers"] if g else None, "social"),
        ("views_30d", "Views (30 days)", v, "count", pv, "social"),
        ("engagement_rate_30d", "Engagement rate (30 days)", er, "percent", per, "social"),
        ("revenue_30d", "Revenue (30 days)", r, "usd", pr, "revenue"),
        ("rpm_30d", "Revenue per 1,000 views", rpm, "usd", None, "revenue"),
        ("pending_revenue", "Pending revenue", pending, "usd", None, "revenue"),
        ("active_deals", "Active sponsorship deals", deals, "count", None, "revenue"),
    ]
    out = []
    for key, label, val, unit, prev, basis in rows:
        t = targets.get(key)
        prog, st = _status(val, t) if val is not None else (None, "No data")
        out.append({"key": key, "label": label, "value": val, "unit": unit, "previous": prev, "change_pct": rev.pct_change(val, prev) if (prev is not None and val is not None) else None,
                    "target": t, "progress_pct": prog, "status": st, "targetable": key in TARGETABLE, "basis": basis})
    return {"kpis": out, "social_modes": sorted({a.mode for a in accounts}), "revenue_flags": rev.data_flags(db, uid),
            "period": "Last 30 days vs the previous 30 days (followers: vs 30 days ago)"}
