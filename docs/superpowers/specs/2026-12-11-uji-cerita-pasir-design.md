# Uji video: format cerita dua masinis (tiru penuh video pilot AGOY360)

## Intent

Satu video uji, bukan pengganti produksi harian. Meniru penuh resep Short "Kenapa Pilot Ini Selalu Landing Keras
Saat Hujan?" (AGOY360, 3,9 jt views): cerita fiksi dua tokoh, yang "dibenci" ternyata benar, mekanisme jadi jawaban di
akhir. Tempo cepat (±2 detik per shot, ±30 kalimat pendek), caption 2-3 kata, SFX per shot dari bank earshot baru.
Hasilnya dibandingkan dengan format mekanisme sekarang (shot panjang, narasi pelan).

## Keputusan user

- Tiru penuh, termasuk tempo cepat (meski feedback 2026-12-01 bilang potongan terlalu cepat: uji ini yang menjawab).
- Pendekatan A: satu komposisi baru yang dibuat khusus, bukan format lama `produce.py --world rel`.
- Karakter 3D, bukan stickman 2D.
- Naskah di bawah disetujui user (2026-12-11).
- Dibangun sebagai TEMPLATE yang bisa dipakai ulang; video uji ini pemakaian pertamanya. Jadi format harian (slot
  kedua di samping konten mekanisme biasa) hanya kalau hasil uji bagus: keputusan user nanti, bukan bagian kerja ini.

## Template

- Komposisi `CeritaKereta` (file baru `src/cerita/`), terdaftar di Root.tsx. Props: `voice`, `length`, `mekanisme`
  (kunci set di katalog), `tokoh` (nama -> seragam/topi), dan `lines`: tiap baris punya `text`, `at`, `words`
  (timing whisper), `shot` (satu jenis dari daftar shot + opsinya), `cuaca` (cerah | gerimis | deras), `sfx`, `emosi`.
- Daftar shot (cukup untuk naskah uji, bisa ditambah): `peron` (orang + ekspresi), `dua_tokoh`, `wajah`, `kabin`,
  `lewat` (kereta melesat), `masuk_peron` (pas | kebablasan | ngerem_jauh), `samping`, `rel_rendah`, `dua_kereta`,
  `langit`, `roda` (berputar | terkunci | pasir), `kolong`, `hp` (video | grup, isi pesan dari naskah),
  `panggung` (beat ke-k dari panggung set mekanisme).
- Panggung mekanisme diambil dari set yang ada lewat registry kecil; untuk uji ini hanya PasirLokomotif (Stage-nya
  diekspor; perubahan satu kata di file itu, perilaku set tidak berubah). Set lain menyusul kalau jadi harian.
- Runner `shorts/cerita.py <id> --script naskah.json`: cek naskah (shot dikenal, sfx ada filenya), suara Gemini lewat
  `produce.voice_gemini` (satu baris = satu adegan), props, render CeritaKereta, loudnorm, salin ke files Uji Coba.
- Belum ada: penulis naskah Opus otomatis, slot server, upload. Itu langkah harian setelah uji.

## Goals / non-goals / anti-goals

- Goal: satu final.mp4 9:16, ±70-85 detik, di files `1. YouTube - Andai Kereta/Uji Coba/Cerita Masinis`.
- Goal: template yang bisa membuat video cerita lain cukup dengan naskah JSON baru, tanpa kode baru.
- Non-goal: format otomatis harian, agen malam membangun cerita, upload ke YouTube (keputusan user setelah menonton).
- Anti-goal: tumpukan teks di layar; shot yang diam; set yang sudah ada (PasirLokomotif, DuniaKereta) ikut berubah.

## Approaches (dipertimbangkan)

- **A. Komposisi baru khusus (dipilih):** DuniaKereta + hujan + panggung pasir + karakter 3D ekspresif + layar HP 2D,
  satu shot per kalimat. Paling setia ke resep; kerja paling besar.
- B. Format lama `produce.py --world rel`: murah, tapi tanpa layar HP, tanpa panggung pasir, caption bertumpuk, tampilan
  seperti Andai Kereta lama (1-2 rb views); ujinya jadi mengukur tampilan lama, bukan resep ceritanya. Ditolak.
- C. Langsung jadi format otomatis harian: terlalu dini sebelum uji terbukti. Ditolak.

## Naskah (draf, untuk disetujui user)

Pola: tokoh disalahpahami -> bukti dia "salah" -> ujian -> mekanisme -> pembalikan -> punchline loop. Fiksi; faktanya
nyata: rel basah membuat adhesi roda turun, masinis mengerem lebih awal dan lebih halus, dan lokomotif menyemburkan
pasir ke titik kontak roda-rel agar roda mencengkeram lagi saat menarik maupun mengerem. Deskripsi video memuat
disclaimer fiksi + fakta, seperti video contoh.

