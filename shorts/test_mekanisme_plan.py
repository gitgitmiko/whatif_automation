"""Self-checks for the nightly plan: the evening idea check and the builder's sample script."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / "pipeline"))
import bangun_aset  # noqa: E402
import ide_mekanisme  # noqa: E402
import mekanisme  # noqa: E402

SPEC = {"komposisi": "KeretaGajah", "topik": "t", "rintangan": [], "beats": ["a b c", "d e", "f g h i"], "fakta": ["x"], "sumber": [], "visual": "v", "angka": "30 GAJAH", "pertanyaan": "BUTUH BERAPA GAJAH?"}


def plan(new="kereta_gajah_uji", comp="KeretaGajahUji", beats=SPEC["beats"]):
    """A night's plan: one new set (a set is never reused, so there are no reuse slots any more)."""
    return {"ideas": [{"slot": "slot2", "mekanisme": new, "spec": {**SPEC, "komposisi": comp, "beats": beats}}]}


def test_check_accepts_a_good_plan():
    out = ide_mekanisme.check(plan())
    assert [(i["slot"], i["baru"]) for i in out["ideas"]] == [("slot2", True)]
    assert out["ideas"][0]["spec"]["format"] == "andai"


def test_check_rejects():
    # a set that is already built, a composition name that is taken, a spec without three beats (the old five too), a bad key
    for bad in (plan(new="wesel"), plan(comp="Wesel"), plan(beats=["a", "b"]), plan(beats=list("abcde")), plan(new="Bad Key")):
        try:
            ide_mekanisme.check(bad)
        except ValueError:
            continue
        raise AssertionError(f"accepted {bad}")


def test_sample_script():
    s = bangun_aset.sample(SPEC)
    assert len(s["lines"]) == 3 and s["length"] > s["lines"][-1]["words"][-1]["s"]
    assert 20 <= s["length"] <= 32  # an andai Short is ~25 s
    for x in s["lines"]:
        assert x["at"] <= x["kunci"] <= x["words"][-1]["s"]



def naskah(n_lines, n_words):
    w = " ".join(["kata"] * (n_words // n_lines - 1))
    return {"lines": [{"text": f"gajah {'menarik. Kuat? ' if not i else ''}{w}", "kunci": "gajah", "emosi": "kaget"} for i in range(n_lines)], "yt_title": "Andai Kereta Ditarik Gajah"}


def test_check_script_andai():
    m = {"beats": ["a", "b", "c"], "rintangan": []}
    assert mekanisme.check_script(naskah(3, 60), m)["rintangan"] is None
    for bad in (naskah(5, 60), naskah(3, 150), naskah(3, 30)):  # five lines, a 1-minute script, too short
        try:
            mekanisme.check_script(bad, m)
        except ValueError:
            continue
        raise AssertionError(f"accepted {len(bad['lines'])} lines")
    old = {"beats": list("abcde"), "rintangan": []}  # an old 5-beat set keeps its 1-2 minute script
    mekanisme.check_script(naskah(5, 180), old)


def test_the_question_comes_early_and_the_answer_late():
    ok = ["Sepuluh gajah menarik, kereta ini diam. Butuh berapa lagi?", "Dua puluh gajah: rodanya baru berderit. Belum juga.", "Tiga puluh gajah, dan kereta bergulir! Berawal dari..."]
    mekanisme.cek_penasaran(ok, "±30 GAJAH")
    assert mekanisme.jawaban("110 TON = 1.800 PENUMPANG") == "seribu delapan ratus" and mekanisme.jawaban(None) == ""
    for i, teks in ((0, "Sepuluh gajah menarik, dan kereta ini diam saja."), (0, "Sepuluh ekor gajah dewasa sudah menarik sekuat tenaga sejak tadi pagi dan kereta panjang ini masih diam. Kuat?"),
                    (1, "Butuh tiga puluh gajah untuk itu."), (1, "Butuh 30 gajah untuk itu."), (1, "Panjangnya dua puluh kali dua kali tiga meter.")):
        try:
            mekanisme.cek_penasaran([teks if k == i else x for k, x in enumerate(ok)], "±30 GAJAH")
        except ValueError:
            continue
        raise AssertionError(f"accepted {teks!r}")
    # a longer number that only contains the answer's words is not the answer
    mekanisme.cek_penasaran([ok[0], "Beratnya tiga puluh ribu kilo.", ok[2]], "±30 GAJAH")


def test_a_set_finds_the_newest_idea_it_was_built_from():
    import json
    import tempfile
    d = Path(tempfile.mkdtemp())
    for day, key, hook in (("2026-12-23", "balon", "lama"), ("2026-12-25", "balon", "baru"), ("2026-12-26", "lain", "x")):
        (d / f"{day}.json").write_text(json.dumps({"ideas": [{"mekanisme": key, "baru": True, "hook": hook}]}))
    assert mekanisme.ide_untuk("balon", d)["hook"] == "baru"
    assert mekanisme.ide_untuk("tidak_ada", d) is None


def test_captions_are_checked():
    import caption_sosmed as c
    v = {"judul": "Relnya kuat nggak?", "deskripsi": "Gerbong diisi air.", "hashtag": ["kereta", "#Kereta Api", "#kereta", "#andai"]}
    out = c.cek({"run": "r", "facebook": v, "tiktok": v, "threads": v})
    assert out["threads"] == {"deskripsi": "Gerbong diisi air.", "hashtag": ["#kereta"]}
    assert out["tiktok"]["hashtag"] == ["#kereta", "#KeretaApi", "#andai"]
    for salah in ({"judul": ""}, {"judul": "x" * 71}, {"hashtag": ["#a"]}, {"deskripsi": "Tonton di YouTube"}):
        try:
            c.cek({"run": "r", "facebook": v, "tiktok": {**v, **salah}, "threads": v})
        except ValueError:
            continue
        raise AssertionError(f"accepted {salah}")


def test_limit_marker_is_retried():
    assert all(k in "You've hit your 5-hour limit · resets 10:40pm" for k in bangun_aset.LIMIT)


if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"):
            f()
            print("ok", n)
