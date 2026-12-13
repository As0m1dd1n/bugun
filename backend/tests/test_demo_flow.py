"""Demo-flow из ТЗ через настоящий API."""
import hashlib
import hmac
import json
import re
import shutil
import time
from pathlib import Path
from urllib.parse import urlencode

import pytest
from fastapi.testclient import TestClient

from app import config
from app.auth import validate_init_data
from app.main import app

TEXT = "Отлично отдохнули всей семьёй, вода тёплая, топчан свободный."


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        c.post("/api/dev/reset")
        yield c


def venue_by_slug(client, slug):
    return next(v for v in client.get("/api/venues").json() if v["slug"] == slug)


def shoot_files(client, venue_id):
    files = []
    for shot in client.post(f"/api/dev/demo-shoot/{venue_id}").json():
        data = (config.UPLOAD_DIR / shot["url"].removeprefix("/uploads/")).read_bytes()
        mime = "video/mp4" if shot["kind"] == "video" else "image/jpeg"
        files.append(("files", (shot["name"], data, mime)))
    return files


def publish(client, venue, files, geo=True, text=TEXT, sources=None):
    data = {"venue_id": venue["id"], "text": text, "sources": json.dumps(sources or ["demo"] * len(files))}
    if geo:
        data |= {"geo_lat": venue["lat"], "geo_lon": venue["lon"]}
    return client.post("/api/reviews", data=data, files=files or None)


def test_search_top_three(client):
    venues = client.get("/api/venues").json()
    fit = [v for v in venues if v["features"]["pool"] and v["features"]["kids"] and v["drive_min"] <= 120 and v["price_real"] <= 2_000_000]
    assert [v["slug"] for v in fit] == ["tikhaya-bukhta", "archovyi-sad", "lazurnyi-rai"]
    assert fit[0]["score"] >= 88 and 43 <= fit[2]["score"] <= 47


@pytest.mark.skipif(not shutil.which("ffmpeg"), reason="нет ffmpeg")
def test_demo_flow(client):
    client.post("/api/dev/reset")
    assert client.get("/api/me").json()["balance"] == 20
    venue = venue_by_slug(client, "tikhaya-bukhta")

    locked = client.get(f"/api/venues/{venue['id']}").json()
    assert locked["fresh"] and all(m["locked"] and m["url"] is None for m in locked["fresh"])
    assert client.post(f"/api/venues/{venue['id']}/unlock").json()["balance"] == 15
    assert client.post(f"/api/venues/{venue['id']}/unlock").json()["balance"] == 15  # второй раз бесплатно
    assert all(m["url"] for m in client.get(f"/api/venues/{venue['id']}").json()["fresh"])

    result = publish(client, venue, shoot_files(client, venue["id"]))
    assert result.status_code == 200, result.text
    body = result.json()
    assert body["review"]["status"] == "verified"
    assert [c["state"] for c in body["checks"]] == ["ok"] * 5
    assert [c["key"] for c in body["checks"]] == ["place", "time", "device", "unique", "camera"]
    assert body["points"]["total"] == 10 and body["balance"] == 25

    detail = client.get(f"/api/venues/{venue['id']}").json()
    assert detail["reviews"][0]["id"] == body["review"]["id"]
    assert detail["fresh"][0]["id"] in {m["id"] for m in body["review"]["media"]}
    assert client.get(f"/api/business/{venue['id']}").json()["reviews"][0]["own"]
    # купон дороже баланса: 402 и ничего не списано
    coupon = client.post(f"/api/venues/{venue['id']}/coupon")
    assert coupon.status_code == 402 and coupon.json()["detail"]["have"] == 25
    assert client.get("/api/me").json()["balance"] == 25


def test_far_away_is_published_without_points(client):
    venue = venue_by_slug(client, "archovyi-sad")
    before = client.get("/api/me").json()["balance"]
    body = publish(client, venue, [], geo=False).json()
    assert body["review"]["status"] == "unverified" and body["points"]["total"] == 0 and body["balance"] == before


def test_short_text_and_limits(client):
    venue = venue_by_slug(client, "archovyi-sad")
    assert publish(client, venue, [], text="коротко").status_code == 422
    photo = Path(config.UPLOAD_DIR) / next(p.name for p in Path(config.UPLOAD_DIR).glob("*.jpg"))
    six = [("files", (f"{i}.jpg", photo.read_bytes(), "image/jpeg")) for i in range(6)]
    assert publish(client, venue, six).status_code == 422
    broken = [("files", ("x.jpg", b"not an image", "image/jpeg"))]
    assert publish(client, venue, broken).status_code == 422


def test_init_data_signature():
    token = "123:abc"
    fields = {"auth_date": str(int(time.time())), "user": json.dumps({"id": 7, "first_name": "N"})}
    check = "\n".join(f"{k}={fields[k]}" for k in sorted(fields))
    secret = hmac.new(b"WebAppData", token.encode(), hashlib.sha256).digest()
    fields["hash"] = hmac.new(secret, check.encode(), hashlib.sha256).hexdigest()
    assert validate_init_data(urlencode(fields), token)["id"] == 7
    assert validate_init_data(urlencode(fields), "999:other") is None


def test_uzbek_responses_have_no_russian(client):
    client.post("/api/dev/reset")
    uz = {"X-Lang": "uz"}
    paths = ["/api/me", "/api/me/points", "/api/venues"]
    for venue in client.get("/api/venues").json():
        paths += [f"/api/venues/{venue['id']}", f"/api/business/{venue['id']}"]
    for path in paths:
        body = client.get(path, headers=uz).text
        body = re.sub(r'"key":"[^"]*",', "", body)  # id тега — внутренний, на экран не выводится
        found = re.findall(r"[^\"]*[А-Яа-яЁё][^\"]*", body)
        assert not found, (path, found[:3])
    assert client.get("/api/venues/999999", headers=uz).json()["detail"] == "Bunday joy yo‘q"


