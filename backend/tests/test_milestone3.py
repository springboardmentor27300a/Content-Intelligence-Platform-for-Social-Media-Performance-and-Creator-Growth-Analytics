import io
import pytest
from openpyxl import load_workbook
from tests.conftest import login

M3_GET = ["/api/revenue/summary", "/api/revenue/trends", "/api/revenue/entries", "/api/sponsorships", "/api/kpis",
          "/api/notifications", "/api/notifications/rules", "/api/reports/history", "/api/reports/types"]
SOURCES = ["Sponsorship", "Ad Revenue", "Affiliate Marketing", "Brand Collaboration", "Subscription"]


@pytest.mark.parametrize("url", M3_GET)
def test_requires_auth(client, url):
    assert client.get(url).status_code == 401


def test_sample_data_is_flagged_and_covers_all_sources(client, creator):
    s = client.get("/api/revenue/summary?days=365", headers=creator).json()
    assert s["flags"]["has_sample"] and s["flags"]["all_sample"] and s["total"] > 0
    assert [x["source"] for x in s["by_source"]] == SOURCES and all(x["amount"] > 0 for x in s["by_source"])
    assert abs(sum(x["amount"] for x in s["by_source"]) - s["total"]) < 0.05
    assert all(e["is_sample"] for e in client.get("/api/revenue/entries", headers=creator).json())


def test_monthly_and_yearly_trends(client, creator):
    m = client.get("/api/revenue/trends?periods=12", headers=creator).json()
    assert len(m["series"]) == 12 and m["best_month"]
    for p in m["series"]:
        assert abs(sum(p[s] for s in SOURCES) - p["total"]) < 0.05
    y = client.get("/api/revenue/trends?granularity=yearly", headers=creator).json()
    assert len(y["series"]) >= 2 and y["series"][-1]["partial"] is True
    assert client.get("/api/revenue/trends?granularity=weekly", headers=creator).status_code == 422


def test_revenue_crud_validation_and_isolation(client, fresh_user, creator):
    body = {"source": "Affiliate Marketing", "platform": "YouTube", "title": "Gear links", "amount": 250.5, "earned_on": "2026-12-01", "status": "received"}
    assert client.get("/api/revenue/summary", headers=fresh_user).json()["total"] == 0
    r = client.post("/api/revenue/entries", headers=fresh_user, json=body)
    assert r.status_code == 201 and r.json()["is_sample"] is False
    eid = r.json()["id"]
    assert client.post("/api/revenue/entries", headers=fresh_user, json={**body, "amount": -5}).status_code == 422
    assert client.post("/api/revenue/entries", headers=fresh_user, json={**body, "earned_on": "2099-01-01"}).status_code == 422
    assert client.post("/api/revenue/entries", headers=fresh_user, json={**body, "source": "Lottery"}).status_code == 422
    assert client.post("/api/revenue/entries", headers=fresh_user, json={**body, "deal_id": 999999}).status_code == 400
    assert client.put(f"/api/revenue/entries/{eid}", headers=fresh_user, json={**body, "amount": 300}).json()["amount"] == 300
    assert client.put(f"/api/revenue/entries/{eid}", headers=creator, json=body).status_code == 404
    assert client.delete(f"/api/revenue/entries/{eid}", headers=creator).status_code == 404
    assert client.get("/api/revenue/summary?days=30", headers=fresh_user).json()["total"] == 300
    assert client.delete(f"/api/revenue/entries/{eid}", headers=fresh_user).status_code == 204
    assert client.get("/api/revenue/summary?days=30", headers=fresh_user).json()["total"] == 0


def test_role_based_access_marketing_is_read_only(client):
    mk = login(client, "marketing@creatoriq.local", "Marketing123!")
    body = {"source": "Ad Revenue", "title": "x", "amount": 10, "earned_on": "2026-12-01"}
    assert client.get("/api/revenue/summary", headers=mk).status_code == 200
    assert client.post("/api/revenue/entries", headers=mk, json=body).status_code == 403
    assert client.post("/api/sponsorships", headers=mk, json={"brand": "b", "title": "t", "value": 1}).status_code == 403
    ag = login(client, "agency@creatoriq.local", "Agency123!")
    assert client.post("/api/sponsorships", headers=ag, json={"brand": "b", "title": "t", "value": 1}).status_code == 201


