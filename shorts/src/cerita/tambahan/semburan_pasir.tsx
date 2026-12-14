import {Box, V3, rand, smooth} from '../../kit3d/core';
import {Rod} from '../../mekanisme/dunia';
import {ShotIn, ShotOut} from '../shots';
import {HEAD, Kilap, RAIL_X} from './pasir_di_rel';

// Low beside track 1, slow motion in the drizzle: the front bogie of a braking locomotive (drawn here, orange body,
// blue band) rolling south over the wet rail, the camera travelling with it. A sandbox hangs under the frame ahead of
// the first wheel, its pipe down to a nozzle aimed at where the wheel meets the rail. keluar: a little brown puff
// bursts from the nozzle and the grains fall onto the rail head right in front of the wheel, which is still sliding
// (turning too slowly, water squirting from under it); nempel: sand already streams onto the rail, the wheel rolls
// onto it, stops sliding and turns smoothly again, its painted stripe now matching the ground going by.

const R = 0.46, WY = HEAD + R;   // wheel radius, axle height
const Z0 = 350;                  // the first wheel's contact at the line's start (the train runs towards -z)
const NOZ: V3 = [0.8, 0.6, -0.42];  // the nozzle, relative to the first wheel's contact
const G = 0.35;                  // gravity, slowed with the picture
const v = (t: number) => 0.8 - 0.06 * t;                 // the train's speed (slow motion), braking
const zw = (t: number) => Z0 - (0.8 * t - 0.03 * t * t);  // the first wheel's contact
// how fast the wheel turns for the ground speed: sliding (well under 1) until the sand bites
const grip = (nempel: boolean, t: number) => (nempel ? 0.28 + 0.72 * smooth(Math.min(Math.max((t - 0.5) / 0.6, 0), 1)) : 0.28 + 0.04 * t);
const spinAt = (nempel: boolean, t: number) => {
  let a = 0;
  const n = 48, dt = t / n;
  for (let i = 0; i < n; i++) { const u = (i + 0.5) * dt; a += grip(nempel, u) * v(u) * dt / R; }
  return a;
};

// a wheel (axis along x), its outer face towards +x: tread, inside flange, a darker disc with holes, a white stripe
const Roda: React.FC<{x: number; spin: number; near: boolean}> = ({x, spin, near}) => (
  <group position={[x, WY, 0]} rotation={[-spin, 0, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[R, R, 0.14, 40]} /><meshStandardMaterial color="#8d939b" metalness={0.6} roughness={0.35} /></mesh>
    <mesh position={[-Math.sign(x) * 0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[R + 0.045, R + 0.045, 0.03, 40]} /><meshStandardMaterial color="#5f646b" metalness={0.6} roughness={0.4} /></mesh>
    {near && (
      <group position={[0.072, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[R - 0.07, R - 0.07, 0.01, 40]} /><meshStandardMaterial color="#3b3f45" metalness={0.4} roughness={0.5} /></mesh>
        <mesh position={[0.01, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.13, 0.13, 0.04, 20]} /><meshStandardMaterial color="#6d737b" metalness={0.6} roughness={0.35} /></mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <mesh key={k} position={[0.007, Math.cos(k * 1.047) * 0.26, Math.sin(k * 1.047) * 0.26]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.055, 0.01, 14]} /><meshStandardMaterial color="#17191c" roughness={0.8} /></mesh>
        ))}
        {/* the painted stripe: shows how fast the wheel really turns */}
        <Box p={[0.012, 0.27, 0]} s={[0.01, 0.27, 0.05]} c="#f4f4f0" e="#ffffff" ei={0.25} shadow={false} />
        <mesh position={[0.012, -0.3, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.01, 12]} /><meshStandardMaterial color="#d62828" emissive="#7a0a0a" emissiveIntensity={0.4} /></mesh>
      </group>
    )}
  </group>
);

