"""Открытое демо: у каждого посетителя своя копия базы.

Незнакомые люди не видят чужие отзывы и фото, а «Сбросить демо» не трогает соседей.
Копия делается из основной базы, запросы посетителей её не меняют.
SQLite: копия файла. PostgreSQL: отдельная схема в той же базе.
"""
import re
import shutil
import threading

from sqlalchemy import text
from sqlalchemy.engine import Engine
from sqlalchemy.pool import NullPool
from sqlalchemy.schema import CreateSchema
from sqlmodel import Session, SQLModel, create_engine, select

from . import config, db
from .models import Fix, Media
from .seed import refresh_seed_times

ID = re.compile(r"[a-f0-9]{32}")
ANONYMOUS = "0" * 32

_engines: dict[str, Engine] = {}
_lock = threading.RLock()


def clean_id(value: str) -> str:
    """id приходит от браузера и попадает в имя файла или схемы, поэтому только 32 hex-символа."""
    return value if ID.fullmatch(value) else ANONYMOUS


def _postgres() -> bool:
    return db.engine.dialect.name == "postgresql"


def engine_for(key: str) -> Engine:
    with _lock:
        return _schema_engine(key) if _postgres() else _file_engine(key)


def drop(key: str) -> None:
    """Удаляет копию посетителя вместе с тем, что он загрузил. Следующий запрос создаст новую."""
    with _lock:
        if _postgres():
            _drop_schema(key)
        else:
            _drop_file(key)


def _refresh(engine: Engine) -> None:
    with Session(engine) as session:
        refresh_seed_times(session)


# ---------- PostgreSQL


def prepare() -> None:
    with db.engine.begin() as c:
        c.execute(text("CREATE TABLE IF NOT EXISTS public.visitor (id text PRIMARY KEY, created timestamptz NOT NULL DEFAULT now())"))


def _exists(key: str) -> bool:
    with db.engine.connect() as c:
        return c.execute(text("SELECT 1 FROM public.visitor WHERE id = :k"), {"k": key}).first() is not None


def _schema_engine(key: str) -> Engine:
    schema = f"v_{key}"
    engine = db.engine.execution_options(schema_translate_map={None: schema})
    if _exists(key):
        if key not in _engines:
            _refresh(engine)
            _engines[key] = engine
        return engine

    _make_schema_room()
    with db.engine.begin() as c:
        # два одновременных первых запроса не должны создавать копию дважды
        c.execute(text("SELECT pg_advisory_xact_lock(hashtext(:s))"), {"s": schema})
        if c.execute(text("SELECT 1 FROM public.visitor WHERE id = :k"), {"k": key}).first() is None:
            c.execute(CreateSchema(schema))
            SQLModel.metadata.create_all(c.execution_options(schema_translate_map={None: schema}))
            for table in SQLModel.metadata.sorted_tables:  # порядок учитывает внешние ключи
                name, columns = f'"{table.name}"', ", ".join(f'"{col.name}"' for col in table.columns)
                c.exec_driver_sql(f'INSERT INTO "{schema}".{name} ({columns}) SELECT {columns} FROM public.{name}')
                if "id" in table.columns:
                    c.exec_driver_sql(
                        f"""SELECT setval(pg_get_serial_sequence('"{schema}".{name}', 'id'), """
                        f"""coalesce(max(id), 1), max(id) IS NOT NULL) FROM "{schema}".{name}"""
                    )
            c.execute(text("INSERT INTO public.visitor (id) VALUES (:k)"), {"k": key})
    _refresh(engine)
    _engines[key] = engine
    return engine


def _drop_schema(key: str) -> None:
    _engines.pop(key, None)
    with db.engine.begin() as c:
        c.exec_driver_sql(f'DROP SCHEMA IF EXISTS "v_{clean_id(key)}" CASCADE')
        c.execute(text("DELETE FROM public.visitor WHERE id = :k"), {"k": key})
        if c.execute(text("SELECT to_regclass('public.stored_file')")).scalar():
            c.execute(text("DELETE FROM public.stored_file WHERE visitor = :k"), {"k": key})


def _make_schema_room() -> None:
    with db.engine.connect() as c:
        ids = c.execute(text("SELECT id FROM public.visitor ORDER BY created")).scalars().all()
    for key in ids[: max(0, len(ids) - config.MAX_SANDBOXES + 1)]:
        _drop_schema(key)


# ---------- SQLite


def _path(key: str):
    return config.SANDBOX_DIR / f"{key}.db"


def _open(path) -> Engine:
    return create_engine(f"sqlite:///{path}", connect_args={"check_same_thread": False}, poolclass=NullPool)


def _file_engine(key: str) -> Engine:
    path = _path(key)
    if key not in _engines or not path.exists():
        if not path.exists():
            _make_file_room()
            shutil.copyfile(db.engine.url.database, path)
        _engines[key] = _open(path)
        _refresh(_engines[key])
    path.touch()  # по времени файла видно, кто давно не заходил
    return _engines[key]


def _files(engine: Engine) -> set[str]:
    with Session(engine) as session:
        names = set(session.exec(select(Fix.photo)).all())
        for media in session.exec(select(Media)).all():
            names |= {media.file, media.preview, media.poster}
    return names - {None}


def _drop_file(key: str) -> None:
    path = _path(key)
    if not path.exists():
        return
    engine = _engines.pop(key, None) or _open(path)
    for name in _files(engine) - _files(db.engine):
        (config.UPLOAD_DIR / name).unlink(missing_ok=True)
    path.unlink()


def _make_file_room() -> None:
    config.SANDBOX_DIR.mkdir(parents=True, exist_ok=True)
    oldest = sorted(config.SANDBOX_DIR.glob("*.db"), key=lambda p: p.stat().st_mtime)
    for path in oldest[: max(0, len(oldest) - config.MAX_SANDBOXES + 1)]:
        _drop_file(path.stem)
