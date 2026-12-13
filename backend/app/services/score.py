"""Trust Score 0–100: Reality Gap 40%, подтверждённые визиты 30%, честный чек 20%, свежесть 10%."""
from datetime import datetime

HALF_LIFE_DAYS = 30
WEIGHTS = {"gap": 0.4, "visits": 0.3, "price": 0.2, "freshness": 0.1}


def freshness(last_check_at: datetime, now: datetime) -> float:
    age_days = max(0.0, (now - last_check_at).total_seconds() / 86400)
    return 100 * 0.5 ** (age_days / HALF_LIFE_DAYS)


def parts(gap: int, visits: int, price: int, last_check_at: datetime, now: datetime) -> dict:
    return {"gap": gap, "visits": visits, "price": price, "freshness": round(freshness(last_check_at, now))}


def trust_score(p: dict) -> int:
    return round(sum(p[k] * w for k, w in WEIGHTS.items()))
