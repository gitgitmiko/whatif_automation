"""Tomorrow's story Short (slot4, upload 18:00), written at 19:00 after the mechanism idea. python3 shorts/ide_cerita.py <day>

Opus writes a whole story script in the CeritaKereta format (the pilot format: an ordinary person everyone hates for
something they do around trains turns out to be right), a second Opus pass checks facts and rules, and the result is
added to data/ideas/<day>.json as the slot4 idea (the mechanism ideas stay). The story is told in BARU_MIN-BARU_MAX
scenes of its own (shot_baru), each carrying 1-MAX_PER_ADEGAN consecutive-in-meaning lines, its action moving on with
each line (opsi beat 1..n); at most STOK_MAKS of the lines use built stock shots. The morning builder (bangun_shot.py)
makes the scenes; if it fails the slot is skipped (user, 2026-12-18: no more stock-shot stories). Topics never repeat
(data/cerita.jsonl).
"""
import datetime as dt
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(ROOT / "pipeline"))
import cerita  # noqa: E402
from common import load, log, save  # noqa: E402

SLOT = "slot4"
RIWAYAT = ROOT / "data" / "cerita.jsonl"
CONTOH = HERE / "naskah_cerita" / "palang_ojol.json"
NAMA = re.compile(r"^[a-z][a-z0-9_]{2,30}$")
# Gemini voices for characters (the narrator is Charon): name -> what it sounds like
SUARA = {"Fenrir": "pria muda, bersemangat/emosian", "Puck": "pria, ceria", "Orus": "pria dewasa, tegas", "Achird": "pria, ramah",
         "Enceladus": "pria, berbisik/lembut", "Kore": "wanita dewasa, tegas", "Leda": "wanita muda", "Aoede": "wanita, santai",
         "Zephyr": "wanita, cerah", "Sulafat": "wanita, hangat"}

WAKTU = ["pagi", "siang", "sore", "malam"]
TEMPAT = ["peron", "perlintasan", "gerbong", "stasiun", "rumah_dekat_rel", "dalam_rumah", "sekolah", "jalan", "kantor", "lainnya"]
POLA = {
    "dibenci": "orang yang dibenci/diejek karena kebiasaannya di sekitar kereta, lalu ujian membuktikan dia BENAR",
    "misteri": "sesuatu yang aneh dan bikin penasaran (barang, bunyi, kebiasaan petugas, angka), tokoh mencari jawabannya, jawabannya mekanisme/fakta nyata",
    "salah_kaprah": "anggapan yang dipercaya banyak orang, tokoh ikut percaya, lalu kejadian membuktikan anggapan itu salah dan fakta sebenarnya",
    "hitung_mundur": "cerita berjalan dalam hitungan detik/menit menuju satu momen genting (jam di layar), tiap kalimat makin dekat, penjelasan di tengah",
    "sudut_pandang": "'kamu' sebagai orang biasa dalam satu peran (penumpang pertama kali, anak yang rumahnya dekat rel, penjual di stasiun), mengalami satu hari yang tak terduga",
}
CONTOH_FORMAT = [{"text": "kalimat pendek", "shot": {"jenis": "wajah", "tokoh": "nama", "expr": "kaget"}, "cuaca": "cerah", "sfx": "", "emosi": "kaget", "kuning": ["kata"]},
                 {"text": "kalimat yang diucapkan tokoh", "shot": {"jenis": "peron", "expr": "marah"}, "cuaca": "cerah", "sfx": "", "emosi": "tegang", "suara": "nama"}]
# user 2026-12-18: the pictures must follow the script, not the same few shots again
BARU_MIN, BARU_MAX, MAX_PER_ADEGAN, STOK_MAKS = 8, 10, 4, 0.2
norm = lambda t: re.sub(r"\W+", " ", str(t).lower()).strip()
awal = lambda t, n=3: " ".join(norm(t).split()[:n])


def efektif(script):
    """The shots the video will show if tonight's new shots are built."""
    return [(x.get("shot_baru") or x["shot"])["jenis"] for x in script["lines"]]


def tiga_teratas(script):
    """The three most used shot kinds of a script (with its new shots)."""
    from collections import Counter
    return {k for k, _ in Counter(efektif(script)).most_common(3)}


def pola_berikut(rw):
    """Tomorrow's pattern: the first in POLA's order not used by the last two stories."""
    dipakai = [r.get("pola") for r in rw[-2:]]
    return next((k for k in POLA if k not in dipakai), "misteri")


