import {useMemo} from 'react';
import * as THREE from 'three';
import {Many, V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {MOTOR_FAJAR, MOTOR_YATI, Motoris, Panggung, RY_REL, WARUNG_P, W, fajar, rel, yati} from './perlintasan_serong_atas';
import {mix, sm} from './tikungan_rel_kampung';

// The same crossing in a morning drizzle: grey sky, wet asphalt, the gate up and the line empty.
// beat 1: under the bamboo warung's eave, drops falling off its edge, the crossing beyond; 2: gliding a hand's breadth
// over the wet, shining rail, drops bursting on the steel; 3: from the roadside, Fajar swings out from behind Bu Yati
// and passes her on the right, she starts; 4: a drone over Fajar, still pointing along the road, almost along the rails.

// water bursting where drops land: a ring that opens and a few beads thrown up. where(i): the i-th drop's place
export const Percik: React.FC<{n: number; tl: number; di: (i: number, ke: number) => V3; skala?: number}> = ({n, tl, di, skala = 1}) => (
  <>{Array.from({length: n}, (_, i) => {
    const f = tl * 2.4 + rand(i + 3) * 7, ke = Math.floor(f), k = f - ke, p = di(i, ke);
    if (k > 0.75) return null;
    const q = k / 0.75;
    return (
      <group key={i} position={p} scale={skala}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}><ringGeometry args={[0.012 + 0.05 * q, 0.017 + 0.054 * q, 20]} /><meshBasicMaterial color="#f2f8ff" transparent opacity={0.75 * (1 - q)} depthWrite={false} side={THREE.DoubleSide} /></mesh>
        {[0, 1, 2, 3, 4].map((j) => { const a = j * 1.26 + i, v = 0.05 + rand(i * 5 + j) * 0.04; return <mesh key={j} position={[Math.cos(a) * v * q, 0.3 * q * (1 - q) * (0.7 + rand(i + j) * 0.6), Math.sin(a) * v * q]}><sphereGeometry args={[0.0055, 6, 5]} /><meshBasicMaterial color="#f4faff" transparent opacity={0.9} /></mesh>; })}
      </group>
    );
  })}</>
);
// drops hanging from and falling off the warung's front eave (its own frame: y0 the edge's height, z its distance)
const Tetes: React.FC<{tl: number; y0: number; z: number; L: number}> = ({tl, y0, z, L}) => {
  const n = 46, at = useMemo(() => Array.from({length: n}, (_, i) => ({p: [((i + 0.5) / n - 0.5) * L, 0, 0] as V3})), [L]);
  const kini = at.map(({p}, i) => { const f = tl * 1.25 + rand(i + 9), k = f - Math.floor(f), jatuh = Math.max(k - 0.35, 0) / 0.65, y = y0 - 4.9 * (jatuh * 0.8) ** 2 * 1.05; return {p: [p[0] + (rand(i) - 0.5) * 0.05, Math.max(y, 0.02), z] as V3, s: [0.007, jatuh ? 0.035 : 0.01 + 0.012 * k, 0.007] as V3}; });
  return <group><Many at={kini}><sphereGeometry args={[1, 8, 8]} /><meshStandardMaterial color="#e6f1fa" roughness={0.05} metalness={0.2} transparent opacity={0.85} emissive="#c9dcec" emissiveIntensity={0.35} /></Many>
    <Percik n={16} tl={tl} di={(i, ke) => [(rand(i * 7 + ke) - 0.5) * L, 0.03, z]} skala={1.6} /></group>;
};

export const gerimis_menyalip_serong = (s: ShotIn): ShotOut => {
  const {tl, u, T} = s, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), expr = s.opsi.expr ?? 'fokus', P = {frame, basah: 1, mendung: true};
  if (beat === 2) {
    const a = 6.4 - 1.5 * u;
    return {cam: W(rel(a, -0.66 + 0.04 * u, 0.17)), at: W(rel(a - 1.7, -0.78, -0.02)), fov: 46, benda: (
      <Panggung {...P}>
        <group rotation={[0, RY_REL, 0]}>
          <Percik n={34} tl={tl} di={(i, ke) => [a - 0.35 - rand(i * 3 + ke * 5) * 2.6, 0.008, -0.75 + (rand(i * 11 + ke) - 0.5) * 0.055]} skala={0.5} />
          <Percik n={26} tl={tl + 3} di={(i, ke) => [a - 0.4 - rand(i * 5 + ke * 3) * 3, 0.004, -0.55 + rand(i * 13 + ke) * 0.9]} skala={0.7} />
        </group>
      </Panggung>)};
  }
  if (beat === 3) {
    // Fajar gains three and a half metres on her: from her tail to a wheel ahead
    const y = {x: -11.5 + 1.5 * tl, z: -2.35, yaw: 0}, k = sm(u * 1.05), fx = y.x - 2.5 + 4.1 * k, keluar = sm((u - 0.02) / 0.4);
    const f = {x: fx, z: mix(-2.0, -0.85, keluar), yaw: -0.3 * Math.sin(Math.PI * Math.min(u / 0.42, 1))}, kaget = u > 0.4;
    return {cam: W([y.x + 3.5 - 0.3 * u, 1.45, 1.35]), at: W([y.x - 0.05 + 0.35 * u, 1.02, -1.75]), fov: 47, benda: (
      <Panggung {...P}>
        <Motoris at={y} jarak={y.x} hero={yati(s)} expr={kaget ? 'kaget' : 'biasa'} c={MOTOR_YATI} telur={12} goyang={Math.sin(tl * 6) * 0.02} frame={frame} sendi={{yaw: -0.95 * sm((u - 0.3) / 0.2)}} />
        <Motoris at={f} jarak={f.x} hero={fajar(s)} expr={expr} c={MOTOR_FAJAR} frame={frame} roll={f.yaw * -0.35} sendi={{lean: 0.12}} />
        <Percik n={16} tl={tl} di={(i, ke) => [y.x - 2 + rand(i * 3 + ke) * 5, 0.012, -3 + rand(i * 7 + ke) * 4]} skala={2} />
      </Panggung>)};
  }
  if (beat === 4) {
    const x = mix(-8.6, -2.95, u * (2 - u) * 0.35 + u * 0.65), f = {x, z: 0.3, yaw: 0};
    return {cam: W([x - 3.6, 9.6 - 1.2 * u, 0.5]), at: W([x + 1.8, 0, 0.1]), fov: 44, benda: (
      <Panggung {...P}>
        <Motoris at={f} jarak={x} hero={fajar(s)} expr={expr} c={MOTOR_FAJAR} frame={frame} sendi={{lean: 0.1}} />
        <Motoris at={{x: -10.2 + 0.9 * tl / T, z: -2.5, yaw: 0}} jarak={tl} hero={yati(s)} expr="kaget" c={MOTOR_YATI} telur={12} frame={frame} />
      </Panggung>)};
  }
  return {cam: W([-18.9 + 0.5 * u, 1.5, -5.3 + 0.2 * u]), at: W([-9, 1.6, -4.55]), fov: 56, benda: (
    <Panggung {...P} pembeli={[]}><group position={WARUNG_P}><Tetes tl={tl} y0={2.0} z={1.96} L={3.5} /></group></Panggung>)};
};
