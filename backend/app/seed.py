"""Демо-данные: 10 мест в реальных локациях, названия вымышленные."""
import random
import shutil
import zlib
from datetime import datetime, timedelta

from sqlmodel import Session, delete, select

from . import art, config
from .db import engine, init_db
from .models import Coupon, Fix, Media, PointsTx, Purchase, Review, Unlock, User, Venue, utcnow
from .services.media import perceptual_hash, store_photo

# Колонки: сцена, координаты, минут от Ташкента, бассейн, дети, топчан, озеро
VENUES = [
    dict(slug="tikhaya-bukhta", name="Тихая Бухта", area="Чарвак", kind="Пляж у водохранилища", scene="lake",
         lat=41.6686, lon=70.0205, drive_min=90, pool=True, kids=True, topchan=True, lake=True,
         adv=850_000, real=890_000, families=41, gap=92, visits=92, price=90, checks=23, ago_h=3, crowd="low", arrive=None,
         statuses=[("good", "Открыт · 26°"), ("good", "Чистая"), ("good", "Свободна")],
         tags=[("чисто", 31, "good"), ("цена как заявлено", 24, "good"), ("детям раздолье", 19, "good"), ("мало тени у воды", 6, "warn")],
         history=[84, 86, 85, 88, 90, 92]),
    dict(slug="archovyi-sad", name="Арчовый Сад", area="Ходжикент", kind="Зона отдыха с бассейном", scene="pool",
         lat=41.6252, lon=69.9490, drive_min=75, pool=True, kids=True, topchan=True, lake=False,
         adv=1_000_000, real=1_240_000, families=27, gap=66, visits=74, price=62, checks=14, ago_h=7, crowd="medium", arrive="9:00",
         statuses=[("warn", "Открыт · 22°"), ("warn", "Прохладная"), ("good", "Свободна")],
         tags=[("чисто", 11, "good"), ("бассейн холодный", 6, "warn"), ("цена выше заявленной", 4, "warn"), ("вкусная еда", 13, "good"),
               ("много тени", 11, "good"), ("парковка платная", 8, "warn")],
         history=[70, 72, 76, 74, 72, 71]),
    dict(slug="lazurnyi-rai", name="Лазурный Рай", area="Чарвак", kind="Курорт с бассейном", scene="pool",
         lat=41.6275, lon=70.0712, drive_min=100, pool=True, kids=True, topchan=True, lake=True,
         adv=400_000, real=1_000_000, families=34, gap=42, visits=46, price=22, checks=19, ago_h=2, crowd="high", arrive="9:00",
         statuses=[("warn", "Холодный · 19°"), ("bad", "Мутная"), ("warn", "Пробка у Газалкента")],
         tags=[("цена выше заявленной", 22, "bad"), ("бассейн холодный", 17, "bad"), ("тесно", 15, "warn"), ("красивый вид", 8, "good")],
         history=[61, 58, 52, 50, 47, 45]),
    dict(slug="kedrovyi-pereval", name="Кедровый Перевал", area="Чимган", kind="Горная база", scene="mountain",
         lat=41.5551, lon=70.0168, drive_min=105, pool=False, kids=True, topchan=True, lake=False,
         adv=600_000, real=720_000, families=18, gap=81, visits=80, price=76, checks=11, ago_h=9, crowd="low", arrive=None,
         statuses=[("none", "Нет бассейна"), ("good", "Родник чистый"), ("good", "Свободна")],
         tags=[("свежий воздух", 13, "good"), ("тропы для детей", 8, "good"), ("связь слабая", 6, "warn")],
         history=[76, 79, 78, 82, 80, 80]),
    dict(slug="snezhnyi-bars", name="Снежный Барс Лодж", area="Амирсой", kind="Горный отель", scene="pool",
         lat=41.4872, lon=69.9551, drive_min=115, pool=True, kids=True, topchan=False, lake=False,
         adv=2_200_000, real=2_600_000, families=12, gap=86, visits=84, price=72, checks=9, ago_h=20, crowd="low", arrive=None,
         statuses=[("good", "С подогревом · 29°"), ("good", "Чистая"), ("good", "Свободна")],
         tags=[("тёплый бассейн", 11, "good"), ("дорого", 7, "warn"), ("отличный сервис", 9, "good")],
         history=[80, 82, 81, 84, 83, 83]),
    dict(slug="orlinoe-gnezdo", name="Орлиное Гнездо", area="Бельдерсай", kind="Канатка и смотровая", scene="mountain",
         lat=41.5012, lon=70.0205, drive_min=125, pool=False, kids=True, topchan=True, lake=False,
         adv=500_000, real=680_000, families=22, gap=70, visits=72, price=64, checks=13, ago_h=26, crowd="medium", arrive="11:00",
         statuses=[("none", "Нет бассейна"), ("good", "Чистая"), ("warn", "Серпантин, ремонт")],
         tags=[("вид на миллион", 17, "good"), ("очередь на канатку", 10, "warn")],
         history=[68, 72, 71, 70, 69, 70]),
    dict(slug="rodnik-u-skal", name="Родник у скал", area="Чимган", kind="Семейные топчаны", scene="river",
         lat=41.5402, lon=70.0031, drive_min=95, pool=False, kids=True, topchan=True, lake=False,
         adv=300_000, real=480_000, families=29, gap=68, visits=70, price=55, checks=16, ago_h=5, crowd="medium", arrive="10:00",
         statuses=[("none", "Нет бассейна"), ("good", "Горная, холодная"), ("good", "Свободна")],
         tags=[("прохладно летом", 14, "good"), ("туалет так себе", 9, "bad")],
         history=[66, 64, 67, 68, 66, 68]),
    dict(slug="panorama-glamp", name="Панорама Глэмп", area="Амирсой", kind="Глэмпинг с бассейном", scene="mountain",
         lat=41.4940, lon=69.9412, drive_min=135, pool=True, kids=True, topchan=False, lake=False,
         adv=1_500_000, real=1_750_000, families=10, gap=83, visits=76, price=74, checks=8, ago_h=30, crowd="low", arrive=None,
         statuses=[("good", "Открыт · 23°"), ("good", "Чистая"), ("good", "Свободна")],
         tags=[("тихо", 7, "good"), ("далеко ехать", 4, "warn")],
         history=[74, 76, 78, 77, 80, 79]),
    dict(slug="staraya-chinara", name="Старая Чинара", area="Ходжикент", kind="Чайхана у реки", scene="river",
         lat=41.6309, lon=69.9402, drive_min=70, pool=False, kids=True, topchan=True, lake=False,
         adv=350_000, real=430_000, families=37, gap=79, visits=82, price=75, checks=21, ago_h=4, crowd="high", arrive="10:00",
         statuses=[("none", "Нет бассейна"), ("good", "Чистая"), ("good", "Свободна")],
         tags=[("плов огонь", 25, "good"), ("в выходные людно", 18, "warn")],
         history=[78, 80, 79, 81, 80, 80]),
    dict(slug="parus", name="Парус", area="Чарвак", kind="Бич-клуб 16+", scene="lake",
         lat=41.6402, lon=69.9785, drive_min=95, pool=True, kids=False, topchan=False, lake=True,
         adv=900_000, real=1_600_000, families=15, gap=60, visits=66, price=40, checks=12, ago_h=15, crowd="high", arrive="11:00",
         statuses=[("good", "Открыт · 25°"), ("good", "Чистая"), ("warn", "Пробки вечером")],
         tags=[("громкая музыка", 12, "warn"), ("не для детей", 10, "bad"), ("красиво на закате", 9, "good")],
         history=[65, 62, 60, 59, 58, 57]),
]

