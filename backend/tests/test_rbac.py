def test_unauthenticated_access_denied(client):
    response = client.get("/api/v1/admin/system-stats")
    assert response.status_code == 401

def test_creator_cannot_access_admin_endpoint(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/admin/system-stats", headers=headers)
    assert response.status_code == 403
    assert "Operation not permitted" in response.json()["detail"]

def test_admin_can_access_admin_endpoint(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    response = client.get("/api/v1/admin/system-stats", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "success"
    assert "metrics" in data
    assert "role_distribution" in data["metrics"]

def test_creator_cannot_access_agency_roster(client, creator_token):
    headers = {"Authorization": f"Bearer {creator_token}"}
    response = client.get("/api/v1/agency/creators", headers=headers)
    assert response.status_code == 403

def test_agency_can_access_agency_roster(client, agency_token):
    headers = {"Authorization": f"Bearer {agency_token}"}
    response = client.get("/api/v1/agency/creators", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "creators" in data
    assert "total_managed" in data


def test_marketing_team_role_access_and_guards(client):
    import uuid
    email = f"mkt_{uuid.uuid4().hex[:6]}@creatoriq.com"
    test_pw = "CiPytestAuth#942"
    reg_res = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": test_pw, "full_name": "Mkt Tester", "role": "Marketing Team"},
    )
    assert reg_res.status_code == 201
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": test_pw},
    )
    assert login_res.status_code == 200
    token = login_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Marketing Team can access analytics & dashboard
    dash_res = client.get("/api/v1/dashboard/overview?platform=All&range=30d", headers=headers)
    assert dash_res.status_code == 200

    # Marketing Team cannot access Agency roster or Admin governance
    assert client.get("/api/v1/agency/creators", headers=headers).status_code == 403
    assert client.get("/api/v1/admin/system-stats", headers=headers).status_code == 403
