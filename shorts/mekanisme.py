"""The "how it works" format: one railway mechanism a video, a hand-built Remotion 3D composition per mechanism, the
script written by AI to the mechanism's beats. python3 shorts/mekanisme.py <run id>

Each mechanism is a reusable set: every run takes the set used longest ago (never the one just used), Opus pitches
five ideas the set can show, scores each for likely views and writes the best one, avoiding that set's earlier titles
(data/mekanisme.jsonl). Flow: pick -> Opus pitches and writes five lines (one per beat, each with the word its
motion lands on) -> Opus checks -> Gemini take (produce.voice_gemini) -> the composition renders with the take's
timings and a per-run scenery seed -> loudness -> frame check -> thumbnail -> script.json for mark_rendered.
"""
import datetime as dt, json, re, shutil, subprocess, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(ROOT / "pipeline"))
import produce  # noqa: E402
from tts import alnum  # noqa: E402
from common import GL, RUNS, load, log, save  # noqa: E402

USED = ROOT / "data" / "mekanisme.jsonl"
NONE_LEFT = 3  # exit code: no set to use (none built)

# The sets: shorts/src/mekanisme/katalog.json, one entry per built composition (the nightly asset builder adds to
# it). beats: what each of the five lines must say, in order; the composition moves on each line's key word (kunci).
# rintangan: obstacles the composition can stall on the line in the hook.
KATALOG = HERE / "src" / "mekanisme" / "katalog.json"
MEKANISME = json.loads(KATALOG.read_text())

RULES = """Kamu penulis Shorts kereta api (penonton Indonesia) untuk format "cara kerja": satu mekanisme kereta dijelaskan dalam animasi 3D yang SUDAH JADI, durasi 1-2 menit (dibacakan narator yang hidup, tidak terburu-buru), lima bagian.

Hook (hasil riset 6 detik pertama Shorts 35-79 juta views, WAJIB):
- Kalimat pertama dimulai dengan AKSI yang sedang terlihat dan taruhannya, bukan keadaan, bukan pertanyaan, bukan perkenalan. Contoh POLA (jangan disalin, tulis kalimatmu sendiri untuk mekanisme ini): "Kereta ini meluncur ke arah truk yang mogok... dan remnya tidak akan sempat." DILARANG membuka dengan "Ada...", "Pernahkah...", "Tahukah kamu", "Apa jadinya".
- Bahaya atau keanehan terasa dalam 1,5 detik pertama.
- Kalimat kedua langsung memberi kejutan atau kunci rasa penasaran (mis. kereta tidak punya setir).
- Tanpa ajakan komentar/subscribe; bagian 5 menutup tuntas dan nyambung bila video diulang.

Aturan lain:
- Tepat 5 bagian ("lines"), satu per BEAT di bawah, urutannya sama. Tiap bagian 2-4 kalimat (30-45 kata): jelaskan lebih dalam, angka, perbandingan yang mudah dibayangkan, kenapa dibuat begitu. Total 160-210 kata. Bahasa lisan yang enak dibaca narator: bercerita, ada kejutan dan pertanyaan yang langsung dijawab, tidak kaku, kalimat tidak terlalu panjang.
- Tiap bagian punya "kunci": SATU kata yang ADA PERSIS di bagian itu (sebaiknya di kalimat pertamanya), saat gerakan beat itu terjadi.
- Tiap bagian punya "emosi": salah satu dari panik, tegang, serius, kagum, senang, lega, kaget.
- Fakta harus benar; pakai fakta yang diberikan, boleh cek web. Skenario hook boleh hipotetis, jangan sebut kecelakaan nyata atau menyalahkan perusahaan/instansi nyata, jangan menakut-nakuti orang naik kereta.
- Bila "rintangan_pilihan" tidak kosong: pilih satu sebagai "rintangan" dan sebut di kalimat pertama. Bila kosong: "rintangan" = null.
- Judul YouTube: rasa penasaran, maks 70 karakter, 1 emoji, tanpa clickbait palsu. Deskripsi 2 paragraf: penjelasan, lalu catatan bahwa ini ilustrasi animasi (sebut cara kerja sebenarnya di jalur modern bila relevan).
- Jangan mengulang judul yang sudah pernah dibuat.
{YT_POLICY}

Kalau ada "ide_terpilih", tulis ide itu (boleh dipertajam, jangan diganti); "kandidat" cukup berisi ide itu. Kalau tidak ada: pilih ide dulu. Set animasi ini sudah pernah dipakai (lihat "judul_set_ini_sebelumnya"), jadi cari SUDUT BARU yang tetap bisa diperagakan beat yang sama (skenario, pertanyaan, angka, atau jenis kereta lain), bukan mengulang. Tulis 5 kandidat, beri skor potensi views 1-10 (hook aksi+taruhan di 1,5 detik, rasa penasaran, relevan untuk penonton Indonesia, belum pernah dibuat), lalu tulis naskah untuk kandidat dengan skor tertinggi.
"thumb": 2-4 kata huruf besar untuk thumbnail, inti rasa penasarannya (mis. "TANPA SETIR?!").

Balas HANYA JSON:
{"kandidat":[{"ide":"...","skor":8,"alasan":"..."}, ...5],
 "rintangan":"...","yt_title":"...","thumb":"...","description":"...","tags":["8-12 tag"],
 "lines":[{"text":"...","kunci":"...","emosi":"..."}, ...5]}"""

