"""Story Shorts: a script of short sentences, one shot each (the AGOY360 pilot format), rendered by CeritaKereta.

  .venv/bin/python shorts/cerita.py <run id> shorts/naskah_cerita/<script>.json

The script names, per sentence, a shot (JENIS, see src/cerita/shots.tsx), the weather, an sfx from public/sfx and the
narrator's emotion. check -> one Gemini take (Charon, the fast storyteller style) -> whisper times onto the lines ->
render -> loudness -> frame check -> a copy in the files share's test folder.
"""
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "pipeline"))

FPS = 30
SHOTS_TS = HERE / "src" / "cerita" / "shots.tsx"
PEMERAN_TS = HERE / "src" / "kit3d" / "tokoh" / "pemeran.tsx"
ARMADA_TS = HERE / "src" / "kit3d" / "kereta" / "armada.tsx"
TAMBAHAN_TS = HERE / "src" / "cerita" / "tambahan" / "index.ts"


def _keys(src, name):
    """The keys of `export const <name> ... = { ... };` in TypeScript source (two-space indented entries)."""
    i = src.find(f"export const {name}")
    if i < 0:
        return set()
    block = src[i:]
    return set(re.findall(r"^  ([a-z_0-9]+):", block[:block.find("\n};")], re.M))


def jenis_terdaftar():
    """Every shot the composition knows: the built vocabulary (shots.tsx) and the nightly additions (tambahan/)."""
    return _keys(SHOTS_TS.read_text(), "SHOTS") | _keys(TAMBAHAN_TS.read_text(), "TAMBAHAN")


def pemeran_terdaftar():
    """The people a story may cast (kit3d/tokoh/pemeran.tsx PEMERAN)."""
    return _keys(PEMERAN_TS.read_text(), "PEMERAN")


def kereta_terdaftar():
    """The trains a story may run (kit3d/kereta/armada.tsx KERETA_ID)."""
    return _keys(ARMADA_TS.read_text(), "KERETA_ID")


def tebak_pemeran(nama, t):
    """Who a character is when the script does not say: from the name, then the voice."""
    n = nama.lower().split()
    if t.get("topi") == "masinis":
        return "masinis"
    if {"nenek", "mbah", "eyang", "oma"} & set(n):
        return "nenek"
    if {"bu", "ibu", "bude", "tante", "mpok"} & set(n):
        return "ibu"
    if {"pak", "bapak", "pakde", "kakek", "haji"} & set(n):
        return "bapak"
    if {"mbak", "neng", "teh"} & set(n) or t.get("suara") in SUARA_PEREMPUAN:
        return "gadis"
    return "pemuda"


def rapikan_tokoh(tokoh):
    """Every character with a pemeran the renderer knows, in place."""
    known, tokoh = pemeran_terdaftar(), tokoh or {}
    for nama, t in tokoh.items():
        if t.get("pemeran") not in known:
            t["pemeran"] = tebak_pemeran(nama, t)
    return tokoh


def pilih_shot(s):
    """The script as rendered: a line's shot_baru when that shot was built, else its fallback shot."""
    known = jenis_terdaftar()
    lines = []
    for x in s["lines"]:
        x = dict(x)
        baru = x.pop("shot_baru", None)
        if baru and baru.get("jenis") in known:
            x["shot"] = baru
        lines.append(x)
    return {**s, "lines": lines}


SUARA_PEREMPUAN = {"Leda", "Kore", "Aoede", "Sulafat", "Zephyr", "Callirrhoe", "Autonoe", "Despina", "Erinome", "Laomedeia", "Achernar", "Gacrux", "Pulcherrima", "Vindemiatrix"}  # Gemini's female voices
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
JEDA = 0.25  # seconds of silence around a character's line spliced into the narration
# The narration's pace: Gemini's own pace varies take to take (70 s and 84 s for the same script), so each take is
# slowed to about TARGET_WPS words a second when faster; the user found ~2.9 too fast (2026-12-12).
TARGET_WPS = 2.4


