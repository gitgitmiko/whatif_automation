"""The "Gimana Jadinya?" service: researches the day's three ideas at 06:00 (shorts/ideas.py), makes three animated
Shorts a day from them (shorts/produce.py) on its own clock and serves
them to n8n, which uploads them at their publishing time. Mirrors the KUISABON service's API so the same dashboard
and n8n patterns work.

  GET  /health
  POST /api/run {slot}                    starts a production now (slot1 ... slot5), 202
  GET  /api/ready?slot=slot1..slot5        the newest finished, not yet uploaded video for that slot; when that slot's
                                           production failed, a video from the reserve stock (404 if none)
  GET  /api/videos/<id>.mp4
  POST /api/videos/<id>/uploaded {youtube_id} | /failed {error}
  GET  /api/monitor/overview | history?page&pageSize&status&date | logs?lines   for dashboard-gitgit
  GET  /api/preview/<id>/<key>.mp4          no token: the key is the link; works only until the video is uploaded
  GET  /api/stats/targets                  uploaded videos of the last 30 days, for the n8n analytics workflow
  POST /api/stats {report}                  YouTube Analytics per-video totals -> data/analytics/videos.json
  POST /api/stats/retention {youtube_id, report}   one video's audience retention curve
"""
import datetime as dt, hashlib, hmac, json, os, re, secrets, shutil, sqlite3, subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse
sys.path.insert(0, str(Path(__file__).parent))
from common import FORMAT, ROOT, RUNS, STYLE_REMOTION_FROM, load, log, save
sys.path.insert(0, str(ROOT / "shorts"))
import kereta  # noqa: E402  (Andai Kereta: train channel texts)
from peran import catat
import bank

ENV = dict(l.split("=", 1) for l in (ROOT / ".env").read_text().split() if "=" in l) if (ROOT / ".env").exists() else {}
HOST, PORT, TOKEN = ENV.get("HOST", "172.18.0.1"), int(ENV.get("PORT", 8798)), ENV.get("SERVICE_TOKEN", "")
WIB = dt.timezone(dt.timedelta(hours=7))
# slot -> (production starts, upload time). A Short takes 10-20 minutes to make (most of it Claude writing and
# fact-checking); the rest of the hour and a half is room for a retry.
# Every production starts after midnight: the scheduler, ideas_due and todays() compare times within one day.
# 2026-12-04: three Shorts a day (12:00, 15:00, 18:00), each a "how it works" mechanism; a render takes ~70 minutes,
# so productions are 1.5 h apart. n8n still calls 10:00 and 20:00: those slots are gone, so it gets 404 and skips.
# shortcut: 1 Short a day (slot2, 12:00) while only one new mechanism set is built per night; add slot3/slot4 back
# ("02:30", "15:00") / ("04:00", "18:00") once more sets are built a night.
# 2026-12-12: slot4 is the story format (shorts/cerita.py, written at 19:00 by shorts/ide_cerita.py, new shots built
# at night by shorts/bangun_shot.py); produced after the mechanism Short so the GPU is free.
# 2026-12-18: the story's scenes are built in the morning (SHOT_AT, off the evening's Claude usage) and slot4 is
# produced at 14:00 (a story render takes ~4 min on the GPU); with no built scenes the slot is skipped.
# 2026-12-20: slot2 is the "Andai Kereta" format (~25 s, renders in a minute on the GPU), produced at 06:00 so the
# night's set build has until 05:00 to retry after a Claude usage limit (ASET_UNTIL).
SLOTS = {"slot2": ("06:00", "12:00"), "slot4": ("14:00", "18:00")}
# Reserve stock: a few extra Shorts a day, kept for slots whose production fails (Claude/Flow down). /api/ready falls
# back to them, the newest first.
RESERVE_SLOT, RESERVE_TARGET, RESERVE_PER_DAY, RESERVE_WINDOW = "cadangan", 15, 2, ("08:30", "18:30")
IDEAS_AT = "19:00"  # tomorrow's ideas: shorts/ide_mekanisme.py for the train channel, shorts/ideas.py otherwise
ASET_AT = "22:00"   # shorts/bangun_aset.py builds tomorrow's new set (done by its DEADLINE, 05:00)
ASET_UNTIL = dt.timedelta(hours=5, minutes=30)  # a build stopped by the usage limit is retried until 03:30
ASET_RETRY = dt.timedelta(minutes=30)
SHOT_AT = ("07:00", "13:00")  # shorts/bangun_shot.py builds today's story scenes; a usage-limit stop is retried
SHOT_RETRY = dt.timedelta(minutes=30)
ASET = ROOT / "data" / "aset"
IDEAS = ROOT / "data" / "ideas"
STYLE_3D_FROM = "2026-11-16"  # from this day each Short is drawn as Flow 3D renders, the cartoon style is the fallback
RETRY_UNTIL = dt.timedelta(minutes=25)  # a failed production is tried again until this long before its upload
SHORTS = ROOT / "shorts"
WORLDS_FILE = SHORTS / "worlds.json"
PYTHON = ROOT / ".venv" / "bin" / "python"
KEEP_DAYS = 7
PIPE = ROOT / "pipeline"
DB = ROOT / "data" / "whatif.db"
lock = threading.Lock()
ANALYTICS = ROOT / "data" / "analytics"
state = {"busy": None, "ideas": None, "researching": False, "building": False, "shooting": False}  # ideas: when the evening research last started


