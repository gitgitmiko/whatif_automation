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
from tts import alnum, eja  # noqa: E402
from common import GL, RUNS, load, log, save  # noqa: E402

USED = ROOT / "data" / "mekanisme.jsonl"
KATA = (45, 70)  # words of an andai script (asked 48-62): ~20-26 s
TANYA = 16  # the question ends within this many words (~6 s); it is on screen from the first frame
DURASI = (17, 30)  # seconds an andai take may last
NONE_LEFT = 3  # exit code: no set to use (none built)

# The sets: shorts/src/mekanisme/katalog.json, one entry per built composition (the nightly asset builder adds to
# it). beats: what each of the five lines must say, in order; the composition moves on each line's key word (kunci).
# rintangan: obstacles the composition can stall on the line in the hook.
KATALOG = HERE / "src" / "mekanisme" / "katalog.json"
MEKANISME = json.loads(KATALOG.read_text())

# 2026-12-20: the "Andai Kereta" format (a what-if about trains answered with a real number, ~25 s, a loop); the
# 1-2 minute mechanism scripts fell to 1-2 thousand views. Every set left unused is an andai set.
RULES = """Kamu penulis Shorts "Andai Kereta" (penonton Indonesia): satu PENGANDAIAN tentang kereta dijawab dengan hitungan/fakta nyata, diperagakan animasi 3D yang SUDAH JADI, durasi sekitar 25 detik, dibacakan narator yang hidup. Video ini LOOP: penonton menontonnya berulang.

Hook (WAJIB):
- Bagian 1 = AKSI pendek yang sedang terlihat (maks 9 kata), LANGSUNG disusul SATU PERTANYAAN pendek yang membuat orang harus tahu jawabannya (pertanyaan selesai paling lambat di kata ke-14). Contoh POLA (jangan disalin): "Gerbong KRL ini diisi air sampai atap. Relnya kuat nggak?" / "Sepuluh gajah menarik, kereta ini diam. Butuh berapa lagi?" Bila "pertanyaan_di_layar" ada, ucapkan pertanyaan yang sama maknanya. Pertanyaannya punya taruhan (kuat atau tidak, bergerak atau tidak, berapa lagi, siapa menang), bukan pertanyaan hitungan kering. DILARANG membuka dengan "Ada...", "Pernahkah...", "Tahukah kamu", "Apa jadinya", "Bagaimana".
- JAWABANNYA DITAHAN sampai bagian terakhir. Bagian 2 menambah tegang: petunjuk yang mengejutkan, perbandingan yang bisa dibayangkan, atau tebakan yang ternyata salah. Bagian 2 TIDAK BOLEH menyebut jawaban (angka di "angka") atau membocorkan hasilnya.
- Keanehan terasa dalam 1,5 detik pertama.
- Tanpa ajakan komentar/subscribe.

Aturan lain:
- Tepat {N} bagian ("lines"), satu per BEAT di bawah, urutannya sama. Tiap bagian 1-2 kalimat pendek. Total 48-62 kata (20-26 detik). Jangan membacakan rumus atau perkalian ("dua puluh kali dua setengah kali ..."): narator cukup menyebut hasilnya, hitungannya masuk deskripsi. Paling banyak 3 angka di seluruh naskah, bisa dimengerti anak SMP. Bagian terakhir MENJAWAB pertanyaan bagian 1 dengan tegas, dan kalimat terakhirnya NYAMBUNG ke kalimat pertama saat video diulang (mis. berakhir dengan "...makanya sepuluh gajah tadi" lalu video kembali ke sepuluh gajah).
- Tiap bagian punya "kunci": SATU kata yang ADA PERSIS di bagian itu, saat gerakan beat itu terjadi.
- Tiap bagian punya "emosi": salah satu dari panik, tegang, serius, kagum, senang, lega, kaget.
- Fakta dan angka harus benar; pakai fakta yang diberikan, boleh cek web. Pengandaiannya hipotetis, sebut itu wajar; jangan kekejaman pada hewan, kecelakaan nyata, menyalahkan perusahaan/instansi nyata, atau menakut-nakuti orang naik kereta.
- Bila "rintangan_pilihan" tidak kosong: pilih satu sebagai "rintangan". Bila kosong: "rintangan" = null.
- Judul YouTube: rasa penasaran, maks 70 karakter, 1 emoji, boleh diawali "Andai", tanpa clickbait palsu. Deskripsi 2 paragraf: hitungannya, lalu catatan bahwa ini pengandaian dan ilustrasi animasi.
- Jangan mengulang judul yang sudah pernah dibuat.
{YT_POLICY}

Kalau ada "ide_terpilih", tulis ide itu (boleh dipertajam, jangan diganti); "kandidat" cukup berisi ide itu. Kalau tidak ada: tulis 5 kandidat sudut cerita untuk animasi ini, beri skor potensi views 1-10, lalu tulis naskah untuk yang tertinggi.
"thumb": 2-4 kata huruf besar untuk thumbnail, inti rasa penasarannya (mis. "BERAPA GAJAH?!").

Balas HANYA JSON:
{"kandidat":[{"ide":"...","skor":8,"alasan":"..."}],
 "rintangan":"...","yt_title":"...","thumb":"...","description":"...","tags":["8-12 tag"],
 "lines":[{"text":"...","kunci":"...","emosi":"..."}]}"""

