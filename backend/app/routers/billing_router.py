from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Optional
from app.auth import require_authenticated_user
from app.user_db import (
    ALL_PLATFORMS,
    PLATFORM_PRICES,
    create_payment_request,
    list_payment_requests,
)

router = APIRouter(prefix="/billing", tags=["Billing & Individual API Access (INR)"])


class UnlockPlatformRequest(BaseModel):
    platform: str
    payment_reference: Optional[str] = None


class SelectPlanRequest(BaseModel):
    plan_name: Optional[str] = None
    platforms: List[str]
    monthly_spend: Optional[int] = None
    payment_reference: Optional[str] = None


@router.get("/catalog")
def get_billing_catalog():
    """Return individual pay-per-API pricing and paid bundles in INR (no free tier)."""
    return {
        "currency": "INR",
        "symbol": "₹",
        "individual_apis": [
            {
                "platform": p,
                "price_inr": PLATFORM_PRICES[p],
                "billing_cycle": "monthly",
                "description": f"Unlock {p} analytics, sync pipeline, and campaign tracking.",
            }
            for p in ALL_PLATFORMS
        ],
        "bundles": [
            {
                "id": "youtube_only",
                "name": "YouTube Only",
                "price_inr": 1499,
                "max_platforms": 1,
                "platforms": ["YouTube"],
                "description": "Dedicated YouTube analytics & sponsorship tracking.",
            },
            {
                "id": "growth_3",
                "name": "Growth Bundle (3 APIs)",
                "price_inr": 3999,
                "max_platforms": 3,
                "platforms": ["YouTube", "Instagram", "TikTok"],
                "description": "YouTube, Instagram, and TikTok APIs unlocked.",
            },
            {
                "id": "all_6",
                "name": "Pro All-Access (All 6 APIs)",
                "price_inr": 6999,
                "max_platforms": 6,
                "platforms": ALL_PLATFORMS,
                "description": "Full access to all 6 social platform APIs.",
            },
        ],
    }


@router.get("/my-requests")
def get_my_payment_requests(
    current_user: dict = Depends(require_authenticated_user),
):
    """Return payment approval requests submitted by the current user."""
    return list_payment_requests(current_user["email"])


@router.post("/unlock-platform")
def request_unlock_individual_platform(
    req: UnlockPlatformRequest,
    current_user: dict = Depends(require_authenticated_user),
):
    """Submit a payment request for an individual platform API — requires Admin approval."""
    if req.platform not in ALL_PLATFORMS:
        raise HTTPException(status_code=404, detail="Platform not recognized.")

    current_unlocked = list(current_user.get("unlocked_platforms") or [])
    if req.platform in current_unlocked:
        raise HTTPException(
            status_code=400,
            detail=f"{req.platform} API is already unlocked on your account.",
        )

    existing_requests = list_payment_requests(current_user["email"])
    already_pending = any(
        r["status"] == "Pending"
        and req.platform in r["requested_platforms"]
        for r in existing_requests
    )
    if already_pending:
        raise HTTPException(
            status_code=400,
            detail=f"A payment request for {req.platform} is already awaiting Administrator approval.",
        )

    price = PLATFORM_PRICES[req.platform]
    created_req = create_payment_request(
        user=current_user,
        request_type="unlock_platform",
        requested_platforms=[req.platform],
        requested_plan=f"{req.platform} API Add-on",
        amount_inr=price,
        payment_reference=req.payment_reference,
    )
    return {
        "status": "pending_approval",
        "request": created_req,
        "user": current_user,
        "message": f"Payment of ₹{price:,} submitted! Waiting for Administrator approval to unlock {req.platform}.",
    }


@router.post("/select-plan")
def request_select_plan(
    req: SelectPlanRequest,
    current_user: dict = Depends(require_authenticated_user),
):
    """All paid plans require Administrator approval before APIs open."""
    clean_platforms = [p for p in req.platforms if p in ALL_PLATFORMS]
    spend = req.monthly_spend if req.monthly_spend is not None else 0
    if not clean_platforms or spend <= 0:
        raise HTTPException(
            status_code=400,
            detail="Please choose a paid plan or platform API to request.",
        )

    plan_name = req.plan_name or "Custom Plan"
    created_req = create_payment_request(
        user=current_user,
        request_type="select_plan",
        requested_platforms=clean_platforms,
        requested_plan=plan_name,
        amount_inr=spend,
        payment_reference=req.payment_reference,
    )
    return {
        "status": "pending_approval",
        "request": created_req,
        "user": current_user,
        "message": f"Payment of ₹{spend:,} for {plan_name} submitted! Awaiting Administrator approval.",
    }
