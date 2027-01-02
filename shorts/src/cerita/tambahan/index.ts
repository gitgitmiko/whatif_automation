import type {ShotIn, ShotOut} from '../shots';
import {lewat_peron} from './lewat_peron';
import {kereta_kedua} from './kereta_kedua';
import {seberang_macet} from './seberang_macet';
import {terjebak_di_rel} from './terjebak_di_rel';
import {pasir_di_rel} from './pasir_di_rel';
import {jendela_rumah_rel} from './jendela_rumah_rel';
import {semburan_pasir} from './semburan_pasir';
import {warung_layangan} from './warung_layangan';
import {layangan_di_kabel} from './layangan_di_kabel';
import {kereta_tertahan} from './kereta_tertahan';
import {gang_cor} from './gang_cor';
import {tumpukan_batu_rel} from './tumpukan_batu_rel';
import {ratmi_geleng} from './ratmi_geleng';
import {hujan_datang} from './hujan_datang';
import {gang_banjir} from './gang_banjir';
import {air_meresap} from './air_meresap';
import {kereta_barang_lewat} from './kereta_barang_lewat';
import {batu_penyangga} from './batu_penyangga';
import {ember_ditaruh} from './ember_ditaruh';
import {senja_rel} from './senja_rel';
import {jamu_gendong_gang} from './jamu_gendong_gang';
import {jalan_setapak_rel} from './jalan_setapak_rel';
import {jalan_memutar} from './jalan_memutar';
import {warung_ibu_ibu} from './warung_ibu_ibu';
import {rini_menarik_ke_rel} from './rini_menarik_ke_rel';
import {kaki_di_batu_rel} from './kaki_di_batu_rel';
import {kereta_menderu_setapak} from './kereta_menderu_setapak';
import {debu_dan_lega} from './debu_dan_lega';
import {mata_tertipu} from './mata_tertipu';
import {antre_memutar_bareng} from './antre_memutar_bareng';
import {papan_s35_belakang_rumah} from './papan_s35_belakang_rumah';
import {mesin_jahit_teeet} from './mesin_jahit_teeet';
import {tanya_tetangga} from './tanya_tetangga';
import {hitungan_kalender} from './hitungan_kalender';
import {teras_tikungan_bambu} from './teras_tikungan_bambu';
import {gerobak_cilok_headset} from './gerobak_cilok_headset';
import {klakson_tembus} from './klakson_tembus';
import {kereta_lewat_gerobak} from './kereta_lewat_gerobak';
import {papan_s35_dekat} from './papan_s35_dekat';
import {ratna_tenang} from './ratna_tenang';
import {pangkalan_ojek_stasiun} from './pangkalan_ojek_stasiun';
import {kereta_diam_sore} from './kereta_diam_sore';
import {catatan_nota} from './catatan_nota';
import {pagar_peron_intip} from './pagar_peron_intip';
import {tanda_datang} from './tanda_datang';
import {kereta_cepat_menerjang} from './kereta_cepat_menerjang';
import {kereta_lokal_berangkat} from './kereta_lokal_berangkat';
import {peta_rel_tunggal} from './peta_rel_tunggal';
import {stasiun_kecil_senja} from './stasiun_kecil_senja';
import {pangkalan_senyum} from './pangkalan_senyum';
import {tikungan_rel_kampung} from './tikungan_rel_kampung';
import {warung_tikungan_gosip} from './warung_tikungan_gosip';
import {waterpass_bidik} from './waterpass_bidik';
import {foto_lalu_bel} from './foto_lalu_bel';
import {warga_menonton_tikungan} from './warga_menonton_tikungan';
import {kereta_condong_tikungan} from './kereta_condong_tikungan';
import {kopi_jendela_kereta} from './kopi_jendela_kereta';
import {angkot_belok_tajam} from './angkot_belok_tajam';
import {rel_luar_tinggi} from './rel_luar_tinggi';
import {harjo_batal_lapor} from './harjo_batal_lapor';
import {nenek_tongkat_ujung_peron} from './nenek_tongkat_ujung_peron';
import {raka_nyeletuk_peron} from './raka_nyeletuk_peron';
import {lengkungan_peron_senja} from './lengkungan_peron_senja';
import {celah_menganga_pintu} from './celah_menganga_pintu';
import {sepatu_jatuh_celah} from './sepatu_jatuh_celah';
import {nenek_naik_pintu_lurus} from './nenek_naik_pintu_lurus';
import {penggaris_piring} from './penggaris_piring';
import {tepi_peron_mind_the_gap} from './tepi_peron_mind_the_gap';
import {sepatu_dijepit_petugas} from './sepatu_dijepit_petugas';
import {dua_langkah_ujung_peron} from './dua_langkah_ujung_peron';
import {kamar_kontrakan_jendela_rel} from './kamar_kontrakan_jendela_rel';
import {kereta_barang_malam_pelan} from './kereta_barang_malam_pelan';
import {gang_ke_stasiun_malam} from './gang_ke_stasiun_malam';
import {petugas_senter_gerbong} from './petugas_senter_gerbong';
import {obrolan_pagar_stasiun} from './obrolan_pagar_stasiun';
import {lampu_buntut_menyala} from './lampu_buntut_menyala';
import {hitung_gerbong_lengkap} from './hitung_gerbong_lengkap';
import {ganti_lampu_baterai} from './ganti_lampu_baterai';
import {kereta_berangkat_utuh} from './kereta_berangkat_utuh';
import {jendela_lampu_merah} from './jendela_lampu_merah';
import {udin_jendela_ekonomi} from './udin_jendela_ekonomi';
import {setir_angkot_kenangan} from './setir_angkot_kenangan';
import {jendela_percabangan_depan} from './jendela_percabangan_depan';
import {udin_berdiri_panik} from './udin_berdiri_panik';
import {kaki_injak_rem_lantai} from './kaki_injak_rem_lantai';
import {kereta_belok_cabang} from './kereta_belok_cabang';
import {udin_melongo} from './udin_melongo';
import {kabin_tanpa_setir} from './kabin_tanpa_setir';
import {wesel_digeser} from './wesel_digeser';
import {narti_ketawa_kursi} from './narti_ketawa_kursi';
import {motor_telur_diklakson} from './motor_telur_diklakson';
import {perlintasan_serong_atas} from './perlintasan_serong_atas';
import {antrean_ratu_belok} from './antrean_ratu_belok';
import {gerimis_menyalip_serong} from './gerimis_menyalip_serong';
import {ban_masuk_celah} from './ban_masuk_celah';
import {angkat_ban_bersama} from './angkat_ban_bersama';
import {bel_lalu_kereta_pagi} from './bel_lalu_kereta_pagi';
import {celah_rel_penjelas} from './celah_rel_penjelas';
import {dua_motor_belok} from './dua_motor_belok';
import {kardus_keripik_gembung} from './kardus_keripik_gembung';
import {ruang_tunggu_pemesan_curiga} from './ruang_tunggu_pemesan_curiga';
import {periksa_bungkus_keripik} from './periksa_bungkus_keripik';
import {kardus_didorong_balik} from './kardus_didorong_balik';
import {buka_bungkus_kres} from './buka_bungkus_kres';
import {papan_nama_angka_tinggi} from './papan_nama_angka_tinggi';
import {kereta_laut_ke_gunung} from './kereta_laut_ke_gunung';
import {udara_menekan_bungkus} from './udara_menekan_bungkus';
import {botol_kosong_di_kereta} from './botol_kosong_di_kereta';
import {botol_penyok_sendiri} from './botol_penyok_sendiri';
import {sawah_gerbong_copot} from './sawah_gerbong_copot';
import {nonton_film_gerbong} from './nonton_film_gerbong';
import {lari_pematang} from './lari_pematang';
import {jemuran_bubar} from './jemuran_bubar';
import {intip_pohon_pisang} from './intip_pohon_pisang';
import {petugas_tunjuk_selang} from './petugas_tunjuk_selang';
import {selang_dan_jepitan} from './selang_dan_jepitan';
import {rem_menjepit_roda} from './rem_menjepit_roda';
import {jemuran_berantakan} from './jemuran_berantakan';
import {warung_cerita_tarno} from './warung_cerita_tarno';
import {ember_padamkan_sampah} from './ember_padamkan_sampah';
import {gito_protes_pagar} from './gito_protes_pagar';
import {sekolah_ditinggal_sore} from './sekolah_ditinggal_sore';
import {api_merembet_ilalang} from './api_merembet_ilalang';
import {wiryo_pulang_telepon} from './wiryo_pulang_telepon';
import {kereta_menuju_asap} from './kereta_menuju_asap';
import {kereta_tangki_berhenti} from './kereta_tangki_berhenti';
import {asap_tirai_pandangan} from './asap_tirai_pandangan';
import {kabel_di_bawah_tanah} from './kabel_di_bawah_tanah';
import {gito_pinjam_ember} from './gito_pinjam_ember';
import {jembatan_kabel_zigzag} from './jembatan_kabel_zigzag';
import {krl_datang_lengan_atap} from './krl_datang_lengan_atap';
import {titik_sentuh_ke_pinggir} from './titik_sentuh_ke_pinggir';
import {cengkeram_pagar_jembatan} from './cengkeram_pagar_jembatan';
import {kabel_balik_kanan_kiri} from './kabel_balik_kanan_kiri';
import {tanya_teknisi_kaki_jembatan} from './tanya_teknisi_kaki_jembatan';
import {batu_asah_cekung} from './batu_asah_cekung';
import {karbon_tergerus_parit} from './karbon_tergerus_parit';
import {karbon_rata_zigzag} from './karbon_rata_zigzag';
import {asah_zigzag_pelanggan} from './asah_zigzag_pelanggan';

