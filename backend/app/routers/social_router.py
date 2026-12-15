from fastapi import APIRouter, HTTPException, Depends
from typing import Optional
import datetime
import random

from app.database import db
from app.auth import get_current_user, get_user_unlocked_platforms, require_role
from app.user_db import PLATFORM_PRICES, get_db
from app.live_social import (
    USER_TOKEN_PLATFORMS,
    _mask_secret,
    save_admin_api_key,
    set_admin_platform_enabled,
    get_admin_api_config,
    get_user_handles_map,
    save_user_handle,
    fetch_live_for_user_handle,
    list_tracked_handles,
    add_or_refresh_tracked_handle,
    refresh_tracked_handle_by_id,
    delete_tracked_handle,
)

router = APIRouter(prefix="/social", tags=["Social Media Integration"])


def _annotate_platform(
    p: dict,
    unlocked: list[str],
    role: str,
    user_handles_map: dict,
) -> dict:
    is_admin = role == "Administrator"
    is_unlocked = is_admin or (p["platform"] in unlocked)
    admin_cfg = get_admin_api_config(p["platform"])
    admin_online = bool(admin_cfg["enabled"]) if admin_cfg.get("in_db") else bool(p["connected"])
    is_live = is_unlocked and admin_online
    price = PLATFORM_PRICES.get(p["platform"], 1499)

    user_entry = user_handles_map.get(p["platform"])
    has_custom_handle = bool(user_entry and user_entry.get("handle"))
    requires_user_token = p["platform"] in USER_TOKEN_PLATFORMS
    has_user_token = bool(user_entry and user_entry.get("has_user_token"))
    user_token_masked = _mask_secret(user_entry.get("access_token", "")) if has_user_token else ""

    if not is_unlocked:
        return {
            **p,
            "connected": False,
            "admin_online": admin_online,
            "unlocked": False,
            "is_live": False,
            "can_manage": is_admin,
            "price_inr": price,
            "api_health": "Locked",
            "last_synced": "Pay & get Admin approval",
            "has_api_key": admin_cfg.get("has_token", False),
            "token_masked": "",
            "api_status_note": admin_cfg.get("last_live_status", ""),
            "has_custom_handle": False,
            "requires_user_token": requires_user_token,
            "has_user_token": False,
            "user_token_masked": "",
            "views_count": 0,
        }

    # For non-admin users, show THEIR own handle & synced metrics (not Admin's or another user's)
    display_handle = (
        user_entry["handle"]
        if has_custom_handle
        else ("Global Key Only" if is_admin else "No handle set")
    )
    display_followers = (
        user_entry["followers_count"]
        if (has_custom_handle and user_entry.get("followers_count", 0) > 0)
        else 0
    )
    display_last_synced = (
        user_entry["last_synced"]
        if (has_custom_handle and user_entry.get("last_synced"))
        else ("Configured" if (is_admin and admin_cfg.get("has_token")) else "Not synced yet")
    )
    live_detail = (
        user_entry["last_live_status"]
        if (has_custom_handle and user_entry.get("last_live_status"))
        else admin_cfg.get("last_live_status", "")
    )

    return {
        **p,
        "connected": admin_online,
        "handle": display_handle,
        "followers_count": display_followers,
        "views_count": user_entry.get("views_count", 0) if user_entry else 0,
        "videos": user_entry.get("videos", []) if user_entry else [],
        "last_synced": display_last_synced,
        "admin_online": admin_online,
        "unlocked": True,
        "is_live": is_live,
        "can_manage": is_admin,
        "price_inr": price,
        "has_api_key": admin_cfg.get("has_token", False),
        "token_masked": admin_cfg.get("token_masked", "") if is_admin else "",
        "api_status_note": live_detail,
        "has_custom_handle": has_custom_handle,
        "requires_user_token": requires_user_token,
        "has_user_token": has_user_token,
        "user_token_masked": user_token_masked,
    }


