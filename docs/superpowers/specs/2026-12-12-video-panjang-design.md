# Video panjang 16:9: pilot "100 hari tanpa motor"

## Intent

Mengejar jam tonton untuk monetisasi YouTube (4.000 jam video panjang dalam 12 bulan + 1.000 subscriber): jam
tonton Shorts tidak dihitung. Meniru resep video panjang yang terbukti di channel "Apa jadinya kalau ?" (1,1 jt views
dengan 6,9 rb subscriber; 4 video teratas 432 rb - 1,1 jt), dibuat di dunia 3D kita, dengan kereta diselipkan.

## Keputusan user

- Tujuan: jam tonton dan monetisasi (2026-12-12).
- Tiru cara shot, naskah, semuanya dari video contoh Q7OUy3fsYp0 ("TIDAK MAKAN TEPUNG DAN GORENGAN selama 100 hari").
- Topik pilot: "100 hari tanpa motor, cuma naik KRL dan jalan kaki".
- Pendekatan A: perluas template cerita ke komposisi panjang 16:9 yang bisa dipakai ulang.

## Resep yang ditiru (hasil bedah)

- Topik: kebiasaan sehari-hari orang Indonesia + tantangan berbatas waktu (30/100 hari, 1 tahun), 13-16 menit.
- Naskah ±2.200 kata, 2,4 kata/detik, tokoh "kamu" + tokoh pendukung bernama; urutan: cuplikan maju 45 detik
  (hari ke-3, ke-7, lalu misteri hari ke-60 yang baru dijawab di ±65%) dan tiga "janji" cerita; pemicu (cek
  kesehatan, "100 hari, Dok!"); linimasa per hari dengan rintangan makin berat, termasuk tekanan sosial; penjelasan
  ilmiah berimbang diselipkan di tengah cerita; plot sampingan yang berbuah perubahan kecil di sekitar tokoh;
  klimaks hari ke-100 dengan callback ke pembuka; penutup tips praktis + pertanyaan untuk komentar.
- Visual: 16:9, tokoh kartun, latar khas Indonesia, shot ±3-6 detik dengan crossfade/zoom pelan (hampir tanpa
  potongan keras), kalender "HARI KE-" sebagai penanda bab, kartu penjelasan di dinding (judul berwarna, 1-3 poin,
  kesimpulan "JADI?"), angka berulang (timbangan), subtitle kecil di bawah 1-3 kata dengan satu kata kuning.
- Thumbnail (4 video teratas sama polanya): teks besar di kiri 2-3 baris ("100 HARI" putih, "TANPA X" kuning/
  toska), label merah kecil, tokoh utama di kanan dengan wajah ekspresif di latar topiknya, kadang stiker kalender
  "HARI KE-100". Versi kita: komposisi `ThumbPanjang` 1280x720 dari dunia 3D, label dan warna kita sendiri.
- Yang TIDAK ditiru: nama channel, judul persis, label "APA JADINYA?"/"COBA BAYANGIN", tokoh mereka, wajah kreator.

## Goals / non-goals / anti-goals

- Goal: satu video pilot 12-15 menit, 1920x1080, siap upload sebagai video panjang di channel Andai Kereta.
- Goal: komposisi dan pipeline yang bisa membuat video panjang berikutnya dari naskah baru (otomasi rutin = langkah
  sesudah pilot dinilai user).
- Non-goal: jadwal otomatis, upload otomatis, thumbnail khusus video panjang di luar yang perlu untuk pilot.
- Anti-goal: fakta kesehatan/keuangan yang ngawur atau ekstrem; menyebut operator nyata (KRL boleh sebagai jenis
  kereta, tanpa KAI/KCI/logo); tampilan yang identik dengan channel contoh; Shorts yang sedang jalan terganggu.

## Cerita pilot (garis besar untuk naskah, ditulis Opus, disetujui user sebelum produksi)

"Kamu" pekerja kantoran yang tiap hari naik motor; cek kesehatan + tagihan bensin/servis jadi pemicu; tantangan 100
hari tanpa motor: jalan kaki ke stasiun, KRL, jalan kaki lagi. Rintangan: hujan, KRL padat jam sibuk, kaki pegal,
diledek teman, ojol di depan stasiun yang menggoda. Penjelasan: langkah kaki harian dan kesehatan, biaya motor vs
KRL, kenapa KRL bisa tepat waktu, keselamatan di peron/perlintasan (dari Shorts kita). Misteri hari ke-60 dan plot
sampingan ditentukan penulis (harus nyata dan berimbang). Fakta dengan sumber; angka biaya umum, tanpa merek.

## Bentuk teknis

- Komposisi baru `CeritaPanjang` (1920x1080, 30 fps) di `shorts/src/panjang/`: bab -> kalimat -> shot, memakai
  kosakata shot cerita (shots.tsx + tambahan) dengan kamera yang disesuaikan ke 16:9, ditambah shot baru: `kalender`
  (HARI KE-n), `kartu` (judul + 1-3 poin + kesimpulan), `angka` (timbangan/dompet), `gerbong` (dalam KRL: Carriage
  dari dunia rel, kepadatan diatur), `rumah`, `kantor_biasa`, `klinik`, `trotoar` (jalan kaki di dunia), plus latar
  yang ada (warung gorengan `latar/dapur`). Transisi crossfade antar shot, zoom pelan di tiap shot.
- Subtitle 16:9: di bawah, 1-3 kata, satu kata kuning, lebih kecil dari Shorts.
- Suara: narator Charon (gaya pencerita, 2,4 kata/detik), tokoh dengan suara Gemini sendiri; direkam per bab
  (batas panjang TTS), disambung; SFX earshot; musik latar pelan bila ada sumber bebas royalti (earshot/CC0).
- Naskah: Opus menulis per bab dengan format JSON template (bab, kalimat, shot, emosi, suara, kuning), pass kedua
  cek fakta; disimpan di `shorts/naskah_panjang/`.
- Runner `shorts/panjang.py <rid> <naskah>`: cek, suara, render GPU, loudnorm, frame check, salinan ke files
  `Uji Coba/Video Panjang` beserta judul + deskripsi + bab (timestamp) untuk diupload user.

## Constraints

- Render 15 menit 1080p di GPU di luar jam produksi Shorts (01:00-04:00).
- Template Shorts (CeritaKereta) dan produksi harian tidak berubah perilakunya.
- Gemini TTS: beberapa take (per bab) per video.

## Yang diserahkan ke builder

Desain kartu dan kalender, isi tiap lokasi baru, pembagian bab, prompt Opus, transisi.
