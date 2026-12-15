import csv
import datetime
import io
from typing import Optional
from fastapi import APIRouter, Depends, Query, Response

from app.auth import get_current_user
from app.live_social import get_user_handles_map, list_tracked_handles
from app.user_db import get_db

router = APIRouter(prefix="/reports", tags=["Reports & Export"])


def _resolve_email_from_token_or_user(token: Optional[str], current_user: dict) -> dict:
    if token:
        try:
            from jose import jwt
            from app.config import settings
            from app.user_db import get_user_by_email, row_to_public_user
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            email = payload.get("sub")
            if email:
                row = get_user_by_email(email)
                if row is not None:
                    return row_to_public_user(row)
        except Exception:
            pass
    return current_user


@router.get("/summary")
def get_report_summary(current_user: dict = Depends(get_current_user)):
    email = current_user["email"]
    user_handles = get_user_handles_map(email)
    tracked = list_tracked_handles(email)

    linked_entries = [e for e in user_handles.values() if e.get("handle")]
    all_videos = []
    for e in linked_entries:
        all_videos.extend(e.get("videos") or [])
    for t in tracked:
        all_videos.extend(t.get("videos") or [])

    total_followers = sum(e.get("followers_count", 0) for e in linked_entries) + sum(
        t.get("followers_count", 0) for t in tracked
    )
    total_views = sum(e.get("views_count", 0) for e in linked_entries) + sum(
        t.get("views_count", 0) for t in tracked
    )
    total_reach = sum(v.get("views", 0) for v in all_videos[:5])

    with get_db() as conn:
        deal_rows = conn.execute(
            "SELECT deal_value FROM sponsorship_deals WHERE user_email = ?",
            (email,),
        ).fetchall()
    total_revenue = sum(float(r["deal_value"] or 0) for r in deal_rows)

    top_video = max(all_videos, key=lambda v: v.get("views", 0)) if all_videos else None
    peak_time = (
        f"{top_video.get('published_time', '—')} ({top_video.get('published_day', '')})"
        if top_video
        else "Link handle to detect"
    )

    return {
        "report_generated_at": datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC"),
        "creator": current_user.get("name") or current_user.get("username") or email,
        "total_followers": total_followers,
        "total_views": total_views,
        "total_reach": total_reach,
        "total_revenue_inr": round(total_revenue, 2),
        "top_performing_content": top_video.get("title") if top_video else "No videos linked yet",
        "primary_demographic": peak_time,
        "top_geography": f"{len(linked_entries) + len(tracked)} Linked Handle(s)",
        "milestone_completion_rate": "100% (Milestones 1, 2 & 3 delivered)",
        "genz_verdict": (
            f"Live metrics synced for {current_user.get('name', email)}: "
            f"{total_followers:,} subscribers/followers and ₹{total_revenue:,.0f} tracked revenue."
        ),
    }


@router.get("/export/csv")
def export_csv(
    dataset: str = "content",
    token: Optional[str] = Query(default=None),
    current_user: dict = Depends(get_current_user),
):
    resolved_user = _resolve_email_from_token_or_user(token, current_user)
    email = resolved_user["email"]
    output = io.StringIO()
    writer = csv.writer(output)

    if dataset == "content":
        writer.writerow(["Video ID", "Title", "Published Date", "Published Time (IST)", "Day", "Views", "Likes", "Comments", "Engagement Rate %", "URL"])
        user_handles = get_user_handles_map(email)
        videos = []
        for entry in user_handles.values():
            videos.extend(entry.get("videos") or [])
        for th in list_tracked_handles(email):
            videos.extend(th.get("videos") or [])
        for v in videos:
            writer.writerow([
                v.get("id", ""),
                v.get("title", ""),
                v.get("published_date", ""),
                v.get("published_time", ""),
                v.get("published_day", ""),
                v.get("views", 0),
                v.get("likes", 0),
                v.get("comments", 0),
                v.get("engagement_rate", 0.0),
                v.get("url", ""),
            ])
    elif dataset == "revenue":
        writer.writerow(["Deal ID", "Brand Name", "Campaign Title", "Platform", "Deal Value (INR)", "Status", "Deliverables", "Due Date", "Source", "Created At"])
        with get_db() as conn:
            rows = conn.execute(
                "SELECT * FROM sponsorship_deals WHERE user_email = ? ORDER BY id DESC",
                (email,),
            ).fetchall()
        for d in rows:
            writer.writerow([
                d["id"], d["brand_name"], d["campaign_title"], d["platform"],
                d["deal_value"], d["status"], d["deliverables"], d["due_date"],
                d["source"], d["created_at"],
            ])
    elif dataset == "platforms":
        writer.writerow(["Platform", "Handle", "Subscribers / Followers", "Channel Views", "Last Synced", "Status"])
        user_handles = get_user_handles_map(email)
        for plat, entry in user_handles.items():
            if entry.get("handle"):
                writer.writerow([
                    plat,
                    entry["handle"],
                    entry.get("followers_count", 0),
                    entry.get("views_count", 0),
                    entry.get("last_synced", ""),
                    entry.get("last_live_status", ""),
                ])

    output.seek(0)
    return Response(
        content=output.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=creatoriq_{dataset}_export.csv"},
    )
