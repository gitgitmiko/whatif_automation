"""A second look at a freshly built story shot or mechanism set as it PLAYS, before it is merged (bangun_shot.py,
bangun_aset.py). The builders' own checks see one still a line (dark or flat?); a wheel lying flat or rolling backwards
passes those (2026-12-21, the cilok cart). Here the sample video is rendered small once, each line that uses the new
code becomes a strip of frames across it, and a separate Claude - read-only, not the builder - looks at the strips and
the new code. Serious problems go back to the builder for a fix, then the build's checks and this look run again, up to
ROUNDS times while the deadline allows; problems that stay fail the build (the slot is skipped, as for any failed build).
"""
import datetime as dt
import json
import os
import subprocess
from pathlib import Path

N = 4  # frames a line, spread across it
ROUNDS = 8  # fix rounds, the deadline permitting; with three, both builds of 2026-12-25 were thrown away one fix short, hours early
ROUND_TIME = dt.timedelta(minutes=50)  # the longest a round takes: fix, checks, strips, review
CLAUDE = Path.home() / ".local" / "bin" / "claude"
LIMIT = ("hit your", "limit")  # the claude CLI's usage-limit message


class Limit(Exception):
    """Claude's usage limit: the builder marks the day "limit" and the server tries again later."""


REVIEW = """You review a freshly built Remotion + three.js scene for an automated YouTube Shorts channel about trains (cwd is shorts/). You did not build it. Your job: catch what looks wrong when the video PLAYS, before it is published.

The new code: {files}
Each line below says what its picture must show. Its image is {n} frames side by side, left to right in time, spread across the line (Read each png):
{rows}

Check the frames AND the code:
- the picture shows what the line and its description say: the action, the right people and objects
- motion is physically right: wheels stand upright, axle across the direction of travel, and roll the way the thing moves (compare the rotation's sign in the code with how the position changes); nothing floats, sinks into the ground or passes through something; people hold what they push, pull or carry; things face the way they go
- models read as the real object at phone size, faces are not hidden, nothing important sits under the caption band (43% of the height; 65% on a line a character speaks)
- the camera keeps moving and the frames differ
Report only what a viewer would notice. "serius" = a viewer finds it wrong or confusing; "kecil" = polish.
End your answer with ONLY this JSON as the last thing you write:
{{"masalah": [{{"baris": <line number>, "file": "<file>", "apa": "<what is wrong, and where in the code>", "berat": "serius" or "kecil"}}]}}"""

FIX = """A reviewer watched the scene built here (cwd is shorts/) and found these problems:
{masalah}
Fix every "serius" one, and the "kecil" ones when easy, in these files only: {files}. Never touch another file and do not run git.
Check with `npx tsc --noEmit -p .` and stills: {still}
You have about {minutes} minutes."""


def claude(prompt, cwd, logf, timeout, tools, edits=False):
    """One headless Claude run (the builders' flags) -> its output; Limit on the usage limit."""
    env = {k: v for k, v in os.environ.items() if not (k.startswith("CLAUDE_CODE") and k != "CLAUDE_CODE_OAUTH_TOKEN") and k != "CLAUDECODE"}
    with open(logf, "a") as fh:
        fh.write(f"\n===== {'fix' if edits else 'review'} =====\n")
        fh.flush()
        subprocess.run([str(CLAUDE), "-p", "--model", "opus", "--permission-mode", "acceptEdits" if edits else "default",
                        "--no-session-persistence", "--strict-mcp-config", "--setting-sources", "", "--output-format", "text",
                        "--allowedTools", *tools], input=prompt, cwd=cwd, stdout=fh, stderr=subprocess.STDOUT, text=True, env=env, timeout=timeout)
    out = Path(logf).read_text().rsplit("\n===== ", 1)[-1]
    if all(k in out[-2000:] for k in LIMIT):
        raise Limit(out.strip()[-200:])
    return out


def hasil(text):
    """The reviewer's answer -> its problems (the last {"masalah": ...} in it); ValueError when there is none."""
    k = text.rfind('{"masalah"')
    if k < 0:
        raise ValueError("pemeriksa tidak memberi hasil")
    m = json.JSONDecoder().raw_decode(text[k:])[0]["masalah"]
    return [x for x in m if isinstance(x, dict)]