def test_purchase_adds_points_but_cannot_touch_rating(client):
    client.post("/api/dev/reset")
    scores = [v["score"] for v in client.get("/api/venues").json()]
    package = client.get("/api/packages").json()[0]
    assert (package["points"], package["price"]) == (50, 200_000)

    body = client.post("/api/purchases", json={"package_id": package["id"], "method": "payme"}).json()
    assert body["status"] == "paid_mock" and body["balance"] == 70
    history = client.get("/api/me/points").json()
    assert history[0]["reason"] == "purchase" and history[0]["delta"] == 50 and history[0]["label"] == "Покупка"
    # купленное не меняет рейтинг и не превращает неподтверждённый отзыв в подтверждённый
    assert [v["score"] for v in client.get("/api/venues").json()] == scores
    venue = venue_by_slug(client, "archovyi-sad")
    review = publish(client, venue, [], geo=False).json()
    assert review["review"]["status"] == "unverified" and review["balance"] == 70

    assert client.post("/api/purchases", json={"package_id": "p999", "method": "click"}).status_code == 404
    assert client.post("/api/purchases", json={"package_id": package["id"], "method": "cash"}).status_code == 422
    assert client.get("/api/me").json()["balance"] == 70


def test_coupon_statuses(client):
    client.post("/api/dev/reset")
    venue = venue_by_slug(client, "archovyi-sad")
    client.post("/api/purchases", json={"package_id": "p50", "method": "card"})
    first = client.post(f"/api/venues/{venue['id']}/coupon").json()
    assert first["coupon"]["status"] == "active" and first["coupon"]["expires_at"] > first["coupon"]["created_at"]
    assert first["balance"] == 40
    again = client.post(f"/api/venues/{venue['id']}/coupon").json()
    assert again["coupon"]["id"] == first["coupon"]["id"] and again["balance"] == 40

    client.post(f"/api/dev/coupons/{first['coupon']['id']}/use")
    assert client.get("/api/me/coupons").json()[0]["status"] == "used"
    renewed = client.post(f"/api/venues/{venue['id']}/coupon").json()  # использованный не выдаётся повторно
    assert renewed["coupon"]["id"] != first["coupon"]["id"] and renewed["balance"] == 10


def test_old_database_gets_new_columns(tmp_path):
    from sqlalchemy import create_engine, inspect, text

    from app import db

    old = create_engine(f"sqlite:///{tmp_path / 'old.db'}")
    with old.begin() as c:
        c.execute(text("CREATE TABLE coupon (id INTEGER PRIMARY KEY, user_id INTEGER, venue_id INTEGER, code VARCHAR, percent INTEGER, created_at DATETIME)"))
    current, db.engine = db.engine, old
    try:
        db.init_db()
        assert {"expires_at", "used_at"} <= {col["name"] for col in inspect(old).get_columns("coupon")}
    finally:
        db.engine = current


def test_venue_fixes_problem_and_score_grows(client):
    client.post("/api/dev/reset")
    venue = venue_by_slug(client, "archovyi-sad")
    assert venue["score"] == 71
    tags = {x["key"]: x for x in client.get(f"/api/business/{venue['id']}").json()["tags"]}
    assert tags["бассейн холодный"]["count"] == 7 and tags["чисто"]["count"] == 12
    assert tags["цена выше заявленной"]["count"] == 4 and tags["бассейн холодный"]["fix"] is None

    shot = client.post(f"/api/dev/demo-shoot/{venue['id']}").json()[0]
    photo = (config.UPLOAD_DIR / shot["url"].removeprefix("/uploads/")).read_bytes()
    send = lambda tag: client.post(f"/api/business/{venue['id']}/fixes", data={"tag": tag}, files={"photo": ("a.jpg", photo, "image/jpeg")})
    assert send("чисто").status_code == 422  # хорошее чинить не нужно
    assert send("бассейн холодный").status_code == 200
    assert send("бассейн холодный").status_code == 409

    pending = client.get(f"/api/venues/{venue['id']}").json()
    assert pending["score"] == 71 and pending["fixed"] == []  # без гостей ничего не меняется
    assert client.post("/api/dev/confirm-fixes").json()["confirmed"] == 1
    after = client.get(f"/api/venues/{venue['id']}").json()
    assert after["score"] == 82
    assert [p["score"] for p in after["score_history"]][-2:] == [71, 82]
    assert after["fixed"] == ["Заведение исправило: бассейн теперь подогревается (подтвердили 3 гостя)"]
    assert after["statuses"]["pool"]["label"] == "С подогревом · 28°"
    assert client.post("/api/dev/confirm-fixes").json()["confirmed"] == 0


@pytest.mark.skipif(not shutil.which("ffmpeg"), reason="нет ffmpeg")
def test_same_photo_twice_is_rejected(client):
    client.post("/api/dev/reset")
    venue = venue_by_slug(client, "archovyi-sad")
    files = shoot_files(client, venue["id"])
    assert publish(client, venue, files).json()["review"]["status"] == "verified"
    rejected = client.get(f"/api/venues/{venue['id']}").json()["rejected_count"]

    body = publish(client, venue, files[:1]).json()
    assert body["review"]["status"] == "unverified" and body["points"]["total"] == 0
    assert {c["key"]: c["state"] for c in body["checks"]}["unique"] == "fail"
    assert client.get(f"/api/venues/{venue['id']}").json()["rejected_count"] == rejected + 1

    twins = [shoot_files(client, venue["id"])[0]] * 2  # один кадр дважды в одном отзыве
    assert publish(client, venue, twins).json()["review"]["status"] == "unverified"
