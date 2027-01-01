# Kendaraan jalan Indonesia

Dibuat dari foto, tanpa lambang pabrikan. Depan menghadap +x, y = 0 permukaan jalan, sisi kiri (trotoar) -z. Kendaraan berjalan di KIRI jalan.

```tsx
import {Kendaraan} from '../kit3d/kendaraan';
<Kendaraan jenis="angkot" jarak={v * t} position={[x, 0, z]} rotationY={ry} />            // jarak = meter yang sudah ditempuh: memutar roda, melangkahkan kuda
<Kendaraan jenis="motor_matic" siapa="ojol" expr="senang" frame={frame} jarak={v * t} />  // motor_*, onthel, becak bisa ditumpangi pemeran (kit3d/tokoh)
```
`c` = warna cat (mpv, mobil_kota, pikap, truk_*, motor_*, angkot, bajaj, becak, andong). `lit` = lampu menyala. Panjang tiap jenis: `KENDARAAN[jenis].L`.
`standar` (motor_*) = standar samping turun: HANYA untuk motor parkir tanpa orang yang memegangnya, `<Kendaraan jenis="motor_matic" standar />`. Tanpa prop ini standar terlipat (dikendarai, berhenti, dituntun, ditarik, diangkat, nyangkut, rebah).
Jalan selalu bertrotoar di kedua sisi. Di `DuniaKereta` sudah ada (tinggi pijakannya: `tinggiTrotoar(x, z)` dari `duniaKereta.tsx`); panggung buatan sendiri memakai `<Trotoar jalan={{titik: [[x, z], ...], tepi: setengah lebar jalan}} />` dari `src/mekanisme/trotoar.tsx` (konstanta modul).
Pratinjau: komposisi `Kendaraan`, props `{"jenis":"angkot","sudut":"depan|samping|belakang"}` atau `{"jenis":"jalan"}`.

| jenis | acuan foto (Wikimedia Commons) |
|---|---|
| mpv, taksi | Toyota Avanza (hasil pencarian "Toyota Avanza Indonesia"), BluebirdTaxi.jpg |
| mobil_kota | 2023 Honda Brio RS (Indonesia) front view.jpg, Honda Brio (Side), Jakarta, Indonesia.jpg |
| angkot | Angkot Bandung Sadang Serang-Caringin (cropped).jpg, Angkot Stasiun Hall-Cimahi.jpg |
| pikap, pikap_gas | Suzuki Carry (hasil pencarian), Mitsubishi Colt L300 (29366773536).jpg, Mobil Pengangkut Gas Elpiji 3 Kg Di Kebumen Jateng Indonesia.jpg |
| bajaj, bus_kota, bus_antarkota, truk_bak, truk_boks, truk_sampah, truk_tangki, motor_matic | hasil pencarian Commons: Bajaj Jakarta, Transjakarta, bus antarkota, Mitsubishi Colt Diesel, dump truck Indonesia, truk tangki, Honda Beat |
| gerobak_bakso, gerobak_kayu | Bakso urat asli solo.jpg; Batagor vendor 1-5.jpg, Nasi Goreng Travelling Vendor in Jakarta.JPG |
| becak, andong, onthel | Becak di kampus UGM.jpg, Becak in Yogyakarta.jpg; andong Yogyakarta dan sepeda onthel (hasil pencarian) |
| motor_bebek | tanpa foto acuan |

`bodi.tsx` perkakas (loft bodi, panel, roda), `mobil.tsx` roda empat ke atas dan bajaj, `jalanan.tsx` roda dua, gerobak, becak, kuda, `index.tsx` katalog.