def db():
    DB.parent.mkdir(exist_ok=True)
    c = sqlite3.connect(DB, timeout=30)
    c.row_factory = sqlite3.Row
    c.execute("""CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY, slot TEXT, topic TEXT, title TEXT,
        status TEXT, stage TEXT, error TEXT, started_at TEXT, finished_at TEXT, youtube_id TEXT, data TEXT)""")
    return c


def now():
    return dt.datetime.now(WIB)


def update(rid, **f):
    with db() as c:
        c.execute(f"UPDATE runs SET {', '.join(k + '=?' for k in f)} WHERE id=?", (*f.values(), rid))


def stage_of(rid):
    """What the run is doing, read from the STAGE lines produce.py prints."""
    f = RUNS / rid / "run.log"
    lines = f.read_text().splitlines() if f.exists() else []
    stage = next((l.split()[1] for l in reversed(lines) if l.startswith("STAGE ")), None)
    return {"naskah": "riset & menulis", "cek": "cek fakta", "suara": "suara", "render": "render"}.get(stage, stage or "mulai")


def mark_rendered(rid, d, s):
    """Records a finished final.mp4 with its YouTube title, description and tags; /api/ready then serves it."""
    sources = "\n".join(f"- {u}" for u in s.get("sources", [])[:4])
    if FORMAT == "kereta":
        desc = f"{s.get('description', '')}\n\n" + (f"Sumber:\n{sources}\n\n" if sources else "") + kereta.DESCRIPTION_TAIL
        tags = list(dict.fromkeys([*s.get("tags", []), *kereta.TAGS]))[:15]
        title = s["yt_title"] + (" #shorts" if len(s["yt_title"]) + 8 <= 100 else "")
        dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", d / "final.mp4"]))
        update(rid, status="rendered", stage=None, error=None, finished_at=now().isoformat(), data=json.dumps(
            {"title": title[:100], "description": desc[:4900], "tags": tags, "duration_s": round(dur)}, ensure_ascii=False))
        return
    desc = (f"{s.get('description', '')}\n\n" + (f"Sumber:\n{sources}\n\n" if sources else "") +
            "Animasi dan narasi dibuat dengan bantuan AI; fakta dicek dari sumber di atas. Efek suara CC0 "
            "(OpenGameArt, Kenney).\n\nMau tahu gimana jadinya kalau kamu jadi apa lagi? Tulis di komentar, siapa tahu jadi "
            "video berikutnya!\n\n#GimanaJadinya #POV #Shorts #FaktaUnik")
    title = s["yt_title"]
    if len(title) + 8 <= 100:
        title += " #shorts"
    tags = list(dict.fromkeys([*s.get("tags", []), "gimana jadinya", "pov", "shorts", "fakta unik"]))[:15]
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of",
                                         "csv=p=0", d / "final.mp4"]))
    update(rid, status="rendered", stage=None, error=None, finished_at=now().isoformat(), data=json.dumps(
        {"title": title[:100], "description": desc[:4900], "tags": tags, "duration_s": round(dur)},
        ensure_ascii=False))


def attempts(idea, today, research_script):
    """The produce.py arguments to try in order, each a fallback for the one before: the idea's real-time 3D world,
    then Flow 3D pictures, then the cartoon style. The evening's script goes only to the style it was written for."""
    if FORMAT == "kereta":  # Andai Kereta: only the railway world, a second try on a failed render; no Flow pictures
        one = ["--style", "remotion3d", "--world", kereta.WORLD] + (["--script", research_script] if research_script else [])
        return [one, one]
    world = (idea or {}).get("world")
    styled = load(research_script).get("style") if research_script else None
    out = []
    worlds = {}
    if today >= STYLE_REMOTION_FROM:
        try:
            worlds = load(WORLDS_FILE)
        except Exception as e:  # a broken catalog costs the 3D world, never the slot
            log("worlds.json unreadable, no 3D world:", e)
    if world in worlds and worlds[world].get("aktif") and not worlds[world].get("sisipan"):  # a world awaiting the user's verdict stays off
        out.append(["--style", "remotion3d", "--world", world] + (["--script", research_script] if styled == "remotion3d" else []))
    if today >= STYLE_3D_FROM:
        out.append(["--style", "3d"] + (["--script", research_script] if research_script and styled != "remotion3d" else []))
    return out + [[]]


# Slots that first try the "how it works" format (shorts/mekanisme.py: a hand-built mechanism, used once each). With no
# unused mechanism the slot is skipped (status 'dilewati', no reserve either: the user wants no repeats); when it
# fails, the run fails and the scheduler retries it. The kereta channel makes no old-format Shorts at all.
# Every scheduled slot runs the format (the user wants one format on the channel); the reserve stock keeps the old one.
MEKANISME_SLOTS = ("slot2",)
CERITA_SLOTS = ("slot4",)


