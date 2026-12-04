"""Self-checks for the nightly plan: the evening idea check and the builder's sample script."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / "pipeline"))
import bangun_aset  # noqa: E402
import ide_mekanisme  # noqa: E402

SPEC = {"komposisi": "PintuKrl", "topik": "t", "rintangan": [], "beats": ["a b c", "d e", "f g h i", "j", "k l"], "fakta": ["x"], "sumber": [], "visual": "v"}


def plan(new="pintu_krl", comp="PintuKrl", reuse=("wesel", "kerucut")):
    return {"ideas": [{"slot": "slot2", "mekanisme": new, "spec": {**SPEC, "komposisi": comp}},
                      {"slot": "slot3", "mekanisme": reuse[0]}, {"slot": "slot4", "mekanisme": reuse[1]}]}


def test_check_accepts_a_good_plan():
    out = ide_mekanisme.check(plan())
    assert [i["baru"] for i in out["ideas"]] == [True, False, False]


def test_check_rejects():
    for bad in (plan(new="wesel"), plan(comp="Wesel"), plan(reuse=("wesel", "wesel")), plan(reuse=("wesel", "nope"))):
        try:
            ide_mekanisme.check(bad)
        except ValueError:
            continue
        raise AssertionError(f"accepted {bad}")


def test_sample_script():
    s = bangun_aset.sample(SPEC)
    assert len(s["lines"]) == 5 and s["length"] > s["lines"][-1]["words"][-1]["s"]
    for x in s["lines"]:
        assert x["at"] <= x["kunci"] <= x["words"][-1]["s"]


if __name__ == "__main__":
    for n, f in list(globals().items()):
        if n.startswith("test_"):
            f()
            print("ok", n)
