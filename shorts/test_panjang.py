"""Self-checks for the long-form videos (panjang.py). Run: .venv/bin/python shorts/test_panjang.py"""
import copy, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / "pipeline"))
import panjang  # noqa: E402

L = lambda text, shot, **k: {"text": text, "shot": shot, "cuaca": "cerah", "sfx": "", "emosi": "serius", **k}
SAMPLE = {
    "title": "t", "yt_title": "100 Hari Tanpa Motor", "description": "d", "mekanisme": "rem",
    "tokoh": {"kamu": {"seragam": "#1f6fb5", "topi": "none"}, "dokter": {"seragam": "#ffffff", "topi": "none", "suara": "Kore", "gaya": "calm doctor"}},
    "bab": [
        {"judul": "Pembuka", "lines": [L("Coba bayangin.", {"jenis": "trotoar", "tokoh": "kamu"}),
                                       L("Hari ketiga, kakimu pegal.", {"jenis": "kalender", "hari": 3})]},
        {"judul": "Cek kesehatan", "lines": [L("Dokter membaca hasil lab.", {"jenis": "klinik", "tokoh": "dokter", "expr": "fokus"}),
                                              L("Kurangi motor ya.", {"jenis": "klinik", "tokoh": "dokter"}, suara="dokter"),
                                              L("Kenapa jalan kaki penting?", {"jenis": "kartu", "judul": "KENAPA JALAN KAKI?", "poin": ["jantung", "gula darah"]}),
                                              L("Timbanganmu 82 kilo.", {"jenis": "angka", "nilai": "82,0", "label": "kg"}),
                                              L("KRL pagi penuh sesak.", {"jenis": "gerbong", "padat": "penuh"})]},
    ],
}


def bad(s):
    try:
        panjang.check(s)
    except ValueError:
        return True
    return False


def test_sample_passes():
    assert panjang.check(copy.deepcopy(SAMPLE)) == SAMPLE
    assert [x["bab"] for x in panjang.baris(SAMPLE)] == [0, 0, 1, 1, 1, 1, 1]


def test_check_rejects():
    def edit(f):
        s = copy.deepcopy(SAMPLE)
        f(s)
        return s
    cases = {
        "unknown shot": edit(lambda s: s["bab"][0]["lines"][0]["shot"].update(jenis="drone")),
        "empty chapter": edit(lambda s: s["bab"].append({"judul": "x", "lines": []})),
        "calendar without day": edit(lambda s: s["bab"][0]["lines"][1]["shot"].pop("hari")),
        "card with four points": edit(lambda s: s["bab"][1]["lines"][2]["shot"].update(poin=["a", "b", "c", "d"])),
        "crowd level": edit(lambda s: s["bab"][1]["lines"][4]["shot"].update(padat="sesak sekali")),
        "voice of nobody": edit(lambda s: s["bab"][1]["lines"][1].update(suara="siapa")),
        "no chapter title": edit(lambda s: s["bab"][0].update(judul="")),
    }
    for name, s in cases.items():
        assert bad(s), f"accepted: {name}"


def test_gabung_bab():
    ps = [{"fps": 30, "frames": 90, "scenes": [{"from": 0, "words": [{"w": "a", "s": 0}]}, {"from": 45, "words": [{"w": "b", "s": 3}]}]},
          {"fps": 30, "frames": 60, "scenes": [{"from": 0, "words": [{"w": "c", "s": 0}]}]}]
    p = panjang.gabung_bab(ps, jeda=0.5)
    assert [x["from"] for x in p["scenes"]] == [0, 45, 105]  # the second chapter starts after 90 frames and a 15-frame pause
    assert p["frames"] == 90 + 15 + 60 and p["scenes"][1]["words"] == [{"w": "b", "s": 3}]


def test_bab_waktu():
    s = {"bab": [{"judul": "Pembuka", "lines": [{}, {}]}, {"judul": "Hari pertama", "lines": [{}]}, {"judul": "Penutup", "lines": [{}]}]}
    lines = [{"at": 0.0}, {"at": 4.0}, {"at": 65.4}, {"at": 3725.0}]
    assert panjang.bab_waktu(s, lines) == ["0:00 Pembuka", "1:05 Hari pertama", "1:02:05 Penutup"]


def test_heard_numbers_count_as_words():
    import tts
    assert tts.terbilang(96) == "sembilan puluh enam"
    assert tts.terbilang(11) == "sebelas" and tts.terbilang(100) == "seratus" and tts.terbilang(1500) == "seribu lima ratus"
    assert tts.terbilang(3513) == "tiga ribu lima ratus tiga belas"
    # whisper writes spoken numbers as digits: they count as the words the script has
    assert tts.huruf(["Lingkar", "perutnya", "96", "senti,", "ya."]) == len(tts.alnum("Lingkarperutnyasembilanpuluhenamsentiya"))


def test_tokoh_colours_from_descriptions():
    import cerita
    t = cerita.rapikan_tokoh({"kamu": {"seragam": "kemeja biru muda #A9CBEA, tas abu", "celana": "abu tua #3E4248", "topi": "none (rambut pendek)"},
                              "rina": {"seragam": "#F4F4F2", "kulit": "sawo matang", "topi": "pet"}})
    assert t["kamu"]["seragam"] == "#A9CBEA" and t["kamu"]["celana"] == "#3E4248" and t["kamu"]["topi"] == "none"
    assert t["rina"]["seragam"] == "#F4F4F2" and "kulit" not in t["rina"] and t["rina"]["topi"] == "pet"


if __name__ == "__main__":
    fails = 0
    for name, f in list(globals().items()):
        if name.startswith("test_"):
            try:
                f()
                print("ok", name)
            except Exception as e:  # noqa: BLE001
                fails += 1
                print("FAIL", name, repr(e)[:300])
    sys.exit(1 if fails else 0)
