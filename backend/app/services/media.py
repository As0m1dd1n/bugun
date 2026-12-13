"""Обработка файлов: копия без метаданных, размытое превью, постер видео."""
import shutil
import subprocess
import uuid
from pathlib import Path

import imagehash
from PIL import Image, ImageFilter, ImageOps

from .. import config, files


def new_name(ext: str) -> str:
    return f"{uuid.uuid4().hex}{ext}"


def _blur(img: Image.Image) -> str:
    small = img.copy()
    small.thumbnail((360, 360))
    name = new_name(".jpg")
    small.filter(ImageFilter.GaussianBlur(14)).save(config.UPLOAD_DIR / name, quality=70)
    return name


def store_photo(source: Path) -> tuple[str, str]:
    """Сохраняет фото без EXIF (чтобы не раздавать чужой GPS) и размытую копию."""
    with Image.open(source) as raw:
        img = ImageOps.exif_transpose(raw).convert("RGB")
    img.thumbnail((1600, 1600))
    name = new_name(".jpg")
    img.save(config.UPLOAD_DIR / name, quality=86)
    blurred = _blur(img)
    files.keep(name, blurred)
    return name, blurred


def store_video(source: Path, ext: str) -> tuple[str, str, str | None]:
    """Возвращает (видео, размытое превью, постер). Метаданные из видео вырезаются."""
    name = new_name(ext)
    target = config.UPLOAD_DIR / name
    ffmpeg = shutil.which("ffmpeg")
    stripped = ffmpeg and subprocess.run(
        [ffmpeg, "-y", "-v", "error", "-i", str(source), "-map_metadata", "-1", "-c", "copy",
         "-movflags", "+faststart", str(target)],
        capture_output=True, timeout=60,
    ).returncode == 0
    if not stripped:
        shutil.copy(source, target)

    poster = new_name(".jpg")
    made = ffmpeg and subprocess.run(
        [ffmpeg, "-y", "-v", "error", "-i", str(target), "-frames:v", "1", str(config.UPLOAD_DIR / poster)],
        capture_output=True, timeout=60,
    ).returncode == 0
    if made:
        with Image.open(config.UPLOAD_DIR / poster) as img:
            blurred = _blur(img.convert("RGB"))
    else:
        poster, blurred = None, _blur(Image.new("RGB", (360, 270), (90, 120, 116)))
    files.keep(name, blurred, poster)
    return name, blurred, poster


def perceptual_hash(source: Path) -> str:
    with Image.open(source) as raw:
        return str(imagehash.phash(ImageOps.exif_transpose(raw).convert("RGB"), hash_size=16))


def is_duplicate(value: str, known: list[str]) -> bool:
    mine = imagehash.hex_to_hash(value)
    return any(mine - imagehash.hex_to_hash(other) <= config.DUPLICATE_DISTANCE for other in known)
