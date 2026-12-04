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
from common import RUNS, load, log, save  # noqa: E402

USED = ROOT / "data" / "mekanisme.jsonl"
NONE_LEFT = 3  # exit code: no set to use (none built)

# One entry per built composition. beats: what each of the five lines must say, in order; the composition moves on
# each line's key word (kunci). rintangan: obstacles the composition can stall on the line in the hook.
MEKANISME = {
    "wesel": {
        "komposisi": "Wesel",
        "topik": "wesel: cara kereta pindah jalur padahal tidak punya setir",
        "rintangan": ["truk", "mobil", "sapi"],
        "beats": [
            "HOOK: kereta sedang melaju ke rintangan yang mogok/diam di jalur lurus, rem tidak akan cukup. Kunci: kata rintangannya.",
            "Kereta tidak punya setir; satu-satunya cara adalah tuas wesel yang ditarik petugas. Kunci: kata saat tuas ditarik (mis. 'tuas').",
            "Tuas menggeser dua rel tipis yang disebut lidah wesel. Kunci: kata kerja geraknya (mis. 'menggeser').",
            "Roda kereta punya flens (bibir) di sisi dalam; lidah wesel menuntun flens itu ke jalur cabang. Kunci: 'bibir' atau 'flens'.",
            "Seluruh rangkaian ikut berbelok dan lolos dari rintangan, tanpa setir. Kunci: kata kerja beloknya.",
        ],
        "fakta": [
            "Kereta tidak punya kemudi; arah ditentukan rel dan wesel.",
            "Lidah wesel: dua rel runcing yang bisa digeser; satu menempel ke rel lantak, satu menjauh.",
            "Flens adalah bibir di sisi dalam roda; lidah wesel menuntun flens ke jalur yang dipilih.",
            "Rangkaian di video: lokomotif 17 m + 6 kereta 22 m, sekitar 150 m.",
            "Di jalur modern, wesel digerakkan motor listrik dari ruang sinyal dan dikunci persinyalan (interlocking).",
        ],
        "sumber": ["https://en.wikipedia.org/wiki/Railroad_switch", "https://en.wikipedia.org/wiki/Wheelset_(rail_transport)"],
    },
    "kerucut": {
        "komposisi": "Kerucut",
        "topik": "roda kerucut: kenapa kereta bisa menikung padahal kedua rodanya terkunci di satu poros",
        "rintangan": [],
        "beats": [
            "HOOK: kereta sedang menikung dengan kecepatan tinggi, padahal kedua rodanya dikunci mati di satu poros (tidak bisa berputar beda kecepatan). Kunci: kata menikung/tikungan.",
            "Masalahnya: di tikungan rel luar lebih panjang dari rel dalam, jadi roda luar harus menempuh jarak lebih jauh. Kunci: 'luar' atau 'panjang' (rel luar dan dalam menyala).",
            "Rahasianya: tapak roda kereta bukan silinder, tapi miring seperti kerucut. Kunci: 'kerucut' atau 'miring' (bagian miringnya menyala).",
            "Saat menikung, pasangan roda bergeser sedikit ke arah luar: roda luar menapak di bagian yang lebar, roda dalam di bagian yang sempit. Kunci: 'bergeser'.",
            "Lingkar roda luar jadi lebih besar, sehingga seluruh kereta berbelok sendiri tanpa setir. Kunci: kata kerja beloknya.",
        ],
        "fakta": [
            "Kedua roda kereta terpasang mati di satu poros (wheelset), jadi selalu berputar sama cepat; tidak ada diferensial seperti mobil.",
            "Di tikungan, rel luar lebih panjang dari rel dalam.",
            "Tapak roda kereta dibuat miring (konis), kemiringannya umumnya sekitar 1:20 sampai 1:40.",
            "Saat menikung, pasangan roda bergeser ke arah rel luar; roda luar menapak di diameter lebih besar, roda dalam di diameter lebih kecil, sehingga roda luar menempuh jarak lebih jauh tiap putaran.",
            "Flens (bibir roda) adalah pengaman terakhir; di tikungan landai bentuk konis sudah cukup, di tikungan tajam flens ikut bekerja.",
            "Di animasi, kemiringan roda dan pergeserannya dibuat jauh lebih besar dari aslinya agar terlihat.",
        ],
        "sumber": ["https://en.wikipedia.org/wiki/Wheelset_(rail_transport)", "https://en.wikipedia.org/wiki/Hunting_oscillation"],
    },
    "rem": {
        "komposisi": "Rem",
        "topik": "rem udara: gimana kereta yang beratnya ratusan ton bisa berhenti dari kecepatan penuh",
        "rintangan": ["truk", "mobil"],
        "beats": [
            "HOOK: kereta meluncur kencang ke arah rintangan yang mogok/diam di jalur lurus, jaraknya makin dekat dan rem belum bekerja. Kunci: kata rintangannya.",
            "Masinis menarik tuas rem; perintah pengereman merambat ke seluruh rangkaian lewat pipa udara. Kunci: kata 'pipa' atau 'udara'.",
            "Di tiap kereta, udara terkompresi dari tabung cadangan mendorong piston keluar dari silinder rem. Kunci: kata 'piston'.",
            "Piston menekan bantalan rem sampai menempel ke roda; gesekannya mengubah laju kereta jadi panas. Kunci: kata 'bantalan' atau 'gesekan'.",
            "Seluruh rangkaian berhenti dengan selamat tepat sebelum rintangan itu. Kunci: kata kerja berhentinya.",
        ],
        "fakta": [
            "Rem kereta digerakkan udara terkompresi (sistem rem udara Westinghouse, dipakai sejak 1869), bukan kabel atau minyak seperti rem mobil.",
            "Pipa rem menjulang di sepanjang rangkaian dengan tekanan sekitar 5 bar; untuk mengerem, masinis menurunkan tekanan pipa itu dan seluruh kereta mengerem bersamaan.",
            "Sistemnya gagal-aman: kalau pipa rem putus atau bocor, tekanannya hilang dan rem otomatis aktif penuh.",
            "Tiap kereta membawa tabung cadangan udara dan silinder rem sendiri; piston silinder itu yang menekan bantalan ke roda.",
            "Jarak berhenti kereta dari kecepatan 80 km/jam bisa mencapai ratusan meter; dalam animasi ini jarak dan waktunya dipercepat supaya muat di layar.",
            "Panas gesekan bantalan rem bisa mencapai beberapa ratus derajat Celsius; KRL modern juga memakai rem listrik untuk memperlambat sebelum berhenti penuh.",
        ],
        "sumber": ["https://en.wikipedia.org/wiki/Railway_air_brake", "https://en.wikipedia.org/wiki/Brake_shoe"],
    },
    "pantograf": {
        "komposisi": "Pantograf",
        "topik": "pantograf: cara kereta listrik mengambil tenaga dari kawat di atasnya tanpa bahan bakar",
        "rintangan": [],
        "beats": [
            "HOOK: kereta melaju kencang tanpa bahan bakar sama sekali; tenaganya ada di kawat di atas jalur. Kunci: kata 'kawat'.",
            "Di atap kereta ada pantograf yang menekan kawat kontak dengan tekanan yang selalu stabil. Kunci: kata 'pantograf' atau 'menekan'.",
            "Listrik bertegangan tinggi mengalir turun dari kawat lewat pantograf ke motor di bawah lantai kereta. Kunci: kata 'mengalir'.",
            "Motor listrik itulah yang memutar roda kereta. Kunci: kata 'memutar'.",
            "Saat mengerem, motor berbalik jadi generator dan listriknya dikirim kembali ke kawat. Kunci: kata 'dikirim' atau 'kembali'.",
        ],
        "fakta": [
            "Kereta listrik tidak membawa bahan bakar untuk bergerak; tenaganya diambil dari kawat aliran atas di sepanjang jalur.",
            "KRL Commuter Line memakai listrik 1.500 volt DC dari kawat aliran atas; kereta cepat dan lokomotif listrik jarak jauh umumnya 25.000 volt AC.",
            "Yang menyentuh kawat itu kepala pantograf berbahan karbon, ditekan ke atas oleh pegas atau udara bertekanan agar tidak melompat walau kereta bergoyang.",
            "Listrik mengalir dari kawat, lewat pantograf, ke motor traksi, lalu kembali lewat roda dan rel ke gardu listrik.",
            "Saat memperlambat, motor listrik bekerja sebagai generator (rem listrik) dan sebagian listriknya dikirim balik ke kawat.",
        ],
        "sumber": ["https://en.wikipedia.org/wiki/Pantograph_(transport)", "https://en.wikipedia.org/wiki/Railway_electrification"],
    },
    "sambungan": {
        "komposisi": "Sambungan",
        "topik": "kopling dan bantalan: cara belasan gerbong bergerak sebagai satu rangkaian yang halus",
        "rintangan": [],
        "beats": [
            "HOOK: kereta sedang mengerem dan gerbong di belakang terus meluncur merapat ke gerbong di depannya. Kunci: kata 'merapat' atau 'meluncur'.",
            "Yang menahan dorongan itu dua bantalan besi besar di ujung setiap gerbong. Kunci: kata 'bantalan'.",
            "Di tengahnya, satu kait kopling menghubungkan semua gerbong seperti sebuah rantai. Kunci: kata 'kait'.",
            "Saat kereta mulai jalan, kait itu meregang sedikit demi sedikit dari depan ke belakang. Kunci: kata 'meregang'.",
            "Setiap sambungan menyerap kejutannya sendiri sehingga seluruh rangkaian bergerak halus. Kunci: kata 'halus' atau 'menyerap'.",
        ],
        "fakta": [
            "Gerbong tidak disambung dengan baut ke gerbong lain; yang menghubungkannya satu kait kopling di tengah ujung tiap kereta.",
            "Di kiri dan kanan kait ada dua bantalan (buffer) yang menahan dorongan saat rangkaian merapat; keduanya bekerja seperti peredam.",
            "Ada jarak main beberapa sentimeter di tiap sambungan, sehingga rangkaian meregang atau merapat berurutan dari depan saat menambah atau mengurangi tenaga.",
            "Pada rangkaian panjang, regangan total seluruh sambungan bisa mencapai beberapa meter.",
            "Kopling modern juga membawa selang udara rem dan kabel listrik, jadi satu sambungan menyatukan tenaga, rem, dan sinyal seluruh rangkaian.",
        ],
        "sumber": ["https://en.wikipedia.org/wiki/Railway_coupling", "https://en.wikipedia.org/wiki/Buffer_(rail_transport)"],
    },
    "sinyal": {
        "komposisi": "Sinyal",
        "topik": "persinyalan blok: cara dua kereta bisa berjalan berurutan di jalur yang sama tanpa saling melihat",
        "rintangan": [],
        "beats": [
            "HOOK: kereta sedang melaju kencang menuju sinyal merah yang menyala sendirian di jalur kosong. Kunci: kata 'merah'.",
            "Jalur kereta dibagi menjadi ruas-ruas blok, dan hanya satu kereta boleh berada di tiap ruas. Kunci: kata 'blok' atau 'ruas'.",
            "Begitu roda kereta masuk sebuah ruas, sirkuit di rel mendeteksinya dan menyalakan lampu merah di belakangnya. Kunci: kata 'mendeteksi' atau 'menyalakan'.",
            "Lampu merah itu memaksa kereta berikutnya berhenti sebelum masuk ruas yang sama. Kunci: kata 'berhenti'.",
            "Karena semua deteksinya otomatis, kereta bisa berjalan berurutan dengan aman. Kunci: kata 'aman' atau 'otomatis'.",
        ],
        "fakta": [
            "Jalur kereta dibagi menjadi ruas-ruas yang disebut blok; aturannya hanya satu kereta boleh berada di satu blok pada satu waktu.",
            "Saat kereta masuk sebuah blok, sirkuit trek mendeteksi roda logamnya yang mempersingkat kedua rel, lalu otomatis menyalakan sinyal merah di belakangnya.",
            "Sinyal merah berarti berhenti, hijau berarti blok di depan kosong, dan kuning berarti bersiap berhenti di sinyal berikutnya.",
            "Sistem persinyalan saling mengunci (interlocking): sinyal dan wesel yang berbahaya tidak bisa aktif bersamaan.",
            "Karena deteksinya otomatis lewat rel, kereta bisa berjalan berurutan dengan jarak satu blok tanpa laporan manusia.",
        ],
        "sumber": ["https://en.wikipedia.org/wiki/Railway_signalling", "https://en.wikipedia.org/wiki/Track_circuit"],
    },
    "diesel": {
        "komposisi": "Diesel",
        "topik": "lokomotif diesel-elektrik: cara mesin diesel menarik ribuan ton tanpa pernah menyentuh rodanya",
        "rintangan": [],
        "beats": [
            "HOOK: lokomotif sedang menarik rangkaian seberat ribuan ton, padahal mesinnya tidak tersambung ke rodanya. Kunci: kata 'ton' atau 'rodanya'.",
            "Mesin diesel memutar generator, lalu listriknya dialirkan lewat kabel ke motor di dekat roda. Kunci: kata 'generator' atau 'kabel'.",
            "Motor traksi itulah yang memutar roda, dengan torsi terbesar justru saat kereta masih diam. Kunci: kata 'memutar' atau 'torsi'.",
            "Saat mengerem, motor berbalik jadi generator dan energinya dibuang sebagai panas di resistor. Kunci: kata 'panas' atau 'resistor'.",
            "Susunan mesin-listrik inilah yang membuat lokomotif menarik ribuan ton dari keadaan diam. Kunci: kata 'menarik' atau 'diam'.",
        ],
        "fakta": [
            "Lokomotif diesel di jalur umum umumnya diesel-elektrik: mesin dieselnya memutar generator, bukan rodanya secara langsung.",
            "Listrik dari generator dikirim ke motor traksi yang dipasang di dekat roda; motor itulah yang memutar roda.",
            "Motor traksi memberi torsi terbesar justru dari keadaan diam, hal yang sulit dicapai mesin diesel dengan rasio gigi tetap.",
            "Saat mengerem, motor traksi bekerja sebagai generator yang menahan laju; energinya dibuang jadi panas lewat kisi-kisi resistor.",
            "Karena tenaganya dialirkan lewat listrik, satu lokomotif diesel-elektrik bisa menarik ribuan ton dari keadaan diam.",
        ],
        "sumber": ["https://en.wikipedia.org/wiki/Diesel%E2%80%93electric_locomotive", "https://en.wikipedia.org/wiki/Traction_motor"],
    },
}

