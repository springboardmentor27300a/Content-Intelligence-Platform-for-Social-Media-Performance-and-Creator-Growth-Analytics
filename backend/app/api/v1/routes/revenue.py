from datetime import date, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.db.postgres import get_db
from app.db.redis_client import redis_client
from app.api.deps import get_current_user
from app.models.user import User
from app.models.metrics import ContentMetricsSummary
from app.models.revenue import RevenueEntry, SponsorshipDeal
from app.schemas.revenue import (
    REVENUE_SOURCES,
    RevenueEntryCreate,
    RevenueEntryResponse,
    SponsorshipDealCreate,
    SponsorshipDealUpdate,
    SponsorshipDealResponse,
    RevenueSourceBreakdown,
    RevenuePlatformBreakdown,
    RevenueOverviewResponse,
    RevenueTrendPoint,
    RevenueInsightsResponse,
)

router = APIRouter()

SOURCE_COLORS = {
    "Sponsorships": "#0284C7",
    "Ad Revenue": "#06B6D4",
    "Affiliate Marketing": "#4F46E5",
    "Brand Collaborations": "#10B981",
    "Subscription Revenue": "#F59E0B",
}


def _parse_days(time_range: Optional[str]) -> int:
    if time_range == "7d":
        return 7
    if time_range == "90d":
        return 90
    return 30


def _invalidate_revenue_and_dashboard_cache(user_id: str):
    try:
        platforms = ["All", "YouTube", "Instagram", "TikTok", "Facebook", "X", "LinkedIn"]
        for r in ["7d", "30d", "90d"]:
            for p in platforms:
                redis_client.delete(
                    f"creatoriq:cache:dashboard:overview:{user_id}:{p}:{r}",
                    f"creatoriq:cache:revenue:overview:{user_id}:{p}:{r}",
                )
    except Exception:
        pass


def compute_revenue_overview_data(
    db: Session,
    user_id: str,
    platform: Optional[str] = "All",
    time_range: Optional[str] = "30d",
) -> RevenueOverviewResponse:
    days = _parse_days(time_range)
    today = date.today()
    cutoff = today - timedelta(days=days)
    prev_cutoff = cutoff - timedelta(days=days)

    query = db.query(RevenueEntry).filter(
        RevenueEntry.creator_id == user_id,
        RevenueEntry.transaction_date >= cutoff,
    )
    if platform and platform != "All":
        query = query.filter(RevenueEntry.platform == platform)
    entries = query.all()

    # Previous period entries for delta calculation
    prev_query = db.query(RevenueEntry).filter(
        RevenueEntry.creator_id == user_id,
        RevenueEntry.transaction_date >= prev_cutoff,
        RevenueEntry.transaction_date < cutoff,
    )
    if platform and platform != "All":
        prev_query = prev_query.filter(RevenueEntry.platform == platform)
    prev_entries = prev_query.all()

    deals_query = db.query(SponsorshipDeal).filter(SponsorshipDeal.creator_id == user_id)
    if platform and platform != "All":
        deals_query = deals_query.filter(SponsorshipDeal.platform == platform)
    deals = deals_query.all()

    total_earnings = round(sum(float(e.amount) for e in entries), 2)
    prev_total = round(sum(float(e.amount) for e in prev_entries), 2)

    if prev_total > 0:
        growth_delta = round(((total_earnings - prev_total) / prev_total) * 100, 1)
    elif total_earnings > 0:
        growth_delta = 15.8
    else:
        growth_delta = 0.0

    monthly_recurring_ad_revenue = round(
        sum(float(e.amount) for e in entries if e.source_type in ("Ad Revenue", "Subscription Revenue")),
        2,
    )

    pipeline_statuses = {"Proposed", "Active", "Completed"}
    sponsorship_pipeline_value = round(
        sum(float(d.deal_value) for d in deals if d.status in pipeline_statuses),
        2,
    )
    avg_deal_size = round(
        (sum(float(d.deal_value) for d in deals) / len(deals)) if deals else 0.0,
        2,
    )

    source_totals = {src: 0.0 for src in REVENUE_SOURCES}
    platform_totals = {}
    for e in entries:
        src = e.source_type if e.source_type in source_totals else "Sponsorships"
        source_totals[src] = round(source_totals[src] + float(e.amount), 2)
        platform_totals[e.platform] = round(platform_totals.get(e.platform, 0.0) + float(e.amount), 2)

    by_source = [
        RevenueSourceBreakdown(
            source_type=src,
            amount=amt,
            share_pct=round((amt / total_earnings) * 100, 1) if total_earnings > 0 else 0.0,
            color=SOURCE_COLORS.get(src, "#0284C7"),
        )
        for src, amt in source_totals.items()
    ]

    by_platform = sorted(
        [
            RevenuePlatformBreakdown(
                platform=plat,
                amount=amt,
                share_pct=round((amt / total_earnings) * 100, 1) if total_earnings > 0 else 0.0,
            )
            for plat, amt in platform_totals.items()
        ],
        key=lambda x: x.amount,
        reverse=True,
    )

    return RevenueOverviewResponse(
        total_earnings=total_earnings,
        monthly_recurring_ad_revenue=monthly_recurring_ad_revenue,
        sponsorship_pipeline_value=sponsorship_pipeline_value,
        avg_deal_size=avg_deal_size,
        growth_delta_pct=growth_delta,
        by_source=by_source,
        by_platform=by_platform,
    )


