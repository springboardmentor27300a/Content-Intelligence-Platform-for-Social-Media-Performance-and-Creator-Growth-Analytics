from fastapi import APIRouter, HTTPException, Query
from typing import Optional, List
from app.database import db
import uuid

router = APIRouter(prefix="/content", tags=["Content Analytics & Performance"])

@router.get("")
def get_contents(
    platform: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: Optional[str] = "views",
    search: Optional[str] = None
):
    items = list(db.contents)
    
    if platform and platform != "All":
        items = [i for i in items if i["platform"].lower() == platform.lower()]
    
    if status and status != "All":
        items = [i for i in items if i["status"].lower() == status.lower()]
        
    if search:
        s = search.lower()
        items = [i for i in items if s in i["title"].lower() or any(s in tag.lower() for tag in i.get("hashtags", []))]

    if sort_by == "views":
        items.sort(key=lambda x: x["metrics"]["views"], reverse=True)
    elif sort_by == "engagement":
        items.sort(key=lambda x: x["metrics"]["engagement_rate"], reverse=True)
    elif sort_by == "watch_time":
        items.sort(key=lambda x: x["metrics"]["watch_time_hours"], reverse=True)
    elif sort_by == "hook_score":
        items.sort(key=lambda x: x.get("hook_score", 0), reverse=True)
    
    return items

@router.get("/top-performing")
def get_top_performing():
    sorted_items = sorted(db.contents, key=lambda x: x["metrics"]["views"], reverse=True)
    return {
        "viral_leader": sorted_items[0] if len(sorted_items) > 0 else None,
        "runner_up": sorted_items[1] if len(sorted_items) > 1 else None,
        "highest_engagement": max(db.contents, key=lambda x: x["metrics"]["engagement_rate"]),
        "highest_retention": max(db.contents, key=lambda x: x["metrics"]["watch_time_hours"])
    }

@router.get("/compare")
def compare_content(id1: str = Query(..., description="First content ID"), id2: str = Query(..., description="Second content ID")):
    item1 = next((c for c in db.contents if c["id"] == id1), None)
    item2 = next((c for c in db.contents if c["id"] == id2), None)
    
    if not item1 or not item2:
        raise HTTPException(status_code=404, detail="One or both content items not found for comparison")
    
    # Calculate differentials
    views_diff = item1["metrics"]["views"] - item2["metrics"]["views"]
    eng_diff = round(item1["metrics"]["engagement_rate"] - item2["metrics"]["engagement_rate"], 2)
    hook_diff = item1["hook_score"] - item2["hook_score"]
    
    # Gen-Z automated verdict
    if item1["metrics"]["views"] > item2["metrics"]["views"]:
        winner = item1["title"]
        verdict = f"'{item1['title']}' crushed with {abs(views_diff):,} more views thanks to an aggressive {item1['hook_score']}/100 3-second hook retention! 🚀"
    else:
        winner = item2["title"]
        verdict = f"'{item2['title']}' outperformed with +{abs(eng_diff)}% higher community bookmark/share ratio! 💅"

    return {
        "content_a": item1,
        "content_b": item2,
        "comparison": {
            "views_diff": views_diff,
            "engagement_rate_diff": eng_diff,
            "hook_score_diff": hook_diff,
            "winner_title": winner,
            "genz_verdict": verdict,
            "shares_ratio": round(item1["metrics"]["shares"] / (item2["metrics"]["shares"] or 1), 2),
            "saves_ratio": round(item1["metrics"]["saves"] / (item2["metrics"]["saves"] or 1), 2)
        }
    }

@router.get("/{id}")
def get_content_by_id(id: str):
    item = next((c for c in db.contents if c["id"] == id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Content item not found")
    return item

@router.post("")
def create_content(payload: dict):
    new_id = f"cnt_{uuid.uuid4().hex[:4]}"
    new_item = {
        "id": new_id,
        "title": payload.get("title", "Untitled Drop"),
        "platform": payload.get("platform", "TikTok"),
        "content_type": payload.get("content_type", "Short"),
        "url": payload.get("url", f"https://creatoriq.io/preview/{new_id}"),
        "thumbnail": payload.get("thumbnail", "https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&auto=format&fit=crop&q=80"),
        "published_at": payload.get("published_at", "Just now"),
        "metrics": payload.get("metrics", {
            "views": 15000,
            "likes": 2100,
            "comments": 140,
            "shares": 380,
            "saves": 560,
            "watch_time_hours": 120.0,
            "reach": 22000,
            "engagement_rate": 9.5
        }),
        "status": payload.get("status", "Trending"),
        "hook_score": payload.get("hook_score", 90),
        "hashtags": payload.get("hashtags", ["#ViralDrop", "#NewPost"])
    }
    db.contents.insert(0, new_item)
    return new_item
