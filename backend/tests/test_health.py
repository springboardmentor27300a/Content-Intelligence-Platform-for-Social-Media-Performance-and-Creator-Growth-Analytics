def test_health_endpoint(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert "status" in data
    assert "services" in data
    assert "database_relational" in data["services"]
    assert "database_document_mongo" in data["services"]
    assert "cache_redis" in data["services"]
    assert data["services"]["database_relational"]["connected"] is True
    assert "x-process-time" in {k.lower(): v for k, v in response.headers.items()}


def test_vercel_cors_preflight(client):
    origin = "https://creatoriq-preview.vercel.app"
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    headers_lower = {k.lower(): v for k, v in response.headers.items()}
    assert headers_lower.get("access-control-allow-origin") == origin
    assert headers_lower.get("access-control-allow-credentials") == "true"