def tempo_untuk(words, seconds):
    """The speed to play a take at: slower when faster than TARGET_WPS, never below 0.8x, never sped up."""
    return round(min(1.0, max(0.8, TARGET_WPS / (words / seconds))), 3)


def check(s):
    """The script, or ValueError naming the first bad line. Runs before the Gemini call."""
    if s.get("mekanisme") not in SETS_PY:
        raise ValueError(f"mekanisme {s.get('mekanisme')!r} has no entry in src/cerita/sets.tsx")
    tokoh = s.get("tokoh") or {}
    if s.get("kereta") is not None and s["kereta"] not in kereta_terdaftar():
        raise ValueError(f"kereta {s['kereta']!r} not in {sorted(kereta_terdaftar())}")
    for nama, t in tokoh.items():
        if t.get("pemeran") is not None and t["pemeran"] not in pemeran_terdaftar():
            raise ValueError(f"tokoh {nama!r}: pemeran {t['pemeran']!r} not in {sorted(pemeran_terdaftar())}")
    jenis = jenis_terdaftar()
    if not s.get("lines"):
        raise ValueError("no lines")
    if s.get("waktu") not in (None, "pagi", "siang", "sore", "malam"):
        raise ValueError(f"waktu {s.get('waktu')!r}")
    for i, x in enumerate(s["lines"], 1):
        sh = x.get("shot") or {}
        j = sh.get("jenis")
        where = f"line {i} ({x.get('text', '')[:30]!r})"
        if not (x.get("text") or "").strip():
            raise ValueError(f"{where}: empty text")
        if j not in jenis:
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
        if x.get("suara") and not (tokoh.get(x["suara"]) or {}).get("suara"):
            raise ValueError(f"{where}: spoken by {x['suara']!r}, who has no voice (tokoh.<name>.suara)")
        if x.get("sfx") and not (SFX_DIR / f"{x['sfx']}.wav").exists():
            raise ValueError(f"{where}: no public/sfx/{x['sfx']}.wav")
    return s


def _line(x, at, words):
    return {"text": x["text"], "at": at, "words": words, "shot": x["shot"], "cuaca": x["cuaca"],
            "sfx": x.get("sfx", ""), **({"suara": x["suara"]} if x.get("suara") else {}), **({"kuning": x["kuning"]} if x.get("kuning") else {})}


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


def perlambat(p, f):
    """A take's timings (frames) when its audio is played at speed f (< 1 = slower)."""
    st = lambda v: round(v / f)
    return {**p, "frames": st(p["frames"]),
            "scenes": [{**x, "from": st(x["from"]), "words": [{**w, "s": st(w["s"])} for w in x["words"]]} for x in p["scenes"]]}


def gabung(s, pn, pcs):
    """The narrator's take (pn: its scenes are the lines without a speaker, in order) and each character line's own
    take (pcs: line index -> take) -> one scene list for every line, and the cuts for the audio: (t, pause, length),
    t in the narrator's own time. A character's line goes in just before the narrator's next line."""
    fps, narr = pn["fps"], iter(pn["scenes"])
    rows = [("c", i, pcs[i]) if x.get("suara") else ("n", i, next(narr)) for i, x in enumerate(s["lines"])]
    cuts, scenes, shift = [], [], 0
    for k, (kind, i, sc) in enumerate(rows):
        if kind == "n":
            scenes.append({"from": sc["from"] + shift, "words": sc["words"]})
            continue
        nxt = next((r[2]["from"] for r in rows[k + 1:] if r[0] == "n"), pn["frames"])
        dc = sc["frames"] / fps
        cuts.append((nxt / fps, JEDA, dc))
        scenes.append({"from": nxt + shift + round(JEDA * fps), "words": sc["scenes"][0]["words"]})
        shift += round((2 * JEDA + dc) * fps)
    return {"fps": fps, "frames": pn["frames"] + shift, "scenes": scenes}, cuts


SR = 48000


def pcm(f):
    """An audio file -> mono int16 samples at SR."""
    import subprocess
    import numpy as np
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.int16)


