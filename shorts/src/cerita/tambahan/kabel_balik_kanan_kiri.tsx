import {ShotIn, ShotOut} from '../shots';
import {DEK, Krl, Tempat, WY, XS, ZP, adegan, salim} from './jembatan_kabel_zigzag';
import {Badan, Diri, capai} from './kardus_keripik_gembung';
import {mix, pose} from './tikungan_rel_kampung';

// The wire turns back at the next mast.
// beat 1: behind the bar on the roof, a mast goes by and right there the yellow point turns from the left to the right;
// 2: straight down on the roof, left and right past mast after mast; 3: wide from beside the line, the whole train
// sliding under the bridge, Pak Salim small on it, relieved.
export const kabel_balik_kanan_kiri = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    const p = 126 - 38 * u;
    return adegan([0, 13.2 - 0.8 * u, p], [0, 0, p - 0.15], 44, <><Tempat tl={tl} /><Krl p={p} tl={tl} panto={{titik: 2.1}} /></>, 16);
  }
  if (beat === 3) {
    const d: Diri = {hero: salim(s), at: [XS, DEK, 0.72], ry: -0.25}, n = Math.sin(tl * 2.6), p0 = pose('berdiri', tl, {lean: 0.05 - 0.04 * n, pitch: 0.12 - 0.1 * n});
    const p = capai(d, capai(d, p0, 1, [XS + 0.24, DEK + 1.06, ZP - 0.07]), -1, [XS - 0.24, DEK + 1.06, ZP - 0.07]);
    return adegan([-11.8 - 0.6 * u, 4.2 + 0.5 * u, 20 - 1.2 * u], [-0.6, 5.3, 2], 46, <><Tempat tl={tl} /><Krl p={mix(33, -12, u)} tl={tl} /><Badan d={d} p={p} expr="lega" tl={tl} /></>, 34);
  }
  const p = mix(73, 57.5, u);
  return adegan([-0.5 + 0.55 * u, WY + 0.62, p + 2.1], [-0.02, WY - 0.32, p], 44, <><Tempat tl={tl} /><Krl p={p} tl={tl} panto={{titik: 1.2}} dekat /></>, 14, {shake: 0.003});
};
