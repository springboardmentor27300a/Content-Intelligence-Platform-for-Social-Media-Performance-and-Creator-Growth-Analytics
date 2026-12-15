"""Live external social API connectors with:
- Global Admin API Key storage (live_api_configs in SQLite)
- Per-user handle & live metric storage (user_platform_handles in SQLite)
- Resilient SSL context (certifi + fallback) and safe demo fallback.
"""

import datetime
import json
import os
import ssl
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Dict, Optional

from app.user_db import ALL_PLATFORMS, get_db

USER_TOKEN_PLATFORMS = {"Instagram", "Facebook"}


def _get_ssl_context() -> ssl.SSLContext:
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except Exception:
        pass
    try:
        return ssl.create_default_context()
    except Exception:
        return ssl._create_unverified_context()


def _http_get_json(url: str, headers: Optional[Dict[str, str]] = None, timeout: int = 10) -> Dict[str, Any]:
    merged_headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"
    }
    if headers:
        merged_headers.update(headers)
    req = urllib.request.Request(url, headers=merged_headers, method="GET")
    ctx = _get_ssl_context()
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=ctx) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.URLError as e:
        if "CERTIFICATE_VERIFY_FAILED" in str(e):
            unverified_ctx = ssl._create_unverified_context()
            with urllib.request.urlopen(req, timeout=timeout, context=unverified_ctx) as resp:
                return json.loads(resp.read().decode("utf-8"))
        raise


def _mask_secret(secret: str) -> str:
    clean = (secret or "").strip()
    if not clean:
        return ""
    if len(clean) <= 6:
        return "••••"
    return f"{clean[:3]}••••{clean[-4:]}"


# ---------------------------------------------------------------------------
# Global Admin API Key Storage (NO handles here — Admin manages keys only)
# ---------------------------------------------------------------------------

def save_admin_api_key(platform: str, api_key_or_token: str, enabled: bool = True) -> Dict[str, Any]:
    now_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    clean_key = (api_key_or_token or "").strip()
    with get_db() as conn:
        existing = conn.execute(
            "SELECT api_key_or_token FROM live_api_configs WHERE platform = ?",
            (platform,),
        ).fetchone()
        final_key = clean_key if clean_key else (existing["api_key_or_token"] if existing else "")
        status_note = (
            "API Key saved — ready for user handles"
            if final_key
            else "Online (Simulated Demo Mode — no API key)"
        )
        if not enabled:
            status_note = "Offline (Disconnected by Admin)"
        conn.execute(
            """
            INSERT INTO live_api_configs (platform, api_key_or_token, enabled, last_live_status, updated_at)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(platform) DO UPDATE SET
                api_key_or_token = excluded.api_key_or_token,
                enabled = excluded.enabled,
                last_live_status = excluded.last_live_status,
                updated_at = excluded.updated_at
            """,
            (platform, final_key, 1 if enabled else 0, status_note, now_str),
        )
        conn.commit()
    return get_admin_api_config(platform)


def set_admin_platform_enabled(platform: str, enabled: bool) -> Dict[str, Any]:
    now_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    with get_db() as conn:
        existing = conn.execute(
            "SELECT api_key_or_token FROM live_api_configs WHERE platform = ?",
            (platform,),
        ).fetchone()
        if existing:
            status_note = (
                "API Key active" if (enabled and existing["api_key_or_token"]) else
                ("Online (Demo Mode)" if enabled else "Offline (Disconnected by Admin)")
            )
            conn.execute(
                "UPDATE live_api_configs SET enabled = ?, last_live_status = ?, updated_at = ? WHERE platform = ?",
                (1 if enabled else 0, status_note, now_str, platform),
            )
        else:
            status_note = "Online (Demo Mode)" if enabled else "Offline (Disconnected by Admin)"
            conn.execute(
                "INSERT INTO live_api_configs (platform, api_key_or_token, enabled, last_live_status, updated_at) VALUES (?, '', ?, ?, ?)",
                (platform, 1 if enabled else 0, status_note, now_str),
            )
        conn.commit()
    return get_admin_api_config(platform)


