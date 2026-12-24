# Kereta Indonesia

Model 3D kereta yang beroperasi di Indonesia, dibuat dari foto. Tanpa logo operator (channel tidak menyebut merek);
badan memakai nomor serinya. Pratinjau: `npx remotion still KeretaUnit o.png --props='{"nama":"cc206","sudut":"depan"}'`
(sudut: depan, samping, muka) dan komposisi `KeretaRangkaian` (`{"jenis":"argo"}`).

## Pakai

```tsx
import {KeretaIndonesia, UnitKereta, panjangKereta} from '../kit3d/kereta/armada';
<KeretaIndonesia jenis="krl_cli125" path={path1} front={front(t)} frame={frame} />   // pengganti <Train> di DuniaKereta
kereta={[{jalur: 1, front, len: panjangKereta('krl_cli125')}]}                       // panjang untuk palang & sinyal
<UnitKereta nama="cc206" spin={s / 0.46} frame={frame} />                            // satu unit, y = 0 di kepala rel, hidung ke +x
```
`n` = jumlah kereta/gerbong di belakang unit depan (KRL/MRT/LRT/Whoosh: gerbong tengah; ekornya otomatis). `lit` = lampu kabin dan sorot menyala.
Listrik (pantograf): krl_*, mrt, whoosh. LRT memakai rel ketiga. Lainnya diesel/uap, jadi jangan digambarkan butuh kabel listrik.

| jenis | kereta | unit (`nama`) | acuan foto (Wikimedia Commons, File:) |
|---|---|---|---|
| argo | jarak jauh eksekutif | cc206 + k1 | GECM20EMPCC2061317.jpg, Kereta_Penumpang_Eksekutif_Stainless_Steel.jpg |
| new_generation | ekonomi new generation | cc206_rnb + k3_newgen | ArgoSemeruRNB.jpg, KAI_new_generation_economy_class_passenger_coaches.jpg |
| ekonomi | jarak jauh ekonomi | cc203 + k3 | Pasundan0203Wumbo.jpg, CC_206_G20_livery.jpg (keretanya) |
| lokal | lokal, lokomotif merah-biru | cc201 + k3 | CC_201_83_46_Pulling_A_mutiara_Timur_Train.jpg |
| babaranjang | batu bara, Sumatera Selatan-Lampung | 2 cc205 + kkbw | C52119xC52110.JPG |
| peti_kemas | barang, peti kemas 40 kaki | cc206 + gd | (gerbong tanpa foto acuan) |
| bbm | ketel BBM | cc201 + ketel | (gerbong tanpa foto acuan) |
| krl_205 | KRL Jabodetabek eks Jepang | jr205 | JR_205-74_12sf_@_Gondangdia_(20230713)_(53329200846).jpg |
| krl_cli125 | KRL Jabodetabek buatan Tiongkok, 2025 | cli125 | CLI125-3000_duty_in_Cikarang_loop_line.jpg |
| krl_cli225 | KRL Jabodetabek buatan Madiun | cli225 | (Rev)INKA_JTREC_Electric_Multiple_Unit_ongoing_Trial-run.png |
| mrt | MRT Jakarta | mrt | MRTset3.jpg |
| lrt_jabodebek | LRT Jabodebek | lrt_jabodebek | LRT_Jabodebek_train_at_Halim_20240321.jpg |
| lrt_jakarta | LRT Jakarta | lrt_jakarta | Hyundai_Rotem_Jakarta_LRT,_Arriving_at_Boulevard_Utara.jpg |
| whoosh | kereta cepat Jakarta-Bandung | whoosh | KCIC400AF_at_Tegalluar_Station.jpg, KCIC400AF-CRRCfabrik10-2021.jpg |
| krdi | diesel lokal (corak Cut Meutia, Aceh) | krdi | KA_Cut_Meutia_New.jpg |
| krde | bandara/lokal Yogya-Solo | krde | Solo_Ekspres_2018.jpg |
| uap | uap wisata, Ambarawa | b51 + k3 | Lokomotif_B51_12.jpg |

Ukuran: CC203 14,13 m; CC206 15,85 m; CC205 17,68 m; KRL 20 m; LRT Jabodebek 17,1 m; panjang kereta Whoosh, LRT Jakarta, CC201, K1/K3, gerbong dan B51 perkiraan.
Lebar rel dunia 3D tetap 1,5 m (aslinya di Jawa dan Sumatera 1,067 m). Belum dibuat: LRT Palembang, KRL bandara EA203, CC202, CC300, D301, D52, E10.

Di cerita (`src/cerita`): kereta dipilih naskah lewat `kereta`, digambar `<Train>` dari `src/cerita/kereta.tsx`.
Menambah kereta: `badan.tsx` (loft penampang + kuas livery dalam meter), lalu daftarkan di `UNIT` dan `KERETA_ID`.
