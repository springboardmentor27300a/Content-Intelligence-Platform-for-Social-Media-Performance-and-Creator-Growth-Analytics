import json
from urllib.parse import urlencode
from urllib.request import urlopen
from urllib.error import HTTPError, URLError
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from sqlalchemy.orm import Session
from sqlalchemy import text, func
from sqlalchemy.exc import IntegrityError

import jwt
import os
from dotenv import load_dotenv
from datetime import datetime, timedelta, timezone

from database import get_db, engine

from database import Base

from models import User
from schemas import (
    UserCreate,
    UserLogin,
    UserResponse,
    TokenResponse
)

from security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token,
    SECRET_KEY
)

from analytics_models import ContentAnalytics
from analytics_schemas import (
    ContentAnalyticsCreate,
    ContentAnalyticsResponse,
    ContentAnalyticsSummary
)

from audience_models import AudienceAnalytics
from audience_schemas import (
    AudienceAnalyticsCreate,
    AudienceAnalyticsResponse
)

# Audience Insights
from audience_insights_models import AudienceInsight
from audience_insights_schemas import (
    AudienceInsightCreate,
    AudienceInsightResponse
)

# Social Media Account Management
from social_account_models import SocialAccount
from social_account_schemas import (
    SocialAccountCreate,
    SocialAccountUpdate,
    SocialAccountResponse
)

# Social Media Demo Integration
from social_integrations import get_demo_analytics

from hashtag_models import HashtagAnalytics

from hashtag_schemas import (
    HashtagAnalyticsCreate,
    HashtagAnalyticsResponse
)

from revenue_models import Revenue

from revenue_schemas import (
    RevenueCreate,
    RevenueResponse
)

from sponsorship_models import Sponsorship

from sponsorship_schemas import (
    SponsorshipCreate,
    SponsorshipResponse,
    SponsorshipUpdate
)
from decimal import Decimal

from notification_models import Notification

from notification_schemas import (
    NotificationCreate,
    NotificationResponse
)

from datetime import datetime
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter
from xml.sax.saxutils import escape
from collections import defaultdict
from decimal import Decimal
from io import BytesIO
from fastapi.responses import StreamingResponse

from kpi_models import KPI
from kpi_schemas import (
    KPICreate,
    KPIUpdate,
    KPIResponse
)

from notification_models import Notification

import httpx
from decimal import Decimal, ROUND_HALF_UP
from datetime import date, datetime, timezone, timedelta
from fastapi import HTTPException

import base64
import hashlib
import secrets

from cryptography.fernet import Fernet, InvalidToken

from fastapi import Request, Response
from fastapi.responses import RedirectResponse
from token_security import encrypt_token, decrypt_token

load_dotenv()

app = FastAPI(title="CreatorIQ API")

Base.metadata.create_all(bind=engine)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


bearer_scheme = HTTPBearer()

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
YOUTUBE_REDIRECT_URI = os.getenv("YOUTUBE_REDIRECT_URI")

YOUTUBE_OAUTH_SCOPES = [
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/yt-analytics.readonly"
]


# ---------------- HOME ----------------

@app.get("/")
def home():
    return {"message": "CreatorIQ API is running"}


# ---------------- HEALTH CHECK ----------------

@app.get("/api/health")
def health_check():
    return {
        "status": "ok",
        "service": "CreatorIQ"
    }


# ---------------- DATABASE CHECK ----------------

@app.get("/api/db-check")
def database_check():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "success",
            "message": "PostgreSQL connected successfully"
        }

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="Database connection failed"
        )


# ---------------- USER REGISTRATION ----------------

@app.post(
    "/api/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def register_user(
    user_data: UserCreate,
    db: Session = Depends(get_db)
):
    email = user_data.email.strip().lower()

    existing_user = db.query(User).filter(
        User.email == email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    new_user = User(
        full_name=user_data.full_name.strip(),
        email=email,
        password_hash=hash_password(user_data.password),
        role=user_data.role
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Could not register this email"
        )

    return new_user


# ---------------- USER LOGIN ----------------

@app.post("/api/login", response_model=TokenResponse)
def login_user(
    login_data: UserLogin,
    db: Session = Depends(get_db)
):
    email = login_data.email.strip().lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user or not verify_password(
        login_data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"}
        )

    token = create_access_token({
        "sub": user.email
    })

    return {
        "access_token": token,
        "token_type": "bearer"
    }


# ---------------- AUTHENTICATED USER ----------------

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db)
):
    token = credentials.credentials

    try:
        payload = decode_access_token(token)
        email = payload.get("sub")

        if not email:
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication token"
            )

    except jwt.PyJWTError:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    user = db.query(User).filter(
        User.email == email
    ).first()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User account not found"
        )

    return user

@app.get("/api/integrations/youtube/connect")
def connect_youtube(
    current_user: User = Depends(get_current_user)
):
    if not GOOGLE_CLIENT_ID or not GOOGLE_CLIENT_SECRET:
        raise HTTPException(
            status_code=500,
            detail="Google OAuth credentials are not configured."
        )

    state = jwt.encode(
        {
            "sub": str(current_user.user_id),
            "purpose": "youtube_oauth",
            "nonce": secrets.token_urlsafe(16),
            "exp": datetime.now(timezone.utc) + timedelta(minutes=10)
        },
        SECRET_KEY,
        algorithm="HS256"
    )

    params = {
        "client_id": GOOGLE_CLIENT_ID,
        "redirect_uri": YOUTUBE_REDIRECT_URI,
        "response_type": "code",
        "scope": " ".join(YOUTUBE_OAUTH_SCOPES),
        "access_type": "offline",
        "prompt": "consent",
        "include_granted_scopes": "true",
        "state": state
    }

    authorization_url = (
        "https://accounts.google.com/o/oauth2/v2/auth?"
        + urlencode(params)
    )

    return {"authorization_url": authorization_url}


@app.get("/api/integrations/youtube/callback")
def youtube_oauth_callback(
    code: str,
    state: str,
    error: str = None,
    db: Session = Depends(get_db)
):
    if error:
        raise HTTPException(
            status_code=400,
            detail=f"YouTube authorization failed: {error}"
        )

    # Validate OAuth state
    try:
        state_data = jwt.decode(
            state,
            SECRET_KEY,
            algorithms=["HS256"]
        )

        if state_data.get("purpose") != "youtube_oauth":
            raise HTTPException(
                status_code=400,
                detail="Invalid OAuth state."
            )

        user_id = int(state_data["sub"])

    except (jwt.PyJWTError, ValueError, KeyError):
        raise HTTPException(
            status_code=400,
            detail="Invalid or expired OAuth state."
        )

    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    # Exchange authorization code for Google tokens
    token_response = httpx.post(
        "https://oauth2.googleapis.com/token",
        data={
            "code": code,
            "client_id": GOOGLE_CLIENT_ID,
            "client_secret": GOOGLE_CLIENT_SECRET,
            "redirect_uri": YOUTUBE_REDIRECT_URI,
            "grant_type": "authorization_code"
        },
        timeout=30
    )

    if token_response.status_code != 200:
        raise HTTPException(
            status_code=400,
            detail="Google token exchange failed."
        )

    token_data = token_response.json()
    access_token = token_data["access_token"]

    # Identify the authorized YouTube channel
    channel_response = httpx.get(
        "https://www.googleapis.com/youtube/v3/channels",
        params={
            "part": "snippet",
            "mine": "true"
        },
        headers={
            "Authorization": f"Bearer {access_token}"
        },
        timeout=30
    )

    if channel_response.status_code != 200:
        raise HTTPException(
            status_code=400,
            detail="Unable to retrieve the authorized YouTube channel."
        )

    channels = channel_response.json().get("items", [])

    if not channels:
        raise HTTPException(
            status_code=404,
            detail="No YouTube channel found for this Google account."
        )

    channel = channels[0]
    channel_id = channel["id"]
    channel_title = channel["snippet"].get("title", channel_id)
    username = (
        channel["snippet"].get("customUrl")
        or channel_title
    )

    # Find or create the user's YouTube account
    account = db.query(SocialAccount).filter(
        SocialAccount.user_id == user_id,
        SocialAccount.platform == "youtube"
    ).first()

    if not account:
        account = SocialAccount(
            user_id=user_id,
            platform="youtube",
            username=username
        )
        db.add(account)

    # Store encrypted tokens
    account.platform_account_id = channel_id
    account.username = username
    account.display_name = channel_title
    account.access_token_encrypted = encrypt_token(access_token)

    if token_data.get("refresh_token"):
        account.refresh_token_encrypted = encrypt_token(
            token_data["refresh_token"]
        )

    account.token_expires_at = (
        datetime.now(timezone.utc)
        + timedelta(seconds=token_data.get("expires_in", 3600))
    )

    account.token_scopes = token_data.get("scope", "")
    account.connection_status = "connected"
    account.connected_at = datetime.now(timezone.utc)

    try:
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save YouTube connection."
        )

    return RedirectResponse(
        url="http://localhost:8081/social-accounts",
        status_code=303
    )

# ==========================================
# X (TWITTER) OAUTH 2.0 CONNECTION
# ==========================================

def get_x_fernet():
    encryption_key = os.getenv("X_TOKEN_ENCRYPTION_KEY")

    if not encryption_key:
        raise HTTPException(
            status_code=500,
            detail="X token encryption key is not configured."
        )

    return Fernet(encryption_key.encode())


