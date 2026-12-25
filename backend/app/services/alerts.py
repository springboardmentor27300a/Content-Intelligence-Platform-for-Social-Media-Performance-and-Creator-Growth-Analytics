"""Notification / alert rules for performance, engagement and revenue updates."""
from datetime import datetime, timedelta
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from app.models import AlertRule, Notification, PlatformPost, RevenueEntry, SocialAccount
from app.services import revenue as rev

RULES = {
    "views_drop": {"category": "performance", "label": "Views drop", "default": 20.0, "unit": "% decrease vs previous 7 days",
                   "description": "Views on content published in the last 7 days fell versus the 7 days before."},
    "engagement_drop": {"category": "engagement", "label": "Engagement drop", "default": 15.0, "unit": "% decrease vs previous 7 days",
                        "description": "Engagement rate of content published in the last 7 days fell versus the 7 days before."},
    "top_post": {"category": "engagement", "label": "High-performing post", "default": 1.5, "unit": "x your 30-day average engagement rate",
                 "description": "A post from the last 7 days beat your average engagement rate by this multiple."},
    "follower_milestone": {"category": "performance", "label": "Follower milestone", "default": 10000.0, "unit": "followers step",
                           "description": "Total followers across platforms reached a new milestone."},
    "revenue_drop": {"category": "revenue", "label": "Revenue drop", "default": 20.0, "unit": "% decrease vs previous 30 days",
                     "description": "Revenue in the last 30 days fell versus the 30 days before."},
    "revenue_goal": {"category": "revenue", "label": "Monthly revenue goal", "default": 5000.0, "unit": "USD this calendar month",
                     "description": "Revenue this calendar month reached your goal."},
    "pending_payments": {"category": "revenue", "label": "Overdue pending payments", "default": 14.0, "unit": "days pending",
                         "description": "Revenue entries have stayed pending longer than this."},
}


def get_rules(db: Session, uid: int) -> dict:
    """Return the user's alert rules, creating defaults on first use (safe under concurrent requests)."""
    have = {r.rule_type: r for r in db.query(AlertRule).filter(AlertRule.user_id == uid)}
    missing = [k for k in RULES if k not in have]
    if missing:
        for k in missing:
            db.add(AlertRule(user_id=uid, rule_type=k, threshold=RULES[k]["default"], enabled=True))
        try:
            db.commit()
        except IntegrityError:  # another request created them first
            db.rollback()
        have = {r.rule_type: r for r in db.query(AlertRule).filter(AlertRule.user_id == uid)}
    return have


def rule_dict(r: AlertRule) -> dict:
    d = RULES[r.rule_type]
    return {"rule_type": r.rule_type, "label": d["label"], "category": d["category"], "description": d["description"],
            "unit": d["unit"], "threshold": r.threshold, "default_threshold": d["default"], "enabled": r.enabled}


def notify(db: Session, uid: int, category: str, severity: str, title: str, message: str, key: str) -> Notification | None:
    if db.query(Notification).filter(Notification.user_id == uid, Notification.dedupe_key == key).first():
        return None
    n = Notification(user_id=uid, category=category, severity=severity, title=title, message=message, dedupe_key=key)
    db.add(n)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return None
    return n


def _stats(db: Session, uid: int, start: datetime, end: datetime):
    posts = db.query(PlatformPost).filter(PlatformPost.user_id == uid, PlatformPost.published_at >= start, PlatformPost.published_at < end).all()
    views = sum(p.views for p in posts)
    inter = sum(p.likes + p.comments + p.shares + (p.saves or 0) for p in posts)
    return {"posts": len(posts), "views": views, "rate": (inter / views * 100) if views else 0.0}


