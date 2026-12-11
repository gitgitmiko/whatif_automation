# Template CeritaKereta Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A reusable Remotion composition `CeritaKereta` plus runner `shorts/cerita.py` that turn a story script JSON
(one shot per sentence) into a 9:16 Short, used first for the approved "dua masinis + pasir" test video.

**Architecture:** The script JSON names, per sentence, a shot from a fixed vocabulary, the weather, an sfx and an
emotion. `cerita.py` checks it, gets one Gemini take (Charon, fast storyteller style), maps whisper times onto the
lines, renders `CeritaKereta`, and archives the result. The composition draws world shots in `DuniaKereta` with 3D
`Person` characters, phone screens as 2D overlays, and mechanism shots by re-using a built set's own `Scene` at a
remapped time.

**Tech Stack:** Remotion + @remotion/three (React three fiber), TypeScript; Python 3 (repo `.venv`), Gemini TTS via
`produce.voice_gemini`, faster-whisper, ffmpeg.

**Spec:** `docs/superpowers/specs/2026-12-11-uji-cerita-pasir-design.md`

## Global Constraints

- Pre-existing set files keep their behaviour; the only edits outside new files are: new expressions in
  `src/kit3d/person.tsx` (old ones unchanged), `export` on `Scene` and `timeline` in `PasirLokomotif.tsx`, one
  `<Composition>` in `src/Root.tsx`.
- New code lives in `shorts/src/cerita/` and `shorts/cerita.py`; the test script in `shorts/cerita/`.
- Captions: 2-3 words per group, centred, white bold, one yellow keyword, no other text on screen (except phone screens).
- Voice: Gemini with voice `Charon` (`produce.PELAN_VOICE`) and `produce.GEMINI_STYLE` (not `GEMINI_PELAN`), no speed-up.
- Audio: sfx from `shorts/public/sfx/<name>.wav`; `hujan` bed (volume 0.25, looped) under every line whose `cuaca` is
  not `cerah`; final loudnorm `I=-14:TP=-1.5:LRA=11`.
- Render with `--gl={common.GL}`, never between 01:00 and 03:00 WIB (production).
- No real operator names (KAI etc.), nobody hurt.
- Output: `/mnt/data/share/Konten Automation Sigit/1. YouTube - Andai Kereta/Uji Coba/Cerita Masinis/`.

## Review Focus

- A whisper take that drops or merges a word: line times must still be increasing and every line gets >= 0.5 s
  (test in Task 3: `test_lines_from_take_monotonic`).
- A script naming an sfx with no file, an unknown shot, or a set without a registry entry: rejected before the
  Gemini call, not after a 20-minute render (Task 3: `test_check_rejects`).
- A line longer than ~3 s gets a shot that freezes: every shot keeps moving for its whole length (Task 4 stills at
  start and end of the longest line differ: checked by eye on the contact sheet).
- Phone messages with long text overflow the phone frame (Task 4: the sample has a 60-character message; checked on
  the still).
- The `hujan` bed and line sfx stacked too loud under the voice (Task 5: `volumedetect` on final.mp4, max <= -1 dB,
  voice still readable by listening to 3 spots).

---

### Task 1: Three new expressions for `Person`

**Files:**
- Modify: `shorts/src/kit3d/person.tsx:10` (EXPRS) and `Face` (`:98-125`)

**Interfaces:**
- Produces: `EXPRS` gains `'marah' | 'senang' | 'datar'`; `<Person expr="marah" .../>` etc.

- [ ] **Step 1:** Add `marah` (brows angled down to the centre, narrowed eyes, flat frowning mouth, cheeks tinted red
  `#e86a5a`), `senang` (eyes as upward arcs, wide open smile), `datar` (half-lidded eyes eyeY 0.45, short straight
  mouth). Existing expressions must render exactly as before.
- [ ] **Step 2:** `npx tsc --noEmit` in `shorts/` → no output.
- [ ] **Step 3:** Render `PersonSheet` (src/kit3d/sheets.tsx; if it does not loop over EXPRS, render a temporary
  still from a scratch composition outside the repo) and look at the faces: the 3 new ones read at phone size, the 5
  old ones unchanged.
- [ ] **Step 4:** Commit `feat: marah, senang and datar faces for Person`.

### Task 2: Mechanism set registry for story shots

**Files:**
- Modify: `shorts/src/mekanisme/PasirLokomotif.tsx` (add `export` to `const timeline` and `const Scene` only)
- Create: `shorts/src/cerita/sets.tsx`

