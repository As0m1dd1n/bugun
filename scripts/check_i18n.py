#!/usr/bin/env python3
"""Падает, если в интерфейсе есть русская строка без узбекского перевода или мимо tr()."""
import re
import sys
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent / "frontend" / "src"
CYRILLIC = re.compile("[А-Яа-яЁё]")
LITERAL = re.compile(r"'((?:[^'\\\n]|\\.)*)'")

keys = set(re.findall(r"^  '((?:[^'\\]|\\.)*)':", (SRC / "locales" / "uz.ts").read_text(), re.M))
problems = []
for path in sorted(SRC.rglob("*.ts*")):
    if "locales" in path.parts:
        continue
    code = re.sub(r"/\*.*?\*/", lambda m: "\n" * m[0].count("\n"), path.read_text(), flags=re.S)
    for number, line in enumerate(code.splitlines(), 1):
        line = re.sub(r"(^|\s)//.*$", "", line)
        where = f"{path.relative_to(SRC)}:{number}"
        problems += [f"{where}: нет перевода «{s}»" for s in LITERAL.findall(line) if CYRILLIC.search(s) and s not in keys]
        if CYRILLIC.search(LITERAL.sub("''", line)):
            problems.append(f"{where}: строка мимо tr(): {line.strip()[:110]}")

print("\n".join(problems) or f"i18n: все строки переведены ({len(keys)} ключей)")
sys.exit(1 if problems else 0)