def get_valid_x_access_token(account, db):
    """Decrypt and refresh the X access token when necessary."""

    fernet = get_x_fernet()

    if not account.access_token_encrypted:
        raise HTTPException(
            status_code=401,
            detail="X access token is missing. Reconnect your X account."
        )

    try:
        access_token = fernet.decrypt(
            account.access_token_encrypted.encode()
        ).decode()

    except InvalidToken:
        raise HTTPException(
            status_code=401,
            detail="Unable to decrypt X access token. Reconnect your account."
        )

    now = datetime.now(timezone.utc)

    expiry = account.token_expires_at

    if expiry and expiry.tzinfo is None:
        expiry = expiry.replace(tzinfo=timezone.utc)

    # Reuse the current token if it is still valid for more than 2 minutes.
    if expiry and expiry > now + timedelta(minutes=2):
        return access_token

    # Token needs refreshing.
    if not account.refresh_token_encrypted:
        raise HTTPException(
            status_code=401,
            detail="X refresh token is missing. Reconnect your account."
        )

    try:
        refresh_token = fernet.decrypt(
            account.refresh_token_encrypted.encode()
        ).decode()

    except InvalidToken:
        raise HTTPException(
            status_code=401,
            detail="Unable to decrypt X refresh token. Reconnect your account."
        )

    client_id = os.getenv("X_CLIENT_ID")
    client_secret = os.getenv("X_CLIENT_SECRET")

    if not client_id or not client_secret:
        raise HTTPException(
            status_code=500,
            detail="X OAuth credentials are not configured."
        )

    try:
        response = httpx.post(
            "https://api.x.com/2/oauth2/token",
            auth=(client_id, client_secret),
            data={
                "grant_type": "refresh_token",
                "refresh_token": refresh_token
            },
            timeout=30
        )

        response.raise_for_status()
        token_data = response.json()

    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="Unable to refresh X access token."
        )

    new_access_token = token_data["access_token"]

    account.access_token_encrypted = fernet.encrypt(
        new_access_token.encode()
    ).decode()

    # X may rotate the refresh token.
    new_refresh_token = token_data.get("refresh_token")

    if new_refresh_token:
        account.refresh_token_encrypted = fernet.encrypt(
            new_refresh_token.encode()
        ).decode()

    expires_in = token_data.get("expires_in")

    if expires_in:
        account.token_expires_at = (
            datetime.now(timezone.utc) +
            timedelta(seconds=int(expires_in))
        )

    db.commit()

    return new_access_token


# ==========================================
# LIVE X ANALYTICS SYNCHRONIZATION
# ==========================================