def get_admin_api_config(platform: str) -> Dict[str, Any]:
    with get_db() as conn:
        row = conn.execute(
            "SELECT platform, api_key_or_token, enabled, last_live_status, updated_at FROM live_api_configs WHERE platform = ?",
            (platform,),
        ).fetchone()
    if row:
        tok = row["api_key_or_token"] or ""
        return {
            "platform": row["platform"],
            "enabled": bool(row["enabled"]),
            "in_db": True,
            "api_key_or_token": tok,
            "has_token": bool(tok),
            "token_masked": _mask_secret(tok),
            "last_live_status": row["last_live_status"] or "Not configured",
            "updated_at": row["updated_at"] or "",
        }
    return {
        "platform": platform,
        "enabled": True,
        "in_db": False,
        "api_key_or_token": "",
        "has_token": False,
        "token_masked": "",
        "last_live_status": "Demo Mode (No API key)",
        "updated_at": "",
    }


def _update_admin_status_note(platform: str, status_msg: str) -> None:
    now_str = datetime.datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S UTC")
    with get_db() as conn:
        conn.execute(
            "UPDATE live_api_configs SET last_live_status = ?, updated_at = ? WHERE platform = ?",
            (status_msg[:250], now_str, platform),
        )
        conn.commit()


# ---------------------------------------------------------------------------
# Per-User Handle & Live Metrics Storage (Creator / Agency / Marketing)
# ---------------------------------------------------------------------------

def get_user_handles_map(user_email: str) -> Dict[str, Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT platform, handle, followers_count, views_count, last_live_status, last_synced, videos_json, access_token FROM user_platform_handles WHERE user_email = ?",
            (user_email,),
        ).fetchall()
    result = {}
    for r in rows:
        try:
            videos = json.loads(r["videos_json"] or "[]")
        except Exception:
            videos = []
        tok = r["access_token"] or ""
        result[r["platform"]] = {
            "handle": r["handle"],
            "followers_count": r["followers_count"],
            "views_count": r["views_count"],
            "last_live_status": r["last_live_status"],
            "last_synced": r["last_synced"],
            "videos": videos if isinstance(videos, list) else [],
            "access_token": tok,
            "has_user_token": bool(tok),
        }
    return result


def save_user_handle(
    user_email: str,
    platform: str,
    handle: str,
    followers_count: Optional[int] = None,
    views_count: Optional[int] = None,
    last_live_status: Optional[str] = None,
    last_synced: Optional[str] = None,
    videos: Optional[list] = None,
    access_token: Optional[str] = None,
) -> Dict[str, Any]:
    clean_handle = (handle or "").strip()
    clean_token = (access_token or "").strip() if access_token is not None else None
    with get_db() as conn:
        existing = conn.execute(
            "SELECT followers_count, views_count, last_live_status, last_synced, videos_json, access_token FROM user_platform_handles WHERE user_email = ? AND platform = ?",
            (user_email, platform),
        ).fetchone()
        f_count = followers_count if followers_count is not None else (existing["followers_count"] if existing else 0)
        v_count = views_count if views_count is not None else (existing["views_count"] if existing else 0)
        status_note = last_live_status if last_live_status is not None else (existing["last_live_status"] if existing else "Handle saved")
        synced_at = last_synced if last_synced is not None else (existing["last_synced"] if existing else "Saved")
        v_json = json.dumps(videos) if videos is not None else (existing["videos_json"] if existing else "[]")
        final_tok = (
            clean_token
            if (clean_token is not None and clean_token != "")
            else (existing["access_token"] if existing else "")
        )

        conn.execute(
            """
            INSERT INTO user_platform_handles (user_email, platform, handle, followers_count, views_count, last_live_status, last_synced, videos_json, access_token)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_email, platform) DO UPDATE SET
                handle = excluded.handle,
                followers_count = excluded.followers_count,
                views_count = excluded.views_count,
                last_live_status = excluded.last_live_status,
                last_synced = excluded.last_synced,
                videos_json = excluded.videos_json,
                access_token = excluded.access_token
            """,
            (user_email, platform, clean_handle, f_count, v_count, status_note, synced_at, v_json, final_tok),
        )
        conn.commit()
    return get_user_handles_map(user_email).get(platform, {})


