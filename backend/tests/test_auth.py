import uuid

TEST_PASSWORD = "CiPytestAuth#942"

def test_register_creator(client):
    unique_email = f"creator_{uuid.uuid4().hex[:6]}@creatoriq.com"
    payload = {
        "email": unique_email,
        "password": TEST_PASSWORD,
        "full_name": "Test Creator",
        "role": "Creator",
        "handle": "@testcreator",
        "niche": "Technology"
    }
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == unique_email
    assert data["user"]["role_name"] == "Creator"
    assert data["user"]["creator_profile"]["handle"] == "@testcreator"

def test_register_invalid_role(client):
    payload = {
        "email": "invalid_role@creatoriq.com",
        "password": TEST_PASSWORD,
        "full_name": "Invalid Role",
        "role": "SuperUser"
    }
    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == 400
    assert "Invalid role" in response.json()["detail"]


def test_register_administrator_forbidden(client):
    for blocked_role in ("Administrator", "Admin", "administrator"):
        payload = {
            "email": f"admin_try_{uuid.uuid4().hex[:6]}@creatoriq.com",
            "password": TEST_PASSWORD,
            "full_name": "Blocked Admin",
            "role": blocked_role,
        }
        response = client.post("/api/v1/auth/register", json=payload)
        assert response.status_code == 403
        assert "Administrator" in response.json()["detail"]

def test_login_success(client):
    email = f"login_{uuid.uuid4().hex[:6]}@creatoriq.com"
    reg = client.post("/api/v1/auth/register", json={
        "email": email,
        "password": TEST_PASSWORD,
        "full_name": "Login Tester",
        "role": "Creator"
    })
    assert reg.status_code == 201
    payload = {
        "email": email,
        "password": TEST_PASSWORD
    }
    response = client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert data["user"]["role_name"] == "Creator"

def test_login_invalid_password(client):
    payload = {
        "email": "creator@creatoriq.com",
        "password": "WrongPassword999!"
    }
    response = client.post("/api/v1/auth/login", json=payload)
    assert response.status_code == 401

def test_get_current_user_me(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/auth/me", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == "creator@creatoriq.com"
    assert data["role_name"] == "Creator"

def test_update_profile(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    payload = {
        "full_name": "Alex Rivera Updated",
        "bio": "Updated bio for testing purposes",
        "niche": "AI & Engineering",
        "target_monthly_revenue": 20000.00
    }
    response = client.put("/api/v1/users/profile", json=payload, headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["full_name"] == "Alex Rivera Updated"
    assert data["creator_profile"]["bio"] == "Updated bio for testing purposes"
    assert data["creator_profile"]["niche"] == "AI & Engineering"


def test_refresh_token_flow(client):
    email = f"refresh_{uuid.uuid4().hex[:6]}@creatoriq.com"
    reg_res = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": TEST_PASSWORD, "full_name": "Refresh Tester", "role": "Creator"},
    )
    assert reg_res.status_code == 201
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": TEST_PASSWORD},
    )
    assert login_res.status_code == 200
    refresh_tok = login_res.json()["refresh_token"]

    ref_res = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_tok})
    assert ref_res.status_code == 200
    data = ref_res.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["user"]["email"] == email

    bad_res = client.post("/api/v1/auth/refresh", json={"refresh_token": "invalid.token.value"})
    assert bad_res.status_code == 401