def mekanisme(rid, d, slot):
    """True when shorts/mekanisme.py made this run's final.mp4 and script.json (from the evening's idea for the slot),
    None when every built set already has its video (skip the slot), False when it failed."""
    ideas = IDEAS / f"{now():%Y-%m-%d}.json"
    with open(d / "run.log", "w") as f:
        p = subprocess.run([PYTHON, SHORTS / "mekanisme.py", rid] + (["--idea", str(ideas), slot] if ideas.exists() else []),
                           stdout=f, stderr=subprocess.STDOUT, cwd=ROOT, timeout=8 * 3600)
    if p.returncode == 0:
        return True
    (d / "run.log").rename(d / "run.mekanisme.log")  # the old format's log starts fresh; this one stays for a look
    if p.returncode == 3:  # every built set already has its video: nothing went wrong
        return None
    log(rid, "mekanisme format failed")
    catat("whatif", "mekanisme-gagal", f"{rid}: format cara kerja gagal (lihat run.mekanisme.log)")
    return False


def cerita(rid, d, slot):
    """True when shorts/cerita.py made this run's final.mp4 and script.json from the evening's story idea, None when
    the morning builder did not make the story's scenes (skip: no stock-shot stories), False when it failed."""
    ideas = IDEAS / f"{now():%Y-%m-%d}.json"
    m = ASET / f"{now():%Y-%m-%d}-cerita.json"
    if not (m.exists() and load(m).get("status") == "ok" and has_story(f"{now():%Y-%m-%d}")):
        return None
    with open(d / "run.log", "w") as f:
        p = subprocess.run([PYTHON, SHORTS / "cerita.py", rid, "--idea", str(ideas), slot],
                           stdout=f, stderr=subprocess.STDOUT, cwd=ROOT, timeout=3 * 3600)
    if p.returncode == 0:
        return True
    log(rid, "cerita format failed")
    catat("whatif", "cerita-gagal", f"{rid}: format cerita gagal (lihat run.log)")
    return False


def produce(slot):
    rid = f"{now():%Y%m%d}-{slot}-{secrets.token_hex(2)}"
    d = RUNS / rid
    d.mkdir(parents=True)
    with db() as c:
        c.execute("INSERT INTO runs (id, slot, status, stage, started_at) VALUES (?,?,?,?,?)",
                  (rid, slot, "running", "naskah", now().isoformat()))
    state["busy"] = rid
    banked, used_script = None, False
    try:
        if FORMAT == "kereta" and slot in CERITA_SLOTS:
            made = cerita(rid, d, slot)
            if made is None:
                update(rid, status="dilewati", stage=None, finished_at=now().isoformat(), error="adegan cerita tidak terbangun")
                log(rid, "skipped: the story's scenes were not built")
                catat("whatif", "cerita-dilewati", f"{rid}: adegan cerita tidak terbangun, slot dilewati")
                return
            if not made:
                raise RuntimeError("format cerita gagal, lihat run.log")
            s = load(d / "script.json")
            update(rid, topic=s["title"], title=s["yt_title"])
            mark_rendered(rid, d, s)
            log(rid, "rendered (cerita)", s["yt_title"])
            return
        made = FORMAT == "kereta" and slot in MEKANISME_SLOTS and mekanisme(rid, d, slot)
        if made is None:
            m = ASET / f"{now():%Y-%m-%d}.json"
            st = load(m).get("status") if m.exists() else None
            why = "set baru gagal dibangun (limit Claude)" if st == "limit" else "set baru gagal dibangun" if st == "gagal" else "semua set sudah dipakai"
            update(rid, status="dilewati", stage=None, finished_at=now().isoformat(), error=why)
            log(rid, "skipped:", why)
            return
        if made:
            s = load(d / "script.json")
            update(rid, topic=s["title"], title=s["yt_title"])
            mark_rendered(rid, d, s)
            log(rid, "rendered (mekanisme)", s["yt_title"])
            return
        if FORMAT == "kereta":  # no old-format fallback on this channel
            raise RuntimeError("format mekanisme gagal, lihat run.mekanisme.log")
        ideas = IDEAS / f"{now():%Y-%m-%d}.json"
        cmd = [PYTHON, SHORTS / "produce.py", rid]
        idea = next((i for i in load(ideas).get("ideas", []) if i.get("slot") == slot), None) if ideas.exists() else None
        research = None
        if idea:
            cmd += ["--idea", ideas, slot]  # without the evening's research the writer picks a topic itself
            if idea.get("script"):  # judged and fact-checked at 19:00: render it as is in the style it was written for
                research = d / "script.research.json"
                save(research, idea["script"])
        if research is None and (banked := bank.next_entry()):
            # reserve slot, or the evening research is missing: a fact-checked script from the bank, no AI writing
            bf, bi, be = banked
            research = d / "script.research.json"
            save(research, be["script"])
            idea = idea or be["idea"]
            cmd += ["--mode", be["script"].get("mode") or be["idea"].get("mode") or "fakta"]  # attempts() adds --script
            log(rid, f"from the script bank: {be['script'].get('yt_title')} ({bf.stem}, nilai {be.get('nilai')})")
            if slot != RESERVE_SLOT:
                catat("whatif", "bank-naskah", f"{slot} tidak punya naskah riset malam, dibuat dari bank: "
                      f"'{be['script'].get('yt_title')}' (nilai {be.get('nilai')})", darurat=True)
        tries = attempts(idea, now().date().isoformat(), research)
        with open(d / "run.log", "w") as f:
            for k, extra in enumerate(tries):
                last = k == len(tries) - 1
                try:
                    subprocess.run(cmd + extra, stdout=f, stderr=subprocess.STDOUT, cwd=ROOT, check=True,
                                   timeout=3600 if not extra else 2700)
                    used_script = "--script" in extra
                    break
                except Exception as e:  # world/Flow down or out of quota: the next style still makes the slot
                    if last:
                        raise
                    name = extra[1] if extra else "cartoon"
                    nxt = tries[k + 1][1] if tries[k + 1] else "cartoon"
                    f.write(f"\n{name} production failed ({e}); falling back to {nxt}\n")
                    f.flush()
                    log(rid, f"{name} failed, falling back to {nxt}:", e)
        s = load(d / "script.json")
        update(rid, topic=s["title"], title=s["yt_title"])
        mark_rendered(rid, d, s)
        log(rid, "rendered", s["yt_title"])
        if banked:  # a fallback style that wrote its own script leaves the banked one for the next run
            bank.mark(bf, bi, f"produksi {rid}") if used_script else log(rid, "made without the banked script, it stays in the bank")
    except Exception as e:
        tail = " | ".join((d / "run.log").read_text().strip().splitlines()[-3:]) if (d / "run.log").exists() else ""
        update(rid, status="failed", stage=None, finished_at=now().isoformat(), error=f"{e} :: {tail}"[:1000])
        catat("whatif", "produksi-gagal", f"{rid} gagal: {str(e)[:150]}")
        if banked:  # the next run takes the next script
            bank.mark(bf, bi, f"gagal: {str(e)[:150]}")
        log(rid, "failed:", e, tail)
    finally:
        state["busy"] = None


