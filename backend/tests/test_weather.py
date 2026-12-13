from datetime import date

from app.services import weather as w

FAKE = {
    "current": {"temperature_2m": -1.2, "precipitation": 0.0, "weather_code": 3, "wind_speed_10m": 3.7},
    "daily": {"time": [], "temperature_2m_max": [], "weather_code": [], "precipitation_sum": []},
}


def test_target_day():
    sunday = date(2026, 12, 13)
    assert w.target_day("today", sunday) == sunday
    assert w.target_day("sat", sunday) == date(2026, 12, 19)
    assert w.target_day("sun", sunday) == sunday


def test_demo_mode_never_calls_api(monkeypatch):
    monkeypatch.setattr(w, "fetch", lambda *a: (_ for _ in ()).throw(AssertionError("не должен вызываться")))
    out = w.weather("Ходжикент", 41.6, 69.9, 22, "sat", "demo")
    assert (out["source"], out["now"]["temp"], out["water"]) == ("demo", 31, 22)


def test_live_is_cached_and_hides_water(monkeypatch):
    calls = []
    today = w.datetime.now(w.TASHKENT).date()
    days = [today.fromordinal(today.toordinal() + i).isoformat() for i in range(8)]
    data = {"current": FAKE["current"], "daily": {"time": days, "temperature_2m_max": [1.6] * 8,
                                                  "weather_code": [71] * 8, "precipitation_sum": [0.4] * 8}}
    monkeypatch.setattr(w, "fetch", lambda *a: calls.append(a) or data)
    w._cache.clear()
    first = w.weather("Чарвак", 41.1, 70.1, 23, "sat", "live")
    w.weather("Чарвак", 41.1, 70.1, 23, "sun", "live")
    assert first["source"] == "live" and first["now"]["temp"] == -1 and first["day"]["code"] == 71
    assert first["water"] is None and len(calls) == 1


def test_api_down_falls_back(monkeypatch):
    def broken(*_):
        raise OSError("нет сети")

    monkeypatch.setattr(w, "fetch", broken)
    w._cache.clear()
    out = w.weather("Чимган", 41.5, 70.0, None, "today", "live")
    assert out["source"] == "fallback" and out["now"]["temp"] == 26
