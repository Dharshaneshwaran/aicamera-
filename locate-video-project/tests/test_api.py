from fastapi.testclient import TestClient
from main import app

def test_health_does_not_load_model() -> None:
    with TestClient(app) as client:
        response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"

def test_model_status() -> None:
    with TestClient(app) as client:
        response = client.get("/model")
    assert response.status_code == 200
    assert response.json()["model_id"] == "nvidia/LocateAnything-3B"
