"""The day's new story scenes, built in the morning (pipeline/server.py SHOT_AT, done by DEADLINE, before the 14:00
production). python3 shorts/bangun_shot.py <day>

Moved off the night (2026-12-18): sharing the evening with the ideas and the mechanism set, it hit the Claude usage
limit and the story fell back to stock shots. A usage-limit stop is marked "limit" and the server tries again later.

When the day's story idea (slot4 in data/ideas/<day>.json) asks for new shots (shot_baru), Claude Code builds each one
as a new file in shorts/src/cerita/tambahan/ and registers it in tambahan/index.ts, alone in a git worktree. This
script then checks the work: only those files changed (no earlier shot or set edited), the typecheck passes, a still
from the middle of every line of tomorrow's script (with the new shots) is neither dark nor flat, and the approved
crossing story still renders, and a separate reviewer watching strips of frames from those lines (periksa_aset.py)
finds nothing serious, after a few fix rounds (a few lines may stay wrong: they get their stock shot). Pass: committed, merged into main, pushed. Fail: thrown away; the slot is skipped (no
stock-shot story). Outcome in data/aset/<day>-cerita.json, stills in data/aset/<day>-cerita.jpg.
"""
import datetime as dt
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(HERE))
sys.path.insert(0, str(ROOT / "pipeline"))
from bangun_aset import CLAUDE, OUT, gray, sh  # noqa: E402
from common import GL, load, log, save  # noqa: E402
from periksa_aset import Limit, jalankan  # noqa: E402

DEADLINE = "13:30"  # the slot4 production (14:00) reads main
LIMIT = ("hit your", "limit")  # the claude CLI's usage-limit message, e.g. "You've hit your 5-hour limit"
TAMBAHAN = "shorts/src/cerita/tambahan/"
INDEX = TAMBAHAN + "index.ts"

PROMPT = """You are adding {n} new shot(s) to a Remotion + three.js story template for an automated YouTube Shorts channel about trains (you are in a git worktree; cwd is shorts/).

Read first: src/cerita/shots.tsx (THE shot vocabulary: ShotIn/ShotOut, the helpers it exports - naik, kursi, crowd, geram, lampuKereta, FACE, XM, ZP, PENUMPANG - and how each shot places the camera, trains, people and bikes in the world), src/cerita/CeritaKereta.tsx (how a ShotOut is drawn: DuniaKereta world, trains on path1/path2, Warga characters with pose/expr, motors, a headlight, `benda` = any extra three.js objects you return, rain on rainy lines), src/mekanisme/duniaKereta.tsx (the world's fixed layout: platform 1 x 1.75-9 top y 1, station z 140-300, level crossing z 0 with the gate arm at x 3.9, rice fields z < -40), src/kit3d/person.tsx (POSES, EXPRS) and src/kit3d/props.tsx (PROPS).

People, vehicles and trains are REAL models; never build your own out of boxes:
- a character of the story: put it in `orang` (hero = s.tokoh[name]) or, inside `benda`, <Warga hero={{s.tokoh[name]}} pose expr frame position rotationY /> from src/kit3d/tokoh/warga.tsx. Anyone else: <Pemeran siapa=... />, src/kit3d/tokoh/README.md. Never use Person from person.tsx.
- a motorcycle with its rider: `motor`; parked with nobody holding it: <Kendaraan jenis="motor_matic" standar />. Cars, angkot, buses, trucks, carts, a becak: <Kendaraan jenis=... jarak={{metres driven}} />, src/kit3d/kendaraan/README.md.
- a warung, food stall, coffee shop or kiosk: <Warung jenis=... nama=... penjual=... pembeli=... />, src/kit3d/warung/README.md (a street of them already stands in the world: WARUNG_DUNIA in duniaKereta.tsx; keep your own objects out of those).
- a house or a taller building (joglo, village and estate houses, rented rooms, flats, shophouses, office towers) or a public one (two mosques, a primary school, a market, a minimarket, Monas): <Bangunan jenis=... c=... />, many copies: <BanyakBangunan />, src/kit3d/bangunan/README.md. Not Rumah from dunia.tsx. The public ones already stand in the world (UMUM_DUNIA in duniaKereta.tsx): aim a shot there.
- a scene INDOORS (commuter, economy and executive coaches, a station's waiting hall, living room, kitchen, bedroom, classroom, village office, inside an angkot, the crossing keeper's post with the gates and the train outside its window, health centre): <Ruang jenis=... isi=... jalan=... />, src/kit3d/ruang/README.md; take the camera from kameraRuang(), the characters' places from tempatRuang(), and return `dalam: true`. Never build a coach or a room of your own when one of these fits.
- a train on the line: `kereta` (the story's own train), or <Train path front frame /> from src/cerita/kereta.tsx. One unit close up: src/kit3d/kereta/README.md.
An object in a hand or at an ear goes through the character's own props (bawa, pose "menelepon"); do not guess joint positions.

Build these shots (JSON; opsi = the options the story passes):
{specs}

Tomorrow's story uses them on these lines (text and options):
{uses}

Deliver exactly this, nothing else:
Each shot is one scene of the story told over several lines: the line passes `beat` (s.opsi.beat, 1..n, see each shot's "beat" count and description). Every beat must look clearly DIFFERENT, as its description says: its own action and its own camera position (not the same move again), so the pictures follow the script.

1. For each shot a NEW file src/cerita/tambahan/<nama>.tsx exporting `export const <nama> = (s: ShotIn): ShotOut => ...` (import types and helpers from '../shots'; extra objects go in `benda`, built from three.js primitives and kit3d pieces, never images). The camera keeps moving for the whole line (s.u 0-1, s.tl seconds, s.T length); people are recognisable, faces readable at phone size, nothing important hidden behind the caption band at 43% of the height. On a line with "diucapkan" that character speaks: the mouth moves by itself (a <Warga hero={{s.tokoh[name]}}>), so show the face large, from the front, with the mouth clear; there the caption band is at 65%.
2. Register each in src/cerita/tambahan/index.ts: an import and a line `  <nama>: <nama>,` inside TAMBAHAN (two-space indent).
3. Check: `npx tsc --noEmit`, then stills of each line that uses a new shot:
   npx remotion still CeritaKereta out/shot/l<i>.png --props=../data/shot-contoh.json --frame=<f> --gl={gl} --scale=0.3 --timeout=150000 --log=error
   with the frames {frames}. Look at them and fix what reads badly.
Never edit any other file (shots.tsx, CeritaKereta.tsx, sets, earlier tambahan files). You have about {minutes} minutes."""


