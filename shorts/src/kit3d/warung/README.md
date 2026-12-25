# Warung Indonesia

Dibuat dari foto, nama papan fiktif, tanpa merek. Depan menghadap +z, y = 0 permukaan tanah, titik asal di tengah.

```tsx
import {WARUNG, Warung} from '../kit3d/warung';
<Warung jenis="warkop" nama="WARKOP BU SITI" penjual="ibu" pembeli={['ojol', 'bapak']} frame={frame} position={[x, 0, z]} rotationY={ry} />
```
- `nama` = tulisan papan (kosong: nama bawaan). `penjual` = pemeran (`kit3d/tokoh`), `false` = tanpa penjual. `pembeli` mengisi tempat di `WARUNG[jenis].pembeli` berurutan.
- Tokoh cerita di warung: `penjual={false}`, lalu taruh `<Warga>` di `WARUNG[jenis].penjual` atau `.pembeli[i]` (`p` kaki, `ry`, `pose`; koordinat warung itu sendiri).
- `lit` = lampu menyala untuk malam (tiap warung menambah 1-2 pointLight). `jauh` = bentuk kasar untuk latar jauh. Ukuran: `WARUNG[jenis].L/D/H`.
- Di `DuniaKereta` sudah ada 14 (`WARUNG_DUNIA` di `duniaKereta.tsx`): tepi jalan barat perlintasan (x -20..-55) dan seberang halaman stasiun (x 44..50, z 185..227). Yang berdiri di antara kamera dan sasaran shot otomatis tidak digambar.
- Pratinjau: komposisi `Warung`, props `{"jenis":"warteg","sudut":"depan|miring|dekat","malam":true}`.

| jenis | acuan foto (Wikimedia Commons, kecuali disebut lain) |
|---|---|
| warkop | Sisi Depan Warung Kopi Bu Ayu Barat Stadion Candra Di Muka Kebumen.jpg, Warkop NGOPI SEK, Pulo Lor, Jombang.jpg, Warkop.jpg |
| warung_madura | Warung Madura.jpg (Wikipedia bahasa Indonesia) |
| warteg | Warung Tegal di Kota Tegal.JPG, Warung Kharisma Bahari di Yogyakarta.jpg |
| warung_padang | Rumah Makan Padang Simpang Ampek di Kota Koba, Bangka Tengah.jpg, Rumah Makan Padang Sederhana - panoramio.jpg, Rumah makan Nasi Padang.jpg |
| warung_kampung | Warung in Garut.JPG |
| angkringan | Angkringan - a food stall on PB Sudirman Street Ngawi.jpg, Angkringan Solo.jpg |
| kios | Warung rokok.jpg |
| pecel_lele | tanpa foto tenda (makanannya: Nasi Uduk Pecel Lele.jpg) |

`perabot.tsx` perkakas (spanduk, seng, terpal, gonjong, rak, etalase, bangku), `warung.tsx` delapan warung, `index.tsx` katalog.