def test_sponsorship_tracking(client, fresh_user):
    d = client.post("/api/sponsorships", headers=fresh_user, json={"brand": "Acme", "title": "Launch", "value": 1000, "status": "Active", "start_date": "2026-12-01", "end_date": "2026-12-31"})
    assert d.status_code == 201
    did = d.json()["id"]
    assert client.post("/api/sponsorships", headers=fresh_user, json={"brand": "A", "title": "B", "value": 1, "start_date": "2026-12-05", "end_date": "2026-12-01"}).status_code == 422
    for amt, st in ((300, "received"), (200, "pending")):
        assert client.post("/api/revenue/entries", headers=fresh_user, json={"source": "Sponsorship", "title": "Acme pay", "amount": amt, "earned_on": "2026-12-02", "status": st, "deal_id": did}).status_code == 201
    o = client.get("/api/sponsorships", headers=fresh_user).json()
    deal = o["deals"][0]
    assert (deal["received"], deal["pending"], deal["outstanding"]) == (300, 200, 500) and o["summary"]["active_value"] == 1000
    assert client.delete(f"/api/sponsorships/{did}", headers=fresh_user).status_code == 204
    assert client.get("/api/revenue/summary?days=30", headers=fresh_user).json()["total"] == 500  # earnings kept


def test_revenue_alert_created_for_new_entry_and_deduplicated(client, fresh_user):
    client.post("/api/revenue/entries", headers=fresh_user, json={"source": "Subscription", "title": "Members", "amount": 6000, "earned_on": "2026-12-03"})
    n = client.get("/api/notifications", headers=fresh_user).json()
    titles = [x["title"] for x in n]
    assert any(t.startswith("Revenue received") for t in titles) and "Monthly revenue goal reached" in titles
    assert client.post("/api/notifications/evaluate", headers=fresh_user).json()["created"] == 0
    assert len(client.get("/api/notifications", headers=fresh_user).json()) == len(n)


def test_notification_read_flow_and_rules(client, fresh_user):
    client.post("/api/revenue/entries", headers=fresh_user, json={"source": "Ad Revenue", "title": "Ads", "amount": 10, "earned_on": "2026-12-03"})
    assert client.get("/api/notifications/unread-count", headers=fresh_user).json()["unread"] >= 1
    nid = client.get("/api/notifications", headers=fresh_user).json()[0]["id"]
    assert client.post(f"/api/notifications/{nid}/read", headers=fresh_user).json()["is_read"] is True
    client.post("/api/notifications/read-all", headers=fresh_user)
    assert client.get("/api/notifications/unread-count", headers=fresh_user).json()["unread"] == 0
    assert client.delete(f"/api/notifications/{nid}", headers=fresh_user).status_code == 204
    rules = client.get("/api/notifications/rules", headers=fresh_user).json()
    assert {r["rule_type"] for r in rules} >= {"views_drop", "engagement_drop", "revenue_drop", "revenue_goal"}
    u = client.put("/api/notifications/rules/revenue_goal", headers=fresh_user, json={"threshold": 99999, "enabled": False}).json()
    assert u["threshold"] == 99999 and u["enabled"] is False
    assert client.put("/api/notifications/rules/nope", headers=fresh_user, json={"enabled": True}).status_code == 404
    assert client.put("/api/notifications/rules/revenue_goal", headers=fresh_user, json={"threshold": -1}).status_code == 422


def test_disabled_rule_does_not_fire(client, fresh_user):
    client.put("/api/notifications/rules/revenue_goal", headers=fresh_user, json={"enabled": False})
    client.post("/api/revenue/entries", headers=fresh_user, json={"source": "Subscription", "title": "Members", "amount": 9000, "earned_on": "2026-12-03"})
    assert "Monthly revenue goal reached" not in [x["title"] for x in client.get("/api/notifications", headers=fresh_user).json()]


def test_notifications_isolated_between_users(client, fresh_user, creator):
    client.post("/api/revenue/entries", headers=fresh_user, json={"source": "Ad Revenue", "title": "Private", "amount": 11, "earned_on": "2026-12-03"})
    assert not any("Private" in x["message"] for x in client.get("/api/notifications", headers=creator).json())