# ---------------------------------------------------------------------------
# External Platform Fetchers (Admin API Key + User's Own Handle)
# ---------------------------------------------------------------------------

def _format_ist_time(iso_str: str) -> tuple[str, str, str]:
    """Return (date_str, ist_time_label, day_name) from ISO UTC timestamp."""
    if not iso_str:
        return ("—", "—", "—")
    try:
        dt_utc = datetime.datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        dt_ist = dt_utc + datetime.timedelta(hours=5, minutes=30)
        return (
            dt_ist.strftime("%d %b %Y"),
            dt_ist.strftime("%I:%M %p IST"),
            dt_ist.strftime("%A"),
        )
    except Exception:
        return (iso_str[:10], "—", "—")


def _fetch_youtube(api_key: str, account_id: str) -> Dict[str, Any]:
    target = account_id.strip()
    if not target:
        raise ValueError("Please set your YouTube @handle or Channel ID first.")
    if target.startswith("UC") and len(target) >= 20 and " " not in target:
        param_key, param_val = "id", target
    else:
        param_key = "forHandle"
        param_val = target if target.startswith("@") else f"@{target}"
    qs = urllib.parse.urlencode({"part": "snippet,statistics,contentDetails", param_key: param_val, "key": api_key})
    data = _http_get_json(f"https://www.googleapis.com/youtube/v3/channels?{qs}")
    items = data.get("items") or []
    if not items:
        raise ValueError(f"No YouTube channel found for '{param_val}'.")
    item = items[0]
    snippet = item.get("snippet", {})
    stats = item.get("statistics", {})
    subs = int(stats.get("subscriberCount", 0))
    views = int(stats.get("viewCount", 0))
    custom_url = snippet.get("customUrl") or snippet.get("title") or param_val

    # Fetch latest 5 videos from channel's uploads playlist
    recent_videos = []
    uploads_id = (
        item.get("contentDetails", {})
        .get("relatedPlaylists", {})
        .get("uploads")
    )
    if uploads_id:
        try:
            pl_qs = urllib.parse.urlencode({
                "part": "contentDetails",
                "playlistId": uploads_id,
                "maxResults": 15,
                "key": api_key,
            })
            pl_data = _http_get_json(f"https://www.googleapis.com/youtube/v3/playlistItems?{pl_qs}")
            video_ids = [
                it.get("contentDetails", {}).get("videoId")
                for it in (pl_data.get("items") or [])
                if it.get("contentDetails", {}).get("videoId")
            ]
            if video_ids:
                v_qs = urllib.parse.urlencode({
                    "part": "snippet,statistics",
                    "id": ",".join(video_ids),
                    "key": api_key,
                })
                v_data = _http_get_json(f"https://www.googleapis.com/youtube/v3/videos?{v_qs}")
                for v_item in (v_data.get("items") or []):
                    v_snip = v_item.get("snippet", {})
                    v_stat = v_item.get("statistics", {})
                    v_views = int(v_stat.get("viewCount", 0))
                    v_likes = int(v_stat.get("likeCount", 0))
                    v_comments = int(v_stat.get("commentCount", 0))
                    eng_rate = round(((v_likes + v_comments) / v_views) * 100, 2) if v_views > 0 else 0.0
                    pub_iso = v_snip.get("publishedAt", "")
                    pub_date, pub_time, pub_day = _format_ist_time(pub_iso)
                    thumbs = v_snip.get("thumbnails") or {}
                    thumb_url = (
                        (thumbs.get("medium") or {}).get("url")
                        or (thumbs.get("default") or {}).get("url")
                        or ""
                    )
                    recent_videos.append({
                        "id": v_item.get("id"),
                        "title": v_snip.get("title", "Untitled Video"),
                        "thumbnail": thumb_url,
                        "published_at": pub_iso,
                        "published_date": pub_date,
                        "published_time": pub_time,
                        "published_day": pub_day,
                        "views": v_views,
                        "likes": v_likes,
                        "comments": v_comments,
                        "engagement_rate": eng_rate,
                        "url": f"https://www.youtube.com/watch?v={v_item.get('id')}",
                    })
        except Exception:
            pass

    return {
        "followers_count": subs,
        "views_count": views,
        "handle": custom_url if str(custom_url).startswith("@") else f"@{custom_url}",
        "detail": f"Live YouTube API: {subs:,} subscribers, {views:,} views",
        "videos": recent_videos,
    }


