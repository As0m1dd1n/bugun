"""Петля «заведение исправило → гости подтвердили → Trust Score вырос»."""
import re
from datetime import timedelta

from sqlmodel import Session, select

from .. import config
from ..models import Fix, Review, User, Venue, utcnow
from .i18n import t

# Насколько подтверждённое исправление поднимает составляющие Score
BOOST = {"gap_match": 18, "visits_score": 8, "price_score": 8}
CONFIRMATIONS = 3

REVIEWS = {
    "бассейн холодный": [
        "Были после ремонта: бассейн теперь подогревается, дети плавали хоть весь день.",
        "Вода в бассейне тёплая, как на новом фото заведения. Подогрев действительно поставили.",
        "Проверили сами: бассейн тёплый, малышу было комфортно. Приедем ещё.",
    ],
}
GENERIC = [
    "Были на этой неделе: то, на что жаловались раньше, действительно исправили.",
    "Проверили на месте — всё как на фото заведения, замечание устранено.",
    "Приезжали повторно, изменения заметны. Спасибо, что прислушались к гостям.",
]
FIXED_TEXT = {"бассейн холодный": "бассейн теперь подогревается"}


def mentions(tag: str, texts: list[str]) -> int:
    patterns = config.TAG_KEYWORDS.get(tag, [])
    return sum(1 for text in texts if any(re.search(p, text.lower()) for p in patterns))


def line(fix: Fix) -> str:
    what = t(FIXED_TEXT[fix.tag]) if fix.tag in FIXED_TEXT else t("замечание «{x}» снято", x=t(fix.tag))
    return t("Заведение исправило: {what} (подтвердили {n} гостя)", what=what, n=fix.confirmations)


def confirm_pending(session: Session) -> int:
    """Демо: три гостя подтверждают каждое исправление, ждущее проверки."""
    from .score import parts, trust_score

    pending = session.exec(select(Fix).where(Fix.status == "pending")).all()
    for fix in pending:
        venue = session.get(Venue, fix.venue_id)
        score_of = lambda: trust_score(parts(venue.gap_match, venue.visits_score, venue.price_score, venue.last_check_at, utcnow()))
        before = score_of()
        guests = session.exec(select(User).where(User.tg_id.startswith("seed-")).order_by(User.id).limit(CONFIRMATIONS)).all()
        for i, text in enumerate(REVIEWS.get(fix.tag, GENERIC)):
            session.add(Review(venue_id=venue.id, user_id=guests[i].id, author=guests[i].name, text=text,
                               status="verified", is_seed=True, created_at=utcnow() - timedelta(minutes=3 * i)))
        for name, delta in BOOST.items():
            setattr(venue, name, min(100, getattr(venue, name) + delta))
        venue.checks_count += CONFIRMATIONS
        venue.last_check_at = utcnow()

        data = dict(venue.data)  # новый словарь, чтобы SQLAlchemy заметил изменение JSON
        history = [dict(p) for p in data["score_history"]]
        if history[-1]["label"] != "Сейчас":
            history = history[1:] + [{"label": "Сейчас", "score": 0}]
            history[-2]["score"] = before
        history[-1]["score"] = score_of()
        data["score_history"] = history
        if fix.tag == "бассейн холодный":
            data["statuses"] = {**data["statuses"], "pool": {"state": "good", "label": "С подогревом · 28°"},
                                "water": {"state": "good", "label": "Тёплая"}}
            data["water_temp"] = 28
        venue.data = data

        fix.status, fix.confirmations = "confirmed", CONFIRMATIONS
    session.commit()
    return len(pending)