@app.post("/api/social-accounts/{account_id}/sync-x")
def sync_x_social_account(
    account_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Find the logged-in user's X account.
    account = (
        db.query(SocialAccount)
        .filter(
            SocialAccount.account_id == account_id,
            SocialAccount.user_id == current_user.user_id,
            SocialAccount.platform == "x"
        )
        .first()
    )

    if not account:
        raise HTTPException(
            status_code=404,
            detail="Connected X account not found."
        )

    if not account.platform_account_id:
        raise HTTPException(
            status_code=400,
            detail="X account ID is missing. Reconnect your account."
        )

    # Get a valid access token.
    access_token = get_valid_x_access_token(account, db)

    # Request the latest posts from X.
    try:
        response = httpx.get(
            f"https://api.x.com/2/users/{account.platform_account_id}/tweets",
            headers={
                "Authorization": f"Bearer {access_token}"
            },
            params={
                "max_results": 100,
                "post.fields": "created_at,public_metrics",
                "exclude": "replies,retweets"
            },
            timeout=30
        )

        response.raise_for_status()
        response_data = response.json()

    except httpx.HTTPStatusError as error:
        raise HTTPException(
            status_code=502,
            detail=f"X API returned status {error.response.status_code}."
        )

    except httpx.HTTPError:
        raise HTTPException(
            status_code=502,
            detail="Unable to connect to X API."
        )

    posts = response_data.get("data", [])

    records_added = 0
    records_updated = 0

    for post in posts:

        post_id = post["id"]

        metrics = post.get("public_metrics", {})

        # Find an existing post so its metrics can be updated.
        existing_record = (
            db.query(ContentAnalytics)
            .filter(
                ContentAnalytics.user_id == current_user.user_id,
                ContentAnalytics.platform == "x",
                ContentAnalytics.platform_post_id == post_id
            )
            .first()
        )

        created_at = post.get("created_at")

        published_at = (
            datetime.fromisoformat(
                created_at.replace("Z", "+00:00")
            )
            if created_at else None
        )

        post_metrics = {
            "content_title": post.get("text", "X Post")[:200],
            "content_type": "post",
            "published_at": published_at,
            "views": metrics.get("impression_count", 0),
            "likes": metrics.get("like_count", 0),
            "comments": metrics.get("reply_count", 0),
            "shares": (
                metrics.get("repost_count", 0) +
                metrics.get("quote_count", 0)
            ),
            "reach": 0,
            "impressions": metrics.get("impression_count", 0)
        }

        if existing_record:

            for field, value in post_metrics.items():
                setattr(existing_record, field, value)

            records_updated += 1

        else:

            new_record = ContentAnalytics(
                user_id=current_user.user_id,
                platform="x",
                platform_post_id=post_id,
                **post_metrics
            )

            db.add(new_record)
            records_added += 1

    # Update the last synchronization time.
    account.last_synced_at = datetime.now(timezone.utc)

    db.commit()

    return {
        "message": "Live X analytics synchronization completed.",
        "data_source": "live",
        "platform": "x",
        "records_added": records_added,
        "records_updated": records_updated,
        "total_posts_received": len(posts),
        "last_synced_at": account.last_synced_at
    }


@app.post("/api/social/x/connect")
def start_x_connection(
    current_user: User = Depends(get_current_user)
):
    client_id = os.getenv("X_CLIENT_ID")
    redirect_uri = os.getenv("X_REDIRECT_URI")

    if not client_id or not redirect_uri:
        raise HTTPException(
            status_code=500,
            detail="X OAuth configuration is incomplete."
        )

    # Generate a secure PKCE verifier
    code_verifier = secrets.token_urlsafe(64)

    # Generate the S256 code challenge
    code_challenge = base64.urlsafe_b64encode(
        hashlib.sha256(
            code_verifier.encode()
        ).digest()
    ).decode().rstrip("=")

    # Encrypt the user ID and verifier into the OAuth state.
    # Fernet also provides a timestamp, allowing expiry validation
    # in the callback.
    state_data = {
        "user_id": current_user.user_id,
        "code_verifier": code_verifier
    }

    state = get_x_fernet().encrypt(
        json.dumps(state_data).encode()
    ).decode()

    params = {
        "response_type": "code",
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "scope": "tweet.read users.read offline.access",
        "state": state,
        "code_challenge": code_challenge,
        "code_challenge_method": "S256"
    }

    authorization_url = (
        "https://x.com/i/oauth2/authorize?"
        + urlencode(params)
    )

    return {
        "authorization_url": authorization_url
    }

@app.get("/api/social/x/callback")
def x_oauth_callback(
    request: Request,
    db: Session = Depends(get_db)
):
    frontend_url = os.getenv(
        "FRONTEND_URL",
        "http://localhost:5174"
    )

    code = request.query_params.get("code")
    state = request.query_params.get("state")
    x_error = request.query_params.get("error")

    def redirect_with_error(error_code):
        return RedirectResponse(
            url=f"{frontend_url}/social-accounts?"
                + urlencode({"x_error": error_code}),
            status_code=302
        )

    if x_error:
        return redirect_with_error("authorization_denied")

    if not code or not state:
        return redirect_with_error("missing_parameters")

    # Validate and decrypt the OAuth state.
    try:
        state_data = get_x_fernet().decrypt(
            state.encode(),
            ttl=600
        )

        state_data = json.loads(state_data.decode())

        user_id = state_data["user_id"]
        code_verifier = state_data["code_verifier"]

    except (InvalidToken, ValueError, KeyError, TypeError):
        return redirect_with_error("invalid_or_expired_state")

    client_id = os.getenv("X_CLIENT_ID")
    client_secret = os.getenv("X_CLIENT_SECRET")
    redirect_uri = os.getenv("X_REDIRECT_URI")

    if not client_id or not client_secret or not redirect_uri:
        return redirect_with_error("oauth_configuration_error")

    # Exchange authorization code for access and refresh tokens.
    try:
        token_response = httpx.post(
            "https://api.x.com/2/oauth2/token",
            data={
                "grant_type": "authorization_code",
                "code": code,
                "redirect_uri": redirect_uri,
                "code_verifier": code_verifier
            },
            auth=(client_id, client_secret),
            headers={
                "Content-Type": "application/x-www-form-urlencoded"
            },
            timeout=30
        )

        token_response.raise_for_status()
        token_data = token_response.json()

    except (httpx.HTTPError, ValueError):
        return redirect_with_error("token_exchange_failed")

    access_token = token_data.get("access_token")
    refresh_token = token_data.get("refresh_token")

    if not access_token:
        return redirect_with_error("access_token_missing")

    # Fetch the authorized X user's profile.
    try:
        profile_response = httpx.get(
            "https://api.x.com/2/users/me",
            params={
                "user.fields": "id,name,username"
            },
            headers={
                "Authorization": f"Bearer {access_token}"
            },
            timeout=30
        )

        profile_response.raise_for_status()
        profile_data = profile_response.json().get("data", {})

    except (httpx.HTTPError, ValueError):
        return redirect_with_error("profile_fetch_failed")

    x_user_id = profile_data.get("id")
    username = profile_data.get("username")
    display_name = profile_data.get("name")

    if not x_user_id or not username:
        return redirect_with_error("profile_data_missing")

    # Find the correct CreatorIQ user.
    account = (
        db.query(SocialAccount)
        .filter(
            SocialAccount.user_id == user_id,
            SocialAccount.platform == "x"
        )
        .first()
    )

    # Encrypt tokens before saving them.
    fernet = get_x_fernet()

    encrypted_access_token = fernet.encrypt(
        access_token.encode()
    ).decode()

    encrypted_refresh_token = (
        fernet.encrypt(refresh_token.encode()).decode()
        if refresh_token else None
    )

    expires_in = token_data.get("expires_in", 7200)

    scopes = token_data.get("scope", "")
    if isinstance(scopes, list):
        scopes = " ".join(scopes)

    if account:
        account.platform_account_id = x_user_id
        account.username = username
        account.display_name = display_name
        account.access_token_encrypted = encrypted_access_token
        account.refresh_token_encrypted = encrypted_refresh_token
        account.token_expires_at = (
            datetime.now(timezone.utc)
            + timedelta(seconds=expires_in)
        )
        account.token_scopes = scopes
        account.connection_status = "connected"
        account.connected_at = datetime.now(timezone.utc)

    else:
        account = SocialAccount(
            user_id=user_id,
            platform="x",
            platform_account_id=x_user_id,
            username=username,
            display_name=display_name,
            access_token_encrypted=encrypted_access_token,
            refresh_token_encrypted=encrypted_refresh_token,
            token_expires_at=(
                datetime.now(timezone.utc)
                + timedelta(seconds=expires_in)
            ),
            token_scopes=scopes,
            connection_status="connected",
            connected_at=datetime.now(timezone.utc)
        )

        db.add(account)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return redirect_with_error("account_save_failed")

    return RedirectResponse(
        url=f"{frontend_url}/social-accounts?x_connected=1",
        status_code=302
    )

# Add content analytics
@app.post(
    "/api/analytics/content",
    response_model=ContentAnalyticsResponse,
    status_code=201
)
def add_content_analytics(
    data: ContentAnalyticsCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    new_content = ContentAnalytics(
        user_id=current_user.user_id,
        **data.dict()
    )

    try:
        db.add(new_content)
        db.commit()
        db.refresh(new_content)
        return new_content

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This platform post is already registered."
        )


# Get creator's content analytics
@app.get(
    "/api/analytics/content",
    response_model=list[ContentAnalyticsResponse]
)
def get_content_analytics(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    content = (
        db.query(ContentAnalytics)
        .filter(
            ContentAnalytics.user_id == current_user.user_id
        )
        .order_by(ContentAnalytics.created_at.desc())
        .all()
    )

    return content

# Content Growth and Trend Analytics

@app.get("/api/analytics/trends")
def get_content_trends(
    platform: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(
        func.date(ContentAnalytics.published_at).label("date"),
        ContentAnalytics.platform,
        func.count(ContentAnalytics.content_id).label("posts_count"),
        func.sum(ContentAnalytics.views).label("views"),
        func.sum(ContentAnalytics.likes).label("likes"),
        func.sum(ContentAnalytics.comments).label("comments"),
        func.sum(ContentAnalytics.shares).label("shares")
    ).filter(
        ContentAnalytics.user_id == current_user.user_id,
        ContentAnalytics.published_at.isnot(None)
    )

    if platform:
        query = query.filter(
            ContentAnalytics.platform == platform
        )

    results = query.group_by(
        func.date(ContentAnalytics.published_at),
        ContentAnalytics.platform
    ).order_by(
        func.date(ContentAnalytics.published_at).asc()
    ).all()

    trends = []

    for item in results:
        views = int(item.views or 0)
        likes = int(item.likes or 0)
        comments = int(item.comments or 0)
        shares = int(item.shares or 0)

        engagement_rate = (
            ((likes + comments + shares) / views) * 100
            if views > 0 else 0
        )

        trends.append({
            "date": item.date,
            "platform": item.platform,
            "posts_count": item.posts_count,
            "views": views,
            "likes": likes,
            "comments": comments,
            "shares": shares,
            "engagement_rate": round(engagement_rate, 2)
        })

    return trends

# Get creator's analytics summary
@app.get(
    "/api/analytics/summary",
    response_model=ContentAnalyticsSummary
)
def get_analytics_summary(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    user_id = current_user.user_id

    records = db.query(ContentAnalytics).filter(
        ContentAnalytics.user_id == user_id
    )

    total_posts = records.count()

    total_views = db.query(
        func.coalesce(func.sum(ContentAnalytics.views), 0)
    ).filter(ContentAnalytics.user_id == user_id).scalar()

    total_likes = db.query(
        func.coalesce(func.sum(ContentAnalytics.likes), 0)
    ).filter(ContentAnalytics.user_id == user_id).scalar()

    total_comments = db.query(
        func.coalesce(func.sum(ContentAnalytics.comments), 0)
    ).filter(ContentAnalytics.user_id == user_id).scalar()

    total_shares = db.query(
        func.coalesce(func.sum(ContentAnalytics.shares), 0)
    ).filter(ContentAnalytics.user_id == user_id).scalar()

    total_reach = db.query(
        func.coalesce(func.sum(ContentAnalytics.reach), 0)
    ).filter(ContentAnalytics.user_id == user_id).scalar()

    total_impressions = db.query(
        func.coalesce(func.sum(ContentAnalytics.impressions), 0)
    ).filter(ContentAnalytics.user_id == user_id).scalar()

    if total_views > 0:
        engagement_rate = (
            (total_likes + total_comments + total_shares)
            / total_views
        ) * 100
    else:
        engagement_rate = 0

    return {
        "total_posts": total_posts,
        "total_views": total_views,
        "total_likes": total_likes,
        "total_comments": total_comments,
        "total_shares": total_shares,
        "total_reach": total_reach,
        "total_impressions": total_impressions,
        "engagement_rate": round(engagement_rate, 2)
    }


# ---------------- CURRENT USER PROFILE ----------------

@app.get("/api/me", response_model=UserResponse)
def get_profile(
    current_user: User = Depends(get_current_user)
):
    return current_user


# ---------------- ROLE-BASED ACCESS ----------------

def require_role(*allowed_roles):
    def role_checker(
        current_user: User = Depends(get_current_user)
    ):
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=403,
                detail="You do not have permission to access this resource"
            )

        return current_user

    return role_checker


@app.get("/api/creator-area")
def creator_area(
    user: User = Depends(require_role("creator"))
):
    return {"message": "Welcome to the Creator area", "user": user.full_name}


@app.get("/api/agency-area")
def agency_area(
    user: User = Depends(require_role("agency"))
):
    return {"message": "Welcome to the Agency area", "user": user.full_name}


@app.get("/api/marketing-area")
def marketing_area(
    user: User = Depends(require_role("marketing_team"))
):
    return {"message": "Welcome to the Marketing Team area", "user": user.full_name}


@app.get("/api/admin-area")
def admin_area(
    user: User = Depends(require_role("administrator"))
):
    return {"message": "Welcome to the Administrator area", "user": user.full_name}

@app.get("/api/admin/users", response_model=list[UserResponse])
def get_all_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role("administrator"))
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    return users

# Add audience analytics
@app.post(
    "/api/analytics/audience",
    response_model=AudienceAnalyticsResponse,
    status_code=201
)
def add_audience_analytics(
    data: AudienceAnalyticsCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    new_audience = AudienceAnalytics(
        user_id=current_user.user_id,
        **data.dict()
    )

    db.add(new_audience)
    db.commit()
    db.refresh(new_audience)

    return new_audience


# Get audience analytics
@app.get(
    "/api/analytics/audience",
    response_model=list[AudienceAnalyticsResponse]
)
def get_audience_analytics(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user)
):
    audience = (
        db.query(AudienceAnalytics)
        .filter(
            AudienceAnalytics.user_id == current_user.user_id
        )
        .order_by(AudienceAnalytics.recorded_at.desc())
        .all()
    )

    return audience


# AUDIENCE INSIGHTS

@app.post(
    "/api/analytics/audience-insights",
    response_model=AudienceInsightResponse
)
def add_audience_insight(
    insight: AudienceInsightCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_insight = AudienceInsight(
        user_id=current_user.user_id,
        platform=insight.platform,
        insight_type=insight.insight_type,
        category=insight.category,
        audience_count=insight.audience_count,
        percentage=insight.percentage
    )

    db.add(new_insight)
    db.commit()
    db.refresh(new_insight)

    return new_insight

@app.get(
    "/api/analytics/audience-insights",
    response_model=list[AudienceInsightResponse]
)
def get_audience_insights(
    platform: str = None,
    insight_type: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    query = db.query(AudienceInsight).filter(
        AudienceInsight.user_id == current_user.user_id
    )

    if platform:
        query = query.filter(AudienceInsight.platform == platform)

    if insight_type:
        query = query.filter(AudienceInsight.insight_type == insight_type)

    return query.order_by(
        AudienceInsight.recorded_at.desc()
    ).all()

# Get audience growth analytics

# Get audience growth analytics and trends

@app.get("/api/analytics/growth")
def get_audience_growth(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    platforms = [
        "instagram",
        "youtube",
        "tiktok",
        "facebook",
        "x",
        "linkedin",
        "snapchat"
    ]

    growth_data = []

    for platform in platforms:

        records = (
            db.query(AudienceAnalytics)
            .filter(
                AudienceAnalytics.user_id == current_user.user_id,
                AudienceAnalytics.platform == platform
            )
            .order_by(AudienceAnalytics.recorded_at.asc())
            .all()
        )

        if not records:
            continue

        first_record = records[0]
        latest_record = records[-1]

        initial_followers = first_record.followers
        current_followers = latest_record.followers

        follower_change = current_followers - initial_followers

        if initial_followers > 0:
            growth_percentage = (
                follower_change / initial_followers
            ) * 100
        else:
            growth_percentage = 0

        if follower_change > 0:
            trend = "growing"
        elif follower_change < 0:
            trend = "declining"
        else:
            trend = "stable"

        growth_data.append({
            "platform": platform,
            "initial_followers": initial_followers,
            "current_followers": current_followers,
            "follower_change": follower_change,
            "growth_percentage": round(growth_percentage, 2),
            "trend": trend,
            "record_count": len(records),
            "history": [
                {
                    "recorded_at": record.recorded_at,
                    "followers": record.followers,
                    "new_followers": record.new_followers
                }
                for record in records
            ]
        })

    return growth_data

# ==========================================
# SOCIAL MEDIA ACCOUNT MANAGEMENT
# ==========================================


# 1. ADD SOCIAL MEDIA ACCOUNT

@app.post(
    "/api/social-accounts",
    response_model=SocialAccountResponse
)
def add_social_account(
    account: SocialAccountCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    new_account = SocialAccount(
        user_id=current_user.user_id,
        platform=account.platform,
        username=account.username,
        platform_account_id=account.platform_account_id,
        display_name=account.display_name,
        connection_status="disconnected"
    )

    db.add(new_account)

    try:
        db.commit()
        db.refresh(new_account)

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="An account for this platform already exists."
        )

    return new_account


# 2. VIEW LOGGED-IN USER'S SOCIAL ACCOUNTS

@app.get(
    "/api/social-accounts",
    response_model=list[SocialAccountResponse]
)
def get_social_accounts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    accounts = (
        db.query(SocialAccount)
        .filter(
            SocialAccount.user_id == current_user.user_id
        )
        .order_by(SocialAccount.created_at.desc())
        .all()
    )

    return accounts


# 3. UPDATE SOCIAL ACCOUNT DETAILS

@app.patch(
    "/api/social-accounts/{account_id}",
    response_model=SocialAccountResponse
)
def update_social_account(
    account_id: int,
    account: SocialAccountUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    existing_account = (
        db.query(SocialAccount)
        .filter(
            SocialAccount.account_id == account_id,
            SocialAccount.user_id == current_user.user_id
        )
        .first()
    )

    if not existing_account:
        raise HTTPException(
            status_code=404,
            detail="Social account not found."
        )

    update_data = account.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(existing_account, key, value)

    db.commit()
    db.refresh(existing_account)

    return existing_account


# 4. DISCONNECT SOCIAL ACCOUNT

@app.post(
    "/api/social-accounts/{account_id}/disconnect",
    response_model=SocialAccountResponse
)
def disconnect_social_account(
    account_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    existing_account = (
        db.query(SocialAccount)
        .filter(
            SocialAccount.account_id == account_id,
            SocialAccount.user_id == current_user.user_id
        )
        .first()
    )

    if not existing_account:
        raise HTTPException(
            status_code=404,
            detail="Social account not found."
        )

    existing_account.connection_status = "disconnected"
    existing_account.connected_at = None

    db.commit()
    db.refresh(existing_account)

    return existing_account


# DEMO SOCIAL MEDIA DATA SYNCHRONIZATION

@app.post("/api/social-accounts/{account_id}/sync-demo")
def sync_demo_social_account(
    account_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Find the account belonging to the logged-in user
    account = (
        db.query(SocialAccount)
        .filter(
            SocialAccount.account_id == account_id,
            SocialAccount.user_id == current_user.user_id
        )
        .first()
    )

    if not account:
        raise HTTPException(
            status_code=404,
            detail="Social account not found."
        )

    # Generate simulated analytics for this platform
    demo_records = get_demo_analytics(
        account.platform,
        account.username
    )

    records_added = 0
    records_skipped = 0

    for record in demo_records:

        existing_record = (
            db.query(ContentAnalytics)
            .filter(
                ContentAnalytics.user_id == current_user.user_id,
                ContentAnalytics.platform == account.platform,
                ContentAnalytics.platform_post_id == record["platform_post_id"]
            )
            .first()
        )

        if existing_record:
            records_skipped += 1
            continue

        new_record = ContentAnalytics(
            user_id=current_user.user_id,
            platform=account.platform,
            platform_post_id=record["platform_post_id"],
            content_title=record["content_title"],
            content_type=record["content_type"],
            published_at=record["published_at"],
            views=record["views"],
            likes=record["likes"],
            comments=record["comments"],
            shares=record["shares"],
            reach=record["reach"],
            impressions=record["impressions"]
        )

        db.add(new_record)
        records_added += 1

    # Update synchronization timestamp without claiming OAuth connection
    account.last_synced_at = datetime.now(timezone.utc)

    db.commit()

    return {
        "message": "Demo analytics synchronization completed.",
        "data_source": "demo",
        "platform": account.platform,
        "records_added": records_added,
        "records_skipped": records_skipped,
        "last_synced_at": account.last_synced_at
    }


@app.post("/api/social-accounts/{account_id}/sync-youtube")
def sync_youtube_account(
    account_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    account = (
        db.query(SocialAccount)
        .filter(
            SocialAccount.account_id == account_id,
            SocialAccount.user_id == current_user.user_id,
            SocialAccount.platform == "youtube"
        )
        .first()
    )

    if not account:
        raise HTTPException(
            status_code=404,
            detail="YouTube account not found."
        )

    channel_id = account.platform_account_id

    if not channel_id:
        raise HTTPException(
            status_code=400,
            detail="YouTube channel ID is missing."
        )

    api_key = os.getenv("YOUTUBE_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="YouTube API key is not configured."
        )

    videos = get_youtube_videos(channel_id, api_key)

    records_added = 0
    records_updated = 0

    try:
        for video in videos:
            published_at = (
                datetime.fromisoformat(
                    video["published_at"].replace("Z", "+00:00")
                )
                if video.get("published_at")
                else None
            )

            existing_record = (
                db.query(ContentAnalytics)
                .filter(
                    ContentAnalytics.user_id == current_user.user_id,
                    ContentAnalytics.platform == "youtube",
                    ContentAnalytics.platform_post_id == video["video_id"]
                )
                .first()
            )

            if existing_record:
                existing_record.data_source = "youtube_api_live"
                existing_record.content_title = video["title"]
                existing_record.published_at = published_at
                existing_record.views = video["views"]
                existing_record.likes = video["likes"]
                existing_record.comments = video["comments"]
                records_updated += 1

            else:
                db.add(ContentAnalytics(
                    user_id=current_user.user_id,
                    platform="youtube",
                    data_source="youtube_api_live",
                    platform_post_id=video["video_id"],
                    content_title=video["title"],
                    content_type="video",
                    published_at=published_at,
                    views=video["views"],
                    likes=video["likes"],
                    comments=video["comments"],
                    shares=0,
                    reach=0,
                    impressions=0
                ))
                records_added += 1

        account.last_synced_at = datetime.now(timezone.utc)
        db.commit()

    except Exception:
        db.rollback()
        raise

    return {
        "message": "Live YouTube synchronization completed.",
        "data_source": "youtube_api_live",
        "platform": "youtube",
        "records_added": records_added,
        "records_updated": records_updated,
        "last_synced_at": account.last_synced_at
    }

# Hashtag Analytics

@app.post(
    "/api/analytics/hashtags",
    response_model=HashtagAnalyticsResponse
)
def add_hashtag_analytics(
    data: HashtagAnalyticsCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_hashtag = HashtagAnalytics(
        user_id=current_user.user_id,
        platform=data.platform,
        hashtag=data.hashtag,
        posts_count=data.posts_count,
        views=data.views,
        likes=data.likes,
        comments=data.comments,
        shares=data.shares
    )

    db.add(new_hashtag)
    db.commit()
    db.refresh(new_hashtag)

    return new_hashtag



import re

@app.get(
    "/api/analytics/hashtags",
    response_model=list[HashtagAnalyticsResponse]
)
def get_hashtag_analytics(
    platform: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    content_records = db.query(ContentAnalytics).filter(
        ContentAnalytics.user_id == current_user.user_id
    )

    if platform:
        content_records = content_records.filter(
            ContentAnalytics.platform == platform
        )

    content_records = content_records.all()

    hashtag_stats = {}

    for content in content_records:
        text = content.content_title or ""

        hashtags = set(
            tag.lower()
            for tag in re.findall(r"#[A-Za-z0-9_]+", text)
        )

        for hashtag in hashtags:
            if hashtag not in hashtag_stats:
                hashtag_stats[hashtag] = {
                    "posts_count": 0,
                    "views": 0,
                    "likes": 0,
                    "comments": 0,
                    "shares": 0
                }

            stats = hashtag_stats[hashtag]

            stats["posts_count"] += 1
            stats["views"] += content.views or 0
            stats["likes"] += content.likes or 0
            stats["comments"] += content.comments or 0
            stats["shares"] += content.shares or 0

    results = []

    for hashtag, stats in hashtag_stats.items():
        results.append({
            "hashtag_id": 0,
            "user_id": current_user.user_id,
            "platform": platform or "youtube",
            "hashtag": hashtag,
            **stats,
            "recorded_at": datetime.now(timezone.utc)
        })

    return sorted(
        results,
        key=lambda item: item["views"],
        reverse=True
    )



# YOUTUBE LIVE API INTEGRATION


def get_youtube_videos(channel_id: str, api_key: str):
    # Step 1: Get the channel's uploads playlist
    params = urlencode({
        "part": "contentDetails",
        "id": channel_id,
        "key": api_key
    })

    url = (
        "https://www.googleapis.com/youtube/v3/channels?"
        + params
    )

    try:
        with urlopen(url, timeout=15) as response:
            result = json.loads(response.read().decode("utf-8"))

    except HTTPError as error:
        raise HTTPException(
            status_code=502,
            detail=f"YouTube API error: {error.code}"
        )

    except (URLError, TimeoutError):
        raise HTTPException(
            status_code=502,
            detail="Unable to connect to YouTube API."
        )

    items = result.get("items", [])

    if not items:
        raise HTTPException(
            status_code=404,
            detail="YouTube channel not found."
        )

    uploads_playlist_id = (
        items[0]["contentDetails"]["relatedPlaylists"]["uploads"]
    )

    # Step 2: Fetch the latest 50 uploaded videos
    params = urlencode({
        "part": "snippet",
        "playlistId": uploads_playlist_id,
        "maxResults": 50,
        "key": api_key
    })

    url = (
        "https://www.googleapis.com/youtube/v3/playlistItems?"
        + params
    )

    try:
        with urlopen(url, timeout=15) as response:
            result = json.loads(response.read().decode("utf-8"))

    except HTTPError as error:
        raise HTTPException(
            status_code=502,
            detail=f"YouTube API error: {error.code}"
        )

    except (URLError, TimeoutError):
        raise HTTPException(
            status_code=502,
            detail="Unable to fetch YouTube videos."
        )

    videos = []

    for item in result.get("items", []):
        snippet = item.get("snippet", {})
        resource = snippet.get("resourceId", {})
        video_id = resource.get("videoId")

        if video_id:
            videos.append({
                "video_id": video_id,
                "title": snippet.get("title", "Untitled"),
                "published_at": snippet.get("publishedAt")
            })

    # Step 3: Get actual statistics for the videos
    if not videos:
        return []

    video_ids = ",".join(video["video_id"] for video in videos)

    params = urlencode({
        "part": "statistics",
        "id": video_ids,
        "key": api_key
    })

    url = (
        "https://www.googleapis.com/youtube/v3/videos?"
        + params
    )

    try:
        with urlopen(url, timeout=15) as response:
            result = json.loads(response.read().decode("utf-8"))

    except HTTPError as error:
        raise HTTPException(
            status_code=502,
            detail=f"YouTube API error: {error.code}"
        )

    except (URLError, TimeoutError):
        raise HTTPException(
            status_code=502,
            detail="Unable to fetch YouTube video statistics."
        )

    statistics_by_id = {
        item["id"]: item.get("statistics", {})
        for item in result.get("items", [])
    }

    for video in videos:
        stats = statistics_by_id.get(video["video_id"], {})

        video["views"] = int(stats.get("viewCount", 0))
        video["likes"] = int(stats.get("likeCount", 0))
        video["comments"] = int(stats.get("commentCount", 0))

    return videos

@app.get("/api/integrations/youtube/channel/{channel_id}")
def get_youtube_channel(
    channel_id: str,
    current_user: User = Depends(get_current_user)
):
    api_key = os.getenv("YOUTUBE_API_KEY")

    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="YouTube API key is not configured."
        )

    params = urlencode({
        "part": "snippet,statistics",
        "id": channel_id,
        "key": api_key
    })

    url = (
        "https://www.googleapis.com/youtube/v3/channels?"
        + params
    )

    try:
        with urlopen(url, timeout=15) as response:
            result = json.loads(response.read().decode("utf-8"))

    except HTTPError as error:
        raise HTTPException(
            status_code=502,
            detail=f"YouTube API error: {error.code}"
        )

    except (URLError, TimeoutError):
        raise HTTPException(
            status_code=502,
            detail="Unable to connect to YouTube API."
        )

    items = result.get("items", [])

    if not items:
        raise HTTPException(
            status_code=404,
            detail="YouTube channel not found."
        )

    channel = items[0]
    statistics = channel.get("statistics", {})
    snippet = channel.get("snippet", {})

    return {
        "data_source": "youtube_api_live",
        "channel_id": channel_id,
        "channel_name": snippet.get("title"),
        "description": snippet.get("description"),
        "published_at": snippet.get("publishedAt"),
        "subscribers": int(
            statistics.get("subscriberCount", 0)
        ),
        "total_views": int(
            statistics.get("viewCount", 0)
        ),
        "total_videos": int(
            statistics.get("videoCount", 0)
        )
    }



# ==========================================
# FACEBOOK LIVE API INTEGRATION
# ==========================================

# 1. VERIFY FACEBOOK PAGE ACCESS TOKEN

@app.get("/api/integrations/facebook/check-token")
def check_facebook_token():

    access_token = os.getenv("FACEBOOK_ACCESS_TOKEN")

    if not access_token:
        raise HTTPException(
            status_code=500,
            detail="Facebook access token not configured."
        )

    params = urlencode({
        "fields": "id,name",
        "access_token": access_token
    })

    url = f"https://graph.facebook.com/v27.0/me?{params}"

    try:
        with urlopen(url, timeout=20) as response:
            result = json.loads(
                response.read().decode("utf-8")
            )

        return {
            "status": "success",
            "page_id": result.get("id"),
            "page_name": result.get("name")
        }

    except HTTPError as error:
        error_data = json.loads(
            error.read().decode("utf-8")
        )

        raise HTTPException(
            status_code=502,
            detail=error_data.get("error", {}).get(
                "message",
                "Facebook token verification failed."
            )
        )


# 2. GET FACEBOOK PAGE INSIGHTS

@app.get("/api/integrations/facebook/page-insights")
def get_facebook_page_insights(
    current_user: User = Depends(get_current_user)
):

    page_id = os.getenv("FACEBOOK_PAGE_ID")
    access_token = os.getenv("FACEBOOK_ACCESS_TOKEN")

    if not page_id or not access_token:
        raise HTTPException(
            status_code=500,
            detail="Facebook credentials are not configured."
        )

    params = urlencode({
        "metric": "page_total_actions",
        "period": "day",
        "access_token": access_token
    })

    url = (
        f"https://graph.facebook.com/v27.0/"
        f"{page_id}/insights?{params}"
    )

    try:
        with urlopen(url, timeout=20) as response:
            result = json.loads(
                response.read().decode("utf-8")
            )

    except HTTPError as error:
        error_data = json.loads(
            error.read().decode("utf-8")
        )

        raise HTTPException(
            status_code=502,
            detail=error_data.get("error", {}).get(
                "message",
                "Facebook API request failed."
            )
        )

    except Exception:
        raise HTTPException(
            status_code=502,
            detail="Unable to connect to Facebook API."
        )

    insights = []

    for metric in result.get("data", []):
        insights.append({
            "metric": metric.get("name"),
            "title": metric.get("title"),
            "values": metric.get("values", [])
        })

    return {
        "data_source": "facebook_api_live",
        "page_id": page_id,
        "insights": insights
    }

# ==========================================
# INSTAGRAM LIVE API INTEGRATION
# ==========================================

@app.get("/api/integrations/instagram/account-insights")
def get_instagram_account_insights(
    current_user: User = Depends(get_current_user)
):
    instagram_user_id = os.getenv("INSTAGRAM_USER_ID")
    access_token = os.getenv("INSTAGRAM_ACCESS_TOKEN")

    if not instagram_user_id or not access_token:
        raise HTTPException(
            status_code=500,
            detail="Instagram credentials are not configured."
        )

    base_url = (
        f"https://graph.facebook.com/v27.0/"
        f"{instagram_user_id}"
    )

    try:
        # 1. Fetch Instagram profile information
        profile_params = urlencode({
            "fields": "id,username,followers_count,media_count",
            "access_token": access_token
        })

        profile_url = f"{base_url}?{profile_params}"

        with urlopen(profile_url, timeout=20) as response:
            profile = json.loads(
                response.read().decode("utf-8")
            )

        # 2. Fetch daily reach
        reach_params = urlencode({
            "metric": "reach",
            "period": "day",
            "access_token": access_token
        })

        reach_url = f"{base_url}/insights?{reach_params}"

        with urlopen(reach_url, timeout=20) as response:
            reach_result = json.loads(
                response.read().decode("utf-8")
            )

        # 3. Fetch total-value metrics separately
        total_params = urlencode({
            "metric": "profile_views,total_interactions",
            "period": "day",
            "metric_type": "total_value",
            "access_token": access_token
        })

        total_url = f"{base_url}/insights?{total_params}"

        with urlopen(total_url, timeout=20) as response:
            total_result = json.loads(
                response.read().decode("utf-8")
            )

    except HTTPError as error:
        try:
            error_data = json.loads(
                error.read().decode("utf-8")
            )
            message = error_data.get("error", {}).get(
                "message",
                "Instagram API request failed."
            )
        except (ValueError, AttributeError):
            message = "Instagram API request failed."

        raise HTTPException(
            status_code=502,
            detail=message
        )

    except (URLError, TimeoutError):
        raise HTTPException(
            status_code=502,
            detail="Unable to connect to Instagram API."
        )

    return {
        "data_source": "instagram_api_live",
        "instagram_user_id": instagram_user_id,
        "username": profile.get("username"),
        "followers": profile.get("followers_count"),
        "total_posts": profile.get("media_count"),
        "reach": reach_result.get("data", []),
        "total_value_insights": total_result.get("data", [])
    }


def get_exchange_rate(currency: str):
    currency = currency.upper()

    # INR does not need conversion
    if currency == "INR":
        return Decimal("1"), date.today()

    url = f"https://api.frankfurter.dev/v2/rate/{currency}/INR"

    try:
        response = httpx.get(url, timeout=10)
        response.raise_for_status()

        result = response.json()

        exchange_rate = Decimal(str(result["rate"]))
        rate_date = date.fromisoformat(result["date"])

        return exchange_rate, rate_date

    except (httpx.HTTPError, KeyError, ValueError) as error:
        raise HTTPException(
            status_code=503,
            detail=f"Unable to fetch {currency} to INR exchange rate. Please try again later."
        )

# ==========================================
# REVENUE & EARNINGS MANAGEMENT
# ==========================================

# 1. ADD REVENUE RECORD


@app.post(
    "/api/revenue",
    response_model=RevenueResponse,
    status_code=201
)
def add_revenue(
    data: RevenueCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    currency = data.currency.upper()

    # Get exchange rate
    exchange_rate, rate_date = get_exchange_rate(currency)

    # Convert original amount into INR
    amount_in_inr = (
        data.amount * exchange_rate
    ).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP
    )

    new_revenue = Revenue(
        user_id=current_user.user_id,
        platform=data.platform.lower(),
        revenue_type=data.revenue_type.lower(),
        amount=data.amount,
        currency=currency,
        exchange_rate=exchange_rate,
        amount_in_inr=amount_in_inr,
        rate_date=rate_date,
        rate_provider="Identity" if currency == "INR" else "Frankfurter",
        description=data.description,
        earned_at=data.earned_at or datetime.now(timezone.utc)
    )

    db.add(new_revenue)
    db.flush()

    new_notification = Notification(
        user_id=current_user.user_id,
        title="New Revenue Recorded",
        message=f"New revenue of {currency} {data.amount} has been recorded from {data.platform}.",
        notification_type="revenue"
    )

    db.add(new_notification)

    db.commit()
    db.refresh(new_revenue)

    return new_revenue

# 2. GET CREATOR'S REVENUE RECORDS

@app.get(
    "/api/revenue",
    response_model=list[RevenueResponse]
)
def get_revenue(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    revenue_records = (
        db.query(Revenue)
        .filter(
            Revenue.user_id == current_user.user_id
        )
        .order_by(Revenue.earned_at.desc())
        .all()
    )

    return revenue_records

# 3. GET REVENUE SUMMARY


@app.get("/api/revenue/summary")
def get_revenue_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Original earnings grouped by currency
    totals = (
        db.query(
            Revenue.currency,
            func.sum(Revenue.amount).label("total_amount"),
            func.count(Revenue.revenue_id).label("record_count")
        )
        .filter(Revenue.user_id == current_user.user_id)
        .group_by(Revenue.currency)
        .all()
    )

    # Original platform-wise earnings
    platform_totals = (
        db.query(
            Revenue.platform,
            Revenue.currency,
            func.sum(Revenue.amount).label("total_amount")
        )
        .filter(Revenue.user_id == current_user.user_id)
        .group_by(Revenue.platform, Revenue.currency)
        .all()
    )

    # Combined INR earnings
    total_revenue_in_inr = (
        db.query(
            func.coalesce(
                func.sum(Revenue.amount_in_inr),
                0
            )
        )
        .filter(
            Revenue.user_id == current_user.user_id
        )
        .scalar()
    )

    # Platform-wise INR earnings
    platform_totals_in_inr = (
        db.query(
            Revenue.platform,
            func.sum(Revenue.amount_in_inr).label("total_amount_in_inr")
        )
        .filter(
            Revenue.user_id == current_user.user_id,
            Revenue.amount_in_inr.isnot(None)
        )
        .group_by(Revenue.platform)
        .all()
    )

    # Monthly earnings in original currencies
    monthly_month = func.date_trunc(
        "month",
        Revenue.earned_at
    )

    monthly_totals = (
        db.query(
            monthly_month.label("month"),
            Revenue.currency,
            func.sum(Revenue.amount).label("total_amount")
        )
        .filter(Revenue.user_id == current_user.user_id)
        .group_by(monthly_month, Revenue.currency)
        .order_by(monthly_month)
        .all()
    )

    return {
        "total_revenue_in_inr": total_revenue_in_inr,

        "platform_totals_in_inr": [
            {
                "platform": row.platform,
                "total_amount_in_inr": row.total_amount_in_inr
            }
            for row in platform_totals_in_inr
        ],

        "totals_by_currency": [
            {
                "currency": row.currency,
                "total_amount": row.total_amount,
                "record_count": row.record_count
            }
            for row in totals
        ],

        "platform_totals": [
            {
                "platform": row.platform,
                "currency": row.currency,
                "total_amount": row.total_amount
            }
            for row in platform_totals
        ],

        "monthly_totals": [
            {
                "month": row.month,
                "currency": row.currency,
                "total_amount": row.total_amount
            }
            for row in monthly_totals
        ]
    }

# ==========================================
# SPONSORSHIP MANAGEMENT
# ==========================================

# 1. ADD SPONSORSHIP DEAL


@app.post(
    "/api/sponsorships",
    response_model=SponsorshipResponse,
    status_code=201
)
def add_sponsorship(
    data: SponsorshipCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_sponsorship = Sponsorship(
        user_id=current_user.user_id,
        brand_name=data.brand_name,
        campaign_name=data.campaign_name,
        platform=data.platform.lower(),
        deal_amount=data.deal_amount,
        currency=data.currency.upper(),
        status=data.status.lower(),
        start_date=data.start_date,
        deadline=data.deadline,
        description=data.description
    )

    db.add(new_sponsorship)
    db.flush()

    new_notification = Notification(
        user_id=current_user.user_id,
        title="New Sponsorship Added",
        message=f"A new sponsorship deal '{data.campaign_name}' from {data.brand_name} has been added.",
        notification_type="sponsorship"
    )

    db.add(new_notification)

    db.commit()
    db.refresh(new_sponsorship)

    return new_sponsorship

# 2. GET CREATOR'S SPONSORSHIP DEALS

@app.get(
    "/api/sponsorships",
    response_model=list[SponsorshipResponse]
)
def get_sponsorships(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sponsorship_records = (
        db.query(Sponsorship)
        .filter(
            Sponsorship.user_id == current_user.user_id
        )
        .order_by(Sponsorship.created_at.desc())
        .all()
    )

    return sponsorship_records

# 3. UPDATE SPONSORSHIP STATUS


@app.patch("/api/sponsorships/{sponsorship_id}/status")
def update_sponsorship_status(
    sponsorship_id: int,
    status: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    allowed_statuses = [
        "pending",
        "active",
        "completed",
        "cancelled"
    ]

    new_status = status.lower()

    if new_status not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail="Invalid sponsorship status"
        )

    sponsorship = (
        db.query(Sponsorship)
        .filter(
            Sponsorship.sponsorship_id == sponsorship_id,
            Sponsorship.user_id == current_user.user_id
        )
        .first()
    )

    if not sponsorship:
        raise HTTPException(
            status_code=404,
            detail="Sponsorship not found"
        )

    old_status = sponsorship.status

    sponsorship.status = new_status

    if old_status != new_status:
        new_notification = Notification(
            user_id=current_user.user_id,
            title="Sponsorship Status Updated",
            message=f"Your sponsorship '{sponsorship.campaign_name}' status changed from {old_status} to {new_status}.",
            notification_type="sponsorship"
        )

        db.add(new_notification)

    db.commit()
    db.refresh(sponsorship)

    return {
        "message": "Sponsorship status updated successfully",
        "sponsorship_id": sponsorship.sponsorship_id,
        "status": sponsorship.status
    }


# 5. EDIT SPONSORSHIP DETAILS

@app.patch(
    "/api/sponsorships/{sponsorship_id}",
    response_model=SponsorshipResponse
)
def edit_sponsorship(
    sponsorship_id: int,
    data: SponsorshipUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sponsorship = (
        db.query(Sponsorship)
        .filter(
            Sponsorship.sponsorship_id == sponsorship_id,
            Sponsorship.user_id == current_user.user_id
        )
        .first()
    )

    if not sponsorship:
        raise HTTPException(
            status_code=404,
            detail="Sponsorship not found"
        )

    update_data = data.model_dump(exclude_unset=True)

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="No fields provided for update"
        )

    required_fields = [
        "brand_name",
        "campaign_name",
        "platform",
        "deal_amount",
        "currency",
        "status"
    ]

    for field in required_fields:
        if field in update_data and update_data[field] is None:
            raise HTTPException(
                status_code=400,
                detail=f"{field} cannot be null"
            )

    allowed_statuses = [
        "pending",
        "active",
        "completed",
        "cancelled"
    ]

    if "status" in update_data:
        update_data["status"] = update_data["status"].lower()

        if update_data["status"] not in allowed_statuses:
            raise HTTPException(
                status_code=400,
                detail="Invalid sponsorship status"
            )

    if "platform" in update_data:
        update_data["platform"] = update_data["platform"].lower()

    if "currency" in update_data:
        update_data["currency"] = update_data["currency"].upper()

    for field, value in update_data.items():
        setattr(sponsorship, field, value)

    db.commit()
    db.refresh(sponsorship)

    return sponsorship


# 6. DELETE SPONSORSHIP DEAL

@app.delete("/api/sponsorships/{sponsorship_id}")
def delete_sponsorship(
    sponsorship_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sponsorship = (
        db.query(Sponsorship)
        .filter(
            Sponsorship.sponsorship_id == sponsorship_id,
            Sponsorship.user_id == current_user.user_id
        )
        .first()
    )

    if not sponsorship:
        raise HTTPException(
            status_code=404,
            detail="Sponsorship not found"
        )

    db.delete(sponsorship)
    db.commit()

    return {
        "message": "Sponsorship deleted successfully",
        "sponsorship_id": sponsorship_id
    }


# 4. GET SPONSORSHIP SUMMARY

@app.get("/api/sponsorships/summary")
def get_sponsorship_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    sponsorships = (
        db.query(Sponsorship)
        .filter(
            Sponsorship.user_id == current_user.user_id
        )
        .all()
    )

    currency_totals = {}

    summary = {
        "total_deals": len(sponsorships),
        "total_deal_value_by_currency": currency_totals,
        "pending_deals": 0,
        "active_deals": 0,
        "completed_deals": 0,
        "cancelled_deals": 0
    }

    for sponsorship in sponsorships:
        currency = sponsorship.currency.upper()

        currency_totals[currency] = (
            currency_totals.get(currency, Decimal("0.00"))
            + sponsorship.deal_amount
        )

        status = sponsorship.status.lower()

        if status in summary:
            summary[status + "_deals"] += 1

    return summary

# ==========================================
# NOTIFICATION MANAGEMENT
# ==========================================

# 1. CREATE NOTIFICATION

@app.post(
    "/api/notifications",
    response_model=NotificationResponse,
    status_code=201
)
def create_notification(
    data: NotificationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_notification = Notification(
        user_id=current_user.user_id,
        title=data.title,
        message=data.message,
        notification_type=data.notification_type.lower()
    )

    db.add(new_notification)
    db.commit()
    db.refresh(new_notification)

    return new_notification

# 2. GET ALL NOTIFICATIONS

@app.get(
    "/api/notifications",
    response_model=list[NotificationResponse]
)
def get_notifications(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notifications = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.user_id)
        .order_by(Notification.created_at.desc())
        .all()
    )

    return notifications

# 3. MARK NOTIFICATION AS READ

@app.patch("/api/notifications/{notification_id}/read")
def mark_notification_as_read(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notification = (
        db.query(Notification)
        .filter(
            Notification.notification_id == notification_id,
            Notification.user_id == current_user.user_id
        )
        .first()
    )

    if not notification:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    notification.is_read = True

    db.commit()
    db.refresh(notification)

    return {
        "message": "Notification marked as read",
        "notification_id": notification.notification_id,
        "is_read": notification.is_read
    }

# 4. MARK ALL NOTIFICATIONS AS READ

@app.patch("/api/notifications/read-all")
def mark_all_notifications_as_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    updated_count = (
        db.query(Notification)
        .filter(
            Notification.user_id == current_user.user_id,
            Notification.is_read == False
        )
        .update(
            {Notification.is_read: True},
            synchronize_session=False
        )
    )

    db.commit()

    return {
        "message": "All notifications marked as read",
        "updated_count": updated_count
    }

# 5. DELETE NOTIFICATION

@app.delete("/api/notifications/{notification_id}")
def delete_notification(
    notification_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    notification = (
        db.query(Notification)
        .filter(
            Notification.notification_id == notification_id,
            Notification.user_id == current_user.user_id
        )
        .first()
    )

    if not notification:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    db.delete(notification)
    db.commit()

    return {
        "message": "Notification deleted successfully",
        "notification_id": notification_id
    }


# ==========================================
# REPORT GENERATION
# ==========================================

def report_value(value):
    """Convert database values into report-friendly values."""
    if value is None:
        return ""
    if isinstance(value, Decimal):
        return float(value)
    if isinstance(value, datetime):
        return value.strftime("%Y-%m-%d %H:%M")
    return value


def generate_report_data(db: Session, user_id: int):

    # --------------------------------------
    # FETCH USER-SPECIFIC DATA
    # --------------------------------------

    content_records = (
        db.query(ContentAnalytics)
        .filter(ContentAnalytics.user_id == user_id)
        .order_by(ContentAnalytics.published_at.desc())
        .all()
    )

    audience_records = (
        db.query(AudienceAnalytics)
        .filter(AudienceAnalytics.user_id == user_id)
        .order_by(AudienceAnalytics.recorded_at.asc())
        .all()
    )

    insight_records = (
        db.query(AudienceInsight)
        .filter(AudienceInsight.user_id == user_id)
        .order_by(AudienceInsight.recorded_at.desc())
        .all()
    )

    hashtag_records = (
        db.query(HashtagAnalytics)
        .filter(HashtagAnalytics.user_id == user_id)
        .order_by(HashtagAnalytics.views.desc())
        .all()
    )

    revenue_records = (
        db.query(Revenue)
        .filter(Revenue.user_id == user_id)
        .order_by(Revenue.earned_at.desc())
        .all()
    )

    sponsorship_records = (
        db.query(Sponsorship)
        .filter(Sponsorship.user_id == user_id)
        .order_by(Sponsorship.created_at.desc())
        .all()
    )

    notification_records = (
        db.query(Notification)
        .filter(Notification.user_id == user_id)
        .order_by(Notification.created_at.desc())
        .all()
    )

    # --------------------------------------
    # CONTENT ANALYTICS
    # --------------------------------------

    total_views = sum(r.views or 0 for r in content_records)
    total_likes = sum(r.likes or 0 for r in content_records)
    total_comments = sum(r.comments or 0 for r in content_records)
    total_shares = sum(r.shares or 0 for r in content_records)
    total_reach = sum(r.reach or 0 for r in content_records)
    total_impressions = sum(r.impressions or 0 for r in content_records)

    total_engagement = total_likes + total_comments + total_shares

    engagement_rate = (
        (total_engagement / total_views) * 100
        if total_views else 0
    )

    content_rows = [
        [
            r.content_id,
            r.content_title or "",
            r.platform,
            r.content_type or "",
            report_value(r.published_at),
            r.views or 0,
            r.likes or 0,
            r.comments or 0,
            r.shares or 0,
            r.reach or 0,
            r.impressions or 0
        ]
        for r in content_records
    ]

    # --------------------------------------
    # CONTENT TRENDS
    # --------------------------------------

    trends = defaultdict(lambda: {
        "posts": 0,
        "views": 0,
        "likes": 0,
        "comments": 0,
        "shares": 0
    })

    for r in content_records:
        if r.published_at:
            trend_date = r.published_at.strftime("%Y-%m-%d")
            key = (trend_date, r.platform)

            trends[key]["posts"] += 1
            trends[key]["views"] += r.views or 0
            trends[key]["likes"] += r.likes or 0
            trends[key]["comments"] += r.comments or 0
            trends[key]["shares"] += r.shares or 0

    trend_rows = []

    for (trend_date, platform), values in sorted(trends.items()):
        trend_rows.append([
            trend_date,
            platform,
            values["posts"],
            values["views"],
            values["likes"],
            values["comments"],
            values["shares"]
        ])

    # --------------------------------------
    # AUDIENCE GROWTH
    # --------------------------------------

    audience_rows = [
        [
            r.platform,
            report_value(r.recorded_at),
            r.followers or 0,
            r.new_followers or 0,
            r.reach or 0,
            r.impressions or 0,
            r.profile_visits or 0
        ]
        for r in audience_records
    ]

    latest_audience = {}

    for r in audience_records:
        latest_audience[r.platform] = r

    audience_summary_rows = [
        [
            platform,
            record.followers or 0,
            record.new_followers or 0,
            record.reach or 0,
            record.impressions or 0,
            record.profile_visits or 0
        ]
        for platform, record in sorted(latest_audience.items())
    ]

    # --------------------------------------
    # AUDIENCE INSIGHTS
    # --------------------------------------

    insight_rows = [
        [
            r.platform,
            r.insight_type or "",
            r.category or "",
            r.audience_count or 0,
            r.percentage or 0,
            report_value(r.recorded_at)
        ]
        for r in insight_records
    ]

    # --------------------------------------
    # HASHTAG ANALYTICS
    # --------------------------------------

    hashtag_rows = [
        [
            r.platform,
            r.hashtag,
            r.posts_count or 0,
            r.views or 0,
            r.likes or 0,
            r.comments or 0,
            r.shares or 0
        ]
        for r in hashtag_records
    ]

    # --------------------------------------
    # REVENUE ANALYTICS
    # --------------------------------------

    revenue_by_currency = defaultdict(Decimal)

    for r in revenue_records:
        currency = r.currency or "Unknown"
        revenue_by_currency[currency] += Decimal(str(r.amount or 0))

    revenue_summary_rows = [
        [currency, float(amount)]
        for currency, amount in sorted(revenue_by_currency.items())
    ]

    revenue_rows = [
        [
            r.revenue_id,
            r.platform,
            r.revenue_type or "",
            float(r.amount or 0),
            r.currency or "",
            r.description or "",
            report_value(r.earned_at)
        ]
        for r in revenue_records
    ]

    # --------------------------------------
    # SPONSORSHIP ANALYTICS
    # --------------------------------------

    sponsorship_by_currency = defaultdict(Decimal)
    sponsorship_status = defaultdict(int)

    for r in sponsorship_records:
        currency = r.currency or "Unknown"
        sponsorship_by_currency[currency] += Decimal(
            str(r.deal_amount or 0)
        )
        sponsorship_status[r.status or "Unknown"] += 1

    sponsorship_summary_rows = [
        [currency, float(amount)]
        for currency, amount in sorted(sponsorship_by_currency.items())
    ]

    sponsorship_status_rows = [
        [status, count]
        for status, count in sorted(sponsorship_status.items())
    ]

    sponsorship_rows = [
        [
            r.sponsorship_id,
            r.brand_name or "",
            r.campaign_name or "",
            r.platform or "",
            float(r.deal_amount or 0),
            r.currency or "",
            r.status or "",
            report_value(r.start_date),
            report_value(r.deadline)
        ]
        for r in sponsorship_records
    ]

    # --------------------------------------
    # NOTIFICATION ANALYTICS
    # --------------------------------------

    total_notifications = len(notification_records)

    read_notifications = sum(
        1 for r in notification_records if r.is_read
    )

    unread_notifications = total_notifications - read_notifications

    notification_rows = [
        [
            r.notification_id,
            r.title or "",
            r.notification_type or "",
            r.message or "",
            "Read" if r.is_read else "Unread",
            report_value(r.created_at)
        ]
        for r in notification_records
    ]

    # --------------------------------------
    # EXECUTIVE SUMMARY
    # --------------------------------------

    summary_rows = [
        ["Total Content Posts", len(content_records)],
        ["Total Views", total_views],
        ["Total Likes", total_likes],
        ["Total Comments", total_comments],
        ["Total Shares", total_shares],
        ["Total Reach", total_reach],
        ["Total Impressions", total_impressions],
        ["Engagement Rate (%)", round(engagement_rate, 2)],
        ["Audience Records", len(audience_records)],
        ["Audience Insight Records", len(insight_records)],
        ["Hashtags Tracked", len(hashtag_records)],
        ["Revenue Records", len(revenue_records)],
        ["Total Revenue Records", len(revenue_records)],
        ["Total Sponsorships", len(sponsorship_records)],
        ["Total Notifications", total_notifications],
        ["Read Notifications", read_notifications],
        ["Unread Notifications", unread_notifications]
    ]

    # --------------------------------------
    # REPORT SECTIONS
    # --------------------------------------

    sections = [
        {
            "title": "Content Analytics",
            "headers": [
                "Content ID", "Title", "Platform", "Type", "Published At",
                "Views", "Likes", "Comments", "Shares", "Reach", "Impressions"
            ],
            "rows": content_rows
        },
        {
            "title": "Content Trends",
            "headers": [
                "Date", "Platform", "Posts", "Views",
                "Likes", "Comments", "Shares"
            ],
            "rows": trend_rows
        },
        {
            "title": "Audience Growth History",
            "headers": [
                "Platform", "Recorded At", "Followers", "New Followers",
                "Reach", "Impressions", "Profile Visits"
            ],
            "rows": audience_rows
        },
        {
            "title": "Latest Audience Summary",
            "headers": [
                "Platform", "Followers", "New Followers",
                "Reach", "Impressions", "Profile Visits"
            ],
            "rows": audience_summary_rows
        },
        {
            "title": "Audience Insights",
            "headers": [
                "Platform", "Insight Type", "Category",
                "Audience Count", "Percentage", "Recorded At"
            ],
            "rows": insight_rows
        },
        {
            "title": "Hashtag Analytics",
            "headers": [
                "Platform", "Hashtag", "Posts",
                "Views", "Likes", "Comments", "Shares"
            ],
            "rows": hashtag_rows
        },
        {
            "title": "Revenue Summary",
            "headers": ["Currency", "Total Revenue"],
            "rows": revenue_summary_rows
        },
        {
            "title": "Revenue Records",
            "headers": [
                "Revenue ID", "Platform", "Revenue Type",
                "Amount", "Currency", "Description", "Earned At"
            ],
            "rows": revenue_rows
        },
        {
            "title": "Sponsorship Summary",
            "headers": ["Currency", "Total Deal Value"],
            "rows": sponsorship_summary_rows
        },
        {
            "title": "Sponsorship Status",
            "headers": ["Status", "Number of Deals"],
            "rows": sponsorship_status_rows
        },
        {
            "title": "Sponsorship Records",
            "headers": [
                "ID", "Brand", "Campaign", "Platform", "Deal Amount",
                "Currency", "Status", "Start Date", "Deadline"
            ],
            "rows": sponsorship_rows
        },
        {
            "title": "Notifications",
            "headers": [
                "Notification ID", "Title", "Type",
                "Message", "Status", "Created At"
            ],
            "rows": notification_rows
        }
    ]

    return {
        "report_type": "CreatorIQ Performance Report",
        "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "summary_rows": summary_rows,
        "sections": sections
    }


# ==========================================
# EXPORT PDF REPORT
# ==========================================

@app.get("/api/reports/export/pdf")
def export_report_pdf(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    report = generate_report_data(db, current_user.user_id)

    buffer = BytesIO()

    pdf = SimpleDocTemplate(
        buffer,
        pagesize=landscape(A4),
        rightMargin=25,
        leftMargin=25,
        topMargin=30,
        bottomMargin=30
    )

    styles = getSampleStyleSheet()
    elements = []

    elements.append(
        Paragraph("CreatorIQ Performance Report", styles["Title"])
    )

    elements.append(Spacer(1, 10))

    elements.append(
        Paragraph(
            f"Generated At: {escape(report['generated_at'])}",
            styles["Normal"]
        )
    )

    elements.append(Spacer(1, 20))

    elements.append(
        Paragraph("Executive Summary", styles["Heading2"])
    )

    summary_data = [["Metric", "Value"]] + report["summary_rows"]

    summary_table = Table(
        summary_data,
        colWidths=[250, 180],
        repeatRows=1
    )

    summary_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#26345c")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1),
         [colors.white, colors.HexColor("#f1f4fa")]),
        ("PADDING", (0, 0), (-1, -1), 7)
    ]))

    elements.append(summary_table)
    elements.append(Spacer(1, 25))

    # Add each detailed analytics section

    for section in report["sections"]:

        elements.append(
            Paragraph(escape(section["title"]), styles["Heading2"])
        )

        elements.append(Spacer(1, 8))

        table_data = [section["headers"]]

        if section["rows"]:
            for row in section["rows"]:
                table_data.append([
                    Paragraph(
                        escape(str(report_value(value))),
                        ParagraphStyle(
                            "ReportCell",
                            parent=styles["Normal"],
                            fontSize=7,
                            leading=9
                        )
                    )
                    for value in row
                ])
        else:
            table_data.append(["No records available"] +
                              [""] * (len(section["headers"]) - 1))

        available_width = landscape(A4)[0] - 50
        column_width = available_width / len(section["headers"])

        data_table = Table(
            table_data,
            colWidths=[column_width] * len(section["headers"]),
            repeatRows=1
        )

        data_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#26345c")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 7),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.grey),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1),
             [colors.white, colors.HexColor("#f1f4fa")]),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("PADDING", (0, 0), (-1, -1), 5)
        ]))

        elements.append(data_table)
        elements.append(Spacer(1, 20))

    pdf.build(elements)

    buffer.seek(0)

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={
            "Content-Disposition":
            "attachment; filename=creatoriq_detailed_report.pdf"
        }
    )


# ==========================================
# EXPORT EXCEL REPORT
# ==========================================

@app.get("/api/reports/export/excel")
def export_report_excel(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    report = generate_report_data(db, current_user.user_id)

    workbook = Workbook()

    # --------------------------------------
    # EXECUTIVE SUMMARY SHEET
    # --------------------------------------

    summary_sheet = workbook.active
    summary_sheet.title = "Executive Summary"

    summary_sheet.append(["CreatorIQ Performance Report"])
    summary_sheet.append(["Generated At", report["generated_at"]])
    summary_sheet.append([])
    summary_sheet.append(["Metric", "Value"])

    for row in report["summary_rows"]:
        summary_sheet.append(row)

    # --------------------------------------
    # DETAILED ANALYTICS SHEETS
    # --------------------------------------

    for section in report["sections"]:

        sheet = workbook.create_sheet(
            title=section["title"][:31]
        )

        sheet.append([section["title"]])
        sheet.append(section["headers"])

        if section["rows"]:
            for row in section["rows"]:
                sheet.append([
                    report_value(value) for value in row
                ])
        else:
            sheet.append(["No records available"])

        # Format header
        for cell in sheet[2]:
            cell.font = Font(bold=True, color="FFFFFF")
            cell.fill = PatternFill(
                start_color="26345C",
                end_color="26345C",
                fill_type="solid"
            )
            cell.alignment = Alignment(
                horizontal="center",
                vertical="center"
            )

        # Set readable column widths
        for column_cells in sheet.columns:
            column_letter = get_column_letter(
                column_cells[0].column
            )

            max_length = max(
                len(str(cell.value or ""))
                for cell in column_cells
            )

            sheet.column_dimensions[column_letter].width = min(
                max(max_length + 3, 15),
                40
            )

        sheet.freeze_panes = "A3"
        sheet.auto_filter.ref = sheet.dimensions

    # Format summary sheet
    for cell in summary_sheet[4]:
        cell.font = Font(bold=True, color="FFFFFF")
        cell.fill = PatternFill(
            start_color="26345C",
            end_color="26345C",
            fill_type="solid"
        )

    summary_sheet.column_dimensions["A"].width = 35
    summary_sheet.column_dimensions["B"].width = 25
    summary_sheet.freeze_panes = "A5"

    # --------------------------------------
    # CREATE EXCEL FILE
    # --------------------------------------

    buffer = BytesIO()
    workbook.save(buffer)
    buffer.seek(0)

    return StreamingResponse(
        buffer,
        media_type=(
            "application/vnd.openxmlformats-officedocument."
            "spreadsheetml.sheet"
        ),
        headers={
            "Content-Disposition":
            "attachment; filename=creatoriq_detailed_report.xlsx"
        }
    )

# ==========================================
# KPI MONITORING
# ==========================================

# 1. CREATE KPI

@app.post(
    "/api/kpis",
    response_model=KPIResponse,
    status_code=201
)
def create_kpi(
    data: KPICreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    new_kpi = KPI(
        user_id=current_user.user_id,
        kpi_name=data.kpi_name,
        target_value=data.target_value,
        actual_value=data.actual_value,
        period=data.period.lower()
    )

    db.add(new_kpi)
    db.commit()
    db.refresh(new_kpi)

    return new_kpi

# 2. GET ALL KPIs

@app.get(
    "/api/kpis",
    response_model=list[KPIResponse]
)
def get_kpis(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    kpis = (
        db.query(KPI)
        .filter(KPI.user_id == current_user.user_id)
        .order_by(KPI.created_at.desc())
        .all()
    )

    return kpis

# 3. UPDATE KPI ACTUAL VALUE


@app.patch("/api/kpis/{kpi_id}")
def update_kpi(
    kpi_id: int,
    data: KPIUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    kpi = (
        db.query(KPI)
        .filter(
            KPI.kpi_id == kpi_id,
            KPI.user_id == current_user.user_id
        )
        .first()
    )

    if not kpi:
        raise HTTPException(
            status_code=404,
            detail="KPI not found"
        )

    old_actual_value = float(kpi.actual_value)
    target_value = float(kpi.target_value)
    new_actual_value = float(data.actual_value)

    kpi.actual_value = data.actual_value

    # Generate notification only when the KPI is achieved for the first time
    if old_actual_value < target_value and new_actual_value >= target_value:

        new_notification = Notification(
            user_id=current_user.user_id,
            title="KPI Target Achieved!",
            message=f"Congratulations! You achieved your '{kpi.kpi_name}' target of {target_value}.",
            notification_type="system"
        )

        db.add(new_notification)
        # Generate warning when KPI progress is below 50%
    elif new_actual_value < target_value * 0.5:

        existing_warning = (
            db.query(Notification)
            .filter(
                Notification.user_id == current_user.user_id,
                Notification.title == "KPI Performance Warning",
                Notification.message.contains(kpi.kpi_name),
                Notification.is_read == False
            )
            .first()
        )

        if not existing_warning:
            new_notification = Notification(
                user_id=current_user.user_id,
                title="KPI Performance Warning",
                message=(
                    f"Your '{kpi.kpi_name}' KPI is below 50% "
                    f"of its target. Current progress: "
                    f"{round((new_actual_value / target_value) * 100, 2)}%."
                ),
                notification_type="system"
            )

            db.add(new_notification)
    db.commit()
    db.refresh(kpi)

    return {
        "message": "KPI updated successfully",
        "kpi_id": kpi.kpi_id,
        "actual_value": float(kpi.actual_value)
    }

# 4. GET KPI PROGRESS

@app.get("/api/kpis/progress")
def get_kpi_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    kpis = (
        db.query(KPI)
        .filter(KPI.user_id == current_user.user_id)
        .all()
    )

    results = []

    for kpi in kpis:
        target = float(kpi.target_value)
        actual = float(kpi.actual_value)

        percentage = (actual / target) * 100 if target > 0 else 0

        results.append({
            "kpi_id": kpi.kpi_id,
            "kpi_name": kpi.kpi_name,
            "target_value": target,
            "actual_value": actual,
            "progress_percentage": round(percentage, 2),
            "remaining_value": max(target - actual, 0),
            "is_target_achieved": actual >= target
        })

    return results

# 5. DELETE KPI

@app.delete("/api/kpis/{kpi_id}")
def delete_kpi(
    kpi_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    kpi = (
        db.query(KPI)
        .filter(
            KPI.kpi_id == kpi_id,
            KPI.user_id == current_user.user_id
        )
        .first()
    )

    if not kpi:
        raise HTTPException(
            status_code=404,
            detail="KPI not found"
        )

    db.delete(kpi)
    db.commit()

    return {
        "message": "KPI deleted successfully",
        "kpi_id": kpi_id
    }
