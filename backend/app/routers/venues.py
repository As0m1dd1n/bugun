import secrets
from datetime import timedelta

import shutil
import tempfile
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlmodel import Session, select

from .. import config
from ..auth import current_user
from ..db import get_session
from ..models import Coupon, Fix, Unlock, User, Venue, iso, utcnow
from ..serializers import VenueContext
from ..services import media as media_service
from ..services import points, weather
from ..services.i18n import t

router = APIRouter(prefix="/api")


def get_venue(venue_id: int, session: Session) -> Venue:
    venue = session.get(Venue, venue_id)
    if not venue:
        raise HTTPException(404, t("Такого места нет"))
    return venue


def not_enough(e: points.NotEnoughPoints) -> HTTPException:
    return HTTPException(402, {"code": "not_enough_points", "need": e.need, "have": e.have, "message": t("Не хватает поинтов")})


def coupon_status(c: Coupon) -> str:
    if c.used_at:
        return "used"
    return "expired" if utcnow() > expires(c) else "active"


def expires(c: Coupon):
    return c.expires_at or c.created_at + timedelta(days=config.COUPON_DAYS)


def coupon_json(c: Coupon, venue: Venue) -> dict:
    return {"id": c.id, "code": c.code, "venue_id": venue.id, "venue_name": t(venue.name), "percent": c.percent,
            "created_at": iso(c.created_at), "expires_at": iso(expires(c)), "status": coupon_status(c)}


@router.get("/venues")
def list_venues(user: User = Depends(current_user), session: Session = Depends(get_session)):
    items = [VenueContext(session, v, user).summary() for v in session.exec(select(Venue)).all()]
    return sorted(items, key=lambda x: -x["score"])


@router.get("/venues/{venue_id}")
def venue_detail(venue_id: int, user: User = Depends(current_user), session: Session = Depends(get_session)):
    return VenueContext(session, get_venue(venue_id, session), user).detail()


@router.get("/venues/{venue_id}/weather")
def venue_weather(venue_id: int, day: str = "today", mode: str = "demo", session: Session = Depends(get_session)):
    v = get_venue(venue_id, session)
    return weather.weather(v.area, v.lat, v.lon, v.data.get("water_temp"), day, mode)


@router.post("/venues/{venue_id}/unlock")
def unlock(venue_id: int, user: User = Depends(current_user), session: Session = Depends(get_session)):
    get_venue(venue_id, session)
    with points.spend_lock:
        if not session.get(Unlock, (user.id, venue_id)):
            try:
                points.spend(session, user.id, points.UNLOCK_COST, "unlock", venue_id)
            except points.NotEnoughPoints as e:
                raise not_enough(e)
            session.add(Unlock(user_id=user.id, venue_id=venue_id))
            session.commit()
    return {"balance": points.balance(session, user.id)}


@router.post("/venues/{venue_id}/coupon")
def buy_coupon(venue_id: int, user: User = Depends(current_user), session: Session = Depends(get_session)):
    venue = get_venue(venue_id, session)
    with points.spend_lock:
        mine = session.exec(select(Coupon).where(Coupon.user_id == user.id, Coupon.venue_id == venue_id)).all()
        coupon = next((c for c in mine if coupon_status(c) == "active"), None)  # пока действует, второй раз не списываем
        if not coupon:
            try:
                points.spend(session, user.id, points.COUPON_COST, "coupon", venue_id)
            except points.NotEnoughPoints as e:
                raise not_enough(e)
            coupon = Coupon(user_id=user.id, venue_id=venue_id, code=f"BGN-{secrets.token_hex(3).upper()}",
                            expires_at=utcnow() + timedelta(days=config.COUPON_DAYS))
            session.add(coupon)
            session.commit()
            session.refresh(coupon)
    return {"coupon": coupon_json(coupon, venue), "balance": points.balance(session, user.id)}


@router.get("/business/{venue_id}")
def business(venue_id: int, user: User = Depends(current_user), session: Session = Depends(get_session)):
    """Демо-кабинет заведения: в продакшене здесь нужна отдельная роль и проверка владельца."""
    return VenueContext(session, get_venue(venue_id, session), user, see_all=True).detail()


@router.post("/business/{venue_id}/fixes")
def report_fix(venue_id: int, tag: str = Form(), photo: UploadFile = File(), session: Session = Depends(get_session)):
    """«Исправлено» с фото. Без роли владельца это доступно только в DEV_MODE."""
    if not config.DEV_MODE:
        raise HTTPException(404, "Not Found")
    venue = get_venue(venue_id, session)
    if not any(x["label"] == tag and x["tone"] != "good" for x in venue.data["tags"]):
        raise HTTPException(422, t("Такого замечания нет"))
    if session.exec(select(Fix).where(Fix.venue_id == venue_id, Fix.tag == tag)).first():
        raise HTTPException(409, t("Это замечание уже отмечено"))
    with tempfile.TemporaryDirectory() as tmp:
        path = Path(tmp) / "fix"
        with path.open("wb") as out:
            shutil.copyfileobj(photo.file, out)
        if path.stat().st_size > config.MAX_PHOTO_MB * 1024 * 1024:
            raise HTTPException(422, t("Файл «{name}» больше {mb} МБ", name=photo.filename, mb=config.MAX_PHOTO_MB))
        try:
            file, _ = media_service.store_photo(path)
        except Exception:
            raise HTTPException(422, t("Не получилось открыть фото «{name}». Подойдут JPG, PNG, WebP.", name=photo.filename))
    session.add(Fix(venue_id=venue_id, tag=tag, photo=file))
    session.commit()
    return {"ok": True}