def start(slot):
    with lock:
        if state["busy"]:
            return None
        state["busy"] = "starting"
    threading.Thread(target=produce, args=(slot,), daemon=True).start()
    return True


def research():
    """Tomorrow's research, drafts and judging (an hour or more: 10 draft scripts with web search)."""
    day = (now().date() + dt.timedelta(days=1)).isoformat()
    try:
        with open(ROOT / "data" / "ideas.log", "a") as f:
            f.write(f"\n=== {now().isoformat()} (untuk {day})\n")
            f.flush()
            script = "ide_mekanisme.py" if FORMAT == "kereta" else "ideas.py"
            r = subprocess.run([PYTHON, SHORTS / script, day], stdout=f, stderr=subprocess.STDOUT, cwd=ROOT, timeout=3 * 3600)
            if FORMAT == "kereta" and r.returncode == 0:  # tomorrow's story joins the mechanism ideas; its failure keeps them
                f.write(f"--- cerita\n")
                f.flush()
                c = subprocess.run([PYTHON, SHORTS / "ide_cerita.py", day], stdout=f, stderr=subprocess.STDOUT, cwd=ROOT, timeout=2 * 3600)
                log("story idea:", "ready" if c.returncode == 0 else f"failed ({c.returncode}), see data/ideas.log")
        log("ideas:", "ready" if r.returncode == 0 else f"failed ({r.returncode}), see data/ideas.log")
    except Exception as e:  # noqa: BLE001 - the scheduler retries
        log("ideas failed:", e)
    finally:
        state["researching"] = False


def ideas_due(t):
    """Tomorrow's research runs from 19:00 until midnight, once at a time, again 15 minutes after a failure."""
    start_at = t.replace(hour=int(IDEAS_AT[:2]), minute=int(IDEAS_AT[3:]), second=0, microsecond=0)
    tomorrow = (t.date() + dt.timedelta(days=1)).isoformat()
    last = state["ideas"]
    return (t >= start_at and not state["researching"] and not (IDEAS / f"{tomorrow}.json").exists()
            and ENV.get("PAUSE_PRODUCTION") != "1" and (last is None or t - last > dt.timedelta(minutes=15)))


def aset():
    """Tomorrow's new mechanism set, built by an agent in a worktree and merged only if it passes its checks."""
    day = aset_day(now())
    try:
        with open(ROOT / "data" / "aset.log", "a") as f:
            f.write(f"\n=== {now().isoformat()} (untuk {day})\n")
            f.flush()
            subprocess.run([PYTHON, SHORTS / "bangun_aset.py", day], stdout=f, stderr=subprocess.STDOUT, cwd=ROOT, timeout=7 * 3600)  # it stops by its own DEADLINE
        log("aset:", load(ASET / f"{day}.json") if (ASET / f"{day}.json").exists() else "no outcome, see data/aset.log")
    except Exception as e:  # noqa: BLE001 - tomorrow's slot falls back to a built set
        log("aset failed:", e)
    finally:
        state["building"] = False


def has_story(day):
    f = IDEAS / f"{day}.json"
    return f.exists() and any(i.get("slot") in CERITA_SLOTS and i.get("script") for i in load(f).get("ideas", []))


