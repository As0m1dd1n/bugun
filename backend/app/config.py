import os
from datetime import timedelta, timezone
from pathlib import Path

BACKEND = Path(__file__).resolve().parent.parent
ROOT = BACKEND.parent


def _load_env() -> None:
    env = ROOT / ".env"
    if not env.exists():
        return
    for line in env.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"'))


_load_env()

SEED_MEDIA_DIR = BACKEND / "seed_media"
FRONTEND_DIST = ROOT / "frontend" / "dist"


def _database_url() -> str:
    # Neon и другие хостинги отдают postgres://…, а SQLAlchemy нужно явно назвать драйвер
    url = os.getenv("DATABASE_URL") or os.getenv("POSTGRES_URL") or f"sqlite:///{BACKEND / 'bugun.db'}"
    for prefix in ("postgres://", "postgresql://"):
        if url.startswith(prefix):
            return "postgresql+psycopg://" + url[len(prefix):]
    return url


DATABASE_URL = _database_url()
BOT_TOKEN = os.getenv("BOT_TOKEN", "")
DEV_MODE = os.getenv("DEV_MODE", "true").lower() == "true"
# Открытое демо в интернете: у каждого посетителя своя копия базы (только SQLite)
PUBLIC_DEMO = os.getenv("PUBLIC_DEMO", "false").lower() == "true"
SANDBOX_DIR = Path(os.getenv("SANDBOX_DIR", BACKEND / "sandboxes"))
MAX_SANDBOXES = 100
# На serverless диск одной копии сервера не виден другим: там это только кэш, а файлы лежат в Postgres
_CACHE_ONLY = PUBLIC_DEMO and DATABASE_URL.startswith("postgresql")
UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "/tmp/bugun-uploads" if _CACHE_ONLY else BACKEND / "uploads"))

TASHKENT = timezone(timedelta(hours=5))
FRESH_HOURS = 24
EXIF_MAX_AGE_HOURS = 48
MIN_TEXT = 30
MAX_PHOTO_MB = 20
MAX_VIDEO_MB = 50
MAX_VIDEO_SECONDS = 30

COUPON_DAYS = 30
FAMILIES_PER_REVIEW = 14  # демо-оценка «ваши отзывы помогли N семьям»
# Расстояние Хэмминга между pHash (256 бит), при котором фото считается тем же самым.
# Пережатая копия даёт 0, разные демо-снимки — от 64.
DUPLICATE_DISTANCE = 20

# Теги «что гости отмечают» ищутся в текстах отзывов (русский и узбекский). Ключ — подпись тега.
TAG_KEYWORDS = {
    "бассейн холодный": [
        r"бассейн[^.!?]{0,40}(холодн|прохладн|ледян)", r"(холодн|прохладн|ледян)\w*[^.!?]{0,20}бассейн",
        r"basseyn[^.!?]{0,40}(sovuq|salqin|muzdek)", r"(sovuq|salqin|muzdek)\w*[^.!?]{0,20}basseyn",
    ],
    "чисто": [r"(?<!не )(?<!не)\bчист(о|ый|ая|ые)\b", r"\btoza\b"],
    "цена выше заявленной": [r"дороже,? чем (в рекламе|обещ|заявл|написан)", r"(reklama|aytilgan)[^.!?]{0,30}qimmat"],
    "вкусная еда": [r"вкусн|шашлык отличн", r"mazali|shashlik zo"],
    "много тени": [r"много тени", r"soya ko"],
    "тесно": [r"тесно|толпа", r"tiqilinch|olomon"],
    "парковка платная": [r"парковк\w*[^.!?]{0,30}(платн|отдельно)", r"avtoturargoh[^.!?]{0,30}(pullik|alohida)"],
}

# Пакеты поинтов: чтобы добавить ещё один, допишите строку, например {"id": "p20", "points": 20, "price": 90_000}
POINT_PACKAGES = [
    {"id": "p50", "points": 50, "price": 200_000},
]