RULES = """Kamu penulis Shorts kereta api (penonton Indonesia) untuk format "cara kerja": satu mekanisme kereta dijelaskan dalam animasi 3D yang SUDAH JADI, 18-24 detik, lima kalimat.

Hook (hasil riset 6 detik pertama Shorts 35-79 juta views, WAJIB):
- Kalimat 1 dimulai dengan AKSI yang sedang terlihat dan taruhannya, bukan keadaan, bukan pertanyaan, bukan perkenalan. Contoh POLA (jangan disalin, tulis kalimatmu sendiri untuk mekanisme ini): "Kereta ini meluncur ke arah truk yang mogok... dan remnya tidak akan sempat." DILARANG membuka dengan "Ada...", "Pernahkah...", "Tahukah kamu", "Apa jadinya".
- Bahaya atau keanehan terasa dalam 1,5 detik pertama.
- Kalimat 2 langsung memberi kejutan atau kunci rasa penasaran (mis. kereta tidak punya setir).
- Tanpa ajakan komentar/subscribe; kalimat 5 menutup tuntas dan nyambung bila video diulang.

Aturan lain:
- Tepat 5 kalimat, satu per BEAT di bawah, urutannya sama. Total 45-65 kata. Bahasa lisan yang enak dibaca narator, tidak kaku.
- Tiap kalimat punya "kunci": SATU kata yang ADA PERSIS di kalimat itu, saat gerakan beat itu terjadi.
- Tiap kalimat punya "emosi": salah satu dari panik, tegang, serius, kagum, senang, lega, kaget.
- Fakta harus benar; pakai fakta yang diberikan, boleh cek web. Skenario hook boleh hipotetis, jangan sebut kecelakaan nyata atau menyalahkan perusahaan/instansi nyata, jangan menakut-nakuti orang naik kereta.
- Bila "rintangan_pilihan" tidak kosong: pilih satu sebagai "rintangan" dan sebut di kalimat 1. Bila kosong: "rintangan" = null.
- Judul YouTube: rasa penasaran, maks 70 karakter, 1 emoji, tanpa clickbait palsu. Deskripsi 2 paragraf: penjelasan, lalu catatan bahwa ini ilustrasi animasi (sebut cara kerja sebenarnya di jalur modern bila relevan).
- Jangan mengulang judul yang sudah pernah dibuat.
{YT_POLICY}

Pilih ide dulu: set animasi ini sudah pernah dipakai (lihat "judul_set_ini_sebelumnya"), jadi cari SUDUT BARU yang tetap bisa diperagakan beat yang sama (skenario, pertanyaan, angka, atau jenis kereta lain), bukan mengulang. Tulis 5 kandidat, beri skor potensi views 1-10 (hook aksi+taruhan di 1,5 detik, rasa penasaran, relevan untuk penonton Indonesia, belum pernah dibuat), lalu tulis naskah untuk kandidat dengan skor tertinggi.
"thumb": 2-4 kata huruf besar untuk thumbnail, inti rasa penasarannya (mis. "TANPA SETIR?!").

Balas HANYA JSON:
{"kandidat":[{"ide":"...","skor":8,"alasan":"..."}, ...5],
 "rintangan":"...","yt_title":"...","thumb":"...","description":"...","tags":["8-12 tag"],
 "lines":[{"text":"...","kunci":"...","emosi":"..."}, ...5]}"""

