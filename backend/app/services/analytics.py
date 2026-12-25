"""Analytics processing over synced data (engagement, audience, growth, trends)."""
import json
from collections import defaultdict
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from app.models import SocialAccount, PlatformPost, AccountDailyMetric, AudienceProfile

AGE = ["13-17", "18-24", "25-34", "35-44", "45-54", "55+"]


def _since(days: int) -> datetime:
    return datetime.utcnow() - timedelta(days=days)


def _posts(db: Session, user_id: int, platform: str | None, days: int):
    q = db.query(PlatformPost).filter(PlatformPost.user_id == user_id, PlatformPost.published_at >= _since(days))
    if platform:
        q = q.filter(PlatformPost.platform == platform)
    return q.order_by(PlatformPost.published_at).all()


def _accounts(db: Session, user_id: int, platform: str | None):
    q = db.query(SocialAccount).filter(SocialAccount.user_id == user_id)
    if platform:
        q = q.filter(SocialAccount.platform == platform)
    return q.all()


def _inter(p) -> int:
    return p.likes + p.comments + p.shares + (p.saves or 0)


def _sum_opt(values):
    vals = [v for v in values if v is not None]
    return sum(vals) if vals else None


def _rate(inter: int, views: int) -> float:
    return round(inter / views * 100, 2) if views else 0.0


def post_dict(p, avg_rate: float | None = None) -> dict:
    d = {"id": p.id, "platform": p.platform, "title": p.title, "post_type": p.post_type, "published_at": p.published_at.isoformat(),
         "views": p.views, "likes": p.likes, "comments": p.comments, "shares": p.shares, "saves": p.saves,
         "watch_time_minutes": p.watch_time_minutes, "reach": p.reach, "impressions": p.impressions,
         "engagement_rate": p.engagement_rate}
    if avg_rate is not None:
        d["performance"] = "Above average" if p.engagement_rate > avg_rate * 1.1 else "Below average" if p.engagement_rate < avg_rate * 0.9 else "On average"
    return d


def engagement(db: Session, user_id: int, platform: str | None, days: int) -> dict:
    posts = _posts(db, user_id, platform, days)
    views = sum(p.views for p in posts)
    inter = sum(_inter(p) for p in posts)
    avg_rate = round(sum(p.engagement_rate for p in posts) / len(posts), 2) if posts else 0.0
    by_day = defaultdict(lambda: {"views": 0, "interactions": 0, "posts": 0})
    by_plat = defaultdict(lambda: {"posts": 0, "views": 0, "interactions": 0, "rates": []})
    by_type = defaultdict(lambda: {"posts": 0, "rates": []})
    for p in posts:
        k = p.published_at.date().isoformat()
        by_day[k]["views"] += p.views; by_day[k]["interactions"] += _inter(p); by_day[k]["posts"] += 1
        by_plat[p.platform]["posts"] += 1; by_plat[p.platform]["views"] += p.views
        by_plat[p.platform]["interactions"] += _inter(p); by_plat[p.platform]["rates"].append(p.engagement_rate)
        by_type[f"{p.platform} · {p.post_type}"]["posts"] += 1; by_type[f"{p.platform} · {p.post_type}"]["rates"].append(p.engagement_rate)
    ranked = sorted(posts, key=lambda p: p.engagement_rate, reverse=True)
    return {
        "days": days, "platform": platform,
        "totals": {"posts": len(posts), "views": views, "likes": sum(p.likes for p in posts), "comments": sum(p.comments for p in posts),
                   "shares": sum(p.shares for p in posts), "saves": _sum_opt(p.saves for p in posts),
                   "watch_time_minutes": _sum_opt(p.watch_time_minutes for p in posts),
                   "reach": _sum_opt(p.reach for p in posts), "impressions": _sum_opt(p.impressions for p in posts),
                   "interactions": inter, "engagement_rate": _rate(inter, views), "avg_post_engagement_rate": avg_rate},
        "daily": [{"date": k, **v, "engagement_rate": _rate(v["interactions"], v["views"])} for k, v in sorted(by_day.items())],
        "by_platform": [{"platform": k, "posts": v["posts"], "views": v["views"], "interactions": v["interactions"],
                         "engagement_rate": round(sum(v["rates"]) / len(v["rates"]), 2)} for k, v in sorted(by_plat.items())],
        "by_content_type": sorted([{"type": k, "posts": v["posts"], "engagement_rate": round(sum(v["rates"]) / len(v["rates"]), 2)}
                                   for k, v in by_type.items()], key=lambda x: -x["engagement_rate"]),
        "top_content": [post_dict(p, avg_rate) for p in ranked[:10]],
        "lowest_content": [post_dict(p, avg_rate) for p in ranked[-5:][::-1]] if len(ranked) > 10 else [],
        "reach_available": any(p.reach is not None for p in posts),
    }