**Interfaces:**
- Produces: `SETS: Record<string, {Scene: React.FC<{frame: number; t: number; tl: any}>; timeline: (n: Naskah) => any; contoh: Naskah}>`
  with key `pasir_lokomotif` (contoh = `src/mekanisme/pasir_lokomotif-contoh.json`);
  `SetShot: React.FC<{set: string; beat: number; dari?: number; u: number}>`: a full `ThreeCanvas` drawing
  `SETS[set].Scene` at the set's own time `contoh.lines[beat - 1].at + (dari ?? 0.3) + u`, where `u` is seconds since
  the story line started. The set's own cameras, light and stage come with its Scene.

- [ ] **Step 1:** Render a still of `PasirLokomotif` at frame 300 before the edit, save its md5.
- [ ] **Step 2:** Add the two exports and write `sets.tsx`.
- [ ] **Step 3:** `npx tsc --noEmit` → no output; still at frame 300 again → same md5.
- [ ] **Step 4:** Commit `feat: story shots can show a built set's scene`.

### Task 3: Script format, checks and sample script

**Files:**
- Create: `shorts/cerita.py` (this task: constants, `check`, `lines_from_take`, `sample`)
- Create: `shorts/cerita/masinis_pasir.json` (the approved 33-line script from the spec, with shots)
- Create: `shorts/test_cerita.py`

**Interfaces:**
- Script JSON: `{"title", "description", "mekanisme": "pasir_lokomotif", "tokoh": {"muda": {...Hero3D}, "senior": {...}, "atasan": {...}},
  "lines": [{"text", "shot": {"jenis", ...opsi}, "cuaca": "cerah"|"gerimis"|"deras", "sfx": "<name>"|"" , "emosi", "kuning": ["kata"]?}]}`.
- `JENIS = {"peron", "dua_tokoh", "wajah", "kabin", "lewat", "masuk_peron", "samping", "rel_rendah", "dua_kereta",
  "langit", "roda", "kolong", "hp", "set"}`; opsi per jenis: `tokoh` (key of `tokoh`), `expr` (from EXPRS),
  `mode` (`masuk_peron`: pas | kebablasan | ngerem_jauh; `roda`: berputar | terkunci | pasir; `hp`: video | grup),
  `pesan` (hp: list of `{nama, teks}`), `sorot` (hp: index highlighted yellow), `beat` (set: 1-5).
- `SETS_PY = {"pasir_lokomotif"}` mirrors `sets.tsx`.
- `check(s: dict) -> dict` raises `ValueError` naming the line; returns s.
- `lines_from_take(s: dict, p: dict) -> list[dict]`: from `produce.voice_gemini`'s return `p` (`fps`, `scenes` with
  `from` and `words[{w, s}]`) to `[{text, at, words[{w, s}], shot, cuaca, sfx, kuning}]` in seconds; forces each `at`
  to be >= previous `at` + 0.5.
- `sample(s: dict) -> dict`: naskah with fake even timings (2.4 s per line, words spread evenly) for `defaultProps`.

- [ ] **Step 1: Write the failing tests** in `test_cerita.py` (plain functions, run like `test_mekanisme_plan.py`):
  - `test_sample_script_passes`: `check(load("cerita/masinis_pasir.json"))` returns it; it has 33 lines.
  - `test_check_rejects`: each of these raises ValueError: unknown `jenis`; `sfx: "tidakada"`; `mekanisme: "wesel"`
    (not in SETS_PY); empty `text`; `cuaca: "salju"`; `expr: "nangis"`; hp without `pesan`.
  - `test_jenis_matches_ts`: the set of shot names parsed from `src/cerita/shots.tsx` (`SHOTS` keys) equals `JENIS`.
    (Fails until Task 4.)
  - `test_lines_from_take_monotonic`: a fake `p` where scene 3 starts before scene 2 → output `at`s strictly increase
    by >= 0.5 and words are in seconds.
  - `test_sample_timings`: `sample(s)["length"] > last word s`; each line's words lie within `[at, next at)`.
- [ ] **Step 2:** `.venv/bin/python shorts/test_cerita.py` → fails (no module).
- [ ] **Step 3:** Implement; write `masinis_pasir.json` from the spec table (text verbatim, shot/cuaca/sfx per row;
  cuaca `cerah` for lines 1-8, `gerimis` 9-16, `deras` 17-31, `cerah` 32-33; phone lines 7, 11, 12 with Indonesian
  names; mechanism lines 26-27 `set` beat 2, 29 beat 3, 30 beat 4; line 16 `roda` pasir; 23 `roda` terkunci).
- [ ] **Step 4:** Tests pass except `test_jenis_matches_ts`.
- [ ] **Step 5:** Commit `feat: story script format and checks for CeritaKereta`.

### Task 4: The `CeritaKereta` composition

