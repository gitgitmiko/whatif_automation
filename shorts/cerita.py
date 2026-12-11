"""Story Shorts: a script of short sentences, one shot each (the AGOY360 pilot format), rendered by CeritaKereta.

  .venv/bin/python shorts/cerita.py <run id> shorts/naskah_cerita/<script>.json

The script names, per sentence, a shot (JENIS, see src/cerita/shots.tsx), the weather, an sfx from public/sfx and the
narrator's emotion. check -> one Gemini take (Charon, the fast storyteller style) -> whisper times onto the lines ->
render -> loudness -> frame check -> a copy in the files share's test folder.
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "pipeline"))

FPS = 30
JENIS = {"peron", "dua_tokoh", "wajah", "kabin", "lewat", "masuk_peron", "samping", "rel_rendah", "dua_kereta",
         "langit", "roda", "kolong", "hp", "set"}
MODES = {"masuk_peron": {"pas", "kebablasan", "ngerem_jauh"}, "roda": {"berputar", "terkunci", "pasir"},
         "hp": {"video", "grup"}}
CUACA = {"cerah", "gerimis", "deras"}
EXPRS = {"biasa", "kaget", "takut", "lega", "fokus", "marah", "senang", "datar"}  # kit3d/person.tsx EXPRS
SETS_PY = {"pasir_lokomotif"}  # src/cerita/sets.tsx SETS
SFX_DIR = HERE / "public" / "sfx"
MIN_LINE = 0.5  # seconds: a line whose take times collapse still gets a visible shot


def check(s):
    """The script, or ValueError naming the first bad line. Runs before the Gemini call."""
    if s.get("mekanisme") not in SETS_PY:
        raise ValueError(f"mekanisme {s.get('mekanisme')!r} has no entry in src/cerita/sets.tsx")
    tokoh = s.get("tokoh") or {}
    if not s.get("lines"):
        raise ValueError("no lines")
    for i, x in enumerate(s["lines"], 1):
        sh = x.get("shot") or {}
        j = sh.get("jenis")
        where = f"line {i} ({x.get('text', '')[:30]!r})"
        if not (x.get("text") or "").strip():
            raise ValueError(f"{where}: empty text")
        if j not in JENIS:
            raise ValueError(f"{where}: unknown shot {j!r}")
        if j in MODES and sh.get("mode", next(iter(sorted(MODES[j])))) not in MODES[j]:
            raise ValueError(f"{where}: mode {sh.get('mode')!r} not in {sorted(MODES[j])}")
        if x.get("cuaca") not in CUACA:
            raise ValueError(f"{where}: cuaca {x.get('cuaca')!r}")
        for k in ("expr", "expr_kiri", "expr_kanan"):
            if k in sh and sh[k] not in EXPRS:
                raise ValueError(f"{where}: expression {sh[k]!r}")
        for k in ("tokoh", "kiri", "kanan"):
            if k in sh and sh[k] not in tokoh:
                raise ValueError(f"{where}: tokoh {sh[k]!r} not in {sorted(tokoh)}")
        if j == "hp" and not sh.get("pesan"):
            raise ValueError(f"{where}: a phone shot needs pesan")
        if j == "set" and sh.get("beat") not in range(1, 6):
            raise ValueError(f"{where}: set beat {sh.get('beat')!r} not 1-5")
        if x.get("sfx") and not (SFX_DIR / f"{x['sfx']}.wav").exists():
            raise ValueError(f"{where}: no public/sfx/{x['sfx']}.wav")
    return s


def _line(x, at, words):
    return {"text": x["text"], "at": at, "words": words, "shot": x["shot"], "cuaca": x["cuaca"],
            "sfx": x.get("sfx", ""), **({"kuning": x["kuning"]} if x.get("kuning") else {})}


def lines_from_take(s, p):
    """produce.voice_gemini's scenes (frames) -> the composition's lines (seconds), starts kept MIN_LINE apart."""
    fps, out, prev = p["fps"], [], None
    for x, sc in zip(s["lines"], p["scenes"]):
        at = sc["from"] / fps
        if prev is not None and at < prev + MIN_LINE:
            at = prev + MIN_LINE
        words = [{"w": w["w"], "s": round(max((sc["from"] + w["s"]) / fps, at), 3)} for w in sc["words"]]
        out.append(_line(x, round(at, 3), words))
        prev = at
    return out


def sample(s, per=2.4):
    """Fake even timings for the composition's defaultProps and stills: per seconds a line, words spread evenly."""
    lines = []
    for i, x in enumerate(s["lines"]):
        ws = x["text"].split()
        at = round(i * per, 3)
        lines.append(_line(x, at, [{"w": w, "s": round(at + k * (per - 0.4) / len(ws), 3)} for k, w in enumerate(ws)]))
    return {"voice": "", "length": round(len(lines) * per, 3), "mekanisme": s["mekanisme"], "tokoh": s["tokoh"],
            "lines": lines}
