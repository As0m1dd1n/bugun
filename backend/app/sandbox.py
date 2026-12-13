"""Открытое демо: у каждого посетителя своя копия базы.

Незнакомые люди не видят чужие отзывы и фото, а «Сбросить демо» не трогает соседей.
Копия делается из основной базы: она заполняется при сборке и запросами не меняется.
"""
import re
import shutil
import threading

from sqlalchemy.engine import Engine
from sqlalchemy.pool import NullPool
from sqlmodel import Session, create_engine, select

from . import config, db
from .models import Fix, Media
from .seed import refresh_seed_times

ID = re.compile(r"[a-f0-9]{32}")
ANONYMOUS = "0" * 32

_engines: dict[str, Engine] = {}
_lock = threading.RLock()


def clean_id(value: str) -> str:
    """id приходит от браузера и попадает в имя файла, поэтому только 32 hex-символа."""
    return value if ID.fullmatch(value) else ANONYMOUS


def _path(key: str):
    return config.SANDBOX_DIR / f"{key}.db"


def _open(path) -> Engine:
    return create_engine(f"sqlite:///{path}", connect_args={"check_same_thread": False}, poolclass=NullPool)


def engine_for(key: str) -> Engine:
    with _lock:
        path = _path(key)
        if key not in _engines or not path.exists():
            if not path.exists():
                _make_room()
                shutil.copyfile(db.engine.url.database, path)
            _engines[key] = _open(path)
            with Session(_engines[key]) as session:
                refresh_seed_times(session)
        path.touch()  # по времени файла видно, кто давно не заходил
        return _engines[key]


def _files(engine: Engine) -> set[str]:
    with Session(engine) as session:
        names = set(session.exec(select(Fix.photo)).all())
        for media in session.exec(select(Media)).all():
            names |= {media.file, media.preview, media.poster}
    return names - {None}


def drop(key: str) -> None:
    """Удаляет копию посетителя вместе с тем, что он загрузил. Следующий запрос создаст новую."""
    with _lock:
        path = _path(key)
        if not path.exists():
            return
        engine = _engines.pop(key, None) or _open(path)
        for name in _files(engine) - _files(db.engine):
            (config.UPLOAD_DIR / name).unlink(missing_ok=True)
        path.unlink()


def _make_room() -> None:
    config.SANDBOX_DIR.mkdir(parents=True, exist_ok=True)
    oldest = sorted(config.SANDBOX_DIR.glob("*.db"), key=lambda p: p.stat().st_mtime)
    for path in oldest[: max(0, len(oldest) - config.MAX_SANDBOXES + 1)]:
        drop(path.stem)
