import {Composition, Still} from 'remotion';
import {Short, ShortProps} from './Short';
import {Banner, BannerKereta, Profile, ProfilKereta, Watermark, WatermarkKereta} from './Brand';
import {Pemandangan, PemandanganProps} from './worlds/Pemandangan';
import sample from './sample.json';
import {WESEL_DEFAULT, Wesel} from './mekanisme/Wesel';
import {Thumb} from './mekanisme/Thumb';
import {DuniaKeretaTur, TUR_FRAMES} from './mekanisme/DuniaKeretaTur';
import {ContohDunia} from './mekanisme/ContohDunia';
import {Cerita, CeritaKereta} from './cerita/CeritaKereta';
import masinisPasirContoh from './cerita/masinis_pasir-contoh.json';
import contohDunia from './mekanisme/contoh_dunia-contoh.json';
import {Kerucut} from './mekanisme/Kerucut';
import {Rem} from './mekanisme/Rem';
import {Pantograf} from './mekanisme/Pantograf';
import {Sambungan} from './mekanisme/Sambungan';
import {Sinyal} from './mekanisme/Sinyal';
import {Diesel} from './mekanisme/Diesel';
import {PintuKrl} from './mekanisme/PintuKrl';
import {PalangPerlintasan} from './mekanisme/PalangPerlintasan';
import {Deadman} from './mekanisme/Deadman';
import {BogieBelok} from './mekanisme/BogieBelok';
import {MejaPutar} from './mekanisme/MejaPutar';
import {RelGigi} from './mekanisme/RelGigi';
import {SinyalMekanik} from './mekanisme/SinyalMekanik';
import kerucutContoh from './mekanisme/kerucut-contoh.json';
import remContoh from './mekanisme/rem-contoh.json';
import pantografContoh from './mekanisme/pantograf-contoh.json';
import sambunganContoh from './mekanisme/sambungan-contoh.json';
import sinyalContoh from './mekanisme/sinyal-contoh.json';
import dieselContoh from './mekanisme/diesel-contoh.json';
import pintuKrlContoh from './mekanisme/pintu_krl-contoh.json';
import palangPerlintasanContoh from './mekanisme/palang_perlintasan-contoh.json';
import deadmanContoh from './mekanisme/deadman-contoh.json';
import bogieContoh from './mekanisme/bogie-contoh.json';
import mejaPutarContoh from './mekanisme/meja_putar-contoh.json';
import relGigiContoh from './mekanisme/rel_gigi-contoh.json';
import sinyalMekanikContoh from './mekanisme/sinyal_mekanik-contoh.json';
import {PasirLokomotif} from './mekanisme/PasirLokomotif';
import pasirLokomotifContoh from './mekanisme/pasir_lokomotif-contoh.json';
import {WeselPegas} from './mekanisme/WeselPegas';
import weselPegasContoh from './mekanisme/wesel_pegas-contoh.json';
import {KeretaGantungLepasPasang} from './mekanisme/KeretaGantungLepasPasang';
import keretaGantungLepasPasangContoh from './mekanisme/kereta_gantung_lepas_pasang-contoh.json';
import {BandulPemberatLaa} from './mekanisme/BandulPemberatLaa';
import bandulPemberatLaaContoh from './mekanisme/bandul_pemberat_laa-contoh.json';
import {KlipPenambatRel} from './mekanisme/KlipPenambatRel';
import klipPenambatRelContoh from './mekanisme/klip_penambat_rel-contoh.json';
import {JarumWeselRelPaksa} from './mekanisme/JarumWeselRelPaksa';
import jarumWeselRelPaksaContoh from './mekanisme/jarum_wesel_rel_paksa-contoh.json';
import {MesinWesel} from './mekanisme/MesinWesel';
import mesinWeselContoh from './mekanisme/mesin_penggerak_wesel-contoh.json';
import {PengubahLebarRel} from './mekanisme/PengubahLebarRel';
import pengubahLebarRelContoh from './mekanisme/pengubah_lebar_rel-contoh.json';
import {RemTanganGerbong} from './mekanisme/RemTanganGerbong';
import remTanganGerbongContoh from './mekanisme/rem_tangan_gerbong-contoh.json';
import {PembalikGerbong} from './mekanisme/PembalikGerbong';
import pembalikGerbongContoh from './mekanisme/pembalik_gerbong_rotary_dumper-contoh.json';
import {AndaiKrlDitarikKerbau} from './mekanisme/AndaiKrlDitarikKerbau';
import andaiKrlDitarikKerbauContoh from './mekanisme/krl_ditarik_kerbau-contoh.json';
import {GerbongKrlDiisiAir} from './mekanisme/GerbongKrlDiisiAir';
import gerbongKrlDiisiAirContoh from './mekanisme/gerbong_krl_diisi_air-contoh.json';
import {AndaiGerbongBalon} from './mekanisme/AndaiGerbongBalon';
import andaiGerbongBalonContoh from './mekanisme/gerbong_krl_diangkat_balon-contoh.json';
import {AndaiKrlRelMiring} from './mekanisme/AndaiKrlRelMiring';
import andaiKrlRelMiringContoh from './mekanisme/krl_rel_dimiringkan-contoh.json';
import {AndaiKrlLayarAngin} from './mekanisme/AndaiKrlLayarAngin';
import andaiKrlLayarAnginContoh from './mekanisme/krl_ditiup_layar_angin-contoh.json';
import {TarikTambangLokomotif} from './mekanisme/TarikTambangLokomotif';
import tarikTambangLokomotifContoh from './mekanisme/tarik_tambang_lokomotif-contoh.json';
import {KrlLoopSetinggiMonas} from './mekanisme/KrlLoopSetinggiMonas';
import krlLoopSetinggiMonasContoh from './mekanisme/krl_loop_setinggi_monas-contoh.json';
import {AndaiGerbongDigantungRambut} from './mekanisme/AndaiGerbongDigantungRambut';
import gerbongKrlDigantungRambutContoh from './mekanisme/gerbong_krl_digantung_rambut-contoh.json';
import {AndaiKeretaSatuRel} from './mekanisme/AndaiKeretaSatuRel';
import keretaSatuRelGiroskopContoh from './mekanisme/kereta_satu_rel_giroskop-contoh.json';
import {AndaiKrlPutarBalik} from './mekanisme/AndaiKrlPutarBalik';
import krlPutarBalikContoh from './mekanisme/krl_putar_balik-contoh.json';
import {KrlRodaKotak} from './mekanisme/KrlRodaKotak';
import krlRodaKotakContoh from './mekanisme/krl_roda_kotak-contoh.json';
import type {Naskah} from './mekanisme/dunia';
import {EffectSheet, PersonSheet, PropSheet} from './kit3d/sheets';
import {SudutTokoh, TokohSheet} from './kit3d/tokoh/sheet';
import {KendaraanSheet, KendaraanSheetProps} from './kit3d/kendaraan/sheet';
import {WarungSheet, WarungSheetProps} from './kit3d/warung/sheet';
import {BangunanSheet, BangunanSheetProps} from './kit3d/bangunan/sheet';
import {RuangSheet, RuangSheetProps} from './kit3d/ruang/sheet';
import {KeretaRangkaianSheet, KeretaUnitSheet, UnitProps} from './kit3d/kereta/sheet';

