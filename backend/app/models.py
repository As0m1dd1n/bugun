from datetime import datetime, timezone

from pydantic import NaiveDatetime
from sqlalchemy import JSON, Column
from sqlmodel import Field, SQLModel


def utcnow() -> datetime:
    """Всё время в БД — наивный UTC."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def iso(dt: datetime) -> str:
    return dt.isoformat(timespec="seconds") + "Z"


class User(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    tg_id: str = Field(unique=True, index=True)
    name: str
    created_at: NaiveDatetime = Field(default_factory=utcnow)


class Venue(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    slug: str = Field(unique=True)
    name: str
    area: str
    kind: str
    scene: str
    lat: float
    lon: float
    radius_m: int = 500
    drive_min: int
    pool: bool = False
    kids: bool = True
    topchan: bool = True
    lake: bool = False
    price_advertised: int
    price_real: int
    families_count: int
    gap_match: int
    visits_score: int
    price_score: int
    checks_count: int
    last_check_at: NaiveDatetime
    crowd: str
    arrive_before: str | None = None
    ad_file: str = ""
    visitor_file: str = ""
    cover_file: str = ""
    # мок-метрики: statuses, price_breakdown, forecast, tags, score_history
    data: dict = Field(default_factory=dict, sa_column=Column(JSON))


class Review(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    venue_id: int = Field(foreign_key="venue.id", index=True)
    user_id: int | None = Field(default=None, foreign_key="user.id")
    author: str
    text: str
    status: str  # verified | partial | unverified
    checks: list = Field(default_factory=list, sa_column=Column(JSON))
    distance_m: int | None = None
    expenses: dict | None = Field(default=None, sa_column=Column(JSON))
    points_awarded: int = 0
    is_seed: bool = False
    created_at: NaiveDatetime = Field(default_factory=utcnow)


class Media(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    venue_id: int = Field(foreign_key="venue.id", index=True)
    review_id: int | None = Field(default=None, foreign_key="review.id", index=True)
    kind: str  # photo | video
    source: str  # camera | gallery | demo | archive
    file: str
    preview: str  # размытая копия — только её видит тот, кто не открыл место
    poster: str | None = None
    phash: str | None = None  # для проверки «не дубликат»
    taken_at: NaiveDatetime = Field(default_factory=utcnow)


class PointsTx(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    delta: int
    reason: str  # welcome | review | unlock | coupon
    venue_id: int | None = None
    created_at: NaiveDatetime = Field(default_factory=utcnow)


class Unlock(SQLModel, table=True):
    user_id: int = Field(foreign_key="user.id", primary_key=True)
    venue_id: int = Field(foreign_key="venue.id", primary_key=True)


class Coupon(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    venue_id: int = Field(foreign_key="venue.id")
    code: str
    percent: int = 10
    created_at: NaiveDatetime = Field(default_factory=utcnow)
    expires_at: NaiveDatetime | None = None
    used_at: NaiveDatetime | None = None


class Fix(SQLModel, table=True):
    """«Исправлено» от заведения: сначала ждёт подтверждения гостей."""
    id: int | None = Field(default=None, primary_key=True)
    venue_id: int = Field(foreign_key="venue.id", index=True)
    tag: str  # подпись тега по-русски
    photo: str
    status: str = "pending"  # pending | confirmed
    confirmations: int = 0
    created_at: NaiveDatetime = Field(default_factory=utcnow)


class Purchase(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    user_id: int = Field(foreign_key="user.id", index=True)
    package_id: str
    points: int
    price: int  # сум
    method: str  # payme | click | card
    status: str = "paid_mock"  # настоящей оплаты в демо нет
    created_at: NaiveDatetime = Field(default_factory=utcnow)
