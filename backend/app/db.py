from contextvars import ContextVar

from sqlalchemy import inspect, text
from sqlmodel import Session, SQLModel, create_engine

from . import config

# prepare_threshold=None: пулеры вроде Neon не держат подготовленные запросы между транзакциями
connect_args = {"check_same_thread": False} if config.DATABASE_URL.startswith("sqlite") else {"prepare_threshold": None}
engine = create_engine(config.DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)
# id посетителя открытого демо; пусто — обычный запуск с общей базой
sandbox_id: ContextVar[str] = ContextVar("sandbox_id", default="")


def init_db() -> None:
    from . import models  # noqa: F401  регистрирует таблицы

    config.UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    SQLModel.metadata.create_all(engine)
    _add_missing_columns()


def _add_missing_columns() -> None:
    """База из прошлой версии демо получает новые колонки, данные остаются на месте."""
    existing = inspect(engine)
    with engine.begin() as connection:
        for table in SQLModel.metadata.sorted_tables:
            have = {column["name"] for column in existing.get_columns(table.name)}
            for column in table.columns:
                if column.name not in have:
                    kind = column.type.compile(engine.dialect)
                    connection.execute(text(f'ALTER TABLE "{table.name}" ADD COLUMN "{column.name}" {kind}'))


def get_session():
    target = engine
    if config.PUBLIC_DEMO and sandbox_id.get():
        from . import sandbox

        target = sandbox.engine_for(sandbox_id.get())
    with Session(target) as session:
        yield session
