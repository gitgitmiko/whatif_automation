import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {V3, rand, smooth} from '../kit3d/core';
import {PersonReal} from '../kit3d/personReal';
import {SoftCaptions} from '../scene3d';
import {G, Naskah, Path, Rail, Sky, TOP, Train, captionLines, viewsOf} from './dunia';
import {DuniaKereta, JALUR2, Kereta, Sinyal, palangFor, trainLen} from './duniaKereta';

// The electric point machine (mesin penggerak wesel). A motor turns gears that push a drive rod; the rod throws both
// switch blades, and at the end of the stroke a lock drops into a notch in the rod. A separate, thinner detection rod
// only closes its contact when the blade really lies against the stock rail; until then the interlocking keeps the
// signal red. A stone jammed in the gap stops the blade, the slipping clutch spares the motor, and when the power
// fails the machine can be wound over with a hand crank.
// 1 hook: at the station's north throat (track 2), low by the toe of the switch: the blades slide, a stone drops in the
//   gap and the blade stops short; cut to the platform: the train waits, the signal at the platform end is RED.
// 2 the dark stage: the machine's lid lifts; motor, gears and the orange drive rod throw the blades, and back.
// 3 the dark stage: the blades reach the end of the stroke, the yellow lock drops into the notch; red arrows push the
//   blade from the side: it does not move.
// 4 the dark stage: the blue detection rod and its contact (lamp green); the blades go back, a stone drops, the blade
//   stops with a gap: the contact stays open, the lamp off, the clutch slips (sparks), the mini signal red; a hand crank.
// 5 the world: the worker lifts the stone, the blade closes, the lock drops (klak), the signal turns GREEN, the train
//   leaves the platform and takes the crossover to the other track; a drone rises over the machine.

const STAGE: V3 = [5000, 0, 0];
const CARS = 4, LEN = trainLen(CARS);
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const clamp = (x: number, a = 0, b = 1) => Math.min(Math.max(x, a), b);
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// piecewise smooth through [time, value] keys (times must rise)
const pl = (ks: [number, number][]) => (t: number) => {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) return ks[i - 1][1] + (ks[i][1] - ks[i - 1][1]) * smooth((t - ks[i - 1][0]) / Math.max(ks[i][0] - ks[i - 1][0], 1e-3));
  return ks[ks.length - 1][1];
};

// ------------------------------------------------------------------ the switch in its own frame
// origin at the toe on the track's centre line, z along the track (toe 0, heel BL), the branch leaves towards +x.
// In the world the frame sits on track 2 at z = ZT (trains run +z there), the machine between the two tracks.
// ZT puts both rods in the gaps between the world's sleepers (every 0.65 m from z = -700).
const ZT = -700 + 0.65 * 1612 + 0.325 - 0.35;  // ~348: between the masts at 325 and 375
const W: V3 = [JALUR2, 0, ZT];
const BL = 5;                 // blade length
const GAP = 0.2;              // an open blade's stand-off at the toe (drawn a little wide)
const ZD = 0.35, ZK = 1.0;    // drive rod, detection rod (z)
const ROD_Y = 0.41;           // the rods ride just over the sleepers (drawn higher than real so they show)
const RB = 0.2, RP = 0.08;    // big gear, pinion
const GY = ROD_Y + 0.06 + RB; // the gears' and the motor's axis
const MX = 1.75 + RB + RP + 0.01;  // the motor's and the pinion's x
const TOPH = GY + 0.23;       // top of the housing
const STONE: V3 = [-G / 2 + 0.036 + 0.05, TOP + 0.1, 0.45];
const JAM = 1 - 0.1 / (GAP * (1 - STONE[2] / BL));  // where the stone (0.1 m) stops the blade
const gL = (set: number) => GAP * (1 - set);         // the branch blade's gap (closes on the -x stock rail)
const gR = (set: number) => GAP * set;               // the straight blade's gap
const xL = (set: number, z: number) => -G / 2 + 0.071 + gL(set) * (1 - z / BL);
const xR = (set: number, z: number) => G / 2 - 0.071 - gR(set) * (1 - z / BL);

// the crossover the departing train takes: track 2, then an S-curve over to track 1, then on north
const LX = 50, offX = (s: number) => (s <= 0 ? 0 : s >= LX ? -JALUR2 : -JALUR2 * (1 - Math.cos(Math.PI * s / LX)) / 2);
const pathX: Path = (s) => {
  const u = s - ZT, x = JALUR2 + offX(u), d = (offX(u + 0.05) - offX(u - 0.05)) / 0.1;
  return {x, z: s, yaw: Math.atan2(d, -1)};
};
const WAIT = 305;            // the waiting train's front (z), short of the signal at 310