@router.get("/platforms")
def get_platforms(current_user: dict = Depends(get_current_user)):
    unlocked = get_user_unlocked_platforms(current_user)
    role = current_user.get("role", "Creator")
    user_handles = get_user_handles_map(current_user["email"])
    return [_annotate_platform(p, unlocked, role, user_handles) for p in db.platforms]


@router.post("/connect/{platform_name}")
def connect_platform(
    platform_name: str,
    payload: Optional[dict] = None,
    admin_user: dict = Depends(require_role(["Administrator"])),
):
    """Admin-only: Globally configure API Key / Token (no handle) and bring platform live."""
    match = next(
        (p for p in db.platforms if p["platform"].lower() == platform_name.lower()),
        None,
    )
    if not match:
        raise HTTPException(status_code=404, detail="Platform not recognized")

    if match["platform"] in USER_TOKEN_PLATFORMS:
        cfg = set_admin_platform_enabled(match["platform"], True)
    else:
        api_key = (payload or {}).get("api_key_or_token", "")
        cfg = save_admin_api_key(match["platform"], api_key, enabled=True)

    match["connected"] = True
    match["last_synced"] = "Just now"
    match["api_health"] = "Optimal"
    if match["followers_count"] == 0:
        match["followers_count"] = random.randint(120000, 650000)
        match["growth_rate_30d"] = "+16.4%"

    db.notifications.insert(
        0,
        {
            "id": f"notif_conn_{platform_name.lower()}",
            "title": f"{match['platform']} API Key Updated",
            "message": (
                f"Administrator saved live API key for {match['platform']}."
                if cfg.get("has_token")
                else f"Administrator enabled {match['platform']} in Demo Mode."
            ),
            "category": "social_sync",
            "timestamp": "Just now",
            "read": False,
            "badge": "API Live",
        },
    )

    unlocked = get_user_unlocked_platforms(admin_user)
    user_handles = get_user_handles_map(admin_user["email"])
    return {
        "status": "connected",
        "platform": _annotate_platform(match, unlocked, admin_user["role"], user_handles),
        "message": (
            f"{match['platform']} API Key saved & Live!"
            if cfg.get("has_token")
            else f"{match['platform']} is now Online (Demo Mode)."
        ),
    }


@router.post("/disconnect/{platform_name}")
def disconnect_platform(
    platform_name: str,
    admin_user: dict = Depends(require_role(["Administrator"])),
):
    """Admin-only: Globally disconnect / take a platform API offline."""
    match = next(
        (p for p in db.platforms if p["platform"].lower() == platform_name.lower()),
        None,
    )
    if not match:
        raise HTTPException(status_code=404, detail="Platform not recognized")

    set_admin_platform_enabled(match["platform"], False)
    match["connected"] = False
    match["api_health"] = "Disconnected"
    match["last_synced"] = "Offline (Admin)"
    unlocked = get_user_unlocked_platforms(admin_user)
    user_handles = get_user_handles_map(admin_user["email"])
    return {
        "status": "disconnected",
        "platform": _annotate_platform(match, unlocked, admin_user["role"], user_handles),
        "message": f"{match['platform']} API taken offline by Administrator.",
    }