def sunyi(a, t, cari=1.0, win=0.03):
    """The first quiet moment (two quiet 30 ms windows in a row) at or after t s in samples a, t if none within cari s.
    whisper's word starts run early, so a splice at the next line's start can land inside the last word before it."""
    import numpy as np
    n = round(win * SR)
    x = a[round(t * SR):round((t + cari) * SR) + n].astype(float)
    k = len(x) // n
    if k < 2:
        return t
    rms = np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1))
    loud = np.sqrt((a.astype(float) ** 2).mean()) or 1
    q = rms < 0.1 * loud
    hit = next((j for j in range(k - 1) if q[j] and q[j + 1]), None)
    return t if hit is None else t + hit * win


def keras(a, mulai, akhir):
    """How loud the voice (samples a) is between two times, 0-1 at FPS values a second: what the speaker's mouth follows."""
    import numpy as np
    n = SR // FPS
    x = a[round(mulai * SR):round(akhir * SR)].astype(float)
    k = len(x) // n
    if not k:
        return []
    rms = np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1))
    puncak = np.percentile(rms, 92) or 1
    hasil = [round(float(min(max(v / puncak - 0.1, 0) / 0.7, 1)), 2) for v in rms]
    j = k
    while j and hasil[j - 1] > 0:
        j -= 1
    if k - j < 6 and j >= 6 and not any(hasil[j - 6:j]):  # a blip after the pause at the end: the next line starting
        hasil[j:] = [0.0] * (k - j)
    return hasil


def isi_keras(lines, a, length):
    """The loudness of every line a character speaks, in place."""
    for x, akhir in zip(lines, [y["at"] for y in lines[1:]] + [length]):
        if x.get("suara"):
            x["keras"] = keras(a, x["at"], akhir)
    return lines


def rapikan(s, pn, a):
    """Move each narrator line that follows a character's line to start after the narration's quiet gap (samples a),
    so the character clip spliced there never cuts a word. pn is changed in place; words keep their own times."""
    fps, k, ns = pn["fps"], 0, pn["scenes"]
    for x in s["lines"]:
        if not x.get("suara"):
            k += 1
            continue
        if not 0 < k < len(ns):
            continue
        sc = ns[k]
        d = round(sunyi(a, sc["from"] / fps) * fps) - sc["from"]
        if d > 0:
            sc["from"] += d
            sc["words"] = [{**w, "s": w["s"] - d} for w in sc["words"]]
    return pn


def sambung(narr, clips, cuts, out):
    """Splice the character clips (mp3 files, in cut order) into the narration (mp3) at the cuts -> out (mp3)."""
    import subprocess
    import numpy as np
    a, parts, at = pcm(narr), [], 0
    for f, (t, jeda, _) in zip(clips, cuts):
        cut = min(round(t * SR), len(a))
        gap = np.zeros(round(jeda * SR), np.int16)
        parts += [a[at:cut], gap, pcm(f), gap]
        at = cut
    parts.append(a[at:])
    raw = np.concatenate(parts).tobytes()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-ar", "48000", "-b:a", "192k", str(out)],
                   input=raw, check=True)


ARSIP = Path("/mnt/data/share/Konten Automation Sigit/1. YouTube - Andai Kereta/Uji Coba/Cerita Masinis")