def test_kpis_and_targets(client, creator, fresh_user):
    k = {x["key"]: x for x in client.get("/api/kpis", headers=creator).json()["kpis"]}
    assert k["followers"]["value"] > 0 and k["revenue_30d"]["value"] > 0 and k["views_30d"]["value"] > 0 and k["followers"]["status"] == "No target set"
    assert client.put("/api/kpis/targets/followers", headers=fresh_user, json={"target_value": 1000}).status_code == 200
    k = {x["key"]: x for x in client.get("/api/kpis", headers=fresh_user).json()["kpis"]}
    assert k["followers"]["target"] == 1000 and k["followers"]["status"] == "No data" or k["followers"]["status"] == "Behind"
    assert client.put("/api/kpis/targets/rpm_30d", headers=fresh_user, json={"target_value": 5}).status_code == 404
    assert client.put("/api/kpis/targets/followers", headers=fresh_user, json={"target_value": 0}).status_code == 422
    assert client.delete("/api/kpis/targets/followers", headers=fresh_user).status_code == 204
    assert client.get("/api/kpis", headers=creator).json()["revenue_flags"]["has_sample"] is True


@pytest.mark.parametrize("rtype", ["revenue", "audience", "engagement", "content"])
def test_report_generation_and_exports_contain_real_data(client, creator, rtype):
    doc = client.post("/api/reports/generate", headers=creator, json={"report_type": rtype, "days": 30}).json()
    assert doc["title"] and doc["sections"] and doc["notes"]
    pdf = client.get(f"/api/reports/export?report_type={rtype}&format=pdf&days=30", headers=creator)
    assert pdf.status_code == 200 and pdf.content[:5] == b"%PDF-" and len(pdf.content) > 2000
    xl = client.get(f"/api/reports/export?report_type={rtype}&format=xlsx&days=30", headers=creator)
    assert xl.status_code == 200
    wb = load_workbook(io.BytesIO(xl.content))
    assert len(wb.sheetnames) == len(doc["sections"]) + 1
    first = doc["sections"][0]
    cells = [c.value for row in wb[wb.sheetnames[1]].iter_rows() for c in row]
    assert first["rows"][0][0] in cells and first["rows"][0][1] in cells  # actual values reach the file


def test_revenue_report_values_match_summary(client, creator):
    s = client.get("/api/revenue/summary?days=30", headers=creator).json()
    doc = client.post("/api/reports/generate", headers=creator, json={"report_type": "revenue", "days": 30}).json()
    assert dict(doc["sections"][0]["rows"])["Total revenue (USD)"] == s["total"]
    assert any("SAMPLE" in n for n in doc["notes"])


def test_report_validation_and_history(client, creator):
    assert client.post("/api/reports/generate", headers=creator, json={"report_type": "tax", "days": 30}).status_code == 422
    assert client.get("/api/reports/export?report_type=revenue&format=doc", headers=creator).status_code == 422
    assert client.get("/api/reports/export?report_type=revenue&days=1", headers=creator).status_code == 422
    assert client.get("/api/reports/history", headers=creator).json()[0]["report_type"]


def test_remove_sample_data(client, fresh_user):
    from app.db.session import SessionLocal
    from app.seed import seed_sample_revenue
    uid = client.get("/api/auth/me", headers=fresh_user).json()["id"]
    db = SessionLocal()
    try:
        seed_sample_revenue(db, uid)
    finally:
        db.close()
    client.post("/api/revenue/entries", headers=fresh_user, json={"source": "Ad Revenue", "title": "Real", "amount": 50, "earned_on": "2026-12-03"})
    assert client.get("/api/revenue/summary", headers=fresh_user).json()["flags"]["has_sample"] is True
    r = client.delete("/api/revenue/sample", headers=fresh_user).json()
    assert r["deleted_entries"] > 0 and r["deleted_deals"] > 0
    f = client.get("/api/revenue/summary", headers=fresh_user).json()
    assert f["flags"]["entries"] == 1 and f["flags"]["has_sample"] is False  # real entry kept


def test_milestones_1_and_2_still_work(client, creator):
    assert client.get("/api/dashboard/summary", headers=creator).json()["total_views"] > 0
    assert client.get("/api/analytics/engagement", headers=creator).json()["totals"]["posts"] > 0
    assert client.get("/api/integrations/overview", headers=creator).json()["demo_accounts"] == 5
    assert client.get("/api/admin/users", headers=creator).status_code == 403


def test_auth_me_works_for_seeded_demo_users(client):
    """Regression: /api/auth/me used to return 500 for *.local demo accounts (EmailStr output validation)."""
    for email, pw in (("creator@creatoriq.local", "Creator123!"), ("admin@creatoriq.local", "Admin123!")):
        r = client.get("/api/auth/me", headers=login(client, email, pw))
        assert r.status_code == 200 and r.json()["email"] == email