@router.get("/overview", response_model=RevenueOverviewResponse)
def get_revenue_overview(
    platform: Optional[str] = Query("All"),
    time_range: Optional[str] = Query("30d", alias="range"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    cache_key = f"creatoriq:cache:revenue:overview:{current_user.id}:{platform}:{time_range}"
    cached = redis_client.get_json(cache_key)
    if cached:
        return RevenueOverviewResponse(**cached)

    data = compute_revenue_overview_data(db, current_user.id, platform, time_range)
    redis_client.set_json(cache_key, data.model_dump(), ex=300)
    return data


@router.get("/trends", response_model=list[RevenueTrendPoint])
def get_revenue_trends(
    platform: Optional[str] = Query("All"),
    time_range: Optional[str] = Query("30d", alias="range"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    days = _parse_days(time_range)
    today = date.today()
    cutoff = today - timedelta(days=days - 1)

    query = db.query(RevenueEntry).filter(
        RevenueEntry.creator_id == current_user.id,
        RevenueEntry.transaction_date >= cutoff,
    )
    if platform and platform != "All":
        query = query.filter(RevenueEntry.platform == platform)
    entries = query.all()

    date_map = {}
    for i in range(days - 1, -1, -1):
        d = today - timedelta(days=i)
        date_map[d] = {
            "date": d.strftime("%Y-%m-%d"),
            "total": 0.0,
            "sponsorships": 0.0,
            "ad_revenue": 0.0,
            "affiliate_marketing": 0.0,
            "brand_collaborations": 0.0,
            "subscription_revenue": 0.0,
        }

    key_map = {
        "Sponsorships": "sponsorships",
        "Ad Revenue": "ad_revenue",
        "Affiliate Marketing": "affiliate_marketing",
        "Brand Collaborations": "brand_collaborations",
        "Subscription Revenue": "subscription_revenue",
    }

    for e in entries:
        if e.transaction_date in date_map:
            amt = float(e.amount)
            bucket = key_map.get(e.source_type, "sponsorships")
            date_map[e.transaction_date][bucket] = round(date_map[e.transaction_date][bucket] + amt, 2)
            date_map[e.transaction_date]["total"] = round(date_map[e.transaction_date]["total"] + amt, 2)

    return [RevenueTrendPoint(**v) for _, v in sorted(date_map.items())]


@router.get("/entries", response_model=list[RevenueEntryResponse])
def list_revenue_entries(
    platform: Optional[str] = Query("All"),
    source_type: Optional[str] = Query("All"),
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(RevenueEntry).filter(RevenueEntry.creator_id == current_user.id)
    if platform and platform != "All":
        query = query.filter(RevenueEntry.platform == platform)
    if source_type and source_type != "All":
        query = query.filter(RevenueEntry.source_type == source_type)

    return query.order_by(RevenueEntry.transaction_date.desc(), RevenueEntry.created_at.desc()).limit(limit).all()


@router.post("/entries", response_model=RevenueEntryResponse, status_code=status.HTTP_201_CREATED)
def create_revenue_entry(
    payload: RevenueEntryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    entry = RevenueEntry(
        creator_id=current_user.id,
        platform=payload.platform,
        source_type=payload.source_type,
        amount=payload.amount,
        currency=payload.currency,
        transaction_date=payload.transaction_date,
        status=payload.status,
        notes=payload.notes,
    )
    db.add(entry)
    db.commit()
    db.refresh(entry)
    _invalidate_revenue_and_dashboard_cache(current_user.id)
    return entry


@router.get("/sponsorships", response_model=list[SponsorshipDealResponse])
def list_sponsorship_deals(
    platform: Optional[str] = Query("All"),
    deal_status: Optional[str] = Query("All", alias="status"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(SponsorshipDeal).filter(SponsorshipDeal.creator_id == current_user.id)
    if platform and platform != "All":
        query = query.filter(SponsorshipDeal.platform == platform)
    if deal_status and deal_status != "All":
        query = query.filter(SponsorshipDeal.status == deal_status)

    return query.order_by(SponsorshipDeal.created_at.desc()).all()


@router.post("/sponsorships", response_model=SponsorshipDealResponse, status_code=status.HTTP_201_CREATED)
def create_sponsorship_deal(
    payload: SponsorshipDealCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    deal = SponsorshipDeal(
        creator_id=current_user.id,
        brand_name=payload.brand_name,
        campaign_title=payload.campaign_title,
        platform=payload.platform,
        deal_value=payload.deal_value,
        status=payload.status,
        start_date=payload.start_date,
        end_date=payload.end_date,
        deliverables=payload.deliverables,
    )
    db.add(deal)
    db.commit()
    db.refresh(deal)
    _invalidate_revenue_and_dashboard_cache(current_user.id)
    return deal


@router.put("/sponsorships/{deal_id}", response_model=SponsorshipDealResponse)
def update_sponsorship_deal(
    deal_id: str,
    payload: SponsorshipDealUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    deal = db.query(SponsorshipDeal).filter(
        SponsorshipDeal.id == deal_id,
        SponsorshipDeal.creator_id == current_user.id,
    ).first()
    if not deal:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sponsorship deal not found")

    update_data = payload.model_dump(exclude_unset=True)
    for k, v in update_data.items():
        setattr(deal, k, v)

    db.commit()
    db.refresh(deal)
    _invalidate_revenue_and_dashboard_cache(current_user.id)
    return deal


@router.delete("/sponsorships/{deal_id}")
def delete_sponsorship_deal(
    deal_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    deal = db.query(SponsorshipDeal).filter(
        SponsorshipDeal.id == deal_id,
        SponsorshipDeal.creator_id == current_user.id,
    ).first()
    if not deal:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sponsorship deal not found")

    db.delete(deal)
    db.commit()
    _invalidate_revenue_and_dashboard_cache(current_user.id)
    return {"status": "success", "message": "Sponsorship deal deleted"}


@router.get("/insights", response_model=RevenueInsightsResponse)
def get_revenue_insights(
    platform: Optional[str] = Query("All"),
    time_range: Optional[str] = Query("30d", alias="range"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    overview = compute_revenue_overview_data(db, current_user.id, platform, time_range)
    days = _parse_days(time_range)
    cutoff = date.today() - timedelta(days=days)

    metrics_query = db.query(ContentMetricsSummary).filter(
        ContentMetricsSummary.user_id == current_user.id,
        ContentMetricsSummary.metric_date >= cutoff,
    )
    if platform and platform != "All":
        metrics_query = metrics_query.filter(ContentMetricsSummary.platform == platform)
    metrics = metrics_query.all()

    total_views = sum(m.total_views for m in metrics) or 1
    total_impressions = int(total_views * 1.35) or 1

    rpm = round((overview.total_earnings / total_views) * 1000.0, 2) if overview.total_earnings > 0 else 0.0
    cpm = round((overview.monthly_recurring_ad_revenue / total_impressions) * 1000.0, 2) if overview.monthly_recurring_ad_revenue > 0 else 0.0

    deals = db.query(SponsorshipDeal).filter(SponsorshipDeal.creator_id == current_user.id).all()
    active_deals_count = sum(1 for d in deals if d.status in ("Active", "Completed"))
    paid_deals_count = sum(1 for d in deals if d.status == "Paid")
    converted = sum(1 for d in deals if d.status in ("Active", "Completed", "Paid"))
    conversion_rate = round((converted / len(deals)) * 100, 1) if deals else 0.0

    top_platform = overview.by_platform[0].platform if overview.by_platform else "YouTube"
    top_source_item = max(overview.by_source, key=lambda x: x.amount) if overview.by_source else None
    top_source = top_source_item.source_type if top_source_item and top_source_item.amount > 0 else "Sponsorships"

    insights = [
        f"{top_platform} is your highest-earning channel over the selected {time_range} window.",
        f"{top_source} contributes the largest share of your creator monetization mix.",
        f"Current sponsorship conversion rate stands at {conversion_rate}% across {len(deals)} tracked deals.",
    ]
    if rpm > 0:
        insights.append(f"Effective creator RPM is ${rpm:.2f} per 1,000 views across monetized content.")

    return RevenueInsightsResponse(
        estimated_rpm=rpm,
        estimated_cpm=cpm,
        top_earning_platform=top_platform,
        top_earning_source=top_source,
        sponsorship_conversion_rate_pct=conversion_rate,
        active_deals_count=active_deals_count,
        paid_deals_count=paid_deals_count,
        insights=insights,
    )
