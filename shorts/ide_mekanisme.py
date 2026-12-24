"""Tomorrow's "Andai Kereta" Short (a what-if about trains, ~25 s; was "how it works" until 2026-12-20), chosen at 19:00. python3 shorts/ide_mekanisme.py <YYYY-MM-DD>

slot2 (12:00) gets a NEW mechanism with a spec the 22:00 asset builder (bangun_aset.py) turns into a composition.
A set is never reused (same animation = looks like a reupload): slot3/slot4 take a built set that has no video yet,
else they are skipped (mekanisme.py). Opus decides from the
catalog, every title made so far and how our own mechanism videos did (data/analytics). Writes data/ideas/<day>.json
in the shape server.produce and mekanisme.py read (each idea has slot, mekanisme, topic, angle, hook, yt_title).
"""
import json, re, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(ROOT / "pipeline"))
import mekanisme  # noqa: E402
import produce  # noqa: E402
from common import load, log, save  # noqa: E402

NEW_SLOT = "slot2"

BEATS = 3  # the "andai" format (2026-12-20): three lines, ~25 s, a loop

SYS = """Kamu kepala konten channel YouTube Shorts "Andai Kereta": tiap video satu PENGANDAIAN tentang kereta yang dijawab dengan hitungan atau fakta nyata, diperagakan dalam SATU animasi 3D (Remotion + three.js) sekitar 25 detik yang loop, 3 bagian (beat) dibacakan narator. Video terbaik kita pendek dan loop: wesel (kereta tak punya setir) 300 ribu views ditonton 106%, palang perlintasan 100 ribu (97%); video 1-2 menit kita jatuh ke 1-2 ribu views.

Pilih 1 ide untuk BESOK, slot2: pengandaian BARU "Andai kereta ..." yang luas dan bikin penasaran, tidak harus soal mekanisme kereta. Contoh arah (jangan disalin persis): andai kereta ditarik gajah, butuh berapa gajah?; andai KRL didorong penumpangnya sendiri; andai rel dibuat dari es; andai kereta melaju di Bulan; andai satu gerbong diisi air; andai kereta selebar jalan tol; andai lokomotif diganti mesin motor. Syarat ide:
- jawabannya NYATA dan bisa dihitung atau dicek (gaya tarik gajah, berat kereta, gesekan roda, dsb.), dengan satu ANGKA yang mengejutkan sebagai jawaban;
- bisa diperagakan dengan SATU gerakan yang memuaskan dilihat (gajah ditambah satu per satu sampai kereta bergerak, es mencair di bawah roda, ...), bukan konsep abstrak;
- belum pernah dibuat (lihat judul dan katalog).
Malam ini agen AI membangun animasinya dalam ~80 menit dengan bentuk dasar three.js (box, silinder, lathe, torus, bola) di dunia kereta 3D yang sudah ada (rel ganda dengan kabel listrik atas, stasiun dua peron dengan penumpang, perlintasan berpalang dengan antrean kendaraan, sawah, kampung, kota, pantai; plus panggung penjelas gelap). Hewan/benda baru harus mudah dikenali dari bentuk dasar itu. Tiga beat, dibangun dari SATU PERTANYAAN yang baru terjawab di akhir:
(1) 0-5 dtk: aksi yang langsung terlihat + pertanyaan bertaruhan yang DIUCAPKAN (mis. sepuluh gajah menarik, kereta diam: "Butuh berapa lagi?"); pertanyaan itu juga tampil besar di layar sejak frame pertama;
(2) 5-14 dtk: ketegangan naik: percobaan yang belum cukup, petunjuk mengejutkan, atau tebakan yang ternyata salah; sesuatu di layar terus mendekati batasnya (penghitung, pegas, jarum), TANPA menyebut jawaban dan tanpa membacakan rumus;
(3) 14-24 dtk: jawaban TERJADI di depan mata (kereta bergerak, batas terlewati) dan baru saat itu "angka" muncul besar, lalu nyambung ke awal (loop).
Jangan pilih ide yang jawabannya cuma angka berat atau volume tanpa sesuatu yang bisa BERHASIL atau GAGAL di layar. Perubahan yang diperagakan harus jelas di layar HP (pegas ambles 13 cm tidak terlihat: buat close-up atau lebih-lebihkan sebagai ilustrasi). Sertakan "spec" lengkap untuk agen.

Prioritas: potensi views. Pakai data "performa" (views dan persen ditonton per video kita) untuk menilai pola yang menang. Hook = aksi yang terlihat di 1,5 detik pertama, langsung disusul pertanyaan bertaruhan (bukan "Ada..."). Fakta dan hitungan harus benar (boleh cek web). Hindari kecelakaan nyata, kekejaman pada hewan, politik, SARA, menakut-nakuti orang naik kereta.
{YT_POLICY}

Balas HANYA JSON:
{"insight":"2-4 kalimat: pola yang menang dan kenapa ide ini",
 "ideas":[
  {"slot":"slot2","baru":true,"mekanisme":"slug_huruf_kecil","topic":"pertanyaan singkat","angle":"1-2 kalimat","hook":"aksi pendek + pertanyaan yang diucapkan","pertanyaan":"3-6 kata untuk layar, mis. RELNYA KUAT NGGAK?","yt_title":"maks 70 karakter + 1 emoji","alasan":"kenapa views tinggi","skor":8,
   "spec":{"komposisi":"NamaPascalCase","topik":"...","rintangan":[],"beats":["3 beat: apa yang dikatakan DAN diperagakan, urut, masing-masing dengan saran kata kunci"],
     "fakta":["4-6 fakta nyata"],"sumber":["2-3 URL"],
     "pertanyaan":"sama dengan pertanyaan di atas","angka":"SATU jawaban singkat untuk layar, mis. 30 GAJAH",
     "visual":"untuk agen: shot hook (aksi dekat, kamera bergerak), hewan/benda apa yang dimodelkan dan dari bentuk apa, apa yang bergerak di tiap beat, kapan angka muncul, shot penutup yang nyambung ke shot pertama"}}]}"""