@router.post("/handle/{platform_name}")
def save_my_handle(
    platform_name: str,
    payload: dict,
    current_user: dict = Depends(get_current_user),
):
    """Per-user: Creator / Agency / Marketing saves THEIR own handle and fetches live stats using Admin's key."""
    unlocked = get_user_unlocked_platforms(current_user)
    role = current_user.get("role", "Creator")
    match = next(
        (p for p in db.platforms if p["platform"].lower() == platform_name.lower()),
        None,
    )
    if not match:
        raise HTTPException(status_code=404, detail="Platform not recognized")
    if role != "Administrator" and match["platform"] not in unlocked:
        raise HTTPException(
            status_code=403,
            detail=f"{match['platform']} API is locked for your plan.",
        )

    handle_input = (payload.get("handle") or "").strip()
    token_input = (payload.get("access_token") or "").strip()
    if not handle_input:
        raise HTTPException(status_code=400, detail="Handle / Account ID cannot be empty.")

    # Save the user's handle & optional user access token
    saved_entry = save_user_handle(
        user_email=current_user["email"],
        platform=match["platform"],
        handle=handle_input,
        access_token=token_input if token_input else None,
    )

    # Attempt live fetch using user's token (for IG/FB) or Admin's global key + this user's handle
    live_res = fetch_live_for_user_handle(
        match["platform"],
        handle_input,
        user_token=saved_entry.get("access_token", ""),
    )
    if live_res.get("live"):
        save_user_handle(
            user_email=current_user["email"],
            platform=match["platform"],
            handle=live_res.get("handle") or handle_input,
            followers_count=live_res["followers_count"],
            views_count=live_res.get("views_count", 0),
            last_live_status=live_res["detail"],
            last_synced="Just now (Live API)",
            videos=live_res.get("videos", []),
        )
        msg = f"Live! {live_res['detail']}"
    else:
        save_user_handle(
            user_email=current_user["email"],
            platform=match["platform"],
            handle=handle_input,
            last_live_status=live_res.get("reason", "Saved"),
            last_synced="Saved (Not Live)",
        )
        msg = f"Handle '{handle_input}' saved. {live_res.get('reason', '')}"

    user_handles = get_user_handles_map(current_user["email"])
    return {
        "status": "saved",
        "live": live_res.get("live", False),
        "platform": _annotate_platform(match, unlocked, role, user_handles),
        "message": msg,
    }


@router.get("/videos")
def get_user_video_analysis(current_user: dict = Depends(get_current_user)):
    """Return real fetched 5-video analysis, day-of-week breakdown, and up to 15 videos for comparison."""
    user_handles = get_user_handles_map(current_user["email"])
    yt = user_handles.get("YouTube") or {}
    all_videos = yt.get("videos") or []
    videos = all_videos[:5]

    if not videos:
        return {
            "has_videos": False,
            "handle": yt.get("handle", ""),
            "videos": [],
            "all_videos": [],
            "day_breakdown": [],
            "peak_reach": None,
            "totals": {"views": 0, "likes": 0, "comments": 0, "avg_engagement": 0.0, "like_comment_ratio": 0.0},
        }

    top_video = max(videos, key=lambda v: v.get("views", 0))
    total_views = sum(v.get("views", 0) for v in videos)
    total_likes = sum(v.get("likes", 0) for v in videos)
    total_comments = sum(v.get("comments", 0) for v in videos)
    avg_eng = round(sum(v.get("engagement_rate", 0.0) for v in videos) / len(videos), 2)
    lc_ratio = round(total_likes / total_comments, 1) if total_comments else 0.0

    # Real Day-of-Week upload performance across all fetched real videos
    day_order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    day_buckets = {}
    for v in all_videos:
        d = v.get("published_day") or "Unknown"
        if d == "—":
            continue
        if d not in day_buckets:
            day_buckets[d] = {"day": d[:3], "full_day": d, "uploads": 0, "total_views": 0, "eng_sum": 0.0}
        day_buckets[d]["uploads"] += 1
        day_buckets[d]["total_views"] += v.get("views", 0)
        day_buckets[d]["eng_sum"] += v.get("engagement_rate", 0.0)

    day_breakdown = []
    for d in day_order:
        if d in day_buckets:
            b = day_buckets[d]
            day_breakdown.append({
                "day": b["day"],
                "full_day": b["full_day"],
                "uploads": b["uploads"],
                "avg_views": round(b["total_views"] / b["uploads"]),
                "avg_engagement": round(b["eng_sum"] / b["uploads"], 2),
            })

    return {
        "has_videos": True,
        "handle": yt.get("handle", ""),
        "subscribers": yt.get("followers_count", 0),
        "channel_views": yt.get("views_count", 0),
        "videos": videos,
        "all_videos": all_videos,
        "day_breakdown": day_breakdown,
        "peak_reach": {
            "best_video_title": top_video.get("title", ""),
            "best_time": top_video.get("published_time", "—"),
            "best_day": top_video.get("published_day", "—"),
            "best_views": top_video.get("views", 0),
        },
        "totals": {
            "views": total_views,
            "likes": total_likes,
            "comments": total_comments,
            "avg_engagement": avg_eng,
            "like_comment_ratio": lc_ratio,
        },
    }


