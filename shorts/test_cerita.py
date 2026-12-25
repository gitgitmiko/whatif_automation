"""Self-checks for the story Shorts (cerita.py, src/cerita). Run: .venv/bin/python shorts/test_cerita.py"""
import copy, json, re, sys, traceback
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / "pipeline"))
import cerita  # noqa: E402
import ide_cerita  # noqa: E402
import bangun_shot  # noqa: E402

SAMPLE = json.loads((HERE / "naskah_cerita" / "masinis_pasir.json").read_text())
PALANG = json.loads((HERE / "naskah_cerita" / "palang_ojol.json").read_text())


def bad(s):
    try:
        cerita.check(s)
    except ValueError:
        return True
    return False


def test_sample_script_passes():
    assert cerita.check(copy.deepcopy(SAMPLE)) == SAMPLE
    assert len(SAMPLE["lines"]) == 33


def test_palang_script_passes():
    assert cerita.check(copy.deepcopy(PALANG)) == PALANG
    # the explanation stays simple: no set's technical stage, one comparison graphic
    assert not any(x["shot"]["jenis"] == "set" for x in PALANG["lines"])
    assert [x["shot"]["jenis"] for x in PALANG["lines"]].count("banding") == 1


def test_set_shots_use_only_stage_beats():
    # a built set's world shots are in its own published video: a story may only cut to its explainer stage
    s = copy.deepcopy(SAMPLE)
    next(x for x in s["lines"] if x["shot"]["jenis"] == "set")["shot"].update(set="rem", beat=1)
    assert bad(s)
    for x in PALANG["lines"] + SAMPLE["lines"]:
        sh = x["shot"]
        if sh["jenis"] == "set":
            assert sh["beat"] in cerita.STAGE_BEATS[sh.get("set", "pasir_lokomotif")], sh


def test_palang_has_no_group_chat():
    assert not any(x["shot"]["jenis"] == "hp" and x["shot"].get("mode") == "grup" for x in PALANG["lines"])
    assert PALANG["lines"][11]["text"] == "Pak, keretanya masih jauh, maju aja!"
    assert PALANG["lines"][11]["shot"]["tokoh"] == "pengantre"


def test_stage_beats_match_ts():
    ts = (HERE / "src" / "cerita" / "sets.tsx").read_text()
    for name, beats in cerita.STAGE_BEATS.items():
        block = ts[ts.index(f"  {name}: {{"):]
        block = block[:block.index("\n")]
        assert sorted(int(b) for b in re.findall(r"(\d): \{at:", block)) == sorted(beats), (name, block)


def test_check_rejects_unknown_shot_set():
    s = copy.deepcopy(SAMPLE)
    next(x for x in s["lines"] if x["shot"]["jenis"] == "set")["shot"]["set"] = "wesel"
    assert bad(s)
    s = copy.deepcopy(PALANG)
    next(x for x in s["lines"] if x["shot"]["jenis"] == "nerobos")["shot"]["mode"] = "terbang"
    assert bad(s)


def test_check_rejects_bad_comparison():
    for item in (None, [], [{"label": "Motor", "teks": "x"}], [{"label": "Motor", "teks": "x", "panjang": 1.5}]):
        s = copy.deepcopy(PALANG)
        sh = next(x for x in s["lines"] if x["shot"]["jenis"] == "banding")["shot"]
        sh.pop("item")
        if item is not None:
            sh["item"] = item
        assert bad(s), item


def test_character_line_has_its_own_voice():
    x = PALANG["lines"][11]
    assert x["suara"] == "pengantre" and PALANG["tokoh"]["pengantre"]["suara"] not in ("", "Charon")
    s = copy.deepcopy(PALANG)
    s["lines"][11]["suara"] = "siapa"
    assert bad(s)
    s = copy.deepcopy(PALANG)
    s["tokoh"]["pengantre"].pop("suara")
    assert bad(s)