SYS = """Kamu penulis naskah YouTube Shorts channel kereta api Indonesia, format CERITA pendek (gaya Short viral 3,9 juta views): orang biasa di sekitar kereta, satu kejadian yang bikin penasaran atau tegang, lalu fakta nyata yang menjelaskannya. Penjelasan faktanya sederhana, bisa dimengerti anak SMP, tanpa istilah teknis. Bentuk ceritanya mengikuti POLA hari ini di bawah.

Tulis SATU cerita untuk besok. Aturan:
- Kejadian sehari-hari yang dialami orang biasa Indonesia di sekitar kereta (penumpang, pengendara di perlintasan, warga dekat rel, calon penumpang di stasiun), BUKAN masinis/petugas yang bebas memilih cara kerja. Fakta inti harus NYATA dan bisa dicek; ceritanya fiksi.
- POLA cerita hari ini (wajib, pola lain dipakai hari lain): {POLA}
- Struktur umum: tokoh + konflik/misteri di kalimat 1 (tanpa salam), cerita yang naik tegang, ujian/kejadian dramatis tapi TANPA korban luka/jiwa, penjelasan sederhana 3-4 kalimat (boleh satu grafik banding), punchline yang menyambung ke kalimat 1 (loop). 28-34 kalimat pendek, total 170-220 kata, bahasa obrolan.
- VARIASI (YouTube menghukum konten yang mirip-mirip): judul, kalimat pembuka, tokoh utama, lokasi utama dan alurnya harus jelas BEDA dari video sebelumnya. Video terakhir: {TERAKHIR}. Jangan memakai rumus judul atau kalimat pembuka yang sama (mis. "Kenapa Ibu Ini ...", "... paling dibenci di ..."), jangan tokoh utama yang sama ({TOKOH_LARANG}), jangan lokasi utama yang sama ({TEMPAT_LARANG}).
- Dialog tokoh: 0-3 kalimat diucapkan tokoh, ditandai "suara": <nama tokoh>; tokoh itu wajib punya "suara" (salah satu: {SUARA}) dan "gaya" (arahan akting bahasa Inggris, satu kalimat). Narator selalu Charon.
- Dilarang: nama operator/merek nyata (KAI, KCI, Whoosh...), nama orang nyata, korban, darah, adegan menakutkan, ajakan berbahaya. {YT_POLICY}
- Topik BERBEDA dari yang sudah pernah dibuat: {RIWAYAT}

GAMBAR HARUS MENGIKUTI NASKAH (penonton bosan melihat shot yang sama diulang): bagi cerita menjadi {BARU_MIN}-{BARU_MAX} ADEGAN BARU khas cerita ini (lokasi/benda/aksi yang belum ada di daftar). Tiap adegan dipakai di 1-{MAX_PER_ADEGAN} kalimat yang berurutan, dan di tiap kalimat itu yang terlihat BERBEDA sesuai isi kalimatnya: kalimat ke-1 adegan itu "beat": 1, ke-2 "beat": 2, dst. Deskripsi adegan WAJIB menjelaskan apa yang terjadi dan dari mana kamera melihat di TIAP beat (mis. "beat 1: bapak mengangkat palu, kamera rendah di samping roda; beat 2: palu mengenai roda, close-up pelek; beat 3: penumpang di jendela menoleh"). Paling banyak {STOK_PERSEN}% kalimat memakai shot yang sudah ada saja (tanpa shot_baru), termasuk wajah/peron/hp/banding. Tentukan "waktu" cerita (pagi|siang|sore|malam, beda dari video kemarin: {WAKTU_LARANG}) di dalam "script". Setiap kalimat WAJIB punya "shot" dari daftar shot yang SUDAH ADA di bawah (pakai opsi persis seperti dijelaskan) sebagai cadangan. Adegan baru ditulis begini: tulis di "shot_baru" (nama snake_case baru, "beat": jumlah kalimatnya, deskripsi visual konkret untuk animator 3D: lokasi di dunia kereta, siapa/apa yang bergerak, lalu isi tiap beat seperti di atas, dan opsi lain yang ia terima) lalu di tiap kalimatnya tambahkan "shot_baru": {{"jenis": <nama>, "beat": <k>, ...opsi}} DI SAMPING "shot" cadangan. Shot "set" (panggung mekanisme teknis) DILARANG.

DAFTAR SHOT YANG ADA (nama: kegunaan dan opsinya):
{SHOTS}

Warung yang sudah ada modelnya dan boleh jadi lokasi adegan (sebut jenisnya di deskripsi): warkop, warung Madura, warteg, rumah makan Padang, warung kampung dari bambu, angkringan, tenda pecel lele, kios; dengan penjual, pembeli dan nama papan bebas (fiktif). Rumah dan gedung yang ada modelnya: joglo, rumah kampung Jawa, rumah Betawi, rumah tembok kampung, rumah perumahan, rumah tingkat, kontrakan petak, ruko, rumah susun, apartemen, menara kantor, masjid (atap tumpang atau berkubah), sekolah dasar, pasar tradisional, minimarket, Monas (semuanya bagian luar). RUANGAN yang ada bagian dalamnya, lengkap dengan perabot dan tempat duduk (utamakan ini untuk adegan di dalam ruangan): dalam KRL (pintu bisa terbuka), kereta ekonomi, kereta eksekutif, ruang tunggu stasiun (loket, gerbang tiket), ruang tamu, dapur, kamar tidur, ruang kelas SD, kantor kelurahan, dalam angkot (sedang jalan), pos penjaga palang (palang dan kereta terlihat dari jendela), puskesmas (pendaftaran, ruang tunggu, meja dokter, ranjang periksa).
Opsi shot: tokoh (nama tokoh); expr (biasa, kaget, takut, lega, fokus, marah, senang, datar); wajah & dua_tokoh: tempat (peron | perlintasan); dua_tokoh: kiri, kanan, expr_kiri, expr_kanan, pose_kiri, geser (true); wajah: dekat (true), di perlintasan pose (mis. "berdiri") bila tokoh tidak naik motor, x (posisi lebih belakang di antrean, mis. 6.9); peron/perlintasan: expr = ekspresi orang-orang di sekitar; perlintasan: mode depan|antre|rel, jauh (true: lampu kereta di kejauhan); nerobos: mode lolos|nyangkut, atas/dekat (true); motor_rel: mode mati|datang|lompat|terseret; masuk_peron: mode pas|kebablasan|ngerem_jauh, garis (true); lewat: rem (true); samping: pelan (true); roda: mode berputar|terkunci|pasir; kabin: tokoh, expr; hp: mode video|grup, judul, angka, pesan [{{"nama","teks"}}], sorot (indeks); banding: judul, item [{{"ikon","label","teks","panjang" 0-1}}].
Field per kalimat: text, shot, (shot_baru), cuaca (cerah|gerimis|deras), sfx (satu dari: {SFX}; atau ""), emosi (salah satu: tegang, panik, kaget, serius, kagum, senang, lega, sedih, bisik, takut), kuning (1-2 kata dari kalimat itu yang paling penting, ditulis persis termasuk tanda baca), (suara).
"tokoh": nama -> {{pemeran: SIAPA dia, satu dari: ibu_pedagang (gempal, hijab, celemek, keranjang sayur), bapak_kampung (perut buncit, singlet, sarung, peci), pekerja_kantoran (perempuan muda, kuncir, headphone, ransel di depan), ojol (pengemudi ojek: jaket dan helm hijau), nenek (bungkuk, kebaya, tongkat), anak_sd (seragam merah putih, tas besar), petani (caping, cangkul), petugas_palang (rompi oranye, topi, bendera), teknisi_rel (helm putih, rompi kuning, palu), masinis; atau orang biasa yang warnanya bebas: pemuda (kaus, jeans), gadis (kemeja, kuncir), bapak (kemeja, kumis), ibu (hijab, tunik, rok). Tokoh bernama dalam satu cerita harus mudah dibedakan: pemeran berbeda, atau warna yang jauh berbeda. Untuk pemuda/gadis/bapak/ibu beri seragam (warna baju), celana, dan hijab (warna, hanya ibu); untuk semua: kulit, rambut (warna hex); kursi: posisi z di jalur antre perlintasan 1.2-3.8 bila naik motor; suara/gaya bila berdialog}}. "mekanisme": "rem" (wajib ada, tidak dipakai). "kereta": kereta yang lewat di cerita ini, cocokkan dengan tempat dan kejadiannya: krl_cli125|krl_205|krl_cli225 (KRL Jabodetabek), argo|new_generation|ekonomi (jarak jauh), lokal, krdi|krde (diesel lokal), peti_kemas|bbm|babaranjang (barang), mrt, lrt_jabodebek, lrt_jakarta, whoosh (kereta cepat; jangan sebut namanya), uap (wisata). Naskah tetap tidak menyebut merek.

Bentuk JSON per kalimat (CONTOH FORMAT saja, jangan tiru isinya): {CONTOH}

Balas HANYA satu objek JSON:
{{"topik": "...", "tempat": "lokasi utama, satu dari: {TEMPAT}", "tokoh_utama": "jenis tokoh utama dalam 1-2 kata (mis. pelajar, kurir, nenek, satpam)", "pola": "{POLA_NAMA}", "yt_title": "judul YouTube <=70 huruf, tanya/penasaran, boleh 1 emoji", "thumb": "2-4 KATA BESAR", "description": "ringkasan cerita 2 kalimat, lalu 'Ceritanya fiksi, tapi faktanya nyata:' dan 2-3 poin fakta, lalu 'Tokoh dan kejadiannya fiksi.', lalu 4-6 hashtag", "tags": ["..."], "sources": ["url sumber fakta"], "shot_baru": [], "script": {{"title": "...", "description": "...", "mekanisme": "rem", "kereta": "...", "waktu": "pagi|siang|sore|malam", "tokoh": {{...}}, "lines": [...]}}}}"""