def _fetch_linkedin(token: str, account_id: str) -> Dict[str, Any]:
    headers = {
        "Authorization": f"Bearer {token}",
        "X-Restli-Protocol-Version": "2.0.0",
    }
    profile_name = None
    try:
        me = _http_get_json("https://api.linkedin.com/v2/userinfo", headers=headers)
        profile_name = me.get("name") or me.get("email")
    except urllib.error.HTTPError as e:
        if e.code == 401:
            raise ValueError("LinkedIn access token is expired or invalid (HTTP 401).")

    org_id = account_id.strip().replace("urn:li:organization:", "")
    if org_id and org_id.isdigit():
        encoded_urn = urllib.parse.quote(f"urn:li:organization:{org_id}", safe="")
        url = f"https://api.linkedin.com/v2/networkSizes/{encoded_urn}?edgeType=CompanyFollowedByMember"
        net = _http_get_json(url, headers=headers)
        followers = int(net.get("firstDegreeSize", 0))
        return {
            "followers_count": followers,
            "views_count": 0,
            "handle": f"org:{org_id}",
            "detail": f"Live LinkedIn Page API: {followers:,} followers",
        }
    if profile_name:
        return {
            "followers_count": 0,
            "views_count": 0,
            "handle": account_id or profile_name,
            "detail": f"LinkedIn OAuth Connected ({profile_name})",
        }
    raise ValueError("Enter a numeric LinkedIn Organization ID or valid OAuth token.")


def _fetch_instagram(token: str, account_id: str) -> Dict[str, Any]:
    ig_id = account_id.strip().lstrip("@")
    if not ig_id:
        raise ValueError("Please set your Instagram Business Account ID.")

    # If user entered a numeric IG Business ID, query directly
    if ig_id.isdigit():
        qs = urllib.parse.urlencode({"fields": "username,followers_count,media_count", "access_token": token})
        data = _http_get_json(f"https://graph.facebook.com/v21.0/{urllib.parse.quote(ig_id)}?{qs}")
        followers = int(data.get("followers_count", 0))
        username = data.get("username") or ig_id
        return {
            "followers_count": followers,
            "views_count": 0,
            "handle": f"@{username}" if not str(username).startswith("@") else username,
            "detail": f"Live Instagram Graph API: {followers:,} followers",
        }

    # Otherwise auto-discover linked Instagram Business Account via /me/accounts
    acc_qs = urllib.parse.urlencode({
        "fields": "name,instagram_business_account{id,username,followers_count,media_count}",
        "access_token": token,
    })
    acc_data = _http_get_json(f"https://graph.facebook.com/v21.0/me/accounts?{acc_qs}")
    for page in (acc_data.get("data") or []):
        ig_acc = page.get("instagram_business_account")
        if ig_acc and ig_acc.get("id"):
            ig_uname = ig_acc.get("username") or ig_id
            if ig_id.lower() in (ig_uname.lower(), "me") or len(acc_data.get("data", [])) == 1:
                followers = int(ig_acc.get("followers_count", 0))
                return {
                    "followers_count": followers,
                    "views_count": 0,
                    "handle": f"@{ig_uname}",
                    "detail": f"Live Instagram Graph API: {followers:,} followers (ID: {ig_acc['id']})",
                }
    raise ValueError(
        "No linked Instagram Business Account found for this token. "
        "Make sure your Instagram is a Business/Creator account linked to a Facebook Page, "
        "and your token has 'instagram_basic' & 'pages_show_list' permissions."
    )


