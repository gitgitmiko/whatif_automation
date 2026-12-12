"""Renders the earshot sounds into public/sfx: better editing hits than the old ffmpeg synths, and the real sounds
a train Short needs. earshot renders are free for any use, commercial too, without credit (its README, Licence).
The other files in public/sfx are CC0 picks from pipeline/make_sfx.py. Run: .venv/bin/python shorts/make_sfx.py"""
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
EARSHOT = HERE.parent / ".venv" / "bin" / "earshot"
OUT = HERE / "public" / "sfx"

# name in public/sfx: (earshot command, id, extra ffmpeg filter). Fixed seeds, so a rerun gives the same files.
BANK = {
    "whoosh": ("sfx", "whoosh_fast/crisp", ""),
    "riser": ("sfx", "riser/tension", ""),
    "sub-drop": ("sfx", "sub_drop/punch", ""),
    "hit": ("sfx", "cut_hit/punch", ""),
    "kereta": ("make", "train/pass", ""),
    "klakson": ("make", "train/horn", ""),
    "hujan": ("make", "rain/roof", ""),  # a seamless 12 s loop
    "guntur": ("make", "thunder/crack", ""),
    "sorak": ("make", "crowd/cheer", ""),
    "huu": ("make", "crowd/boo", ""),
    "hp-getar": ("make", "phone/vibrate", ""),
    "rantai": ("make", "chain/rattle", ""),
    "klakson-mobil": ("make", "car_horn/honk", ""),
    # shortcut: earshot has no train brake, so car tyres pitched up stand in; swap for a CC0 recording if it sounds wrong
    "rem-decit": ("make", "tyres/screech", "asetrate=48000*1.25,aresample=48000,"),
}


def peak(f):
    err = subprocess.run(["ffmpeg", "-nostats", "-i", str(f), "-af", "volumedetect", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    return float(err.split("max_volume:")[1].split()[0])


def main():
    tmp = OUT / ".earshot.wav"
    for name, (cmd, sid, fx) in BANK.items():
        args = ["sfx", "render", sid] if cmd == "sfx" else ["make", "--sound", sid]
        subprocess.run([str(EARSHOT), *args, "--seed", "1", "-o", str(tmp)], check=True, capture_output=True)
        # 48 kHz stereo at -3 dBFS peak, like the CC0 files beside them
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(tmp), "-af", f"{fx}volume={-3 - peak(tmp)}dB",
                        "-ar", "48000", "-ac", "2", str(OUT / f"{name}.wav")], check=True)
        print(name, sid)
    tmp.unlink()
    assert all((OUT / f"{n}.wav").stat().st_size > 1000 for n in BANK)


if __name__ == "__main__":
    main()