| # | Narasi | Shot | SFX |
|---|---|---|---|
| 1 | Masinis ini paling dibenci penumpang. | peron, penumpang marah menatap kamera, masinis senior di jendela kabin | huu |
| 2 | Tiap hujan, keretanya selalu telat. | kereta merayap di hujan, jam peron | hujan (bed mulai), clock |
| 3 | Jadi gini, ada dua masinis. | peron, dua masinis berdiri berdampingan | whoosh |
| 4 | Satu muda, satu senior. | dorong kamera dari si muda (senang) ke senior (datar) | whoosh |
| 5 | Yang muda terkenal paling tepat waktu. | kereta melesat lewat perlintasan, cerah | kereta |
| 6 | Masuk stasiun ngebut, ngerem mepet, berhenti pas. | moncong kereta masuk peron, berhenti tepat | rem-decit pelan |
| 7 | Penumpang senang, videonya viral di mana-mana. | layar HP: video viral, hati, "2,4 jt" | pop, sorak |
| 8 | Kalau yang senior, beda cerita. | close-up senior, datar | whoosh |
| 9 | Begitu gerimis, dia langsung pelan. | samping kereta pelan di gerimis | hujan |
| 10 | Ngeremnya dari jauh banget. | lebar: kereta mulai ngerem jauh, peron kecil di ujung | metal |
| 11 | Penumpang telat kerja, grup komplain penuh. | layar HP: grup penumpang, pesan "telat lagi!!" | hp-getar |
| 12 | Ini masinis apa kura-kura? | layar HP: satu pesan disorot kuning | hit |
| 13 | Atasannya sampai turun tangan buat negur. | peron: atasan menunjuk, senior diam | slam |
| 14 | Tapi dia nggak pernah berubah. | close-up senior, fokus | - |
| 15 | Malah makin aneh. | kolong lokomotif, sesuatu menyembur (belum dijelaskan) | weird |
| 16 | Tiap hujan, dari kolong keretanya keluar pasir. | close-up semburan pasir di rel basah | rantai pelan |
| 17 | Sampai datang sore paling deras. | langit gelap, hujan deras di atas rel | guntur |
| 18 | Rel basah, jalur turunan, stasiun di ujungnya. | rendah sejajar rel mengkilap menuju lampu stasiun | riser |
| 19 | Dua kereta mau masuk stasiun yang sama. | lebar: dua kereta mendekat di jalur 1 dan 2 | kereta |
| 20 | Si muda duluan. | kabin: si muda pede (senang) | whoosh |
| 21 | Ngebut seperti biasa, ngerem mepet. | moncong cepat, lampu rem | rem-decit |
| 22 | Tapi keretanya nggak mau berhenti. | close-up si muda kaget | sub-drop |
| 23 | Rodanya terkunci, meluncur di atas rel. | close-up roda diam meluncur, cipratan air | rem-decit keras |
| 24 | Lewat ujung peron, berhenti jauh di depan. | lebar: kereta melewati peron, penumpang kaget | hit |
| 25 | Untung semua selamat. | peron, penumpang lega | - |
| 26 | Baja di atas baja itu licin, apalagi kalau basah. | panggung: potongan roda-rel, lapisan air biru | whoosh |
| 27 | Rodanya kehilangan cengkeraman, kayak sepatu di lantai basah. | panggung: panah gaya mengecil | drop |
| 28 | Lalu giliran si senior. | kabin: senior fokus | whoosh |
| 29 | Ngerem dari jauh, pasirnya menyembur. | panggung: pasir turun lewat pipa, menyembur | splash/rantai |
| 30 | Butiran pasir bikin rel kasar lagi, kayak amplas. | panggung: butir terlindas, kontak oranye, panah membesar | metal |
| 31 | Keretanya berhenti pas di garis. | moncong berhenti tepat di garis peron | correct |
| 32 | Jadi kalau keretanya pelan pas hujan, | close-up senior, senyum tipis | - |
| 33 | jangan marah, masinisnya lagi nyari gesekan. | sama, lalu potong ke peron shot 1 (loop) | - |

±200 kata, target ±75-85 detik.

## Bentuk visual dan audio

- Dunia: `DuniaKereta` (stasiun, perlintasan, sawah) diimpor, tidak diubah. Hujan dari `Weather` (`worlds/rel/lokasi`),
  langit gelap saat babak hujan deras. Panggung penjelasan disalin dari bagian Stage PasirLokomotif ke file baru.
- Karakter: `Person` (kit3d/person.tsx) bertopi masinis untuk dua masinis dan atasan (seragam beda warna), dan
  penumpang bergaya sama di depan; `PersonReal` untuk kerumunan latar. Tambah ekspresi `marah`, `senang`, `datar`
  di `Face` (tambahan, ekspresi lama tidak berubah).
- Layar HP: lapisan 2D React di atas adegan 3D yang diburamkan (shot 7, 11, 12), teks dan nama Indonesia.
- Caption: 2-3 kata per tampilan di tengah layar, putih tebal, satu kata kunci kuning, tanpa teks lain.
- Shot: satu per kalimat, waktunya dari timing whisper tiap kalimat; tiap shot tetap bergerak pelan.
- Suara: Gemini flash + Charon dengan gaya pencerita cepat (`GEMINI_STYLE`, bukan versi pelan), emosi per kalimat.
  SFX dari `public/sfx` sesuai tabel; bed hujan dari kalimat 9 sampai 31; loudnorm -14 LUFS seperti biasa.

## Constraints

- File set yang sudah ada tidak diubah (aturan builder malam); semua kode baru di file baru, kecuali tambahan ekspresi.
- Render di GPU (`--gl=angle-egl`) di luar jam produksi 01:00-03:00.
- Kebijakan YouTube: tanpa korban, "untung semua selamat"; tidak menyebut operator kereta nyata (KAI dll.).

## Yang diserahkan ke builder

Posisi kamera tiap shot, warna seragam, isi pesan HP selain yang tertulis, dan cara menyusun timeline, asal mengikuti
tabel di atas.
