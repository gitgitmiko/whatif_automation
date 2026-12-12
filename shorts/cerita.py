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
         "langit", "roda", "kolong", "hp", "set", "perlintasan", "nerobos", "motor_rel", "banding"}
MODES = {"masuk_peron": {"pas", "kebablasan", "ngerem_jauh"}, "roda": {"berputar", "terkunci", "pasir"},
         "hp": {"video", "grup"}, "perlintasan": {"depan", "antre", "rel"}, "nerobos": {"lolos", "nyangkut"},
         "motor_rel": {"mati", "datang", "lompat", "terseret"}}
TEMPAT = {"peron", "perlintasan"}
CUACA = {"cerah", "gerimis", "deras"}
EXPRS = {"biasa", "kaget", "takut", "lega", "fokus", "marah", "senang", "datar"}  # kit3d/person.tsx EXPRS
SETS_PY = {"pasir_lokomotif", "rem", "palang_perlintasan"}  # src/cerita/sets.tsx SETS
# the beats of each set that are on its explainer stage (sets.tsx `panggung`): a story may cut only to those, through
# its own camera; the set's world shots are in the set's own published video
STAGE_BEATS = {"pasir_lokomotif": {2, 3, 4}, "rem": {3, 4}, "palang_perlintasan": {2, 3}}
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
        if j == "banding" and not (sh.get("item") and all(isinstance(i.get("panjang"), (int, float)) and 0 < i["panjang"] <= 1
                                                       and i.get("label") for i in sh["item"])):
            raise ValueError(f"{where}: a comparison needs item [{{label, teks, panjang 0-1}}]")
        if j == "hp" and not sh.get("pesan"):
            raise ValueError(f"{where}: a phone shot needs pesan")
        if j == "set" and sh.get("beat") not in range(1, 6):
            raise ValueError(f"{where}: set beat {sh.get('beat')!r} not 1-5")
        if j == "set" and sh.get("set", s["mekanisme"]) not in SETS_PY:
            raise ValueError(f"{where}: set {sh.get('set')!r} has no entry in src/cerita/sets.tsx")
        if j == "set" and sh.get("beat") not in STAGE_BEATS[sh.get("set", s["mekanisme"])]:
            raise ValueError(f"{where}: beat {sh.get('beat')} of {sh.get('set', s['mekanisme'])} is not on its stage")
        if sh.get("tempat", "peron") not in TEMPAT:
            raise ValueError(f"{where}: tempat {sh.get('tempat')!r} not in {sorted(TEMPAT)}")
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


ARSIP = Path("/mnt/data/share/Konten Automation Sigit/1. YouTube - Andai Kereta/Uji Coba/Cerita Masinis")


def main(rid, script):
    """One story Short: runs/<rid>/final.mp4 (+ naskah.json, script.json) and a copy with its description in ARSIP."""
    import json, shutil, subprocess, time
    from common import GL, RUNS, load, log, save
    import produce
    import tts
    s = check(load(script))
    d = RUNS / rid
    pub = d / "public"
    pub.mkdir(parents=True, exist_ok=True)
    save(d / "script.draft.json", s)
    print("STAGE suara", flush=True)
    tts.GEMINI_VOICE = produce.PELAN_VOICE  # Charon, the voice the user picked, in the fast storyteller style
    produce.MAX_LEN = 1e9  # the pilot format runs 70-90 s; voice_gemini would otherwise speed a take over 46 s up
    take = {"title": s["title"], "mode": "fakta", "ending": "loop", "scenes": [{"text": x["text"], "emosi": x.get("emosi", "serius")} for x in s["lines"]]}
    p = produce.voice_gemini(take, d, pub)
    naskah = {"voice": "voice.mp3", "length": p["frames"] / p["fps"], "mekanisme": s["mekanisme"], "tokoh": s["tokoh"],
              "lines": lines_from_take(s, p)}
    save(d / "naskah.json", naskah)
    for f in ("Anton-Regular.ttf", "Montserrat.ttf"):
        shutil.copy(HERE / "public" / f, pub)
    shutil.copytree(SFX_DIR, pub / "sfx", dirs_exist_ok=True)
    print("STAGE render", flush=True)
    t0, raw = time.time(), d / "render.mp4"
    cmd = ["npx", "remotion", "render", "CeritaKereta", str(raw), f"--props={d / 'naskah.json'}", f"--public-dir={pub}",
           "--concurrency=3", "--timeout=180000", "--crf=20", "--log=error"]
    try:
        subprocess.run(cmd + [f"--gl={GL}"], cwd=HERE, check=True, timeout=7 * 3600)
    except subprocess.CalledProcessError:
        if GL == "swangle":
            raise
        log(f"render with --gl={GL} failed, again on the CPU (swangle)")
        subprocess.run(cmd + ["--gl=swangle"], cwd=HERE, check=True, timeout=7 * 3600)
    log(f"render: {time.time() - t0:.0f} s")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
                    "-ar", "48000", "-b:a", "192k", str(d / "final.mp4")], check=True)
    raw.unlink()
    shutil.rmtree(pub / "sfx", ignore_errors=True)
    length = produce.duration(d / "final.mp4")
    if abs(length - naskah["length"]) > 1:
        raise RuntimeError(f"render is {length:.1f} s, the take {naskah['length']:.1f} s")
    lines = naskah["lines"]
    ends = [round(x["at"] * FPS) for x in lines[1:]] + [round(naskah["length"] * FPS)]
    bad = produce.frame_check(d / "final.mp4", [{"from": round(x["at"] * FPS), "frames": e - round(x["at"] * FPS)} for x, e in zip(lines, ends)])
    if bad:
        raise RuntimeError("render looks empty: " + "; ".join(bad))
    save(d / "script.json", {"title": s["title"], "yt_title": s["title"], "description": s["description"],
                             "scenes": [{"text": x["text"]} for x in s["lines"]], "style": "cerita", "mekanisme": s["mekanisme"]})
    ARSIP.mkdir(parents=True, exist_ok=True)
    out = ARSIP / f"{rid}.mp4"
    shutil.copy(d / "final.mp4", out)
    (ARSIP / f"{rid}-deskripsi.txt").write_text(f"{s['title']}\n\n{s['description']}\n", encoding="utf-8")
    log("done:", d / "final.mp4", f"{length:.1f} s", "->", out)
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


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) != 2:
        sys.exit(__doc__)
    main(a[0], Path(a[1]))
