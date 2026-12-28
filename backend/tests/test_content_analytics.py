def test_content_overview(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/analytics/content/overview?platform=All&range=30d", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "total_views" in data
    assert "total_likes" in data
    assert "total_comments" in data
    assert "total_shares" in data
    assert "total_saves" in data
    assert "total_watch_time_hours" in data
    assert "total_reach" in data
    assert "avg_engagement_rate" in data
    assert "platform_breakdown" in data
    assert data["total_views"] > 0
    assert data["total_saves"] > 0
    assert data["total_watch_time_hours"] > 0

def test_content_posts_list(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/analytics/content/posts?limit=5&sort_by=views&sort_order=desc", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "total" in data
    assert "posts" in data
    assert isinstance(data["posts"], list)
    if data["posts"]:
        post = data["posts"][0]
        assert "title" in post
        assert "views" in post
        assert "likes" in post
        assert "saves" in post
        assert "watch_time_hours" in post

def test_content_compare(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/analytics/content/compare?platforms=YouTube,Instagram,TikTok", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert "averages" in data
    assert isinstance(data["items"], list)
    assert len(data["items"]) >= 1

def test_top_performing_content(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/analytics/content/top-performing?metric=views&limit=3", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["metric_ranked"] == "views"
    assert "top_posts" in data
    assert isinstance(data["top_posts"], list)

def test_content_trends(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/analytics/content/trends?platform=YouTube&range=30d", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "views" in data[0]
    assert "likes" in data[0]
    assert "engagement_rate" in data[0]