@router.get("/tracked-handles")
def get_tracked_handles(current_user: dict = Depends(get_current_user)):
    items = list_tracked_handles(current_user["email"])
    total_followers = sum(i.get("followers_count", 0) for i in items)
    total_views = sum(i.get("views_count", 0) for i in items)
    return {
        "items": items,
        "count": len(items),
        "total_followers": total_followers,
        "total_views": total_views,
    }


@router.post("/tracked-handles")
def create_tracked_handle(payload: dict, current_user: dict = Depends(get_current_user)):
    platform = (payload.get("platform") or "YouTube").strip()
    handle = (payload.get("handle") or "").strip()
    label = (payload.get("label") or "").strip()
    if not handle:
        raise HTTPException(status_code=400, detail="Handle / Channel ID is required.")
    unlocked = get_user_unlocked_platforms(current_user)
    role = current_user.get("role", "Creator")
    if role != "Administrator" and platform not in unlocked:
        raise HTTPException(status_code=403, detail=f"{platform} API is not unlocked for your plan.")
    return add_or_refresh_tracked_handle(current_user["email"], platform, handle, label)


@router.post("/tracked-handles/{handle_id}/refresh")
def refresh_tracked_handle(handle_id: int, current_user: dict = Depends(get_current_user)):
    res = refresh_tracked_handle_by_id(current_user["email"], handle_id)
    if not res:
        raise HTTPException(status_code=404, detail="Tracked handle not found.")
    return res