def _fetch_facebook(token: str, account_id: str) -> Dict[str, Any]:
    pid = account_id.strip()
    if not pid:
        raise ValueError("Please set your Facebook Page ID.")

    # If user entered a numeric Page ID, query directly
    if pid.isdigit():
        qs = urllib.parse.urlencode({"fields": "name,followers_count,fan_count", "access_token": token})
        data = _http_get_json(f"https://graph.facebook.com/v21.0/{urllib.parse.quote(pid)}?{qs}")
        followers = int(data.get("followers_count") or data.get("fan_count") or 0)
        name = data.get("name") or pid
        return {
            "followers_count": followers,
            "views_count": 0,
            "handle": name,
            "detail": f"Live Facebook Page API: {followers:,} followers",
        }

    # If token is a Page Access Token, /me directly returns the Page
    try:
        me_qs = urllib.parse.urlencode({"fields": "id,name,followers_count,fan_count", "access_token": token})
        me_data = _http_get_json(f"https://graph.facebook.com/v21.0/me?{me_qs}")
        if "followers_count" in me_data or "fan_count" in me_data:
            followers = int(me_data.get("followers_count") or me_data.get("fan_count") or 0)
            name = me_data.get("name") or pid
            return {
                "followers_count": followers,
                "views_count": 0,
                "handle": name,
                "detail": f"Live Facebook Page API: {followers:,} followers (ID: {me_data.get('id')})",
            }
    except Exception:
        pass

    # Otherwise auto-discover Pages via /me/accounts (User Token)
    acc_qs = urllib.parse.urlencode({"fields": "id,name,followers_count,fan_count", "access_token": token})
    acc_data = _http_get_json(f"https://graph.facebook.com/v21.0/me/accounts?{acc_qs}")
    pages = acc_data.get("data") or []
    for page in pages:
        pname = page.get("name", "")
        if pid.lower() in pname.lower() or pid.lower() == "me" or len(pages) == 1:
            followers = int(page.get("followers_count") or page.get("fan_count") or 0)
            return {
                "followers_count": followers,
                "views_count": 0,
                "handle": pname or page["id"],
                "detail": f"Live Facebook Page API: {followers:,} followers (ID: {page['id']})",
            }
    raise ValueError(
        "No Facebook Page found for this token. Note: Meta Graph API only works for Facebook Pages "
        "(not personal Facebook profiles), and requires 'pages_show_list' + 'pages_read_engagement'."
    )


def _fetch_x(token: str, account_id: str) -> Dict[str, Any]:
    handle = account_id.strip().lstrip("@")
    if not handle:
        raise ValueError("Please set your X (Twitter) @username.")
    qs = urllib.parse.urlencode({"user.fields": "public_metrics"})
    data = _http_get_json(
        f"https://api.twitter.com/2/users/by/username/{urllib.parse.quote(handle)}?{qs}",
        headers={"Authorization": f"Bearer {token}"},
    )
    user = data.get("data") or {}
    metrics = user.get("public_metrics") or {}
    followers = int(metrics.get("followers_count", 0))
    return {
        "followers_count": followers,
        "views_count": 0,
        "handle": f"@{handle}",
        "detail": f"Live X API v2: {followers:,} followers",
    }


