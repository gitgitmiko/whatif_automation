import * as THREE from 'three';
import {Many, V3, rand} from '../../kit3d/core';
import {Selang} from '../../kit3d/kendaraan/bodi';
import {Hero3D} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {Inst, Kepul, KeretaTangki, LOK, Panggung, YR, ZR, adegan, fr, gito, gumpalan, kolom, wiryo} from './ember_padamkan_sampah';
import {Badan, Diri, capai, kepalaDi, tanganDi} from './kardus_keripik_gembung';
import {cl, mix, mixV, pose, sm} from './tikungan_rel_kampung';

// The tank train stops well short of the smoke.
// beat 1: a braked wheel of the locomotive, close, sparks and a slowing turn; 2: the tank wagons gliding towards and
// past the lens, slower and slower; 3: from the side and above, the nose standing still, clear track, then the smoke;
// 4: two men in vests hosing down the black grass, the locomotive at rest behind, then the two men at the fence sighing.

// sparks thrown back from under a wheel at p
const Percik: React.FC<{p: V3; tl: number; kuat: number; n?: number}> = ({p, tl, kuat, n = 46}) => {
  const up = new THREE.Vector3(0, 1, 0), m: THREE.Matrix4[] = [];
  for (let i = 0; i < n; i++) {
    const k = (tl * (2.2 + rand(i)) + rand(i + 50)) % 1, t = k * 0.36, vx = -(2.4 + rand(i + 9) * 3.6), vy = 0.5 + rand(i + 19) * 1.9, vz = (rand(i + 29) - 0.25) * 2, r = 0.0075 * kuat * (1 - k * 0.7);
    m.push(new THREE.Matrix4().compose(new THREE.Vector3(p[0] + vx * t, p[1] + vy * t - 4.9 * t * t, p[2] + vz * t), new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(vx, vy - 9.8 * t, vz).normalize()), new THREE.Vector3(r, r * 6, r)));
  }
  return kuat < 0.03 ? null : <><Inst m={m}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} /></Inst><pointLight position={[p[0] - 0.2, p[1] + 0.2, p[2] + 0.5]} intensity={2.2 * kuat} distance={2.5} color="#ffae50" /></>;
};
// water from a nozzle at a to the ground at b, without end
export const Semprot: React.FC<{a: V3; b: V3; tl: number; n?: number}> = ({a, b, tl, n = 190}) => {
  const T = 0.5, v: V3 = [(b[0] - a[0]) / T, (b[1] - a[1]) / T + 4.9 * T, (b[2] - a[2]) / T], up = new THREE.Vector3(0, 1, 0), m: THREE.Matrix4[] = [];
  for (let i = 0; i < n; i++) {
    const t = ((tl / T + i / n) % 1) * T, g = 0.03 + t * 0.55, r = 0.011 + 0.022 * rand(i + 4);
    m.push(new THREE.Matrix4().compose(new THREE.Vector3(a[0] + v[0] * t + (rand(i) - 0.5) * g, a[1] + v[1] * t - 4.9 * t * t + (rand(i + 1) - 0.5) * g * 0.7, a[2] + v[2] * t + (rand(i + 2) - 0.5) * g), new THREE.Quaternion().setFromUnitVectors(up, new THREE.Vector3(v[0], v[1] - 9.8 * t, v[2]).normalize()), new THREE.Vector3(r, r * 4.5, r)));
  }
  return <><Inst m={m}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#c9ecff" emissive="#7cc8f2" emissiveIntensity={0.5} roughness={0.05} transparent opacity={0.85} /></Inst><Kepul b={Array.from({length: 7}, (_, i) => { const k = (tl * 1.3 + i / 7) % 1; return {p: [b[0] + (rand(i) - 0.5) * 0.5, b[1] + 0.12 + 0.5 * k, b[2] + (rand(i + 5) - 0.5) * 0.5] as V3, s: 0.4 + 0.7 * k, o: 0.45 * (1 - k)}; })} /></>;
};
const PETUGAS: {hero: Hero3D; at: V3; ry: number; ke: V3}[] = [
  {hero: {pemeran: 'petugas_palang'}, at: [-1.9, 0, 11.2], ry: 1.1, ke: [0.7, 0.02, 12.7]}, {hero: {pemeran: 'teknisi_rel'}, at: [-3.6, 0, 12.5], ry: 1.2, ke: [-0.9, 0.02, 13.6]},
];
const Petugas: React.FC<{i: number; tl: number}> = ({i, tl}) => {
  const {hero, at, ry, ke} = PETUGAS[i], d: Diri = {hero, at, ry}, g = 0.12 * Math.sin(tl * 2.2 + i * 2), f: V3 = [Math.sin(ry), 0, Math.cos(ry)], k: V3 = [Math.cos(ry), 0, -Math.sin(ry)], di = (m: number, y: number, q = 0): V3 => [at[0] + f[0] * m + k[0] * q, y, at[2] + f[2] * m + k[2] * q];
  const p = capai(d, capai(d, pose('berdiri', tl, {lean: 0.1, hip: [-0.3, 0.16], knee: [0.3, 0.1], y: -0.04, pitch: 0.12}), 1, di(0.5, 1.06, 0.03)), -1, di(0.26, 0.98, -0.1)), a = tanganDi(d, p, 1), b = tanganDi(d, p, -1), ujung = di(0.82, 1.08, 0.03);
  return (
    <group>
      <Badan d={d} p={p} expr="fokus" tl={tl + i} nama="memegang" />
      <Selang p={[ujung, a, b, di(-0.12, 0.72, -0.3), di(-0.45, 0.1, -0.36), di(-1.2, 0.03, -0.5), [at[0] - 2.6, 0.03, 10.6], [at[0] - 4.5, 0.03, 9.2]]} r={0.026} c="#d8452e" m={0} />
      <Selang p={[mixV(ujung, a, 0.35), ujung]} r={0.034} c="#c9a13a" m={0.5} /><Semprot a={ujung} b={[ke[0] + g, ke[1], ke[2] + g * 2]} tl={tl + i * 0.2} />
    </group>
  );
};

