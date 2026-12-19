# Format "Andai Kereta" (slot 12:00) — desain

## Maksud
Channel bernama "Andai Kereta", tapi isinya "cara kerja mekanisme kereta" dan stok mekanismenya terasa habis.
User ingin pengandaian yang lebih luas, tidak terbatas pada mekanisme kereta. Contoh: "andai kereta ditarik gajah,
butuh berapa gajah?". Format ini **menggantikan** mekanisme di slot2 (upload 12:00), dengan durasi **±25 detik**.

Data pendukung (analytics, 2026-12-18):
- mekanisme 20–24 dtk (6–11 Des): 7–21 rb views, ditonton 89–108 %;
- mekanisme 69–88 dtk (12–16 Des): 1–2 rb views, ditonton 42–68 %;
- "ANDAI GILA" lama (1–3 Des, narasi + gambar berganti-ganti): 1–3 rb views.

Yang membuat mekanisme menang (satu gerakan 3D yang jelas, pendek, loop) dipertahankan. Yang berubah adalah isinya.

## Tujuan
- Tiap hari satu pengandaian kereta yang bisa dijawab dengan hitungan/fakta nyata dan diperagakan dalam satu dunia
  3D. Contoh: berapa gajah untuk menarik kereta, kereta di Bulan, rel dari es, kereta selebar jalan tol, KRL
  didorong penumpang.
- Video ±25 detik (20–32 dtk), loop: kalimat terakhir menyambung ke kalimat pertama.
- Animasi baru tiap video (1 set = 1 video, aturan lama tetap berlaku).

## Bukan tujuan
- Mengubah format cerita (slot4, 18:00).
- Template tetap dengan isi diganti-ganti (pendekatan B, ditolak).

## Anti-tujuan (gagal walau jalan)
- Video yang mirip-mirip setiap hari (risiko kebijakan konten massal YouTube).
- Hitungan ngawur. Angka harus bisa dicek dan sumbernya dicantumkan.
- Narasi panjang di atas gambar diam (kesalahan "ANDAI GILA" lama).

## Pendekatan
- **A. Alur mekanisme dipakai, isinya diganti "andai" — DIPILIH.** Ide 19:00 → agen bangun set 22:00 → produksi.
  Semua pemeriksaan, render, thumbnail dan upload sudah ada. Risikonya ketergantungan pada agen malam, yang
  ditangani dengan coba ulang saat kena limit (di bawah).
- B. Satu template tetap, Opus memilih objek. Murah, tapi semua video sama (anti-tujuan).
- C. Kerangka tetap, agen hanya membangun "bintang"-nya. Struktur selalu "ditambah sampai jalan", jadi monoton,
  dan ide yang bukan "berapa banyak" tidak muat.

## Desainnya
1. **Ide (19:00, `shorts/ide_mekanisme.py`)**: prompt diganti ke format andai. Opus memilih skenario
   "Andai kereta …" yang (a) bisa dihitung atau dijawab dengan fakta nyata, (b) punya satu gerakan yang memuaskan
   untuk diperagakan, (c) belum pernah dibuat. Spec berisi **3 beat** (sebelumnya 5), contohnya:
   1) aksi + taruhan (gajah mulai menarik, kereta tidak bergerak);
   2) hitungan atau kejutan (angka besar di layar);
   3) jawaban yang terlihat, lalu kembali ke awal (loop).
   Judul boleh diawali "Andai …". Kunci set di katalog tetap `slug` baru dengan `komposisi` PascalCase baru.
   Katalog mendapat field `format: "andai"`.
2. **Set (22:00, `shorts/bangun_aset.py`)**: prompt agen disesuaikan: 3 shot (satu per beat), tiap baris ±8 dtk,
   angka jawaban tampil besar di layar pada kunci beat 2/3, benda atau hewan baru dibangun dari primitif three.js
   agar mudah dikenali, tetap di dalam DuniaKereta. Sampel naskah: 3 baris × ±8 dtk. Pemeriksaan menerima jumlah
   beat sesuai spec (3), bukan 5 tetap.
3. **Naskah & produksi (`shorts/mekanisme.py`)**: RULES/CHECK untuk andai: 3 bagian, total 50–70 kata,
   hook aksi (bukan pertanyaan, tetap dilarang membuka dengan "Apa jadinya"), angka nyata, penutup menyambung ke
   awal. `check()` memakai jumlah beat set itu dan batas kata 50–70. Durasi hasil diperiksa 20–32 dtk. Set lama
   (5 beat, semua sudah dipakai) tidak dipakai lagi.
4. **Coba ulang saat limit**: bangun_aset menandai `status: "limit"` bila log agen berisi pesan limit Claude.
   Server mencoba lagi tiap 30 menit. Supaya ada waktu setelah limit reset, produksi slot2 digeser dari
   01:00 ke 06:00 (render 25 dtk di GPU ±1 menit), tenggat bangun_aset dari 00:20 ke 05:00, dan jendela coba ulang
   22:00–03:30.
5. **Pesan "dilewati"** dibedakan: "set baru gagal dibangun" vs "semua set sudah dipakai".
6. Tes: `shorts/test_mekanisme_plan.py` diperbarui (3 beat, batas kata, status limit).

## Diputuskan user
- Menggantikan mekanisme di slot 12:00; durasi 25 detik; pendekatan A.

## Keputusan saya (bisa dikoreksi)
- 3 beat, 50–70 kata, rentang 20–32 dtk.
- Produksi slot2 pindah ke 06:00 dan tenggat set ke 05:00, untuk ruang coba ulang limit.
- Narasi tetap Charon gaya pelan-hidup (pilihan user sebelumnya); kalau 70 kata terlalu panjang untuk 25 dtk, batas
  kata yang diturunkan, bukan tempo dipercepat.

## Diserahkan ke pembangun
- Isi persis prompt (contoh ide andai, larangan) mengikuti pola prompt yang ada.