CHECK = """Kamu editor Shorts "Andai Kereta". Kamu menerima naskah ({N} bagian, satu per beat) beserta beat, fakta dan aturan. Periksa dan PERBAIKI langsung:
1. Fakta atau hitungan salah atau dilebihkan -> perbaiki (boleh cek web).
2. Bagian 1 harus aksi pendek yang terlihat + SATU pertanyaan bertaruhan (selesai paling lambat di kata ke-14); jawabannya baru muncul di bagian terakhir dan tidak bocor di bagian 2; tidak ada perkalian yang dibacakan. Uji: sesudah bagian 1, apakah orang HARUS tahu jawabannya? Sesudah bagian 2, apakah jawabannya masih belum ketahuan? Kalau tidak, tulis ulang.
3. Tiap "kunci" harus satu kata yang ada persis di bagiannya; tiap bagian sesuai beat-nya; total 48-62 kata (video 20-26 detik); kalimat terakhir nyambung ke kalimat pertama (loop).
4. Aturan YouTube dan larangan (kecelakaan nyata, kekejaman pada hewan, menakut-nakuti, CTA) dipatuhi.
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


def ide_untuk(key, folder=ROOT / "data" / "ideas"):
    """The newest evening idea a set was built from (its angle, hook and title), or None."""
    return next((i for f in sorted(folder.glob("*.json"), reverse=True) for i in load(f).get("ideas", []) if i.get("mekanisme") == key and i.get("baru")), None)


def words(text):
    return text.split()


def jawaban(angka):
    """The answer as the narrator says it: "±15 KERBAU" -> "lima belas"; of several numbers the last one."""
    n = re.findall(r"\d+(?:\.\d{3})*(?:,\d+)?", str(angka or ""))
    return eja(n[-1]) if n else ""


def cek_penasaran(lines, angka):
    """ValueError unless the script asks early and answers late (2026-12-24: the water carriage never said its question
    aloud and gave the answer two thirds in, after reading out a multiplication)."""
    if "?" not in lines[0]:
        raise ValueError("line 1 has no question: a short action, then the question that the last line answers")
    n = len(words(lines[0].split("?")[0]))
    if n > TANYA:
        raise ValueError(f"line 1's question ends at word {n}: at most {TANYA}, a shorter action first")
    if any(re.search(r"\bkali\b[^.!?]*\bkali\b", eja(x), re.I) for x in lines):
        raise ValueError("a multiplication is read out: say only its result, the sum goes in the description")
    j = jawaban(angka)
    if j and any(re.search(rf"\b{j}\b(?! (belas|puluh|ratus|ribu|juta))", eja(x), re.I) for x in lines[:-1]):
        raise ValueError(f"the answer ({angka}) is given before the last line: hold it back")


def check_script(s, m):
    """Raises on a script the composition cannot follow."""
    lines = s.get("lines") or []
    if len(lines) != len(m["beats"]):
        raise ValueError(f"need {len(m['beats'])} lines, got {len(lines)}")
    n = sum(len(words(x["text"])) for x in lines)
    lo, hi = KATA if len(m["beats"]) == 3 else (140, 240)  # an old 5-beat set: its 1-2 minute script
    if not lo <= n <= hi:
        raise ValueError(f"{n} words, want {lo}-{hi}")
    for i, x in enumerate(lines):
        if alnum(x.get("kunci", "").lower()) not in {alnum(w.lower()) for w in words(x["text"])}:
            raise ValueError(f"line {i + 1}: key word {x.get('kunci')!r} not in {x['text']!r}")
        if x.get("emosi") not in produce.EMOSI:
            x["emosi"] = "tegang"
    if re.match(r"\s*(ada|pernah|tahukah|apa jadinya|bagaimana)\b", lines[0]["text"], re.I):
        raise ValueError(f"line 1 opens with a state or question: {lines[0]['text']!r}")
    if len(lines) == 3:
        cek_penasaran([x["text"] for x in lines], m.get("angka"))
    if not m["rintangan"]:
        s["rintangan"] = None
    elif s.get("rintangan") not in m["rintangan"]:
        s["rintangan"] = m["rintangan"][0]
    hit = produce.policy_hit(" ".join(x["text"] for x in lines) + " " + s.get("yt_title", ""))
    if hit:
        raise ValueError(f"YouTube policy word {hit!r}")
    return s


def write(key, m, idea=None):
    brief = {"pengandaian": m["topik"], "beat": m["beats"], "fakta": m["fakta"], "angka": m.get("angka"), "pertanyaan_di_layar": m.get("pertanyaan"), "rintangan_pilihan": m["rintangan"],
             "judul_yang_sudah_pernah_dibuat": produce.previous_titles(),
             "judul_set_ini_sebelumnya": [h["title"] for h in history() if h["mekanisme"] == key]}
    if idea and idea.get("mekanisme") == key:  # the evening research already chose the angle: write that one
        brief["ide_terpilih"] = {k: idea.get(k) for k in ("topic", "angle", "hook", "yt_title", "alasan")}
    system = RULES.replace("{YT_POLICY}", produce.YT_POLICY).replace("{N}", str(len(m["beats"])))
    check = CHECK.replace("{N}", str(len(m["beats"])))
    draft = produce.opus(system, json.dumps(brief, ensure_ascii=False))
    for k in sorted(draft.get("kandidat", []), key=lambda k: -float(k.get("skor") or 0)):
        log(f"ide {k.get('skor')}: {k.get('ide')}")
    checked = produce.opus(check, json.dumps({"naskah": draft, **brief, "aturan": system}, ensure_ascii=False))
    for i in checked.get("issues", []):
        log("fixed:", i)
    s = checked.get("script") or draft
    try:
        return check_script(s, m)
    except ValueError as e:  # one more pass with the reason
        log("script rejected:", e)
        again = produce.opus(check, json.dumps({"naskah": s, **brief, "aturan": system, "masalah": str(e)}, ensure_ascii=False))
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
    # the oldest built set without a video, so an extra set waits as the reserve for a night whose build fails
    key = next_mechanism()
    if not key:
        log("every built mechanism has had its video, this slot is skipped")
        sys.exit(NONE_LEFT)
    m = MEKANISME[key]
    d = RUNS / rid
    pub = d / "public"
    pub.mkdir(parents=True, exist_ok=True)
    print("STAGE naskah", flush=True)
    log(f"mekanisme: {key}")
    if not idea or idea.get("mekanisme") != key:
        idea = ide_untuk(key)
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
    if len(m["beats"]) == 3 and not DURASI[0] <= p["frames"] / fps <= DURASI[1]:
        raise RuntimeError(f"take is {p['frames'] / fps:.1f} s, an andai Short is {DURASI[0]}-{DURASI[1]} s")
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
