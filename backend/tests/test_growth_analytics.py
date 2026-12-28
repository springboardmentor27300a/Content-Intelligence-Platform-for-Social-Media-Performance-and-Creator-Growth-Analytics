def test_growth_trends(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/analytics/growth/trends", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    item = data[0]
    assert "topic" in item
    assert "platform" in item
    assert "momentum_score" in item
    assert "recommended_angle" in item

def test_growth_hashtags(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/analytics/growth/hashtags", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    tag = data[0]
    assert "hashtag" in tag
    assert "avg_reach" in tag
    assert "engagement_lift_pct" in tag

def test_growth_forecast(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/analytics/growth/forecast?metric=followers&horizon_days=14", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["metric"] == "followers"
    assert "data" in data
    assert "growth_rate_pct" in data
    assert "model_type" in data
    assert len(data["data"]) >= 14
    # Check that projected points have upper and lower bounds
    projected = [p for p in data["data"] if p["is_projected"]]
    assert len(projected) == 14
    assert projected[0]["lower_bound"] is not None
    assert projected[0]["upper_bound"] is not None
    assert projected[0]["upper_bound"] >= projected[0]["value"]
    assert projected[0]["lower_bound"] <= projected[0]["value"]
