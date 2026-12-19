"""Self-checks for the nightly plan: the evening idea check and the builder's sample script."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / "pipeline"))
import bangun_aset  # noqa: E402
import ide_mekanisme  # noqa: E402
import mekanisme  # noqa: E402

SPEC = {"komposisi": "KeretaGajah", "topik": "t", "rintangan": [], "beats": ["a b c", "d e", "f g h i"], "fakta": ["x"], "sumber": [], "visual": "v", "angka": "30 GAJAH"}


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
    return {"lines": [{"text": f"gajah {w}", "kunci": "gajah", "emosi": "kaget"} for _ in range(n_lines)], "yt_title": "Andai Kereta Ditarik Gajah"}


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


def test_limit_marker_is_retried():
    assert all(k in "You've hit your 5-hour limit · resets 10:40pm" for k in bangun_aset.LIMIT)


if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"):
            f()
            print("ok", n)