CEK_SYS = """Kamu editor dan pemeriksa fakta naskah YouTube Shorts kereta api. Periksa naskah cerita JSON di bawah: (1) fakta kereta di dalamnya benar (cek di web bila ragu) dan penjelasannya sederhana; (2) tidak ada nama operator/merek/orang nyata, korban, atau pelanggaran: {YT_POLICY}; (3) ceritanya masuk akal (orang biasa, bukan petugas yang bebas memilih cara kerja), hook di kalimat 1, punchline menyambung ke hook; (4) tiap kalimat punya shot yang ada dan opsinya sesuai adegan; (5) gambar mengikuti naskah: tiap shot_baru punya deskripsi per beat yang cocok dengan kalimat-kalimatnya, beat tiap adegan 1,2,3 berurutan, maksimal 4 kalimat per adegan. Perbaiki seperlunya dan kembalikan JSON LENGKAP dengan bentuk yang sama persis (semua field)."""


def shot_menu():
    """Each built shot with the comment lines above it in shots.tsx (what it shows, its options)."""
    src = cerita.SHOTS_TS.read_text()
    block = src[src.index("export const SHOTS"):]
    block = block[:block.index("\n};")]
    out, notes = [], []
    for line in block.splitlines()[1:]:
        m = re.match(r"^  // (.*)", line)
        if m:
            notes.append(m.group(1))
            continue
        k = re.match(r"^  ([a-z_0-9]+):", line)
        if k:
            if k.group(1) != "set":
                out.append(f"- {k.group(1)}: {' '.join(notes)}")
            notes = []
    extra = sorted(cerita._keys(cerita.TAMBAHAN_TS.read_text(), "TAMBAHAN"))
    return "\n".join(out + [f"- {k}: (shot tambahan, lihat src/cerita/tambahan/{k}.tsx)" for k in extra])


