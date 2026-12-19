# Andai Kereta Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** slot2 (12:00) membuat Short "Andai kereta …" ±25 dtk lewat alur mekanisme yang sudah ada.

**Architecture:** prompt ide/naskah/agen diganti ke format andai. Jumlah beat mengikuti spec (3), bukan 5 tetap.
Pembangun set mencoba ulang saat kena limit Claude; produksi slot2 pindah ke 06:00.

**Tech Stack:** Python (shorts/*.py, pipeline/server.py), Remotion + three.js (dibangun agen).

**Spec:** docs/superpowers/specs/2026-12-20-andai-kereta-design.md

## Global Constraints
- 3 beat; naskah 50–70 kata; video hasil 20–32 dtk; loop.
- Kalimat 1 aksi, tidak membuka dengan "ada|pernah|tahukah|apa jadinya|bagaimana".
- Set baru tetap hanya boleh menyentuh shorts/src/mekanisme/ + Root.tsx.
- slot2 produksi 06:00, upload 12:00; DEADLINE bangun_aset 05:00; coba ulang limit 22:00–03:30, tiap 30 menit.

## Review Focus
- Set lama 5 beat: check_script harus memakai len(m["beats"]), bukan 3 tetap.
- Agen kena limit → marker "limit" (bukan "gagal") dan server mencoba lagi; marker lain tidak diulang.
- Durasi take di luar 20–32 dtk → run gagal (bukan diupload).
- Pesan dilewati: "set baru gagal dibangun" bila marker hari ini gagal/limit.

---

### Task 1: Ide + naskah andai (ide_mekanisme.py, mekanisme.py)
- [ ] SYS ide → format andai, spec 3 beat; check(): `len(beats) == BEATS` (BEATS = 3 di ide_mekanisme).
- [ ] RULES/CHECK → 3 bagian, 50–70 kata; check_script(): `len(lines) == len(m["beats"])`, kata 45–80 (toleransi) untuk set 3 beat, 140–240 untuk set 5 beat lama.
- [ ] main(): durasi take 20–32 dtk untuk set 3 beat, kalau tidak → RuntimeError.
- [ ] Tes: test_mekanisme_plan.py: rencana 3 beat diterima, 5 beat ditolak; check_script menolak 5 baris pada set 3 beat dan 150 kata.

### Task 2: Agen set (bangun_aset.py)
- [ ] PROMPT: 3 shot, tiap baris ±8 dtk, angka jawaban besar di layar, hewan/benda baru dari primitif.
- [ ] sample(): 0.55 dtk per kata, 8 kata per baris maksimum (≈8 dtk per baris).
- [ ] validate(): `len(e["beats"]) == len(spec["beats"])`.
- [ ] Limit: log berisi "hit your" dan "limit" → marker `{"status":"limit"}`; main() mengulang marker limit.
- [ ] Tes: sample 3 baris, panjang 18–32 dtk.

### Task 3: Jadwal (pipeline/server.py)
- [ ] SLOTS slot2 ("06:00","12:00"); aset_due: jendela 22:00–03:30 (melewati tengah malam), marker tidak ada atau "limit" > 30 menit.
- [ ] Pesan dilewati membaca marker hari ini.
- [ ] Commit + push ke main, restart service.