def test_gabung_inserts_character_line():
    # narrator: lines 0, 1, 3 (line 2 is a character's); frames at 30 fps
    s = {"lines": [{"text": "a b"}, {"text": "c"}, {"text": "d e", "suara": "x"}, {"text": "f"}]}
    pn = {"fps": 30, "frames": 300, "scenes": [
        {"from": 0, "words": [{"w": "a", "s": 0}, {"w": "b", "s": 9}]},
        {"from": 60, "words": [{"w": "c", "s": 0}]},
        {"from": 150, "words": [{"w": "f", "s": 3}]}]}
    pc = {2: {"fps": 30, "frames": 45, "scenes": [{"from": 0, "words": [{"w": "d", "s": 0}, {"w": "e", "s": 12}]}]}}
    p, cuts = cerita.gabung(s, pn, pc)
    assert cuts == [(5.0, cerita.JEDA, 1.5)]  # at the start of line 3 (150 f), a pause, the 45-frame clip
    shift = round((2 * cerita.JEDA + 1.5) * 30)
    assert [x["from"] for x in p["scenes"]] == [0, 60, 150 + round(cerita.JEDA * 30), 150 + shift]
    assert p["scenes"][2]["words"] == [{"w": "d", "s": 0}, {"w": "e", "s": 12}]
    assert p["frames"] == 300 + shift


def test_rapikan_moves_splice_past_the_last_word():
    import numpy as np
    # speech 0-2.3 s, quiet 2.3-2.6 s, speech again; whisper put line 2 at 2.0 s (inside the last word)
    a = np.zeros(4 * cerita.SR, np.int16)
    a[:round(2.3 * cerita.SR)] = 8000
    a[round(2.6 * cerita.SR):] = 8000
    assert abs(cerita.sunyi(a, 2.0) - 2.31) < 0.04
    assert cerita.sunyi(a, 0.5, cari=1.0) == 0.5  # no gap within reach: unchanged
    s = {"lines": [{"text": "a"}, {"text": "b", "suara": "x"}, {"text": "c"}]}
    pn = {"fps": 30, "frames": 120, "scenes": [{"from": 0, "words": [{"w": "a", "s": 0}]},
                                              {"from": 60, "words": [{"w": "c", "s": 3}]}]}
    cerita.rapikan(s, pn, a)
    assert 69 <= pn["scenes"][1]["from"] <= 71
    assert pn["scenes"][1]["from"] + pn["scenes"][1]["words"][0]["s"] == 63  # the word keeps its own time


def test_periksa_hasil_and_one_fix_round():
    import periksa_aset as pa
    out = 'Ban berputar terbalik.\n{"masalah": [{"baris": 3, "apa": "roda", "berat": "serius"}, {"baris": 4, "apa": "x", "berat": "kecil"}]}\n'
    assert [x["baris"] for x in pa.hasil(out)] == [3, 4]
    assert pa.hasil('{"masalah": []}') == []
    try:
        pa.hasil("no json")
        assert False
    except ValueError:
        pass
    calls = []
    # fixed on the second look: passes after one fix and a re-validation
    looks = iter([[{"baris": 1, "apa": "a"}], []])
    pa.putaran(lambda: next(looks), lambda m: calls.append("fix"), lambda: calls.append("val"))
    assert calls == ["fix", "val"]
    # clean first look: no fix
    calls.clear()
    pa.putaran(lambda: [], lambda m: calls.append("fix"), lambda: calls.append("val"))
    assert calls == []
    # still wrong after the fix: the build fails
    try:
        pa.putaran(lambda: [{"baris": 2, "apa": "melayang"}], lambda m: None, lambda: None)
        assert False
    except ValueError as e:
        assert "melayang" in str(e)


