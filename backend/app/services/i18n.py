"""Перевод того, что приходит с сервера: ключ — русская строка, язык берётся из заголовка X-Lang.

Тексты, которые написали сами люди, в словаре не найдутся и остаются как есть.
"""
from contextvars import ContextVar

from .uz import UZ

lang: ContextVar[str] = ContextVar("lang", default="ru")


def t(text: str, **values) -> str:
    if lang.get() == "uz":
        text = UZ.get(text, text)
    return text.format(**values) if values else text