def riwayat():
    """Stories made so far, oldest first (topik, title, pembuka, tempat, tokoh_utama, pola)."""
    return [json.loads(l) for l in RIWAYAT.read_text().splitlines() if l.strip()] if RIWAYAT.exists() else []


def rapikan(out):
    """Small slips the writer makes are set right instead of failing the night: a phone shot with no messages gets
    its line as the one message, an expression Person lacks becomes biasa, a speaker with no voice is dropped (the
    narrator reads it), an sfx we lack is cleared. Bigger problems are left for cek."""
    if not isinstance(out, dict) or not isinstance(out.get("script"), dict):
        return out
    tokoh = cerita.rapikan_tokoh(out["script"].get("tokoh"))
    if out["script"].get("kereta") not in cerita.kereta_terdaftar():
        out["script"].pop("kereta", None)
    sfx = {f.stem for f in cerita.SFX_DIR.glob("*.wav")}
    for b in out.get("shot_baru") or []:  # the new scene's name under another key, or not snake_case
        b["nama"] = re.sub(r"\W+", "_", str(b.get("nama") or b.get("jenis") or b.get("name") or "")).strip("_").lower()
        b.setdefault("deskripsi", b.get("description") or b.get("visual") or "")
    seen = {}
    for x in out["script"].get("lines") or []:
        if isinstance(x.get("shot_baru"), dict) and x["shot_baru"].get("jenis"):  # a scene line with no beat: its turn
            n = seen[x["shot_baru"]["jenis"]] = seen.get(x["shot_baru"]["jenis"], 0) + 1
            x["shot_baru"].setdefault("beat", n)
        for sh in (x.get("shot") or {}, x.get("shot_baru") or {}):
            if sh.get("jenis") == "hp" and not sh.get("pesan"):
                sh["pesan"] = [{"nama": "", "teks": str(sh.get("angka") or x.get("text", ""))}]
            if sh.get("tempat") and sh["tempat"] not in cerita.TEMPAT:  # wajah/dua_tokoh only know peron and perlintasan
                sh.pop("tempat")
            for k in ("expr", "expr_kiri", "expr_kanan"):
                if k in sh and sh[k] not in cerita.EXPRS:
                    sh[k] = "biasa"
        if x.get("suara") and not (tokoh.get(x["suara"]) or {}).get("suara"):
            x.pop("suara")
        if x.get("sfx") and x["sfx"] not in sfx:
            x["sfx"] = ""
    return out


