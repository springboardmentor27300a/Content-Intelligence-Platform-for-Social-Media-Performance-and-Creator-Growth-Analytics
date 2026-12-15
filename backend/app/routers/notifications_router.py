from fastapi import APIRouter, Depends
from app.database import db
from app.auth import get_current_user
from app.live_social import get_user_handles_map, list_tracked_handles

router = APIRouter(prefix="/notifications", tags=["Notification & Reporting"])
_READ_IDS: set[str] = set()


@router.get("")
def get_notifications(current_user: dict = Depends(get_current_user)):
    items = list(db.notifications)
    email = current_user.get("email", "")

    # Add real dynamic notifications from this user's linked live handles
    user_handles = get_user_handles_map(email)
    for plat, entry in user_handles.items():
        if entry.get("handle"):
            nid = f"live_handle_{email}_{plat}"
            items.append({
                "id": nid,
                "title": f"{plat} Handle Linked: {entry['handle']}",
                "message": entry.get("last_live_status") or f"Last synced: {entry.get('last_synced', 'Just now')}",
                "category": "social_sync",
                "timestamp": entry.get("last_synced") or "Live",
                "read": nid in _READ_IDS,
                "badge": "Live Handle",
            })

    # Add real notifications for Agency/Marketing tracked handles
    for th in list_tracked_handles(email):
        nid = f"tracked_{th['id']}"
        items.append({
            "id": nid,
            "title": f"Tracked {th['platform']}: {th['handle']}",
            "message": f"{(th.get('followers_count') or 0):,} subscribers • Peak Reach: {th.get('peak_time') or '—'}",
            "category": "social_sync",
            "timestamp": th.get("last_synced") or "Live",
            "read": nid in _READ_IDS,
            "badge": "Roster Live",
        })

    return items


@router.post("/{id}/read")
def mark_read(id: str):
    _READ_IDS.add(id)
    notif = next((n for n in db.notifications if n["id"] == id), None)
    if notif:
        notif["read"] = True
    return {"status": "ok"}


@router.post("/mark-all-read")
def mark_all_read(current_user: dict = Depends(get_current_user)):
    for n in get_notifications(current_user):
        _READ_IDS.add(n["id"])
    for n in db.notifications:
        n["read"] = True
    return {"status": "ok", "message": "All notifications marked as read."}