def salah(changed, edited):
    """The paths the agent must not have touched: anything outside tambahan/ (its node_modules link aside), or an
    earlier file there other than the index."""
    out = [f for f in changed if not (f.startswith(TAMBAHAN) or f == "shorts/node_modules")]
    return out + [f for f in edited if f.startswith(TAMBAHAN) and f != INDEX and f not in out]


def validate(wt, idea, contoh, day, base):
    sw = wt / "shorts"
    changed = sh(["git", "diff", "--name-only", base], wt).stdout.split() + sh(["git", "ls-files", "--others", "--exclude-standard"], wt).stdout.split()
    edited = sh(["git", "diff", "--name-only", base], wt).stdout.split()
    bad = salah(changed, edited)
    if bad:
        raise ValueError(f"changed files it may not: {bad[:5]}")
    import cerita
    cerita.TAMBAHAN_TS = sw / "src" / "cerita" / "tambahan" / "index.ts"
    missing = {b["nama"] for b in idea["shot_baru"]} - cerita.jenis_terdaftar()
    if missing:
        raise ValueError(f"not registered: {sorted(missing)}")
    p = sh(["npx", "tsc", "--noEmit", "-p", "."], sw, timeout=600, check=False)
    if p.returncode:
        raise ValueError("typecheck: " + (p.stdout + p.stderr)[:300])
    stills = []
    ends = [x["at"] for x in contoh["lines"][1:]] + [contoh["length"]]
    for i, (x, e) in enumerate(zip(contoh["lines"], ends)):
        f = sw / "out" / "shot" / f"cek{i}.png"
        sh(["npx", "remotion", "still", "CeritaKereta", str(f), f"--props={wt / 'data' / 'shot-contoh.json'}",
            f"--frame={round((x['at'] + e) / 2 * 30)}", f"--gl={GL}", "--scale=0.3", "--timeout=150000", "--log=error"], sw, timeout=600)
        g = gray(f)
        if g.size == 0 or g.mean() < 10 or g.std() < 5:
            raise ValueError(f"line {i + 1} ({x['shot']['jenis']}): the still is dark or flat")
        stills.append(f)
    OUT.mkdir(parents=True, exist_ok=True)
    rows = [stills[k:k + 11] for k in range(0, len(stills), 11)]
    for r, row in enumerate(rows):
        sh(["ffmpeg", "-v", "error", "-y", *sum([["-i", str(f)] for f in row], []), "-filter_complex",
            f"hstack={len(row)}" if len(row) > 1 else "null", str(sw / "out" / "shot" / f"row{r}.png")], sw)
    if len(rows) > 1:
        widths = [len(r) for r in rows]
        sh(["ffmpeg", "-v", "error", "-y", *sum([["-i", str(sw / "out" / "shot" / f"row{r}.png")] for r in range(len(rows))], []),
            "-filter_complex", "".join(f"[{r}]pad={max(widths) * 324}:ih[p{r}];" for r in range(len(rows)))
            + "".join(f"[p{r}]" for r in range(len(rows))) + f"vstack={len(rows)}", str(OUT / f"{day}-cerita.jpg")], sw)
    else:
        shutil.copy(sw / "out" / "shot" / "row0.png", OUT / f"{day}-cerita.jpg")
    w = sw / "out" / "shot" / "lama.png"
    sh(["npx", "remotion", "still", "CeritaKereta", str(w), "--frame=500", f"--gl={GL}", "--scale=0.25", "--timeout=150000", "--log=error"], sw, timeout=600)
    if gray(w).std() < 5:
        raise ValueError("the approved story no longer renders")


