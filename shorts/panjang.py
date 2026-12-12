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


JEDA_BAB = 0.7  # seconds of silence between chapters
ARSIP = Path("/mnt/data/share/Konten Automation Sigit/1. YouTube - Andai Kereta/Uji Coba/Video Panjang")


def gabung_bab(ps, jeda=JEDA_BAB):
    """Each chapter's take timings (frames) -> one timeline, chapters back to back with a pause between them."""
    fps, scenes, off = ps[0]["fps"], [], 0
    for k, p in enumerate(ps):
        scenes += [{**x, "from": x["from"] + off} for x in p["scenes"]]
        off += p["frames"] + (round(jeda * fps) if k < len(ps) - 1 else 0)
    return {"fps": fps, "frames": off, "scenes": scenes}


def bab_waktu(s, lines):
    """YouTube chapter lines ("m:ss Title", from 0:00) from the rendered lines' start times."""
    out, i = [], 0
    for b in s["bab"]:
        t = int(lines[i]["at"])
        h, m, sec = t // 3600, t % 3600 // 60, t % 60
        out.append((f"{h}:{m:02d}:{sec:02d}" if h else f"{m}:{sec:02d}") + f" {b['judul']}")
        i += len(b["lines"])
    return out


def sambung_audio(files, durations, jeda, out):
    """The chapters' voice files back to back, each padded to its timing's length, a pause between them -> out."""
    import subprocess
    import numpy as np
    SR = 48000
    parts = []
    for k, (f, dur) in enumerate(zip(files, durations)):
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(f), "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True, check=True).stdout
        a = np.frombuffer(r, np.int16)
        n = round(dur * SR)
        parts.append(np.pad(a[:n], (0, max(n - len(a), 0))))
        if k < len(files) - 1:
            parts.append(np.zeros(round(jeda * SR), np.int16))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "1", "-i", "-", "-ar", "48000", "-b:a", "192k", str(out)],
                   input=np.concatenate(parts).tobytes(), check=True)


def thumb_frame(d, pub, naskah):
    """pub/thumb-frame.jpg: the main character's most expressive close-up (else a walk or ride), rendered without captions."""
    import json, subprocess
    from common import GL
    lines = naskah["lines"]
    def score(x):
        sh = x["shot"]
        return (sh["jenis"] == "wajah" and sh.get("tokoh") == "kamu") * 2 + (sh.get("expr") in ("kaget", "takut", "senang", "panik")) * 3 + \
            (sh["jenis"] in ("trotoar", "gerbong")) * 1
    pick = max(lines, key=score)
    d, pub = d.resolve(), pub.resolve()  # remotion runs in shorts/: relative paths would point elsewhere
    props = d / "thumb-props.json"
    props.write_text(json.dumps({**naskah, "tanpaTeks": True}, ensure_ascii=False))
    subprocess.run(["npx", "remotion", "still", "CeritaPanjang", str(pub / "thumb-frame.jpg"), f"--props={props}", f"--public-dir={pub}",
                    f"--frame={round((pick['at'] + 1.2) * 30)}", f"--gl={GL}", "--jpeg-quality=92", "--log=error"], cwd=HERE, check=True, timeout=900)


