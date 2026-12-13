#!/usr/bin/env python3
"""Пересоздаёт демо-данные: python scripts/seed.py (запускать из корня проекта)."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "backend"))

from app.seed import VENUES, reset  # noqa: E402

reset()
print(f"Готово: {len(VENUES)} мест, архив и свежие фото.")