@router.delete("/tracked-handles/{handle_id}")
def remove_tracked_handle(handle_id: int, current_user: dict = Depends(get_current_user)):
    ok = delete_tracked_handle(current_user["email"], handle_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Tracked handle not found.")
    return {"status": "deleted", "id": handle_id}


@router.post("/sync/{platform_name}")
def sync_platform(
    platform_name: str,
    current_user: dict = Depends(get_current_user),
):
    unlocked = get_user_unlocked_platforms(current_user)
    role = current_user.get("role", "Creator")
    match = next(
        (p for p in db.platforms if p["platform"].lower() == platform_name.lower()),
        None,
    )
    if not match:
        raise HTTPException(status_code=404, detail="Platform not recognized")
    if role != "Administrator" and match["platform"] not in unlocked:
        raise HTTPException(
            status_code=403,
            detail=f"{match['platform']} API is locked for your plan.",
        )

    admin_cfg = get_admin_api_config(match["platform"])
    admin_online = bool(admin_cfg["enabled"]) if admin_cfg.get("in_db") else bool(match["connected"])
    if not admin_online:
        raise HTTPException(
            status_code=400,
            detail=f"{match['platform']} API is currently offline (Administrator controlled).",
        )

    user_handles = get_user_handles_map(current_user["email"])
    user_entry = user_handles.get(match["platform"])
    user_handle = user_entry["handle"] if user_entry else ""
    user_token = user_entry.get("access_token", "") if user_entry else ""

    live_res = fetch_live_for_user_handle(match["platform"], user_handle, user_token=user_token)
    if live_res.get("live"):
        old_followers = user_entry["followers_count"] if user_entry else 0
        new_followers = live_res["followers_count"]
        gained = max(0, new_followers - old_followers) if old_followers else 0
        save_user_handle(
            user_email=current_user["email"],
            platform=match["platform"],
            handle=live_res.get("handle") or user_handle,
            followers_count=new_followers,
            views_count=live_res.get("views_count", 0),
            last_live_status=live_res["detail"],
            last_synced="Just now (Live API)",
            videos=live_res.get("videos", []),
        )
        msg = live_res["detail"]
    else:
        gained = 0
        if user_entry and user_entry.get("handle"):
            save_user_handle(
                user_email=current_user["email"],
                platform=match["platform"],
                handle=user_entry["handle"],
                last_live_status=live_res.get("reason", "Not connected"),
                last_synced="Checked",
            )
        msg = live_res.get("reason", f"{match['platform']} is not live yet.")

    user_handles = get_user_handles_map(current_user["email"])
    return {
        "status": "synced",
        "live": live_res.get("live", False),
        "platform": _annotate_platform(match, unlocked, role, user_handles),
        "followers_gained_since_last_sync": gained,
        "sync_timestamp": datetime.datetime.utcnow().isoformat(),
        "message": msg,
    }


@router.post("/sync-all")
def sync_all_platforms(current_user: dict = Depends(get_current_user)):
    unlocked = get_user_unlocked_platforms(current_user)
    role = current_user.get("role", "Creator")
    user_handles = get_user_handles_map(current_user["email"])
    synced_list = []
    live_count = 0
    total_gained = 0

    for p in db.platforms:
        admin_cfg = get_admin_api_config(p["platform"])
        admin_online = bool(admin_cfg["enabled"]) if admin_cfg.get("in_db") else bool(p["connected"])
        if admin_online and (role == "Administrator" or p["platform"] in unlocked):
            user_entry = user_handles.get(p["platform"])
            user_handle = user_entry["handle"] if user_entry else ""
            user_token = user_entry.get("access_token", "") if user_entry else ""
            live_res = fetch_live_for_user_handle(p["platform"], user_handle, user_token=user_token)
            if live_res.get("live"):
                old_f = user_entry["followers_count"] if user_entry else 0
                new_f = live_res["followers_count"]
                g = max(0, new_f - old_f) if old_f else 0
                save_user_handle(
                    user_email=current_user["email"],
                    platform=p["platform"],
                    handle=live_res.get("handle") or user_handle,
                    followers_count=new_f,
                    views_count=live_res.get("views_count", 0),
                    last_live_status=live_res["detail"],
                    last_synced="Just now (Live API)",
                    videos=live_res.get("videos", []),
                )
                live_count += 1
                total_gained += g
            else:
                if user_entry and user_entry.get("handle"):
                    save_user_handle(
                        user_email=current_user["email"],
                        platform=p["platform"],
                        handle=user_entry["handle"],
                        last_live_status=live_res.get("reason", "Not connected"),
                        last_synced="Checked",
                    )
            synced_list.append(p["platform"])

    return {
        "synced_platforms": synced_list,
        "live_count": live_count,
        "total_new_followers": total_gained,
        "message": (
            f"Synced {len(synced_list)} platform(s) ({live_count} live API)!"
            if synced_list
            else "No live platforms available to sync."
        ),
    }


# ---------------------------------------------------------------------------
# Agency Deliverables & Creator Contracts (SQLite Persistent)
# ---------------------------------------------------------------------------

@router.get("/agency/deliverables")
def list_agency_deliverables(current_user: dict = Depends(get_current_user)):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM agency_deliverables WHERE user_email = ? ORDER BY id DESC",
            (current_user["email"],),
        ).fetchall()
    return [dict(r) for r in rows]