export const Root: React.FC = () => (
  <>
    <Composition
      id="Short"
      component={Short}
      durationInFrames={300}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={sample as unknown as ShortProps}
      calculateMetadata={({props}) => ({durationInFrames: props.frames, fps: props.fps})}
    />
    <Still id="Profile" component={Profile} width={800} height={800} />
    <Still id="Banner" component={Banner} width={2560} height={1440} />
    <Still id="PersonSheet" component={PersonSheet} width={1080} height={1920} />
    <Still id="PropSheet" component={PropSheet} width={1080} height={1920} />
    <Still id="EffectSheet" component={EffectSheet} width={1080} height={1920} />
    <Composition id="Tokoh" component={TokohSheet} durationInFrames={120} fps={30} width={1600} height={1000} defaultProps={{lembar: 'semua'} as SudutTokoh} />
    <Composition id="Ruang" component={RuangSheet} durationInFrames={60} fps={30} width={720} height={1280} defaultProps={{jenis: 'krl'} as RuangSheetProps} />
    <Composition id="Bangunan" component={BangunanSheet} durationInFrames={30} fps={30} width={1000} height={1000} defaultProps={{jenis: 'joglo'} as BangunanSheetProps} />
    <Composition id="Warung" component={WarungSheet} durationInFrames={120} fps={30} width={1000} height={1000} defaultProps={{jenis: 'warkop'} as WarungSheetProps} />
    <Composition id="Kendaraan" component={KendaraanSheet} durationInFrames={120} fps={30} width={1280} height={800} defaultProps={{jenis: 'mpv'} as KendaraanSheetProps} />
    <Still id="KeretaUnit" component={KeretaUnitSheet} width={1280} height={720} defaultProps={{nama: 'cc206', sudut: 'depan'} as UnitProps} />
    <Composition id="KeretaRangkaian" component={KeretaRangkaianSheet} durationInFrames={180} fps={30} width={1080} height={1920} defaultProps={{jenis: 'argo' as const}} />
    <Still id="Watermark" component={Watermark} width={150} height={150} />
    {/* the shared railway world (station, crossing and traffic, fields, sea, kampung, offices): a flyover to check it */}
    {/* the template every new set in DuniaKereta copies (bangun_aset.py points the nightly agent at it); not a catalog set */}
    <Composition id="ContohDunia" component={ContohDunia} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={contohDunia as unknown as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="DuniaKeretaTur" component={DuniaKeretaTur} durationInFrames={TUR_FRAMES} fps={30} width={1080} height={1920} />
    <Still id="Thumb" component={Thumb} width={1080} height={1920} defaultProps={{src: '', text: 'TANPA SETIR?!'}} />
    {/* the train channel ("Andai Kereta") */}
    <Still id="ProfilKereta" component={ProfilKereta} width={800} height={800} />
    <Still id="BannerKereta" component={BannerKereta} width={2560} height={1440} />
    <Still id="WatermarkKereta" component={WatermarkKereta} width={150} height={150} />
    {/* "how it works" format: a railway switch, script and voice as props (shorts/mekanisme.py) */}
    <Composition id="Wesel" component={Wesel} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={WESEL_DEFAULT}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="Kerucut" component={Kerucut} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={kerucutContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="Rem" component={Rem} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={remContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="Pantograf" component={Pantograf} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={pantografContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="Sambungan" component={Sambungan} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={sambunganContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="Sinyal" component={Sinyal} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={sinyalContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="Diesel" component={Diesel} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={dieselContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="PintuKrl" component={PintuKrl} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={pintuKrlContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="PalangPerlintasan" component={PalangPerlintasan} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={palangPerlintasanContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="Deadman" component={Deadman} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={deadmanContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="BogieBelok" component={BogieBelok} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={bogieContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="MejaPutar" component={MejaPutar} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={mejaPutarContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="RelGigi" component={RelGigi} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={relGigiContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="SinyalMekanik" component={SinyalMekanik} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={sinyalMekanikContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="CeritaKereta" component={CeritaKereta} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={masinisPasirContoh as Cerita}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="PasirLokomotif" component={PasirLokomotif} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={pasirLokomotifContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="WeselPegas" component={WeselPegas} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={weselPegasContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="KeretaGantungLepasPasang" component={KeretaGantungLepasPasang} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={keretaGantungLepasPasangContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="BandulPemberatLaa" component={BandulPemberatLaa} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={bandulPemberatLaaContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="KlipPenambatRel" component={KlipPenambatRel} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={klipPenambatRelContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="JarumWeselRelPaksa" component={JarumWeselRelPaksa} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={jarumWeselRelPaksaContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="MesinWesel" component={MesinWesel} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={mesinWeselContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="PengubahLebarRel" component={PengubahLebarRel} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={pengubahLebarRelContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="RemTanganGerbong" component={RemTanganGerbong} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={remTanganGerbongContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="PembalikGerbong" component={PembalikGerbong} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={pembalikGerbongContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="AndaiKrlDitarikKerbau" component={AndaiKrlDitarikKerbau} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={andaiKrlDitarikKerbauContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="GerbongKrlDiisiAir" component={GerbongKrlDiisiAir} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={gerbongKrlDiisiAirContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="AndaiGerbongBalon" component={AndaiGerbongBalon} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={andaiGerbongBalonContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="AndaiKrlRelMiring" component={AndaiKrlRelMiring} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={andaiKrlRelMiringContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="AndaiKrlLayarAngin" component={AndaiKrlLayarAngin} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={andaiKrlLayarAnginContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="TarikTambangLokomotif" component={TarikTambangLokomotif} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={tarikTambangLokomotifContoh as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="KrlLoopSetinggiMonas" component={KrlLoopSetinggiMonas} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={krlLoopSetinggiMonasContoh as unknown as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="AndaiGerbongDigantungRambut" component={AndaiGerbongDigantungRambut} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={gerbongKrlDigantungRambutContoh as unknown as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="AndaiKeretaSatuRel" component={AndaiKeretaSatuRel} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={keretaSatuRelGiroskopContoh as unknown as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="AndaiKrlPutarBalik" component={AndaiKrlPutarBalik} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={krlPutarBalikContoh as unknown as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    <Composition id="KrlRodaKotak" component={KrlRodaKotak} durationInFrames={300} fps={30} width={1080} height={1920} defaultProps={krlRodaKotakContoh as unknown as Naskah}
      calculateMetadata={({props}) => ({durationInFrames: Math.round(props.length * 30)})} />
    {/* one clean 3D shot of a world, any size (--width/--height): channel art backgrounds, thumbnails */}
    <Composition id="Pemandangan" component={Pemandangan} durationInFrames={240} fps={30} width={1080} height={1920}
      defaultProps={{world: 'rel', shot: 'lebar', latar: 'jembatan', opsi: {kereta: 'cepat', gerak: 'melaju', suasana: 'senja'}} as PemandanganProps} />
  </>
);
