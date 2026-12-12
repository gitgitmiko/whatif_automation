# Video Panjang Pilot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** A 12-15 minute 16:9 story video ("100 hari tanpa motor") from an approved chapter script, plus its
thumbnail, title, description and chapter timestamps, through a reusable composition and runner.

**Architecture:** The story template, stretched: a script of chapters of lines (one shot per line), shots from the
story vocabulary plus new long-form shots, one Gemini take per chapter spliced with character lines, a quiet music
bed, crossfades, rendered at 1920x1080 on the GPU.

**Spec:** `docs/superpowers/specs/2026-12-12-video-panjang-design.md`

## Global Constraints
- 1920x1080, 30 fps; captions bottom, 1-3 words, one yellow word; narrator Charon ~2.4 words/s; characters' own voices.
- No real operator names or logos; facts with sources; balanced health/money claims.
- CeritaKereta (Shorts) behaviour unchanged; renders outside 01:00-04:00.
- The user approves the script before the pilot is rendered.

## Review Focus
- A chapter take whose whisper timing drifts: line starts stay increasing, every line >= 0.5 s (reuse lines_from_take).
- A 15-minute render that one bad frame aborts: frame check per line, failures named.
- Music drowning the voice: music bed at least 18 dB under the voice.
- Shot vocabulary names in the long script not registered: check before any TTS.

### Task 1: Script writer `shorts/naskah_panjang.py <topic> <out.json>`
Opus outline (chapters with day, beats, mystery and payoffs) -> Opus writes each chapter's lines in the story JSON
format (+ `bab` per line) -> Opus fact/rule check per chapter. `panjang.check(s)` validates (cerita.check rules plus
long shots). Test: `test_panjang.py` check accepts a small sample, rejects an unknown shot and an empty chapter.
Deliver the pilot script to the user for approval.

### Task 2: Long-form shots and locations
New shots (16:9 framing): `kalender` (HARI KE-n card), `kartu` (title + 1-3 points + optional conclusion), `angka`
(a big number with a label, e.g. scale or wallet), `gerbong` (inside a KRL car, crowd density), `rumah`, `kantor_biasa`,
`klinik`, `trotoar` (walking along the world's road/kampung). Stills checked by eye.

### Task 3: `CeritaPanjang` composition + `ThumbPanjang`
1920x1080, chapters, crossfade between shots, slow push on each shot, 16:9 captions, rain/sfx as in the story
template, music bed. Thumbnail 1280x720 (big left text, character right, calendar sticker, our own label).

### Task 4: Runner `shorts/panjang.py <rid> <script>`
check -> one Gemini take per chapter (narrator lines), character lines spliced (cerita.gabung per chapter), pace to
TARGET_WPS, chapters concatenated with a short pause -> render -> loudnorm -> frame check -> thumbnail -> title,
description, chapter timestamps -> copy to files `Uji Coba/Video Panjang`.

### Task 5: Pilot
Render the approved script, check the contact sheet and audio levels, hand the files to the user.