def cek(out, riwayat=()):
    """The idea, or ValueError with the first problem (format, new shots, and that it is not a near copy)."""
    if not (out.get("yt_title") or "").strip() or not out.get("script"):
        raise ValueError("no yt_title or script")
    rw = list(riwayat)
    if norm(out.get("topik", "")) in {norm(r.get("topik", "")) for r in rw}:
        raise ValueError(f"topic already made: {out.get('topik')!r}")
    if out.get("tempat") not in TEMPAT:
        raise ValueError(f"tempat must be one of {TEMPAT}")
    if out["tempat"] != "lainnya" and out["tempat"] in [r.get("tempat") for r in rw[-2:]]:
        raise ValueError(f"tempat {out['tempat']!r} was used by one of the last two stories; pick another place")
    if norm(out.get("tokoh_utama", "")) in {norm(r.get("tokoh_utama", "")) for r in rw[-2:]}:
        raise ValueError(f"main character {out.get('tokoh_utama')!r} like the last two stories; pick another kind of person")
    if rw and out.get("pola") == rw[-1].get("pola"):
        raise ValueError(f"pattern {out.get('pola')!r} like the last story")
    if awal(out["yt_title"]) in {awal(r.get("title", "")) for r in rw[-5:]}:
        raise ValueError("the title opens like a recent title; write a different kind of title")
    pembuka = out["script"]["lines"][0]["text"]
    if "paling dibenci" in norm(pembuka) and any("paling dibenci" in norm(r.get("pembuka", "")) for r in rw[-3:]):
        raise ValueError("the opening line uses the 'paling dibenci' formula again")
    if awal(pembuka) in {awal(r.get("pembuka", "")) for r in rw[-5:]}:
        raise ValueError("the opening line starts like a recent one")
    baru = out.get("shot_baru") or []
    known = cerita.jenis_terdaftar()
    if not BARU_MIN <= len(baru) <= BARU_MAX:
        raise ValueError(f"tell the story in {BARU_MIN}-{BARU_MAX} new scenes (shot_baru) of its own, so the pictures follow the script")
    lines = out["script"]["lines"]
    stok = sum(1 for x in lines if not x.get("shot_baru"))
    if stok > STOK_MAKS * len(lines):
        raise ValueError(f"{stok} lines use only stock shots (at most {int(STOK_MAKS * 100)} %); give them a beat of a new scene")
    waktu = out["script"].get("waktu")
    if waktu not in WAKTU:
        raise ValueError(f"script.waktu must be one of {WAKTU}")
    if rw and waktu == rw[-1].get("waktu"):
        raise ValueError(f"time of day {waktu!r} like yesterday's story")
    if rw and rw[-1].get("shots") and tiga_teratas(out["script"]) == {k for k, _ in sorted(rw[-1]["shots"].items(), key=lambda kv: -kv[1])[:3]}:
        raise ValueError("the three main shot kinds are yesterday's again; tell it with other shots")
    for b in baru:
        if not NAMA.match(b.get("nama", "")) or b["nama"] in known or not (b.get("deskripsi") or "").strip():
            raise ValueError(f"bad new shot {b.get('nama')!r} (snake_case, new, with a description)")
    names = {b["nama"] for b in baru}
    beats = {n: [] for n in names}
    for i, x in enumerate(out["script"]["lines"], 1):
        if x.get("shot_baru") and x["shot_baru"].get("jenis") not in names:
            raise ValueError(f"line {i}: shot_baru {x['shot_baru'].get('jenis')!r} is not in shot_baru")
        if x.get("shot_baru"):
            beats[x["shot_baru"]["jenis"]].append(x["shot_baru"].get("beat"))
        if (x.get("shot") or {}).get("jenis") == "set":
            raise ValueError(f"line {i}: no technical set stages in a story")
    for n, b in beats.items():  # each line of a scene shows its own next step, never the same picture again
        if b != list(range(1, len(b) + 1)) or not 1 <= len(b) <= MAX_PER_ADEGAN:
            raise ValueError(f"scene {n!r}: its lines must have beat 1, 2, ... in order, 1-{MAX_PER_ADEGAN} lines (got {b})")
    cerita.check({**out["script"], "lines": [{k: v for k, v in x.items() if k != "shot_baru"} for x in out["script"]["lines"]]})
    return out


