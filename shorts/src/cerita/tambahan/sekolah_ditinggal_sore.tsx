import {Box, V3} from '../../kit3d/core';
import {KENDARAAN, Kendaraan} from '../../kit3d/kendaraan';
import {Hero3D, Pose} from '../../kit3d/person';
import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {Api, Bara, Ember, Kepul, Panggung, Tumpukan, adegan, apiTumpukan, fr, gito, kolom, wiryo} from './ember_padamkan_sampah';
import {Badan, Diri, capai} from './kardus_keripik_gembung';
import {mix, pose, raih, sm} from './tikungan_rel_kampung';

// The school, left alone for an afternoon.
// beat 1: from across the street, Pak Wiryo cycling out of the gate and away to the right, his bucket left upside down
// by the gate; 2: behind the school, Pak Gito peeping round the wall's corner and grinning, a heap smouldering by it.

// a bicycle with its rider, a wire basket on the handlebar and a brown folder in it; kaki 0-1: a foot put down
const kayuh = (jarak: number): Pose => { const a = -jarak / 0.7, k = (q: number) => 0.28 * Math.sin(a + (q > 0 ? 0 : Math.PI)); return {sh: [[-0.72, 0.16], [-0.72, 0.16]], el: [-0.42, -0.42], hip: [-1.02 - k(1), -1.02 - k(-1)], knee: [1.05 + k(1) * 1.3, 1.05 + k(-1) * 1.3], lean: 0.46, pitch: -0.3, y: -0.14}; };
export const Bersepeda: React.FC<{hero: Hero3D; p: V3; ry: number; jarak: number; expr?: string; frame: number; kaki?: number; ubah?: Partial<Pose>}> = ({hero, p, ry, jarak, expr = 'biasa', frame, kaki = 0, ubah = {}}) => {
  const n = KENDARAAN.onthel.naik, q = kayuh(jarak);
  if (kaki > 0) { q.hip = [mix(q.hip[0], -0.62, kaki), mix(q.hip[1], -0.22, kaki)]; q.knee = [mix(q.knee[0], 0.85, kaki), mix(q.knee[1], 0.05, kaki)]; }
  // both hands on the grips
  const penuh: Pose = {...q, ...ubah}, pegang = raih(raih(penuh, 1, [0.277, 0.62, 0.43]), -1, [-0.277, 0.62, 0.43]);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <Kendaraan jenis="onthel" c="#1f6f5c" jarak={jarak} />
      <Warga hero={hero} pose="menyetir" sendi={pegang} expr={expr} frame={frame} bawa={false} position={[n.x, n.y, 0]} rotationY={Math.PI / 2} />
      <group position={[0.66, 0.84, 0]}>
        {[0, 0.07, 0.14, 0.21].map((y) => <group key={y} position={[0, y, 0]}>{[1, -1].map((k) => <group key={k}><Box p={[0, 0, k * (0.14 + y * 0.12)]} s={[0.24 + y * 0.2, 0.008, 0.008]} c="#c9ced2" m={0.5} shadow={false} /><Box p={[k * (0.12 + y * 0.1), 0, 0]} s={[0.008, 0.008, 0.28 + y * 0.24]} c="#c9ced2" m={0.5} shadow={false} /></group>)}</group>)}
        {[1, -1].flatMap((a) => [-0.12, -0.04, 0.04, 0.12].map((z) => <Box key={`${a}${z}`} p={[a * 0.13, 0.1, z]} s={[0.007, 0.22, 0.007]} c="#c9ced2" m={0.5} rot={[0, 0, -a * 0.1]} shadow={false} />))}
        {[1, -1].flatMap((a) => [-0.1, 0, 0.1].map((x) => <Box key={`s${a}${x}`} p={[x, 0.1, a * 0.153]} s={[0.007, 0.22, 0.007]} c="#c9ced2" m={0.5} rot={[a * 0.12, 0, 0]} shadow={false} />))}
        <Box p={[0, 0.19, 0]} s={[0.05, 0.34, 0.25]} c="#b07a3e" r={0.8} rot={[0, 0.1, -0.14]} /><Box p={[0.003, 0.21, 0]} s={[0.03, 0.34, 0.235]} c="#f4efe0" r={0.9} rot={[0, 0.1, -0.14]} /><Box p={[0.027, 0.22, 0]} s={[0.004, 0.08, 0.14]} c="#f4efe0" r={0.9} rot={[0, 0.1, -0.14]} />
      </group>
    </group>
  );
};

const A: V3 = [0.1, 0, -22.4], B: V3 = [-0.3, 0, -27.3], C: V3 = [-7.6, 0, -28];
export const sekolah_ditinggal_sore = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'biasa';
  if (beat === 2) {
    const k = sm((u + 0.05) / 0.35), senang = u > 0.34, X: V3 = [-10.95, 0, -0.05], d: Diri = {hero: gito(s), at: [mix(-12.85, -12.3, k), 0, -1.55], ry: 0.62};
    const p = capai(d, pose('berdiri', tl, {lean: 0.16 + 0.03 * Math.sin(tl * 9) * (senang ? 1 : 0), yaw: senang ? 0.05 : 0.45 * Math.sin(tl * 5), pitch: 0.02}), 1, [-11.84, 1.18, -0.97]);
    return adegan([-10.0 - 0.25 * u, 1.22, 2.0 - 0.35 * u], [-12.0, 0.96, -1.3], 50, (
      <>
        <Panggung tl={tl} tumpukan={false} /><Badan d={d} p={p} expr={senang ? expr : 'fokus'} tl={tl} />
        <Tumpukan p={X} s={0.72} /><Api di={apiTumpukan([X[0], -0.06, X[2]], 0.62, 7)} tl={tl} cahaya={[X[0], 0.6, X[2] + 0.3]} kuat={0.6} /><Bara p={X} tl={tl} n={8} r={0.3} h={0.9} />
        <Kepul b={kolom([X[0], 0.5, X[2]], tl, {h: 3, r: 0.24, o: 0.5, n: 18, c: [0.22, 0]})} />
      </>
    ));
  }
  const t = mix(0.12, 0.96, u), q = (i: 0 | 2) => (1 - t) ** 2 * A[i] + 2 * t * (1 - t) * B[i] + t * t * C[i], dx = 2 * (1 - t) * (B[0] - A[0]) + 2 * t * (C[0] - B[0]), dz = 2 * (1 - t) * (B[2] - A[2]) + 2 * t * (C[2] - B[2]);
  return adegan([-1.5 - 0.7 * u, 1.6, -31.9 + 0.3 * u], [-1.7 - 1.7 * u, 0.85, -24], 46, (
    <>
      <Panggung tl={tl} warung={false} /><Bersepeda hero={wiryo(s)} p={[q(0), 0.03, q(2)]} ry={Math.atan2(-dz, dx)} jarak={t * 11} expr={expr} frame={fr(s)} />
      <group position={[-2.55, 0.42, -22.5]} rotation={[Math.PI, 0.5, 0]}><group scale={1.2}><Ember gagang={1.9} /></group></group>
    </>
  ));
};