export const kereta_tangki_berhenti = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'lega', frame = fr(s), k2 = (x: number) => 1 - (1 - cl(x)) ** 2;
  if (beat === 2) {
    const x0 = -62, h = x0 + 21 + 17 * k2(u * 0.9);
    return adegan([x0 + 0.5 * u, 1.75 + 0.2 * u, ZR + 4.3], [x0 - 9, 2.7, ZR + 0.5], 52, <><Panggung tl={tl} /><KeretaTangki hidung={h} n={9} frame={frame} goyang={0.022} /></>);
  }
  if (beat === 3) {
    const h = -14.5 - 11 * (1 - k2(u / 0.62)), c = h + 14.5;
    return adegan([-27.5 + 0.75 * c, 5.2, ZR + 13.2], [-11.4 + 0.75 * c, 2.0, ZR + 0.6], 52, (
      <><Panggung tl={tl} rebah={0.3} hangus /><KeretaTangki hidung={h} n={5} frame={frame} lit /><Kepul b={gumpalan([1.5, 0.8, 8.5], [18, 8, 23], tl, {n: 130, s: 5.2, o: 0.95, arus: [0.5, 0.35, 0.3]})} /></>
    ), {shake: u > 0.6 && u < 0.72 ? 0.025 : 0});
  }
  if (beat === 4) {
    const k = sm((u - 0.42) / 0.34), napas = Math.sin(cl((u - 0.5) / 0.4) * Math.PI), W: Diri = {hero: wiryo(s), at: [0.5, 0, 9.2], ry: 0.6}, G: Diri = {hero: gito(s), at: [1.28, 0, 9.1], ry: 0.45};
    const lega = (d: Diri, i: number) => { const q = pose('berdiri', tl, {pitch: -0.14 * napas + 0.06, lean: 0.07 - 0.1 * napas, yaw: 0.16 * (i ? -1 : 1)}); return capai(d, q, 1, [d.at[0] + 0.14, 1.12 - 0.03 * napas, d.at[2] + 0.19 + 0.03 * i]); }, pw = lega(W, 0), pg = lega(G, 1);
    const embus = (d: Diri, p: ReturnType<typeof pose>, i: number) => Array.from({length: 7}, (_, j) => { const q = cl((u - 0.62 - j * 0.02 - i * 0.05) / 0.26), a = kepalaDi(d, p), f = [Math.sin(d.ry), Math.cos(d.ry)]; return {p: [a[0] + f[0] * (0.2 + 0.5 * q), a[1] - 0.08 + 0.04 * Math.sin(j * 2) * q, a[2] + f[1] * (0.2 + 0.5 * q)] as V3, s: 0.05 + 0.24 * q, o: q > 0.15 && q < 1 ? 0.28 * (1 - q) : 0}; });
    return adegan(mixV([5.4, 1.85, 12.2], [2.75, 1.5, 12.0], k), mixV([-3, 0.5, 12.2], [0.92, 1.1, 9.1], k), mix(50, 44, k), (
      <>
        <Panggung tl={tl} hangus tumpukan="basah" kosong={[[-9, 9, 8, 13.6]]} /><KeretaTangki hidung={-14.5} n={5} frame={0} lit />
        {[0, 1].map((i) => <Petugas key={i} i={i} tl={tl} />)}<Badan d={W} p={pw} expr={expr} tl={tl} /><Badan d={G} p={pg} expr={expr} tl={tl + 1} />
        <Kepul b={[...[[1.8, 11.3], [4.6, 12.9], [0.2, 13]].flatMap(([x, z], i) => kolom([x, 0.1, z], tl + i, {n: 9, h: 2.4, r: 0.3, o: 0.3 * (1 - 0.6 * u)})), ...embus(W, pw, 0), ...embus(G, pg, 1)]} />
      </>
    ));
  }
  // beside the leading bogie, keeping up with it; its foremost axle sits 1.3 m behind the nose
  const h = -46 + 15 * k2(u * 0.92), v = 1 - u * 0.92, as = h - LOK / 2 + 4.1, putar = -h / 0.46;
  return adegan([as + 1.9 - 0.3 * u, YR + 0.5, ZR + 3.1 - 0.2 * u], [as + 0.55, YR + 0.55, ZR + 0.8], 46, (
    <>
      <Panggung tl={tl} /><KeretaTangki hidung={h} n={2} frame={frame} />
      {/* painted marks show the wheels turning; the brake blocks glow */}
      {[-1.65, 0, 1.65].map((a) => <group key={a} position={[as + a, YR + 0.46, ZR + 0.845]} rotation={[0, 0, putar]}>{[0, 1, 2, 3].map((j) => <mesh key={j} position={[Math.cos(j * 1.571) * 0.3, Math.sin(j * 1.571) * 0.3, 0]} rotation={[0, 0, j * 1.571]}><boxGeometry args={[0.2, 0.05, 0.02]} /><meshStandardMaterial color="#f3ead0" roughness={0.6} /></mesh>)}</group>)}
      <Many at={[-1.65, 0, 1.65].map((a) => ({p: [as + a + 0.5, YR + 0.5, ZR + 0.78] as V3}))}><boxGeometry args={[0.1, 0.36, 0.14]} /><meshStandardMaterial color="#b8452a" emissive="#ff4a14" emissiveIntensity={0.5 + 0.9 * v} /></Many>
      {[-1.65, 0, 1.65].map((a, i) => <Percik key={a} p={[as + a - 0.04, YR + 0.03, ZR + 0.82]} tl={tl + i * 0.31} kuat={Math.sqrt(Math.max(v, 0))} />)}
    </>
  ), {shake: 0.01 * v});
};