// the front of the locomotive, around the first wheel's contact (local z 0, forward = -z)
const Loko: React.FC<{spin: number; slip: number; t: number}> = ({spin, slip, t}) => (
  <group>
    {/* both wheelsets, axles, axle boxes, springs and the bogie's side frame */}
    {[0, 2.2].map((z) => (
      <group key={z} position={[0, 0, z]}>
        <Roda x={RAIL_X + 0.01} spin={spin} near />
        <Roda x={-RAIL_X - 0.01} spin={spin} near={false} />
        <mesh position={[0, WY, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 2.0, 12]} /><meshStandardMaterial color="#4b4f55" metalness={0.6} roughness={0.4} /></mesh>
        {[1, -1].map((k) => <Box key={k} p={[k * 0.98, WY, 0]} s={[0.14, 0.26, 0.28]} c="#2b2e33" m={0.5} r={0.45} />)}
        {[1, -1].map((k) => (
          <mesh key={`s${k}`} position={[k * 1.0, WY + 0.3, 0]}><cylinderGeometry args={[0.09, 0.09, 0.3, 14]} /><meshStandardMaterial color="#3c4046" metalness={0.5} roughness={0.5} /></mesh>
        ))}
        {/* the brake block pressed on the tread behind the wheel */}
        <Box p={[RAIL_X + 0.01, WY - 0.05, R + 0.05]} s={[0.12, 0.34, 0.08]} c="#33363b" m={0.4} r={0.6} rot={[0.12, 0, 0]} />
      </group>
    ))}
    {[1, -1].map((k) => <Box key={k} p={[k * 1.02, WY + 0.5, 1.1]} s={[0.14, 0.24, 4.6]} c="#2a2c30" m={0.5} r={0.5} />)}
    {/* frame, body (orange with the blue band), the buffer beam and the pilot at the nose */}
    <Box p={[0, 1.62, 6.4]} s={[2.9, 0.34, 17.2]} c="#30333a" m={0.4} r={0.5} />
    <Box p={[0, 3.35, 6.4]} s={[3.0, 3.1, 17.0]} c="#e86a1c" r={0.5} />
    <Box p={[0, 2.35, 6.4]} s={[3.04, 0.45, 17.04]} c="#1f4e9c" r={0.5} />
    <Box p={[0, 1.55, -2.18]} s={[2.9, 0.42, 0.16]} c="#c1121f" r={0.5} />
    {[-1.1, -0.4, 0.3, 1.0].map((x) => <Box key={x} p={[x, 1.55, -2.27]} s={[0.25, 0.42, 0.02]} c="#f2c214" rot={[0, 0, 0.6]} shadow={false} />)}
    <Box p={[0, 0.95, -2.0]} s={[2.6, 0.75, 0.08]} c="#2a2c30" m={0.4} r={0.5} rot={[-0.45, 0, 0]} />
    <Box p={[0, 1.35, -2.4]} s={[0.3, 0.25, 0.4]} c="#3a3d42" m={0.5} />
    {/* the sandbox under the frame ahead of the wheel, its filler cap, the pipe and hose down to the nozzle */}
    <Box p={[1.36, 1.72, -0.85]} s={[0.3, 0.55, 0.6]} c="#c9a23a" m={0.2} r={0.55} />
    <Box p={[1.36, 2.02, -0.85]} s={[0.33, 0.06, 0.63]} c="#8a6d22" m={0.3} r={0.5} />
    <mesh position={[1.52, 1.8, -0.85]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 0.04, 14]} /><meshStandardMaterial color="#2a2a2a" /></mesh>
    <Rod a={[1.3, 1.45, -0.8]} b={[1.12, 1.0, -0.72]} r={0.024} c="#2a2a2a" />
    <Rod a={[1.12, 1.0, -0.72]} b={[0.95, 0.8, -0.6]} r={0.024} c="#2a2a2a" />
    <Rod a={[0.95, 0.8, -0.6]} b={[NOZ[0], NOZ[1] + 0.04, NOZ[2] - 0.03]} r={0.022} c="#1c1c1c" />
    <mesh position={NOZ} rotation={[0.9, 0, 0]}><cylinderGeometry args={[0.022, 0.03, 0.09, 12]} /><meshStandardMaterial color="#555b62" metalness={0.6} roughness={0.4} /></mesh>
    {/* water squirting back out of the contact while the wheel slides */}
    {slip > 0.05 && Array.from({length: 36}, (_, i) => {
      const k = (rand(i + 3) + t * 1.4) % 1, sp = 0.35 + rand(i + 5) * 0.4;
      return <mesh key={i} position={[RAIL_X + (rand(i + 7) - 0.5) * 0.16, HEAD + 0.02 + sp * k * (1 - k) * 0.6, 0.06 + k * sp]}>
        <sphereGeometry args={[0.008, 5, 4]} /><meshBasicMaterial color="#d8ebff" transparent opacity={slip * 0.8 * (1 - k)} depthWrite={false} /></mesh>;
    })}
    {/* the headlight's spill on the rail ahead, a lamp lighting the bogie for the camera */}
    <pointLight position={[0, 2.7, -2.6]} intensity={25} distance={14} color="#fff2c8" />
    <pointLight position={[2.2, 1.4, -0.4]} intensity={2.5} distance={4} color="#eef3ff" />
  </group>
);

