from datetime import date


def test_revenue_overview_and_sources(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    res = client.get("/api/v1/revenue/overview?platform=All&range=30d", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["total_earnings"] > 0
    assert data["sponsorship_pipeline_value"] >= 0
    assert data["monthly_recurring_ad_revenue"] > 0
    sources = {item["source_type"] for item in data["by_source"]}
    assert {
        "Sponsorships",
        "Ad Revenue",
        "Affiliate Marketing",
        "Brand Collaborations",
        "Subscription Revenue",
    }.issubset(sources)


def test_revenue_trends_and_insights(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    tr_res = client.get("/api/v1/revenue/trends?platform=All&range=30d", headers=headers)
    assert tr_res.status_code == 200
    trends = tr_res.json()
    assert len(trends) == 30
    assert "total" in trends[0]

    ins_res = client.get("/api/v1/revenue/insights?platform=All&range=30d", headers=headers)
    assert ins_res.status_code == 200
    ins = ins_res.json()
    assert "estimated_rpm" in ins
    assert "top_earning_platform" in ins
    assert len(ins["insights"]) > 0


def test_create_revenue_entry_and_dashboard_sync(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    before_ov = client.get("/api/v1/revenue/overview?platform=All&range=30d", headers=headers).json()

    entry_res = client.post(
        "/api/v1/revenue/entries",
        json={
            "platform": "YouTube",
            "source_type": "Sponsorships",
            "amount": 1250.00,
            "currency": "USD",
            "transaction_date": date.today().isoformat(),
            "status": "Paid",
            "notes": "Pytest sponsor entry",
        },
        headers=headers,
    )
    assert entry_res.status_code == 201
    created = entry_res.json()
    assert float(created["amount"]) == 1250.00

    after_ov = client.get("/api/v1/revenue/overview?platform=All&range=30d", headers=headers).json()
    assert round(after_ov["total_earnings"] - before_ov["total_earnings"], 2) == 1250.00

    # Verify Dashboard Overview pulls live Estimated Revenue
    dash_ov = client.get("/api/v1/dashboard/overview?platform=All&range=30d", headers=headers).json()
    assert round(dash_ov["estimated_revenue"], 2) == round(after_ov["total_earnings"], 2)


def test_sponsorship_deal_crud(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}

    # Create
    c_res = client.post(
        "/api/v1/revenue/sponsorships",
        json={
            "brand_name": "Acme Cloud",
            "campaign_title": "Serverless Edge Benchmark",
            "platform": "YouTube",
            "deal_value": 4500.00,
            "status": "Proposed",
            "deliverables": "1x Integration + 1x Short",
        },
        headers=headers,
    )
    assert c_res.status_code == 201
    deal = c_res.json()
    deal_id = deal["id"]
    assert deal["status"] == "Proposed"

    # List
    l_res = client.get("/api/v1/revenue/sponsorships", headers=headers)
    assert l_res.status_code == 200
    assert any(d["id"] == deal_id for d in l_res.json())

    # Update status Proposed -> Active -> Paid
    u_res = client.put(
        f"/api/v1/revenue/sponsorships/{deal_id}",
        json={"status": "Active", "deal_value": 5200.00},
        headers=headers,
    )
    assert u_res.status_code == 200
    assert u_res.json()["status"] == "Active"
    assert float(u_res.json()["deal_value"]) == 5200.00

    # Delete
    d_res = client.delete(f"/api/v1/revenue/sponsorships/{deal_id}", headers=headers)
    assert d_res.status_code == 200
    assert d_res.json()["status"] == "success"