// ------------------------------------------------------------------ timeline
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length, from = (i: number) => (i === 0 ? 0 : at(i) - 0.1), end = (i: number) => (i < 4 ? from(i + 1) : L);
  const k = (i: number) => clamp(key(i), from(i) + 0.3, end(i) - 1.5);
  // 1 hook: the blades start across at once, the stone drops in, the blade stops short at 1.3 s; the cut to the platform
  const tJam = 1.3, cut1 = clamp(k(0) - 0.4, 4.5, end(0) - 4);
  // 2 lid, throw over and back
  const k1 = k(1), d1 = end(1) - k1, lid = from(1) + 0.8;
  const thr = Math.min(2.6, d1 * 0.3);
  const set2 = pl([[from(1), 0], [k1, 0], [k1 + thr, 1], [k1 + d1 * 0.55, 1], [k1 + d1 * 0.55 + thr, 0]]);
  // 3 the stroke ends on the key word, the lock drops; two pushes
  const k2 = k(2), d2 = end(2) - k2, st3 = Math.max(from(2) + 0.2, k2 - 2.4);
  const set3 = pl([[from(2), 0], [st3, 0], [Math.max(k2 - 0.05, st3 + 0.4), 1]]);
  const push = [k2 + d2 * 0.25, k2 + d2 * 0.62];
  // 4 detection lit; unlock and back; the stone on the key word; the throw stops short; the clutch slips; the crank
  const k3 = k(3), tb = Math.max(from(3) + 1.6, k3 - 2.4), gT = Math.max(k3, tb + 1.9), tS = gT + 1.6;
  const tc = tS + Math.max((end(3) - tS) * 0.45, 1.5);
  const set4 = pl([[from(3), 1], [tb + 0.4, 1], [tb + 1.8, 0], [gT + 0.6, 0], [tS, JAM]]);
  // 5 the stone lifted, the blade closes, the lock drops on the key word; green; the train leaves
  const k4 = Math.max(k(4), from(4) + 2.6), lift = k4 - 2.2, tG = k4 + 0.6, t0 = k4 + 1.3;
  const set5 = pl([[from(4), JAM], [k4 - 0.75, JAM], [k4 - 0.05, 1]]);
  const A = 2.8, VMAX = 12, tV = VMAX / A;
  const front = (t: number) => {
    const u = Math.max(t - t0, 0);
    return WAIT + (u < tV ? 0.5 * A * u * u : 0.5 * A * tV * tV + VMAX * (u - tV));
  };
  const beat = (t: number) => (t < from(1) ? 0 : t < from(2) ? 1 : t < from(3) ? 2 : t < from(4) ? 3 : 4);
  // the machine's state at t
  const state = (t: number) => {
    const b = beat(t);
    let set = 0, lock = 0, stone: V3 | null = null, slip = -1, lidO = 0, pushA = 0, crank = -1, detLit = 0, driveLit = 0;
    if (b === 0) {
      set = 0.02 + (JAM - 0.02) * ramp(t, 0, tJam);
      const f = clamp((t - 0.35) / 0.45);
      stone = [STONE[0], STONE[1] + 0.9 * (1 - f * f), STONE[2]];
      slip = tJam;
    } else if (b === 1) {
      set = set2(t); lidO = ramp(t, lid, 1.4); driveLit = ramp(t, k1 - 0.5, 0.5);
    } else if (b === 2) {
      set = set3(t); lidO = 1; lock = ramp(t, k2, 0.3); driveLit = 0.4;
      pushA = Math.max(...push.map((p) => ramp(t, p, 0.35) * (1 - ramp(t, p + 1.6, 0.4))));
    } else if (b === 3) {
      set = set4(t); lidO = 1; lock = 1 - ramp(t, tb, 0.35); detLit = ramp(t, from(3) + 0.4, 0.5);
      if (t > gT - 0.3) { const f = clamp((t - gT) / 0.4); stone = [STONE[0], STONE[1] + 0.9 * (1 - f * f), STONE[2]]; }
      if (t > tS && t < tc) slip = tS;
      if (t >= tc) crank = tc;
    } else {
      set = set5(t); lock = ramp(t, k4, 0.25);
      const f = ramp(t, lift, 1.3);
      if (t < k4 - 0.7) stone = [STONE[0] - 0.55 * f, STONE[1] + 0.75 * f, STONE[2] - 0.05 * f];
    }
    const det = set > 0.995 && lock > 0.9;
    return {b, set, lock, stone, slip, lid: lidO, push: pushA, crank, detLit, driveLit, det};
  };
  const virt: Kereta = {jalur: 2, len: 10, front: () => 2000};  // the interlocking's hold: never drawn, keeps 310 red
  const train: Kereta = {jalur: 2, len: LEN, front};
  const ada = (t: number): Kereta[] => (t < tG ? [train, virt] : [train]);
  return {at, key: k, from, end, length: L, tJam, cut1, k1, lid, k2, push, k3, tb, gT, tS, tc, k4, lift, tG, t0, front, train, ada, state, beat,
    palang: (t: number) => palangFor([], t)};
};
type TL = ReturnType<typeof timeline>;
type St = ReturnType<TL['state']>;

