"""Tomorrow's three "how it works" Shorts, chosen at 19:00. python3 shorts/ide_mekanisme.py <YYYY-MM-DD>

slot2 (12:00) gets a NEW mechanism with a spec the 22:00 asset builder (bangun_aset.py) turns into a composition;
slot3 (15:00) and slot4 (18:00) reuse built sets (the least recently used) with fresh angles. Opus decides from the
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

NEW_SLOT, REUSE_SLOTS = "slot2", ("slot3", "slot4")

SYS = """Kamu kepala konten channel YouTube Shorts kereta api format "cara kerja": tiap video menjelaskan SATU mekanisme kereta dalam animasi 3D (Remotion + three.js) 18-24 detik, 5 kalimat, narator. Video terbaik kita: wesel (kereta tak punya setir), 18 ribu views, ditonton 113%.

Pilih 3 ide untuk BESOK:
1. slot2: mekanisme BARU yang belum ada di katalog. Malam ini sebuah agen AI akan membangun animasinya dalam ~80 menit dengan bentuk dasar three.js (box, silinder, lathe, torus) di dunia rel yang sudah ada (rel, kereta KRL/lokomotif, pemandangan, panggung penjelas gelap). Jadi pilih mekanisme yang BENDANYA JELAS dan GERAKANNYA SEDERHANA tapi memuaskan dilihat (bagian yang bergeser, berputar, mengunci, menyala), bukan konsep abstrak. Contoh arah: palang pintu perlintasan otomatis, pintu otomatis KRL, rel gigi di tanjakan, sistem rem darurat masinis (deadman), bogie dan suspensinya, wesel pegas, kereta gantung. Sertakan "spec" lengkap untuk agen.
2. slot3 dan slot4: pakai set yang SUDAH ADA (hanya dari "set_boleh_dipakai", dua set berbeda), masing-masing dengan SUDUT BARU yang belum pernah dibuat (lihat judul per set). Beat set itu tetap sama; yang berubah skenario, pertanyaan, angka, atau jenis keretanya.

Prioritas: potensi views. Pakai data "performa" (views dan persen ditonton per video kita) untuk menilai pola yang menang. Hook = aksi + taruhan yang terlihat di 1,5 detik pertama (bukan pertanyaan, bukan "Ada..."). Fakta harus benar (boleh cek web). Hindari kecelakaan nyata, politik, SARA, menakut-nakuti orang naik kereta.
{YT_POLICY}

Balas HANYA JSON:
{"insight":"2-4 kalimat: pola yang menang dan kenapa 3 ide ini",
 "ideas":[
  {"slot":"slot2","baru":true,"mekanisme":"slug_huruf_kecil","topic":"pertanyaan singkat","angle":"1-2 kalimat","hook":"draf kalimat 1","yt_title":"maks 70 karakter + 1 emoji","alasan":"kenapa views tinggi","skor":8,
   "spec":{"komposisi":"NamaPascalCase","topik":"...","rintangan":[],"beats":["5 beat: apa yang dikatakan DAN diperagakan, urut, masing-masing dengan saran kata kunci"],
     "fakta":["4-6 fakta nyata"],"sumber":["2-3 URL"],
     "visual":"untuk agen: shot hook (aksi dekat, kamera bergerak), benda apa yang dimodelkan di panggung, bagian mana yang bergerak/menyala di tiap beat, shot penutup"}},
  {"slot":"slot3","baru":false,"mekanisme":"kunci set","topic":"...","angle":"...","hook":"...","yt_title":"...","alasan":"...","skor":8},
  {"slot":"slot4","baru":false,"mekanisme":"kunci set","topic":"...","angle":"...","hook":"...","yt_title":"...","alasan":"...","skor":8}]}"""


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
    """Raises unless the three ideas fit the plan: one new set with a usable spec, two different built sets."""
    ideas = {i.get("slot"): i for i in out.get("ideas", [])}
    new = ideas.get(NEW_SLOT) or {}
    spec = new.get("spec") or {}
    if not re.fullmatch(r"[a-z][a-z0-9_]{2,30}", new.get("mekanisme") or "") or new["mekanisme"] in mekanisme.MEKANISME:
        raise ValueError(f"slot2 needs a new set key, got {new.get('mekanisme')!r}")
    comps = {m["komposisi"] for m in mekanisme.MEKANISME.values()}
    if not re.fullmatch(r"[A-Z][A-Za-z]{2,30}", spec.get("komposisi") or "") or spec["komposisi"] in comps:
        raise ValueError(f"slot2 needs a new composition name, got {spec.get('komposisi')!r}")
    if len(spec.get("beats") or []) != 5 or not spec.get("fakta") or not spec.get("visual"):
        raise ValueError("slot2 spec needs 5 beats, facts and a visual brief")
    used = [ideas.get(s, {}).get("mekanisme") for s in REUSE_SLOTS]
    if any(k not in mekanisme.MEKANISME for k in used) or len(set(used)) != 2:
        raise ValueError(f"slot3/slot4 need two different built sets, got {used}")
    new["baru"] = True
    for s in REUSE_SLOTS:
        ideas[s]["baru"] = False
    return out


def main(day):
    hist = mekanisme.history()
    last = {h["mekanisme"]: h.get("at", "")[:10] for h in hist}
    order = sorted(mekanisme.MEKANISME, key=lambda k: last.get(k, ""))
    brief = {
        "besok": day,
        "katalog": [{"set": k, "topik": m["topik"], "terakhir_dipakai": last.get(k), "judul_set_ini": [h["title"] for h in hist if h["mekanisme"] == k]}
                    for k, m in mekanisme.MEKANISME.items()],
        "set_boleh_dipakai": order[:4],  # the least recently used sets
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
    out["format"] = "mekanisme"
    save(ROOT / "data" / "ideas" / f"{day}.json", out)
    log("insight:", out.get("insight", ""))
    for i in out["ideas"]:
        log(f"{i['slot']}: {'BARU ' if i.get('baru') else ''}{i['mekanisme']} | {i.get('yt_title')} | skor {i.get('skor')}")


if __name__ == "__main__":
    main(sys.argv[1])