def _wavg(items: list[tuple[dict, float]], keys: list[str] | None = None) -> dict:
    tot = sum(w for _, w in items) or 1
    out: dict[str, float] = defaultdict(float)
    for d, w in items:
        for k, v in d.items():
            out[k] += v * w / tot
    out = {k: round(v, 1) for k, v in out.items()}
    return {k: out.get(k, 0.0) for k in keys} if keys else dict(sorted(out.items(), key=lambda x: -x[1]))


def audience(db: Session, user_id: int, platform: str | None, days: int) -> dict:
    accounts = _accounts(db, user_id, platform)
    profiles = {p.account_id: p for p in db.query(AudienceProfile).filter(AudienceProfile.user_id == user_id)}
    withdata = [(a, profiles[a.id]) for a in accounts if a.id in profiles]
    posts = _posts(db, user_id, platform, days)
    followers = sum(a.followers for a in accounts)
    out = {"days": days, "platform": platform, "total_followers": followers,
           "accounts_with_demographics": [a.platform for a, _ in withdata],
           "accounts_without_demographics": [a.platform for a in accounts if a.id not in profiles],
           "demographics_source": sorted({a.mode for a, _ in withdata}), "age": [], "gender": [], "geo": [], "device": [], "active_hours": [], "insights": []}
    if withdata:
        w = lambda a: float(max(a.followers, 1))  # noqa: E731
        out["age"] = [{"name": k, "value": v} for k, v in _wavg([(json.loads(p.age_json), w(a)) for a, p in withdata], AGE).items()]
        out["gender"] = [{"name": k, "value": v} for k, v in _wavg([(json.loads(p.gender_json), w(a)) for a, p in withdata]).items()]
        out["geo"] = [{"name": k, "value": v} for k, v in _wavg([(json.loads(p.geo_json), w(a)) for a, p in withdata]).items()]
        out["device"] = [{"name": k, "value": v} for k, v in _wavg([(json.loads(p.device_json), w(a)) for a, p in withdata]).items()]
        tot = sum(w(a) for a, _ in withdata)
        hours = [round(sum(json.loads(p.active_hours_json)[h] * w(a) for a, p in withdata) / tot, 1) for h in range(24)]
        out["active_hours"] = [{"hour": h, "label": f"{h:02d}:00", "activity": v} for h, v in enumerate(hours)]
        top = sorted(range(24), key=lambda h: -hours[h])[:3]
        out["insights"].append(f"Audience is most active around {', '.join(f'{h:02d}:00' for h in sorted(top))} (hour-of-day activity index).")
        if out["age"]:
            a = max(out["age"], key=lambda x: x["value"]); out["insights"].append(f"Largest age group: {a['name']} ({a['value']}%).")
        if out["geo"]:
            g = out["geo"][0]; out["insights"].append(f"Top audience location: {g['name']} ({g['value']}%).")
        if out["device"]:
            d = max(out["device"], key=lambda x: x["value"]); out["insights"].append(f"Primary device: {d['name']} ({d['value']}%).")
    # engagement / reach / impressions
    e = engagement(db, user_id, platform, days)
    out["engagement"] = {"engagement_rate": e["totals"]["engagement_rate"], "interactions": e["totals"]["interactions"],
                         "reach": e["totals"]["reach"], "impressions": e["totals"]["impressions"], "by_platform": e["by_platform"]}
    daily = db.query(AccountDailyMetric).filter(AccountDailyMetric.user_id == user_id, AccountDailyMetric.day >= _since(days))
    if platform:
        daily = daily.filter(AccountDailyMetric.account_id.in_([a.id for a in accounts]))
    by = defaultdict(int); has = False
    for d in daily:
        if d.impressions is not None:
            by[d.day.date().isoformat()] += d.impressions; has = True
    out["impressions_daily"] = [{"date": k, "impressions": v} for k, v in sorted(by.items())] if has else []
    if e["by_platform"]:
        best = max(e["by_platform"], key=lambda x: x["engagement_rate"])
        out["insights"].append(f"Highest engagement platform in this period: {best['platform']} ({best['engagement_rate']}% avg per post).")
    return out


