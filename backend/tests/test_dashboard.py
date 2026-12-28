def test_dashboard_overview(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/dashboard/overview?platform=All&range=30d", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "total_followers" in data
    assert "total_views" in data
    assert "engagement_rate" in data
    assert "estimated_revenue" in data
    assert "growth_deltas" in data
    assert data["total_views"] > 0

def test_dashboard_engagement_trends(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/dashboard/engagement-trends?platform=YouTube&range=30d", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "views" in data[0]
    assert "likes" in data[0]
    assert "engagement_rate" in data[0]

def test_dashboard_platform_breakdown(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/dashboard/platform-breakdown?range=30d", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 3
    platforms = [item["platform"] for item in data]
    assert "YouTube" in platforms

def test_dashboard_top_content(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/dashboard/top-content?limit=5", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "title" in data[0]
    assert "platform" in data[0]
    assert "views" in data[0]