CHECK = """Kamu editor Shorts kereta. Kamu menerima naskah format "cara kerja" (5 bagian, satu per beat) beserta beat, fakta dan aturan. Periksa dan PERBAIKI langsung:
1. Fakta salah atau dilebihkan -> perbaiki (boleh cek web).
2. Kalimat pertama harus aksi + taruhan yang terlihat (bukan "Ada...", bukan pertanyaan); kalau lemah, tulis ulang lebih tajam.
3. Tiap "kunci" harus satu kata yang ada persis di bagiannya; tiap bagian harus sesuai beat-nya, 2-4 kalimat; total 160-210 kata (video 1-2 menit).
4. Aturan YouTube dan larangan (kecelakaan nyata, menakut-nakuti, CTA) dipatuhi.
Balas HANYA JSON: {"issues":["apa yang kamu ubah"],"script":{...naskah lengkap dengan skema yang sama...}}"""


def history():
    return [json.loads(l) for l in USED.read_text().splitlines() if l.strip()] if USED.exists() else []


def unused():
    """Built sets that have no video yet. Each set gets ONE video: a second one with the same animation looks like a reupload."""
    done = {h["mekanisme"] for h in history()}
    return [k for k in MEKANISME if k not in done]


def next_mechanism():
    """The oldest built set without a video, or None."""
    return next(iter(unused()), None)


def words(text):
    return text.split()


def check_script(s, m):
    """Raises on a script the composition cannot follow."""
    lines = s.get("lines") or []
    if len(lines) != 5:
        raise ValueError(f"need 5 lines, got {len(lines)}")
    n = sum(len(words(x["text"])) for x in lines)
    if not 140 <= n <= 240:  # read at ~2.1-2.5 words/s: 1-2 minutes
        raise ValueError(f"{n} words, want 160-210")
    for i, x in enumerate(lines):
        if alnum(x.get("kunci", "").lower()) not in {alnum(w.lower()) for w in words(x["text"])}:
            raise ValueError(f"line {i + 1}: key word {x.get('kunci')!r} not in {x['text']!r}")
        if x.get("emosi") not in produce.EMOSI:
            x["emosi"] = "tegang"
    if re.match(r"\s*(ada|pernah|tahukah|apa jadinya|bagaimana)\b", lines[0]["text"], re.I):
        raise ValueError(f"line 1 opens with a state or question: {lines[0]['text']!r}")
    if not m["rintangan"]:
        s["rintangan"] = None
    elif s.get("rintangan") not in m["rintangan"]:
        s["rintangan"] = m["rintangan"][0]
    hit = produce.policy_hit(" ".join(x["text"] for x in lines) + " " + s.get("yt_title", ""))
    if hit:
        raise ValueError(f"YouTube policy word {hit!r}")
    return s


def write(key, m, idea=None):
    brief = {"mekanisme": m["topik"], "beat": m["beats"], "fakta": m["fakta"], "rintangan_pilihan": m["rintangan"],
             "judul_yang_sudah_pernah_dibuat": produce.previous_titles(),
             "judul_set_ini_sebelumnya": [h["title"] for h in history() if h["mekanisme"] == key]}
    if idea and idea.get("mekanisme") == key:  # the evening research already chose the angle: write that one
        brief["ide_terpilih"] = {k: idea.get(k) for k in ("topic", "angle", "hook", "yt_title", "alasan")}
    system = RULES.replace("{YT_POLICY}", produce.YT_POLICY)
    draft = produce.opus(system, json.dumps(brief, ensure_ascii=False))
    for k in sorted(draft.get("kandidat", []), key=lambda k: -float(k.get("skor") or 0)):
        log(f"ide {k.get('skor')}: {k.get('ide')}")
    checked = produce.opus(CHECK, json.dumps({"naskah": draft, **brief, "aturan": system}, ensure_ascii=False))
    for i in checked.get("issues", []):
        log("fixed:", i)
    s = checked.get("script") or draft
    try:
        return check_script(s, m)
    except ValueError as e:  # one more pass with the reason
        log("script rejected:", e)
        again = produce.opus(CHECK, json.dumps({"naskah": s, **brief, "aturan": system, "masalah": str(e)}, ensure_ascii=False))
        return check_script(again.get("script") or s, m)


