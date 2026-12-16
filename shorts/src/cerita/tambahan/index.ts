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
};
