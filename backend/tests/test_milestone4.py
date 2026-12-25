"""Milestone 4: workflow validation, security, operations and concurrency tests."""
import threading
import uuid
from datetime import datetime, timedelta
import pytest
from jose import jwt
from app.core.config import Settings, settings
from tests.conftest import login


# ---------------- operations ----------------
def test_health_endpoint_reports_database_up(client):
    r = client.get("/api/health")
    assert r.status_code == 200 and r.json()["status"] == "ok" and r.json()["database"] == "up"


def test_security_and_timing_headers(client):
    r = client.get("/api/health")
    assert r.headers["x-content-type-options"] == "nosniff" and r.headers["x-frame-options"] == "DENY"
    assert float(r.headers["x-process-time-ms"]) >= 0


def test_large_responses_are_gzip_compressed(client, creator):
    r = client.get("/api/analytics/growth?days=90", headers={**creator, "Accept-Encoding": "gzip"})
    assert r.status_code == 200 and r.headers.get("content-encoding") == "gzip"


def test_indexes_are_created():
    from sqlalchemy import inspect
    from app.db.session import engine
    names = {i["name"] for t in ("platform_posts", "revenue_entries", "notifications") for i in inspect(engine).get_indexes(t)}
    assert {"ix_posts_user_published", "ix_revenue_user_earned", "ix_notifications_user_read"} <= names


def test_cors_origin_list_parsing():
    s = Settings(cors_origins="http://a.com/, https://b.com", frontend_origin="http://x")
    assert s.allowed_origins == ["http://a.com", "https://b.com"]
    assert Settings(cors_origins="", frontend_origin="http://x/").allowed_origins == ["http://x"]


def test_production_refuses_default_or_short_secret():
    with pytest.raises(RuntimeError):
        Settings(app_env="production", secret_key="replace-this-with-a-long-random-secret").validate_for_production()
    with pytest.raises(RuntimeError):
        Settings(app_env="production", secret_key="short").validate_for_production()
    Settings(app_env="production", secret_key="x" * 40).validate_for_production()          # ok
    Settings(app_env="development", secret_key="replace-this").validate_for_production()   # dev is allowed


# ---------------- security ----------------
@pytest.mark.parametrize("token", ["", "Bearer", "Bearer garbage", "Bearer a.b.c"])
def test_invalid_tokens_rejected(client, token):
    assert client.get("/api/kpis", headers={"Authorization": token}).status_code == 401


def test_expired_and_wrongly_signed_tokens_rejected(client):
    exp = jwt.encode({"sub": "creator@creatoriq.local", "exp": datetime.utcnow() - timedelta(minutes=5)}, settings.secret_key, algorithm="HS256")
    forged = jwt.encode({"sub": "creator@creatoriq.local", "exp": datetime.utcnow() + timedelta(minutes=5)}, "not-the-secret", algorithm="HS256")
    for t in (exp, forged):
        assert client.get("/api/kpis", headers={"Authorization": f"Bearer {t}"}).status_code == 401


def test_wrong_password_and_unknown_user(client):
    assert client.post("/api/auth/login", data={"username": "creator@creatoriq.local", "password": "nope"}).status_code in (400, 401)
    assert client.post("/api/auth/login", data={"username": "ghost@example.com", "password": "x"}).status_code in (400, 401)


def test_password_hash_never_returned(client, creator):
    body = client.get("/api/auth/me", headers=creator).text
    assert "password" not in body.lower() and "$2b$" not in body


def test_injection_style_inputs_are_rejected_or_harmless(client, creator):
    assert client.get("/api/analytics/engagement", params={"platform": "' OR 1=1 --"}, headers=creator).status_code == 400
    r = client.get("/api/revenue/entries", params={"source": "x'; DROP TABLE users;--"}, headers=creator)
    assert r.status_code == 200 and r.json() == []
    assert client.get("/api/auth/me", headers=creator).status_code == 200  # tables intact


def test_html_in_text_fields_is_stored_as_plain_text(client, fresh_user):
    payload = "<script>alert(1)</script>"
    r = client.post("/api/revenue/entries", headers=fresh_user, json={"source": "Ad Revenue", "title": payload, "amount": 5, "earned_on": "2026-12-01"})
    assert r.status_code == 201 and r.json()["title"] == payload and r.headers["content-type"].startswith("application/json")


def test_role_matrix(client):
    admin = login(client, "admin@creatoriq.local", "Admin123!")
    marketing = login(client, "marketing@creatoriq.local", "Marketing123!")
    agency = login(client, "agency@creatoriq.local", "Agency123!")
    creator = login(client, "creator@creatoriq.local", "Creator123!")
    assert client.get("/api/admin/users", headers=admin).status_code == 200
    for h in (marketing, agency, creator):
        assert client.get("/api/admin/users", headers=h).status_code == 403
    body = {"source": "Ad Revenue", "title": "t", "amount": 1, "earned_on": "2026-12-01"}
    assert client.post("/api/revenue/entries", headers=marketing, json=body).status_code == 403
    for h in (admin, agency, creator):
        assert client.post("/api/revenue/entries", headers=h, json=body).status_code == 201
    for h in (admin, agency, creator, marketing):
        assert client.get("/api/reports/types", headers=h).status_code == 200


def test_public_registration_cannot_create_administrator(client):
    r = client.post("/api/auth/register", json={"full_name": "Evil User", "email": f"e{uuid.uuid4().hex[:6]}@example.com", "password": "Password123!", "role": "Administrator"})
    assert r.status_code == 400