def shot():
    """Today's story scenes (shorts/bangun_shot.py), the story written first if the evening writer failed."""
    day = now().date().isoformat()
    try:
        with open(ROOT / "data" / "aset.log", "a") as f:
            f.write(f"\n=== {now().isoformat()} shot cerita {day}\n")
            f.flush()
            if not has_story(day):
                subprocess.run([PYTHON, SHORTS / "ide_cerita.py", day], stdout=f, stderr=subprocess.STDOUT, cwd=ROOT, timeout=2 * 3600)
            if has_story(day):
                subprocess.run([PYTHON, SHORTS / "bangun_shot.py", day], stdout=f, stderr=subprocess.STDOUT, cwd=ROOT, timeout=7 * 3600)  # it stops by its own DEADLINE
        m = ASET / f"{day}-cerita.json"
        log("shot cerita:", load(m) if m.exists() else "no outcome, see data/aset.log")
    except Exception as e:  # noqa: BLE001 - no scenes: the slot is skipped
        log("shot cerita failed:", e)
    finally:
        state["shooting"] = False


def shot_due(t):
    """In SHOT_AT, when today's scenes are not settled yet: never tried, or stopped by the usage limit 30 min ago."""
    lo, hi = (t.replace(hour=int(x[:2]), minute=int(x[3:]), second=0, microsecond=0) for x in SHOT_AT)
    if FORMAT != "kereta" or not lo <= t < hi or state.get("shooting") or ENV.get("PAUSE_PRODUCTION") == "1":
        return False
    m = ASET / f"{t.date().isoformat()}-cerita.json"
    return not m.exists() or (load(m).get("status") == "limit"
                              and t - dt.datetime.fromtimestamp(m.stat().st_mtime, WIB) > SHOT_RETRY)


def aset_day(t):
    """The day the night's set is for: tomorrow before midnight, today after (a retry at 02:00 is for today)."""
    return ((t - dt.timedelta(hours=12)).date() + dt.timedelta(days=1)).isoformat()


def aset_due(t):
    """From 22:00 until 03:30: tomorrow's ideas are there and no build has settled that day (none ran, or the last
    one stopped at the Claude usage limit 30 minutes ago)."""
    day = aset_day(t)
    start_at = dt.datetime.fromisoformat(day).replace(tzinfo=t.tzinfo) - dt.timedelta(days=1) + dt.timedelta(
        hours=int(ASET_AT[:2]), minutes=int(ASET_AT[3:]))
    if not (FORMAT == "kereta" and start_at <= t < start_at + ASET_UNTIL and not state["building"] and not state["busy"]
            and (IDEAS / f"{day}.json").exists() and ENV.get("PAUSE_PRODUCTION") != "1"):
        return False
    m = ASET / f"{day}.json"
    return not m.exists() or (load(m).get("status") == "limit"
                              and t - dt.datetime.fromtimestamp(m.stat().st_mtime, WIB) > ASET_RETRY)


def todays(slot, day):
    with db() as c:
        return c.execute("SELECT status, finished_at FROM runs WHERE slot=? AND substr(started_at,1,10)=? "
                         "ORDER BY started_at", (slot, day.isoformat())).fetchall()


