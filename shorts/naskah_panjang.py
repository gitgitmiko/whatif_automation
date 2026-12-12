"""Writes a long-form script (12-15 minutes) with Opus, chapter by chapter.

  .venv/bin/python shorts/naskah_panjang.py "<topic>" shorts/naskah_panjang/<name>.json

1 an outline (title, thumbnail words, characters and voices, the mystery and the three promises, 10-14 chapters with
their day and beats), 2 each chapter's lines in the story format (one shot per line), 3 a fact check over the whole
text that returns corrections per line. The result passes panjang.check and is written for the user to approve.
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / "pipeline"))
import cerita  # noqa: E402
import ide_cerita  # noqa: E402
import panjang  # noqa: E402
from common import load, log, save  # noqa: E402

RESEP = """Format video panjang YouTube (13-15 menit, ±2.100-2.300 kata, dibacakan ±2,4 kata/detik), meniru resep video edukasi-cerita yang terbukti jutaan views di Indonesia:
- Topik: kebiasaan sehari-hari orang Indonesia + tantangan berbatas waktu. Tokoh utama "kamu" (sudut pandang kedua), tokoh pendukung bernama dan khas Indonesia (dokter, teman kantor, tetangga, penjual).
- PEMBUKA (±45 detik): cuplikan maju beberapa hari ("Hari ketiga ..., hari ketujuh ..., hari ke-60 ...") yang berakhir di MISTERI yang baru dijawab di ±65% video; lalu tiga "janji" ("Ini cerita tentang ..., tentang ..., dan tentang ..."); lalu "Coba bayangin, ... Tokoh utamanya, kamu."
- PEMICU: kejadian realistis yang membuat "kamu" menerima tantangan (mis. hasil cek kesehatan + tagihan), dijawab tegas ("100 hari!").
- LINIMASA per hari/minggu dengan rintangan yang makin berat dan manusiawi: badan protes, cuaca, kebiasaan lama, dan TEKANAN SOSIAL (orang-orang yang sayang kamu justru menggoda/meledek). Detail indrawi dan humor ringan.
- PENJELASAN diselipkan di tengah cerita (bukan ceramah), berimbang dan jujur soal batas bukti ("itu studi pengamatan, belum membuktikan ..."), dengan angka nyata yang sumbernya bisa dicek.
- MISTERI terjawab di ±65% dengan penjelasan sederhana; PLOT SAMPINGAN kecil yang berbuah perubahan di sekitar tokoh.
- KLIMAKS hari terakhir: hasil yang jujur (bukan sulap), CALLBACK ke detail pembuka dan ke ketiga janji.
- PENUTUP (±40 detik): 2-3 tips praktis kecil yang bisa langsung dicoba, satu pertanyaan untuk kolom komentar, salam penutup "Sampai jumpa di Andai Kereta berikutnya."
- Kalimat pendek, bahasa obrolan, 1 kalimat = 1 shot (±3-6 detik)."""

ATURAN = """Aturan: fakta harus nyata dan bisa dicek; tidak menyebut operator/merek/aplikasi nyata (KRL boleh sebagai jenis kereta, ojek online boleh sebagai "ojol"), tidak ada nama orang nyata, tidak ada korban; kereta muncul alami dalam cerita. {YT_POLICY}"""

SHOTS_PANJANG = """Shot KHUSUS video panjang (layar lebar 16:9):
- kalender: kartu kalender "HARI KE-n" sebagai penanda bab/lompatan waktu; opsi hari (angka), sub (teks kecil, mis. "tanpa motor").
- kartu: kartu penjelasan di dinding; opsi judul (pendek, huruf besar), poin (1-3 teks pendek), kesimpulan (opsional, mis. "JADI? ...").
- angka: satu angka besar dengan label (timbangan, isi dompet, langkah); opsi nilai (teks, mis. "82,4"), label (mis. "kg", "langkah", "rupiah sebulan"), naik (true/false, warna).
- gerbong: di dalam gerbong KRL yang melaju; opsi padat (sepi|sedang|penuh), tokoh (berdiri di antara penumpang), expr.
- rumah: kamar/ruang depan rumah sederhana; opsi tokoh, expr, pose, jam ("pagi"|"malam").
- kantor_biasa: ruang kantor dengan meja-meja kerja; opsi tokoh, expr, pose, teman (nama tokoh kedua, opsional).
- klinik: ruang periksa dokter; opsi tokoh (dokter), pasien (nama tokoh), expr.
- trotoar: tokoh berjalan kaki di pinggir jalan kota/kampung; opsi tokoh, expr, payung (true saat hujan)."""


OPSI = ("Opsi umum: tokoh (nama tokoh); expr HANYA salah satu: biasa, kaget, takut, lega, fokus, marah, senang, datar; pose HANYA salah satu: "
        "berdiri, duduk, lari, menunjuk, panik, memegang, menoleh, menekan, memeriksa, menghitung, menyetir, menelepon, mengetik, mengangkat, "
        "melambai, berjalan, jongkok, berbaring, sesak, menarik; wajah & dua_tokoh: tempat (peron | perlintasan); dua_tokoh: kiri, kanan, "
        "expr_kiri, expr_kanan, geser (true); hp: mode video|grup, judul, angka, pesan [{nama, teks}], sorot; banding: judul, item [{ikon, label, teks, panjang 0-1}].")


def menu():
    return ide_cerita.shot_menu() + "\n\n" + SHOTS_PANJANG + "\n\n" + OPSI


EXPR = {"biasa", "kaget", "takut", "lega", "fokus", "marah", "senang", "datar"}


def rapikan(lines, tokoh=None):
    """Small values the writer invents (an expression or sfx we do not have, a weather word) are set to a safe one."""
    sfx = {p.stem for p in cerita.SFX_DIR.glob("*.wav")}
    for x in lines:
        sh = x.get("shot") or {}
        for k in ("expr", "expr_kiri", "expr_kanan", "expr_teman", "expr_pasien"):
            if k in sh and sh[k] not in EXPR:
                sh[k] = "biasa"
        if x.get("sfx") and x["sfx"] not in sfx:
            x["sfx"] = ""
        if x.get("cuaca") not in ("cerah", "gerimis", "deras"):
            x["cuaca"] = "cerah"
        if x.get("suara") and not ((tokoh or {}).get(x["suara"]) or {}).get("suara"):  # "narator" or a voiceless character
            x.pop("suara")
        if sh.get("jenis") == "hp" and not sh.get("pesan"):  # a phone screen used for an app: its figure as the one message
            sh["pesan"] = [{"nama": "", "teks": str(sh.get("angka") or x["text"])}]
    return lines


def outline(topic, opus):
    system = (f"Kamu penulis naskah channel YouTube 'Andai Kereta'. {RESEP}\n{ATURAN}\n\n"
              "Tulis KERANGKA untuk topik di bawah. Balas HANYA JSON: {\"yt_title\": \"judul <=70 huruf, pola '100 Hari Tanpa X?' atau "
              "'Apa Jadinya Kalau ...' TIDAK boleh, buat sendiri yang memancing penasaran\", \"thumb\": {\"atas\": \"2-3 kata putih (mis. 100 HARI)\", "
              "\"bawah\": \"2-4 kata warna (mis. TANPA MOTOR?)\", \"label\": \"2-3 kata label merah milik kita\"}, \"description\": \"2-3 kalimat ringkasan, "
              "lalu poin-poin fakta, lalu ajakan komentar dan 5-6 hashtag\", \"tags\": [...], \"sources\": [\"url\"], \"misteri\": \"...\", \"janji\": [3 frasa], "
              "\"tokoh\": {nama: {\"peran\", \"seragam\", \"celana\", \"kulit\", \"rambut\" (hex), \"topi\" (none|helm|pet|masinis|perawat), "
              "\"suara\" (bila berdialog: " + ", ".join(ide_cerita.SUARA) + "), \"gaya\" (arahan akting bahasa Inggris)}}, "
              "\"bab\": [{\"judul\": \"...\", \"hari\": angka atau null, \"isi\": \"beat-beat bab ini, 2-4 kalimat\", \"kata\": target kata}]} "
              "dengan 10-14 bab dan total kata 2100-2300. Tokoh utama bernama 'kamu'.").replace("{YT_POLICY}", __import__("produce").YT_POLICY)
    return opus(system, json.dumps({"topik": topic}, ensure_ascii=False))


def chapter(o, k, prev, opus, masalah=None):
    b = o["bab"][k]
    system = (f"Kamu penulis naskah channel YouTube 'Andai Kereta'. {RESEP}\n{ATURAN}\n\n"
              f"Tulis ISI bab {k + 1} dari {len(o['bab'])} sebagai daftar kalimat (±{b.get('kata', 180)} kata). Tiap kalimat: "
              "{\"text\", \"shot\": {\"jenis\", ...opsi}, \"cuaca\": cerah|gerimis|deras, \"sfx\": (satu dari: " +
              ", ".join(sorted(p.stem for p in cerita.SFX_DIR.glob("*.wav"))) + ", atau \"\"), \"emosi\": tegang|panik|kaget|serius|kagum|senang|lega|sedih|bisik|takut, "
              "\"kuning\": [1 kata penting persis dari kalimat itu], \"suara\": nama tokoh bila kalimat itu diucapkan tokoh (opsional)}. "
              "Variasikan shot, pakai kalender di awal bab yang punya hari, kartu untuk penjelasan, angka untuk angka penting, gerbong/trotoar/peron "
              "untuk perjalanan. Shot \"set\" DILARANG.\n\nDAFTAR SHOT:\n" + menu() +
              "\n\nBalas HANYA JSON: {\"lines\": [...]}").replace("{YT_POLICY}", __import__("produce").YT_POLICY)
    user = {"kerangka": {x: o[x] for x in ("yt_title", "misteri", "janji", "tokoh", "bab")}, "bab_ini": b, "kalimat_terakhir_bab_sebelumnya": prev}
    if masalah:
        user["masalah_jawaban_sebelumnya"] = masalah
    return rapikan(opus(system, json.dumps(user, ensure_ascii=False))["lines"], o["tokoh"])


CEK = ("Kamu pemeriksa fakta dan editor naskah video YouTube edukasi. Di bawah teks naskah bernomor. Periksa fakta (cek web bila ragu: "
       "kesehatan, biaya, transportasi), kewajaran, dan aturan: {ATURAN}. Balas HANYA JSON {\"koreksi\": [{\"no\": nomor, \"text\": \"kalimat "
       "pengganti\"}], \"catatan\": \"ringkas\"}; kosongkan koreksi bila semuanya benar. Kalimat pengganti tetap pendek dan gaya obrolan.")


def main(topic, out):
    import produce
    opus = produce.opus
    ofile = Path(str(out) + ".kerangka.json")  # kept, so a failed chapter does not cost the outline again
    o = load(ofile) if ofile.exists() else outline(topic, opus)
    save(ofile, o)
    log(f"outline: {o['yt_title']} | {len(o['bab'])} bab")
    bfile = Path(str(out) + ".bab.json")  # chapters already written, kept across a rerun
    done = load(bfile) if bfile.exists() else []
    bab, prev = done[:], (done[-1]["lines"][-4:] and [x["text"] for x in done[-1]["lines"][-4:]]) if done else []
    for k, b in enumerate(o["bab"]):
        if k < len(done):
            continue
        masalah = None
        for attempt in (1, 2, 3):
            lines = chapter(o, k, prev, opus, masalah) if attempt < 3 else lines
            try:
                panjang.check({"bab": [{"judul": b["judul"], "lines": lines}], "tokoh": o["tokoh"], "mekanisme": "rem"})
                break
            except ValueError as e:
                log(f"bab {k + 1} rejected ({attempt}): {e}")
                masalah = str(e)
                m = re.match(r"line (\d+)", masalah)
                if attempt == 2 and m:  # last resort: the offending line gets a safe shot (the main character's face)
                    lines[int(m.group(1)) - 1]["shot"] = {"jenis": "wajah", "tokoh": "kamu", "expr": "biasa"}
                    lines[int(m.group(1)) - 1].pop("suara", None)
                elif attempt >= 2:
                    raise
        bab.append({"judul": b["judul"], "hari": b.get("hari"), "lines": lines})
        save(bfile, bab)
        prev = [x["text"] for x in lines[-4:]]
        log(f"bab {k + 1}: {b['judul']} | {len(lines)} kalimat, {sum(len(x['text'].split()) for x in lines)} kata")
    s = {"title": o["yt_title"], "yt_title": o["yt_title"], "thumb": o["thumb"], "description": o["description"], "tags": o.get("tags", []),
         "sources": o.get("sources", []), "misteri": o.get("misteri"), "janji": o.get("janji"), "mekanisme": "rem", "tokoh": o["tokoh"], "bab": bab}
    flat = panjang.baris(s)
    teks = "\n".join(f"{i}. {x['text']}" for i, x in enumerate(flat))
    cek = opus(CEK.replace("{ATURAN}", ATURAN.replace("{YT_POLICY}", produce.YT_POLICY)), teks)
    for c in cek.get("koreksi", []):
        i = c.get("no")
        if isinstance(i, int) and 0 <= i < len(flat) and c.get("text"):
            x = flat[i]
            pos = sum(1 for y in flat[:i] if y["bab"] == x["bab"])  # its place within its chapter
            s["bab"][x["bab"]]["lines"][pos]["text"] = c["text"]
    s["catatan_cek"] = cek.get("catatan", "")
    panjang.check(s)
    save(Path(out), s)
    log(f"saved {out}: {len(flat)} kalimat, {sum(len(x['text'].split()) for x in panjang.baris(s))} kata, {len(cek.get('koreksi', []))} koreksi")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
