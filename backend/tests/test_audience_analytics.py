def test_audience_growth(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/analytics/audience/growth?platform=All&range=30d", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) > 0
    first = data[0]
    assert "followers" in first
    assert "impressions" in first
    assert "reach" in first
    assert "net_new_followers" in first

def test_audience_demographics(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/analytics/audience/demographics", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "gender_distribution" in data
    assert "age_distribution" in data
    assert "top_countries" in data
    assert "top_cities" in data
    assert "device_usage" in data
    assert "male" in data["gender_distribution"]
    assert "female" in data["gender_distribution"]
    assert "Mobile" in data["device_usage"]
    assert "Desktop" in data["device_usage"]

def test_audience_active_hours(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/analytics/audience/active-hours", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 24  # At least full day of 24 hours
    assert "day" in data[0]
    assert "hour" in data[0]
    assert "intensity" in data[0]
