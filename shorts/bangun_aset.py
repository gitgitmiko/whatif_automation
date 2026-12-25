"""The nightly asset build (22:00): turns tomorrow's new-mechanism idea into a composition. python3 shorts/bangun_aset.py <day>

Claude Code works alone in a separate git worktree (never the production folder), allowed only to edit files, render
stills and typecheck. Then this script checks the result: the catalog entry is complete, only src/mekanisme/ and
Root.tsx changed, no file that existed before (the shared world, the template, the built sets) was edited, the typecheck passes, a still from the middle of every line is neither
dark nor flat, Wesel still renders, and a separate reviewer watching strips of frames from every line
(periksa_aset.py) finds nothing serious, after a few fix rounds. Pass: committed, merged into main, pushed. Fail: thrown away; the slot then
uses a built set (mekanisme.py falls back). Outcome in data/aset/<day>.json, stills in data/aset/<day>.jpg.
"""
import datetime as dt, json, os, re, shutil, subprocess, sys, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "pipeline"))
from common import GL, load, log, save  # noqa: E402
from periksa_aset import Limit, jalankan  # noqa: E402

CLAUDE = Path.home() / ".local" / "bin" / "claude"
OUT = ROOT / "data" / "aset"
DEADLINE = "05:00"  # the 06:00 slot2 production needs the GPU and a settled main branch
LIMIT = ("hit your", "limit")  # the claude CLI's usage-limit message: marked "limit", pipeline/server.py tries again
FIELDS = ("komposisi", "topik", "rintangan", "beats", "fakta", "sumber")

PROMPT = """You are building ONE new set for an automated YouTube Shorts channel "Andai Kereta": each video is one what-if about trains ("what if a train were pulled by elephants - how many would it take?") answered with a real number, about 25 s long and watched on a loop. The set is a Remotion + three.js composition in this repository (you are in a git worktree of it; cwd is shorts/).

Read first: src/mekanisme/README.md (the quality bar), src/mekanisme/ContohDunia.tsx (THE TEMPLATE: copy its structure - timeline, trains, shots, light, stage, captions, audio), src/mekanisme/duniaKereta.tsx (the shared railway world the set takes place in: its exports and the layout comments at the top), src/mekanisme/dunia.tsx (Train, Rod, viewsOf, captions), src/kit3d/kereta/README.md (the real Indonesian trains: use <KeretaIndonesia> or <UnitKereta> of the kind the story is about - KRL, CC206, Whoosh, ... - instead of <Train>), src/kit3d/tokoh/README.md, src/kit3d/kendaraan/README.md, src/kit3d/warung/README.md and src/kit3d/bangunan/README.md (the people, the road vehicles, the food stalls, the houses and towers: use these for every person, car, truck, motorcycle, cart, warung or building; import all of them, never edit them), and for the quality of an explainer model and a hook src/mekanisme/Pantograf.tsx and src/mekanisme/Wesel.tsx.

Build the mechanism in this spec (JSON):
{spec}
Its key is "{key}". Tomorrow's script idea for it: {idea}

Deliver exactly this, nothing else:
1. src/mekanisme/{komp}.tsx exporting `{komp}: React.FC<Naskah>`, built like ContohDunia.tsx: timeline from the script's line starts and key-word times (kunci) - one beat per line, each beat's motion on its line's kunci; the spec's "angka" (the answer) shown BIG on screen (Anton font, readable at phone size, above or below the caption band) from the kunci of the LAST line, never earlier (no hint of it before: the viewer stays for it); the spec's "pertanyaan" BIG in the same font from frame 0, high on the screen, until the end of line 1, then small in a corner until the answer replaces it; during line 2 something on screen keeps creeping towards its limit (a counter, a needle, a spring), so the end is felt coming; any animal or object the what-if needs (elephants, people pushing, ice rails...) built from three.js primitives so it is recognisable at a glance (shape, colour, a simple walk or push cycle), many copies via instancing or a map when the idea needs a crowd; the world is <DuniaKereta> (import it, never copy or edit it) with the set's trains on path1/path2 handed to its `kereta` prop and the gates to `palangAt` via palangFor, `views` from `viewsOf`; put each shot where the world helps the story - the level crossing (z = 0, road traffic queueing at the gates), the station (z 140-300, two platforms, passengers), the colour-light signals (SINYAL), the overhead line (wires at y 5.5 and 6.8, masts every 50 m outside the tracks: keep cameras clear of them), the rice fields (z below -40), the kampung, the city - and build each train's front so a train is where the shot looks; the mechanism's own moving parts are added as children of DuniaKereta near the track, or on a dark explainer stage far away (x = 5000); the light as in ContohDunia (no Environment); 3 shots, one per line; each line is narrated for about 6-10 s, so every shot keeps moving for its whole length (a slow camera move plus the mechanism cycling again or seen from a second angle within the shot), never a frozen frame; captions with `captionLines` + `SoftCaptions`; audio like the others (voice when naskah.voice is set, horn wav at the start), plus from public/sfx (`sfx/<name>.wav`) an sfx on each line's kunci that matches what happens there ({sfx}), a quiet whoosh (volume 0.15) on each shot change, and under a line that tells of rain a `hujan` bed (a seamless 12 s loop, volume 0.25, `loop`). The hook shot must be close action that grows in the first 1.5 s (see the Wesel/Rem hooks), and the last shot ends on a picture that leads straight back into the first (the video loops). The stage model must be recognisable as the real object (shaped parts, the moving part lit), never plain boxes.
2. Register it in src/Root.tsx exactly like Pantograf: import, then a <Composition id="{komp}" ... defaultProps={{...contoh json as Naskah}} calculateMetadata={{...props.length...}} />. The sample script src/mekanisme/{key}-contoh.json already exists; use it as defaultProps.
3. Add the entry "{key}" to src/mekanisme/katalog.json with the fields komposisi, topik, rintangan, beats (3), fakta, sumber, angka, pertanyaan, format ("andai"), taken from the spec. Do not change other entries.
4. Check your work: run `npx tsc --noEmit -p .`, then render a still from the middle of EVERY line and LOOK at each one (Read the png):
   npx remotion still {komp} out/aset/s<N>.png --props=src/mekanisme/{key}-contoh.json --frame=<N> --gl={gl} --scale=0.3 --timeout=150000 --log=error
   (frames: {frames}). Fix what is wrong (subject too small or cut off in the portrait frame, things blocking the camera, an unreadable model) and render again. Keep it to about 25 renders.
Do not touch any other file - in particular never edit dunia.tsx, duniaKereta.tsx, ContohDunia.tsx or another set: they are shared and a change there fails the build. Do not run git. Finish within {minutes} minutes; a simpler set that reads clearly beats an ambitious broken one."""


