# Cerita Harian Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One story Short a day in slot4 (produce 03:00, upload 18:00): Opus writes it at 19:00, an agent builds 0-2
new shots at night, `cerita.py` renders it, the existing upload path posts it; the mechanism slot is untouched.

**Architecture:** Mirrors the mechanism pipeline: an idea script (`ide_cerita.py`, after `ide_mekanisme.py`), a nightly
builder in a worktree (`bangun_shot.py`, after `bangun_aset.py`), a production hook in `server.produce`. Every line
keeps a `shot` from the built vocabulary, so a failed build only loses the new shots, never the video.

**Tech Stack:** Python 3 (repo `.venv`), Claude CLI (`produce.opus`, `bangun_aset.CLAUDE`), Remotion/TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-12-cerita-harian-design.md`

## Global Constraints

- Slot `slot4` = ("03:00", "18:00"); `slot2` stays the mechanism slot exactly as now.
- Every line has a `shot` whose jenis is already built; `shot_baru` (optional, from 0-2 `shot_baru` specs) is used only when its jenis is registered at production time.
- The agent may only add files under `shorts/src/cerita/tambahan/` and edit `shorts/src/cerita/tambahan/index.ts`.
- No real operator names, nobody hurt, simple explanations (no set `set` shots), produce.YT_POLICY.
- Production runs do not copy to the Uji Coba folder (the hourly archive copies slot runs).
- Builder deadline 00:40 WIB; production 01:00 (mechanism) reads main.

## Review Focus

- The writer returns a `shot_baru` whose name collides with an existing jenis → rejected by the idea check (Task 3 test).
- The nightly agent edits an existing shot file → build discarded (Task 4 test on `allowed`).
- The ideas file for tomorrow has no slot4 entry (writer failed) → slot4 run fails clearly, slot2 unaffected (Task 5 test).
- A merged new shot breaks the typecheck of the whole project → caught before merge by tsc (Task 4 validate).
- Opus writes a line whose `suara` tokoh has no voice → cerita.check rejects before rendering (already tested).

---

### Task 1: Merge the story template into main

- [ ] Run `.venv/bin/python shorts/test_cerita.py`, `npx tsc --noEmit` in the worktree: all pass.
- [ ] In the main checkout: `git merge --ff-only feat/cerita-kereta` (main has not moved since the branch? else a normal merge), run the same tests there, `git push origin main`.

### Task 2: Template accepts new shots and production runs

**Files:** Modify `shorts/cerita.py`, `shorts/src/cerita/shots.tsx`, `shorts/src/cerita/CeritaKereta.tsx`, `shorts/test_cerita.py`; Create `shorts/src/cerita/tambahan/index.ts` (`export const TAMBAHAN: Record<string, (s: ShotIn) => ShotOut> = {\n};`).

**Interfaces:**
- `cerita.jenis_terdaftar() -> set[str]`: keys of `SHOTS` (shots.tsx) plus keys of `TAMBAHAN` (tambahan/index.ts), parsed from source. `JENIS` is replaced by it.
- `cerita.pilih_shot(s) -> dict`: a copy of the script where each line's `shot` is its `shot_baru` when that jenis is registered; `shot_baru` keys removed.
- `cerita.main(rid, script, produksi=False)`; CLI `cerita.py <rid> --idea <ideas.json> <slot>` = produksi with the idea's `script`. Produksi: `pilih_shot` then as now; writes `script.json` with `yt_title`, `description`, `tags`, `sources` (list), `style: "cerita"`; thumbnail via `mekanisme.thumbnail(d, title)`; no ARSIP copy.
- `CeritaKereta` uses `{...SHOTS, ...TAMBAHAN}` (shotOf).

- [ ] Tests first: `test_jenis_from_code` (a temp copy is not needed: assert `"banding" in jenis_terdaftar()` and that adding a key to a fake index source via the parser picks it up: `cerita._keys("export const TAMBAHAN: X = {\n  pintu: (s) => x,\n};", "TAMBAHAN") == {"pintu"}`); `test_pilih_shot` (registered shot_baru replaces shot, unknown keeps the fallback, key removed). Watch fail; implement; tsc + tests pass; commit.

### Task 3: The evening writer `shorts/ide_cerita.py <day>`

**Interfaces:**
- `ide_cerita.cek(out) -> dict`: validates Opus output `{topik, yt_title, description, tags, shot_baru: [{nama, deskripsi, opsi}], script}`: `cerita.check(script)` with fallbacks; 0-2 shot_baru, `nama` snake_case, not in `jenis_terdaftar()`; every line's `shot_baru` jenis is one of them; topic not in `data/cerita.jsonl` history; no `set` shots. Raises ValueError.
- `main(day)`: brief = shot vocabulary (names + the comment above each in shots.tsx), tokoh voice list (Gemini voices), past topics, YT_POLICY; Opus writes; second Opus pass checks facts/rules and returns the corrected JSON; `cek`, one retry with the reason; appends `{"slot": "slot4", "format": "cerita", **out}` to `data/ideas/<day>.json` (keeps the mechanism ideas) and the topic to `data/cerita.jsonl`.

- [ ] Tests first in `shorts/test_cerita.py`: `test_ide_cek_accepts_sample` (palang_ojol as `script`, one valid shot_baru used on one line), `test_ide_cek_rejects` (existing name, 3 specs, unknown shot_baru on a line, a `set` shot, a repeated topic). Watch fail; implement; real run `ide_cerita.py <tomorrow>` writes a plausible idea; commit.

### Task 4: The night shot builder `shorts/bangun_shot.py <day>`

**Interfaces:** reuses `bangun_aset.sh`, `gray`, `CLAUDE`, worktree pattern. `allowed(changed: list[str]) -> list[str]` returns offending paths (anything but `shorts/src/cerita/tambahan/*` new files, `index.ts` edited, `shorts/node_modules`). `validate(wt, idea)`: allowed, tsc, a still from the middle of every line of the idea's script (with `pilih_shot` applied, via `cerita.sample`) not dark/flat, `uji` still of masinis_pasir sample renders. Outcome `data/aset/<day>-cerita.json`; merge `--ff-only` + push like bangun_aset; nothing to build → outcome `{"status": "tidak perlu"}`.

- [ ] Tests first: `test_bangun_shot_allowed` (accepts `shorts/src/cerita/tambahan/pintu_krl.tsx`, `.../index.ts`; rejects `shorts/src/cerita/shots.tsx`, `shorts/src/mekanisme/Rem.tsx`). Implement; real run with Task 3's idea; inspect its stills; commit.

### Task 5: Server wiring

**Files:** `pipeline/server.py`.
- `SLOTS = {"slot2": ("01:00", "12:00"), "slot4": ("03:00", "18:00")}`; `MEKANISME_SLOTS = ("slot2",)`; `CERITA_SLOTS = ("slot4",)`.
- `cerita(rid, d, slot) -> bool`: runs `cerita.py rid --idea <today's ideas> slot`, log to run.log, True on success; no slot4 idea → False with a clear log line.
- `produce`: cerita slots call `cerita()` and `mark_rendered`, failure raises like the mechanism path.
- `research()`: after `ide_mekanisme.py`, runs `ide_cerita.py day` (its failure logged, does not undo the mechanism idea).
- `aset()`: after `bangun_aset.py`, runs `bangun_shot.py day`.

- [ ] Test: `shorts/test_remotion3d.py`-style self-check not needed; verify with `python -c "import server"` (import-safe) and a dry call of `cerita()` on a run with the idea from Task 3 (produces a full video). Restart the server process outside 01:00-03:30; check `/api/overview` lists slot4.