def performance():
    """Views and percent viewed of our mechanism videos, by set and title."""
    f = ROOT / "data" / "analytics" / "videos.json"
    if not f.exists():
        return []
    by_run = {h["run"]: h["mekanisme"] for h in mekanisme.history()}
    rows = [v for v in load(f).get("videos", []) if v.get("run") in by_run]
    return [{"set": by_run[v["run"]], "judul": v.get("title"), "views": v.get("views"),
             "persen_ditonton": round(v.get("averageViewPercentage") or 0)} for v in sorted(rows, key=lambda v: -(v.get("views") or 0))]


def check(out):
    """Raises unless the idea fits the plan: one new set with a usable spec."""
    ideas = {i.get("slot"): i for i in out.get("ideas", [])}
    new = ideas.get(NEW_SLOT) or {}
    spec = new.get("spec") or {}
    if not re.fullmatch(r"[a-z][a-z0-9_]{2,30}", new.get("mekanisme") or "") or new["mekanisme"] in mekanisme.MEKANISME:
        raise ValueError(f"slot2 needs a new set key, got {new.get('mekanisme')!r}")
    comps = {m["komposisi"] for m in mekanisme.MEKANISME.values()}
    if not re.fullmatch(r"[A-Z][A-Za-z]{2,30}", spec.get("komposisi") or "") or spec["komposisi"] in comps:
        raise ValueError(f"slot2 needs a new composition name, got {spec.get('komposisi')!r}")
    if len(spec.get("beats") or []) != BEATS or not spec.get("fakta") or not spec.get("visual"):
        raise ValueError(f"slot2 spec needs {BEATS} beats, facts and a visual brief")
    if "?" not in (spec.get("pertanyaan") or "") or len(spec["pertanyaan"].split()) > 7:
        raise ValueError(f"slot2 spec needs pertanyaan: a short question for the screen (at most 7 words, with '?'), got {spec.get('pertanyaan')!r}")
    spec["format"] = "andai"
    new["baru"] = True
    out["ideas"] = [new]  # no reuse slots: a built set gets one video only
    return out


def main(day):
    hist = mekanisme.history()
    last = {h["mekanisme"]: h.get("at", "")[:10] for h in hist}
    brief = {
        "besok": day,
        "katalog": [{"set": k, "topik": m["topik"], "terakhir_dipakai": last.get(k), "judul_set_ini": [h["title"] for h in hist if h["mekanisme"] == k]}
                    for k, m in mekanisme.MEKANISME.items()],
        "performa": performance(),
        "judul_yang_sudah_pernah_dibuat": produce.previous_titles(),
    }
    system = SYS.replace("{YT_POLICY}", produce.YT_POLICY)
    out = produce.opus(system, json.dumps(brief, ensure_ascii=False))
    try:
        out = check(out)
    except ValueError as e:  # one more go with the reason
        log("ideas rejected:", e)
        out = check(produce.opus(system, json.dumps({**brief, "jawaban_sebelumnya": out, "masalah": str(e)}, ensure_ascii=False)))
    out["format"] = "mekanisme"  # server.produce runs mekanisme.py for it; the set's own catalog entry says "andai"
    save(ROOT / "data" / "ideas" / f"{day}.json", out)
    log("insight:", out.get("insight", ""))
    for i in out["ideas"]:
        log(f"{i['slot']}: {'BARU ' if i.get('baru') else ''}{i['mekanisme']} | {i.get('yt_title')} | skor {i.get('skor')}")


if __name__ == "__main__":
    main(sys.argv[1])