// ------------------------------------------------------------------ small helpers: wedge, gear, arrow, sparks
const plan = (pts: [number, number][], h: number) => {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], -pts[0][1]);
  pts.slice(1).forEach((p) => s.lineTo(p[0], -p[1]));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: h, bevelEnabled: false, curveSegments: 1});
  g.rotateX(-Math.PI / 2);
  return g;
};
const Gear: React.FC<{p: V3; r: number; w: number; n: number; a: number; c: string; glow?: number}> = ({p, r, w, n, a, c, glow = 0}) => {
  const mat = <meshStandardMaterial color={c} emissive={c} emissiveIntensity={glow * 0.5} metalness={0.7} roughness={0.35} />;
  return (
    <group position={p} rotation={[0, 0, a]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[r, r, w, 32]} />{mat}</mesh>
      {Array.from({length: n}, (_, i) => {
        const q = (i / n) * Math.PI * 2;
        return <mesh key={i} position={[Math.cos(q) * (r + 0.012), Math.sin(q) * (r + 0.012), 0]} rotation={[0, 0, q]}><boxGeometry args={[0.03, Math.PI * r / n * 1.1, w]} />{mat}</mesh>;
      })}
      {/* hub and spokes: a turning wheel, not a disc */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, w / 2 + 0.004]}><cylinderGeometry args={[r * 0.3, r * 0.3, 0.012, 20]} /><meshStandardMaterial color="#2a2d31" metalness={0.6} roughness={0.4} /></mesh>
      {r > 0.1 && [0, 1, 2, 3].map((i) => <mesh key={`s${i}`} rotation={[0, 0, i * Math.PI / 4 * 2]} position={[0, 0, w / 2 + 0.006]}><boxGeometry args={[r * 1.6, 0.025, 0.01]} /><meshStandardMaterial color="#2a2d31" /></mesh>)}
    </group>
  );
};
const Arrow: React.FC<{from: V3; dir: V3; len: number; c: string; r?: number}> = ({from, dir, len, c, r = 0.02}) => {
  const d = new THREE.Vector3(...dir).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  const sh = len - r * 4;
  return (
    <group position={from} quaternion={q}>
      <mesh position={[0, sh / 2, 0]}><cylinderGeometry args={[r, r, sh, 12]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
      <mesh position={[0, sh + r * 2, 0]}><coneGeometry args={[r * 2.6, r * 4, 16]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
    </group>
  );
};
const Sparks: React.FC<{p: V3; frame: number}> = ({p, frame}) => (
  <group position={p}>
    {Array.from({length: 16}, (_, i) => {
      const age = ((frame + i * 3) % 10) / 10, a = rand(i * 7 + Math.floor((frame + i * 3) / 10)) * Math.PI * 2;
      const v = 0.18 + rand(i + 3) * 0.16;
      return <mesh key={i} position={[Math.cos(a) * v * age, 0.12 * age - 0.25 * age * age + Math.sin(a) * 0.05 * age, Math.sin(a) * v * age * 0.5]}>
        <boxGeometry args={[0.014, 0.014, 0.014]} /><meshBasicMaterial color="#ffffff" toneMapped={false} transparent opacity={1 - age} /></mesh>;
    })}
  </group>
);

// ------------------------------------------------------------------ the switch and its machine (same model in world and stage)
const IRON = '#6d757c', DARK = '#2a2d31';
const motorGeo = () => new THREE.LatheGeometry(([[0, -0.28], [0.085, -0.28], [0.1, -0.26], [0.1, -0.23], [0.112, -0.22], [0.112, 0.19], [0.1, 0.2],
  [0.1, 0.24], [0.05, 0.26], [0.022, 0.26], [0.022, 0.33], [0, 0.33]] as [number, number][]).map(([r, y]) => new THREE.Vector2(r, y)), 40);
const Mesin: React.FC<{s: St; t: number; frame: number; stage: boolean}> = ({s, t, frame, stage}) => {
  const geo = useMemo(() => ({
    bladeL: plan([[-0.035, 0], [0.035, 0], [-0.018, -BL], [-0.035, -BL]], 0.14),
    bladeR: plan([[0.035, 0], [-0.035, 0], [0.018, -BL], [0.035, -BL]], 0.14),
    motor: motorGeo(),
  }), []);
  const shake = s.push > 0 ? 0.003 * Math.sin(frame * 2.3) * s.push : 0;
  const set = s.set;
  const gl = gL(set) + shake, gr = gR(set);
  const bladeGlow = s.b === 1 || s.b === 2 ? 0.5 : 0;
  const bladeMat = <meshStandardMaterial color={bladeGlow ? '#ffd166' : '#d9dde2'} emissive={bladeGlow ? '#ffb000' : '#000'} emissiveIntensity={bladeGlow} metalness={0.8} roughness={0.25} />;
  // the drive rod hangs on the straight blade at ZD and slides with it; the lock's notch lines up only at the end
  const shift = -0.93 * GAP * set;
  const r0 = xR(set, ZD), r1 = 2.12 + shift;
  const notch = 1.44 + 0.93 * GAP + shift;
  // gears: the big one turns with the rod; when the clutch slips the pinion and motor run on alone
  const aB = set * 3 * Math.PI, slip = s.slip >= 0 ? (t - s.slip) * 18 : 0;
  const aP = -aB * 2.33 + slip;
  const kEnd = xL(set, ZK) + 0.02 + 0 * gl, slide = 1.5 + 0.8 * gl;
  const det = s.det;
  const lidY = TOPH + 0.02 + 0.75 * s.lid;
  const lockY = ROD_Y + 0.15 - 0.09 * s.lock;
  const lit = s.driveLit;
  return (
    <group>
      {/* the two blades, pivoting at their heels, tied by a stretcher bar */}
      <group position={[-G / 2 + 0.071, TOP, BL]} rotation={[0, -Math.asin(gl / BL), 0]}><mesh geometry={geo.bladeL} castShadow>{bladeMat}</mesh></group>
      <group position={[G / 2 - 0.071, TOP, BL]} rotation={[0, Math.asin(gr / BL), 0]}><mesh geometry={geo.bladeR} castShadow>{bladeMat}</mesh></group>
      <mesh position={[(xL(set, ZD) + xR(set, ZD)) / 2, ROD_Y + 0.02, ZD]}><boxGeometry args={[xR(set, ZD) - xL(set, ZD), 0.03, 0.06]} /><meshStandardMaterial color={DARK} metalness={0.6} roughness={0.5} /></mesh>
      {/* drive rod (orange), its rack and the notch */}
      <mesh position={[(r0 + r1) / 2, ROD_Y, ZD]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.042, 0.042, r1 - r0, 16]} />
        <meshStandardMaterial color="#ff7a1a" emissive="#ff6a00" emissiveIntensity={0.15 + lit * 0.9} metalness={0.4} roughness={0.4} /></mesh>
      {Array.from({length: 9}, (_, i) => <mesh key={i} position={[1.62 + i * 0.045 + shift, ROD_Y + 0.04, ZD]}><boxGeometry args={[0.022, 0.025, 0.05]} /><meshStandardMaterial color="#c75a10" metalness={0.5} roughness={0.4} /></mesh>)}
      <mesh position={[notch, ROD_Y, ZD]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.044, 0.044, 0.07, 16]} /><meshStandardMaterial color="#141414" roughness={0.8} /></mesh>
      {/* detection rod (thin, blue), its contact slider and the fixed contact */}
      <mesh position={[(kEnd + slide) / 2, ROD_Y, ZK]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.024, 0.024, slide - kEnd, 12]} />
        <meshStandardMaterial color={s.detLit ? '#5ab8ff' : '#7f8e9c'} emissive="#2f8cff" emissiveIntensity={s.detLit * 1.6} metalness={0.5} roughness={0.35} /></mesh>
      <mesh position={[slide + 0.035, ROD_Y + 0.03, ZK]}><boxGeometry args={[0.07, 0.07, 0.08]} /><meshStandardMaterial color="#2f8cff" emissive="#2f8cff" emissiveIntensity={0.3 + s.detLit} /></mesh>
      <mesh position={[1.48, ROD_Y + 0.03, ZK]}><boxGeometry args={[0.04, 0.09, 0.1]} /><meshStandardMaterial color="#c8873a" emissive={det ? '#3dff7a' : '#000'} emissiveIntensity={det ? 1.5 : 0} metalness={0.8} roughness={0.3} /></mesh>
      {/* the housing: base, walls, the lid that lifts */}
      <mesh position={[1.75, 0.2, 0.45]} receiveShadow castShadow><boxGeometry args={[1.0, 0.04, 1.7]} /><meshStandardMaterial color={DARK} metalness={0.5} roughness={0.6} /></mesh>
      {/* walls; the track side is low, a slot the rods run through */}
      {([[1.315, 0.45, 0.03, 1.6, ROD_Y - 0.05], [2.185, 0.45, 0.03, 1.6, TOPH], [1.75, -0.335, 0.9, 0.03, TOPH], [1.75, 1.235, 0.9, 0.03, TOPH]] as const).map(([x, z, w, d, top], i) => (
        <mesh key={i} position={[x, (0.22 + top) / 2, z]} castShadow receiveShadow><boxGeometry args={[w, top - 0.22, d]} /><meshStandardMaterial color={IRON} metalness={0.55} roughness={0.5} side={THREE.DoubleSide} /></mesh>
      ))}
      {[-0.335, 1.235].map((z) => <mesh key={z} position={[1.315, (ROD_Y + 0.08 + TOPH) / 2, z]}><boxGeometry args={[0.05, TOPH - ROD_Y - 0.08, 0.06]} /><meshStandardMaterial color={IRON} metalness={0.55} roughness={0.5} /></mesh>)}
      <group position={[1.75 + 0.35 * s.lid, lidY, 0.45]} rotation={[0, 0, -0.35 * s.lid]}>
        <mesh castShadow><boxGeometry args={[0.96, 0.04, 1.68]} /><meshStandardMaterial color={IRON} metalness={0.55} roughness={0.45} /></mesh>
        {[-0.5, 0, 0.5].map((z) => <mesh key={z} position={[0, 0.03, z]}><boxGeometry args={[0.9, 0.02, 0.05]} /><meshStandardMaterial color="#5a6168" metalness={0.5} roughness={0.5} /></mesh>)}
      </group>
      {/* the detection lamp on the housing: green only when the blade lies home and is locked */}
      <mesh position={[2.12, TOPH + 0.04 + 0.75 * s.lid, 1.15]}><sphereGeometry args={[0.04, 14, 10]} /><meshStandardMaterial color={det ? '#3dff7a' : '#1d2a1f'} emissive="#3dff7a" emissiveIntensity={det ? 4 : 0} toneMapped={!det} /></mesh>
      {/* motor (dark blue, finned) with its fan, the slipping clutch, pinion and big gear */}
      <group position={[MX,GY,0.0]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh geometry={geo.motor} castShadow><meshStandardMaterial color="#24406b" emissive="#2f6dff" emissiveIntensity={lit * 0.35} metalness={0.5} roughness={0.4} /></mesh>
        {[-0.15, -0.08, -0.01, 0.06, 0.13].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.114, 0.008, 6, 30]} /><meshStandardMaterial color="#1b3054" metalness={0.5} roughness={0.4} /></mesh>)}
        <group position={[0, -0.3, 0]} rotation={[0, aP, 0]}>
          {[0, 1, 2, 3, 4].map((i) => <mesh key={i} rotation={[0, i * Math.PI * 2 / 5, 0.5]} position={[0, 0, 0]}><boxGeometry args={[0.17, 0.01, 0.04]} /><meshStandardMaterial color="#d8dde2" metalness={0.6} /></mesh>)}
        </group>
      </group>
      <mesh position={[MX,GY + 0.11, -0.05]}><boxGeometry args={[0.09, 0.06, 0.12]} /><meshStandardMaterial color="#1b1b1b" /></mesh>
      <group position={[MX,GY,0.28]} rotation={[0, 0, aP]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.085, 0.085, 0.035, 24]} /><meshStandardMaterial color="#d9822b" emissive="#ff7a1a" emissiveIntensity={s.slip >= 0 ? 0.6 : 0.1} metalness={0.6} roughness={0.35} /></mesh>
        <mesh position={[0.07, 0, 0.02]}><boxGeometry args={[0.03, 0.03, 0.01]} /><meshStandardMaterial color="#ffffff" /></mesh>
      </group>
      <Gear p={[MX, GY, ZD]} r={RP} w={0.06} n={12} a={aP} c="#b9c0c7" glow={lit} />
      <Gear p={[1.75, GY, ZD]} r={RB} w={0.06} n={28} a={aB} c="#e3a33a" glow={lit} />
      {s.slip >= 0 && s.b === 3 && <Sparks p={[MX, GY + 0.08, 0.28]} frame={frame} />}
      {/* the lock: a yellow bolt in a guide above the rod's notch */}
      {[-0.06, 0.06].map((dz) => <mesh key={dz} position={[1.44, ROD_Y + 0.15, ZD + dz]}><boxGeometry args={[0.1, 0.2, 0.015]} /><meshStandardMaterial color="#555b61" metalness={0.6} roughness={0.4} /></mesh>)}
      <mesh position={[1.44, lockY, ZD]} castShadow><boxGeometry args={[0.08, 0.2, 0.1]} />
        <meshStandardMaterial color={s.lock > 0.5 ? '#ffd23a' : '#8f7a2a'} emissive="#ffc400" emissiveIntensity={s.lock * 1.6} metalness={0.4} roughness={0.4} /></mesh>
      {/* the stone */}
      {s.stone && <mesh position={s.stone} rotation={[0.4, 0.8, 0.2]} castShadow><icosahedronGeometry args={[0.055, 0]} /><meshStandardMaterial color="#d8d3c8" roughness={0.9} flatShading /></mesh>}
      {/* a red ring pulses round the stone while it jams the blade */}
      {s.stone && s.stone[1] < STONE[1] + 0.02 && Math.abs(s.stone[0] - STONE[0]) < 0.02 && (
        <mesh position={[STONE[0], STONE[1] + 0.07, STONE[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.13 + 0.02 * Math.sin(frame * 0.4), 0.008, 6, 32]} /><meshBasicMaterial color="#ff2a1a" toneMapped={false} transparent opacity={0.55 + 0.45 * Math.sin(frame * 0.4)} />
        </mesh>
      )}
      {/* the hand crank: a socket on the housing's end, an L-shaped handle wound round */}
      {s.crank >= 0 && (
        <group position={[MX,GY,1.25]} rotation={[0, 0, (t - s.crank) * 3.2]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.12]}><cylinderGeometry args={[0.018, 0.018, 0.24, 12]} /><meshStandardMaterial color="#c9ced3" metalness={0.8} roughness={0.3} /></mesh>
          <mesh position={[0.11, 0, 0.24]}><boxGeometry args={[0.24, 0.03, 0.03]} /><meshStandardMaterial color="#c9ced3" metalness={0.8} roughness={0.3} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0.22, 0, 0.32]}><cylinderGeometry args={[0.022, 0.022, 0.16, 12]} /><meshStandardMaterial color="#c1121f" roughness={0.5} /></mesh>
          {stage && (
            <group position={[0.22, 0, 0.34]} rotation={[0, 0, -(t - s.crank) * 3.2]}>
              <mesh><sphereGeometry args={[0.05, 14, 10]} /><meshStandardMaterial color="#3a3226" roughness={0.8} /></mesh>
              <mesh position={[0.12, -0.12, 0.08]} rotation={[0.5, 0, 0.8]}><cylinderGeometry args={[0.04, 0.05, 0.3, 12]} /><meshStandardMaterial color="#ff6a00" roughness={0.7} /></mesh>
            </group>
          )}
        </group>
      )}
      {s.push > 0.02 && <Arrow from={[-1.4 + 0.15 * s.push, TOP + 0.3, 0.6]} dir={[1, -0.3, 0]} len={0.55} c="#ff2a1a" r={0.03} />}
    </group>
  );
};

