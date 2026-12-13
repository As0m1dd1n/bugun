"""Правила поинтов и журнал операций. Баланс = сумма операций."""
import threading

from sqlmodel import Session, func, select

from ..models import PointsTx
from .i18n import t

WELCOME = 20
PER_PHOTO, MAX_PHOTOS = 1, 5
TEXT = 2
PER_VIDEO, MAX_VIDEOS = 3, 2
FULL_BONUS = 3
UNLOCK_COST = 5
COUPON_COST = 30

# защищает «проверил баланс → списал» от двойного клика
spend_lock = threading.Lock()


class NotEnoughPoints(Exception):
    def __init__(self, need: int, have: int):
        super().__init__(f"need {need}, have {have}")
        self.need, self.have = need, have


def review_points(status: str, photos: int, videos: int, has_text: bool) -> tuple[int, list[dict], bool]:
    """Возвращает (итог, разбивка, начислена_половина). ✅ — всё, 🟡 — половина, ⚪ — 0."""
    photos, videos = min(photos, MAX_PHOTOS), min(videos, MAX_VIDEOS)
    items: list[dict] = []
    if photos:
        items.append({"label": t("Фото × {n}", n=photos), "points": photos * PER_PHOTO})
    if has_text:
        items.append({"label": t("Текст"), "points": TEXT})
    if videos:
        items.append({"label": t("Видео × {n}", n=videos), "points": videos * PER_VIDEO})
    if photos >= 2 and videos >= 1 and has_text:
        items.append({"label": t("Бонус за полный отзыв"), "points": FULL_BONUS})
    full = sum(i["points"] for i in items)
    if status == "verified":
        return full, items, False
    if status == "partial":
        return full // 2, items, True
    return 0, items, False


def balance(session: Session, user_id: int) -> int:
    return session.exec(select(func.coalesce(func.sum(PointsTx.delta), 0)).where(PointsTx.user_id == user_id)).one()


def add(session: Session, user_id: int, delta: int, reason: str, venue_id: int | None = None) -> None:
    session.add(PointsTx(user_id=user_id, delta=delta, reason=reason, venue_id=venue_id))


def spend(session: Session, user_id: int, amount: int, reason: str, venue_id: int) -> None:
    have = balance(session, user_id)
    if have < amount:
        raise NotEnoughPoints(amount, have)
    add(session, user_id, -amount, reason, venue_id)
