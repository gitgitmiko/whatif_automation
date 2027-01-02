import {ShotIn, ShotOut} from '../shots';
import {A, HK, KabelNyala, Krl, Tempat, WY, adegan, zz} from './jembatan_kabel_zigzag';
import {Serbuk} from './karbon_tergerus_parit';
import {mix, sm} from './tikungan_rel_kampung';

// The same bar under the zigzag wire.
// beat 1: a low drone over the line, the wire lighting up yellow from mast to mast; 2: on the roof, the wire sweeping
// over the carbon and back like a violin bow; 3: close from ahead, the bar a little thinner and level all along.
const rata = (k: number) => (x: number) => HK * 0.34 * k * (1 - sm((Math.abs(x) - A - 0.02) / 0.1));
export const karbon_rata_zigzag = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    const p = 128 - 31 * u;
    return adegan([0.62 - 0.35 * u, WY + 0.72, p + 1.75], [0, WY - 0.36, p], 46, <><Tempat tl={tl} /><Krl p={p} tl={tl} dekat panto={{aus: rata(0.3), nyala: 0.4, titik: 0.9}} /><KabelNyala z1={p - 40} z2={p + 1.2} r={0.035} /></>, 12, {shake: 0.003});
  }
  if (beat === 3) {
    const p = 126 - 24 * u;
    return adegan([0.34 - 0.5 * u, WY + 0.2, p - 1.75 + 0.1 * u], [0, WY - 0.28, p], 42, <><Tempat tl={tl} /><Krl p={p} tl={tl} dekat panto={{aus: rata(mix(0.35, 1, u)), nyala: 0.6}} /><Serbuk p={[zz(p), WY - 0.03, p]} tl={tl} n={30} kuat={0.6} /></>, 7);
  }
  const z = 32 + 5 * u;
  return adegan([1.15 - 0.9 * u, 8.6 + 0.8 * u, z], [0, WY - 0.3, z + 11], 54, <><Tempat tl={tl} /><KabelNyala z1={z + 0.5} z2={mix(z + 6, z + 95, sm(u * 1.15))} r={0.06} /></>, 30);
};