// ------------------------------------------------------------------ the dark stage: a short length of track and the model
const SLEEPERS = Array.from({length: 16}, (_, i) => -3 + 0.025 + 0.65 * i);
const pathS: Path = (s) => ({x: 0, z: s, yaw: Math.PI});
const Stage: React.FC<{s: St; t: number; frame: number}> = ({s, t, frame}) => (
  <group position={STAGE}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#141a22" roughness={0.95} /></mesh>
    <mesh position={[0, 0.1, 2]} receiveShadow><boxGeometry args={[3.0, 0.2, 10.5]} /><meshStandardMaterial color="#3a3a3c" roughness={1} /></mesh>
    {SLEEPERS.map((z) => <mesh key={z} position={[0.3, TOP - 0.08, z]} castShadow receiveShadow><boxGeometry args={[3.2, 0.16, 0.26]} /><meshStandardMaterial color="#5f5b55" roughness={0.9} /></mesh>)}
    {[-G / 2, G / 2].map((o) => <Rail key={o} path={pathS} o={() => o} s1={-3.2} s2={7.2} step={20} />)}
    <Mesin s={s} t={t} frame={frame} stage />
    {/* the interlocking's view: a mini signal beside the machine */}
    <group position={[2.7, 0, 1.6]} scale={0.3}><Sinyal x={0} z={0} face={1} a={s.det ? 2 : 0} /></group>
  </group>
);

