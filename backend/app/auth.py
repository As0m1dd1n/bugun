"""Telegram initData (если задан BOT_TOKEN), иначе dev-пользователь. Паролей нет."""
import hashlib
import hmac
import json
import time
from urllib.parse import parse_qsl

from fastapi import Depends, Header, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlmodel import Session, select

from . import config
from .db import get_session
from .models import User
from .services import points
from .services.i18n import t

MAX_AGE_SECONDS = 24 * 3600


def validate_init_data(init_data: str, bot_token: str) -> dict | None:
    """https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app"""
    fields = dict(parse_qsl(init_data, keep_blank_values=True))
    received = fields.pop("hash", None)
    if not received:
        return None
    check = "\n".join(f"{k}={fields[k]}" for k in sorted(fields))
    secret = hmac.new(b"WebAppData", bot_token.encode(), hashlib.sha256).digest()
    if not hmac.compare_digest(hmac.new(secret, check.encode(), hashlib.sha256).hexdigest(), received):
        return None
    try:
        if time.time() - int(fields.get("auth_date", 0)) > MAX_AGE_SECONDS:
            return None
        return json.loads(fields["user"])
    except (KeyError, ValueError):
        return None


def get_or_create(session: Session, tg_id: str, name: str) -> User:
    with points.spend_lock:  # параллельные первые запросы не должны дать два «+20»
        user = session.exec(select(User).where(User.tg_id == tg_id)).first()
        if user:
            return user
        user = User(tg_id=tg_id, name=name)
        session.add(user)
        try:
            session.flush()
        except IntegrityError:  # другая копия сервера создала его раньше: замок выше действует в одном процессе
            session.rollback()
            return session.exec(select(User).where(User.tg_id == tg_id)).one()
        points.add(session, user.id, points.WELCOME, "welcome")
        session.commit()
        session.refresh(user)
        return user


def current_user(
    x_telegram_init_data: str = Header(default=""),
    session: Session = Depends(get_session),
) -> User:
    if x_telegram_init_data and config.BOT_TOKEN:
        tg_user = validate_init_data(x_telegram_init_data, config.BOT_TOKEN)
        if not tg_user:
            raise HTTPException(401, t("Не удалось проверить вход через Telegram. Откройте приложение заново."))
        return get_or_create(session, str(tg_user["id"]), tg_user.get("first_name") or "Гость")
    if not config.DEV_MODE:
        raise HTTPException(401, t("Откройте приложение из Telegram."))
    return get_or_create(session, "dev", "Нодира")
