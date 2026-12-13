#!/usr/bin/env python3
"""Кладёт в demo-photos/ 4 фото и видео с EXIF GPS и временем «сейчас минус 1 час».

python scripts/make_demo_photos.py [slug-места]   (по умолчанию tikhaya-bukhta)
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

from app.demo_shoot import shoot  # noqa: E402
from app.seed import VENUES  # noqa: E402

slug = sys.argv[1] if len(sys.argv) > 1 else "tikhaya-bukhta"
venue = next((v for v in VENUES if v["slug"] == slug), None)
if not venue:
    sys.exit("Нет такого места. Есть: " + ", ".join(v["slug"] for v in VENUES))

for path in shoot(ROOT / "demo-photos", venue["scene"], venue["lat"], venue["lon"], photos=4):
    print(path.relative_to(ROOT))
print(f"GPS: {venue['name']} ({venue['lat']}, {venue['lon']})")
