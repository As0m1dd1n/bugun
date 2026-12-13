from fastapi import APIRouter, Depends
from sqlmodel import Session, select

from .. import config
from ..auth import current_user
from ..db import get_session
from ..models import Coupon, PointsTx, Review, User, Venue, iso
from ..services import points
from ..services.i18n import t
from .venues import coupon_json

router = APIRouter(prefix="/api/me")

LABELS = {"welcome": "Регистрация", "review": "За отзыв", "purchase": "Покупка", "unlock": "Открыты свежие фото", "coupon": "Купон на скидку 10%", "dev": "Dev: тестовые поинты"}


@router.get("")
def me(user: User = Depends(current_user), session: Session = Depends(get_session)):
    mine = session.exec(select(Review.id).where(Review.user_id == user.id, Review.status != "unverified")).all()
    return {"id": user.id, "name": t(user.name), "balance": points.balance(session, user.id), "dev_mode": config.DEV_MODE,
            "helped_families": len(mine) * config.FAMILIES_PER_REVIEW}


@router.get("/points")
def history(user: User = Depends(current_user), session: Session = Depends(get_session)):
    rows = session.exec(
        select(PointsTx, Venue.name)
        .join(Venue, Venue.id == PointsTx.venue_id, isouter=True)
        .where(PointsTx.user_id == user.id)
        .order_by(PointsTx.id.desc())
    ).all()
    return [
        {"id": tx.id, "delta": tx.delta, "reason": tx.reason, "label": t(LABELS.get(tx.reason, tx.reason)), "venue_name": t(name) if name else None, "created_at": iso(tx.created_at)}
        for tx, name in rows
    ]


@router.get("/coupons")
def coupons(user: User = Depends(current_user), session: Session = Depends(get_session)):
    rows = session.exec(
        select(Coupon, Venue).join(Venue, Venue.id == Coupon.venue_id).where(Coupon.user_id == user.id).order_by(Coupon.id.desc())
    ).all()
    return [coupon_json(c, v) for c, v in rows]
