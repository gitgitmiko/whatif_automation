"""Self-checks for the nightly plan: the evening idea check and the builder's sample script."""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(HERE.parent / "pipeline"))
import bangun_aset  # noqa: E402
import ide_mekanisme  # noqa: E402

SPEC = {"komposisi": "KeretaGantung", "topik": "t", "rintangan": [], "beats": ["a b c", "d e", "f g h i", "j", "k l"], "fakta": ["x"], "sumber": [], "visual": "v"}


def plan(new="kereta_gantung_uji", comp="KeretaGantungUji", beats=SPEC["beats"]):
    """A night's plan: one new set (a set is never reused, so there are no reuse slots any more)."""
    return {"ideas": [{"slot": "slot2", "mekanisme": new, "spec": {**SPEC, "komposisi": comp, "beats": beats}}]}


def test_check_accepts_a_good_plan():
    out = ide_mekanisme.check(plan())
    assert [(i["slot"], i["baru"]) for i in out["ideas"]] == [("slot2", True)]


def test_check_rejects():
    # a set that is already built, a composition name that is taken, a spec without five beats, a bad key
    for bad in (plan(new="wesel"), plan(comp="Wesel"), plan(beats=["a", "b"]), plan(new="Bad Key")):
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
