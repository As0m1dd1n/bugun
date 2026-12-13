"""Проверка визита: EXIF/метаданные файлов + геолокация устройства. Без БД и HTTP."""
import json
import math
import re
import shutil
import subprocess
from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from pathlib import Path

from PIL import Image

from ..config import EXIF_MAX_AGE_HOURS, TASHKENT
from .i18n import t

CLOCK_SKEW = timedelta(minutes=10)
TRUSTED_SOURCES = {"camera", "demo"}


@dataclass
class MediaMeta:
    kind: str  # photo | video
    source: str  # camera | gallery | demo
    gps: tuple[float, float] | None = None
    taken_at: datetime | None = None  # с часовым поясом
    device: str | None = None


@dataclass
class Check:
    key: str  # place | time | device
    state: str  # ok | warn | fail
    title: str
    detail: str


@dataclass
class Result:
    status: str  # verified | partial | unverified
    checks: list[Check] = field(default_factory=list)
    distance_m: int | None = None


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6_371_000
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = math.radians(lat2 - lat1), math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def _degrees(value, ref: str) -> float:
    d, m, s = (float(x) for x in value)
    sign = -1 if ref in ("S", "W") else 1
    return sign * (d + m / 60 + s / 3600)


def read_photo_meta(path: Path, source: str) -> MediaMeta:
    meta = MediaMeta("photo", source)
    with Image.open(path) as img:
        exif = img.getexif()
        sub = exif.get_ifd(0x8769)
        gps = exif.get_ifd(0x8825)

    try:
        if gps.get(2) and gps.get(4):
            lat = _degrees(gps[2], str(gps.get(1, "N")))
            lon = _degrees(gps[4], str(gps.get(3, "E")))
            if (lat, lon) != (0.0, 0.0) and math.isfinite(lat) and math.isfinite(lon):
                meta.gps = (lat, lon)
    except (ValueError, TypeError, ZeroDivisionError):
        pass

    raw = sub.get(36867) or sub.get(36868)  # DateTimeOriginal / Digitized
    if raw:
        try:
            naive = datetime.strptime(str(raw).strip("\x00 "), "%Y:%m:%d %H:%M:%S")
            meta.taken_at = naive.replace(tzinfo=_offset(sub.get(36881)))
        except ValueError:
            pass

    device = " ".join(str(x).strip("\x00 ") for x in (exif.get(271), exif.get(272)) if x)
    meta.device = device or None
    return meta


def _offset(raw) -> timezone:
    """OffsetTimeOriginal вида +05:00; без него считаем, что камера в Ташкенте."""
    m = re.match(r"([+-])(\d\d):(\d\d)", str(raw or ""))
    if not m:
        return TASHKENT
    delta = timedelta(hours=int(m[2]), minutes=int(m[3]))
    return timezone(-delta if m[1] == "-" else delta)


def probe_video(path: Path) -> dict | None:
    if not shutil.which("ffprobe"):
        return None
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", str(path)],
        capture_output=True, text=True, timeout=30,
    )
    if out.returncode != 0:
        return None
    data = json.loads(out.stdout)
    return data if any(s.get("codec_type") == "video" for s in data.get("streams", [])) else None


def video_meta_from_probe(probe: dict | None, source: str) -> MediaMeta:
    meta = MediaMeta("video", source)
    if not probe:
        return meta
    tags = {k.lower(): v for k, v in probe.get("format", {}).get("tags", {}).items()}
    loc = tags.get("location") or tags.get("com.apple.quicktime.location.iso6709") or tags.get("location-eng")
    if loc:
        m = re.match(r"([+-]\d+(?:\.\d+)?)([+-]\d+(?:\.\d+)?)", loc)
        if m and (float(m[1]), float(m[2])) != (0.0, 0.0):
            meta.gps = (float(m[1]), float(m[2]))
    created = tags.get("com.apple.quicktime.creationdate") or tags.get("creation_time")
    if created:
        try:
            dt = datetime.fromisoformat(created.replace("Z", "+00:00"))
            meta.taken_at = dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
        except ValueError:
            pass
    meta.device = tags.get("com.apple.quicktime.model") or tags.get("com.android.model")
    return meta


def _meters(m: float) -> str:
    return t("{n} м", n=round(m)) if m < 1000 else t("{n} км", n=f"{m / 1000:.1f}".replace(".", ","))