def test_bootstrap_admin_creation(client):
    from app.bootstrap import ensure_admin
    email = f"boot{uuid.uuid4().hex[:6]}@example.com"
    with pytest.raises(ValueError):
        ensure_admin(email, "short")
    assert ensure_admin(email, "a-long-password-123") is True
    assert ensure_admin(email, "a-long-password-123") is False   # idempotent
    assert ensure_admin("", "") is False
    h = login(client, email, "a-long-password-123")
    assert client.get("/api/admin/users", headers=h).status_code == 200


# ---------------- end-to-end workflow ----------------
def test_full_creator_workflow(client):
    """Register -> sign in -> connect -> sync -> analytics -> revenue -> alert -> KPI target -> report exports."""
    email = f"wf{uuid.uuid4().hex[:8]}@example.com"
    assert client.post("/api/auth/register", json={"full_name": "Workflow User", "email": email, "password": "Password123!", "role": "Creator"}).status_code == 201
    h = login(client, email, "Password123!")
    assert client.get("/api/auth/me", headers=h).json()["email"] == email
    for p in ("YouTube", "Instagram", "TikTok"):
        assert client.post("/api/integrations/accounts", headers=h, json={"platform": p, "handle": f"@{p.lower()}"}).status_code == 201
    assert client.post("/api/integrations/sync-all", headers=h).json()["failed"] == 0
    eng = client.get("/api/analytics/engagement?days=90", headers=h).json()
    assert eng["totals"]["posts"] > 0 and {x["platform"] for x in eng["by_platform"]} == {"YouTube", "Instagram", "TikTok"}
    assert client.get("/api/analytics/audience", headers=h).json()["age"]
    assert client.get("/api/analytics/growth?days=60", headers=h).json()["summary"]["end_followers"] > 0
    deal = client.post("/api/sponsorships", headers=h, json={"brand": "Acme", "title": "Launch", "value": 2000, "status": "Active"}).json()
    client.post("/api/revenue/entries", headers=h, json={"source": "Sponsorship", "platform": "YouTube", "title": "Acme", "amount": 1200, "earned_on": "2026-12-05", "deal_id": deal["id"]})
    client.post("/api/revenue/entries", headers=h, json={"source": "Ad Revenue", "platform": "YouTube", "title": "Ads", "amount": 800, "earned_on": "2026-12-06"})
    s = client.get("/api/revenue/summary?days=30", headers=h).json()
    assert s["total"] == 2000 and s["flags"]["has_sample"] is False
    assert client.put("/api/kpis/targets/revenue_30d", headers=h, json={"target_value": 4000}).status_code == 200
    k = {x["key"]: x for x in client.get("/api/kpis", headers=h).json()["kpis"]}
    assert k["revenue_30d"]["value"] == 2000 and k["revenue_30d"]["progress_pct"] == 50.0 and k["revenue_30d"]["status"] == "Behind"
    assert client.get("/api/notifications/unread-count", headers=h).json()["unread"] >= 2
    for rt in ("revenue", "audience", "engagement", "content"):
        assert client.get(f"/api/reports/export?report_type={rt}&format=pdf&days=30", headers=h).content[:5] == b"%PDF-"
        assert client.get(f"/api/reports/export?report_type={rt}&format=xlsx&days=30", headers=h).status_code == 200
    assert len(client.get("/api/reports/history", headers=h).json()) == 8


# ---------------- concurrency ----------------
def test_concurrent_dashboard_requests(client, creator):
    results, lock = [], threading.Lock()
    urls = ["/api/kpis", "/api/analytics/engagement", "/api/analytics/growth", "/api/revenue/summary", "/api/notifications", "/api/dashboard/summary"]

    def worker(u):
        for _ in range(5):
            code = client.get(u, headers=creator).status_code
            with lock:
                results.append(code)

    threads = [threading.Thread(target=worker, args=(u,)) for u in urls * 2]
    [t.start() for t in threads]; [t.join() for t in threads]
    assert len(results) == 60 and set(results) == {200}


def test_concurrent_revenue_writes_are_all_saved(client, fresh_user):
    codes = []

    def worker(i):
        r = client.post("/api/revenue/entries", headers=fresh_user, json={"source": "Ad Revenue", "title": f"c{i}", "amount": 10, "earned_on": "2026-12-01"})
        codes.append(r.status_code)

    ts = [threading.Thread(target=worker, args=(i,)) for i in range(15)]
    [t.start() for t in ts]; [t.join() for t in ts]
    assert codes.count(201) == 15
    assert client.get("/api/revenue/summary?days=30", headers=fresh_user).json()["total"] == 150


def test_requirements_file_lists_every_runtime_dependency():
    """Regression: an earlier release shipped requirements in the wrong folder (httpx and the bcrypt pin were missing)."""
    import pathlib
    root = pathlib.Path(__file__).resolve().parents[1]
    req = (root / "requirements.txt").read_text().lower()
    for pkg in ("fastapi", "uvicorn", "sqlalchemy", "pydantic-settings", "python-jose", "passlib", "bcrypt==4.0.1", "httpx", "reportlab", "openpyxl", "psycopg", "python-multipart", "email-validator"):
        assert pkg in req, pkg
    assert not list((root / "app").glob("requirements*.txt"))
    assert (root / "requirements-dev.txt").exists()
