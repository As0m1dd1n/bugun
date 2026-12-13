"""Покупка поинтов. Оплата — мок: деньги не списываются, в продакшене начислять только по ответу провайдера."""
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlmodel import Session

from .. import config
from ..auth import current_user
from ..db import get_session
from ..models import Purchase, User
from ..services import points
from ..services.i18n import t

router = APIRouter(prefix="/api")


class PurchaseIn(BaseModel):
    package_id: str
    method: Literal["payme", "click", "card"]


@router.get("/packages")
def packages():
    return config.POINT_PACKAGES


@router.post("/purchases")
def buy(body: PurchaseIn, user: User = Depends(current_user), session: Session = Depends(get_session)):
    pack = next((p for p in config.POINT_PACKAGES if p["id"] == body.package_id), None)
    if not pack:
        raise HTTPException(404, t("Такого пакета нет"))
    purchase = Purchase(user_id=user.id, package_id=pack["id"], points=pack["points"], price=pack["price"], method=body.method)
    session.add(purchase)
    points.add(session, user.id, pack["points"], "purchase")
    session.commit()
    session.refresh(purchase)
    return {"id": purchase.id, "status": purchase.status, "points": purchase.points, "balance": points.balance(session, user.id)}