// one grain from the nozzle: where it is at t (world), and whether it has landed / been run over
const butir = (i: number, te: number, t: number) => {
  const n0: V3 = [NOZ[0], NOZ[1], zw(te) + NOZ[2]];
  const vx = -0.07 + (rand(i * 5 + 1) - 0.5) * 0.12, vy = -0.1 + (rand(i * 5 + 2) - 0.5) * 0.12;
  const vz = -v(te) + 0.5 + (rand(i * 5 + 3) - 0.5) * 0.25;
  const land = (yt: number) => (vy + Math.sqrt(vy * vy + 2 * G * (n0[1] - yt))) / G;
  const rh = land(HEAD), xh = n0[0] + vx * rh, onHead = Math.abs(xh - RAIL_X) < 0.034;
  const rl = onHead ? rh : land(0.37), r = Math.min(t - te, rl);
  const p: V3 = [n0[0] + vx * r, n0[1] + vy * r - 0.5 * G * r * r, n0[2] + vz * r];
  const landed = t - te >= rl, crushed = landed && onHead && zw(t) < p[2] + 0.01;
  return {p, landed, crushed};
};

export const semburan_pasir = (s: ShotIn): ShotOut => {
  const nempel = s.opsi.mode === 'nempel', tl = s.tl, u = s.u, z = zw(tl);
  const spin = spinAt(nempel, tl), slip = 1 - grip(nempel, tl);
  // the sanding starts a beat into the line (keluar); for nempel it has been going for a while already
  const t0 = nempel ? -1.6 : 0.3;
  const grains = Array.from({length: Math.max(0, Math.floor((tl - t0) / 0.012))}, (_, i) => ({i, ...butir(i, t0 + i * 0.012, tl)}));
  // the puff: little brown clouds swelling out of the nozzle and settling
  const puffs = Array.from({length: 26}, (_, j) => {
    const te = t0 + j * 0.09, a = tl - te;
    if (a < 0 || a > 1.4) return null;
    const k = a / 1.4, zn = zw(te) + NOZ[2];
    return {p: [NOZ[0] - 0.03 * k + (rand(j) - 0.5) * 0.04, NOZ[1] - 0.06 - 0.08 * k, zn + (-v(te) + 0.35) * a] as V3, r: 0.04 + 0.15 * Math.sqrt(k), o: 0.5 * (1 - k)};
  });
  return {
    // low and travelling with the wheel, drifting slowly towards the nozzle
    cam: [4.7 - 0.35 * u, 1.0, z + 0.05 - 0.35 * u], at: [0.8, 1.02, z - 0.5 - 0.1 * u], fov: 44,
    benda: (
      <group>
        <Kilap z1={330} z2={356} />
        <group position={[0, 0, z]}><Loko spin={spin} slip={slip} t={tl} /></group>
        {grains.map((g) => (
          <mesh key={g.i} position={g.p} scale={g.crushed ? [1.6, 0.3, 1.6] : 1}>
            <icosahedronGeometry args={[0.011 + rand(g.i * 5 + 4) * 0.008, 0]} />
            <meshStandardMaterial color={g.crushed ? '#5e4528' : ['#8a6a3e', '#a7834f', '#6f5330'][g.i % 3]} roughness={1} />
          </mesh>
        ))}
        {puffs.map((p, j) => p && (
          <mesh key={`p${j}`} position={p.p}><sphereGeometry args={[p.r, 12, 10]} />
            <meshStandardMaterial color="#a8865a" transparent opacity={p.o} depthWrite={false} roughness={1} /></mesh>
        ))}
      </group>
    ),
  };
};