def strips(sw, komp, props, contoh, idx, out, gl):
    """The sample rendered small, then for each line index in idx a strip of N frames across it -> {i: png}."""
    out.mkdir(parents=True, exist_ok=True)
    mp4 = out / "contoh.mp4"
    subprocess.run(["npx", "remotion", "render", komp, str(mp4), f"--props={props}", "--scale=0.3", f"--gl={gl}", "--muted",
                    "--concurrency=2", "--timeout=150000", "--log=error"], cwd=sw, check=True, capture_output=True, timeout=3600)
    lines = contoh["lines"]
    ends = [x["at"] for x in lines[1:]] + [contoh["length"]]
    res = {}
    for i in idx:
        a, e = lines[i]["at"], ends[i]
        ts = [a + (e - a) * (k + 0.5) / N for k in range(N)]
        f = out / f"l{i}.png"
        subprocess.run(["ffmpeg", "-v", "error", "-y", *sum([["-ss", f"{t:.2f}", "-i", str(mp4)] for t in ts], []),
                        "-filter_complex", "".join(f"[{k}:v]" for k in range(N)) + f"hstack={N}", "-frames:v", "1", str(f)],
                       check=True, capture_output=True)
        res[i] = f
    return res


def cek(sw, files, rows, logf, timeout=25 * 60):
    """rows: [{"baris", "teks", "maksud", "gambar"}] -> the serious problems ([] = fine), all of them saved in logf's notes."""
    text = claude(REVIEW.format(files=", ".join(files), n=N, rows=json.dumps(rows, ensure_ascii=False, indent=1)),
                  sw, logf, timeout, ["Read", "Glob", "Grep"])
    m = hasil(text)
    return [x for x in m if x.get("berat") == "serius"]


def putaran(periksa, perbaiki, validasi, lanjut=lambda: False, boleh=0):
    """periksa() -> serious problems. A fix round (perbaiki(problems), then validasi()) when there are any, and up to
    ROUNDS of them while lanjut() says there is time. Returns the lines still wrong when they are at most `boleh`;
    raises ValueError when more stay."""
    m = periksa()
    for k in range(ROUNDS):
        if not m or (k and not lanjut()):
            break
        perbaiki(m)
        validasi()
        m = periksa()
    sisa = sorted({x.get("baris") for x in m if isinstance(x.get("baris"), int)})
    if m and (len(sisa) > boleh or not sisa):
        raise ValueError("pemeriksa: " + "; ".join(f"baris {x.get('baris')}: {x.get('apa', '')}"[:120] for x in m)[:400])
    return sisa


def jalankan(sw, komp, props, contoh, idx, maksud, files, logf, gl, still, validasi, stop, fix_minutes=20, grup=None, boleh=0):
    """The whole look for one build: strips, review, fix rounds until stop. maksud: line index -> what it must
    show. grup: line index -> its scene; after a fix only the scenes that were wrong are looked at again (a fresh look
    at 30 lines always finds something new). Returns the lines (1-based) still wrong, at most `boleh`; raises ValueError
    (fails the build) or Limit."""
    out, aktif = sw / "out" / "periksa", list(idx)

    def periksa():
        nonlocal aktif
        g = strips(sw, komp, props, contoh, aktif, out, gl)
        rows = [{"baris": i + 1, "teks": contoh["lines"][i]["text"], "maksud": maksud[i], "gambar": str(g[i].relative_to(sw))} for i in aktif]
        m = cek(sw, files, rows, logf)
        salah = {grup[x["baris"] - 1] for x in m if grup and x.get("baris", 0) - 1 in grup}
        if salah:
            aktif = [i for i in idx if grup[i] in salah]
        return m

    def perbaiki(m):
        claude(FIX.format(masalah=json.dumps(m, ensure_ascii=False, indent=1), files=", ".join(files), still=still, minutes=fix_minutes - 3),
               sw, logf, fix_minutes * 60, ["Read", "Write", "Edit", "Glob", "Grep", "Bash(npx tsc:*)", "Bash(npx remotion still:*)", "Bash(ls:*)", "Bash(mkdir:*)"],
               edits=True)

    return putaran(periksa, perbaiki, validasi, lambda: dt.datetime.now() + ROUND_TIME < stop, boleh)
