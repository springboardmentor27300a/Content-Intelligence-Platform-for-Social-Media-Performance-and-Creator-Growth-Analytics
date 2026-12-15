from fastapi import APIRouter
from app.database import db

router = APIRouter(prefix="/audience", tags=["Audience Analytics & Demographics"])

@router.get("/overview")
def get_audience_overview():
    total_followers = sum(p["followers_count"] for p in db.platforms if p["connected"])
    return {
        "total_followers": total_followers,
        "monthly_net_gain": "+142,800 followers",
        "retention_rate": "89.4%",
        "superfan_index": "24.6% loyal returnees 🌟",
        "demographics": db.audience_demographics
    }

@router.get("/demographics")
def get_demographics():
    return db.audience_demographics

@router.get("/active-hours")
def get_active_hours():
    return db.audience_demographics["active_hours_peak"]

@router.get("/growth-velocity")
def get_growth_velocity():
    # 12-month historical follower growth
    months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec (Est.)"]
    base = 1800000
    curve = []
    for i, m in enumerate(months):
        base += int((150000 + (i * 24000)) * (1.0 + (0.1 if i in [5, 6, 10] else 0.0)))
        curve.append({
            "month": m,
            "followers": base,
            "monthly_gain": int(150000 + (i * 24000))
        })
    return curve
