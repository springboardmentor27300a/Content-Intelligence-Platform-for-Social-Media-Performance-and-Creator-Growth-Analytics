"""Live connectors. Used ONLY when the platform token is set in the environment and the account
was connected in live mode. These call the official platform REST APIs; they have not been
exercised against real accounts in this repository's test-suite (tests mock HTTP)."""
import httpx
from app.core.config import settings
from app.services.social.base import ConnectorError, FetchResult, parse_dt


def _client() -> httpx.Client:
    return httpx.Client(timeout=settings.social_http_timeout)


def _get(c: httpx.Client, url: str, **kw):
    try:
        r = c.get(url, **kw)
    except httpx.HTTPError as e:
        raise ConnectorError(f"Network error calling {url.split('?')[0]}: {e.__class__.__name__}") from e
    return _check(r)


def _check(r: httpx.Response):
    if r.status_code >= 400:
        try:
            body = r.json()
            msg = (body.get("error") or {}).get("message") if isinstance(body.get("error"), dict) else body.get("error_description") or body.get("message")
        except Exception:
            msg = None
        raise ConnectorError(f"API returned HTTP {r.status_code}: {msg or r.text[:200]}")
    try:
        return r.json()
    except ValueError as e:
        raise ConnectorError("API returned a non-JSON response") from e


def _i(v) -> int:
    try:
        return max(0, int(v))
    except (TypeError, ValueError):
        return 0


def fetch_youtube(external_id: str, handle: str) -> FetchResult:
    key, base = settings.youtube_api_key, "https://www.googleapis.com/youtube/v3"
    with _client() as c:
        ch = _get(c, f"{base}/channels", params={"part": "snippet,statistics,contentDetails", "id": external_id, "key": key})
        if not ch.get("items"):
            raise ConnectorError("YouTube channel not found for the given Channel ID")
        item = ch["items"][0]
        uploads = item["contentDetails"]["relatedPlaylists"]["uploads"]
        pl = _get(c, f"{base}/playlistItems", params={"part": "contentDetails", "playlistId": uploads, "maxResults": 25, "key": key})
        ids = [x["contentDetails"]["videoId"] for x in pl.get("items", [])]
        posts = []
        if ids:
            vids = _get(c, f"{base}/videos", params={"part": "snippet,statistics", "id": ",".join(ids), "key": key})
            for v in vids.get("items", []):
                s = v.get("statistics", {})
                posts.append({"external_id": v["id"], "title": v["snippet"]["title"], "post_type": "Video",
                              "published_at": parse_dt(v["snippet"]["publishedAt"]), "views": _i(s.get("viewCount")),
                              "likes": _i(s.get("likeCount")), "comments": _i(s.get("commentCount")), "shares": 0})
    return FetchResult(followers=_i(item["statistics"].get("subscriberCount")), display_name=item["snippet"]["title"], posts=posts)


def _graph(path: str, params: dict):
    with _client() as c:
        return _get(c, f"https://graph.facebook.com/{settings.graph_api_version}/{path}", params=params)


def fetch_instagram(external_id: str, handle: str) -> FetchResult:
    tok = settings.instagram_access_token
    acc = _graph(external_id, {"fields": "username,followers_count,media_count", "access_token": tok})
    media = _graph(f"{external_id}/media", {"fields": "id,caption,media_type,timestamp,like_count,comments_count", "limit": 25, "access_token": tok})
    posts = [{"external_id": m["id"], "title": (m.get("caption") or "(no caption)")[:120],
              "post_type": (m.get("media_type") or "Post").title(), "published_at": parse_dt(m.get("timestamp")),
              "likes": _i(m.get("like_count")), "comments": _i(m.get("comments_count")), "views": 0, "shares": 0}
             for m in media.get("data", [])]
    return FetchResult(followers=_i(acc.get("followers_count")), display_name=acc.get("username"), posts=posts)


def fetch_facebook(external_id: str, handle: str) -> FetchResult:
    tok = settings.facebook_access_token
    page = _graph(external_id, {"fields": "name,followers_count,fan_count", "access_token": tok})
    feed = _graph(f"{external_id}/posts", {"fields": "id,message,created_time,shares,likes.summary(true),comments.summary(true)",
                                           "limit": 25, "access_token": tok})
    posts = [{"external_id": p["id"], "title": (p.get("message") or "(no text)")[:120], "post_type": "Post",
              "published_at": parse_dt(p.get("created_time")), "views": 0,
              "likes": _i(p.get("likes", {}).get("summary", {}).get("total_count")),
              "comments": _i(p.get("comments", {}).get("summary", {}).get("total_count")),
              "shares": _i(p.get("shares", {}).get("count"))} for p in feed.get("data", [])]
    return FetchResult(followers=_i(page.get("followers_count") or page.get("fan_count")), display_name=page.get("name"), posts=posts)


def fetch_tiktok(external_id: str, handle: str) -> FetchResult:
    headers = {"Authorization": f"Bearer {settings.tiktok_access_token}"}
    base = "https://open.tiktokapis.com/v2"
    with _client() as c:
        info = _get(c, f"{base}/user/info/", params={"fields": "open_id,display_name,follower_count"}, headers=headers)
        user = (info.get("data") or {}).get("user") or {}
        try:
            r = c.post(f"{base}/video/list/", params={"fields": "id,title,create_time,view_count,like_count,comment_count,share_count"},
                       headers=headers, json={"max_count": 20})
        except httpx.HTTPError as e:
            raise ConnectorError(f"Network error calling TikTok: {e.__class__.__name__}") from e
        vids = (_check(r).get("data") or {}).get("videos", [])
    posts = [{"external_id": str(v["id"]), "title": (v.get("title") or "(untitled)")[:120], "post_type": "Video",
              "published_at": parse_dt(v.get("create_time")), "views": _i(v.get("view_count")), "likes": _i(v.get("like_count")),
              "comments": _i(v.get("comment_count")), "shares": _i(v.get("share_count"))} for v in vids]
    return FetchResult(followers=_i(user.get("follower_count")), display_name=user.get("display_name"), posts=posts)


def fetch_linkedin(external_id: str, handle: str) -> FetchResult:
    headers = {"Authorization": f"Bearer {settings.linkedin_access_token}", "LinkedIn-Version": settings.linkedin_api_version,
               "X-Restli-Protocol-Version": "2.0.0"}
    urn = f"urn%3Ali%3Aorganization%3A{external_id}"
    with _client() as c:
        data = _get(c, f"https://api.linkedin.com/rest/networkSizes/{urn}", params={"edgeType": "COMPANY_FOLLOWED_BY_MEMBER"}, headers=headers)
    return FetchResult(followers=_i(data.get("firstDegreeSize")), display_name=handle,
                       notes=["LinkedIn post-level analytics are not fetched (requires Community Management API access)."])


LIVE_FETCHERS = {"YouTube": fetch_youtube, "Instagram": fetch_instagram, "Facebook": fetch_facebook,
                 "TikTok": fetch_tiktok, "LinkedIn": fetch_linkedin}