CHECK = """Kamu editor Shorts kereta. Kamu menerima naskah format "cara kerja" (5 kalimat, satu per beat) beserta beat, fakta dan aturan. Periksa dan PERBAIKI langsung:
1. Fakta salah atau dilebihkan -> perbaiki (boleh cek web).
2. Kalimat 1 harus aksi + taruhan yang terlihat (bukan "Ada...", bukan pertanyaan); kalau lemah, tulis ulang lebih tajam.
3. Tiap "kunci" harus satu kata yang ada persis di kalimatnya; tiap kalimat harus sesuai beat-nya; total 45-65 kata.
4. Aturan YouTube dan larangan (kecelakaan nyata, menakut-nakuti, CTA) dipatuhi.
Balas HANYA JSON: {"issues":["apa yang kamu ubah"],"script":{...naskah lengkap dengan skema yang sama...}}"""


def history():
    return [json.loads(l) for l in USED.read_text().splitlines() if l.strip()] if USED.exists() else []


def next_mechanism():
    """The set used longest ago (a never-used set first), never the one used last."""
    last = {}
    for i, h in enumerate(history()):
        last[h["mekanisme"]] = i
    order = sorted(MEKANISME, key=lambda k: last.get(k, -1))
    recent = history()[-1]["mekanisme"] if history() else None
    return next((k for k in order if k != recent), order[0] if order else None)