LOAD_SHAPE = [12, 25, 45, 66, 82, 95, 100, 96, 84, 70, 52, 34, 20]  # 08:00 … 20:00
EARLY_SHAPE = [20, 42, 66, 82, 92, 98, 100, 95, 84, 68, 50, 34, 20]  # заполняется к 11:00
WATER_TEMP = {  # вода — мок
    "tikhaya-bukhta": 23, "archovyi-sad": 22, "lazurnyi-rai": 19, "parus": 23, "snezhnyi-bars": 29,
    "panorama-glamp": 23, "rodnik-u-skal": 16, "staraya-chinara": 17,
}
CROWD_PEAK = {"low": 45, "medium": 72, "high": 98}
AUTHORS = ["Дильноза", "Акмаль", "Севара", "Тимур", "Мадина", "Рустам", "Камила", "Бахтиёр", "Гульнора", "Шерзод"]

REVIEWS = {
    "tikhaya-bukhta": [
        ("verified", "Приехали к десяти, топчан в тени нашли сразу. Вода тёплая и прозрачная, дети не вылезали до обеда. Заплатили ровно как написано.", 880_000, 3),
        ("verified", "Чисто, спасатель на месте, туалеты в порядке. За двоих взрослых и двоих детей вышло без сюрпризов, рекомендую.", 910_000, 9),
        ("verified", "Бассейн открыт, рядом мелкий для малышей. Еда чуть дороже, чем в городе, но порции большие.", 870_000, 20),
        ("partial", "Хорошее спокойное место. Тени у самой воды мало, берите панамки и крем для детей.", 0, 52),
    ],
    "archovyi-sad": [
        ("verified", "Бассейн чистый, но с утра прохладный. Шашлык отличный, за парковку берут отдельно, об этом нигде не пишут.", 1_250_000, 7),
        ("verified", "Много тени под арчой, детям понравилось. К двум часам стало людно, приезжайте пораньше.", 1_200_000, 22),
        ("partial", "Неплохо для выходного, персонал вежливый. Топчаны ближе к кухне заняты с самого утра.", 0, 70),
        ("unverified", "Супер место!!! Всё идеально, вода горячая, цены копейки, приезжайте все прямо сейчас.", 0, 40),
    ],
    "lazurnyi-rai": [
        ("verified", "В рекламе бирюзовая вода и пусто, а на деле мутно и толпа. Вход 400, но с топчаном и едой вышел миллион.", 1_050_000, 2),
        ("verified", "Бассейн ледяной, дети посинели за пять минут. Шезлонги платные, парковка платная, всё платное.", 980_000, 6),
        ("unverified", "Лучшее место на Чарваке!!! Всем советую, цены супер, вода тёплая, приезжайте обязательно.", 0, 30),
    ],
}
GENERIC = [
    ("verified", "Были всей семьёй, добрались без проблем. Место соответствует фото, персонал приветливый, детям было интересно.", 0, 5),
    ("partial", "Отдохнули неплохо. В выходные народу прибавляется, так что лучше выезжать из Ташкента пораньше.", 0, 46),
]


