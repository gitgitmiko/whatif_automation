# Tokoh

Empat belas pemeran dunia kereta, gaya kartun 3D keluarga (±4,5 kepala), tanpa logo perusahaan. Kaki di titik asal, menghadap +Z.

```tsx
import {Pemeran} from '../kit3d/tokoh/pemeran';
<Pemeran siapa="ibu_pedagang" pose="melambai" expr="senang" frame={frame} position={[x, y, z]} rotationY={ry} />
```

- siapa: masinis, petugas_palang, ibu_pedagang, bapak_kampung, pekerja_kantoran, ojol, nenek, anak_sd, petani, teknisi_rel; dan orang biasa pemuda, gadis, bapak, ibu
- warna bebas untuk empat orang biasa: `<Warga hero={{pemeran: 'ibu', seragam: '#2f8a86', celana: '#333', hijab: '#d9558a'}} pose expr frame />` (`warga.tsx`, dipakai cerita);
  `helm="#2a5fa8"` memakaikan helm motor
- pose dan expr: POSES dan EXPRS di `../person.tsx`. `topi={false}` melepas topi (hijab tetap), `bawa={false}` mengosongkan tangan;
  barang bawaan hanya muncul di pose yang tangan kanannya bebas (BEBAS di `tokoh.tsx`).
- Pratinjau: komposisi `Tokoh`, props `{"lembar":"semua"}` atau `{"lembar":"badan|wajah|pose","siapa":"ojol"}` atau `{"lembar":"krl"}`.

`bentuk.ts` permukaan, `wajah.tsx` kepala/ekspresi/topi/rambut, `tokoh.tsx` badan dan pakaian, `pemeran.tsx` rupa tiap tokoh. Tokoh baru = satu entri di `PEMERAN`.
