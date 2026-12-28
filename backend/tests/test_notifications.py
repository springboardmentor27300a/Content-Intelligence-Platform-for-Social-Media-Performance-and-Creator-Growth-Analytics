def test_notifications_list_and_mark_read(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    res = client.get("/api/v1/notifications/", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert "unread_count" in data
    assert isinstance(data["notifications"], list)
    assert len(data["notifications"]) >= 1

    # Mark first unread notification as read if available
    first_id = data["notifications"][0]["id"]
    r_res = client.put(f"/api/v1/notifications/{first_id}/read", headers=headers)
    assert r_res.status_code == 200
    assert r_res.json()["is_read"] is True

    # Mark all read
    all_res = client.put("/api/v1/notifications/read-all", headers=headers)
    assert all_res.status_code == 200
    after = client.get("/api/v1/notifications/", headers=headers).json()
    assert after["unread_count"] == 0


def test_alert_rules_create_and_evaluate(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}

    # Create a rule guaranteed to trigger (views above 1000)
    rule_res = client.post(
        "/api/v1/notifications/rules",
        json={
            "metric": "views",
            "threshold_value": 1000.0,
            "condition": "above",
            "is_active": True,
        },
        headers=headers,
    )
    assert rule_res.status_code == 201
    rule = rule_res.json()
    rule_id = rule["id"]
    assert rule["metric"] == "views"

    # List rules
    rules_list = client.get("/api/v1/notifications/rules", headers=headers)
    assert rules_list.status_code == 200
    assert any(r["id"] == rule_id for r in rules_list.json())

    # Evaluate KPI alert rules endpoint
    eval_res = client.post("/api/v1/notifications/evaluate", headers=headers)
    assert eval_res.status_code == 200
    assert eval_res.json()["status"] == "success"

    # Clean up rule
    del_res = client.delete(f"/api/v1/notifications/rules/{rule_id}", headers=headers)
    assert del_res.status_code == 200
