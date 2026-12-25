import httpx
import pytest
from app.core.config import settings
from app.services import sync as sync_mod
from app.services.social import live
from app.services.social.base import ConnectorError

ENDPOINTS = ["/api/analytics/engagement", "/api/analytics/audience", "/api/analytics/growth", "/api/analytics/trends",
             "/api/analytics/posts", "/api/integrations/accounts", "/api/integrations/overview", "/api/integrations/platforms"]


@pytest.mark.parametrize("url", ENDPOINTS)
def test_requires_auth(client, url):
    assert client.get(url).status_code == 401


def test_demo_creator_is_seeded_with_five_demo_platforms(client, creator):
    ov = client.get("/api/integrations/overview", headers=creator).json()
    assert {a["platform"] for a in ov["accounts"]} == {"YouTube", "Instagram", "TikTok", "Facebook", "LinkedIn"}
    assert ov["demo_accounts"] == 5 and ov["live_accounts"] == 0 and ov["total_posts"] > 0


def test_platforms_report_demo_only_without_credentials(client, creator):
    for p in client.get("/api/integrations/platforms", headers=creator).json():
        assert p["live_configured"] is False and p["mode_available"] == "demo only"


def test_engagement_tracking(client, creator):
    d = client.get("/api/analytics/engagement?days=60", headers=creator).json()
    t = d["totals"]
    assert t["posts"] > 0 and t["views"] > 0 and 0 < t["engagement_rate"] < 100
    assert t["interactions"] == t["likes"] + t["comments"] + t["shares"] + t["saves"]
    assert d["daily"] and d["by_platform"] and d["top_content"]
    rates = [p["engagement_rate"] for p in d["top_content"]]
    assert rates == sorted(rates, reverse=True)
    assert all(p["performance"] in ("Above average", "Below average", "On average") for p in d["top_content"])


def test_platform_filter_and_validation(client, creator):
    d = client.get("/api/analytics/engagement?platform=YouTube", headers=creator).json()
    assert {x["platform"] for x in d["by_platform"]} == {"YouTube"}
    assert client.get("/api/analytics/engagement?platform=Myspace", headers=creator).status_code == 400
    assert client.get("/api/analytics/engagement?days=1", headers=creator).status_code == 422


def test_audience_report(client, creator):
    d = client.get("/api/analytics/audience", headers=creator).json()
    assert abs(sum(x["value"] for x in d["age"]) - 100) < 1.0
    assert abs(sum(x["value"] for x in d["device"]) - 100) < 1.5
    assert len(d["active_hours"]) == 24 and d["geo"] and d["gender"] and d["insights"]
    assert d["total_followers"] > 0 and d["demographics_source"] == ["demo"]


def test_growth_and_trends(client, creator):
    g = client.get("/api/analytics/growth?days=60", headers=creator).json()
    assert g["series"] and g["summary"]["net_gain"] == g["summary"]["end_followers"] - g["summary"]["start_followers"]
    assert g["weekly"] and g["by_platform"]
    t = client.get("/api/analytics/trends?days=60", headers=creator).json()
    assert t["trend"]["direction"] in ("upward", "downward", "flat") and t["weekday"] and len(t["platform_comparison"]) == 5


def test_posts_listing_sorting(client, creator):
    rows = client.get("/api/analytics/posts?sort=views&limit=10&days=90", headers=creator).json()
    assert len(rows) == 10 and [r["views"] for r in rows] == sorted((r["views"] for r in rows), reverse=True)


def test_connect_sync_disconnect_flow_and_isolation(client, fresh_user, creator):
    assert client.get("/api/analytics/engagement", headers=fresh_user).json()["totals"]["posts"] == 0
    r = client.post("/api/integrations/accounts", headers=fresh_user, json={"platform": "Instagram", "handle": "@me"})
    assert r.status_code == 201 and r.json()["account"]["mode"] == "demo" and r.json()["sync"]["status"] == "success"
    acc_id = r.json()["account"]["id"]
    assert client.post("/api/integrations/accounts", headers=fresh_user, json={"platform": "Instagram", "handle": "@me"}).status_code == 409
    assert client.get("/api/analytics/engagement?days=90", headers=fresh_user).json()["totals"]["posts"] > 0
    assert client.post(f"/api/integrations/accounts/{acc_id}/sync", headers=fresh_user).json()["sync"]["status"] == "success"
    # resync must not duplicate posts
    n = client.get("/api/integrations/overview", headers=fresh_user).json()["total_posts"]
    client.post("/api/integrations/sync-all", headers=fresh_user)
    assert client.get("/api/integrations/overview", headers=fresh_user).json()["total_posts"] == n
    # other users cannot touch this account
    assert client.post(f"/api/integrations/accounts/{acc_id}/sync", headers=creator).status_code == 404
    assert client.delete(f"/api/integrations/accounts/{acc_id}", headers=creator).status_code == 404
    assert client.delete(f"/api/integrations/accounts/{acc_id}", headers=fresh_user).status_code == 204
    assert client.get("/api/analytics/engagement", headers=fresh_user).json()["totals"]["posts"] == 0
    assert client.get("/api/integrations/sync-logs", headers=fresh_user).json()