def words(text):
    return text.split()


def check_script(s, m):
    """Raises on a script the composition cannot follow."""
    lines = s.get("lines") or []
    if len(lines) != 5:
        raise ValueError(f"need 5 lines, got {len(lines)}")
    n = sum(len(words(x["text"])) for x in lines)
    if not 35 <= n <= 75:
        raise ValueError(f"{n} words, want 45-65")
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


def write(key, m):
    brief = {"mekanisme": m["topik"], "beat": m["beats"], "fakta": m["fakta"], "rintangan_pilihan": m["rintangan"],
             "judul_yang_sudah_pernah_dibuat": produce.previous_titles(),
             "judul_set_ini_sebelumnya": [h["title"] for h in history() if h["mekanisme"] == key]}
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


def main(rid):
    key = next_mechanism()
    if not key:
        log("every built mechanism has had its video")
        sys.exit(NONE_LEFT)
    m = MEKANISME[key]
    d = RUNS / rid
    pub = d / "public"
    pub.mkdir(parents=True, exist_ok=True)
    print("STAGE naskah", flush=True)
    log(f"mekanisme: {key}")
    s = write(key, m)
    save(d / "script.draft.json", s)
    print("STAGE suara", flush=True)
    take = {"title": s["yt_title"], "mode": "fakta", "ending": "loop",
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
    subprocess.run(["npx", "remotion", "render", m["komposisi"], str(raw), f"--props={d / 'naskah.json'}", f"--public-dir={pub}",
                    "--gl=swangle", "--concurrency=3", "--timeout=180000", "--crf=20", "--log=error"],
                   cwd=HERE, check=True, timeout=3 * 3600)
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
    if sys.argv[1:] == ["--next"]:  # what the server asks before trying this format
        print(next_mechanism() or "")
    else:
        main(sys.argv[1])
