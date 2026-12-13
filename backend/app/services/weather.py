"""Погода для «Статуса сегодня»: Open-Meteo (без ключа) с кэшем на 30 минут.

В режиме demo возвращаются летние значения: сценарий демо — июльская суббота.
Если API недоступен, отдаём те же значения с пометкой fallback — экран не ломается.
"""
import json
import time
import urllib.request
from datetime import date, datetime, timedelta

from ..config import TASHKENT

URL = (
    "https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}"
    "&current=temperature_2m,precipitation,weather_code,wind_speed_10m"
    "&daily=weather_code,temperature_2m_max,precipitation_sum"
    "&wind_speed_unit=ms&timezone=Asia%2FTashkent&forecast_days=8"
)
TTL = 30 * 60
FAIL_TTL = 60  # чтобы без сети каждый экран не ждал таймаут заново
SUMMER = {"Чарвак": 31, "Ходжикент": 31, "Чимган": 26, "Амирсой": 24, "Бельдерсай": 24}

_cache: dict[tuple[float, float], tuple[float, dict | None]] = {}


def target_day(day: str, today: date) -> date:
    weekday = {"sat": 5, "sun": 6}.get(day)
    return today if weekday is None else today + timedelta(days=(weekday - today.weekday()) % 7)


def fetch(lat: float, lon: float) -> dict:
    with urllib.request.urlopen(URL.format(lat=lat, lon=lon), timeout=4) as response:
        return json.load(response)


def _cached(lat: float, lon: float) -> dict | None:
    key = (round(lat, 3), round(lon, 3))
    hit = _cache.get(key)
    if hit and time.monotonic() - hit[0] < (TTL if hit[1] else FAIL_TTL):
        return hit[1]
    try:
        data = fetch(lat, lon)
    except (OSError, ValueError):
        data = None
    _cache[key] = (time.monotonic(), data)
    return data


def _live(data: dict, when: date) -> dict:
    now, daily = data["current"], data["daily"]
    i = daily["time"].index(when.isoformat())
    return {
        "now": {"temp": round(now["temperature_2m"]), "code": now["weather_code"],
                "wind": round(now["wind_speed_10m"]), "precip": now["precipitation"]},
        "day": {"temp": round(daily["temperature_2m_max"][i]), "code": daily["weather_code"][i],
                "precip": daily["precipitation_sum"][i]},
        "water": None,  # измерений воды у нас нет — летнее значение показывать нельзя
    }


def weather(area: str, lat: float, lon: float, water: int | None, day: str, mode: str) -> dict:
    when = target_day(day, datetime.now(TASHKENT).date())
    if mode == "live":
        data = _cached(lat, lon)
        if data:
            try:
                return {"source": "live", **_live(data, when)}
            except (KeyError, ValueError, TypeError, IndexError):
                pass
    temp = SUMMER.get(area, 30)
    return {
        "source": "fallback" if mode == "live" else "demo",
        "now": {"temp": temp, "code": 0, "wind": 2, "precip": 0},
        "day": {"temp": temp, "code": 0, "precip": 0},
        "water": water,
    }
