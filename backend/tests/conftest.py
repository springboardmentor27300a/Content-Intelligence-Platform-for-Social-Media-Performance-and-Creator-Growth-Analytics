import os, tempfile, pytest
_db = os.path.join(tempfile.mkdtemp(), "test.db")
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL") or f"sqlite:///{_db}"
for k in ("YOUTUBE_API_KEY", "INSTAGRAM_ACCESS_TOKEN", "FACEBOOK_ACCESS_TOKEN", "TIKTOK_ACCESS_TOKEN", "LINKEDIN_ACCESS_TOKEN"):
    os.environ[k] = ""
os.environ["FORCE_DEMO_MODE"] = "false"

from fastapi.testclient import TestClient  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c


def login(client, email, password):
    r = client.post("/api/auth/login", data={"username": email, "password": password})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture(scope="session")
def creator(client):
    return login(client, "creator@creatoriq.local", "Creator123!")


@pytest.fixture()
def fresh_user(client):
    import uuid
    email = f"t{uuid.uuid4().hex[:8]}@example.com"
    assert client.post("/api/auth/register", json={"full_name": "Test User", "email": email, "password": "Password123!", "role": "Creator"}).status_code == 201
    return login(client, email, "Password123!")
