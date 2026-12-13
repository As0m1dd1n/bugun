import shutil
from datetime import datetime, timedelta, timezone

import pytest
from PIL import Image

from app import demo_shoot
from app.services.verification import MediaMeta, haversine_m, probe_video, read_photo_meta, verify, video_meta_from_probe

VENUE = (41.6686, 70.0205)
NEAR = (41.6688, 70.0206)
FAR = (41.3111, 69.2797)  # Ташкент
NOW = datetime(2027, 7, 10, 12, 0, tzinfo=timezone.utc)


def photo(source="camera", gps=NEAR, age_h=1, device="samsung Galaxy S24"):
    taken = None if age_h is None else NOW - timedelta(hours=age_h)
    return MediaMeta("photo", source, gps, taken, device)


def run(items, geo=NEAR):
    return verify(items, geo, VENUE, 500, NOW)


def states(result):
    return {c.key: c.state for c in result.checks}


def test_haversine():
    assert haversine_m(*VENUE, *VENUE) == 0
    assert 39_000 < haversine_m(*VENUE, *FAR) < 75_000


def test_verified_with_gps_time_and_device():
    result = run([photo()])
    assert result.status == "verified"
    assert states(result) == {"place": "ok", "time": "ok", "device": "ok"}


def test_verified_when_phone_stripped_gps():
    assert run([photo(gps=None)]).status == "verified"


@pytest.mark.parametrize("items", [
    [],
    [photo(source="gallery")],
    [photo(age_h=None)],
    [photo(age_h=72)],
    [photo(), photo(age_h=72)],
    [photo(age_h=-5)],
])
def test_partial_when_on_site_but_freshness_unproven(items):
    assert run(items).status == "partial"


@pytest.mark.parametrize("geo", [None, FAR])
def test_unverified_without_device_on_site(geo):
    result = run([photo()], geo=geo)
    assert result.status == "unverified"
    assert states(result)["place"] == "fail"


def test_unverified_when_photo_gps_is_elsewhere():
    assert run([photo(), photo(gps=FAR)]).status == "unverified"


def test_radius_is_per_venue():
    geo = (VENUE[0] + 0.0063, VENUE[1])  # ~700 м
    assert verify([photo(gps=None)], geo, VENUE, 500, NOW).status == "unverified"
    assert verify([photo(gps=None)], geo, VENUE, 1000, NOW).status == "verified"


def test_demo_photo_exif_roundtrip(tmp_path):
    paths = demo_shoot.shoot(tmp_path, "lake", *VENUE, photos=1, video=False)
    meta = read_photo_meta(paths[0], "demo")
    assert haversine_m(*meta.gps, *VENUE) < 100
    age = datetime.now(timezone.utc) - meta.taken_at
    assert timedelta(minutes=55) < age < timedelta(minutes=65)
    assert "Galaxy" in meta.device


def test_photo_without_exif(tmp_path):
    Image.new("RGB", (10, 10)).save(tmp_path / "a.jpg")
    meta = read_photo_meta(tmp_path / "a.jpg", "camera")
    assert (meta.gps, meta.taken_at, meta.device) == (None, None, None)


@pytest.mark.skipif(not shutil.which("ffmpeg"), reason="нет ffmpeg")
def test_video_metadata(tmp_path):
    taken = datetime.now(timezone.utc) - timedelta(hours=1)
    path = tmp_path / "v.mp4"
    assert demo_shoot.write_video(path, Image.new("RGB", (1200, 900), "teal"), *VENUE, taken)
    meta = video_meta_from_probe(probe_video(path), "demo")
    assert haversine_m(*meta.gps, *VENUE) < 50
    assert abs((meta.taken_at - taken).total_seconds()) < 2