def _fetch_tiktok(token: str, account_id: str) -> Dict[str, Any]:
    qs = urllib.parse.urlencode({"fields": "display_name,follower_count,likes_count"})
    data = _http_get_json(
        f"https://open.tiktokapis.com/v2/user/info/?{qs}",
        headers={"Authorization": f"Bearer {token}"},
    )
    user = (data.get("data") or {}).get("user") or {}
    followers = int(user.get("follower_count", 0))
    name = user.get("display_name") or account_id or "TikTok"
    return {
        "followers_count": followers,
        "views_count": 0,
        "handle": name,
        "detail": f"Live TikTok API: {followers:,} followers",
    }


FETCHERS = {
    "YouTube": _fetch_youtube,
    "LinkedIn": _fetch_linkedin,
    "Instagram": _fetch_instagram,
    "Facebook": _fetch_facebook,
    "X (Twitter)": _fetch_x,
    "TikTok": _fetch_tiktok,
}


def fetch_live_for_user_handle(platform: str, user_handle: str, user_token: str = "") -> Dict[str, Any]:
    """Fetch real live stats.
    - Instagram & Facebook: controlled Live/Offline by Admin, token provided per-user.
    - Other platforms: Admin provides global API key, user provides handle.
    """
    cfg = get_admin_api_config(platform)
    if not cfg.get("enabled"):
        return {"live": False, "mode": "offline", "reason": "Platform API taken offline by Admin"}

    if platform in USER_TOKEN_PLATFORMS:
        token_to_use = (user_token or "").strip()
        if not token_to_use:
            return {"live": False, "mode": "needs_token", "reason": f"Enter your {platform} Access Token & ID"}
    else:
        token_to_use = cfg.get("api_key_or_token", "")
        if not token_to_use:
            return {"live": False, "mode": "simulated", "reason": "Admin has not added an API key (Demo Mode)"}

    if not (user_handle or "").strip():
        return {"live": False, "mode": "needs_handle", "reason": "Set your own handle to fetch live stats"}

    fetcher = FETCHERS.get(platform)
    if not fetcher:
        return {"live": False, "mode": "simulated", "reason": "No fetcher available"}

    try:
        res = fetcher(token_to_use, user_handle)
        _update_admin_status_note(platform, f"Live API OK ({res['handle']})")
        return {"live": True, "mode": "live_api", **res}
    except urllib.error.HTTPError as e:
        err_msg = ""
        raw_body = ""
        try:
            raw_body = e.read().decode("utf-8")
            err_data = json.loads(raw_body)
            err_msg = err_data.get("error", {}).get("message", "") or err_data.get("detail", "")
        except Exception:
            pass

        if e.code == 403 and ("Permission denied on the service" in err_msg or "ACCESS_DENIED" in raw_body):
            msg = "Google Cloud 403: Enable YouTube Data API v3 or remove key API restrictions"
        elif e.code == 402:
            msg = f"HTTP 402 Payment Required: {platform} API credits depleted (using fallback)"
        elif e.code == 400:
            msg = f"HTTP 400 Bad Request: {err_msg or 'Invalid API key or handle'}"
        elif e.code == 401:
            msg = f"HTTP 401 Unauthorized: {err_msg or 'Invalid / expired token'}"
        else:
            msg = f"HTTP {e.code} from {platform} API" + (f": {err_msg}" if err_msg else "")

        _update_admin_status_note(platform, msg)
        return {"live": False, "mode": "fallback", "reason": msg}
    except urllib.error.URLError:
        msg = "Offline / network unreachable — using local fallback"
        _update_admin_status_note(platform, msg)
        return {"live": False, "mode": "fallback", "reason": msg}
    except Exception as e:
        msg = str(e)
        return {"live": False, "mode": "fallback", "reason": msg}


# ---------------------------------------------------------------------------
# Unlimited Tracked Handles Roster (for Agency & Marketing Team)
# ---------------------------------------------------------------------------

