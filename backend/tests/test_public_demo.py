import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app import config, db, files, sandbox
from app.main import app, prepare_data

FIRST, SECOND = "a" * 32, "b" * 32


@pytest.fixture
def client(monkeypatch, tmp_path):
    with TestClient(app) as c:
        c.post("/api/dev/reset")
        monkeypatch.setattr(config, "PUBLIC_DEMO", True)
        monkeypatch.setattr(config, "SANDBOX_DIR", tmp_path / "boxes")
        if db.engine.dialect.name == "postgresql":
            prepare_data()
            for key in (FIRST, SECOND, sandbox.ANONYMOUS):
                sandbox.drop(key)
        yield c


def balance(client, key):
    return client.get("/api/me", headers={"X-Demo-Id": key}).json()["balance"]


def test_visitors_do_not_affect_each_other(client):
    client.post("/api/purchases", json={"package_id": "p50", "method": "card"}, headers={"X-Demo-Id": FIRST})
    assert (balance(client, FIRST), balance(client, SECOND)) == (70, 20)

    client.post("/api/dev/reset", headers={"X-Demo-Id": SECOND})  # чужой сброс первого не трогает
    assert balance(client, FIRST) == 70
    client.post("/api/dev/reset", headers={"X-Demo-Id": FIRST})
    assert balance(client, FIRST) == 20
    with db.engine.connect() as c:  # общая копия демо-данных не изменилась
        assert c.execute(text("SELECT count(*) FROM purchase")).scalar() == 0


def test_demo_id_cannot_escape_folder(client, tmp_path):
    assert client.get("/api/me", headers={"X-Demo-Id": "../../evil"}).status_code == 200
    assert sandbox.clean_id("../../evil") == sandbox.ANONYMOUS
    assert files.restore("../../etc/passwd") is None
    assert all(p.stem == sandbox.ANONYMOUS for p in tmp_path.rglob("*.db"))


def test_files_come_back_on_another_server(client):
    if not files.enabled():
        pytest.skip("общее хранилище нужно только с PostgreSQL")
    venue = client.get("/api/venues", headers={"X-Demo-Id": FIRST}).json()[0]["id"]
    shot = client.post(f"/api/dev/demo-shoot/{venue}", headers={"X-Demo-Id": FIRST}).json()[0]
    name = shot["url"].removeprefix("/uploads/")
    original = (config.UPLOAD_DIR / name).read_bytes()
    (config.UPLOAD_DIR / name).unlink()  # как будто запрос пришёл на другую копию
    assert files.restore(name).read_bytes() == original

    client.post("/api/dev/reset", headers={"X-Demo-Id": FIRST})
    (config.UPLOAD_DIR / name).unlink()
    assert files.restore(name) is None