def scheduler():
    """Starts each slot's production at its time; one that fails is tried again while there is time before the
    upload. Also tidies runs older than a week."""
    while True:
        t = now()
        if ideas_due(t):
            state["ideas"], state["researching"] = t, True
            log("scheduler: researching tomorrow's Shorts")
            threading.Thread(target=research, daemon=True).start()
        if shot_due(t):
            state["shooting"] = True
            log("scheduler: building today's story scenes")
            threading.Thread(target=shot, daemon=True).start()
        if aset_due(t):
            state["building"] = True
            log("scheduler: building tomorrow's mechanism set")
            threading.Thread(target=aset, daemon=True).start()
        for slot, (make, up) in SLOTS.items():
            due = t.replace(hour=int(make[:2]), minute=int(make[3:]), second=0, microsecond=0)
            upload = t.replace(hour=int(up[:2]), minute=int(up[3:]), second=0, microsecond=0)
            # PAUSE_PRODUCTION=1 in .env stops the daily runs (e.g. while moving to a new channel); /api/run still works.
            if ENV.get("PAUSE_PRODUCTION") == "1" or not due <= t < upload - RETRY_UNTIL or state["busy"]:
                continue
            if t.date().isoformat() < ENV.get("UPLOAD_FROM", ""):  # it could not be uploaded anyway
                continue
            runs = todays(slot, t.date())
            if any(r["status"] in ("running", "rendered", "uploaded", "dilewati") for r in runs) or len(runs) >= 3:
                continue
            # Give a passing outage (Claude, edge-tts) five minutes before trying again.
            if runs and runs[-1]["finished_at"] and t - dt.datetime.fromisoformat(runs[-1]["finished_at"]) < dt.timedelta(minutes=5):
                continue
            log("scheduler:", "retrying" if runs else "starting", slot)
            start(slot)
        if FORMAT != "kereta" and reserve_due(t):  # the reserve stock is old format: none for the kereta channel
            log("scheduler: making a reserve Short")
            start(RESERVE_SLOT)
        if t.minute % 5 == 0 and t.second < 30:  # MySQL copy (pipeline/mirror.py) in its own process, never awaited
            subprocess.Popen([PYTHON, PIPE / "mirror.py"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if t.minute == 0 and t.second < 30:
            cutoff = time.time() - KEEP_DAYS * 86400
            with db() as c:  # finished but not uploaded = reserve stock: keep it
                waiting = {r["id"] for r in c.execute("SELECT id FROM runs WHERE status='rendered'")}
            for d in RUNS.glob("2*-*"):
                if d.is_dir() and d.stat().st_mtime < cutoff and d.name not in waiting:
                    shutil.rmtree(d, ignore_errors=True)
        time.sleep(30)


def reserve_runs():
    """Finished, not uploaded Shorts no slot of today will take (the reserve slot's and real slots' leftovers from
    earlier days; old samples don't count), newest first, only those whose video still exists."""
    with db() as c:
        rows = c.execute("SELECT * FROM runs WHERE status='rendered' AND (slot=? OR (slot IN (%s) AND substr(started_at,1,10) < ?)) "
                         "ORDER BY finished_at DESC" % ",".join("?" * len(SLOTS)),
                         (RESERVE_SLOT, *SLOTS, now().date().isoformat())).fetchall()
    return [r for r in rows if (RUNS / r["id"] / "final.mp4").exists()]


def reserve_count():
    return len(reserve_runs())


def reserve_due(t):
    lo, hi = (t.replace(hour=int(x[:2]), minute=int(x[3:]), second=0, microsecond=0) for x in RESERVE_WINDOW)
    if ENV.get("PAUSE_PRODUCTION") == "1" or state["busy"] or not lo <= t < hi or reserve_count() >= RESERVE_TARGET:
        return False
    runs = todays(RESERVE_SLOT, t.date())
    if sum(r["status"] != "failed" for r in runs) >= RESERVE_PER_DAY or len(runs) >= RESERVE_PER_DAY + 2:
        return False
    if any(r["status"] == "running" for r in runs):
        return False
    # a failed reserve waits 30 minutes: it is never urgent
    return not (runs and runs[-1]["finished_at"] and t - dt.datetime.fromisoformat(runs[-1]["finished_at"]) < dt.timedelta(minutes=30))


def preview_key(rid):
    return hmac.new(TOKEN.encode(), rid.encode(), hashlib.sha256).hexdigest()[:32]


def view(r):
    data = json.loads(r["data"]) if r["data"] else {}
    yt = r["youtube_id"]
    started, finished = r["started_at"], r["finished_at"]
    dur = round((dt.datetime.fromisoformat(finished) - dt.datetime.fromisoformat(started)).total_seconds()) if finished else None
    return {"id": r["id"], "slot": r["slot"], "topic": r["topic"], "title": r["title"], "status": r["status"],
            "stage": stage_of(r["id"]) if r["status"] == "running" else None, "error": r["error"],
            "started_at": started, "finished_at": finished, "duration_s": dur, "video_s": data.get("duration_s"),
            "youtube_id": yt, "youtube_url": f"https://www.youtube.com/watch?v={yt}" if yt else None,
            "thumb": f"https://i.ytimg.com/vi/{yt}/mqdefault.jpg" if yt else None,
            # A download path for the dashboard's public link, offered only while the video waits for its upload.
            "preview": f"{r['id']}/{preview_key(r['id'])}.mp4"
            if r["status"] == "rendered" and TOKEN and (RUNS / r["id"] / "final.mp4").exists() else None}


def overview():
    t = now()
    today = t.date().isoformat()
    week = (t - dt.timedelta(days=6)).date().isoformat()
    with db() as c:
        rows = [view(r) for r in c.execute("SELECT * FROM runs WHERE started_at >= ? ORDER BY started_at", (week,))]
        last = c.execute("SELECT * FROM runs WHERE status='uploaded' ORDER BY finished_at DESC LIMIT 1").fetchone()
    todays = [r for r in rows if r["started_at"][:10] == today]
    schedule = []
    for slot, (make, up) in SLOTS.items():
        r = next((x for x in reversed(todays) if x["slot"] == slot), None)
        hh, mm = map(int, up.split(":"))
        late = t > t.replace(hour=hh, minute=mm) + dt.timedelta(minutes=45)
        schedule.append({"slot": slot, "produce": make, "upload": up, "run": r,
                         "status": r["status"] if r else ("missed" if late else "waiting")})
    nxt = None
    for day in range(2):
        for slot, (make, up) in SLOTS.items():
            hh, mm = map(int, up.split(":"))
            at = (t + dt.timedelta(days=day)).replace(hour=hh, minute=mm, second=0, microsecond=0)
            if at > t and not nxt and at.date().isoformat() >= ENV.get("UPLOAD_FROM", ""):
                nxt = {"at": at.isoformat(), "slot": slot, "upload": up, "produce": make}
    count = lambda lst, s: sum(1 for x in lst if x["status"] == s)
    return {"now": t.isoformat(), "service": {"busy": state["busy"], "stage": stage_of(state["busy"]) if state["busy"] and state["busy"] != "starting" else None},
            "today": {"uploaded": count(todays, "uploaded"), "failed": count(todays, "failed"), "planned": len(SLOTS)},
            "week": {"uploaded": count(rows, "uploaded"), "failed": count(rows, "failed")},
            "next": nxt, "last": view(last) if last else None, "schedule": schedule}


def history(q):
    page = max(1, int(q.get("page", ["1"])[0] or 1))
    size = int(q.get("pageSize", ["10"])[0] or 10)
    size = size if size in (10, 25, 50, 100) else 10
    where, args = [], []
    if q.get("status", [""])[0] in ("uploaded", "rendered", "running", "failed"):
        where.append("status=?"); args.append(q["status"][0])
    if re.fullmatch(r"\d{4}-\d{2}-\d{2}", q.get("date", [""])[0]):
        where.append("substr(started_at,1,10)=?"); args.append(q["date"][0])
    sql = "FROM runs" + (" WHERE " + " AND ".join(where) if where else "")
    with db() as c:
        total = c.execute("SELECT COUNT(*) " + sql, args).fetchone()[0]
        pages = max(1, -(-total // size))
        page = min(page, pages)
        rows = [view(r) for r in c.execute(f"SELECT * {sql} ORDER BY started_at DESC LIMIT ? OFFSET ?",
                                           (*args, size, (page - 1) * size))]
    return {"page": page, "pageSize": size, "total": total, "totalPages": pages, "runs": rows}


def logs(q):
    n = min(1000, max(20, int(q.get("lines", ["200"])[0] or 200)))
    try:
        out = subprocess.run(["journalctl", "--user", "-u", "whatif", "-n", str(n), "--no-pager", "-o", "cat"],
                             capture_output=True, text=True, timeout=20).stdout
        return {"lines": [l for l in out.splitlines() if l]}
    except Exception as e:
        return {"lines": [], "error": str(e)}


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, code, body):
        b = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(b)))
        self.end_headers()
        self.wfile.write(b)

    def send_file(self, f, name):
        """The whole file, or the one byte range asked for, so a browser can seek in the video."""
        size = f.stat().st_size
        start, end = 0, size - 1
        rng = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range", ""))
        if rng and (rng[1] or rng[2]):
            start, end = (int(rng[1]), min(int(rng[2] or end), end)) if rng[1] else (max(0, size - int(rng[2])), end)
        self.send_response(206 if rng and start <= end else 200)
        self.send_header("Content-Type", "video/mp4")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Disposition", f'inline; filename="{name}"')
        if rng:
            self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(end - start + 1))
        self.end_headers()
        with open(f, "rb") as fh:
            fh.seek(start)
            left = end - start + 1
            while left > 0 and (chunk := fh.read(min(1 << 20, left))):
                self.wfile.write(chunk)
                left -= len(chunk)

    def body(self):
        n = int(self.headers.get("Content-Length") or 0)
        return json.loads(self.rfile.read(n) or b"{}") if n < 2e6 else {}

    def route(self, method):
        u = urlparse(self.path)
        q = parse_qs(u.query)
        if u.path == "/health":
            return self.send(200, {"ok": True, "busy": state["busy"]})
        m = re.fullmatch(r"/api/preview/([\w-]+)/(\w+)\.mp4", u.path)
        if method == "GET" and m and TOKEN and hmac.compare_digest(m[2], preview_key(m[1])):
            with db() as c:
                r = c.execute("SELECT status FROM runs WHERE id=?", (m[1],)).fetchone()
            f = RUNS / m[1] / "final.mp4"
            if not r or r["status"] != "rendered" or not f.exists():
                return self.send(404, {"error": "preview no longer available"})
            return self.send_file(f, f"gimanajadinya-{m[1]}.mp4")
        if not TOKEN or self.headers.get("X-Token") != TOKEN:
            return self.send(401, {"error": "bad token"})
        if method == "POST" and u.path == "/api/run":
            slot = self.body().get("slot")
            if slot not in SLOTS:
                return self.send(400, {"error": f"slot must be one of {list(SLOTS)}"})
            return self.send(202, {"ok": True}) if start(slot) else self.send(409, {"error": "a production is already running"})
        if method == "GET" and u.path == "/api/ready":
            slot = q.get("slot", [""])[0]
            # UPLOAD_FROM=YYYY-MM-DD in .env holds uploads back until that day (a new channel warming up).
            if now().date().isoformat() < ENV.get("UPLOAD_FROM", ""):
                return self.send(404, {"error": f"uploads held until {ENV['UPLOAD_FROM']}"})
            with db() as c:
                r = c.execute("SELECT * FROM runs WHERE status='rendered' AND slot=? ORDER BY finished_at DESC LIMIT 1",
                              (slot,)).fetchone()
            skipped = slot in SLOTS and any(x["status"] == "dilewati" for x in todays(slot, now().date()))
            if not r and slot in SLOTS and not skipped and FORMAT != "kereta":  # this slot's production failed: take the newest reserve Short
                r = next(iter(reserve_runs()), None)
                if r:
                    log("ready:", slot, "has no video of its own, serving reserve", r["id"])
                    catat("whatif", "stok-terpakai", f"produksi {slot} gagal, diunggah video stok '{r['title']}'. "
                          f"Sisa stok: {reserve_count() - 1} video", darurat=True)
            if not r:
                return self.send(404, {"error": f"no finished video waiting for slot {slot}"})
            data = json.loads(r["data"])
            thumb = (RUNS / r["id"] / "thumbnail.jpg").exists()
            return self.send(200, {"id": r["id"], **data,
                                   "video_url": f"http://{HOST}:{PORT}/api/videos/{r['id']}.mp4",
                                   "thumbnail_url": f"http://{HOST}:{PORT}/api/videos/{r['id']}/thumbnail.jpg" if thumb else ""})
        m = re.fullmatch(r"/api/videos/([\w-]+)(\.mp4|/thumbnail\.jpg)", u.path)
        if method == "GET" and m:
            f = RUNS / m[1] / ("final.mp4" if m[2] == ".mp4" else "thumbnail.jpg")
            if not f.exists():
                return self.send(404, {"error": "video not found"})
            self.send_response(200)
            self.send_header("Content-Type", "video/mp4" if f.suffix == ".mp4" else "image/jpeg")
            self.send_header("Content-Length", str(f.stat().st_size))
            self.end_headers()
            with open(f, "rb") as fh:
                shutil.copyfileobj(fh, self.wfile)
            return
        m = re.fullmatch(r"/api/videos/([\w-]+)/(uploaded|failed)", u.path)
        if method == "POST" and m:
            b = self.body()
            if m[2] == "uploaded":
                update(m[1], status="uploaded", youtube_id=str(b.get("youtube_id", "")))
            else:
                update(m[1], status="failed", error=("Upload gagal: " + str(b.get("error", "upload failed")))[:1000])
            log(m[1], "->", m[2])
            return self.send(200, {"ok": True})
        if u.path.startswith("/api/stats"):
            return self.stats(method, u.path)
        if method == "GET" and u.path.startswith("/api/monitor/"):
            part = u.path.rsplit("/", 1)[1]
            fn = {"overview": lambda: overview(), "history": lambda: history(q), "logs": lambda: logs(q)}.get(part)
            if fn:
                return self.send(200, fn())
        self.send(404, {"error": "not found"})

    def stats(self, method, path):
        """YouTube Analytics, pulled daily by n8n (it holds the channel's sign-in): ideas.py learns from it."""
        (ANALYTICS / "retention").mkdir(parents=True, exist_ok=True)
        with db() as c:
            runs = {r["youtube_id"]: r for r in c.execute(
                "SELECT id, slot, title, youtube_id, finished_at FROM runs WHERE status='uploaded' AND youtube_id<>'' "
                "AND slot IN ('slot1','slot2','slot3','slot4','slot5','pagi','sore','malam')")}
        if method == "GET" and path == "/api/stats/targets":
            since = (now() - dt.timedelta(days=30)).isoformat()
            return self.send(200, [{"youtube_id": k, "run": r["id"]} for k, r in runs.items() if (r["finished_at"] or "") >= since])
        b = self.body()
        report = b.get("report") or {}
        if "columnHeaders" not in report:  # YouTube refused (API off, quota, sign-in): keep what we have
            log("analytics: YouTube sent no report:", json.dumps(report)[:300])
            return self.send(400, {"error": "no report", "got": report})
        if method == "POST" and path == "/api/stats/retention" and b.get("youtube_id"):
            yid = re.sub(r"[^\w-]", "", str(b["youtube_id"]))
            curve = [{"t": row[0], "watch": row[1], "relative": row[2] if len(row) > 2 else None} for row in report.get("rows") or []]
            save(ANALYTICS / "retention" / f"{yid}.json", {"youtube_id": yid, "at": now().isoformat(), "curve": curve})
            return self.send(200, {"ok": True, "points": len(curve)})
        if method == "POST" and path == "/api/stats":
            cols = [h["name"] for h in report.get("columnHeaders") or []]
            out = []
            for row in report.get("rows") or []:
                v = dict(zip(cols, row))
                r = runs.get(v.get("video"))
                sc = load(RUNS / r["id"] / "script.json") if r and (RUNS / r["id"] / "script.json").exists() else {}
                out.append({**v, "run": r["id"] if r else None, "slot": r["slot"] if r else None,
                            "title": (r["title"] if r else None) or sc.get("yt_title"), "seri": sc.get("seri"),
                            "mode": sc.get("mode"), "style": sc.get("style"), "uploaded": r["finished_at"] if r else None})
            save(ANALYTICS / "videos.json", {"at": now().isoformat(), "videos": out})
            log(f"analytics: {len(out)} videos")
            return self.send(200, {"ok": True, "videos": len(out)})
        return self.send(400, {"error": "bad stats request"})

    def do_GET(self):
        self.route("GET")

    def do_POST(self):
        self.route("POST")


def main():
    with db() as c:  # a restart interrupts whatever was running
        c.execute("UPDATE runs SET status='failed', error='service restarted mid-run', stage=NULL WHERE status='running'")
    threading.Thread(target=scheduler, daemon=True).start()
    log(f"gimana jadinya listening on {HOST}:{PORT}; ideas at {IDEAS_AT}; productions at " + ", ".join(f"{s} {m} (upload {u})" for s, (m, u) in SLOTS.items()))
    # n8n posts the daily analytics ~45 requests at once; the default backlog of 5 reset the rest (ECONNRESET).
    ThreadingHTTPServer.request_queue_size = 128
    ThreadingHTTPServer((HOST, PORT), H).serve_forever()


if __name__ == "__main__":
    main()
