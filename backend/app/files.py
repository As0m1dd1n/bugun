"""Общее хранилище файлов для открытого демо на serverless-хостинге.

Запросы одного человека могут попасть на разные копии сервера, поэтому каждый сохранённый файл
дублируется в Postgres, а локальная папка служит кэшем. При обычном запуске модуль ничего не делает.
"""
from pathlib import Path

from sqlalchemy import text

from . import config, db


def enabled() -> bool:
    return config.PUBLIC_DEMO and db.engine.dialect.name == "postgresql"


def init() -> None:
    with db.engine.begin() as c:
        c.execute(text("CREATE TABLE IF NOT EXISTS public.stored_file (name text PRIMARY KEY, visitor text NOT NULL, data bytea NOT NULL)"))


def keep(*names: str | None) -> None:
    """visitor пуст у демо-данных: они общие и не удаляются."""
    if not enabled():
        return
    rows = [{"n": n, "v": db.sandbox_id.get(), "d": (config.UPLOAD_DIR / n).read_bytes()} for n in names if n]
    with db.engine.begin() as c:
        c.execute(text("INSERT INTO public.stored_file (name, visitor, data) VALUES (:n, :v, :d) ON CONFLICT DO NOTHING"), rows)


def restore(name: str) -> Path | None:
    """Путь к файлу в локальной папке; если его там нет, берёт из базы."""
    root = config.UPLOAD_DIR.resolve()
    path = (root / name).resolve()
    if not path.is_relative_to(root):
        return None
    if path.is_file():
        return path
    if not enabled():
        return None
    with db.engine.connect() as c:
        data = c.execute(text("SELECT data FROM public.stored_file WHERE name = :n"), {"n": name}).scalar()
    if data is None:
        return None
    path.parent.mkdir(parents=True, exist_ok=True)
    partial = path.with_name(path.name + ".part")
    partial.write_bytes(data)
    partial.replace(path)
    return path
