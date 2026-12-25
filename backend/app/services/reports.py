"""Builds report documents from live project data. One structure feeds the JSON preview, PDF and Excel."""
from datetime import datetime
from sqlalchemy.orm import Session
from app.models import SocialAccount
from app.services import analytics as an, revenue as rev

TYPES = {
    "revenue": "Revenue Report", "audience": "Audience Report",
    "engagement": "Engagement Report", "content": "Content Performance Report",
}


def _sec(title, columns, rows, chart=False):
    return {"title": title, "columns": columns, "rows": rows, "chart": chart}


def _kv(title, pairs):
    return _sec(title, ["Metric", "Value"], [[k, v] for k, v in pairs])


def _notes(db, uid, rtype):
    notes = []
    if rtype != "revenue":
        modes = {a.mode for a in db.query(SocialAccount).filter(SocialAccount.user_id == uid)}
        if "demo" in modes:
            notes.append("Social metrics include DEMO accounts (generated sample data, not real platform data).")
        if not modes:
            notes.append("No social accounts are connected, so this report has no social data.")
    if rtype in ("revenue",):
        f = rev.data_flags(db, uid)
        if f["has_sample"]:
            notes.append(f"Revenue figures include SAMPLE records ({f['sample_entries']} of {f['entries']} entries).")
        if f["entries"] == 0:
            notes.append("No revenue entries have been recorded yet.")
    return notes


def _revenue(db, uid, days):
    s = rev.summary(db, uid, days)
    months = max(1, min(36, round(days / 30)))
    tr = rev.trends(db, uid, "monthly", max(months, 3))
    deals = rev.deals_overview(db, uid)
    secs = [_kv("Revenue summary", [("Total revenue (USD)", s["total"]), ("Previous period (USD)", s["previous_total"]),
                                    ("Change vs previous period (%)", s["change_pct"] if s["change_pct"] is not None else "n/a"),
                                    ("Received (USD)", s["received"]), ("Pending (USD)", s["pending"]),
                                    ("Top source", s["top_source"] or "n/a"),
                                    ("Revenue per 1,000 views (USD)", s["revenue_per_1k_views"] if s["revenue_per_1k_views"] is not None else "n/a")]),
            _sec("Revenue by source (USD)", ["Source", "Amount", "Share %"], [[x["source"], x["amount"], x["share_pct"]] for x in s["by_source"]], chart=True),
            _sec("Revenue by platform (USD)", ["Platform", "Amount"], [[x["platform"], x["amount"]] for x in s["by_platform"]]),
            _sec("Monthly revenue trend (USD)", ["Month", "Total", "Change %"] , [[x["period"], x["total"], x["change_pct"] if x["change_pct"] is not None else "n/a"] for x in tr["series"]], chart=True),
            _sec("Sponsorship deals", ["Brand", "Deal", "Status", "Value", "Received", "Pending"],
                 [[d["brand"], d["title"], d["status"], d["value"], d["received"], d["pending"]] for d in deals["deals"]])]
    return secs


def _audience(db, uid, days):
    a = an.audience(db, uid, None, days)
    secs = [_kv("Audience summary", [("Total followers", a["total_followers"]), ("Engagement rate (%)", a["engagement"]["engagement_rate"]),
                                     ("Interactions", a["engagement"]["interactions"]), ("Reach", a["engagement"]["reach"] if a["engagement"]["reach"] is not None else "n/a"),
                                     ("Impressions", a["engagement"]["impressions"] if a["engagement"]["impressions"] is not None else "n/a")])]
    if a["age"]:
        secs += [_sec("Age distribution (%)", ["Age group", "Share %"], [[x["name"], x["value"]] for x in a["age"]], chart=True),
                 _sec("Gender distribution (%)", ["Gender", "Share %"], [[x["name"], x["value"]] for x in a["gender"]]),
                 _sec("Top locations (%)", ["Location", "Share %"], [[x["name"], x["value"]] for x in a["geo"]]),
                 _sec("Device usage (%)", ["Device", "Share %"], [[x["name"], x["value"]] for x in a["device"]]),
                 _sec("Most active hours", ["Hour", "Activity index"], [[h["label"], h["activity"]] for h in sorted(a["active_hours"], key=lambda x: -x["activity"])[:6]])]
    secs.append(_sec("Engagement by platform", ["Platform", "Posts", "Avg engagement %"], [[x["platform"], x["posts"], x["engagement_rate"]] for x in a["engagement"]["by_platform"]]))
    if a["insights"]:
        secs.append(_sec("Insights", ["Insight"], [[i] for i in a["insights"]]))
    return secs


def _engagement(db, uid, days):
    e, t = an.engagement(db, uid, None, days), an.trends(db, uid, None, days)
    x = e["totals"]
    return [_kv("Engagement summary", [("Posts", x["posts"]), ("Views", x["views"]), ("Likes", x["likes"]), ("Comments", x["comments"]), ("Shares", x["shares"]),
                                       ("Saves", x["saves"] if x["saves"] is not None else "n/a"), ("Engagement rate (%)", x["engagement_rate"])]),
            _sec("Engagement by platform", ["Platform", "Posts", "Views", "Interactions", "Avg engagement %"], [[p["platform"], p["posts"], p["views"], p["interactions"], p["engagement_rate"]] for p in e["by_platform"]], chart=True),
            _sec("Weekly engagement trend", ["Week starting", "Posts", "Views", "Engagement %"], [[w["week_start"], w["posts"], w["views"], w["engagement_rate"]] for w in t["weekly"]]),
            _sec("Best weekday", ["Weekday", "Posts", "Avg engagement %"], [[w["day"], w["posts"], w["avg_engagement_rate"]] for w in t["weekday"]])]


def _content(db, uid, days):
    e = an.engagement(db, uid, None, days)
    cols = ["Title", "Platform", "Type", "Published", "Views", "Likes", "Comments", "Shares", "Engagement %"]
    row = lambda p: [p["title"], p["platform"], p["post_type"], p["published_at"][:10], p["views"], p["likes"], p["comments"], p["shares"], p["engagement_rate"]]  # noqa: E731
    secs = [_sec("Top-performing content", cols, [row(p) for p in e["top_content"]]),
            _sec("Engagement by content type", ["Type", "Posts", "Avg engagement %"], [[x["type"], x["posts"], x["engagement_rate"]] for x in e["by_content_type"]])]
    if e["lowest_content"]:
        secs.append(_sec("Lowest-performing content", cols, [row(p) for p in e["lowest_content"]]))
    return secs


def build(db: Session, user, report_type: str, days: int) -> dict:
    fn = {"revenue": _revenue, "audience": _audience, "engagement": _engagement, "content": _content}[report_type]
    return {"type": report_type, "title": TYPES[report_type], "days": days, "generated_at": datetime.utcnow().strftime("%Y-%m-%d %H:%M UTC"),
            "generated_for": user.full_name, "notes": _notes(db, user.id, report_type), "sections": fn(db, user.id, days)}
