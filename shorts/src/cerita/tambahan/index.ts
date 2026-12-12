import type {ShotIn, ShotOut} from '../shots';
import {lewat_peron} from './lewat_peron';
import {kereta_kedua} from './kereta_kedua';

// Shots added night by night for tomorrow's story (shorts/bangun_shot.py): one file per shot in this folder, each
// registered here under its name. Existing entries and files are never edited. cerita.py reads these names.
export const TAMBAHAN: Record<string, (s: ShotIn) => ShotOut> = {
  lewat_peron: lewat_peron,
  kereta_kedua: kereta_kedua,
};
