import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {BATU, GerobakAsah, HB, TR, Tempat, adegan, anakTangga, dodi, salim} from './jembatan_kabel_zigzag';
import {Badan, Diri, capai, kepalaDi} from './kardus_keripik_gembung';
import {hadap, mix, pose, sm} from './tikungan_rel_kampung';

// At the foot of the bridge's stairs, on the pavement outside the line's fence, Pak Salim's cart parked there.
// beat 1: low, he hurries down the last steps to Dodi the track technician; 2: over the cart, Dodi at its end
// smiles and points a straight arm down at the stone; 3: Dodi half length (he speaks), his open hand towards the stone; 4: from the cart's top looking up,
// Pak Salim's puzzled face bending down.
export const GEROBAK: V3 = [10.95, TR, 16.1];
export const Gerobak: React.FC = () => <group position={GEROBAK}><GerobakAsah /></group>;
const DP: V3 = [10.35, TR, 14.25];
export const tanya_teknisi_kaki_jembatan = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, o = s.opsi, S = s.tokoh[o.kiri] ?? salim(s), T = s.tokoh[o.kanan] ?? dodi(s), es = o.expr_kiri ?? 'kaget', et = o.expr_kanan ?? 'senang';
  const batu: V3 = [GEROBAK[0] + BATU[0], GEROBAK[1] + BATU[1] + HB, GEROBAK[2] + BATU[2]];
  if (beat === 2) {
    const k = sm(u / 0.35), dt: Diri = {hero: T, at: [11.72, TR, 15.3], ry: -0.5, cermin: true}, ds: Diri = {hero: S, at: [10.62, TR, 14.75], ry: 0.25};
    const pt = capai(dt, pose('berdiri', tl, {yaw: 0.1, pitch: 0.2 * k, lean: 0.14 * k}), 1, [mix(11.5, 11.26, k), mix(0.95, 1.1, k), mix(15.5, 15.66, k)]);   // a straight arm on the line from shoulder to stone
    return adegan([11.06 + 0.12 * u, 1.75, 18.8 - 0.15 * u], [11.27, 1.27, 15.4], 46, <><Tempat tl={tl} /><Gerobak /><Badan d={dt} p={pt} expr={et} tl={tl} nama="menunjuk" /><Badan d={ds} p={pose('berdiri', tl, {yaw: mix(0.6, 0.1, k), pitch: 0.3 * k})} expr={es} tl={tl} /></>, 9);
  }
  if (beat === 3) {
    const k = sm(u / 0.3), dt: Diri = {hero: T, at: DP, ry: 0.08}, g = 0.02 * Math.sin(tl * 5), p0 = pose('berdiri', tl, {yaw: 0.06 * Math.sin(tl * 2), pitch: 0.04 + 0.03 * Math.sin(tl * 4), lean: 0.05});
    return adegan([10.2 + 0.14 * u, 1.5, 16.55 - 0.12 * u], [10.47, 1.33, 14.25], 40, <><Tempat tl={tl} /><Badan d={dt} p={capai(dt, p0, 1, [mix(10.6, 10.64, k), mix(1.0, 1.27, k) + g, mix(14.4, 14.66, k)])} expr={et} tl={tl} /></>, 8);
  }
  if (beat === 4) {
    const k = sm(u / 0.75), ds: Diri = {hero: S, at: [GEROBAK[0], TR, GEROBAK[2] - 0.62], ry: 0}, p0 = pose('berdiri', tl, {lean: mix(0.12, 0.5, k), pitch: mix(0.05, 0.3, k), yaw: 0.12 * Math.sin(tl * 2)}), p = capai(ds, capai(ds, p0, 1, [GEROBAK[0] + 0.33, TR + 0.72, GEROBAK[2] - 0.24]), -1, [GEROBAK[0] - 0.33, TR + 0.72, GEROBAK[2] - 0.24]), h = kepalaDi(ds, p);
    return adegan([GEROBAK[0] + 0.1 - 0.12 * u, batu[1] + 0.07, GEROBAK[2] + 0.62], [GEROBAK[0], mix(1.34, 1.24, k), h[2]], 52, <><Tempat tl={tl} /><Gerobak /><Badan d={ds} p={p} expr={es} tl={tl} /></>, 6);
  }
  const k = sm(Math.min(u * 1.15, 1)), n = mix(26, 35.9, k), q = anakTangga(Math.min(Math.floor(n), 34)), q2 = anakTangga(Math.min(Math.ceil(n), 36)), f = n - Math.floor(n), turun = n < 35;
  const at: V3 = [8.95, turun ? mix(q[1], q2[1], sm(f)) : TR, anakTangga(0)[2] + 0.29 * n + 0.05], ds: Diri = {hero: S, at, ry: 0.25}, dt: Diri = {hero: T, at: DP, ry: hadap(8.95 - DP[0], 12 - DP[2])};
  return adegan([9.35 + 0.15 * u, 0.85, 18.0 - 0.3 * u], [9.5, 1.15 - 0.4 * k, 12.6], 46, <><Tempat tl={tl} /><Gerobak /><Badan d={ds} p={pose('berjalan', tl * 1.5, {lean: 0.08})} expr={es} tl={tl} nama="berjalan" /><Badan d={dt} p={pose('berdiri', tl, {yaw: 0.1})} expr={et} tl={tl} /></>, 12);
};
