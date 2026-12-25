# Membangun mekanisme baru (format "cara kerja")

Set baru dibangun di dunia bersama `DuniaKereta` (`duniaKereta.tsx`: stasiun, perlintasan dengan lalu lintas, sinyal, kabel listrik, sawah, kampung, kota, laut) dengan meniru struktur `ContohDunia.tsx`. Jangan mengubah dua file itu dari dalam sebuah set.

Satu mekanisme = satu komposisi di folder ini + satu entri di `MEKANISME` (`shorts/mekanisme.py`). Setiap mekanisme hanya dipakai sekali, jadi kualitasnya harus setara `Wesel.tsx` (18 ribu views, ditonton 113%), bukan sekadar ada.

## Hook (detik 0-3) — paling menentukan views
- Frame 0 sudah AKSI dan DEKAT: kereta melaju ke arah kamera / ke rintangan dan membesar dalam 1,5 detik; kamera bergerak (dorong maju). Bukan pemandangan lebar dengan kereta kecil di kejauhan.
- Kalimat 1 (ditulis AI) cocok dengan gambar itu: aksi pendek + satu pertanyaan bertaruhan ("Relnya kuat nggak?"), bukan "Ada...".
- Pertanyaan itu tampil besar di layar sejak frame 0; jawabannya (`angka`) baru muncul di `kunci` kalimat TERAKHIR. Di antaranya ada sesuatu yang terus mendekati batas.
- Contoh benar: hook `Wesel` (atas belakang truk mogok, kereta lurus ke kamera, klakson).

## Kamera
- Pakai `viewsOf(...)` lalu oper `views` ke `<Trees>` dan `<Pemandangan>`: pohon/ladang/gedung di garis pandang otomatis dibuang. Jangan menaruh objek pemandangan sendiri tanpa `clearOf`.
- Shot ditahan 3,5-6 detik (satu per kalimat). Layar potret sempit (lebar ~0,56 x tinggi): mundurkan kamera sampai subjek utuh terlihat.
- Cek still di setiap shot sebelum commit (`npx remotion still <Komposisi> --frame=N --gl=angle-egl --scale=0.3`; tanpa akses GPU: `--gl=swangle`).

## Model panggung (penjelasan)
- Harus terbaca sebagai benda nyata tanpa narasi: bentuk khasnya dimodelkan (contoh: roda `Kerucut` pakai LatheGeometry dengan profil flens dan tapak miring; lidah wesel bergeser sungguhan). Kotak/silinder polos yang diberi warna tidak cukup.
- Satu bagian yang sedang dijelaskan menyala (hijau/oranye/biru), sisanya warna logam biasa.
- Orang memakai `Pemeran` (`src/kit3d/tokoh/README.md`), kendaraan `Kendaraan` (`src/kit3d/kendaraan/README.md`), warung `Warung` (`src/kit3d/warung/README.md`), rumah dan gedung `Bangunan` (`src/kit3d/bangunan/README.md`), kereta `KeretaIndonesia`/`UnitKereta` (`src/kit3d/kereta/README.md`). Jangan memakai `Person`/`PersonReal` atau merakit sendiri dari kotak.

## Teknis
- Naskah masuk lewat props (`Naskah` di `dunia.tsx`); gerakan tiap beat jatuh di `kunci` kalimatnya.
- Daftarkan di `Root.tsx` dengan `calculateMetadata` dari `props.length`, dan sediakan `<nama>-contoh.json` untuk studio.
- `mekanisme.py` menolak render yang gelap/datar (frame_check) dan menyimpan `contact.jpg` di folder run untuk dicek.