def pakai_cadangan(ideas, baris):
    """Take the new scene off these lines (1-based) of the day's story, so production draws their stock shot."""
    d = load(ideas)
    lines = next(i for i in d["ideas"] if i.get("format") == "cerita")["script"]["lines"]
    for b in baris:
        lines[b - 1].pop("shot_baru", None)
    save(ideas, d)


def main(day):
    marker = OUT / f"{day}-cerita.json"
    if marker.exists() and load(marker).get("status") != "limit":
        log("already built:", load(marker))
        return
    OUT.mkdir(parents=True, exist_ok=True)
    ideas = ROOT / "data" / "ideas" / f"{day}.json"
    idea = next((i for i in load(ideas).get("ideas", []) if i.get("format") == "cerita"), None) if ideas.exists() else None
    if not idea or not idea.get("shot_baru"):
        save(marker, {"status": "tidak perlu"})
        return
    names = [b["nama"] for b in idea["shot_baru"]]
    base = sh(["git", "rev-parse", "HEAD"], ROOT).stdout.strip()
    wt, branch = ROOT.parent / f"whatif-shot-{day}", f"shot/{day}"
    if wt.exists():
        sh(["git", "worktree", "remove", "--force", str(wt)], ROOT, check=False)
    sh(["git", "worktree", "add", "-B", branch, str(wt), base], ROOT)
    started = time.time()
    try:
        (wt / "shorts" / "node_modules").symlink_to(ROOT / "shorts" / "node_modules")
        import cerita
        # tomorrow's script as rendered once the new shots exist, with even timings, for the agent's stills and the checks
        contoh = cerita.sample({**idea["script"], "lines": [{**x, "shot": x.get("shot_baru") or x["shot"]} for x in idea["script"]["lines"]]})
        (wt / "data").mkdir(exist_ok=True)
        save(wt / "data" / "shot-contoh.json", contoh)
        uses = [{"baris": i, "text": x["text"], "shot_baru": x["shot_baru"], **({"diucapkan": x["suara"]} if x.get("suara") else {})} for i, x in enumerate(idea["script"]["lines"]) if x.get("shot_baru")]
        frames = ", ".join(f"l{u['baris']}: {round(u['baris'] * 72 + 40)}" for u in uses)
        now = dt.datetime.now()
        stop = now.replace(hour=int(DEADLINE[:2]), minute=int(DEADLINE[3:]), second=0)
        budget = max(min((stop - now).total_seconds() - 50 * 60, 150 * 60), 20 * 60)  # 8-10 shots: up to 2.5 h; the review and a fix round after
        prompt = PROMPT.format(n=len(names), specs=json.dumps(idea["shot_baru"], ensure_ascii=False, indent=1),
                               uses=json.dumps(uses, ensure_ascii=False, indent=1), frames=frames, gl=GL, minutes=int(budget / 60) - 5)
        env = {k: v for k, v in os.environ.items() if not (k.startswith("CLAUDE_CODE") and k != "CLAUDE_CODE_OAUTH_TOKEN") and k != "CLAUDECODE"}  # the long-lived token (setup-token) is kept
        log(f"building story shots {names} in {wt}, {budget / 60:.0f} min")
        with open(OUT / f"{day}-cerita.log", "w") as fh:
            subprocess.run([str(CLAUDE), "-p", "--model", "opus", "--permission-mode", "acceptEdits", "--no-session-persistence",
                            "--strict-mcp-config", "--setting-sources", "", "--output-format", "text",
                            "--allowedTools", "Read", "Write", "Edit", "Glob", "Grep", "Bash(npx tsc:*)", "Bash(npx remotion still:*)",
                            "Bash(ls:*)", "Bash(mkdir:*)"],
                           input=prompt, cwd=wt / "shorts", stdout=fh, stderr=subprocess.STDOUT, text=True, env=env, timeout=budget)
        tail = (OUT / f"{day}-cerita.log").read_text()[-2000:]
        if all(k in tail for k in LIMIT):
            save(marker, {"status": "limit", "shot": names, "alasan": tail.strip()[-200:]})
            log(f"story shots {names}: Claude usage limit, the server tries again later")
            return
        validate(wt, idea, contoh, day, base)
        spec = {b["nama"]: b for b in idea["shot_baru"]}
        idx = [u["baris"] for u in uses]
        maksud = {i: {"shot": spec.get(x["shot_baru"]["jenis"], {}).get("deskripsi", ""), "beat": x["shot_baru"].get("beat")}
                  for i, x in enumerate(idea["script"]["lines"]) if i in idx}
        from ide_cerita import STOK_MAKS
        baris = idea["script"]["lines"]
        boleh = max(int(STOK_MAKS * len(baris)) - sum(1 for x in baris if not x.get("shot_baru")), 0)
        sisa = jalankan(wt / "shorts", "CeritaKereta", str(wt / "data" / "shot-contoh.json"), contoh, idx, maksud,
                 [f"src/cerita/tambahan/{n}.tsx" for n in names], OUT / f"{day}-cerita.log", GL,
                 f"npx remotion still CeritaKereta out/shot/l<i>.png --props=../data/shot-contoh.json --frame=<f> --gl={GL} --scale=0.3 (frames {frames})",
                 lambda: validate(wt, idea, contoh, day, base), stop,
                 grup={i: contoh["lines"][i]["shot"]["jenis"] for i in idx}, boleh=boleh)
        if sisa:  # a few lines still read badly: those show their stock shot, the story goes out (stock stays <= STOK_MAKS)
            pakai_cadangan(ideas, sisa)
            log(f"lines {sisa} keep their stock shots")
        sh(["git", "add", "-A", TAMBAHAN], wt)
        sh(["git", "commit", "-q", "-m", f"Story shots {', '.join(names)}, built by the nightly shot builder for {day}\n\n"
            f"{idea.get('yt_title', '')}\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"], wt)
        head = sh(["git", "rev-parse", "HEAD"], ROOT).stdout.strip()
        if head != base:  # main moved (the mechanism set was merged meanwhile): replay on top of it
            sh(["git", "rebase", head], wt)
        sh(["git", "merge", "--ff-only", branch], ROOT)
        for k in range(4):
            if sh(["git", "push", "origin", "HEAD"], ROOT, check=False).returncode == 0:
                break
            time.sleep(5 * (k + 1))
        save(marker, {"status": "ok", "shot": names, **({"cadangan_baris": sisa} if sisa else {}), "menit": round((time.time() - started) / 60)})
        log(f"built story shots {names}: merged and pushed")
    except Limit as e:
        save(marker, {"status": "limit", "shot": names, "alasan": str(e)[-200:]})
        log(f"story shots {names}: Claude usage limit during the review, the server tries again later")
    except Exception as e:  # noqa: BLE001 - any failure: today's story slot is skipped
        keep = OUT / f"{day}-cerita-gagal"
        if (wt / TAMBAHAN).exists():
            shutil.copytree(wt / TAMBAHAN, keep, dirs_exist_ok=True)
        save(marker, {"status": "gagal", "shot": names, "alasan": str(e)[:500], "menit": round((time.time() - started) / 60)})
        log(f"story shots {names} failed: {e}")
        try:
            from peran import catat
            catat("whatif", "shot-gagal", f"shot cerita {names} gagal dibangun ({str(e)[:150]}); slot cerita hari ini dilewati")
        except Exception:  # noqa: BLE001
            pass
    finally:
        sh(["git", "worktree", "remove", "--force", str(wt)], ROOT, check=False)
        sh(["git", "branch", "-D", branch], ROOT, check=False)


if __name__ == "__main__":
    main(sys.argv[1])
