from datetime import datetime
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends

from app.auth import get_current_user
from app.database import db
from app.user_db import get_db

router = APIRouter(prefix="/revenue", tags=["Revenue & Sponsorship Analytics"])

REVENUE_SOURCES = [
    "Sponsorships",
    "Ad Revenue",
    "Affiliate",
    "Memberships",
    "Merchandise",
]


@router.get("/summary")
def get_revenue_summary(current_user: dict = Depends(get_current_user)):
    email = current_user["email"]
    with get_db() as conn:
        rows = conn.execute(
            "SELECT deal_value, status, source FROM sponsorship_deals WHERE user_email = ?",
            (email,),
        ).fetchall()

    total_deals = sum(float(r["deal_value"] or 0) for r in rows)
    paid_deals = sum(float(r["deal_value"] or 0) for r in rows if r["status"] == "Payment Received")
    pending_deals = sum(float(r["deal_value"] or 0) for r in rows if r["status"] != "Payment Received")

    breakdown = {src: 0.0 for src in REVENUE_SOURCES}
    for r in rows:
        src = r["source"] if r["source"] in breakdown else "Sponsorships"
        breakdown[src] += float(r["deal_value"] or 0)

    return {
        "total_revenue_ytd": round(total_deals, 2),
        "monthly_run_rate": round(total_deals / 12, 2) if total_deals else 0.0,
        "total_deals_value": round(total_deals, 2),
        "payouts_cleared": round(paid_deals, 2),
        "pending_payouts": round(pending_deals, 2),
        "average_deal_size": round(total_deals / len(rows), 2) if rows else 0.0,
        "growth_mom": f"{len(rows)} Deal(s)" if rows else "0 Deals",
        "sources_breakdown": breakdown,
    }


@router.get("/deals")
def get_deals(
    status: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    email = current_user["email"]
    with get_db() as conn:
        if status and status != "All":
            rows = conn.execute(
                "SELECT * FROM sponsorship_deals WHERE user_email = ? AND LOWER(status) = LOWER(?) ORDER BY id DESC",
                (email, status),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM sponsorship_deals WHERE user_email = ? ORDER BY id DESC",
                (email,),
            ).fetchall()
    return [dict(r) for r in rows]


@router.post("/deal")
def create_deal(payload: dict, current_user: dict = Depends(get_current_user)):
    brand_name = (payload.get("brand_name") or "").strip()
    campaign_title = (payload.get("campaign_title") or "").strip()
    if not brand_name or not campaign_title:
        raise HTTPException(status_code=400, detail="Brand name and campaign title are required.")

    platform = (payload.get("platform") or "YouTube").strip()
    deal_value = float(payload.get("deal_value") or 0)
    status = (payload.get("status") or "In Discussion").strip()
    deliverables = (payload.get("deliverables") or "1x Video Integration").strip()
    due_date = (payload.get("due_date") or "").strip()
    source = (payload.get("source") or "Sponsorships").strip()
    now_str = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")

    with get_db() as conn:
        cur = conn.execute(
            """
            INSERT INTO sponsorship_deals
            (user_email, brand_name, campaign_title, platform, deal_value, status, deliverables, due_date, source, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (current_user["email"], brand_name, campaign_title, platform, deal_value, status, deliverables, due_date, source, now_str),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM sponsorship_deals WHERE id = ?", (cur.lastrowid,)).fetchone()

    db.notifications.insert(
        0,
        {
            "id": f"notif_deal_{cur.lastrowid}",
            "title": f"New Sponsorship Deal: {brand_name}",
            "message": f"{campaign_title} (₹{deal_value:,.0f}) logged on {platform}.",
            "category": "revenue",
            "timestamp": "Just now",
            "read": False,
            "badge": "Revenue",
        },
    )
    return dict(row)


@router.patch("/deal/{deal_id}/status")
def update_deal_status(deal_id: int, payload: dict, current_user: dict = Depends(get_current_user)):
    new_status = (payload.get("status") or "").strip()
    if new_status not in ("In Discussion", "Contract Signed", "Payment Received"):
        raise HTTPException(status_code=400, detail="Invalid deal status.")
    with get_db() as conn:
        cur = conn.execute(
            "UPDATE sponsorship_deals SET status = ? WHERE id = ? AND user_email = ?",
            (new_status, deal_id, current_user["email"]),
        )
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Deal not found.")
        row = conn.execute("SELECT * FROM sponsorship_deals WHERE id = ?", (deal_id,)).fetchone()
    return dict(row)


@router.delete("/deal/{deal_id}")
def delete_deal(deal_id: int, current_user: dict = Depends(get_current_user)):
    with get_db() as conn:
        cur = conn.execute(
            "DELETE FROM sponsorship_deals WHERE id = ? AND user_email = ?",
            (deal_id, current_user["email"]),
        )
        conn.commit()
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="Deal not found.")
    return {"status": "deleted", "id": deal_id}


@router.get("/monthly-history")
def get_monthly_revenue_history(current_user: dict = Depends(get_current_user)):
    email = current_user["email"]
    with get_db() as conn:
        rows = conn.execute(
            "SELECT deal_value, source, created_at FROM sponsorship_deals WHERE user_email = ? ORDER BY id ASC",
            (email,),
        ).fetchall()

    if not rows:
        return []

    buckets = {}
    for r in rows:
        month_key = (r["created_at"] or "")[:7] or "Current"
        if month_key not in buckets:
            buckets[month_key] = {"month": month_key, "sponsorships": 0.0, "ad_revenue": 0.0, "affiliate": 0.0, "total": 0.0}
        val = float(r["deal_value"] or 0)
        src = r["source"] or "Sponsorships"
        if src == "Ad Revenue":
            buckets[month_key]["ad_revenue"] += val
        elif src == "Affiliate":
            buckets[month_key]["affiliate"] += val
        else:
            buckets[month_key]["sponsorships"] += val
        buckets[month_key]["total"] += val

    return list(buckets.values())
