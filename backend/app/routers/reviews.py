import json
import shutil
import tempfile
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from PIL import Image
from sqlmodel import Session, select

from .. import config
from ..auth import current_user
from ..db import get_session
from ..models import Media, Review, User, utcnow
from ..serializers import VenueContext
from ..services import media as media_service
from ..services import points, verification
from ..services.i18n import t
from .venues import get_venue

router = APIRouter(prefix="/api")

EXPENSE_KEYS = {"entry", "lodging", "topchan", "parking", "food", "other", "adults", "kids"}


def _save(upload: UploadFile, folder: Path, index: int, limit_mb: int) -> Path:
    suffix = Path(upload.filename or "").suffix.lower()[:8]
    path = folder / f"{index}{suffix}"
    with path.open("wb") as out:
        shutil.copyfileobj(upload.file, out)
    if path.stat().st_size > limit_mb * 1024 * 1024:
        raise HTTPException(422, t("Файл «{name}» больше {mb} МБ", name=upload.filename, mb=limit_mb))
    return path


def _expenses(raw: str) -> dict | None:
    if not raw:
        return None
    try:
        data = {k: int(v) for k, v in json.loads(raw).items() if k in EXPENSE_KEYS and v not in ("", None)}
    except (ValueError, TypeError, AttributeError):
        raise HTTPException(422, t("Проверьте суммы в форме «Сколько потратили»"))
    if any(v < 0 or v > 1_000_000_000 for v in data.values()):
        raise HTTPException(422, t("Проверьте суммы в форме «Сколько потратили»"))
    return data if any(v for k, v in data.items() if k not in ("adults", "kids")) else None


@router.post("/reviews")
def create_review(
    venue_id: int = Form(),
    text: str = Form(),
    expenses: str = Form(""),
    sources: str = Form("[]"),
    geo_lat: float | None = Form(None),
    geo_lon: float | None = Form(None),
    files: list[UploadFile] = File(default=[]),
    user: User = Depends(current_user),
    session: Session = Depends(get_session),
):
    venue = get_venue(venue_id, session)
    text = text.strip()
    if len(text) < config.MIN_TEXT:
        raise HTTPException(422, t("Напишите хотя бы {n} символов", n=config.MIN_TEXT))
    if len(text) > 4000:
        raise HTTPException(422, t("Отзыв слишком длинный"))
    spent = _expenses(expenses)
    try:
        declared = json.loads(sources)
    except ValueError:
        declared = []
    if len(files) > points.MAX_PHOTOS + points.MAX_VIDEOS:
        raise HTTPException(422, t("Слишком много файлов: не больше 5 фото и 2 видео"))

    with tempfile.TemporaryDirectory() as tmp:
        folder = Path(tmp)
        prepared: list[tuple[str, Path, verification.MediaMeta]] = []
        hashes: dict[Path, str] = {}
        duplicate = False
        known = list(session.exec(select(Media.phash).where(Media.phash.is_not(None))).all())
        for i, upload in enumerate(files):
            source = declared[i] if i < len(declared) else "gallery"
            if source not in ("camera", "gallery", "demo") or (source == "demo" and not config.DEV_MODE):
                source = "gallery"
            is_video = (upload.content_type or "").startswith("video/") or (upload.filename or "").lower().endswith((".mp4", ".mov", ".webm"))
            if is_video:
                path = _save(upload, folder, i, config.MAX_VIDEO_MB)
                probe = verification.probe_video(path)
                if shutil.which("ffprobe"):
                    if not probe:
                        raise HTTPException(422, t("Не удалось прочитать видео «{name}»", name=upload.filename))
                    try:
                        duration = float(probe.get("format", {}).get("duration", 0))
                    except ValueError:
                        duration = 0.0  # у WebM из браузера длительности может не быть
                    if duration > config.MAX_VIDEO_SECONDS + 0.5:
                        raise HTTPException(422, t("Видео длиннее {n} секунд — снимите покороче", n=config.MAX_VIDEO_SECONDS))
                prepared.append(("video", path, verification.video_meta_from_probe(probe, source)))
            else:
                path = _save(upload, folder, i, config.MAX_PHOTO_MB)
                try:
                    with Image.open(path) as img:
                        img.verify()
                    meta = verification.read_photo_meta(path, source)
                    hashes[path] = media_service.perceptual_hash(path)
                except Exception:
                    raise HTTPException(422, t("Не получилось открыть фото «{name}». Подойдут JPG, PNG, WebP.", name=upload.filename))
                duplicate |= media_service.is_duplicate(hashes[path], known)
                known.append(hashes[path])  # и два одинаковых фото в одном отзыве тоже дубликат
                prepared.append(("photo", path, meta))

        photos = sum(1 for k, _, _ in prepared if k == "photo")
        videos = len(prepared) - photos
        if photos > points.MAX_PHOTOS or videos > points.MAX_VIDEOS:
            raise HTTPException(422, t("Не больше {photos} фото и {videos} видео", photos=points.MAX_PHOTOS, videos=points.MAX_VIDEOS))

        geo = (geo_lat, geo_lon) if geo_lat is not None and geo_lon is not None else None
        result = verification.verify([m for _, _, m in prepared], geo, (venue.lat, venue.lon), venue.radius_m, datetime.now(timezone.utc))
        if duplicate:
            result.status = "unverified"
        result.checks += verification.extra_checks([m for _, _, m in prepared], duplicate)
        total, items, half = points.review_points(result.status, photos, videos, True)

        review = Review(
            venue_id=venue.id, user_id=user.id, author=user.name, text=text, status=result.status,
            checks=[c.__dict__ for c in result.checks], distance_m=result.distance_m, expenses=spent, points_awarded=total,
        )
        session.add(review)
        session.flush()

        for kind, path, meta in prepared:
            poster = None
            if kind == "video":
                file, preview, poster = media_service.store_video(path, path.suffix or ".mp4")
            else:
                file, preview = media_service.store_photo(path)
            taken = meta.taken_at.astimezone(timezone.utc).replace(tzinfo=None) if meta.taken_at else utcnow()
            session.add(Media(venue_id=venue.id, review_id=review.id, kind=kind, source=meta.source, file=file,
                              preview=preview, poster=poster, taken_at=taken, phash=hashes.get(path)))

        before = points.balance(session, user.id)
        if total:
            points.add(session, user.id, total, "review", venue.id)
        if result.status == "verified":
            venue.checks_count += 1
            venue.last_check_at = utcnow()
        session.commit()

    context = VenueContext(session, venue, user)
    return {
        "review": context.review_json(context.by_id[review.id]),
        "checks": [c.__dict__ for c in result.checks],
        "points": {"total": total, "items": items, "half": half},
        "balance": points.balance(session, user.id),
        "balance_before": before,
    }
