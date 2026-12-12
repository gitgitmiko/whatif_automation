# Format cerita harian (slot kedua, otomatis)

## Intent

Video cerita (format pilot AGOY360: dua tokoh, yang dibenci ternyata benar, penjelasan sederhana, punchline loop) jadi
produksi harian otomatis, di samping video mekanisme yang tetap jalan seperti biasa. Template sudah terbukti di uji
`uji-palang-12120923` (disetujui user 2026-12-12).

## Keputusan user

- Satu video cerita per hari, jam produksi dan upload berbeda dari video mekanisme; video mekanisme tidak berubah.
- Pendekatan B: shot ikut bertambah tiap malam; agen malam menambahkan shot baru yang dibutuhkan cerita besok.
- Penjelasan sederhana (tanpa panggung teknis), suara karakter terpisah dari narator, tempo ±2,4 kata/detik.

## Keputusan saya (bisa dikoreksi)

- Jadwal: `slot4`, produksi 03:00, upload 18:00. n8n sudah memanggil 18:00 untuk slot4, jadi n8n tidak diubah.
  Produksi mekanisme 01:00 selesai sebelum ±02:45, jadi GPU tidak berebut.
- Cadangan kalau agen gagal membangun shot baru: setiap kalimat di naskah selalu punya `shot` dari daftar yang sudah
  ada; shot baru ditulis terpisah sebagai `shot_baru`. Kalau shot baru gagal dibangun, video tetap jadi dengan shot
  cadangan. Slot dilewati hanya kalau naskahnya sendiri gagal.
- Topik tidak boleh berulang; riwayat di `data/cerita.jsonl`.

## Goals / non-goals / anti-goals

- Goal: tiap hari satu video cerita baru ter-upload 18:00 tanpa campur tangan.
- Goal: daftar shot tumbuh, jadi topik bisa keluar dari perlintasan/peron.
- Non-goal: mengubah format mekanisme, n8n, atau channel lain; review manual sebelum upload.
- Anti-goal: fakta ngawur; nama operator nyata; korban jiwa/luka; panggung mekanisme teknis; shot yang rusak atau gelap
  ter-upload; agen malam mengubah shot/set yang sudah ada.

## Approaches

- A. Topik menyesuaikan shot yang ada: aman, variasi terbatas. Ditolak user.
- **B. Shot bertambah tiap malam (dipilih):** agen membangun 0-2 shot baru per malam untuk cerita besok.
- C. Agen membangun komposisi cerita penuh tiap malam (seperti set mekanisme): paling bebas, tapi tiap video kode baru
  ±1000 baris dan kualitas tidak stabil. Ditolak: template + shot tambahan cukup.

## Alur malam

1. **19:00 – ide (`shorts/ide_cerita.py`, dipanggil setelah `ide_mekanisme.py`):** Opus menulis naskah cerita penuh
   dalam format template (±30 kalimat, ±200 kata, `tokoh` dengan suara Gemini dan arahan akting, `kuning`, `sfx`,
   `emosi`, `cuaca`). Aturan: kejadian kereta yang dialami orang biasa di Indonesia, pola dibenci → bukti → ujian →
   penjelasan sederhana → pembalikan → punchline; tanpa korban, tanpa nama operator nyata, aturan YouTube
   (`produce.YT_POLICY`). Daftar shot (nama + kegunaan) dibaca dari kode. Bila perlu adegan yang tak bisa ditunjukkan
   shot yang ada, tulis 0-2 `shot_baru` (nama, deskripsi visual, opsi) dan pakai di kalimat sebagai `shot_baru`,
   dengan `shot` cadangan tetap ada. Pass kedua Opus memeriksa fakta dan aturan. Hasil: ide `slot4` dengan `script`
   di `data/ideas/<hari>.json`, juga judul, deskripsi (fakta + disclaimer fiksi), tag.
2. **±22:30 – shot baru (`shorts/bangun_shot.py`, setelah `bangun_aset.py` selesai, batas 00:40):** bila ide punya
   `shot_baru`, Claude Code di worktree terpisah membuat tiap shot sebagai file baru `src/cerita/tambahan/<nama>.tsx`
   dan mendaftarkannya di `src/cerita/tambahan/index.ts` (satu-satunya file lama yang boleh diubah). Cek: hanya file
   itu yang berubah, typecheck, gambar dari tiap kalimat naskah besok tidak gelap/datar, contoh cerita lama masih
   ter-render. Lolos: merge ke main dan push (seperti `bangun_aset.py`). Gagal: dibuang, produksi pakai shot cadangan.
3. **03:00 – produksi (`server.produce` slot4 → `cerita.py <rid> --idea <file> slot4`):** naskah dari ide; tiap
   kalimat memakai `shot_baru` bila jenisnya terdaftar, kalau tidak `shot`; check → suara → render GPU → loudnorm →
   frame check → thumbnail → `script.json` untuk upload. Tidak ada salinan ke folder Uji Coba (arsip jam :50 yang
   menyalin ke Video/2026-12).
4. **18:00 – upload** lewat `/api/ready?slot=slot4` seperti biasa.

## Perubahan template

- `cerita.JENIS` dibaca dari kode (`SHOTS` + `tambahan/index.ts`), bukan daftar tetap, agar shot baru langsung sah.
- `CeritaKereta` memakai `SHOTS` digabung `TAMBAHAN`.
- `cerita.py` menerima `--idea`, memilih `shot_baru`/`shot`, menulis thumbnail dan `script.json`, dan menyalin ke
  Uji Coba hanya untuk run uji.

## Constraints

- Cabang `feat/cerita-kereta` di-merge ke main lebih dulu (server membaca main).
- Gemini: satu take narator + satu per kalimat karakter per video.
- File set mekanisme dan shot yang sudah ada tidak boleh diubah agen.

## Yang diserahkan ke builder

Isi prompt Opus dan prompt agen shot; letak pemanggilan di scheduler; desain thumbnail cerita.