def main(day):
    import produce
    rw = riwayat()
    pola = pola_berikut(rw)
    terakhir = [{k: r.get(k) for k in ("title", "pembuka", "tempat", "tokoh_utama", "pola")} for r in rw[-5:]]
    system = (SYS.replace("{SUARA}", ", ".join(f"{k} ({v})" for k, v in SUARA.items()))
              .replace("{YT_POLICY}", produce.YT_POLICY).replace("{RIWAYAT}", json.dumps([r.get("topik") for r in rw], ensure_ascii=False))
              .replace("{POLA}", f"{pola}: {POLA[pola]}").replace("{POLA_NAMA}", pola).replace("{TEMPAT}", ", ".join(TEMPAT))
              .replace("{TERAKHIR}", json.dumps(terakhir, ensure_ascii=False))
              .replace("{TOKOH_LARANG}", ", ".join(sorted({str(r.get("tokoh_utama")) for r in rw[-2:]})) or "-")
              .replace("{WAKTU_LARANG}", str(rw[-1].get("waktu") or "-") if rw else "-")
              .replace("{TEMPAT_LARANG}", ", ".join(sorted({str(r.get("tempat")) for r in rw[-2:]})) or "-")
              .replace("{SHOTS}", shot_menu()).replace("{SFX}", ", ".join(sorted(p.stem for p in cerita.SFX_DIR.glob("*.wav"))))
              .replace("{BARU_MIN}", str(BARU_MIN)).replace("{BARU_MAX}", str(BARU_MAX)).replace("{MAX_PER_ADEGAN}", str(MAX_PER_ADEGAN))
              .replace("{STOK_PERSEN}", str(int(STOK_MAKS * 100))).replace("{CONTOH}", json.dumps(CONTOH_FORMAT, ensure_ascii=False)).replace("{{", "{").replace("}}", "}"))
    brief = {"besok": day, "pola": pola, "video_terakhir": terakhir}
    out = produce.opus(system, json.dumps(brief, ensure_ascii=False))
    for attempt in (1, 2, 3):
        try:
            out = cek(rapikan(out), rw)
            out = cek(rapikan(produce.opus(CEK_SYS.replace("{YT_POLICY}", produce.YT_POLICY), json.dumps(out, ensure_ascii=False))), rw)
            break
        except ValueError as e:
            log(f"story idea rejected ({attempt}):", e)
            if attempt == 3:
                raise
            out = produce.opus(system, json.dumps({**brief, "jawaban_sebelumnya": out, "masalah": str(e)}, ensure_ascii=False))
    f = ROOT / "data" / "ideas" / f"{day}.json"
    f.parent.mkdir(parents=True, exist_ok=True)
    ideas = load(f) if f.exists() else {"ideas": []}
    ideas["ideas"] = [i for i in ideas.get("ideas", []) if i.get("slot") != SLOT] + [{"slot": SLOT, "format": "cerita", **out}]
    save(f, ideas)
    with open(RIWAYAT, "a") as fh:
        fh.write(json.dumps({"day": day, "topik": out["topik"], "title": out["yt_title"], "pembuka": out["script"]["lines"][0]["text"],
                             "tempat": out["tempat"], "tokoh_utama": out["tokoh_utama"], "pola": out.get("pola"), "waktu": out["script"].get("waktu"),
                             "shots": dict(__import__("collections").Counter(efektif(out["script"]))), "at": dt.datetime.now().isoformat()},
                            ensure_ascii=False) + "\n")
    log(f"{SLOT}: cerita | {out['yt_title']} | shot baru: {[b['nama'] for b in out.get('shot_baru', [])]}")


if __name__ == "__main__":
    main(sys.argv[1])