// Shots added night by night for tomorrow's story (shorts/bangun_shot.py): one file per shot in this folder, each
// registered here under its name. Existing entries and files are never edited. cerita.py reads these names.
export const TAMBAHAN: Record<string, (s: ShotIn) => ShotOut> = {
  lewat_peron: lewat_peron,
  kereta_kedua: kereta_kedua,
  seberang_macet: seberang_macet,
  terjebak_di_rel: terjebak_di_rel,
  pasir_di_rel: pasir_di_rel,
  jendela_rumah_rel: jendela_rumah_rel,
  semburan_pasir: semburan_pasir,
  warung_layangan: warung_layangan,
  layangan_di_kabel: layangan_di_kabel,
  kereta_tertahan: kereta_tertahan,
  gang_cor: gang_cor,
  tumpukan_batu_rel: tumpukan_batu_rel,
  ratmi_geleng: ratmi_geleng,
  hujan_datang: hujan_datang,
  gang_banjir: gang_banjir,
  air_meresap: air_meresap,
  kereta_barang_lewat: kereta_barang_lewat,
  batu_penyangga: batu_penyangga,
  ember_ditaruh: ember_ditaruh,
  senja_rel: senja_rel,
  jamu_gendong_gang: jamu_gendong_gang,
  jalan_setapak_rel: jalan_setapak_rel,
  jalan_memutar: jalan_memutar,
  warung_ibu_ibu: warung_ibu_ibu,
  rini_menarik_ke_rel: rini_menarik_ke_rel,
  kaki_di_batu_rel: kaki_di_batu_rel,
  kereta_menderu_setapak: kereta_menderu_setapak,
  debu_dan_lega: debu_dan_lega,
  mata_tertipu: mata_tertipu,
  antre_memutar_bareng: antre_memutar_bareng,
  papan_s35_belakang_rumah: papan_s35_belakang_rumah,
  mesin_jahit_teeet: mesin_jahit_teeet,
  tanya_tetangga: tanya_tetangga,
  hitungan_kalender: hitungan_kalender,
  teras_tikungan_bambu: teras_tikungan_bambu,
  gerobak_cilok_headset: gerobak_cilok_headset,
  klakson_tembus: klakson_tembus,
  kereta_lewat_gerobak: kereta_lewat_gerobak,
  papan_s35_dekat: papan_s35_dekat,
  ratna_tenang: ratna_tenang,
  pangkalan_ojek_stasiun: pangkalan_ojek_stasiun,
  kereta_diam_sore: kereta_diam_sore,
  catatan_nota: catatan_nota,
  pagar_peron_intip: pagar_peron_intip,
  tanda_datang: tanda_datang,
  kereta_cepat_menerjang: kereta_cepat_menerjang,
  kereta_lokal_berangkat: kereta_lokal_berangkat,
  peta_rel_tunggal: peta_rel_tunggal,
  stasiun_kecil_senja: stasiun_kecil_senja,
  pangkalan_senyum: pangkalan_senyum,
  tikungan_rel_kampung: tikungan_rel_kampung,
  warung_tikungan_gosip: warung_tikungan_gosip,
  waterpass_bidik: waterpass_bidik,
  foto_lalu_bel: foto_lalu_bel,
  warga_menonton_tikungan: warga_menonton_tikungan,
  kereta_condong_tikungan: kereta_condong_tikungan,
  kopi_jendela_kereta: kopi_jendela_kereta,
  angkot_belok_tajam: angkot_belok_tajam,
  rel_luar_tinggi: rel_luar_tinggi,
  harjo_batal_lapor: harjo_batal_lapor,
  nenek_tongkat_ujung_peron: nenek_tongkat_ujung_peron,
  raka_nyeletuk_peron: raka_nyeletuk_peron,
  lengkungan_peron_senja: lengkungan_peron_senja,
  celah_menganga_pintu: celah_menganga_pintu,
  sepatu_jatuh_celah: sepatu_jatuh_celah,
  nenek_naik_pintu_lurus: nenek_naik_pintu_lurus,
  penggaris_piring: penggaris_piring,
  tepi_peron_mind_the_gap: tepi_peron_mind_the_gap,
  sepatu_dijepit_petugas: sepatu_dijepit_petugas,
  dua_langkah_ujung_peron: dua_langkah_ujung_peron,
  kamar_kontrakan_jendela_rel: kamar_kontrakan_jendela_rel,
  kereta_barang_malam_pelan: kereta_barang_malam_pelan,
  gang_ke_stasiun_malam: gang_ke_stasiun_malam,
  petugas_senter_gerbong: petugas_senter_gerbong,
  obrolan_pagar_stasiun: obrolan_pagar_stasiun,
  lampu_buntut_menyala: lampu_buntut_menyala,
  hitung_gerbong_lengkap: hitung_gerbong_lengkap,
  ganti_lampu_baterai: ganti_lampu_baterai,
  kereta_berangkat_utuh: kereta_berangkat_utuh,
  jendela_lampu_merah: jendela_lampu_merah,
  udin_jendela_ekonomi: udin_jendela_ekonomi,
  setir_angkot_kenangan: setir_angkot_kenangan,
  jendela_percabangan_depan: jendela_percabangan_depan,
  udin_berdiri_panik: udin_berdiri_panik,
  kaki_injak_rem_lantai: kaki_injak_rem_lantai,
  kereta_belok_cabang: kereta_belok_cabang,
  udin_melongo: udin_melongo,
  kabin_tanpa_setir: kabin_tanpa_setir,
  wesel_digeser: wesel_digeser,
  narti_ketawa_kursi: narti_ketawa_kursi,
  motor_telur_diklakson: motor_telur_diklakson,
  perlintasan_serong_atas: perlintasan_serong_atas,
  antrean_ratu_belok: antrean_ratu_belok,
  gerimis_menyalip_serong: gerimis_menyalip_serong,
  ban_masuk_celah: ban_masuk_celah,
  angkat_ban_bersama: angkat_ban_bersama,
  bel_lalu_kereta_pagi: bel_lalu_kereta_pagi,
  celah_rel_penjelas: celah_rel_penjelas,
  dua_motor_belok: dua_motor_belok,
  kardus_keripik_gembung: kardus_keripik_gembung,
  ruang_tunggu_pemesan_curiga: ruang_tunggu_pemesan_curiga,
  periksa_bungkus_keripik: periksa_bungkus_keripik,
  kardus_didorong_balik: kardus_didorong_balik,
  buka_bungkus_kres: buka_bungkus_kres,
  papan_nama_angka_tinggi: papan_nama_angka_tinggi,
  kereta_laut_ke_gunung: kereta_laut_ke_gunung,
  udara_menekan_bungkus: udara_menekan_bungkus,
  botol_kosong_di_kereta: botol_kosong_di_kereta,
  botol_penyok_sendiri: botol_penyok_sendiri,
  sawah_gerbong_copot: sawah_gerbong_copot,
  nonton_film_gerbong: nonton_film_gerbong,
  lari_pematang: lari_pematang,
  jemuran_bubar: jemuran_bubar,
  intip_pohon_pisang: intip_pohon_pisang,
  petugas_tunjuk_selang: petugas_tunjuk_selang,
  selang_dan_jepitan: selang_dan_jepitan,
  rem_menjepit_roda: rem_menjepit_roda,
  jemuran_berantakan: jemuran_berantakan,
  warung_cerita_tarno: warung_cerita_tarno,
  ember_padamkan_sampah: ember_padamkan_sampah,
  gito_protes_pagar: gito_protes_pagar,
  sekolah_ditinggal_sore: sekolah_ditinggal_sore,
  api_merembet_ilalang: api_merembet_ilalang,
  wiryo_pulang_telepon: wiryo_pulang_telepon,
  kereta_menuju_asap: kereta_menuju_asap,
  kereta_tangki_berhenti: kereta_tangki_berhenti,
  asap_tirai_pandangan: asap_tirai_pandangan,
  kabel_di_bawah_tanah: kabel_di_bawah_tanah,
  gito_pinjam_ember: gito_pinjam_ember,
  jembatan_kabel_zigzag: jembatan_kabel_zigzag,
  krl_datang_lengan_atap: krl_datang_lengan_atap,
  titik_sentuh_ke_pinggir: titik_sentuh_ke_pinggir,
  cengkeram_pagar_jembatan: cengkeram_pagar_jembatan,
  kabel_balik_kanan_kiri: kabel_balik_kanan_kiri,
  tanya_teknisi_kaki_jembatan: tanya_teknisi_kaki_jembatan,
  batu_asah_cekung: batu_asah_cekung,
  karbon_tergerus_parit: karbon_tergerus_parit,
  karbon_rata_zigzag: karbon_rata_zigzag,
  asah_zigzag_pelanggan: asah_zigzag_pelanggan,
};