def _row_to_tracked(r) -> Dict[str, Any]:
    try:
        videos = json.loads(r["videos_json"] or "[]")
    except Exception:
        videos = []
    return {
        "id": r["id"],
        "platform": r["platform"],
        "handle": r["handle"],
        "label": r["label"] or r["handle"],
        "followers_count": r["followers_count"],
        "views_count": r["views_count"],
        "avg_engagement": r["avg_engagement"],
        "peak_time": r["peak_time"],
        "last_live_status": r["last_live_status"],
        "last_synced": r["last_synced"],
        "videos": videos[:5] if isinstance(videos, list) else [],
    }


def list_tracked_handles(user_email: str) -> list[Dict[str, Any]]:
    with get_db() as conn:
        rows = conn.execute(
            "SELECT * FROM tracked_handles WHERE user_email = ? ORDER BY id DESC",
            (user_email,),
        ).fetchall()
    return [_row_to_tracked(r) for r in rows]


def add_or_refresh_tracked_handle(
    user_email: str,
    platform: str,
    handle: str,
    label: str = "",
) -> Dict[str, Any]:
    clean_handle = (handle or "").strip()
    clean_label = (label or "").strip() or clean_handle
    live_res = fetch_live_for_user_handle(platform, clean_handle)

    if live_res.get("live"):
        videos = live_res.get("videos") or []
        avg_eng = (
            round(sum(v.get("engagement_rate", 0.0) for v in videos[:5]) / len(videos[:5]), 2)
            if videos
            else 0.0
        )
        top_v = max(videos[:5], key=lambda v: v.get("views", 0)) if videos else None
        peak_time = f"{top_v.get('published_time', '—')} ({top_v.get('published_day', '')})" if top_v else "—"
        final_handle = live_res.get("handle") or clean_handle
        followers = live_res.get("followers_count", 0)
        views = live_res.get("views_count", 0)
        status_note = live_res.get("detail", "Live API OK")
        synced_at = "Just now (Live API)"
        v_json = json.dumps(videos)
    else:
        final_handle = clean_handle
        followers = 0
        views = 0
        avg_eng = 0.0
        peak_time = "—"
        status_note = live_res.get("reason", "Not connected")
        synced_at = "Saved (Not Live)"
        v_json = "[]"

    with get_db() as conn:
        conn.execute(
            """
            INSERT INTO tracked_handles (
                user_email, platform, handle, label,
                followers_count, views_count, avg_engagement, peak_time,
                last_live_status, last_synced, videos_json
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(user_email, platform, handle) DO UPDATE SET
                label = excluded.label,
                followers_count = excluded.followers_count,
                views_count = excluded.views_count,
                avg_engagement = excluded.avg_engagement,
                peak_time = excluded.peak_time,
                last_live_status = excluded.last_live_status,
                last_synced = excluded.last_synced,
                videos_json = excluded.videos_json
            """,
            (
                user_email,
                platform,
                final_handle,
                clean_label,
                followers,
                views,
                avg_eng,
                peak_time,
                status_note,
                synced_at,
                v_json,
            ),
        )
        conn.commit()
        row = conn.execute(
            "SELECT * FROM tracked_handles WHERE user_email = ? AND platform = ? AND handle = ?",
            (user_email, platform, final_handle),
        ).fetchone()
    return {"live": live_res.get("live", False), "item": _row_to_tracked(row), "message": status_note}


def refresh_tracked_handle_by_id(user_email: str, handle_id: int) -> Optional[Dict[str, Any]]:
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM tracked_handles WHERE id = ? AND user_email = ?",
            (handle_id, user_email),
        ).fetchone()
    if not row:
        return None
    return add_or_refresh_tracked_handle(user_email, row["platform"], row["handle"], row["label"])


def delete_tracked_handle(user_email: str, handle_id: int) -> bool:
    with get_db() as conn:
        cur = conn.execute(
            "DELETE FROM tracked_handles WHERE id = ? AND user_email = ?",
            (handle_id, user_email),
        )
        conn.commit()
        return cur.rowcount > 0