def evaluate(db: Session, user) -> list[Notification]:
    uid, now = user.id, datetime.utcnow()
    rules = get_rules(db, uid)
    on = lambda k: rules[k].enabled  # noqa: E731
    th = lambda k: rules[k].threshold  # noqa: E731
    created: list[Notification] = []
    add = lambda n: created.append(n) if n else None  # noqa: E731
    wk = f"{now.isocalendar()[0]}-W{now.isocalendar()[1]:02d}"
    cur, prev = _stats(db, uid, now - timedelta(days=7), now), _stats(db, uid, now - timedelta(days=14), now - timedelta(days=7))
    if on("views_drop") and prev["views"] > 0 and cur["posts"] > 0:
        ch = rev.pct_change(cur["views"], prev["views"])
        if ch is not None and ch <= -th("views_drop"):
            add(notify(db, uid, "performance", "warning", "Views dropped week over week",
                       f"Content published in the last 7 days earned {cur['views']:,} views, {abs(ch)}% fewer than the previous 7 days ({prev['views']:,}).", f"views_drop:{wk}"))
    if on("engagement_drop") and prev["rate"] > 0 and cur["posts"] > 0:
        ch = rev.pct_change(cur["rate"], prev["rate"])
        if ch is not None and ch <= -th("engagement_drop"):
            add(notify(db, uid, "engagement", "warning", "Engagement rate dropped",
                       f"Engagement rate on recent content is {cur['rate']:.2f}%, down {abs(ch)}% from {prev['rate']:.2f}% the week before.", f"engagement_drop:{wk}"))
    if on("top_post"):
        recent = db.query(PlatformPost).filter(PlatformPost.user_id == uid, PlatformPost.published_at >= now - timedelta(days=30)).all()
        if recent:
            avg = sum(p.engagement_rate for p in recent) / len(recent)
            hot = [p for p in recent if p.published_at >= now - timedelta(days=7) and avg > 0 and p.engagement_rate >= th("top_post") * avg]
            for p in sorted(hot, key=lambda x: -x.engagement_rate)[:3]:
                add(notify(db, uid, "engagement", "success", "High-performing post",
                           f"\"{p.title}\" on {p.platform} has a {p.engagement_rate}% engagement rate, {p.engagement_rate / avg:.1f}x your 30-day average ({avg:.2f}%).", f"top_post:{p.id}"))
    if on("follower_milestone"):
        followers = sum(a.followers for a in db.query(SocialAccount).filter(SocialAccount.user_id == uid))
        step = max(int(th("follower_milestone")), 1)
        reached = followers // step * step
        if reached >= step:
            add(notify(db, uid, "performance", "success", "Follower milestone reached", f"You now have {followers:,} followers across connected platforms (milestone: {reached:,}).", f"follower_milestone:{reached}"))
    (s, e), (ps, pe) = rev.window(30), rev.window(30, 1)
    ct, pt = rev.total(rev.entries_between(db, uid, s, e)), rev.total(rev.entries_between(db, uid, ps, pe))
    if on("revenue_drop") and pt > 0:
        ch = rev.pct_change(ct, pt)
        if ch is not None and ch <= -th("revenue_drop"):
            add(notify(db, uid, "revenue", "warning", "Revenue dropped", f"Revenue in the last 30 days is ${ct:,.2f}, {abs(ch)}% below the previous 30 days (${pt:,.2f}).", f"revenue_drop:{wk}"))
    if on("revenue_goal"):
        ms = rev.month_floor(now)
        mt = rev.total(rev.entries_between(db, uid, ms, rev.add_months(ms, 1)))
        if mt >= th("revenue_goal"):
            add(notify(db, uid, "revenue", "success", "Monthly revenue goal reached", f"Revenue for {now:%B %Y} is ${mt:,.2f}, meeting your goal of ${th('revenue_goal'):,.2f}.", f"revenue_goal:{now:%Y-%m}"))
    if on("pending_payments"):
        old = [x for x in rev.entries_between(db, uid, status="pending") if x.earned_on <= now - timedelta(days=th("pending_payments"))]
        if old:
            amt = rev.total(old)
            add(notify(db, uid, "revenue", "warning", "Pending payments overdue", f"{len(old)} revenue entr{'y has' if len(old) == 1 else 'ies have'} been pending for over {int(th('pending_payments'))} days, totalling ${amt:,.2f}.", f"pending_payments:{len(old)}:{round(amt)}"))
    for a in db.query(SocialAccount).filter(SocialAccount.user_id == uid, SocialAccount.status == "error"):
        add(notify(db, uid, "system", "warning", f"{a.platform} sync failed", f"The last sync for {a.platform} failed: {(a.last_error or 'unknown error')[:200]}", f"sync_error:{a.id}:{(a.last_error or '')[:40]}"))
    return created


def on_revenue_entry(db: Session, user, entry: RevenueEntry):
    """Revenue update notification for a newly recorded entry."""
    word = "received" if entry.status == "received" else "pending"
    return notify(db, user.id, "revenue", "info", f"Revenue {word}: ${entry.amount:,.2f}",
                  f"{entry.source} \"{entry.title}\" recorded as {word} on {entry.earned_on:%Y-%m-%d}.", f"revenue_entry:{entry.id}")
