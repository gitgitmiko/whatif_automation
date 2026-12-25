# Ruangan dalam Indonesia

Untuk adegan cerita di dalam ruangan. Dibuat dari foto; nama fiktif, tanpa merek, foto dinding bukan orang nyata. y = 0 lantai, titik asal di tengah.

```tsx
import {Ruang, diRuang, kameraRuang, tempatRuang} from '../../kit3d/ruang';
export const obrolan_di_krl = (s: ShotIn): ShotOut => {
  const k = kameraRuang('krl', 'wajah'), t = tempatRuang('krl', 'kanan2'), frame = Math.round(s.tl * 30);
  return {cam: [k.cam[0] + 0.15 * s.u, k.cam[1], k.cam[2]], at: k.at, fov: k.fov, dalam: true, benda: (
    <group>
      <Ruang jenis="krl" jalan={16 * s.tl} isi={{kanan1: 'ibu', kanan3: 'gadis'}} frame={frame} />
      <Warga hero={s.tokoh['Raka']} pose={t.pose} expr="senang" frame={frame} position={t.p} rotationY={t.ry} />
    </group>)};
};
```
- `dalam: true` pada ShotOut: hujan tidak jatuh di dalam ruangan. Ruangan berdiri jauh dari dunia kereta (`PANGGUNG`); `diRuang([x, y, z])` mengubah titik ruangan ke dunia.
- `kameraRuang(jenis, nama)` -> cam, at, fov yang cocok untuk gambar tegak; gerakkan sedikit dari sana. Kamera boleh di luar ruangan: dinding, lantai dan plafon hanya terlihat dari dalam (kusen, gorden dan rak tetap menghalangi).
- `tempatRuang(jenis, nama)` -> p (kaki), ry, pose. `isi` = figuran pada tempat bernama. Jangan mengisi tempat yang dilewati kamera.
- Kereta: `jalan` = meter yang sudah ditempuh (pemandangan lewat, pegangan berayun); berhenti = nilai tetap. KRL: `pintu` 0-1, `sisiPintu` 1 (+z) atau -1.
- `angkot`: `jalan` juga menjalankan jalan raya di luar. `pos_palang`: `palang` 0 (naik) - 1 (turun, lampu berkedip), `kereta` = x hidung kereta yang lewat ke arah +x (lewat depan jendela dari sekitar -10; kosong = tanpa kereta), `jenisKereta` dari KERETA_ID (default krl_205); jalan raya di x 4,9, rel di z 9,5 (kendaraan bisa ditaruh dengan `diRuang`; muka jalan y -0,25).
- `luar={false}` + `position`/`rotationY`: ruangan di dunia kereta, mis. KRL di peron (lantai 1,12 m di atas kepala rel). `lampu` 0-1.
- Pratinjau: komposisi `Ruang`, props `{"jenis":"krl","kamera":"lorong","isi":{"kanan1":"ibu"},"pintu":0.8}`.

| jenis | tempat | kamera |
|---|---|---|
| krl | kiri1-6 (z-), kanan1-6 (z+), prioritas1-2, berdiri1-4, pintu, pintu_dalam | lorong, bangku (kosongkan kiri1-3), wajah (kanan2), pintu |
| gerbong_ekonomi | 1A-10D (baris berhadapan: 5 dengan 6, dst.; A, D dekat jendela), lorong1-2 | lorong, hadapan (baris 5-6), wajah (5C), jendela |
| gerbong_eksekutif | 1A-14D (semua menghadap +x), lorong1-2 | lorong, depan, wajah (8C), jendela (8C, 8D) |
| ruang_tamu | sofa1-3, kursi_belakang1-2, kursi_kanan, pintu, tengah | lebar, sofa, pintu, dinding |
| dapur | kompor, wastafel, meja_kiri, makan1-2, tengah | lebar, kompor, meja, jendela |
| kamar | tepi_kasur, kursi_belajar, jendela, tengah, pintu | lebar, kasur, meja, jendela |
| ruang_kelas | guru, papan, meja_guru, maju, pintu, murid1-18 (1-6 paling depan) | belakang, murid, guru, dinding |
| ruang_tunggu | kursi1-16, loket1-2, antre1, petugas1-2, gerbang, mesin, masuk | lebar, loket, kursi, gerbang |
| kantor | petugas1-3, warga1-3, tunggu1-4, pintu | lebar, pelayanan, petugas, tunggu |
| angkot | kanan1-5 (z+), kiri1-3 (z-), bangku_kecil, supir, depan | lebar (kosongkan kiri1, kanan1), penumpang (kanan2-4; kosongkan bangku_kecil bila perlu), wajah (kanan3), supir, pintu |
| pos_palang | petugas (di meja palang), meja (telepon, buku dinas), berdiri, tengah, pintu | lebar, jendela, petugas (dari luar jendela), meja, dinding |
| puskesmas | petugas, daftar, tunggu1-4, dokter, pasien, pengantar, kasur (berbaring), timbangan, pintu | lebar, periksa, dokter, daftar, tunggu, kasur |

Acuan foto (Wikimedia Commons): krl: JRE EC205 inside.jpg, JRE-Series205-1000 Inside.jpg (tipe KRL seri 205); ekonomi: Serelo Ekonomi Class Interior.jpg; eksekutif: Interior Kereta Api Turangga (Retrofit).jpg, Interior Kereta Api Bangunkarta (Dipo Kereta SDT).jpg; ruang tunggu: Ruang tunggu dalam Stasiun Kebumen (2017).jpg, Ruang tunggu di stasiun Jember.jpg; ruang tamu: Ruang tamu di Raz Museum & Gallery Medan.jpg, Interior rumah tradisional Osing.jpg; dapur: Dapur.jpg; kamar: Kamar tidur Bung Hatta.jpg. Ruang kelas dan kantor kelurahan tanpa foto acuan yang pas. Pos palang: Mesin Pada Pos Pintu Perlintasan Kereta Api.jpg, Pos jaga.jpg, Perlintasan Kereta api. Sebidang Berpintu.Di Kebumen.Jawa Tengah.jpg; angkot: Angkot.jpg, Angkot Padang.jpg (susunan bangku 7-5); puskesmas: Bp gigi dr ian.jpg, Pelayanan kesehatan pada masyarakat.jpg, isi ruangan menurut Permenkes 75/2014.

`alat.ts` dinding, pola, benda dinding; `kereta.ts`, `rumah.ts`, `umum.ts`, `tambahan.ts` ruangannya; `luar.tsx` pemandangan di luar jendela; `index.tsx` katalog. Ruangan baru = satu fungsi Rakit dan satu entri di `RUANG`.
