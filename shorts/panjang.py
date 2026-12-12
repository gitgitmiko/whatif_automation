"""Long-form 16:9 videos (12-15 minutes, for watch hours): a script of chapters (bab), each a list of lines in the
story format (one shot per line), rendered by CeritaPanjang.

  .venv/bin/python shorts/panjang.py <run id> shorts/naskah_panjang/<script>.json
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / "pipeline"))
import cerita  # noqa: E402

# shots only the long format has (src/panjang/shots.tsx), with what each needs
PANJANG_SHOTS = {"kalender", "kartu", "angka", "gerbong", "rumah", "kantor_biasa", "klinik", "trotoar"}
PADAT = {"sepi", "sedang", "penuh"}


def baris(s):
    """Every line of the script in order, each tagged with its chapter index (bab)."""
    return [{**x, "bab": i} for i, b in enumerate(s["bab"]) for x in b["lines"]]


def check(s):
    """The script, or ValueError naming the first problem. Long-form shots are checked here, the rest by cerita.check."""
    if not s.get("bab"):
        raise ValueError("no chapters")
    for i, b in enumerate(s["bab"], 1):
        if not (b.get("judul") or "").strip() or not b.get("lines"):
            raise ValueError(f"chapter {i}: needs a title and lines")
    lines = baris(s)
    for n, x in enumerate(lines, 1):
        sh = x.get("shot") or {}
        j, where = sh.get("jenis"), f"line {n} ({x.get('text', '')[:30]!r})"
        if j == "kalender" and not isinstance(sh.get("hari"), int):
            raise ValueError(f"{where}: kalender needs hari (a number)")
        if j == "kartu" and not (sh.get("judul") and 1 <= len(sh.get("poin") or []) <= 3):
            raise ValueError(f"{where}: kartu needs judul and 1-3 poin")
        if j == "angka" and not (sh.get("nilai") and sh.get("label")):
            raise ValueError(f"{where}: angka needs nilai and label")
        if j == "gerbong" and sh.get("padat", "sedang") not in PADAT:
            raise ValueError(f"{where}: padat must be one of {sorted(PADAT)}")
    # the rest: cerita's rules (text, shots, weather, voices, sfx) with the long-form shots stood in by a known one
    stand = [{**x, "shot": {"jenis": "langit"}} if (x.get("shot") or {}).get("jenis") in PANJANG_SHOTS else x for x in lines]
    cerita.check({**s, "lines": [{k: v for k, v in x.items() if k != "bab"} for x in stand]})
    return s