// ------------------------------------------------------------------ cameras: one shot per line, moving all through it
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
const wl = (v: V3): V3 => [W[0] + v[0], W[1] + v[1], W[2] + v[2]];
const sl = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
// on platform 2 by its north end (world coordinates), between the canopy's posts: the nose to the left, the signal ahead
const PLAT = (q: number): V3 => [-8.3, 2.9, 292 + 4 * q];
const shotAt = (tl: TL, t: number): Shot => {
  const b = tl.beat(t), u = clamp((t - tl.from(b)) / (tl.end(b) - tl.from(b)));
  if (b === 0) {
    if (t < tl.cut1) {
      // low by the toe, pushing in fast as the blades slide and the stone drops; then a slow drift round the gap
      const p = ramp(t, 0, 1.5), q = clamp((t - 1.5) / (tl.cut1 - 1.5));
      // from outside track 2, across the blades and the stone at the machine between the tracks
      // (looking along the rods: the stone in front, the blades across the frame, the machine behind)
      const cam = mix(mix([-4.4, 2.4, -0.2], [-2.1, 1.3, 0.25], p), [-1.9, 1.45, 0.9], q * 0.8);
      return {cam: wl(cam), at: wl(mix([0.9, 0.3, 0.5], [0.7, 0.35, 0.45], p)), fov: 46 - 4 * p, shadow: 6};
    }
    // the platform end: the waiting train's nose, the signal RED, the switch and its machine beyond
    const q = clamp((t - tl.cut1) / (tl.end(0) - tl.cut1));
    return {cam: PLAT(q), at: [-5.2, 2.4, 317], fov: 48, shadow: 30};
  }
  // the stage: from beyond the blades, looking across the track at the machine (blades at the bottom of the
  // portrait frame, the rods running up it, the open housing at the top)
  if (b === 1) {
    return {cam: sl([-1.6 + 0.3 * u, 3.0 - 0.3 * u, -0.9 + 2.4 * u]), at: sl([1.05, 0.4, 0.45]), fov: 44, shadow: 6, stage: true};
  }
  if (b === 2) {
    // closer: the lock above the rod's notch and the closed blade; the arrows push
    return {cam: sl([-0.7 + 0.2 * u, 1.9 - 0.1 * u, 1.4 - 0.9 * u]), at: sl([0.75, 0.42, 0.4]), fov: 44, shadow: 5, stage: true};
  }
  if (b === 3) {
    // the blue detection rod and its contact, the stone, the slipping clutch; then round to the crank and the signal
    // (after the stone drops, lower along the rods: the stone in front, the open contact and the clutch behind)
    const g = ramp(t, tl.gT - 0.2, 1.2), c = ramp(t, tl.tc - 0.6, 1.4);
    const camA: V3 = mix([-1.8 + 0.3 * u, 2.7, 2.2 - 0.4 * u], [-1.9, 1.5, 1.8], g), atA: V3 = mix([0.75, 0.3, 0.7], [0.5, 0.42, 0.6], g);
    const cam = mix(camA, [0.2, 1.7, 3.6], c), at = mix(atA, [1.9, 0.5, 1.2], c);
    return {cam: sl(cam), at: sl(at), fov: 44, shadow: 6, stage: true};
  }
  // 5: by the worker and the stone; then the platform end as the signal turns green and the train leaves; then a drone
  const pA = tl.k4 + 0.9, pB = Math.max(tl.t0 + 3.2, pA + 3);
  if (t < pA) {
    const q = clamp((t - tl.from(4)) / (pA - tl.from(4)));
    return {cam: wl([0.6 - 0.2 * q, 1.25 - 0.2 * q, -2.7 + 0.4 * q]), at: wl([-0.75, 0.45, 0.5]), fov: 44, shadow: 6};
  }
  if (t < pB) {
    const q = clamp((t - pA) / (pB - pA));
    return {cam: PLAT(0.6 - 0.6 * q), at: [-5.2, 2.4 + q, 317 + 2 * q], fov: 48, shadow: 30};
  }
  const q = clamp((t - pB) / (tl.length - pB));
  // drone: rising beside track 2 over the machine as the train takes the crossover
  return {cam: wl([-4.5 - 2 * q, 2.5 + 18 * smooth(q), -9 - 5 * q]), at: wl([1.2 + q, 0.3, 3 + 6 * q]), fov: 50, shadow: 40};
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = shot.stage ? 0.05 : 0.08; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.shadow, s = tl.state(t), fr = tl.front(t);
  return (
    <>
      {shot.stage ? <color attach="background" args={['#0c1016']} /> : <Sky />}
      <fog attach="fog" args={[shot.stage ? '#0c1016' : '#d4e2ec', shot.stage ? 30 : 150, shot.stage ? 120 : 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', shot.stage ? 0.8 : 1.0]} />
      <ambientLight intensity={shot.stage ? 0.7 : 0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - (shot.stage ? 6 : 60), shot.stage ? 14 : 70, f[2] - (shot.stage ? 8 : -45)]} target-position={f} intensity={shot.stage ? 2.6 : 3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? (
        <>
          <pointLight position={[STAGE[0] - 2, 4, STAGE[2] - 3]} intensity={18} distance={20} color="#bcd6ff" />
          <pointLight position={[STAGE[0] + 3, 3, STAGE[2] + 4]} intensity={12} distance={16} color="#ffe2c0" />
          <Stage s={s} t={t} frame={frame} />
        </>
      ) : (
        <DuniaKereta frame={frame} t={t} palangAt={tl.palang} kereta={tl.ada(t)} views={views}>
          <Train path={pathX} front={fr} frame={frame} cars={CARS} />
          {/* the crossover's rails from the switch over to track 1 */}
          {[-G / 2, G / 2].map((o) => <Rail key={o} path={pathX} o={() => o} s1={ZT + BL} s2={ZT + LX} dense={() => true} step={1.5} />)}
          <group position={W}><Mesin s={s} t={t} frame={frame} stage={false} /></group>
          {/* the worker: crouched by the toe, lifting the stone out */}
          {tl.beat(t) === 4 && <PersonReal pose={t < tl.lift ? 'jongkok' : 'mengangkat'} u={ramp(t, tl.lift, 1.2)} frame={frame} position={wl([-1.45 - 1.8 * ramp(t, tl.k4 + 0.2, 1.2), 0, 0.5])} rotationY={Math.PI / 2} />}
        </DuniaKereta>
      )}
    </>
  );
};

// ------------------------------------------------------------------ one key word on screen at a time
const KATA = (tl: TL, t: number): {text: string; c: string; at: number} | null => {
  const b = tl.beat(t);
  if (b === 0) return t >= tl.cut1 ? {text: 'MERAH', c: '#ff4a3a', at: tl.cut1} : t >= tl.tJam ? {text: 'KERIKIL!', c: '#ffffff', at: tl.tJam} : null;
  if (b === 1) return t >= tl.k1 ? {text: 'MOTOR + RODA GIGI', c: '#ffb04a', at: tl.k1} : null;
  if (b === 2) return t >= tl.k2 ? {text: 'DIKUNCI', c: '#ffd23a', at: tl.k2} : null;
  if (b === 3) return t >= tl.tc ? {text: 'ENGKOL TANGAN', c: '#ffffff', at: tl.tc} : t >= tl.tS ? {text: 'BELUM RAPAT', c: '#ff4a3a', at: tl.tS}
    : t >= tl.from(3) + 0.4 ? {text: 'BATANG PEMERIKSA', c: '#5ab8ff', at: tl.from(3) + 0.4} : null;
  return t >= tl.tG ? {text: 'HIJAU', c: '#3dff7a', at: tl.tG} : t >= tl.k4 ? {text: 'RAPAT + TERKUNCI', c: '#ffd23a', at: tl.k4} : null;
};
const Overlay: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const kata = KATA(tl, t);
  if (!kata) return null;
  const pop = 1 + 0.18 * (1 - Math.min((t - kata.at) / 0.25, 1));
  return (
    <AbsoluteFill style={{pointerEvents: 'none', fontFamily: 'sans-serif'}}>
      <div style={{position: 'absolute', top: 250, width: '100%', textAlign: 'center', fontWeight: 900, fontSize: 92 * pop, color: kata.c,
        textShadow: '0 0 24px rgba(0,0,0,0.6), 0 6px 0 rgba(0,0,0,0.55)', letterSpacing: 2}}>{kata.text}</div>
    </AbsoluteFill>
  );
};