def main(rid, script, produksi=False):
    """One story Short: runs/<rid>/final.mp4 (+ naskah.json, script.json for the upload). A test run (produksi False)
    also gets a copy with its description in ARSIP; a production run gets a thumbnail and leaves archiving to the
    hourly copy. script: a path, or the script itself (an evening idea's)."""
    import json, shutil, subprocess, time
    from common import GL, RUNS, load, log, save
    import produce
    import tts
    s = check(pilih_shot(script if isinstance(script, dict) else load(script)))
    d = RUNS / rid
    pub = d / "public"
    pub.mkdir(parents=True, exist_ok=True)
    save(d / "script.draft.json", s)
    print("STAGE suara", flush=True)
    produce.MAX_LEN = 1e9  # the format runs 70-90 s; voice_gemini would otherwise speed a take over 46 s up
    # the narrator: Charon in the mechanism Shorts' unhurried, lively storyteller style (the user's pick); the lines a
    # character speaks are left out and read by that character's own voice, then spliced in
    take = {"title": s["title"], "mode": "fakta", "ending": "loop", "pelan": True,
            "scenes": [{"text": x["text"], "emosi": x.get("emosi", "serius")} for x in s["lines"] if not x.get("suara")]}
    pn = produce.voice_gemini(take, d, pub)
    tempo = tempo_untuk(sum(len(x["text"].split()) for x in take["scenes"]), pn["frames"] / pn["fps"])
    if tempo < 1:
        log(f"narration slowed to {tempo}x")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(pub / "voice.mp3"), "-af", f"atempo={tempo}", "-ar", "48000", "-b:a", "192k",
                        str(d / "voice-slow.mp3")], check=True)
        shutil.move(d / "voice-slow.mp3", pub / "voice.mp3")
        pn = perlambat(pn, tempo)
    pcs, clips, style = {}, [], produce.GEMINI_STYLE
    for i, x in enumerate(s["lines"]):
        if not x.get("suara"):
            continue
        who = s["tokoh"][x["suara"]]
        dc = d / f"suara-{i}"
        (dc / "public").mkdir(parents=True, exist_ok=True)
        tts.GEMINI_VOICE = who["suara"]
        produce.GEMINI_STYLE = who.get("gaya") or "Say this line in Indonesian in character, as an ordinary person in the scene, never as a narrator"
        try:
            pcs[i] = produce.voice_gemini({"title": s["title"], "mode": "fakta", "scenes": [{"text": x["text"], "emosi": x.get("emosi", "kaget")}]},
                                          dc, dc / "public")
        finally:
            produce.GEMINI_STYLE = style
        clips.append(dc / "public" / "voice.mp3")
    p, cuts = gabung(s, rapikan(s, pn, pcm(pub / "voice.mp3")), pcs)
    if cuts:
        sambung(pub / "voice.mp3", clips, cuts, d / "voice-all.mp3")
        shutil.move(d / "voice-all.mp3", pub / "voice.mp3")
    naskah = {"voice": "voice.mp3", "length": p["frames"] / p["fps"], "mekanisme": s["mekanisme"], "tokoh": rapikan_tokoh(s["tokoh"]), **({"kereta": s["kereta"]} if s.get("kereta") else {}),
              "lines": isi_keras(lines_from_take(s, p), pcm(pub / "voice.mp3"), p["frames"] / p["fps"]), **({"waktu": s["waktu"]} if s.get("waktu") else {})}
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
    save(d / "script.json", {"title": s["title"], "yt_title": s.get("yt_title") or s["title"], "description": s["description"],
                             "tags": s.get("tags", []), "sources": s.get("sources", []),
                             "scenes": [{"text": x["text"]} for x in s["lines"]], "style": "cerita", "mekanisme": s["mekanisme"]})
    if produksi:
        import mekanisme
        mekanisme.thumbnail(d, s.get("thumb") or s.get("yt_title") or s["title"])
        log("done:", d / "final.mp4", f"{length:.1f} s")
        return d / "final.mp4"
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
    return {"voice": "", "length": round(len(lines) * per, 3), "mekanisme": s["mekanisme"], "tokoh": rapikan_tokoh(s["tokoh"]), **({"kereta": s["kereta"]} if s.get("kereta") else {}),
            "lines": lines}


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) == 4 and a[1] == "--idea":  # production: <rid> --idea <ideas file> <slot>
        from common import load
        idea = next((i for i in load(a[2]).get("ideas", []) if i.get("slot") == a[3] and i.get("script")), None)
        if not idea:
            sys.exit(f"no story idea for {a[3]} in {a[2]}")
        main(a[0], {**idea["script"], "yt_title": idea.get("yt_title"), "description": idea.get("description", ""),
                    "tags": idea.get("tags", []), "sources": idea.get("sources", []), "thumb": idea.get("thumb")}, produksi=True)
    elif len(a) == 2:
        main(a[0], Path(a[1]))
    else:
        sys.exit(__doc__)