def main(rid, script):
    """runs/<rid>/final.mp4 (1920x1080), thumbnail.jpg and upload.txt (title, description with chapters, tags), copied to ARSIP."""
    import shutil, subprocess, time
    from common import RUNS, load, log, save
    import produce
    s = check(load(script))
    d = RUNS / rid
    pub = d / "public"
    pub.mkdir(parents=True, exist_ok=True)
    print("STAGE suara", flush=True)
    ps, files = [], []
    for k, b in enumerate(s["bab"]):  # one take per chapter (a take has a length limit), characters spliced in
        dk = d / f"bab-{k:02d}"
        (dk / "public").mkdir(parents=True, exist_ok=True)
        p = cerita.rekam({**s, "lines": b["lines"]}, dk, dk / "public")
        ps.append(p)
        files.append(dk / "public" / "voice.mp3")
        log(f"bab {k + 1}/{len(s['bab'])}: {p['frames'] / p['fps']:.1f} s")
    P = gabung_bab(ps)
    sambung_audio(files, [p["frames"] / p["fps"] for p in ps], JEDA_BAB, pub / "voice.mp3")
    lines = cerita.lines_from_take({"lines": baris(s)}, P)
    naskah = {"voice": "voice.mp3", "length": P["frames"] / P["fps"], "mekanisme": s["mekanisme"], "tokoh": s["tokoh"], "lines": lines,
              "lebar": True, "musik": "musik/latar.mp3"}
    save(d / "naskah.json", naskah)
    for f in ("Anton-Regular.ttf", "Montserrat.ttf"):
        shutil.copy(HERE / "public" / f, pub)
    shutil.copytree(cerita.SFX_DIR, pub / "sfx", dirs_exist_ok=True)
    shutil.copytree(HERE / "public" / "musik", pub / "musik", dirs_exist_ok=True)
    print("STAGE render", flush=True)
    t0, raw = time.time(), d / "render.mp4"
    cerita.render("CeritaPanjang", d, pub, raw)
    log(f"render: {time.time() - t0:.0f} s")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(raw), "-c:v", "copy", "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
                    "-ar", "48000", "-b:a", "192k", str(d / "final.mp4")], check=True)
    raw.unlink()
    length = produce.duration(d / "final.mp4")
    if abs(length - naskah["length"]) > 1.5:
        raise RuntimeError(f"render is {length:.1f} s, the take {naskah['length']:.1f} s")
    ends = [round(x["at"] * 30) for x in lines[1:]] + [round(naskah["length"] * 30)]
    bad = produce.frame_check(d / "final.mp4", [{"from": round(x["at"] * 30), "frames": e - round(x["at"] * 30)} for x, e in zip(lines, ends)])
    if bad:
        raise RuntimeError("render looks empty: " + "; ".join(bad[:5]))
    # thumbnail: a frame of the first walk/ride shot with the main character, under the script's thumbnail words
    thumb_frame(d, pub, naskah)
    th = s.get("thumb") or {}
    import json
    props = {"src": "thumb-frame.jpg", "atas": th.get("atas", ""), "bawah": th.get("bawah", ""), "label": th.get("label", ""), "hari": th.get("hari", 100)}
    subprocess.run(["npx", "remotion", "still", "ThumbPanjang", str(d / "thumbnail.jpg"), f"--props={json.dumps(props, ensure_ascii=False)}",
                    f"--public-dir={pub}", "--jpeg-quality=90", "--log=error"], cwd=HERE, check=True, timeout=600)
    teks = (f"{s['yt_title']}\n\n{s['description']}\n\nBab:\n" + "\n".join(bab_waktu(s, lines)) +
            (("\n\nSumber:\n" + "\n".join(f"- {u}" for u in s.get("sources", [])[:6])) if s.get("sources") else "") +
            "\n\nTag: " + ", ".join(s.get("tags", [])) + "\n")
    (d / "upload.txt").write_text(teks, encoding="utf-8")
    shutil.rmtree(pub / "sfx", ignore_errors=True)
    ARSIP.mkdir(parents=True, exist_ok=True)
    for f, name in (("final.mp4", f"{rid}.mp4"), ("thumbnail.jpg", f"{rid}-thumbnail.jpg"), ("upload.txt", f"{rid}-judul-deskripsi.txt")):
        shutil.copy(d / f, ARSIP / name)
    log("done:", d / "final.mp4", f"{length / 60:.1f} menit", "->", ARSIP)


if __name__ == "__main__":
    a = sys.argv[1:]
    if len(a) != 2:
        sys.exit(__doc__)
    main(a[0], Path(a[1]))
