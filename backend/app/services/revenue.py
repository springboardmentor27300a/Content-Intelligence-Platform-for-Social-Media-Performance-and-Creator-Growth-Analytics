"""Revenue and sponsorship analytics (all amounts in USD)."""
from collections import defaultdict
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models import RevenueEntry, SponsorshipDeal, PlatformPost

SOURCES = ["Sponsorship", "Ad Revenue", "Affiliate Marketing", "Brand Collaboration", "Subscription"]


def today() -> datetime:
    return datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)


def window(days: int, offset: int = 0):
    """[start, end) covering `days` full days ending today (inclusive), shifted back by offset windows."""
    end = today() + timedelta(days=1) - timedelta(days=days * offset)
    return end - timedelta(days=days), end


def month_floor(d: datetime) -> datetime:
    return d.replace(day=1, hour=0, minute=0, second=0, microsecond=0)


def add_months(d: datetime, n: int) -> datetime:
    idx = d.year * 12 + (d.month - 1) + n
    return d.replace(year=idx // 12, month=idx % 12 + 1, day=1)


def pct_change(cur: float, prev: float):
    return round((cur - prev) / prev * 100, 1) if prev else None


def entries_between(db: Session, uid: int, start=None, end=None, source=None, platform=None, status=None):
    q = db.query(RevenueEntry).filter(RevenueEntry.user_id == uid)
    if start is not None:
        q = q.filter(RevenueEntry.earned_on >= start)
    if end is not None:
        q = q.filter(RevenueEntry.earned_on < end)
    if source:
        q = q.filter(RevenueEntry.source == source)
    if platform:
        q = q.filter(RevenueEntry.platform == platform)
    if status:
        q = q.filter(RevenueEntry.status == status)
    return q.order_by(RevenueEntry.earned_on.desc(), RevenueEntry.id.desc()).all()


def total(entries) -> float:
    return round(sum(e.amount for e in entries), 2)


def views_between(db: Session, uid: int, start, end) -> int:
    return sum(p.views for p in db.query(PlatformPost).filter(PlatformPost.user_id == uid, PlatformPost.published_at >= start, PlatformPost.published_at < end))


def entry_dict(e: RevenueEntry) -> dict:
    return {"id": e.id, "source": e.source, "platform": e.platform, "title": e.title, "amount": round(e.amount, 2),
            "earned_on": e.earned_on.date().isoformat(), "status": e.status, "deal_id": e.deal_id, "is_sample": e.is_sample}


def data_flags(db: Session, uid: int) -> dict:
    n = db.query(RevenueEntry).filter(RevenueEntry.user_id == uid).count()
    s = db.query(RevenueEntry).filter(RevenueEntry.user_id == uid, RevenueEntry.is_sample.is_(True)).count()
    return {"entries": n, "sample_entries": s, "has_sample": s > 0, "all_sample": n > 0 and s == n}


def summary(db: Session, uid: int, days: int) -> dict:
    (s, e), (ps, pe) = window(days), window(days, 1)
    cur, prev = entries_between(db, uid, s, e), entries_between(db, uid, ps, pe)
    t, pt = total(cur), total(prev)
    by_src, by_plat = defaultdict(float), defaultdict(float)
    for x in cur:
        by_src[x.source] += x.amount
        by_plat[x.platform or "Not platform-specific"] += x.amount
    views = views_between(db, uid, s, e)
    pending = [x for x in cur if x.status == "pending"]
    return {
        "days": days, "total": t, "previous_total": pt, "change_pct": pct_change(t, pt), "entries": len(cur),
        "received": round(t - sum(x.amount for x in pending), 2), "pending": round(sum(x.amount for x in pending), 2),
        "pending_count": len(pending),
        "by_source": [{"source": k, "amount": round(by_src.get(k, 0.0), 2), "share_pct": round(by_src.get(k, 0.0) / t * 100, 1) if t else 0.0} for k in SOURCES],
        "by_platform": sorted([{"platform": k, "amount": round(v, 2)} for k, v in by_plat.items()], key=lambda x: -x["amount"]),
        "top_source": max(by_src, key=by_src.get) if by_src else None,
        "revenue_per_1k_views": round(t / (views / 1000), 2) if views and t else None, "views_in_period": views,
        "flags": data_flags(db, uid),
    }


def trends(db: Session, uid: int, granularity: str, periods: int) -> dict:
    if granularity == "yearly":
        rows = entries_between(db, uid)
        years = sorted({r.earned_on.year for r in rows})
        out = []
        for y in years:
            by = defaultdict(float)
            for r in rows:
                if r.earned_on.year == y:
                    by[r.source] += r.amount
            out.append({"period": str(y), "total": round(sum(by.values()), 2), "partial": y == today().year, **{k: round(by.get(k, 0.0), 2) for k in SOURCES}})
        for i, p in enumerate(out):
            p["change_pct"] = pct_change(p["total"], out[i - 1]["total"]) if i else None
        return {"granularity": "yearly", "series": out, "flags": data_flags(db, uid)}
    start = add_months(month_floor(today()), -(periods - 1))
    rows = entries_between(db, uid, start, add_months(month_floor(today()), 1))
    buckets = defaultdict(lambda: defaultdict(float))
    for r in rows:
        buckets[(r.earned_on.year, r.earned_on.month)][r.source] += r.amount
    out = []
    for i in range(periods):
        m = add_months(start, i)
        by = buckets.get((m.year, m.month), {})
        out.append({"period": m.strftime("%Y-%m"), "total": round(sum(by.values()), 2), **{k: round(by.get(k, 0.0), 2) for k in SOURCES}})
    for i, p in enumerate(out):
        p["change_pct"] = pct_change(p["total"], out[i - 1]["total"]) if i else None
    best = max(out, key=lambda x: x["total"]) if out else None
    return {"granularity": "monthly", "series": out, "best_month": best["period"] if best and best["total"] else None,
            "average_monthly": round(sum(p["total"] for p in out) / len(out), 2) if out else 0.0, "flags": data_flags(db, uid)}


def deal_dict(d: SponsorshipDeal, entries) -> dict:
    mine = [e for e in entries if e.deal_id == d.id]
    received = round(sum(e.amount for e in mine if e.status == "received"), 2)
    pending = round(sum(e.amount for e in mine if e.status == "pending"), 2)
    return {"id": d.id, "brand": d.brand, "title": d.title, "value": round(d.value, 2), "status": d.status,
            "start_date": d.start_date.date().isoformat() if d.start_date else None,
            "end_date": d.end_date.date().isoformat() if d.end_date else None, "deliverables": d.deliverables,
            "received": received, "pending": pending, "outstanding": round(max(d.value - received - pending, 0.0), 2), "is_sample": d.is_sample}


def deals_overview(db: Session, uid: int) -> dict:
    deals = db.query(SponsorshipDeal).filter(SponsorshipDeal.user_id == uid).order_by(SponsorshipDeal.id.desc()).all()
    entries = db.query(RevenueEntry).filter(RevenueEntry.user_id == uid, RevenueEntry.deal_id.isnot(None)).all()
    rows = [deal_dict(d, entries) for d in deals]
    val = lambda *st: round(sum(r["value"] for r in rows if r["status"] in st), 2)  # noqa: E731
    return {"deals": rows, "summary": {
        "total_deals": len(rows), "pipeline_value": val("Proposed", "Negotiating"), "active_value": val("Active"),
        "completed_value": val("Completed"), "active_count": sum(1 for r in rows if r["status"] == "Active"),
        "received_total": round(sum(r["received"] for r in rows), 2), "pending_total": round(sum(r["pending"] for r in rows), 2),
        "by_status": {s: sum(1 for r in rows if r["status"] == s) for s in ["Proposed", "Negotiating", "Active", "Completed", "Cancelled"]}},
        "has_sample": any(r["is_sample"] for r in rows)}