def test_live_mode_rejected_without_credentials(client, fresh_user):
    r = client.post("/api/integrations/accounts", headers=fresh_user, json={"platform": "YouTube", "handle": "x", "external_id": "UC1", "mode": "live"})
    assert r.status_code == 400 and "credentials" in r.json()["detail"]


def test_live_youtube_with_mocked_http(client, fresh_user, monkeypatch):
    monkeypatch.setattr(settings, "youtube_api_key", "test-key")

    def handler(req: httpx.Request):
        p = req.url.path
        if p.endswith("/channels"):
            return httpx.Response(200, json={"items": [{"snippet": {"title": "Mock Channel"}, "statistics": {"subscriberCount": "1234"},
                                                        "contentDetails": {"relatedPlaylists": {"uploads": "UU1"}}}]})
        if p.endswith("/playlistItems"):
            return httpx.Response(200, json={"items": [{"contentDetails": {"videoId": "v1"}}, {"contentDetails": {"videoId": "v2"}}]})
        return httpx.Response(200, json={"items": [
            {"id": "v1", "snippet": {"title": "One", "publishedAt": "2026-12-01T10:00:00Z"}, "statistics": {"viewCount": "1000", "likeCount": "100", "commentCount": "10"}},
            {"id": "v2", "snippet": {"title": "Two", "publishedAt": "2026-12-02T10:00:00Z"}, "statistics": {"viewCount": "500", "likeCount": "-5"}}]})

    monkeypatch.setattr(live, "_client", lambda: httpx.Client(transport=httpx.MockTransport(handler)))
    r = client.post("/api/integrations/accounts", headers=fresh_user, json={"platform": "YouTube", "handle": "h", "external_id": "UC1"})
    assert r.status_code == 201, r.text
    a = r.json()["account"]
    assert a["mode"] == "live" and a["followers"] == 1234 and a["handle"] == "Mock Channel" and r.json()["sync"]["records_processed"] == 2
    posts = client.get("/api/analytics/posts?days=365", headers=fresh_user).json()
    assert {p["views"] for p in posts} == {1000, 500} and all(p["likes"] >= 0 for p in posts)
    assert client.get("/api/analytics/audience", headers=fresh_user).json()["accounts_without_demographics"] == ["YouTube"]


def test_live_failure_is_recorded_not_faked(client, fresh_user, monkeypatch):
    monkeypatch.setattr(settings, "tiktok_access_token", "bad")
    monkeypatch.setattr(live, "_client", lambda: httpx.Client(transport=httpx.MockTransport(
        lambda req: httpx.Response(401, json={"error": {"message": "invalid token"}}))))
    r = client.post("/api/integrations/accounts", headers=fresh_user, json={"platform": "TikTok", "handle": "t", "mode": "live"})
    assert r.status_code == 201 and r.json()["sync"]["status"] == "failed" and r.json()["account"]["status"] == "error"
    assert "401" in r.json()["account"]["last_error"]
    assert client.get("/api/analytics/engagement", headers=fresh_user).json()["totals"]["posts"] == 0


def test_force_demo_mode_blocks_live(monkeypatch):
    monkeypatch.setattr(settings, "youtube_api_key", "k"); monkeypatch.setattr(settings, "force_demo_mode", True)
    assert settings.live_available("YouTube") is False


def test_normalise_post_and_engagement_rate():
    n = sync_mod.normalise_post({"external_id": "a", "published_at": "2026-12-01T00:00:00Z", "views": 1000, "likes": 50, "comments": 30, "shares": 20, "saves": 0}, 5000)
    assert n["engagement_rate"] == 10.0
    assert sync_mod.normalise_post({"external_id": "", "published_at": "2026-12-01"}, 1) is None
    assert sync_mod.normalise_post({"external_id": "x", "published_at": "garbage"}, 1) is None
    assert sync_mod.engagement_rate(0, None, 1000, 50) == 5.0   # falls back to followers
    assert sync_mod.engagement_rate(0, None, 0, 5) == 0.0


def test_existing_milestone1_endpoints_still_work(client, creator):
    assert client.get("/api/dashboard/summary", headers=creator).json()["total_views"] > 0
    assert client.get("/api/dashboard/content-performance", headers=creator).status_code == 200
    assert client.get("/api/admin/users", headers=creator).status_code == 403