def media_path(slug: str, name: str, scene: str, variant: str, seed: int):
    """Берёт файл из seed_media (можно подменить настоящим фото) или рисует его."""
    path = config.SEED_MEDIA_DIR / slug / f"{name}.jpg"
    if not path.exists():
        path.parent.mkdir(parents=True, exist_ok=True)
        art.render(scene, variant, seed).save(path, quality=86)
    return path


def _breakdown(adv: int, real: int) -> list[dict]:
    ratio = real / adv
    round_to = lambda x: int(round(x / 10_000) * 10_000)
    if ratio < 1.1:
        adv_parts, real_parts = [0.35, 0.2, 0.05, 0.4, 0], [0.34, 0.2, 0.05, 0.38, 0.03]
    else:
        adv_parts = [1.0, 0, 0, 0, 0] if ratio > 2 else [0.5, 0.2, 0, 0.3, 0]
        real_parts = [0.34, 0.22, 0.06, 0.3, 0.08]
    advertised = [round_to(adv * p) for p in adv_parts]
    actual = [round_to(real * p) for p in real_parts]
    advertised[0] += adv - sum(advertised)
    actual[3] += real - sum(actual)
    labels = ["Вход", "Топчан / беседка", "Парковка", "Еда", "Прочее"]
    return [{"label": l, "amount": a, "advertised": d} for l, a, d in zip(labels, actual, advertised)]


def _expenses(total: int) -> dict | None:
    if not total:
        return None
    r = lambda p: int(round(total * p / 10_000) * 10_000)
    e = {"entry": r(0.34), "topchan": r(0.22), "parking": r(0.06), "other": r(0.08), "adults": 2, "kids": 2}
    e["food"] = total - e["entry"] - e["topchan"] - e["parking"] - e["other"]
    return e


def _photo(session: Session, path, venue_id: int, review_id: int | None, source: str, taken: datetime) -> None:
    file, preview = store_photo(path)
    session.add(Media(venue_id=venue_id, review_id=review_id, kind="photo", source=source, file=file, preview=preview, taken_at=taken,
                      phash=perceptual_hash(path)))


