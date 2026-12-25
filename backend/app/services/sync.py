"""Fetch -> validate/normalise -> store pipeline for one connected social account."""
import json
from datetime import datetime
from sqlalchemy.orm import Session
from app.core.config import settings
from app.models import SocialAccount, PlatformPost, AccountDailyMetric, AudienceProfile, SyncLog
from app.services.social import demo, live
from app.services.social.base import ConnectorError, FetchResult, parse_dt


def engagement_rate(views: int, reach: int | None, followers: int, interactions: int) -> float:
    """Interactions / (views, else reach, else followers) * 100. Documented in README."""
    base = views or (reach or 0) or followers
    return round(interactions / base * 100, 2) if base > 0 else 0.0


def _nn(v):
    if v is None:
        return None
    try:
        return max(0, int(v))
    except (TypeError, ValueError):
        return None


def normalise_post(raw: dict, followers: int) -> dict | None:
    """Validate and clean one raw post. Returns None if it cannot be used."""
    pub = parse_dt(raw.get("published_at"))
    ext = str(raw.get("external_id") or "").strip()
    if not ext or pub is None:
        return None
    views, likes, comments, shares = (_nn(raw.get(k)) or 0 for k in ("views", "likes", "comments", "shares"))
    saves, reach, imp = _nn(raw.get("saves")), _nn(raw.get("reach")), _nn(raw.get("impressions"))
    wt = raw.get("watch_time_minutes")
    inter = likes + comments + shares + (saves or 0)
    return {"external_id": ext[:160], "title": (str(raw.get("title") or "Untitled").strip() or "Untitled")[:300],
            "post_type": str(raw.get("post_type") or "Post")[:30], "published_at": pub, "views": views, "likes": likes,
            "comments": comments, "shares": shares, "saves": saves, "reach": reach, "impressions": imp,
            "watch_time_minutes": max(0.0, float(wt)) if isinstance(wt, (int, float)) else None,
            "engagement_rate": engagement_rate(views, reach, followers, inter)}


def fetch_for_account(acc: SocialAccount) -> FetchResult:
    if acc.mode == "live":
        if not settings.live_available(acc.platform):
            raise ConnectorError(f"No {acc.platform} credentials configured (or FORCE_DEMO_MODE is on); cannot sync in live mode")
        return live.LIVE_FETCHERS[acc.platform](acc.external_id or "", acc.handle)
    return demo.generate(acc.user_id, acc.platform, acc.handle)


def sync_account(db: Session, acc: SocialAccount) -> SyncLog:
    log = SyncLog(user_id=acc.user_id, account_id=acc.id, platform=acc.platform, mode=acc.mode, status="success", started_at=datetime.utcnow())
    db.add(log)
    try:
        res = fetch_for_account(acc)
        followers = max(0, int(res.followers))
        existing = {p.external_id: p for p in db.query(PlatformPost).filter(PlatformPost.account_id == acc.id)}
        stored = skipped = 0
        for raw in res.posts:
            n = normalise_post(raw, followers)
            if n is None:
                skipped += 1
                continue
            row = existing.get(n["external_id"])
            if row is None:
                row = PlatformPost(account_id=acc.id, user_id=acc.user_id, platform=acc.platform, external_id=n["external_id"],
                                   title=n["title"], published_at=n["published_at"])
                db.add(row)
            for k, v in n.items():
                setattr(row, k, v)
            row.updated_at = datetime.utcnow()
            stored += 1
        # follower history: demo supplies a series, live APIs give a snapshot for today
        days = res.daily or [{"day": datetime.utcnow(), "followers": followers, "impressions": None}]
        have = {d.day.date(): d for d in db.query(AccountDailyMetric).filter(AccountDailyMetric.account_id == acc.id)}
        for d in days:
            day = d["day"].replace(hour=0, minute=0, second=0, microsecond=0)
            row = have.get(day.date())
            if row is None:
                row = AccountDailyMetric(account_id=acc.id, user_id=acc.user_id, day=day)
                db.add(row)
            row.followers, row.impressions = max(0, int(d["followers"])), _nn(d.get("impressions"))
        if res.audience:
            prof = db.query(AudienceProfile).filter(AudienceProfile.account_id == acc.id).first() or AudienceProfile(account_id=acc.id, user_id=acc.user_id)
            a = res.audience
            prof.age_json, prof.gender_json = json.dumps(a["age"]), json.dumps(a["gender"])
            prof.geo_json, prof.device_json = json.dumps(a["geo"]), json.dumps(a["device"])
            prof.active_hours_json, prof.captured_at = json.dumps(a["active_hours"]), datetime.utcnow()
            db.add(prof)
        acc.followers, acc.status, acc.last_error, acc.last_synced_at = followers, "connected", None, datetime.utcnow()
        if res.display_name and acc.mode == "live":
            acc.handle = res.display_name[:120]
        log.records_processed = stored
        log.message = f"{'DEMO data generated' if acc.mode == 'demo' else 'Live data fetched'}: {stored} posts processed, {skipped} skipped, {len(days)} follower datapoint(s)." + (" " + " ".join(n for n in res.notes if acc.mode == "live") if acc.mode == "live" else "")
    except ConnectorError as e:
        db.rollback()
        acc = db.get(SocialAccount, acc.id)
        acc.status, acc.last_error = "error", str(e)[:500]
        log = SyncLog(user_id=acc.user_id, account_id=acc.id, platform=acc.platform, mode=acc.mode, status="failed",
                      message=str(e)[:500], started_at=datetime.utcnow())
        db.add(log)
    log.finished_at = datetime.utcnow()
    db.commit()
    db.refresh(log)
    return log
