"""Facebook, TikTok and Threads texts for the channel's videos, for uploading them by hand.
python3 shorts/caption_sosmed.py   (hourly from cron, before dashboard_gitgit/scripts/konten-arsip.py copies them)

Every finished video (since the channel became the train channel) whose data/caption/<run>.json lacks a platform
gets it, written from its YouTube title and description, so no new facts. The archive turns each into a text file per
platform in the video's folder on files.gitgitmiko.my.id. A video Claude fails on is tried again the next hour.
"""
import json
import sqlite3
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "pipeline"))
from common import claude_json, log, save  # noqa: E402

DARI = "20261201"  # the train channel's first day
OUT = ROOT / "data" / "caption"
BATCH = 8
# longest title (0: the platform has none) and description, in characters; fewest and most hashtags
MAKS = {"facebook": (90, 900, 3, 6), "tiktok": (70, 300, 3, 6), "threads": (0, 440, 1, 1)}

SYS = """Kamu penulis caption media sosial berbahasa Indonesia untuk video pendek tentang kereta. Pemilik video mengunggahnya sendiri, manual, di Facebook pribadinya, TikTok, dan Threads. Untuk TIAP video di masukan, tulis tiga versi yang benar-benar berbeda gayanya:

- facebook: "judul" maks 80 karakter, bikin penasaran, boleh 1 emoji. "deskripsi" 2-4 kalimat (maks 700 karakter), gaya bercerita ke teman dan keluarga: buka dengan rasa penasaran, satu fakta paling menarik, tutup dengan pertanyaan ringan yang enak dijawab di komentar.
- tiktok: "judul" maks 60 karakter, singkat dan menohok. "deskripsi" 1-2 kalimat pendek (maks 200 karakter), santai, bikin orang menonton sampai habis.
- threads: TANPA judul. "deskripsi" 1-3 kalimat (maks 380 karakter) seperti celetukan atau obrolan spontan orang biasa, sudut pandang pribadi ("Baru kepikiran...", "Ternyata...", pendapat yang mengundang debat ringan; jangan selalu pembuka yang sama), boleh dipecah baris, tidak terdengar seperti iklan atau judul berita; akhiri dengan hal yang memancing balasan. "hashtag" TEPAT SATU, topik umum yang ramai (Threads hanya memakai satu topik).

Aturan:
- Pakai HANYA fakta dan angka yang ada di masukan; jangan menambah atau membulatkan sendiri. Jangan membocorkan jawaban atau akhir cerita di versi mana pun: pancing rasa penasarannya. Fakta yang MENJELASKAN misterinya (sebab, cara kerja, angka jawaban) termasuk bocoran, juga di versi facebook; pakai fakta lain sebagai pancingan.
- Pengandaian tetap disebut pengandaian; cerita fiksi jangan ditulis seolah kejadian nyata.
- Jangan menyebut nama operator, merek, atau instansi; jangan menyebut YouTube, Shorts, subscribe, atau channel lain; tanpa tautan.
- "hashtag": 4-6 untuk facebook dan tiktok, diawali #, tanpa spasi, sesuai isi dan platformnya.

Balas HANYA JSON: {"video":[{"run":"<run dari masukan>","facebook":{"judul":"...","deskripsi":"...","hashtag":["#..."]},"tiktok":{"judul":"...","deskripsi":"...","hashtag":["#..."]},"threads":{"deskripsi":"...","hashtag":["#..."]}}]}"""


def cek(v):
    """One video's captions, tidied, or ValueError."""
    out = {"run": v["run"]}
    for k, (j, d, t0, t1) in MAKS.items():
        x = v.get(k) or {}
        judul, isi = str(x.get("judul") or "").strip(), str(x.get("deskripsi") or "").strip()
        tag = list(dict.fromkeys("#" + str(t).strip().lstrip("#").replace(" ", "") for t in x.get("hashtag") or [] if str(t).strip("# ")))[:t1]
        if (j and not judul) or not isi or len(judul) > j > 0 or len(isi) > d or len(tag) < t0:
            raise ValueError(f"{v['run']} {k}: judul {len(judul)}/{j}, deskripsi {len(isi)}/{d}, {len(tag)} hashtag")
        if "http" in isi or "youtube" in (judul + isi).lower():
            raise ValueError(f"{v['run']} {k}: a link or YouTube in the text")
        out[k] = {**({"judul": judul} if j else {}), "deskripsi": isi, "hashtag": tag}
    return out


def lama(run):
    f = OUT / f"{run}.json"
    return json.loads(f.read_text()) if f.exists() else {}


def belum():
    """Finished videos lacking the text of a platform, newest first."""
    with sqlite3.connect(f"file:{ROOT / 'data' / 'whatif.db'}?mode=ro", uri=True) as d:
        rows = d.execute("SELECT id, title, data FROM runs WHERE status IN ('rendered', 'uploaded') AND id >= ? AND data IS NOT NULL "
                         "ORDER BY id DESC", (DARI,)).fetchall()
    return [(i, t, json.loads(j)) for i, t, j in rows if not MAKS.keys() <= lama(i).keys()]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    todo = belum()
    for k in range(0, len(todo), BATCH):
        part = todo[k:k + BATCH]
        try:
            r = claude_json("sonnet", SYS, json.dumps({"video": [{"run": i, "judul_asli": t, "isi": (j.get("description") or "").split("\nSumber:")[0].strip()} for i, t, j in part]}, ensure_ascii=False))
        except Exception as e:  # noqa: BLE001 - Claude down or its limit: the next hour tries again
            log("captions failed:", str(e)[:200])
            return
        runs = {i: t for i, t, _ in part}
        for v in r.get("video", []):
            try:
                if v.get("run") in runs:
                    save(OUT / f"{v['run']}.json", {"judul_asli": runs[v["run"]], **cek(v), **lama(v["run"])})  # the archive finds the video by that title
                    log("caption:", v["run"])
            except (ValueError, KeyError, TypeError, AttributeError) as e:
                log("caption rejected:", e)


if __name__ == "__main__":
    main()