export const MesinWesel: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const t = frame / fps, fr = (s: number) => Math.max(0, Math.round(s * fps));
  const S = (at: number, name: string, v: number, k?: string, dur?: number) =>
    <Sequence key={k ?? `${name}${at}`} from={fr(at)} durationInFrames={dur ? fr(dur) : undefined}><Audio src={staticFile(`sfx/${name}.wav`)} volume={v} /></Sequence>;
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} />
      </ThreeCanvas>
      <Overlay t={t} tl={tl} />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.4} /></Sequence>
      {S(0, 'machine', 0.25, 'm0', 1.4)}
      {S(0.7, 'drop', 0.35)}
      {S(tl.tJam - 0.05, 'metal', 0.35)}
      {S(tl.key(0) - 0.05, 'wrong', 0.3)}
      {S(tl.k1 - 0.05, 'machine', 0.3, 'm1', 3)}
      {S(tl.k2 - 0.02, 'metal', 0.4)}
      {tl.push.map((p, i) => S(p + 0.2, 'hit', 0.3, `p${i}`))}
      {S(tl.gT - 0.05, 'drop', 0.4)}
      {S(tl.tS - 0.1, 'rantai', 0.3, 'slip', Math.max(tl.tc - tl.tS, 0.5))}
      {S(tl.tc, 'clock', 0.25)}
      {S(tl.k4 - 0.02, 'slam', 0.45)}
      {S(tl.tG - 0.05, 'correct', 0.3)}
      {S(tl.t0, 'kereta', 0.35)}
      {[1, 2, 3, 4].map((i) => S(tl.from(i), 'whoosh', 0.15, `w${i}`))}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