def test_keras_follows_the_voice():
    import numpy as np
    n = cerita.SR // cerita.FPS
    bunyi = lambda k: np.tile([9000, -9000], k * n // 2).astype(np.int16)  # noqa: E731
    diam = lambda k: np.zeros(k * n, np.int16)  # noqa: E731
    a = np.concatenate([bunyi(3), diam(10), bunyi(20), diam(12), bunyi(3)])
    k = cerita.keras(a, 0, len(a) / cerita.SR)
    assert len(k) == 48 and all(k[:3]) and not any(k[3:13]) and all(k[13:33]) and not any(k[33:])  # the last blip is the next line's
    assert cerita.keras(a, 1, 1) == []
    L = cerita.sample({**PALANG, "lines": [{**PALANG["lines"][0], "suara": next(iter(PALANG["tokoh"]))}, PALANG["lines"][1]]})["lines"]
    assert L[0]["suara"] and "suara" not in L[1]


def test_pemeran_and_kereta():
    assert {"masinis", "ibu_pedagang", "pemuda", "ibu"} <= cerita.pemeran_terdaftar()
    assert {"argo", "krl_cli125", "whoosh"} <= cerita.kereta_terdaftar()
    t = cerita.rapikan_tokoh({"Bu Sumi": {}, "Pak Darto": {"pemeran": "ojol"}, "Rini": {"suara": "Leda"}, "Yanto": {"pemeran": "robot"}, "Mbah Kinah": {}})
    assert [t[k]["pemeran"] for k in t] == ["ibu", "ojol", "gadis", "pemuda", "nenek"]
    for salah in ({"kereta": "shinkansen"}, {"tokoh": {**PALANG["tokoh"], "x": {"pemeran": "robot"}}}):
        try:
            cerita.check({**PALANG, **salah})
        except ValueError:
            continue
        raise AssertionError(f"accepted {salah}")
    assert all(x.get("pemeran") for x in cerita.sample(PALANG)["tokoh"].values())


def test_putaran_keeps_fixing_while_there_is_time():
    import periksa_aset as pa
    bad = [{"baris": 1, "apa": "a"}]
    calls, looks = [], iter([bad, bad, bad, []])
    pa.putaran(lambda: next(looks), lambda m: calls.append("fix"), lambda: None, lambda: True)
    assert calls == ["fix"] * 3
    # never more than ROUNDS, and only the first one when the deadline is near
    for lanjut, n in ((True, pa.ROUNDS), (False, 1)):
        calls.clear()
        try:
            pa.putaran(lambda: bad, lambda m: calls.append("fix"), lambda: None, lambda: lanjut)
            assert False, "must fail"
        except ValueError:
            assert len(calls) == n


def test_a_few_bad_lines_get_their_stock_shot():
    import json
    import tempfile
    import bangun_shot
    import periksa_aset as pa
    bad = [{"baris": 4, "apa": "a"}, {"baris": 2, "apa": "b"}, {"baris": 4, "apa": "c"}]
    fix = lambda m: None  # noqa: E731
    assert pa.putaran(lambda: bad, fix, lambda: None, boleh=2) == [2, 4]
    assert pa.putaran(lambda: [], fix, lambda: None) == []
    for m, boleh in ((bad, 1), ([{"apa": "a problem without a line"}], 5)):
        try:
            pa.putaran(lambda: m, fix, lambda: None, boleh=boleh)
            assert False, "must fail"
        except ValueError:
            pass
    f = Path(tempfile.mkdtemp()) / "ideas.json"
    f.write_text(json.dumps({"ideas": [{"format": "cerita", "script": {"lines": [{"shot_baru": {"jenis": "x"}, "shot": {}} for _ in range(3)]}}]}))
    bangun_shot.pakai_cadangan(f, [2])
    assert ["shot_baru" in x for x in json.loads(f.read_text())["ideas"][0]["script"]["lines"]] == [True, False, True]


def test_after_a_fix_only_the_wrong_scenes_are_looked_at_again():
    import datetime as dt
    import periksa_aset as pa
    dilihat, asli = [], (pa.strips, pa.cek, pa.claude)
    hasil = iter([[{"baris": 3, "apa": "a"}], []])
    pa.strips = lambda sw, k, p, c, idx, out, gl: dilihat.append(list(idx)) or {i: Path("/x/out.png") for i in idx}
    pa.cek, pa.claude = (lambda *a, **k: next(hasil)), (lambda *a, **k: "")
    try:
        lines = [{"text": "t"}] * 4
        assert pa.jalankan(Path("/x"), "K", "p", {"lines": lines}, [0, 1, 2, 3], {i: "" for i in range(4)}, [], None, "gl", "", lambda: None, dt.datetime.max,
                           grup={0: "a", 1: "b", 2: "b", 3: "c"}) == []
    finally:
        pa.strips, pa.cek, pa.claude = asli
    assert dilihat == [[0, 1, 2, 3], [1, 2]]


def test_digits_heard_are_spelled_out():
    import tts
    for heard, spoken in (("350", "tiga ratus lima puluh"), ("110.000", "seratus sepuluh ribu"), ("1.800", "seribu delapan ratus"),
                          ("2,5", "dua koma lima"), ("ke-15,", "ke lima belas"), (",5", "lima"), ("11", "sebelas"), ("0", "nol"),
                          ("3000000", "tiga juta"), ("KRL", "KRL"), ("60.", "enam puluh")):
        assert tts.alnum(tts.eja(heard)) == tts.alnum(spoken), (heard, tts.eja(heard))


def test_perlambat_stretches_times():
    pn = {"fps": 30, "frames": 300, "scenes": [{"from": 0, "words": [{"w": "a", "s": 0}, {"w": "b", "s": 22}]},
                                              {"from": 88, "words": [{"w": "c", "s": 0}]}]}
    out = cerita.perlambat(pn, 0.88)
    assert out["frames"] == round(300 / 0.88)
    assert [x["from"] for x in out["scenes"]] == [0, 100]
    assert out["scenes"][0]["words"][1]["s"] == 25


def test_tempo_targets_words_per_second():
    assert cerita.tempo_untuk(200, 70.0) == round(cerita.TARGET_WPS / (200 / 70), 3)  # a fast take is slowed
    assert cerita.tempo_untuk(200, 90.0) == 1.0   # already slow enough: left alone
    assert cerita.tempo_untuk(300, 60.0) == 0.8   # never slower than 0.8x


def test_jenis_from_code():
    assert {"banding", "perlintasan", "set"} <= cerita.jenis_terdaftar()
    assert cerita._keys("export const TAMBAHAN: X = {\n  pintu_krl: (s) => x,\n  persilangan: tampak,\n};", "TAMBAHAN") == {"pintu_krl", "persilangan"}


def test_pilih_shot():
    s = {"lines": [{"text": "a", "shot": {"jenis": "peron"}, "shot_baru": {"jenis": "banding", "item": []}},
                   {"text": "b", "shot": {"jenis": "langit"}, "shot_baru": {"jenis": "belum_ada"}},
                   {"text": "c", "shot": {"jenis": "langit"}}]}
    out = cerita.pilih_shot(s)
    assert [x["shot"]["jenis"] for x in out["lines"]] == ["banding", "langit", "langit"]
    assert not any("shot_baru" in x for x in out["lines"]) and "shot_baru" in s["lines"][0]


def ide(**kw):
    script = copy.deepcopy(PALANG)
    script["lines"][0]["text"] = "Gerbong ini selalu sepi, padahal kereta lainnya penuh."
    # every line a beat of one of eight scenes, up to four lines each, but the last three (stock)
    names = [f"adegan_{k}" for k in range(8)]
    n = len(script["lines"]) - 3
    for i in range(n):
        script["lines"][i]["shot_baru"] = {"jenis": names[i * 8 // n], "x": 1}
    seen = {}
    for x in script["lines"]:
        if x.get("shot_baru"):
            seen[x["shot_baru"]["jenis"]] = seen.get(x["shot_baru"]["jenis"], 0) + 1
            x["shot_baru"]["beat"] = seen[x["shot_baru"]["jenis"]]
    script["waktu"] = "sore"
    out = {"topik": "nerobos palang perlintasan", "yt_title": "Kenapa Bapak Ini Selalu Berhenti Paling Depan?", "thumb": "JANGAN NEROBOS",
           "tempat": "gerbong", "tokoh_utama": "pelajar", "pola": "misteri",
           "description": "d", "tags": ["kereta"], "shot_baru": [{"nama": k, "deskripsi": "beat 1: lengan palang turun; beat 2: close-up lampu", "opsi": {"x": "angka"}} for k in names],
           "script": script}
    out.update(kw)
    return out


def test_ide_cek_accepts_sample():
    out = ide_cerita.cek(ide(), riwayat=[{"topik": "pintu KRL ditahan"}])
    assert out["shot_baru"][0]["nama"] == "adegan_0"


def test_ide_cek_rejects():
    def no(out, riwayat=()):
        try:
            ide_cerita.cek(out, riwayat=riwayat)
        except ValueError:
            return True
        return False
    assert no(ide(shot_baru=[{"nama": "perlintasan", "deskripsi": "x", "opsi": {}}]))          # an existing shot name
    assert no(ide(shot_baru=ide()["shot_baru"] + [{"nama": f"baru_{i}", "deskripsi": "x", "opsi": {}} for i in range(3)]))  # more than ten
    assert no(ide(shot_baru=[{"nama": "Palang Dekat", "deskripsi": "x", "opsi": {}}]))         # not snake_case
    o = ide(); o["script"]["lines"][3]["shot_baru"] = {"jenis": "tidak_ada"}; assert no(o)     # a line uses an unlisted one
    o = ide(); o["script"]["lines"][4]["shot"] = {"jenis": "set", "set": "rem", "beat": 4}; assert no(o)  # a technical stage
    assert no(ide(), riwayat=[{"topik": "Nerobos palang perlintasan"}])                       # a repeated topic
    assert no(ide(yt_title=""))                                                                 # no title


def test_bangun_shot_salah():
    ok = ["shorts/src/cerita/tambahan/lewat_peron.tsx", "shorts/src/cerita/tambahan/index.ts", "shorts/node_modules"]
    assert bangun_shot.salah(ok, edited=["shorts/src/cerita/tambahan/index.ts"]) == []
    assert bangun_shot.salah(ok + ["shorts/src/cerita/shots.tsx"], edited=[]) == ["shorts/src/cerita/shots.tsx"]
    assert bangun_shot.salah(["shorts/src/mekanisme/Rem.tsx"], edited=["shorts/src/mekanisme/Rem.tsx"]) == ["shorts/src/mekanisme/Rem.tsx"]
    # an earlier night's shot file is never edited
    assert bangun_shot.salah([], edited=["shorts/src/cerita/tambahan/payung.tsx"]) == ["shorts/src/cerita/tambahan/payung.tsx"]


def test_ide_new_animation_each_day():
    def no(out, rw=()):
        try:
            ide_cerita.cek(out, riwayat=rw)
        except ValueError:
            return True
        return False
    assert no(ide(shot_baru=[]))                                          # no new scene at all
    assert no(ide(shot_baru=ide()["shot_baru"][:7]))                      # fewer than eight scenes
    o = ide()
    for x in o["script"]["lines"][:5]:
        x.pop("shot_baru", None)
    assert no(o)                                                           # over 20 % of lines on stock shots
    o = ide()
    o["script"]["lines"][1]["shot_baru"]["beat"] = 1
    assert no(o)                                                           # the same beat twice: the same picture again
    o = ide()
    for x in o["script"]["lines"][:6]:
        x["shot_baru"] = {"jenis": "adegan_0"}
    o = ide_cerita.rapikan(o)
    assert [x["shot_baru"]["beat"] for x in o["script"]["lines"][:6]] == [1, 2, 3, 4, 5, 6]
    assert no(o)                                                           # one scene over four lines
    lalu = [{"topik": "z", "tempat": "peron", "tokoh_utama": "ibu", "pola": "dibenci", "waktu": "sore", "shots": {}}]
    assert no(ide(), lalu)                                                 # the same time of day as yesterday
    top = ide_cerita.tiga_teratas(ide()["script"])
    assert no(ide(), [{**lalu[0], "waktu": "pagi", "shots": {k: 9 for k in top}}])  # yesterday's three main shots again


def test_ide_variety():
    lalu = [{"topik": "a", "title": "Kenapa Ibu Ini Nggak Mau Jalan?", "pembuka": "Ibu ini paling dibenci di perlintasan.", "tempat": "perlintasan", "tokoh_utama": "ibu", "pola": "dibenci"},
            {"topik": "b", "title": "Kenapa Ibu Ini Selalu Jauh?", "pembuka": "Ibu ini paling dibenci di peron.", "tempat": "peron", "tokoh_utama": "ibu", "pola": "dibenci"}]
    def no(**kw):
        try:
            ide_cerita.cek(ide(**kw), riwayat=lalu)
        except ValueError:
            return True
        return False
    base = dict(tempat="gerbong", tokoh_utama="pelajar", pola="misteri", yt_title="Kenapa Gerbong Paling Depan Selalu Sepi?")
    assert not no(**base)
    assert no(**{**base, "tempat": "perlintasan"})                      # the same place as the last story
    assert no(**{**base, "tokoh_utama": "ibu"})                         # the same kind of main character
    assert no(**{**base, "yt_title": "Kenapa Ibu Ini Selalu Diam?"})    # the same title opening
    assert no(**{**base, "pola": "dibenci"})                            # the pattern of the last two
    o = ide(**base); o["script"]["lines"][0]["text"] = "Pelajar ini paling dibenci di gerbong."
    try:
        ide_cerita.cek(o, riwayat=lalu); assert False, "same opening formula accepted"
    except ValueError:
        pass
    assert ide_cerita.pola_berikut(lalu) != "dibenci"


def test_ide_prompts_are_the_writer_and_the_checker():
    assert ide_cerita.SYS.startswith("Kamu penulis naskah") and "{POLA}" in ide_cerita.SYS and "{TERAKHIR}" in ide_cerita.SYS
    assert ide_cerita.CEK_SYS.startswith("Kamu editor dan pemeriksa fakta")
    src = (HERE / "ide_cerita.py").read_text()
    for name in ("SYS", "CEK_SYS", "POLA", "TEMPAT", "WAKTU", "CONTOH_FORMAT"):
        assert len(re.findall(rf"^{name} = ", src, re.M)) == 1, f"{name} defined more than once"


def test_ide_rapikan_small_slips():
    o = ide()
    o["script"]["lines"][6]["shot"] = {"jenis": "hp", "mode": "video", "judul": "viral"}         # no messages
    o["script"]["lines"][3]["shot"] = {"jenis": "wajah", "tokoh": "bapak", "expr": "meringis"}   # an expression we lack
    o["script"]["lines"][4]["suara"] = "narator"                                                # a voiceless speaker
    o["script"]["lines"][5]["sfx"] = "dentuman_besar"                                           # an sfx we lack
    out = ide_cerita.cek(ide_cerita.rapikan(o), riwayat=[])
    assert out["script"]["lines"][6]["shot"]["pesan"] and out["script"]["lines"][3]["shot"]["expr"] == "biasa"
    assert "suara" not in out["script"]["lines"][4] and out["script"]["lines"][5]["sfx"] == ""


def test_check_rejects():
    def edit(f):
        s = copy.deepcopy(SAMPLE)
        f(s)
        return s
    cases = {
        "unknown jenis": edit(lambda s: s["lines"][0]["shot"].update(jenis="drone")),
        "sfx without a file": edit(lambda s: s["lines"][0].update(sfx="tidakada")),
        "set not registered": edit(lambda s: s.update(mekanisme="wesel")),
        "empty text": edit(lambda s: s["lines"][1].update(text=" ")),
        "bad weather": edit(lambda s: s["lines"][2].update(cuaca="salju")),
        "bad expression": edit(lambda s: s["lines"][0]["shot"].update(expr="nangis")),
        "phone without messages": edit(lambda s: next(x for x in s["lines"] if x["shot"]["jenis"] == "hp")["shot"].pop("pesan")),
        "unknown tokoh": edit(lambda s: next(x for x in s["lines"] if x["shot"].get("tokoh"))["shot"].update(tokoh="siapa")),
        "set beat out of range": edit(lambda s: next(x for x in s["lines"] if x["shot"]["jenis"] == "set")["shot"].update(beat=6)),
    }
    for name, s in cases.items():
        assert bad(s), f"accepted: {name}"


def test_lines_from_take_monotonic():
    s = {"lines": [{"text": "satu dua", "shot": {"jenis": "langit"}, "cuaca": "cerah", "sfx": ""},
                   {"text": "tiga", "shot": {"jenis": "langit"}, "cuaca": "cerah", "sfx": ""},
                   {"text": "empat lima", "shot": {"jenis": "langit"}, "cuaca": "deras", "sfx": "guntur"}]}
    p = {"fps": 30, "scenes": [{"from": 0, "words": [{"w": "satu", "s": 0}, {"w": "dua", "s": 10}]},
                               {"from": 60, "words": [{"w": "tiga", "s": 0}]},
                               {"from": 50, "words": [{"w": "empat", "s": 0}, {"w": "lima", "s": 9}]}]}
    out = cerita.lines_from_take(s, p)
    ats = [x["at"] for x in out]
    assert all(b >= a + 0.5 for a, b in zip(ats, ats[1:])), ats
    assert out[0]["words"] == [{"w": "satu", "s": 0.0}, {"w": "dua", "s": 0.333}]
    assert out[2]["cuaca"] == "deras" and out[2]["sfx"] == "guntur" and out[2]["shot"] == {"jenis": "langit"}


def test_sample_timings():
    n = cerita.sample(SAMPLE)
    assert n["length"] > n["lines"][-1]["words"][-1]["s"]
    ends = [x["at"] for x in n["lines"][1:]] + [n["length"]]
    for x, e in zip(n["lines"], ends):
        assert all(x["at"] <= w["s"] < e for w in x["words"]), x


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
