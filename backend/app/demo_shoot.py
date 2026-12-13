"""«Демо-съёмка»: 2 фото и видео с настоящими EXIF GPS/временем под выбранное место."""
import random
import shutil
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path

import piexif
from PIL import Image

from . import art
from .config import TASHKENT

MAKE, MODEL = "samsung", "Galaxy S24 Ultra"


def _dms(value: float):
    value = abs(value)
    d = int(value)
    m = int((value - d) * 60)
    s = (value - d - m / 60) * 3600
    return ((d, 1), (m, 1), (round(s * 1000), 1000))


def write_photo(path: Path, img: Image.Image, lat: float | None, lon: float | None, taken: datetime) -> None:
    local = taken.astimezone(TASHKENT)
    stamp = local.strftime("%Y:%m:%d %H:%M:%S").encode()
    exif = {
        "0th": {piexif.ImageIFD.Make: MAKE.encode(), piexif.ImageIFD.Model: MODEL.encode()},
        "Exif": {piexif.ExifIFD.DateTimeOriginal: stamp, piexif.ExifIFD.OffsetTimeOriginal: b"+05:00"},
        "GPS": {},
    }
    if lat is not None and lon is not None:
        exif["GPS"] = {
            piexif.GPSIFD.GPSLatitudeRef: b"N" if lat >= 0 else b"S",
            piexif.GPSIFD.GPSLatitude: _dms(lat),
            piexif.GPSIFD.GPSLongitudeRef: b"E" if lon >= 0 else b"W",
            piexif.GPSIFD.GPSLongitude: _dms(lon),
        }
    img.save(path, quality=88, exif=piexif.dump(exif))


def write_video(path: Path, frame: Image.Image, lat: float, lon: float, taken: datetime) -> bool:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        return False
    still = path.with_suffix(".frame.jpg")
    frame.save(still, quality=90)
    ok = subprocess.run(
        [ffmpeg, "-y", "-v", "error", "-loop", "1", "-i", str(still),
         "-vf", "scale=1440:1080,zoompan=z='1+0.0016*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s=720x540:fps=25",
         "-t", "4", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
         "-metadata", f"creation_time={taken.astimezone(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')}",
         "-metadata", f"location={lat:+.4f}{lon:+09.4f}/", str(path)],
        capture_output=True, timeout=90,
    ).returncode == 0
    still.unlink(missing_ok=True)
    return ok


def shoot(folder: Path, scene: str, lat: float, lon: float, photos: int = 2, video: bool = True) -> list[Path]:
    """Время съёмки всегда «сейчас минус 1 час»."""
    folder.mkdir(parents=True, exist_ok=True)
    taken = datetime.now(timezone.utc) - timedelta(hours=1)
    base = random.randint(1000, 9_999_999)
    out: list[Path] = []
    for i in range(photos):
        path = folder / f"demo-photo-{i + 1}.jpg"
        # ~25–40 м от точки места, в пределах геозоны
        write_photo(path, art.render(scene, "fresh", base + i), lat + 0.0002, lon + 0.0002 * (i + 1) / 2, taken + timedelta(minutes=i))
        out.append(path)
    if video:
        path = folder / "demo-video.mp4"
        if write_video(path, art.render(scene, "fresh", base + 50), lat + 0.0002, lon + 0.0001, taken):
            out.append(path)
    return out
