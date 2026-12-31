import {Many, V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Diri} from './kardus_keripik_gembung';
import {BagianBelakang, BagianDepan, Cangkul, L, O, PEMATANG, Panggung, XB, XF, fr, tarno} from './sawah_gerbong_copot';
import {mix, pose, sm} from './tikungan_rel_kampung';

// Pak Tarno runs for the kampung along the bund, away from the line.
// beat 1: low over the mud, the hoe falls flat and his feet turn and go; 2: a drone beside and above him, egrets flying
// up out of the rice; 3: in front of him at chest height, both arms waving, shouting.

const [A, B] = PEMATANG, PJ = Math.hypot(B[0] - A[0], B[2] - A[2]), DX = (B[0] - A[0]) / PJ, DZ = (B[2] - A[2]) / PJ, RY = Math.atan2(DX, DZ);
const diJalan = (d: number): V3 => [A[0] + DX * d, 0.2, A[2] + DZ * d];
// a rice-field egret: white, its wings beating
const Kuntul: React.FC<{p: V3; ry: number; f: number}> = ({p, ry, f}) => {
  const a = Math.sin(f) * 0.7;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <mesh scale={[0.09, 0.08, 0.24]}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#ffffff" roughness={0.8} /></mesh>
      <mesh position={[0, 0.1, 0.27]} rotation={[0.7, 0, 0]}><capsuleGeometry args={[0.025, 0.2, 4, 8]} /><meshStandardMaterial color="#ffffff" roughness={0.8} /></mesh>
      <mesh position={[0, 0.17, 0.42]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.018, 0.16, 8]} /><meshStandardMaterial color="#e8a02a" /></mesh>
      {[1, -1].map((k) => <group key={k} rotation={[0, 0, k * a]}><mesh position={[k * 0.3, 0.02, -0.02]} scale={[0.32, 0.015, 0.13]}><sphereGeometry args={[1, 14, 8]} /><meshStandardMaterial color="#ffffff" roughness={0.8} /></mesh></group>)}
    </group>
  );
};

export const lari_pematang = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, o = s.opsi, beat = o.beat ?? 1, frame = fr(s), hero = (o.tokoh && s.tokoh[o.tokoh]) || tarno(s);
  const kereta = <><BagianBelakang hidung={XB - 2 + 2 * sm(u)} frame={frame} /><BagianDepan ekor={XF - 2 + 2 * sm(u)} frame={frame} /></>;
  if (beat === 1) {
    const j = Math.min(u / 0.24, 1), pantul = u > 0.24 ? 0.1 * Math.abs(Math.sin((u - 0.24) * 26)) * Math.exp(-(u - 0.24) * 14) : 0, th = mix(0.25, 1.52, j * j) - pantul;
    const K: V3 = [18.95, 0.1, 25.4], a: V3 = [K[0] + Math.sin(th) * 1.25, K[1] + Math.cos(th) * 1.25, K[2] - 0.12 * Math.sin(th)];
    const putar = sm((u - 0.3) / 0.2), lari = Math.max(u - 0.46, 0) * s.T, d: Diri = {hero, at: [19.75 - 3.4 * lari, 0.05, 24.5 + 0.7 * lari], ry: mix(0.25, RY, putar)};
    const p = lari > 0 ? pose('lari', tl) : pose('berdiri', tl, {hip: [-0.5 * Math.sin(putar * Math.PI), 0.1], knee: [0.7 * Math.sin(putar * Math.PI), 0.1]});
    const ciprat = (u - 0.22) * s.T;
    return {cam: L([19.35 - 0.35 * u, 0.62 - 0.1 * u, 28.2 - 0.35 * u]), at: L([19.45 - 0.45 * u, 0.5, 25]), fov: 37, dalam: true,
      benda: (
        <group position={O}><Panggung />{kereta}<Badan d={d} p={p} expr="kaget" tl={tl} nama={lari > 0 ? 'lari' : 'berdiri'} /><Cangkul a={a} b={K} x={[0.1, 0, 1]} />
          {ciprat > 0 && ciprat < 0.7 && <Many at={Array.from({length: 34}, (_, i) => { const v = 1 + rand(i) * 1.6, c = rand(i + 8) * 6.28, q = 0.35 + rand(i + 20) * 0.6, k = 0.012 + rand(i + 31) * 0.022; return {p: [K[0] + rand(i + 40) * 1.1 + Math.cos(c) * q * ciprat, Math.max(0.07 + v * ciprat - 4.9 * ciprat * ciprat, 0.03), K[2] + Math.sin(c) * q * ciprat] as V3, s: [k, k, k] as V3}; })}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#5e4227" roughness={0.4} /></Many>}
        </group>
      )};
  }
  if (beat === 3) {
    const P = diJalan(24 + 4.6 * tl), d: Diri = {hero, at: P, ry: RY + 0.05}, w = Math.sin(tl * 13) * 0.28, p = pose('lari', tl, {sh: [[-0.35, 2.3 + w], [-0.35, 2.3 - w]], el: [-0.55 - w, -0.55 + w], lean: 0.1, pitch: -0.08});
    return {cam: L([P[0] + DX * (2.75 - 0.35 * u) + 0.06, 1.72, P[2] + DZ * 2.75 + 0.35]), at: L([P[0], 1.62, P[2] - 0.05]), fov: 43, dalam: true,
      benda: <group position={O}><Panggung />{kereta}<Badan d={d} p={p} expr={o.expr ?? 'takut'} tl={tl} nama="lari" /></group>};
  }
  const P = diJalan(7 + 4.8 * tl), d: Diri = {hero, at: P, ry: RY}, G = diJalan(12);
  return {cam: L([P[0] + 3.4 - 1.2 * u, 5.6 - 0.8 * u, P[2] + 7.4]), at: L([P[0] - 0.7, 1.5, P[2] - 1.5]), fov: 50, dalam: true,
    benda: (
      <group position={O}><Panggung />{kereta}<Badan d={d} p={pose('lari', tl)} expr="takut" tl={tl} nama="lari" />
        {Array.from({length: 9}, (_, i) => { const t = tl + 0.5 - rand(i) * 0.3; return <Kuntul key={i} f={tl * 17 + i * 1.7} ry={-1.9 - 0.5 * rand(i + 4)} p={[G[0] + (rand(i + 10) - 0.4) * 5 - t * (2.6 + rand(i)), 0.9 + t * (1.0 + rand(i + 3) * 0.7), G[2] - 1.6 - rand(i + 20) * 3.2 - t * 0.9]} />; })}
      </group>
    )};
};
