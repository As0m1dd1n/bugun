import pytest
from fastapi.testclient import TestClient

from app import config, db
from app.main import app

pytestmark = pytest.mark.skipif(db.engine.url.get_backend_name() != "sqlite", reason="копии делаются только из SQLite")


@pytest.fixture
def client():
    with TestClient(app) as c:
        yield c


def test_visitors_do_not_affect_each_other(client, monkeypatch, tmp_path):
    client.post("/api/dev/reset")
    monkeypatch.setattr(config, "PUBLIC_DEMO", True)
    monkeypatch.setattr(config, "SANDBOX_DIR", tmp_path)
    first, second = {"X-Demo-Id": "a" * 32}, {"X-Demo-Id": "b" * 32}

    client.post("/api/purchases", json={"package_id": "p50", "method": "card"}, headers=first)
    assert client.get("/api/me", headers=first).json()["balance"] == 70
    assert client.get("/api/me", headers=second).json()["balance"] == 20

    client.post("/api/dev/reset", headers=second)  # чужой сброс первого не трогает
    assert client.get("/api/me", headers=first).json()["balance"] == 70
    client.post("/api/dev/reset", headers=first)
    assert client.get("/api/me", headers=first).json()["balance"] == 20
    assert sorted(p.stem for p in tmp_path.glob("*.db"))[0] == "a" * 32


def test_demo_id_cannot_escape_folder(client, monkeypatch, tmp_path):
    client.post("/api/dev/reset")
    monkeypatch.setattr(config, "PUBLIC_DEMO", True)
    monkeypatch.setattr(config, "SANDBOX_DIR", tmp_path / "boxes")
    assert client.get("/api/me", headers={"X-Demo-Id": "../../evil"}).status_code == 200
    assert [p.name for p in tmp_path.rglob("*.db")] == ["0" * 32 + ".db"]