def growth(db: Session, user_id: int, platform: str | None, days: int) -> dict:
    accounts = _accounts(db, user_id, platform)
    ids = {a.id: a.platform for a in accounts}
    rows = db.query(AccountDailyMetric).filter(AccountDailyMetric.user_id == user_id, AccountDailyMetric.account_id.in_(list(ids) or [0]),
                                                AccountDailyMetric.day >= _since(days)).order_by(AccountDailyMetric.day).all()
    per_acc = defaultdict(dict)
    for r in rows:
        per_acc[r.account_id][r.day.date()] = r.followers
    if not rows:
        return {"days": days, "platform": platform, "series": [], "weekly": [], "summary": None, "by_platform": []}
    start, end = min(r.day.date() for r in rows), max(r.day.date() for r in rows)
    series, last, d = [], {}, start
    while d <= end:
        for aid, m in per_acc.items():
            if d in m:
                last[aid] = m[d]
        row = {"date": d.isoformat(), "followers": sum(last.values())}
        for aid, v in last.items():
            row[ids[aid]] = v
        series.append(row); d += timedelta(days=1)
    for i, row in enumerate(series):
        row["new_followers"] = row["followers"] - series[i - 1]["followers"] if i else 0
    weekly, wk = [], defaultdict(list)
    for row in series:
        dt = datetime.fromisoformat(row["date"]); wk[(dt - timedelta(days=dt.weekday())).date()].append(row)
    prev_end = None
    for k in sorted(wk):
        rs = wk[k]; end_f = rs[-1]["followers"]
        weekly.append({"week_start": k.isoformat(), "followers": end_f, "net_new": sum(r["new_followers"] for r in rs) if prev_end is not None else end_f - rs[0]["followers"],
                       "growth_pct": round((end_f - prev_end) / prev_end * 100, 2) if prev_end else None})
        prev_end = end_f
    s0, s1 = series[0]["followers"], series[-1]["followers"]
    span = max((end - start).days, 1)
    by_plat = []
    for aid, m in per_acc.items():
        ks = sorted(m); a, b = m[ks[0]], m[ks[-1]]
        by_plat.append({"platform": ids[aid], "start": a, "end": b, "net_gain": b - a, "growth_pct": round((b - a) / a * 100, 2) if a else 0.0})
    by_plat.sort(key=lambda x: -x["growth_pct"])
    return {"days": days, "platform": platform, "series": series, "weekly": weekly, "by_platform": by_plat,
            "summary": {"start_followers": s0, "end_followers": s1, "net_gain": s1 - s0, "growth_pct": round((s1 - s0) / s0 * 100, 2) if s0 else 0.0,
                        "avg_daily_gain": round((s1 - s0) / span, 1), "period_days": span,
                        "fastest_growing_platform": by_plat[0]["platform"] if by_plat else None}}


def _slope(ys: list[float]) -> float:
    n = len(ys)
    if n < 2:
        return 0.0
    mx, my = (n - 1) / 2, sum(ys) / n
    den = sum((i - mx) ** 2 for i in range(n))
    return sum((i - mx) * (y - my) for i, y in enumerate(ys)) / den if den else 0.0


def trends(db: Session, user_id: int, platform: str | None, days: int) -> dict:
    posts = _posts(db, user_id, platform, days)
    wk = defaultdict(lambda: {"views": 0, "interactions": 0, "posts": 0})
    wd = defaultdict(list)
    for p in posts:
        k = (p.published_at - timedelta(days=p.published_at.weekday())).date().isoformat()
        wk[k]["views"] += p.views; wk[k]["interactions"] += _inter(p); wk[k]["posts"] += 1
        wd[p.published_at.strftime("%A")].append(p.engagement_rate)
    weekly = [{"week_start": k, **v, "engagement_rate": _rate(v["interactions"], v["views"])} for k, v in sorted(wk.items())]
    direction, change = "insufficient data", None
    if len(weekly) >= 4:
        h = len(weekly) // 2
        a, b = sum(w["views"] for w in weekly[:h]) / h, sum(w["views"] for w in weekly[h:]) / (len(weekly) - h)
        change = round((b - a) / a * 100, 1) if a else None
        rel = _slope([w["views"] for w in weekly]) / (sum(w["views"] for w in weekly) / len(weekly) or 1)
        direction = "upward" if rel > 0.02 else "downward" if rel < -0.02 else "flat"
    order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    weekday = [{"day": d, "posts": len(wd[d]), "avg_engagement_rate": round(sum(wd[d]) / len(wd[d]), 2)} for d in order if wd.get(d)]
    accounts = _accounts(db, user_id, platform)
    g = {x["platform"]: x for x in growth(db, user_id, platform, days)["by_platform"]}
    comp = []
    for a in accounts:
        ps = [p for p in posts if p.account_id == a.id]
        v = sum(p.views for p in ps); i = sum(_inter(p) for p in ps)
        comp.append({"platform": a.platform, "mode": a.mode, "followers": a.followers, "posts": len(ps), "views": v,
                     "avg_views_per_post": round(v / len(ps)) if ps else 0, "engagement_rate": _rate(i, v),
                     "follower_growth_pct": g.get(a.platform, {}).get("growth_pct")})
    insights = []
    if direction in ("upward", "downward") and change is not None:
        insights.append(f"Views are trending {direction} ({change:+}% between the first and second half of the period).")
    if weekday:
        b = max(weekday, key=lambda x: x["avg_engagement_rate"]); insights.append(f"{b['day']} posts have the highest average engagement ({b['avg_engagement_rate']}%).")
    if comp:
        b = max(comp, key=lambda x: x["engagement_rate"]); insights.append(f"{b['platform']} has the strongest overall engagement rate ({b['engagement_rate']}%).")
    return {"days": days, "platform": platform, "weekly": weekly, "trend": {"direction": direction, "views_change_pct": change},
            "weekday": weekday, "platform_comparison": comp, "insights": insights}
