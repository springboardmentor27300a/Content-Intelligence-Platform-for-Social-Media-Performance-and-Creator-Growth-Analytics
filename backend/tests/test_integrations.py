def test_get_connected_accounts(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/integrations/accounts", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 5
    platforms = [a["platform"] for a in data]
    assert "YouTube" in platforms
    assert "Instagram" in platforms
    assert "TikTok" in platforms
    assert "Facebook" in platforms
    assert "X" in platforms
    assert "LinkedIn" in platforms

def test_connect_and_sync_account(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    payload = {
        "platform": "TikTok",
        "handle": "@alexrivera_codes",
        "access_token": "mock_token_12345"
    }
    response = client.post("/api/v1/integrations/connect", json=payload, headers=headers)
    assert response.status_code in [200, 201]
    data = response.json()
    assert data["platform"] == "TikTok"
    assert data["platform_username"] == "@alexrivera_codes"
    assert data["sync_status"] in ["idle", "success", "syncing"]

    # Now trigger sync
    acc_id = data["id"]
    sync_res = client.post(f"/api/v1/integrations/{acc_id}/sync", headers=headers)
    assert sync_res.status_code == 200
    sync_data = sync_res.json()
    assert sync_data["status"] == "success"

def test_get_sync_logs(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/integrations/sync-logs", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    if len(data) > 0:
        assert "platform" in data[0]
        assert "status" in data[0]

def test_disconnect_account(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    # Create temporary account to disconnect
    payload = {
        "platform": "LinkedIn",
        "handle": "@temp_account_to_delete"
    }
    create_res = client.post("/api/v1/integrations/connect", json=payload, headers=headers)
    assert create_res.status_code in [200, 201]
    acc_id = create_res.json()["id"]

    del_res = client.delete(f"/api/v1/integrations/{acc_id}", headers=headers)
    assert del_res.status_code == 200
    assert del_res.json()["status"] == "success"

def test_youtube_duration_parser():
    from app.services.integrations.youtube import parse_iso8601_duration
    assert parse_iso8601_duration("PT4M16S") == 256
    assert parse_iso8601_duration("PT1H2M10S") == 3730
    assert parse_iso8601_duration("PT45S") == 45
    assert parse_iso8601_duration("") == 0

def test_youtube_live_api_connect(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    # Connect with public handle @GoogleDevelopers
    payload = {
        "platform": "YouTube",
        "handle": "@GoogleDevelopers"
    }
    response = client.post("/api/v1/integrations/connect", json=payload, headers=headers)
    assert response.status_code in [200, 201]
    data = response.json()
    assert data["platform"] == "YouTube"
    assert "@googledevelopers" in data["platform_username"].lower() or "google" in data["platform_username"].lower()
    assert data["followers_count"] > 1000000

    # Verify sync works
    acc_id = data["id"]
    sync_res = client.post(f"/api/v1/integrations/{acc_id}/sync", headers=headers)
    assert sync_res.status_code == 200
    assert sync_res.json()["status"] == "success"

def test_youtube_channel_id_connect(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    # Connect with Channel ID UC_x5XG1OV2P6uZZ5FSM9Ttw
    payload = {
        "platform": "YouTube",
        "handle": "UC_x5XG1OV2P6uZZ5FSM9Ttw"
    }
    response = client.post("/api/v1/integrations/connect", json=payload, headers=headers)
    assert response.status_code in [200, 201]
    data = response.json()
    assert data["platform"] == "YouTube"
    assert "UC_x5XG1OV2P6uZZ5FSM9Ttw" in data["platform_user_id"] or "google" in data["platform_username"].lower()
    assert data["followers_count"] > 1000000

def test_youtube_invalid_channel_error(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    payload = {
        "platform": "YouTube",
        "handle": "@non_existent_channel_xyz_9988776655"
    }
    response = client.post("/api/v1/integrations/connect", json=payload, headers=headers)
    assert response.status_code == 400
    assert "not found" in response.json()["detail"].lower()


def test_x_mock_adapter_config_and_zero_http(monkeypatch):
    from app.core.config import settings
    from app.services.integrations.factory import get_platform_connector
    import httpx

    assert settings.X_ADAPTER_MODE.lower() == "mock"
    connector = get_platform_connector("X")
    assert connector.is_mock_mode() is True

    # Ensure mock adapter never performs any live HTTP calls
    def fail_http(*args, **kwargs):
        raise AssertionError("Live HTTP call attempted while X adapter is in mock mode!")

    monkeypatch.setattr(httpx, "get", fail_http)
    monkeypatch.setattr(httpx.Client, "get", fail_http)

    profile = connector.fetch_profile("@creatoriq_demo")
    assert profile["username"] == "@creatoriq_demo"
    assert profile["followers_count"] > 0
    assert profile["adapter_mode"] == "mock"

    posts = connector.fetch_recent_posts("@creatoriq_demo", limit=5)
    assert len(posts) >= 3
    for p in posts:
        m = p["metrics"]
        assert m["impression_count"] > 0
        assert m["like_count"] > 0
        assert m["retweet_count"] >= 0
        assert m["reply_count"] >= 0
        assert m["engagement_rate"] > 0

    summary = connector.fetch_metrics_summary("@creatoriq_demo")
    assert summary["followers_count"] > 0
    assert summary["impression_count"] > 0
    assert summary["engagement_rate"] > 0


def test_x_mock_connect_sync_and_analytics(client):
    import uuid
    email = f"x_mock_{uuid.uuid4().hex[:6]}@creatoriq.com"
    reg = client.post("/api/v1/auth/register", json={
        "email": email,
        "password": "CiPytestAuth#942",
        "full_name": "X Mock Tester",
        "role": "Creator"
    })
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Connect X account in mock mode
    conn_res = client.post("/api/v1/integrations/connect", json={
        "platform": "X",
        "handle": "@creatoriq_demo",
        "access_token": "mock_x_token"
    }, headers=headers)
    assert conn_res.status_code in [200, 201]
    acc_data = conn_res.json()
    assert acc_data["platform"] == "X"
    assert acc_data["platform_username"] == "@creatoriq_demo"
    assert acc_data["followers_count"] > 0

    # Trigger immediate sync
    sync_res = client.post(f"/api/v1/integrations/{acc_data['id']}/sync", headers=headers)
    assert sync_res.status_code == 200
    sync_body = sync_res.json()
    assert sync_body["status"] == "success"
    assert sync_body["details"]["followers"] > 0

    # Verify Dashboard Overview & Trends for X
    ov_res = client.get("/api/v1/dashboard/overview?platform=X&range=30d", headers=headers)
    assert ov_res.status_code == 200
    ov = ov_res.json()
    assert ov["total_followers"] == acc_data["followers_count"]
    assert ov["total_views"] > 0
    assert ov["engagement_rate"] > 0

    tr_res = client.get("/api/v1/dashboard/engagement-trends?platform=X&range=30d", headers=headers)
    assert tr_res.status_code == 200
    trends = tr_res.json()
    assert len(trends) == 30
    assert all(pt["views"] > 0 for pt in trends)

    # Verify Content Analytics Overview for X
    ca_res = client.get("/api/v1/analytics/content/overview?platform=X&range=30d", headers=headers)
    assert ca_res.status_code == 200
    ca = ca_res.json()
    assert ca["total_views"] > 0
    assert ca["avg_engagement_rate"] > 0