def _ago(delta: timedelta) -> str:
    minutes = max(0, int(delta.total_seconds() // 60))
    if minutes < 60:
        return t("{n} мин назад", n=minutes)
    hours = round(minutes / 60)
    return t("{n} ч назад", n=hours) if hours < 48 else t("{n} дн назад", n=hours // 24)


def verify(
    items: list[MediaMeta],
    device_geo: tuple[float, float] | None,
    venue: tuple[float, float],
    radius_m: int,
    now: datetime,
) -> Result:
    """
    ✅ verified  — устройство в зоне, есть свежий файл с камеры, нет ни GPS вне зоны, ни старых файлов
                   (GPS в EXIF может отсутствовать: телефоны часто вырезают его при веб-съёмке)
    🟡 partial   — устройство в зоне, но свежесть съёмки не подтверждена
    ⚪ unverified — устройство вне зоны / геолокация не передана / GPS файла вне зоны
    """
    device_dist = haversine_m(*device_geo, *venue) if device_geo else None
    device_in = device_dist is not None and device_dist <= radius_m

    gps_dists = [haversine_m(*m.gps, *venue) for m in items if m.gps]
    gps_out = [d for d in gps_dists if d > radius_m]

    trusted = [m for m in items if m.source in TRUSTED_SOURCES]
    max_age = timedelta(hours=EXIF_MAX_AGE_HOURS)
    ages = [(m, now - m.taken_at) for m in items if m.taken_at]
    stale = [age for _, age in ages if age > max_age or age < -CLOCK_SKEW]
    fresh = [age for m, age in ages if m.source in TRUSTED_SOURCES and -CLOCK_SKEW <= age <= max_age]

    if gps_out or not device_in:
        status = "unverified"
    elif fresh and not stale:
        status = "verified"
    else:
        status = "partial"

    # 📍 Место
    if gps_out:
        place = Check("place", "fail", t("Место"), t("GPS в файле — в {dist} от этого места", dist=_meters(max(gps_out))))
    elif device_dist is None:
        place = Check("place", "fail", t("Место"), t("Геолокация телефона не передана"))
    elif not device_in:
        place = Check("place", "fail", t("Место"), t("Вы в {dist} от места (радиус {radius} м)", dist=_meters(device_dist), radius=radius_m))
    else:
        extra = t("GPS в фото — в {dist}", dist=_meters(min(gps_dists))) if gps_dists else t("в файлах нет GPS, проверили по телефону")
        place = Check("place", "ok", t("Место"), t("Вы в {dist} от точки · {extra}", dist=_meters(device_dist), extra=extra))

    # 🕐 Время
    if stale:
        time_check = Check("time", "fail", t("Время съёмки"), t("Есть файл старше {n} часов или с неверной датой", n=EXIF_MAX_AGE_HOURS))
    elif fresh:
        time_check = Check("time", "ok", t("Время съёмки"), t("Снято {ago}", ago=_ago(min(fresh))))
    elif not items:
        time_check = Check("time", "warn", t("Время съёмки"), t("Без фото и видео время не проверить"))
    elif not trusted:
        time_check = Check("time", "warn", t("Время съёмки"), t("Файлы не с камеры"))
    else:
        time_check = Check("time", "warn", t("Время съёмки"), t("В файлах нет времени съёмки"))

    # 📱 Устройство
    model = next((m.device for m in trusted if m.device), None)
    if model:
        device = Check("device", "ok", t("Устройство"), model)
    elif trusted:
        device = Check("device", "warn", t("Устройство"), t("Снято камерой, модель не указана"))
    else:
        device = Check("device", "warn", t("Устройство"), t("Нет снимков с камеры"))

    nearest = device_dist if device_dist is not None else (min(gps_dists) if gps_dists else None)
    return Result(status, [place, time_check, device], None if nearest is None else round(nearest))


def extra_checks(items: list[MediaMeta], duplicate: bool) -> list[Check]:
    """Антифейк-пункты на экране результата. Дубликат снимает подтверждение (см. роутер отзывов)."""
    if duplicate:
        unique = Check("unique", "fail", t("Не дубликат"), t("Такое фото уже загружали в Bugun"))
    elif any(m.kind == "photo" for m in items):
        unique = Check("unique", "ok", t("Не дубликат"), t("Таких снимков в Bugun ещё не было"))
    else:
        unique = Check("unique", "warn", t("Не дубликат"), t("Нет фото для проверки"))

    title = t("Снято камерой приложения")
    if not items:
        camera = Check("camera", "warn", title, t("Нет снимков с камеры"))
    elif all(m.source in TRUSTED_SOURCES for m in items):
        demo = any(m.source == "demo" for m in items)
        camera = Check("camera", "ok", title, t("Демо-съёмка вместо камеры") if demo else t("Все файлы — с камеры"))
    else:
        camera = Check("camera", "warn", title, t("Есть файлы из галереи"))
    return [unique, camera]
