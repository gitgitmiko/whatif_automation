# Rumah dan gedung Indonesia

Dibuat dari foto, tanpa nama dan logo. Depan menghadap +z, y = 0 permukaan tanah, titik asal di tengah. Bagian luar saja: tidak ada ruang dalam.

```tsx
import {BANGUNAN, Bangunan, BanyakBangunan} from '../kit3d/bangunan';
<Bangunan jenis="joglo" c="#9fc9a8" position={[x, 0, z]} rotationY={ry} />
<BanyakBangunan jenis="tembokan" di={[{p: [0, 0, 0], ry: 0, c: '#f4ddc0'}, ...]} />   // `di` konstanta atau useMemo; 100 rumah semurah satu
```
`c` = warna tembok (rumah, ruko), garis cat rusun, pita warna apartemen; menara tidak berubah. Ukuran: `BANGUNAN[jenis].L/D/H`, pilihan warna `.warna`.
Tinggi menara kira-kira setengah aslinya. Di `DuniaKereta` sudah terpasang: kampung barat dan timur, deret ruko, kota, dan bangunan umum (`UMUM_DUNIA` di `duniaKereta.tsx`: masjid, sekolah, pasar, minimarket, Monas; tetap terlihat bila menjadi sasaran kamera); yang menghalangi kamera otomatis tidak digambar.
Pratinjau: komposisi `Bangunan`, props `{"jenis":"betawi","sudut":"miring|depan|belakang"}`.

| jenis | acuan foto (Wikimedia Commons) |
|---|---|
| joglo | Rumah adat jawa berbentuk atap joglo.jpg |
| kampung | Rumah di Desa Tumpakkepuh.jpg |
| betawi | Rumah Adat Kebaya dari Jakarta.jpg |
| tembokan | Rumah penduduk di perkampungan Lebak Bandung - Jelutung, Kota Jambi, JA.jpg |
| perumahan | Perumahan Alam Asri Kebumen.jpg (gaya), denah tipe 36 |
| tingkat, kontrakan | tanpa foto acuan khusus |
| ruko | Pertokoan Pekanbaru.JPG |
| rusun | Rumah Susun Sederhana Cipinang Muara - panoramio.jpg, Rusunawa Cipinang Besar Selatan Blok C.jpg |
| apartemen | Apartemen Green Pramuka - panoramio.jpg |
| pena, beton | Kota BNI - panoramio.jpg, BNI Building.JPG |
| lengkung | Menara BCA.jpg |
| mahkota | Treasury.png, Gama Tower Jakarta Sunset.jpg |
| gelap | Menara Astra.jpg |
| kembar | Kompleks Thamrin Nine.jpg |
| masjid_tumpang | Masjid Agung Demak.jpg |
| masjid_kubah | Masjid Jami' Al-Jihad Takerharjo.jpg, Masjid Jami' Al-Mubarok Kreo Tangerang 01.jpg |
| sekolah | SD Negeri 011 Bengalon (2).jpg, SDN1 Winong - panoramio.jpg |
| pasar | Pasar Desa Sawangan Alian Kebumen.jpg, Pasar Tradisional Jawa Timur.jpg |
| minimarket | Indomaret Kepanjen Jombang.jpg, Alfamart Cipeucang - panoramio.jpg (bentuk saja; nama dan warna fiktif) |
| monas | Monumen Nasional.jpg; pelataran cawan 45 m, tinggi 132 m (di sini separuhnya) |

`rakit.ts` perkakas (menggabung potongan per bahan, tekstur genteng, seng, papan, fasad), `rumah.ts`, `gedung.ts`, `umum.ts`, `index.tsx` katalog. Bangunan baru = satu fungsi di `RAKIT_*` dan satu baris di katalog.
