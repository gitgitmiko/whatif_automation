import {ShotIn, ShotOut} from '../shots';
import {Krl, Tempat, WY, adegan} from './jembatan_kabel_zigzag';
import {mix} from './tikungan_rel_kampung';

// Where the wire touches the bar on the train's roof.
// beat 1: on the roof looking ahead, the yellow point slides from the middle to the left; 2: looking the same
// way, close on the bar's left end, slowed down: it creeps towards the edge and still stops short of it. The wire never leaves the bar.
export const titik_sentuh_ke_pinggir = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    const p = mix(69.4, 66.35, 1 - (1 - u) ** 1.5);
    return adegan([-0.2 - 0.1 * u, WY + 0.42, p + 1.35 - 0.1 * u], [-0.5, WY - 0.14, p], 38, <><Tempat tl={tl} /><Krl p={p} tl={tl} panto={{titik: 1 + 0.12 * Math.sin(tl * 7), nyala: 0.3}} dekat /></>, 8, {shake: 0.0015});
  }
  const p = mix(73.5, 68.6, u);
  return adegan([0.28 - 0.2 * u, WY + 0.78, p + 2.75 - 0.35 * u], [-0.05, WY - 0.42, p], 42, <><Tempat tl={tl} /><Krl p={p} tl={tl} panto={{titik: 1.25 + 0.12 * Math.sin(tl * 7)}} dekat /></>, 14, {shake: 0.003});
};
