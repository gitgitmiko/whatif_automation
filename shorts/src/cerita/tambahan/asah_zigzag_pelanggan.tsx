import {Box, V3} from '../../kit3d/core';
import {Pose} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {BATU, GerobakAsah, HB, Pisau, TR, Tempat, adegan, batang, cekung, pembuka, rina, salim} from './jembatan_kabel_zigzag';
import {Badan, Diri, capai, tanganDi} from './kardus_keripik_gembung';
import {dariLokal, hadap, mix, mixV, pose, sm} from './tikungan_rel_kampung';

// Pak Salim's pitch on the pavement in front of the kampung's houses, the bridge and the line's wire behind the fence.
// beat 1: over the cart's front, he grinds with a will; 2: from above, the knife wandering from one end of the stone to the other in a
// zigzag; 3: Bu Rina waiting with her shopping bag (she speaks); 4: he points up, the camera swings along his arm to
// the wire over the line: the story's opening picture again.
const C: V3 = [10.55, TR, 23.4], RY = 0.55, di = (l: V3): V3 => dariLokal(C, RY, l);
const SATU = 0.62;  // seconds from one end of the stone to the other
// where the edge rubs: x along the stone, to and fro across it
const jejak = (t: number): [number, number] => { const k = t / SATU, f = k - Math.floor(k), x = Math.floor(k) % 2 ? 1 - f : f; return [mix(-0.155, 0.155, x), 0.042 * (Math.abs(((k * 5) % 2) - 1) * 2 - 1)]; };
const Bangku: React.FC<{p: V3}> = ({p}) => <group position={p} rotation={[0, RY, 0]}><Box p={[0, 0.4, 0]} s={[0.36, 0.04, 0.28]} c="#c0392b" r={0.5} />{[-0.14, 0.14].flatMap((x) => [-0.1, 0.1].map((z) => <Box key={`${x}${z}`} p={[x, 0.19, z]} s={[0.035, 0.38, 0.035]} c="#9c2d22" />))}</group>;
const Asah: React.FC<{s: ShotIn; expr: string; tl: number; laju?: number; kepala?: Partial<Pose>}> = ({s, expr, tl, laju = 1, kepala}) => {
  const [x, z] = jejak(tl * laju), y = BATU[1] + HB + 0.012 - cekung(0.55)(x), G = di([x + 0.025, y + 0.004, z - 0.2]), d: Diri = {hero: salim(s), at: di([0.1, 0, -0.68]), ry: RY};
  const p0 = pose('duduk', tl, {lean: 0.24, pitch: 0.2, ...kepala}), p = capai(d, capai(d, p0, -1, di([x + 0.025, y + 0.016, z - 0.21])), 1, di([0.32, y - 0.04, -0.22]));
  return <><Badan d={d} p={p} expr={expr} tl={tl} nama="duduk" /><group position={G} rotation={[0, RY, 0]}><Pisau rebah={0.16} /></group></>;
};
const Lapak: React.FC<{tl: number}> = ({tl}) => <><Tempat tl={tl} /><group position={C} rotation={[0, RY, 0]}><GerobakAsah aus={cekung(0.55)} /></group><Bangku p={di([0.1, 0, -0.7])} /></>;
const Tas: React.FC = () => (
  <group>{[1, -1].map((z) => <mesh key={z} position={[0, -0.1, z * 0.05]}><torusGeometry args={[0.09, 0.008, 8, 24, Math.PI]} /><meshStandardMaterial color="#8a3fa0" /></mesh>)}
    <Box p={[0, -0.27, 0]} s={[0.34, 0.34, 0.14]} c="#c95fd0" r={0.7} />{[-0.1, 0, 0.1].map((x) => <Box key={x} p={[x, -0.27, 0]} s={[0.03, 0.342, 0.143]} c="#f2e4f4" shadow={false} />)}
    {[0, 1, 2].map((i) => <mesh key={i} position={[-0.09 + i * 0.07, -0.04, 0]} rotation={[0.1 * i, 0, 0.25 - i * 0.2]}><coneGeometry args={[0.03, 0.22, 10]} /><meshStandardMaterial color={i % 2 ? '#6fae45' : '#3f8a35'} roughness={0.9} /></mesh>)}</group>
);
const RP: V3 = [11.95, TR, 25.35];
const Rina: React.FC<{s: ShotIn; expr: string; tl: number; ry: number}> = ({s, expr, tl, ry}) => {
  const d: Diri = {hero: rina(s), at: RP, ry}, p = pose('berdiri', tl, {pitch: 0.03 + 0.03 * Math.sin(tl * 4), yaw: 0.07 * Math.sin(tl * 2.3), sh: [[-0.15, 0.16], [0, 0.12]], el: [-0.5, -0.15]}), h = tanganDi(d, p, 1);
  return <><Badan d={d} p={p} expr={expr} tl={tl} /><group position={[h[0], h[1] + 0.03, h[2]]} rotation={[0, ry + 0.5, 0]}><Tas /></group></>;
};
export const asah_zigzag_pelanggan = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'senang';
  if (beat === 2) {
    const N = 90, t = Array.from({length: N}, (_, i) => Math.max(tl - (i / 30) * 0.9 * 0.5, 0) * 0.8), y = BATU[1] + HB + 0.002;
    const titik = t.map((q): V3 => { const [x, z] = jejak(q); return [x, y - cekung(0.55)(x), z]; });
    return adegan(di([-0.16 + 0.1 * u, 1.62 - 0.08 * u, 0.44]), di([0.0, BATU[1] + 0.02, -0.11]), 36, (
      <><Lapak tl={tl} /><Asah s={s} expr={expr} tl={tl} laju={0.8} />
        <group position={C} rotation={[0, RY, 0]}>{titik.slice(1).map((b, i) => Math.hypot(b[0] - titik[i][0], b[2] - titik[i][2]) < 0.001 ? null : <mesh key={i} matrixAutoUpdate={false} matrix={batang(titik[i], b, 0.007, 0.002)}><boxGeometry args={[1, 1, 1]} /><meshBasicMaterial color="#ffd21f" toneMapped={false} /></mesh>)}</group></>
    ), 5);
  }
  if (beat === 3) {
    const cam: V3 = [11.02 + 0.12 * u, 1.5, 23.05 + 0.15 * u];
    return adegan(cam, [RP[0] - 0.02, 1.3, RP[2]], 36, <><Lapak tl={tl} /><Rina s={s} expr={expr} tl={tl} ry={hadap(cam[0] - RP[0], cam[2] - RP[2])} /></>, 8);
  }
  if (beat === 4) {
    const k = sm((u - 0.24) / 0.4), a = pembuka(u - 1, 24), c0: V3 = [12.35, 1.42, 26.0], a0: V3 = [10.15, 0.88, 22.9], d: Diri = {hero: salim(s), at: di([0.1, 0, -0.68]), ry: RY, cermin: true}, n = sm(u / 0.2);
    const sudut = (p: V3, q: V3) => Math.atan2(q[0] - p[0], q[2] - p[2]), s0 = sudut(c0, a0), s1 = sudut(a.cam, a.at), th = mix(s0, s1, k), cam: V3 = [mix(c0[0], a.cam[0], k), mix(c0[1], a.cam[1], sm(k * 1.35)), mix(c0[2], a.cam[2], k)];
    const e0 = (a0[1] - c0[1]) / Math.hypot(a0[0] - c0[0], a0[2] - c0[2]), e1 = (a.at[1] - a.cam[1]) / Math.hypot(a.at[0] - a.cam[0], a.at[2] - a.cam[2]), e = mix(e0, e1, k) + 0.3 * Math.sin(Math.PI * k) * (1 - k);
    const p = capai(d, pose('duduk', tl, {lean: -0.02, yaw: -0.15 * n, pitch: -0.1 * n}), 1, mixV(di([-0.3, 1.0, -0.3]), di([-0.62, 1.72, -0.62]), n));
    return adegan(cam, [cam[0] + Math.sin(th) * 6, cam[1] + e * 6, cam[2] + Math.cos(th) * 6], mix(40, 56, k), <><Lapak tl={tl} /><Badan d={d} p={p} expr={expr} tl={tl} nama="menunjuk" /></>, k > 0.3 ? 26 : 10);
  }
  return adegan(di([-0.42 + 0.14 * u, 1.62, 1.12 - 0.08 * u]), di([0, 0.86, -0.2]), 44, <><Lapak tl={tl} /><Asah s={s} expr={expr} tl={tl} laju={1.5} kepala={{pitch: 0.02, lean: 0.16}} /></>, 7);
};
