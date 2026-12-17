"""Authentication, account and dashboard tests."""
import uuid

from tests.helpers import make_pdf, poll_job, upload


def _email() -> str:
    return f"user-{uuid.uuid4().hex[:10]}@example.com"


def _register(client, password: str = "SecurePass123!"):
    email = _email()
    response = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "full_name": "Test User"},
    )
    assert response.status_code == 201, response.text
    return email, response.json()


def _auth(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_register_login_and_me(client):
    email, data = _register(client)
    token = data["access_token"]
    assert data["user"]["email"] == email
    assert data["user"]["plan"] == "free"

    me = client.get("/api/v1/auth/me", headers=_auth(token))
    assert me.status_code == 200
    assert me.json()["full_name"] == "Test User"

    duplicate = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "SecurePass123!"},
    )
    assert duplicate.status_code == 409

    wrong = client.post("/api/v1/auth/login", json={"email": email, "password": "not-the-password"})
    assert wrong.status_code == 401

    login = client.post("/api/v1/auth/login", json={"email": email, "password": "SecurePass123!"})
    assert login.status_code == 200
    assert login.json()["access_token"]


def test_update_profile_and_change_password(client):
    email, data = _register(client)
    headers = _auth(data["access_token"])

    updated = client.patch("/api/v1/auth/me", json={"full_name": "New Name"}, headers=headers)
    assert updated.status_code == 200
    assert updated.json()["full_name"] == "New Name"

    wrong = client.post(
        "/api/v1/auth/change-password",
        json={"current_password": "wrong", "new_password": "AnotherPass123!"},
        headers=headers,
    )
    assert wrong.status_code == 400

    changed = client.post(
        "/api/v1/auth/change-password",
        json={"current_password": "SecurePass123!", "new_password": "AnotherPass123!"},
        headers=headers,
    )
    assert changed.status_code == 200
    assert client.post("/api/v1/auth/login", json={"email": email, "password": "AnotherPass123!"}).status_code == 200


def test_password_reset_flow(client):
    email, _ = _register(client)
    forgot = client.post("/api/v1/auth/forgot-password", json={"email": email})
    assert forgot.status_code == 200
    token = forgot.json()["dev_token"]
    assert token

    reset = client.post(
        "/api/v1/auth/reset-password",
        json={"token": token, "new_password": "ResetPass456!"},
    )
    assert reset.status_code == 200

    reused = client.post(
        "/api/v1/auth/reset-password",
        json={"token": token, "new_password": "ResetPass789!"},
    )
    assert reused.status_code == 400

    assert client.post("/api/v1/auth/login", json={"email": email, "password": "ResetPass456!"}).status_code == 200
    assert client.post("/api/v1/auth/login", json={"email": email, "password": "SecurePass123!"}).status_code == 401


def test_email_verification_flow(client):
    _, data = _register(client)
    headers = _auth(data["access_token"])
    assert client.get("/api/v1/auth/me", headers=headers).json()["is_verified"] is False

    resend = client.post("/api/v1/auth/resend-verification", headers=headers)
    assert resend.status_code == 200
    token = resend.json()["dev_token"]
    verified = client.post("/api/v1/auth/verify-email", json={"token": token})
    assert verified.status_code == 200
    assert client.get("/api/v1/auth/me", headers=headers).json()["is_verified"] is True


def test_dashboard_endpoints_require_auth(client):
    assert client.get("/api/v1/stats").status_code == 401
    assert client.get("/api/v1/jobs").status_code == 401
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/auth/me", headers={"Authorization": "Bearer invalid"}).status_code == 401


def test_authenticated_conversion_history(client):
    _, data = _register(client)
    headers = _auth(data["access_token"])

    response = upload(
        client,
        "/api/v1/convert/pdf-to-word",
        "mine.pdf",
        make_pdf(1),
        headers=headers,
    )
    assert response.status_code == 202, response.text
    job = poll_job(client, response.json()["id"], headers=headers)
    assert job["status"] == "completed", job

    stats = client.get("/api/v1/stats", headers=headers)
    assert stats.status_code == 200
    assert stats.json()["total_conversions"] == 1
    assert stats.json()["by_tool"].get("pdf-to-word") == 1
    assert stats.json()["storage_bytes"] > 0

    history = client.get("/api/v1/jobs", headers=headers)
    assert history.status_code == 200
    assert history.json()["total"] == 1

    # Another user cannot see this job
    _, other = _register(client)
    other_headers = _auth(other["access_token"])
    assert client.get(f"/api/v1/jobs/{job['id']}", headers=other_headers).status_code == 404
    assert client.get(f"/api/v1/jobs/{job['id']}").status_code == 404
    assert client.delete(f"/api/v1/jobs/{job['id']}", headers=other_headers).status_code == 404

    deleted = client.delete(f"/api/v1/jobs/{job['id']}", headers=headers)
    assert deleted.status_code == 200
    assert client.get(f"/api/v1/jobs/{job['id']}", headers=headers).status_code == 404


def test_billing_checkout_reports_unconfigured(client):
    _, data = _register(client)
    response = client.post(
        "/api/v1/billing/checkout",
        json={"plan_code": "pro"},
        headers=_auth(data["access_token"]),
    )
    assert response.status_code == 503
    assert "not configured" in response.json()["detail"].lower()