**Files:**
- Create: `shorts/src/cerita/CeritaKereta.tsx` (props, timeline, audio, captions), `shots.tsx` (`SHOTS` record: jenis ->
  camera + what to place), `hp.tsx` (phone overlay), `rain.tsx` (rain around the camera focus), `masinis_pasir-contoh.json`
  (written by `cerita.sample`)
- Modify: `shorts/src/Root.tsx` (one `<Composition id="CeritaKereta" ... calculateMetadata from props.length>` like Pantograf)

**Interfaces:**
- Consumes: `SETS`, `SetShot` (Task 2); `Person`, EXPRS (Task 1); `DuniaKereta`, `Kereta`, `path1`, `path2`, `palangFor`
  (`src/mekanisme/duniaKereta.tsx`); props = `sample()` / runner naskah shape (Task 3) plus `voice`, `length`, `tokoh`.
- Produces: `SHOTS: Record<string, ...>` with exactly the `JENIS` keys.

- [ ] **Step 1:** Write `shots.tsx`: every jenis has a moving camera for its whole line (slow push/pan), placed in
  DuniaKereta's layout (station z 140-300, crossing z 0, fields z < -40); trains built per line from the shot (`lewat`
  fast pass, `masuk_peron` stops at the platform mark / overruns past the platform end / brakes from far, `samping`
  slow, `dua_kereta` both tracks); `roda` and `kolong` are close-ups of a wheel on a wet rail with spray (`terkunci`
  not rotating while sliding, `berputar`, `pasir` with a sand jet); people with `Person` (tokoh's Hero3D + expr) in
  front, `PersonReal` crowd from DuniaKereta behind; `set` renders `SetShot`; `hp` renders the blurred previous world
  shot under `hp.tsx`. Sky darkens and fog thickens for `deras`; `rain.tsx` for `gerimis` (light) and `deras` (heavy).
- [ ] **Step 2:** Captions in `CeritaKereta.tsx`: groups of 2-3 words of the line, shown at each group's first word
  time, centre of the frame (about 45% height), white `Montserrat` heavy with dark outline, the line's `kuning` words
  (else its longest word) yellow `#ffd21f`.
- [ ] **Step 3:** Audio: `voice`; each line's `sfx` at the line start (volume 0.4; `hujan` as a line sfx is skipped,
  the bed covers it); a whoosh at volume 0.15 on every shot change where the line has no sfx; `hujan` bed looped at
  0.25 from the first non-`cerah` line to the last.
- [ ] **Step 4:** `.venv/bin/python -c "import cerita,json; ..."` writes `masinis_pasir-contoh.json` via `sample`;
  register in Root.tsx; `npx tsc --noEmit` → no output; `test_cerita.py` → all pass.
- [ ] **Step 5:** Render one still at the middle of each of the 33 lines (`--scale=0.3`) into a contact sheet in the
  scratchpad and look at it: every jenis recognisable, faces readable, captions 2-3 words, phone text inside the frame,
  rain visible in 17-31, mechanism stage in 26-30. Fix what is wrong.
- [ ] **Step 6:** Commit `feat: CeritaKereta, a story composition with one shot per sentence`.

### Task 5: Runner and the test video

**Files:**
- Modify: `shorts/cerita.py` (add `main(rid: str, script: Path) -> Path` and `__main__`)

**Interfaces:**
- Consumes: `check`, `lines_from_take` (Task 3); `produce.voice_gemini(take, d, pub)`; `produce.frame_check`;
  `produce.duration`; `common.RUNS`, `common.GL`.
- Produces: `runs/<rid>/final.mp4`, `naskah.json`, `script.json`; a copy plus `deskripsi.txt` in the output folder.

- [ ] **Step 1:** Implement `main`: check → take `{"title", "mode": "fakta", "ending": "loop", "scenes": [{text, emosi}]}`
  with `tts.GEMINI_VOICE = produce.PELAN_VOICE` and `produce.MAX_LEN` raised for this run only (comment why) →
  `lines_from_take` → naskah → copy fonts and `public/sfx` into `pub` → `npx remotion render CeritaKereta` with the
  same flags as `mekanisme.py` (GL first, swangle fallback) → loudnorm → `frame_check` per line → archive copy.
  Usage: `.venv/bin/python shorts/cerita.py <rid> shorts/cerita/masinis_pasir.json`.
- [ ] **Step 2:** Run it with rid `uji-cerita-<MMDDHHMM>` outside 01:00-03:00. Expected log ends `done: .../final.mp4 <n> s`
  with n within 65-95.
- [ ] **Step 3:** Check: `ffmpeg -i final.mp4 -af volumedetect` max <= -1 dB; contact sheet from `frame_check` looks
  right; listen at the hook, line 23 and the ending.
- [ ] **Step 4:** Confirm the copy is in the output folder; commit `feat: cerita.py renders a story Short; first test
  video` (script, runner; not the run folder) and push.
