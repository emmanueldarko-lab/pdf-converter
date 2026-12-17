import pytest


def test_health(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] in {"ok", "degraded"}
    assert data["database"]["ok"] is True
    assert data["storage"]["ok"] is True
    assert "features" in data


def test_plans(client):
    response = client.get("/api/v1/plans")
    assert response.status_code == 200
    plans = response.json()
    codes = {plan["code"] for plan in plans}
    assert {"free", "pro"} <= codes
    assert all(isinstance(plan["features"], list) for plan in plans)


def test_openapi_available(client):
    response = client.get("/api/openapi.json")
    assert response.status_code == 200
    assert "paths" in response.json()
