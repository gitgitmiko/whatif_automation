import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {BATU, GerobakAsah, HB, HK, Krl, LB, LK, Pisau, Tempat, WY, adegan, cekung, salim} from './jembatan_kabel_zigzag';
import {Badan, Diri, Saringan, capai} from './kardus_keripik_gembung';
import {GEROBAK} from './tanya_teknisi_kaki_jembatan';
import {cl, mix, pose, sm} from './tikungan_rel_kampung';

// The whetstone on the cart.
// beat 1: level with the stone, its middle sunk like a shallow bowl; 2: the days before, in golden light: the knife
// always rubbed on that one spot, the stone thinning there; 3: rising from the stone, which turns into the carbon bar on
// a train's roof with the wire over it.
const B: V3 = [GEROBAK[0] + BATU[0], GEROBAK[1] + BATU[1], GEROBAK[2] + BATU[2]];
export const batu_asah_cekung = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    const g = 0.045 * Math.sin(tl * 8.5), aus = cekung(mix(0.15, 1, u)), y = B[1] + HB - aus(0) + 0.012, G: V3 = [B[0] + 0.025, y + 0.004, B[2] - 0.2 + g], d: Diri = {hero: salim(s), at: [B[0] + 0.12, GEROBAK[1], B[2] - 0.66], ry: 0};
    const p = capai(d, capai(d, pose('berdiri', tl, {lean: 0.3, pitch: 0.3}), -1, [G[0], G[1] + 0.012, G[2] - 0.01]), 1, [B[0] + 0.33, B[1] + 0.02, B[2] - 0.2]);
    const cam: V3 = [B[0] - 0.42 + 0.12 * u, B[1] + 0.4, B[2] + 0.78 - 0.06 * u], at: V3 = [B[0] + 0.01, B[1] + 0.15, B[2] - 0.05];
    return adegan(cam, at, 40, <><Tempat tl={tl} /><group position={GEROBAK}><GerobakAsah aus={aus} /></group><group position={G}><Pisau rebah={0.16} /></group><Badan d={d} p={p} expr="biasa" tl={tl} /><Saringan cam={cam} at={at} c="#ffa63d" o={0.2} /></>, 5);
  }
  if (beat === 3) {
    // the same picture before and after: on the roof everything is LK / LB times as large
    const q = LK / LB, k = sm(u), dari: V3 = [mix(0.1, 0.02, k), mix(0.16, 0.62, k), mix(0.98, 0.82, k)], lihat: V3 = [0, mix(0.1, 0.06, k), 0], kilat = Math.exp(-(((u - 0.45) / 0.07) ** 2));
    if (u < 0.45) {
      const cam: V3 = [B[0] + dari[0], B[1] + HB + dari[1], B[2] + dari[2]], at: V3 = [B[0], B[1] + lihat[1], B[2]];
      return adegan(cam, at, 42, <><Tempat tl={tl} /><group position={GEROBAK}><GerobakAsah /></group><Saringan cam={cam} at={at} c="#fff6e0" o={0.85 * kilat} /></>, 5);
    }
    const j = sm((u - 0.48) / 0.3), p = 76 - 3 * tl, y = WY - 0.02 - HK, cam: V3 = [dari[0] * q, y + HK + dari[1] * q, p + dari[2] * q], at: V3 = [0, y + lihat[1] * q, p];
    return adegan(cam, at, 42, <><Tempat tl={tl} lurus /><Krl p={p} tl={tl} lurus dekat panto={{batu: 1 - j, aus: (x) => cekung(1)(x / q) * 1.3 * (1 - j)}} /><Saringan cam={cam} at={at} c="#fff6e0" o={0.85 * cl(kilat)} /></>, 12);
  }
  return adegan([B[0] + 0.1 - 0.2 * u, B[1] + 0.135, B[2] + 1.34 - 0.14 * u], [B[0], B[1] + 0.13, B[2]], 37, <><Tempat tl={tl} /><group position={GEROBAK}><GerobakAsah /></group></>, 5);
};