def thumbnail(d, text):
    """The hook's frame (1.2 s in) with 2-4 words in big type (composition Thumb): thumbnail.jpg for the upload."""
    pub = d / "public"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "1.2", "-i", str(d / "final.mp4"), "-frames:v", "1", str(pub / "thumb-frame.jpg")], check=True)
    subprocess.run(["npx", "remotion", "still", "Thumb", str(d / "thumbnail.jpg"), f"--props={json.dumps({'src': 'thumb-frame.jpg', 'text': text})}",
                    f"--public-dir={pub}", "--jpeg-quality=88", "--log=error"], cwd=HERE, check=True, timeout=600)


def key_time(line, kunci):
    k = alnum(kunci.lower())
    return next((w["s"] for w in line["words"] if alnum(w["w"].lower()) == k), line["at"] + 0.6)


def main(rid, idea=None):
    # the evening research's pick for this slot; a set that does not exist (the night's build failed) falls back
    key = idea["mekanisme"] if idea and idea.get("mekanisme") in unused() else next_mechanism()
    if not key:
        log("every built mechanism has had its video, this slot is skipped")
        sys.exit(NONE_LEFT)
    m = MEKANISME[key]
    d = RUNS / rid
    pub = d / "public"
    pub.mkdir(parents=True, exist_ok=True)
    print("STAGE naskah", flush=True)
    log(f"mekanisme: {key}")
    if idea and idea.get("mekanisme") != key:
        log(f"idea's set {idea.get('mekanisme')!r} is not built, using {key}")
    s = write(key, m, idea)
    save(d / "script.draft.json", s)
    print("STAGE suara", flush=True)
    take = {"title": s["yt_title"], "mode": "fakta", "ending": "loop", "pelan": True,
            "scenes": [{"text": x["text"], "emosi": x["emosi"]} for x in s["lines"]]}
    p = produce.voice_gemini(take, d, pub)
    fps = p["fps"]
    lines = []
    for x, sc in zip(s["lines"], p["scenes"]):
        line = {"text": x["text"], "at": sc["from"] / fps,
                "words": [{"w": w["w"], "s": round((sc["from"] + w["s"]) / fps, 3)} for w in sc["words"]]}
        line["kunci"] = key_time(line, x["kunci"])
        lines.append(line)
    seed = sum(map(ord, rid)) % 997  # a different countryside each run
    naskah = {"voice": "voice.mp3", "length": p["frames"] / fps, "rintangan": s["rintangan"], "seed": seed, "lines": lines}
    save(d / "naskah.json", naskah)
    for f in ("Anton-Regular.ttf", "Montserrat.ttf"):
        shutil.copy(HERE / "public" / f, pub)
    shutil.copytree(HERE / "public" / "sfx", pub / "sfx", dirs_exist_ok=True)
    (pub / "wesel").mkdir(exist_ok=True)
    shutil.copy(HERE / "public" / "wesel" / "horn.wav", pub / "wesel")
    print("STAGE render", flush=True)
    t0 = time.time()
    raw = d / "render.mp4"
    cmd = ["npx", "remotion", "render", m["komposisi"], str(raw), f"--props={d / 'naskah.json'}", f"--public-dir={pub}",
           "--concurrency=3", "--timeout=180000", "--crf=20", "--log=error"]
    try:
        subprocess.run(cmd + [f"--gl={GL}"], cwd=HERE, check=True, timeout=7 * 3600)  # on the CPU a 1-2 minute set renders for hours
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
    # one frame from the middle of each line: dark or flat ones fail the run (the slot falls back); contact.jpg stays
    ends = [round(x["at"] * 30) for x in lines[1:]] + [round(naskah["length"] * 30)]
    bad = produce.frame_check(d / "final.mp4", [{"from": round(x["at"] * 30), "frames": e - round(x["at"] * 30)} for x, e in zip(lines, ends)])
    if bad:
        raise RuntimeError("render looks empty: " + "; ".join(bad))
    thumbnail(d, s.get("thumb") or s["yt_title"])
    save(d / "script.json", {
        "title": s["yt_title"], "yt_title": s["yt_title"], "description": s["description"], "tags": s.get("tags", []),
        "sources": m["sumber"], "scenes": [{"text": x["text"]} for x in s["lines"]], "style": "mekanisme", "mekanisme": key})
    with open(USED, "a") as fh:
        fh.write(json.dumps({"run": rid, "mekanisme": key, "title": s["yt_title"], "at": dt.datetime.now().isoformat()},
                            ensure_ascii=False) + "\n")
    log("done:", d / "final.mp4", f"{length:.1f} s")


if __name__ == "__main__":
    a = sys.argv[1:]
    if a == ["--next"]:  # what the server asks before trying this format
        print(next_mechanism() or "")
    else:  # <run id> [--idea <ideas file> <slot>]
        idea = None
        if "--idea" in a:
            k = a.index("--idea")
            idea = next((i for i in load(a[k + 1]).get("ideas", []) if i.get("slot") == a[k + 2]), None)
        main(a[0], idea)