def sh(cmd, cwd, timeout=600, check=True):
    return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout, check=check)


PER_LINE = 8.0  # seconds a sample line lasts: three lines make a ~25 s take


def sample(spec):
    """A sample script for the studio and the checks: one placeholder line per beat, PER_LINE seconds each, its words
    spread evenly, key word mid-line."""
    lines = []
    for k, b in enumerate(spec["beats"]):
        words = re.sub(r"[^\w\s-]", " ", b).split()[:20] or ["beat"]
        at = k * PER_LINE
        ws = [{"w": w, "s": round(at + i * (PER_LINE - 0.6) / len(words), 2)} for i, w in enumerate(words)]
        lines.append({"text": " ".join(words), "at": at, "kunci": ws[len(ws) // 2]["s"], "words": ws})
    return {"voice": "", "length": round(len(lines) * PER_LINE, 2), "rintangan": (spec.get("rintangan") or [None])[0], "seed": 1, "lines": lines}


def gray(png):
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(png), "-vf", "scale=54:96,format=gray", "-f", "rawvideo", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).astype(float)


def validate(wt, key, komp, spec, base, contoh, day):
    """Raises with the reason a build is not fit for production."""
    sw = wt / "shorts"
    changed = sh(["git", "diff", "--name-only", base], wt).stdout.split() + sh(["git", "ls-files", "--others", "--exclude-standard"], wt).stdout.split()
    # shorts/node_modules is this script's own link to the main checkout's packages
    bad = [f for f in changed if not (f.startswith("shorts/src/mekanisme/") or f == "shorts/src/Root.tsx" or f == "shorts/node_modules")]
    if bad:
        raise ValueError(f"changed files outside the set: {bad[:5]}")
    edited = [f for f in sh(["git", "diff", "--name-only", base], wt).stdout.split()
              if f not in ("shorts/src/mekanisme/katalog.json", "shorts/src/Root.tsx")]
    if edited:  # the shared world (dunia.tsx, duniaKereta.tsx), the template and the built sets stay as they are
        raise ValueError(f"edited shared or built files: {edited[:5]}")
    old = json.loads(sh(["git", "show", f"{base}:shorts/src/mekanisme/katalog.json"], wt).stdout)
    new = json.loads((sw / "src" / "mekanisme" / "katalog.json").read_text())
    if any(new.get(k) != v for k, v in old.items()):
        raise ValueError("a built set's catalog entry was changed")
    e = new.get(key) or {}
    if any(f not in e for f in FIELDS) or e["komposisi"] != komp or len(e["beats"]) != len(spec["beats"]):
        raise ValueError(f"catalog entry {key!r} incomplete")
    if not (sw / "src" / "mekanisme" / f"{komp}.tsx").exists() or f'id="{komp}"' not in (sw / "src" / "Root.tsx").read_text():
        raise ValueError("composition file or its registration missing")
    p = sh(["npx", "tsc", "--noEmit", "-p", "."], sw, timeout=600, check=False)
    if p.returncode:
        raise ValueError("typecheck: " + (p.stdout + p.stderr)[:300])
    OUT.mkdir(parents=True, exist_ok=True)
    stills = []
    ends = [x["at"] for x in contoh["lines"][1:]] + [contoh["length"]]
    for i, (x, e2) in enumerate(zip(contoh["lines"], ends)):
        f = sw / "out" / "aset" / f"cek{i}.png"
        sh(["npx", "remotion", "still", komp, str(f), f"--props=src/mekanisme/{key}-contoh.json", f"--frame={round((x['at'] + e2) / 2 * 30)}",
            f"--gl={GL}", "--scale=0.3", "--timeout=150000", "--log=error"], sw, timeout=600)
        g = gray(f)
        if g.size == 0 or g.mean() < 10 or g.std() < 5:
            raise ValueError(f"line {i + 1}: the still is dark or flat")
        stills.append(f)
    sh(["ffmpeg", "-v", "error", "-y", *sum([["-i", str(f)] for f in stills], []), "-filter_complex", f"hstack={len(stills)}",
        str(OUT / f"{day}.jpg")], sw)
    w = sw / "out" / "aset" / "wesel.png"
    sh(["npx", "remotion", "still", "Wesel", str(w), "--frame=40", f"--gl={GL}", "--scale=0.25", "--timeout=150000", "--log=error"], sw, timeout=600)
    if gray(w).std() < 5:
        raise ValueError("Wesel no longer renders")


def main(day):
    marker = OUT / f"{day}.json"
    if marker.exists() and load(marker).get("status") != "limit":
        log("already built:", load(marker))
        return
    OUT.mkdir(parents=True, exist_ok=True)
    ideas = ROOT / "data" / "ideas" / f"{day}.json"
    new = next((i for i in load(ideas).get("ideas", []) if i.get("baru")), None) if ideas.exists() else None
    if not new:
        save(marker, {"status": "tidak ada ide set baru"})
        return
    key, spec = new["mekanisme"], new["spec"]
    komp = spec["komposisi"]
    base = sh(["git", "rev-parse", "HEAD"], ROOT).stdout.strip()
    wt, branch = ROOT.parent / f"whatif-aset-{day}", f"aset/{day}"
    if wt.exists():
        sh(["git", "worktree", "remove", "--force", str(wt)], ROOT, check=False)
    sh(["git", "worktree", "add", "-B", branch, str(wt), base], ROOT)
    started = time.time()
    try:
        (wt / "shorts" / "node_modules").symlink_to(ROOT / "shorts" / "node_modules")
        contoh = sample(spec)
        save(wt / "shorts" / "src" / "mekanisme" / f"{key}-contoh.json", contoh)
        ends = [x["at"] for x in contoh["lines"][1:]] + [contoh["length"]]
        frames = ", ".join(str(round((x["at"] + e) / 2 * 30)) for x, e in zip(contoh["lines"], ends))
        now = dt.datetime.now()
        stop = now.replace(hour=int(DEADLINE[:2]), minute=int(DEADLINE[3:]), second=0) + dt.timedelta(days=1 if now.hour >= 12 else 0)
        budget = max(min((stop - now).total_seconds() - 55 * 60, 100 * 60), 20 * 60)  # leave time for the checks, the review and a fix round
        prompt = PROMPT.format(gl=GL, spec=json.dumps(spec, ensure_ascii=False, indent=1), key=key, komp=komp, frames=frames,
                               sfx=", ".join(p.stem for p in sorted((HERE / "public" / "sfx").glob("*.wav"))),
                               idea=json.dumps({k: new.get(k) for k in ("topic", "angle", "hook")}, ensure_ascii=False), minutes=int(budget / 60) - 5)
        env = {k: v for k, v in os.environ.items() if not (k.startswith("CLAUDE_CODE") and k != "CLAUDE_CODE_OAUTH_TOKEN") and k != "CLAUDECODE"}  # the long-lived token (setup-token) is kept
        log(f"building {key} ({komp}) in {wt}, {budget / 60:.0f} min")
        with open(OUT / f"{day}.log", "w") as fh:
            subprocess.run([str(CLAUDE), "-p", "--model", "opus", "--permission-mode", "acceptEdits", "--no-session-persistence",
                            "--strict-mcp-config", "--setting-sources", "", "--output-format", "text",
                            "--allowedTools", "Read", "Write", "Edit", "Glob", "Grep", "Bash(npx tsc:*)", "Bash(npx remotion still:*)",
                            "Bash(ls:*)", "Bash(mkdir:*)"],
                           input=prompt, cwd=wt / "shorts", stdout=fh, stderr=subprocess.STDOUT, text=True, env=env, timeout=budget)
        tail = (OUT / f"{day}.log").read_text()[-2000:]
        if all(k in tail for k in LIMIT):
            save(marker, {"status": "limit", "mekanisme": key, "alasan": tail.strip()[-200:]})
            log(f"build of {key}: Claude usage limit, the server tries again later")
            return
        validate(wt, key, komp, spec, base, contoh, day)
        jalankan(wt / "shorts", komp, f"src/mekanisme/{key}-contoh.json", contoh, list(range(len(contoh["lines"]))), dict(enumerate(spec["beats"])),
                 [f"src/mekanisme/{komp}.tsx"], OUT / f"{day}.log", GL,
                 f"npx remotion still {komp} out/aset/s<N>.png --props=src/mekanisme/{key}-contoh.json --frame=<N> --gl={GL} --scale=0.3 (frames {frames})",
                 lambda: validate(wt, key, komp, spec, base, contoh, day), stop)
        sh(["git", "add", "-A", "shorts/src/mekanisme", "shorts/src/Root.tsx"], wt)
        sh(["git", "commit", "-q", "-m",
            f"Mechanism set \"{key}\" ({komp}), built by the nightly asset builder for {day}\n\n{spec.get('topik', '')}\n\n"
            "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"], wt)
        head = sh(["git", "rev-parse", "HEAD"], ROOT).stdout.strip()
        if head != base:  # main moved while the agent worked: replay the set on top of it
            sh(["git", "rebase", head], wt)
        sh(["git", "merge", "--ff-only", branch], ROOT)
        for k in range(4):
            if sh(["git", "push", "origin", "HEAD"], ROOT, check=False).returncode == 0:
                break
            time.sleep(5 * (k + 1))
        save(marker, {"status": "ok", "mekanisme": key, "komposisi": komp, "menit": round((time.time() - started) / 60)})
        log(f"built {key}: merged and pushed")
    except Limit as e:
        save(marker, {"status": "limit", "mekanisme": key, "alasan": str(e)[-200:]})
        log(f"build of {key}: Claude usage limit during the review, the server tries again later")
    except Exception as e:  # noqa: BLE001 - any failure: no new set tonight, the slot uses a built one
        keep = OUT / f"{day}-gagal"  # the agent's work, kept for a look before the worktree goes
        shutil.copytree(wt / "shorts" / "src" / "mekanisme", keep / "mekanisme", dirs_exist_ok=True, ignore=shutil.ignore_patterns("*.png"))
        if (wt / "shorts" / "src" / "Root.tsx").exists():
            shutil.copy(wt / "shorts" / "src" / "Root.tsx", keep)
        save(marker, {"status": "gagal", "mekanisme": key, "alasan": str(e)[:500], "menit": round((time.time() - started) / 60)})
        log(f"build of {key} failed: {e}")
        try:
            from peran import catat
            catat("whatif", "aset-gagal", f"set baru {key} gagal dibangun ({str(e)[:150]}); slot pakai set lama")
        except Exception:  # noqa: BLE001
            pass
    finally:
        sh(["git", "worktree", "remove", "--force", str(wt)], ROOT, check=False)
        sh(["git", "branch", "-D", branch], ROOT, check=False)


if __name__ == "__main__":
    main(sys.argv[1])
