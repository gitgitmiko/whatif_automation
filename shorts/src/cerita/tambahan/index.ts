import type {ShotIn, ShotOut} from '../shots';

// Shots added night by night for tomorrow's story (shorts/bangun_shot.py): one file per shot in this folder, each
// registered here under its name. Existing entries and files are never edited. cerita.py reads these names.
export const TAMBAHAN: Record<string, (s: ShotIn) => ShotOut> = {
};
