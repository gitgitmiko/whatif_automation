import {V3} from '../../kit3d/core';
import {Hero3D, Pose} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {Jinjing, Kepul, P, Panggung, TETANGGA, Tumpah, YR, ZR, adegan, gito, kolom, wiryo} from './ember_padamkan_sampah';
import {Bangku} from './kardus_didorong_balik';
import {Badan, Diri, capai, tanganDi} from './kardus_keripik_gembung';
import {cl, mix, mixV, pose, sm} from './tikungan_rel_kampung';

// Pak Gito complains, Pak Wiryo only points, the kampung laughs.
// beat 1: Pak Gito from the front, pointing at his soaked heap, Pak Wiryo's back at the edge (he speaks); 2: over Pak
// Wiryo's shoulder along his arm, then over the fence to the shining rails; 3: the warung across the school, three
// neighbours laughing as he walks by with his bucket.

const TAMU: Hero3D[] = [TETANGGA[2], TETANGGA[0], TETANGGA[1]];
export const gito_protes_pagar = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'marah';
  if (beat === 2) {
    const d: Diri = {hero: wiryo(s), at: [-1.2, 0, 7.5], ry: 0.06, cermin: true}, angkat = sm((u + 0.12) / 0.3), H: V3 = [-1.47, mix(0.85, 1.3, angkat), 8.02], p = capai(d, pose('berdiri', tl, {pitch: 0.04}), 1, H);
    const k = sm((u - 0.42) / 0.42), cam = mixV([-1.72, 1.78, 6.2], [-1.95, 1.62, 9.7], k), at = mixV([-1.62, 1.28, 9], [-2.6, 0.05, ZR], k), x = mix(-5.2, 0.4, cl((u - 0.5) / 0.5));
    return adegan(cam, at, 46, (
      <>
        <Panggung tl={tl} tumpukan="basah" kosong={[[-9, 4, 8, 13.6]]} /><Badan d={d} p={p} expr="datar" tl={tl} nama="menunjuk" />
        {/* a glint running along the rails */}
        {k > 0.05 && <Kepul c="#fffbe0" b={[[x, 0.7, 1], [x + 0.15, 0.35, 1], [x + 0.5, 0.7, -1], [x + 0.65, 0.35, -1]].map(([gx, g, sisi]) => ({p: [gx, YR + 0.02, ZR - sisi * 0.75] as V3, s: g, o: k}))} />}
      </>
    ));
  }
  if (beat === 3) {
    const x = mix(12.1, 15.2, sm(u * 1.12)), d: Diri = {hero: wiryo(s), at: [x, 0.02, -28.9], ry: Math.PI / 2 + 0.05}, p0 = pose('berjalan', tl), p: Pose = {...p0, sh: [p0.sh[0], [0.04, 0.26]], el: [p0.el[0], -0.12]}, h = tanganDi(d, p, -1);
    return adegan([13.1 + 0.8 * u, 1.75, -25.4], [mix(12.95, 13.6, u), 0.66, -30.3], 42, (
      <>
        <Panggung tl={tl} /><group position={[13.35, 0, -30.55]}><Bangku L={2.5} /></group>
        {TAMU.map((hero, i) => {
          const dt: Diri = {hero, at: [12.62 + i * 0.73, 0, -30.5], ry: 0.12 * (1 - i) + 0.1}, g = Math.sin(tl * 11 + i * 2), q = pose('duduk', tl, {lean: -0.04 + 0.07 * g, pitch: -0.12 + 0.06 * g, yaw: cl((x - 12.6) / 2) * 0.5 - 0.2});
          const tunjuk = i !== 1, pq = tunjuk ? capai(dt, q, 1, [dt.at[0] + 0.28 + 0.2 * (x - 13) * 0.3, 1.02 + 0.03 * g, -30.02]) : capai(dt, q, 1, [dt.at[0] + 0.04, 1.0, -30.2]);
          return <Badan key={i} d={dt} p={pq} expr="senang" tl={tl + i * 0.7} nama={tunjuk ? 'menunjuk' : 'duduk'} />;
        })}
        <Badan d={d} p={p} expr="datar" tl={tl} nama="berjalan" /><Jinjing d={d} p={p} isi={0.85} ayun={0.1 * Math.sin(tl * 7.5)} /><Tumpah p={[h[0], h[1] - 0.18, h[2]]} tl={tl} n={9} mundur={[-0.5, 0, 0]} />
      </>
    ));
  }
  // his left arm jabs at the heap beside him while he talks
  const d: Diri = {hero: gito(s), at: [P[0] - 0.66, 0, P[2] - 0.5], ry: 0.06}, g = Math.sin(tl * 9), H: V3 = [P[0] - 0.17, 0.98 + 0.05 * g, P[2] - 0.12];
  const p = capai(d, pose('berdiri', tl, {lean: 0.06 + 0.02 * g, yaw: -0.1 + 0.08 * Math.sin(tl * 3), pitch: 0.02 + 0.03 * g}), 1, H);
  return adegan([P[0] - 0.56 + 0.1 * u, 1.45, P[2] + 2.55 - 0.3 * u], [P[0] - 0.56, 1.14, P[2] - 0.5], 42, (
    <>
      <Panggung tl={tl} tumpukan="basah" kosong={[[-1.5, 6, 8, 10]]} /><Kepul b={kolom([P[0] + 0.25, 0.3, P[2] - 0.1], tl, {n: 14, h: 2.2, r: 0.2, o: 0.4})} />
      <Badan d={d} p={p} expr={expr} tl={tl} nama="menunjuk" />
      <Badan d={{hero: wiryo(s), at: [P[0] - 0.97, 0, P[2] + 1.05], ry: Math.PI - 0.3}} p={pose('berdiri', tl)} expr="datar" tl={tl} />
    </>
  ));
};
