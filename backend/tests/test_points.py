import pytest
from sqlmodel import Session, SQLModel, create_engine

from app.services import points


@pytest.fixture
def session():
    engine = create_engine("sqlite://")
    SQLModel.metadata.create_all(engine)
    with Session(engine) as s:
        yield s


@pytest.mark.parametrize("photos,videos,total", [
    (0, 0, 2),    # только текст
    (1, 0, 3),
    (5, 0, 7),
    (2, 1, 10),   # 2 + 2 + 3 + бонус 3
    (1, 1, 6),    # одно фото — без бонуса
    (5, 2, 16),
    (9, 9, 16),   # лимиты 5 фото и 2 видео
])
def test_review_points_verified(photos, videos, total):
    assert points.review_points("verified", photos, videos, True)[0] == total


def test_partial_gets_half_rounded_down():
    assert points.review_points("partial", 1, 0, True) == (1, [{"label": "Фото × 1", "points": 1}, {"label": "Текст", "points": 2}], True)
    assert points.review_points("partial", 2, 1, True)[0] == 5


def test_unverified_gets_nothing():
    assert points.review_points("unverified", 5, 2, True)[0] == 0


def test_balance_never_negative(session):
    points.add(session, 1, points.WELCOME, "welcome")
    session.commit()
    points.spend(session, 1, points.UNLOCK_COST, "unlock", 1)
    session.commit()
    assert points.balance(session, 1) == 15
    with pytest.raises(points.NotEnoughPoints) as e:
        points.spend(session, 1, points.COUPON_COST, "coupon", 1)
    assert (e.value.need, e.value.have) == (30, 15)
    assert points.balance(session, 1) == 15