def seed(session: Session) -> None:
    now = utcnow()
    authors = []
    for i, name in enumerate(AUTHORS):
        user = User(tg_id=f"seed-{i}", name=name)
        session.add(user)
        authors.append(user)
    session.flush()

    for index, v in enumerate(VENUES):
        slug, scene, base = v["slug"], v["scene"], zlib.crc32(v["slug"].encode()) % 100_000
        venue = Venue(
            slug=slug, name=v["name"], area=v["area"], kind=v["kind"], scene=scene, lat=v["lat"], lon=v["lon"],
            drive_min=v["drive_min"], pool=v["pool"], kids=v["kids"], topchan=v["topchan"], lake=v["lake"],
            price_advertised=v["adv"], price_real=v["real"], families_count=v["families"],
            gap_match=v["gap"], visits_score=v["visits"], price_score=v["price"], checks_count=v["checks"],
            last_check_at=now - timedelta(hours=v["ago_h"]), crowd=v["crowd"], arrive_before=v["arrive"],
            data={
                "statuses": {k: {"state": s, "label": l} for k, (s, l) in zip(("pool", "water", "road"), v["statuses"])},
                "price_breakdown": _breakdown(v["adv"], v["real"]),
                "forecast": [{"hour": 8 + i, "load": round(x * CROWD_PEAK["high" if slug == "archovyi-sad" else v["crowd"]] / 100)}
                             for i, x in enumerate(EARLY_SHAPE if slug == "archovyi-sad" else LOAD_SHAPE)],
                "water_temp": WATER_TEMP.get(slug),
                "tags": [{"label": l, "count": c, "tone": t} for l, c, t in v["tags"]],
                "score_history": [{"label": m, "score": s} for m, s in zip(["Фев", "Мар", "Апр", "Май", "Июн", "Июл"], v["history"])],
            },
        )
        # У честного места реклама не приукрашена, у остальных — тем сильнее, чем больше расхождение
        venue.cover_file = store_photo(media_path(slug, "cover", scene, "cover", base))[0]
        venue.visitor_file = store_photo(media_path(slug, "visitor", scene, "visitor" if v["gap"] < 75 else "fresh", base))[0]
        venue.ad_file = store_photo(media_path(slug, "ad", scene, "ad" if v["gap"] < 90 else "cover", base))[0]
        session.add(venue)
        session.flush()

        rng = random.Random(base)
        for i in range(3 + index % 3):
            taken = datetime(2026 - (i % 2), rng.randint(5, 8), rng.randint(1, 27), 12, 0)
            _photo(session, media_path(slug, f"archive-{i + 1}", scene, "archive", base + 10 + i), venue.id, None, "archive", taken)

        shot = 0
        for n, (status, text, spent, hours) in enumerate(REVIEWS.get(slug, GENERIC)):
            author = authors[(index * 3 + n) % len(authors)]
            created = now - timedelta(hours=hours)
            review = Review(
                venue_id=venue.id, user_id=author.id, author=author.name, text=text, status=status,
                expenses=_expenses(spent), is_seed=True, created_at=created,
            )
            session.add(review)
            session.flush()
            if status == "verified" and hours <= config.FRESH_HOURS:
                for _ in range(2 if n == 0 else 1):
                    shot += 1
                    variant = "visitor" if v["gap"] < 60 else "fresh"
                    _photo(session, media_path(slug, f"fresh-{shot}", scene, variant, base + 30 + shot), venue.id, review.id, "camera", created)
    session.commit()


def refresh_seed_times(session: Session) -> None:
    """Чтобы «свежие» демо-фото не протухали: сдвигает сид-отзывы, если им стало больше суток."""
    seeded = session.exec(select(Review).where(Review.is_seed)).all()
    if not seeded:
        return
    drift = utcnow() - max(r.created_at for r in seeded) - timedelta(hours=2)
    if drift < timedelta(hours=12):
        return
    ids = [r.id for r in seeded]
    for review in seeded:
        review.created_at += drift
    for media in session.exec(select(Media).where(Media.review_id.in_(ids))).all():
        media.taken_at += drift
    for venue in session.exec(select(Venue)).all():
        venue.last_check_at += drift
    session.commit()


def reset() -> None:
    init_db()
    with Session(engine) as session:
        for model in (Coupon, Fix, Purchase, Unlock, PointsTx, Media, Review, Venue, User):
            session.exec(delete(model))
        session.commit()
        shutil.rmtree(config.UPLOAD_DIR, ignore_errors=True)
        config.UPLOAD_DIR.mkdir(parents=True)
        seed(session)


def seed_if_empty() -> None:
    init_db()
    with Session(engine) as session:
        if not session.exec(select(Venue)).first():
            seed(session)
        else:
            refresh_seed_times(session)
