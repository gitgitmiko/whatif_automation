"""Shared paths, logging and the Claude Code CLI wrapper."""
import json, os, re, subprocess, sys, time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RUNS = ROOT / "runs"
# WebGL for the 3D renders: the Intel GPU through EGL when this process may open it (user in the render group and the
# server restarted since), else SwiftShader on the CPU, about 50x slower (2026-12-11: 1620 frames in 105 s vs ~3 h).
GL = "angle-egl" if os.access("/dev/dri/renderD128", os.R_OK | os.W_OK) else "swangle"
# From this day (WIB) ideas with a real-time 3D world are researched and rendered in it (shorts/src/worlds).
STYLE_REMOTION_FROM = "2026-11-29"
# Which channel this is: "profesi" (POV professions) or "kereta" (Andai Kereta, trains in the 3D world "rel").
# WHATIF_FORMAT in the environment wins over the line in .env, so a test run can try the other format.
def _format():
    if os.environ.get("WHATIF_FORMAT"):
        return os.environ["WHATIF_FORMAT"]
    env = ROOT / ".env"
    for line in env.read_text().splitlines() if env.exists() else []:
        if line.startswith("WHATIF_FORMAT="):
            return line.split("=", 1)[1].strip()
    return "profesi"


FORMAT = _format()
CLAUDE = os.path.expanduser("~/.local/bin/claude")
CLAUDE_CWD = ROOT / "runs" / ".claude-cwd"  # empty, so no project CLAUDE.md is picked up


def log(*a):
    print(time.strftime("[%H:%M:%S]"), *a, flush=True)


def claude(model, system, user, web=False, timeout=1500, retries=2):
    CLAUDE_CWD.mkdir(parents=True, exist_ok=True)
    tools = "WebSearch,WebFetch" if web else ""
    args = [CLAUDE, "-p", "--output-format", "json", "--model", model, "--tools", tools,
            "--strict-mcp-config", "--setting-sources", "", "--no-session-persistence",
            "--system-prompt", system]
    if web:
        args += ["--allowedTools", tools]
    env = {k: v for k, v in os.environ.items() if not (k.startswith("CLAUDE_CODE") and k != "CLAUDE_CODE_OAUTH_TOKEN") and k != "CLAUDECODE"}  # the long-lived token (setup-token) is kept
    err = None
    for attempt in range(retries + 1):
        try:
            p = subprocess.run(args, input=user, capture_output=True, text=True,
                               cwd=CLAUDE_CWD, timeout=timeout, env=env)
            out = json.loads(p.stdout)
            if out.get("is_error"):
                raise RuntimeError(str(out.get("result") or out.get("subtype"))[:400])
            return out["result"]
        except Exception as e:
            err = e
            log(f"claude {model} attempt {attempt + 1} failed: {str(e)[:300]}")
            time.sleep(30 * (attempt + 1))
    raise RuntimeError(f"claude {model} failed: {err}")


def parse_json(text):
    fenced = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    raw = fenced.group(1) if fenced else text
    return json.loads(raw[raw.index("{"): raw.rindex("}") + 1])


def claude_json(model, system, user, **kw):
    """Asks once more with the parse error when a reply is not valid JSON."""
    reply = claude(model, system, user, **kw)
    try:
        return parse_json(reply)
    except ValueError as e:
        log(f"bad JSON from {model}: {e}; retrying")
        return parse_json(claude(model, system, user + "\n\nBalas HANYA dengan satu objek JSON valid.", **kw))


def run_dir(slug):
    d = RUNS / slug
    d.mkdir(parents=True, exist_ok=True)
    return d


def load(path):
    return json.loads(Path(path).read_text())


def save(path, obj):
    Path(path).write_text(json.dumps(obj, ensure_ascii=False, indent=1))


if __name__ == "__main__":
    sys.exit("library module")
