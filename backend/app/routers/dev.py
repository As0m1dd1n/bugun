"""Только для DEV_MODE: демо-съёмка и сброс перед питчем."""
import shutil

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session

from .. import config, db, demo_shoot, files, sandbox, seed
from ..auth import current_user
from ..models import Coupon, User, utcnow
from ..services import fixes, points
from ..db import get_session
from ..services.media import new_name
from .venues import get_venue


def dev_only():
    if not config.DEV_MODE:
        raise HTTPException(404, "Not Found")


router = APIRouter(prefix="/api/dev", dependencies=[Depends(dev_only)])


@router.post("/demo-shoot/{venue_id}")
def shoot(venue_id: int, session: Session = Depends(get_session)):
    venue = get_venue(venue_id, session)
    folder = config.UPLOAD_DIR / f"demo-{new_name('')}"
    paths = demo_shoot.shoot(folder, venue.scene, venue.lat, venue.lon)
    files.keep(*(f"{folder.name}/{p.name}" for p in paths))
    return [
        {"name": p.name, "kind": "video" if p.suffix == ".mp4" else "photo", "url": f"/uploads/{folder.name}/{p.name}"}
        for p in paths
    ]


@router.post("/grant")
def grant(user: User = Depends(current_user), session: Session = Depends(get_session)):
    points.add(session, user.id, 30, "dev")
    session.commit()
    return {"balance": points.balance(session, user.id)}


@router.post("/coupons/{coupon_id}/use")
def use_coupon(coupon_id: int, user: User = Depends(current_user), session: Session = Depends(get_session)):
    """Демо «погасили на ресепшене»."""
    coupon = session.get(Coupon, coupon_id)
    if not coupon or coupon.user_id != user.id:
        raise HTTPException(404, "Not Found")
    coupon.used_at = coupon.used_at or utcnow()
    session.commit()
    return {"ok": True}


@router.post("/confirm-fixes")
def confirm_fixes(session: Session = Depends(get_session)):
    return {"confirmed": fixes.confirm_pending(session)}


@router.post("/reset")
def reset(session: Session = Depends(get_session)):
    session.close()
    if config.PUBLIC_DEMO:
        sandbox.drop(db.sandbox_id.get())  # только своя копия
    else:
        shutil.rmtree(config.UPLOAD_DIR, ignore_errors=True)
        seed.reset()
    return {"ok": True}