@router.post("/agency/deliverables")
def create_agency_deliverable(payload: dict, current_user: dict = Depends(get_current_user)):
    creator_handle = (payload.get("creator_handle") or "").strip()
    brand_name = (payload.get("brand_name") or "").strip()
    deliverable = (payload.get("deliverable") or "").strip()
    if not creator_handle or not brand_name or not deliverable:
        raise HTTPException(status_code=400, detail="Creator handle, brand name, and deliverable are required.")
    deal_val = int(payload.get("deal_value_inr") or 0)
    comm_pct = int(payload.get("commission_pct") or 15)
    due_date = (payload.get("due_date") or "").strip()
    now_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")

    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO agency_deliverables
            (user_email, creator_handle, brand_name, deliverable, deal_value_inr, commission_pct, due_date, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'In Progress', ?)
            """,
            (current_user["email"], creator_handle, brand_name, deliverable, deal_val, comm_pct, due_date, now_str),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM agency_deliverables WHERE id = ?", (cur.lastrowid,)).fetchone()
    return dict(row)


@router.patch("/agency/deliverables/{item_id}")
def update_agency_deliverable_status(item_id: int, payload: dict, current_user: dict = Depends(get_current_user)):
    new_status = (payload.get("status") or "").strip()
    if new_status not in ("In Progress", "Delivered", "Approved"):
        raise HTTPException(status_code=400, detail="Invalid status.")
    with get_db() as conn:
        cur = conn.execute(
            "UPDATE agency_deliverables SET status = ? WHERE id = ? AND user_email = ?",
            (new_status, item_id, current_user["email"]),
        )
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Deliverable not found.")
        row = conn.execute("SELECT * FROM agency_deliverables WHERE id = ?", (item_id,)).fetchone()
    return dict(row)


@router.delete("/agency/deliverables/{item_id}")
def delete_agency_deliverable(item_id: int, current_user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cur = conn.execute(
            "DELETE FROM agency_deliverables WHERE id = ? AND user_email = ?",
            (item_id, current_user["email"]),
        )
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Deliverable not found.")
    return {"status": "deleted", "id": item_id}


# ---------------------------------------------------------------------------
# Marketing PR & Campaign Manager (SQLite Persistent)
# ---------------------------------------------------------------------------

@router.get("/marketing/campaigns")
def list_marketing_campaigns(current_user: dict = Depends(get_current_user)):
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM marketing_campaigns WHERE user_email = ? ORDER BY id DESC",
            (current_user["email"],),
        ).fetchall()
    return [dict(r) for r in rows]


@router.post("/marketing/campaigns")
def create_marketing_campaign(payload: dict, current_user: dict = Depends(get_current_user)):
    name = (payload.get("campaign_name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Campaign name is required.")
    ctype = (payload.get("campaign_type") or "PR Launch").strip()
    target_handle = (payload.get("target_handle") or "").strip()
    budget = int(payload.get("budget_inr") or 0)
    target_reach = int(payload.get("target_reach") or 0)
    notes = (payload.get("notes") or "").strip()
    status_val = (payload.get("status") or "Active").strip()
    now_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")

    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO marketing_campaigns
            (user_email, campaign_name, campaign_type, target_handle, budget_inr, target_reach, status, notes, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (current_user["email"], name, ctype, target_handle, budget, target_reach, status_val, notes, now_str),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM marketing_campaigns WHERE id = ?", (cur.lastrowid,)).fetchone()
    return dict(row)


@router.patch("/marketing/campaigns/{item_id}")
def update_marketing_campaign_status(item_id: int, payload: dict, current_user: dict = Depends(get_current_user)):
    new_status = (payload.get("status") or "").strip()
    if new_status not in ("Planned", "Active", "Paused", "Completed"):
        raise HTTPException(status_code=400, detail="Invalid campaign status.")
    with get_db() as conn:
        cur = conn.execute(
            "UPDATE marketing_campaigns SET status = ? WHERE id = ? AND user_email = ?",
            (new_status, item_id, current_user["email"]),
        )
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Campaign not found.")
        row = conn.execute("SELECT * FROM marketing_campaigns WHERE id = ?", (item_id,)).fetchone()
    return dict(row)


@router.delete("/marketing/campaigns/{item_id}")
def delete_marketing_campaign(item_id: int, current_user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cur = conn.execute(
            "DELETE FROM marketing_campaigns WHERE id = ? AND user_email = ?",
            (item_id, current_user["email"]),
        )
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Campaign not found.")
    return {"status": "deleted", "id": item_id}
