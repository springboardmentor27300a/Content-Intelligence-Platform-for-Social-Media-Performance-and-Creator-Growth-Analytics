from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.db.postgres import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.metrics import SocialAccount, ContentMetricsSummary, SyncJobLog
from app.schemas.integrations import (
    SocialAccountResponse,
    ConnectAccountRequest,
    SyncJobLogResponse,
    SyncTriggerResponse
)
from app.services.integrations.factory import get_platform_connector

router = APIRouter()

SUPPORTED_PLATFORMS = ["YouTube", "Instagram", "TikTok", "Facebook", "X", "LinkedIn"]

@router.get("/accounts", response_model=List[SocialAccountResponse])
def get_connected_accounts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    List all connected social media platform accounts for the authenticated user,
    including live sync status and follower counters.
    """
    accounts = db.query(SocialAccount).filter(
        SocialAccount.user_id == current_user.id
    ).all()

    result = []
    for acc in accounts:
        # Get latest followers count
        latest_metric = db.query(ContentMetricsSummary).filter(
            ContentMetricsSummary.social_account_id == acc.id
        ).order_by(desc(ContentMetricsSummary.metric_date)).first()

        f_count = latest_metric.followers_count if latest_metric else 0

        result.append(SocialAccountResponse(
            id=acc.id,
            platform=acc.platform,
            platform_username=acc.platform_username,
            platform_user_id=acc.platform_user_id,
            profile_avatar_url=acc.profile_avatar_url,
            is_connected=acc.is_connected,
            sync_status=acc.sync_status or "idle",
            connected_at=acc.connected_at,
            last_synced_at=acc.last_synced_at,
            followers_count=f_count
        ))

    return result

@router.post("/connect", response_model=SocialAccountResponse, status_code=status.HTTP_201_CREATED)
def connect_account(
    req: ConnectAccountRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Link a social media platform account (YouTube, Instagram, TikTok, Facebook, X, LinkedIn).
    Supports API key/OAuth token or sandbox quick-connect. Automatically triggers initial sync.
    """
    normalized_platform = req.platform.strip()
    # Normalize platform matching
    matched = None
    for p in SUPPORTED_PLATFORMS:
        if p.lower() == normalized_platform.lower() or (p == "X" and normalized_platform.lower() == "twitter"):
            matched = p
            break
    if not matched:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported platform '{req.platform}'. Supported platforms: {SUPPORTED_PLATFORMS}"
        )

    # Check if already connected for this user
    existing = db.query(SocialAccount).filter(
        SocialAccount.user_id == current_user.id,
        SocialAccount.platform == matched
    ).first()

    clean_handle = req.handle.strip()
    if matched == "YouTube":
        # If it looks like a YouTube Channel ID (starts with UC and length >= 20), do not force @
        if not (clean_handle.startswith("UC") and len(clean_handle) >= 20):
            if not clean_handle.startswith("@"):
                clean_handle = f"@{clean_handle}"
    elif not clean_handle.startswith("@") and matched in ["Instagram", "TikTok", "X"]:
        clean_handle = f"@{clean_handle}"

    connector = get_platform_connector(matched)
    try:
        profile_info = connector.fetch_profile(clean_handle, req.access_token)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

    # Use resolved canonical handle and channel ID if provided
    resolved_username = profile_info.get("username") or clean_handle
    resolved_platform_id = profile_info.get("channel_id") or f"ext_{matched.lower()}_{resolved_username.replace('@', '')}"

    if existing:
        existing.platform_username = resolved_username
        existing.platform_user_id = resolved_platform_id
        existing.is_connected = True
        existing.sync_status = "idle"
        if req.avatar_url or profile_info.get("avatar_url"):
            existing.profile_avatar_url = req.avatar_url or profile_info.get("avatar_url")
        db.commit()
        db.refresh(existing)
        account = existing
    else:
        account = SocialAccount(
            user_id=current_user.id,
            platform=matched,
            platform_user_id=resolved_platform_id,
            platform_username=resolved_username,
            profile_avatar_url=req.avatar_url or profile_info.get("avatar_url"),
            access_token_enc=req.access_token,
            is_connected=True,
            sync_status="idle"
        )
        db.add(account)
        db.commit()
        db.refresh(account)

    # Trigger immediate sync
    connector.sync_account(db, account)
    db.refresh(account)

    return SocialAccountResponse(
        id=account.id,
        platform=account.platform,
        platform_username=account.platform_username,
        platform_user_id=account.platform_user_id,
        profile_avatar_url=account.profile_avatar_url,
        is_connected=account.is_connected,
        sync_status=account.sync_status or "success",
        connected_at=account.connected_at,
        last_synced_at=account.last_synced_at,
        followers_count=profile_info.get("followers", 10000)
    )

@router.delete("/{account_id}")
def disconnect_account(
    account_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Disconnect or unlink a social media platform account.
    """
    account = db.query(SocialAccount).filter(
        SocialAccount.id == account_id,
        SocialAccount.user_id == current_user.id
    ).first()

    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Social account not found"
        )

    db.delete(account)
    db.commit()
    return {"status": "success", "message": f"Successfully disconnected {account.platform} account ({account.platform_username})"}

@router.post("/{account_id}/sync", response_model=SyncTriggerResponse)
def trigger_account_sync(
    account_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Trigger an immediate synchronization job for a connected platform account.
    Fetches latest profile metrics, recent posts, audience demographics, and invalidates cache.
    """
    account = db.query(SocialAccount).filter(
        SocialAccount.id == account_id,
        SocialAccount.user_id == current_user.id
    ).first()

    if not account:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Social account not found"
        )

    connector = get_platform_connector(account.platform)
    sync_result = connector.sync_account(db, account)

    return SyncTriggerResponse(
        status=sync_result.get("status", "success"),
        message=f"Sync completed for {account.platform} ({account.platform_username})",
        details=sync_result
    )

@router.get("/sync-logs", response_model=List[SyncJobLogResponse])
def get_sync_job_logs(
    limit: Optional[int] = 20,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get audit history of synchronization jobs executed for the user's connected platforms.
    """
    logs = db.query(SyncJobLog).filter(
        SyncJobLog.user_id == current_user.id
    ).order_by(desc(SyncJobLog.started_at)).limit(limit).all()

    return logs
