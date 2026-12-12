import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {PROPS} from '../kit3d/props';
import {SoftCaptions} from '../scene3d';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Rod, Sky, TRAIN, Train, Trees, bedShape, captionLines, makeTextures, viewsOf} from './dunia';

// Mechanism: the automatic level crossing and its track circuit. Who lowers the barrier while the train is still far
// away? The train itself. Beats (motion on each line's key word): 1 the lights flash and the barrier swings down in
// front of a stopped car while a headlight is only a dot far down the line; 2 a small current runs from one rail to the
// other through a relay, which is held up (track clear); 3 a wheelset rolls in and its steel axle short-circuits the
// rails, the current takes the shortcut, the relay coil goes dark; 4 the relay's armature drops and that contact rings
// the bell, flashes the lamps and drives the barrier motor; 5 the last coach clears the crossing, the barrier rises,
// then a cut back to the flashing lamps of the hook (the loop).
// Coordinates: the line runs along z (trains travel towards -z), the road crosses it along x at z = 0.

const S0 = -480, S1 = 220;
const path: Path = (s) => ({x: 0, z: -s, yaw: 0});
const V0 = 20;                                   // the train's drawn speed (m/s)
const CARS = 3;
const TRAIN_L = TRAIN.loco!.len + 0.8 + CARS * (TRAIN.carL + 0.8);
const STAGE: V3 = [3000, 0, 0];
const ROAD_W = 8;
const LOOP = 0.8;                                // the closing cut back to the hook's flashing lamps (s)

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
export const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const up = key(4) + 0.5;                       // the last coach is clear: the barrier rises
  return {at, key, length: n.length, seed: n.seed ?? 0,
    // the last coach's tail is 3 m past the crossing on the closing line's key word
    nose: (t: number) => 3 + TRAIN_L + V0 * (t - key(4)),
    // the world barrier: down in the hook, up again after the train
    palang: (t: number) => ramp(t, 0.1, Math.max(key(0) - 0.3, 1.3)) * (1 - ramp(t, up, 1.4)),
    flash: (t: number) => t < up + 1.0 || t > n.length - LOOP,
    car: (t: number) => 8 + 5 * (1 - ramp(t, 0, 1.5)) ** 2,   // the first car rolls up and stops behind the line
    arus: (t: number) => ramp(t, key(1) - 0.2, 0.6),            // the current switches on
    axle: (t: number) => 8.5 - 7.5 * ramp(t, key(2) - 1.0, 1.15) - 0.25 * Math.max(t - key(2) - 0.2, 0),
    shunt: (t: number) => ramp(t, key(2) - 0.15, 0.45),         // the axle takes the current
    jatuh: (t: number) => ramp(t, key(3) - 0.1, 0.22),          // the armature drops
    sinyal: (t: number) => ramp(t, key(3) + 0.1, 0.8),          // the signal runs to bell, lamps, motor
    motor: (t: number) => ramp(t, key(3) + 0.7, 1.6)};          // the stage barrier turns down 90 degrees
};
type TL = ReturnType<typeof timeline>;

const blinkOn = (t: number, side: number) => (Math.floor(t * 2.6) % 2 === 0) === (side > 0);

// ------------------------------------------------------------------ the crossing equipment (world and stage)
// A striped barrier arm: red and white segments on a counterweighted hub; angle 0 = up, 1 = down (horizontal, -z)
const Lengan: React.FC<{down: number; len: number; r?: number}> = ({down, len, r = 0.07}) => (
  <group rotation={[-Math.PI / 2 * down, 0, 0]}>
    {Array.from({length: 8}, (_, k) => (
      <mesh key={k} position={[0, (k + 0.5) * len / 8, 0]} castShadow>
        <boxGeometry args={[r * 1.1, len / 8, r * 2]} />
        <meshStandardMaterial color={k % 2 ? '#f4f4f0' : '#d3202a'} roughness={0.5} emissive={k % 2 ? '#222' : '#300'} />
      </mesh>
    ))}
    <mesh position={[0, -0.35, 0]} castShadow><boxGeometry args={[r * 2.4, 0.6, r * 3.4]} /><meshStandardMaterial color="#2c3036" metalness={0.6} roughness={0.4} /></mesh>
  </group>
);

// the crossing signal: grey mast, white crossbuck, two red lamps flashing in turn behind black hoods, a bell on top,
// the barrier motor box at the foot with the arm on its shaft. Faces +x (the traffic coming from +x).
const Tiang: React.FC<{t: number; down: number; flash: boolean; armLen?: number; motorLit?: number; bellShake?: number}> =
  ({t, down, flash, armLen = 4.2, motorLit = 0, bellShake = 0}) => (
    <group>
      <mesh position={[0, 0.08, 0]} receiveShadow><boxGeometry args={[0.9, 0.16, 0.9]} /><meshStandardMaterial color="#9a9a94" roughness={1} /></mesh>
      <mesh position={[0, 1.7, 0]} castShadow><cylinderGeometry args={[0.07, 0.09, 3.4, 14]} /><meshStandardMaterial color="#8d939a" metalness={0.7} roughness={0.35} /></mesh>
      {/* crossbuck */}
      {[1, -1].map((sd) => (
        <mesh key={sd} position={[0.1, 3.05, 0]} rotation={[sd * Math.PI / 4, 0, 0]} castShadow>
          <boxGeometry args={[0.04, 1.25, 0.2]} /><meshStandardMaterial color="#f6f6f2" roughness={0.5} />
        </mesh>
      ))}
      {[1, -1].map((sd) => <mesh key={`r${sd}`} position={[0.115, 3.05, 0]} rotation={[sd * Math.PI / 4, 0, 0]}><boxGeometry args={[0.01, 1.25, 0.05]} /><meshStandardMaterial color="#c2272d" /></mesh>)}
      {/* lamp bar and the two lamps */}
      <mesh position={[0.08, 2.25, 0]}><boxGeometry args={[0.08, 0.1, 1.2]} /><meshStandardMaterial color="#222" metalness={0.4} /></mesh>
      {[1, -1].map((sd) => {
        const on = flash && blinkOn(t, sd);
        return (
          <group key={sd} position={[0.16, 2.25, sd * 0.42]}>
            <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.27, 0.27, 0.08, 24]} /><meshStandardMaterial color="#111" roughness={0.6} /></mesh>
            <mesh position={[0.06, 0, 0]} scale={[0.45, 1, 1]}><sphereGeometry args={[0.17, 18, 12]} /><meshBasicMaterial color={on ? '#ff2a1a' : '#3a0d0a'} toneMapped={false} /></mesh>
            {on && <mesh position={[0.1, 0, 0]}><sphereGeometry args={[0.42, 16, 12]} /><meshBasicMaterial color="#ff3a20" transparent opacity={0.28} depthWrite={false} toneMapped={false} /></mesh>}
            <mesh position={[0.1, 0.17, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.2, 0.22, 16, 1, true, 0, Math.PI]} /><meshStandardMaterial color="#111" side={THREE.DoubleSide} /></mesh>
          </group>
        );
      })}
      {/* the bell */}
      <group position={[0, 3.62, 0]} rotation={[bellShake * Math.sin(t * 90) * 0.12, 0, 0]}>
        <mesh><sphereGeometry args={[0.17, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#c9a227" metalness={0.8} roughness={0.25} emissive="#ffb000" emissiveIntensity={bellShake * 0.8} side={THREE.DoubleSide} /></mesh>
      </group>
      {/* the barrier motor and its arm */}
      <mesh position={[0.05, 0.75, 0]} castShadow><boxGeometry args={[0.5, 1.0, 0.55]} /><meshStandardMaterial color="#d8dadc" metalness={0.3} roughness={0.5} emissive="#ff9a1a" emissiveIntensity={motorLit * 0.5} /></mesh>
      <group position={[0.38, 1.0, 0]}><Lengan down={down} len={armLen} /></group>
    </group>
  );

// ------------------------------------------------------------------ the explainer stage
// Two rails along z (a real flat-bottom profile) on sleepers; at the near end a battery feeds rail to rail, at the
// far end a track relay (coil, yoke, hinged armature, contacts in a glass case) is wired across the rails. Beyond the
// relay stands a little crossing signal whose bell, lamps and barrier motor that relay's contact drives.
const RAIL_X = G / 2, RAIL_TOP = 0.17, WHEEL_R = 0.45;
const Z_BAT = 4.3, Z_REL = -5.6, RELAY_Z = -6.5;
const railShape = (() => {
  const s = new THREE.Shape(), p: [number, number][] = [[-0.075, 0], [0.075, 0], [0.075, 0.022], [0.02, 0.04], [0.016, 0.12],
    [0.036, 0.128], [0.036, 0.17], [-0.036, 0.17], [-0.036, 0.128], [-0.016, 0.12], [-0.02, 0.04], [-0.075, 0.022]];
  p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return s;
})();
const wheelGeo = (() => {
  const pts = [[0.07, -0.065], [0.4, -0.065], [0.44, 0.02], [0.5, 0.035], [0.51, 0.06], [0.44, 0.07], [0.12, 0.07]].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, 40);
})();

// a point along a polyline at fraction f (0..1)
const along = (pts: V3[], f: number): V3 => {
  const lens = pts.slice(1).map((b, i) => Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1], b[2] - pts[i][2]));
  let d = f * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const u = Math.min(d / lens[i], 1), a = pts[i], b = pts[i + 1];
      return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    }
    d -= lens[i];
  }
  return pts[pts.length - 1];
};
const lengthOf = (pts: V3[]) => pts.slice(1).reduce((a, b, i) => a + Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1], b[2] - pts[i][2]), 0);

// current: bright cyan beads running along a route (spacing ~0.32 m)
const Arus: React.FC<{route: V3[]; t: number; a: number; c?: string; v?: number}> = ({route, t, a, c = '#3ff0ff', v = 1.6}) => {
  if (a <= 0.02) return null;
  const L = lengthOf(route), n = Math.max(Math.floor(L / 0.32), 2);
  return (
    <>
      {Array.from({length: n}, (_, k) => {
        const f = ((k / n + t * v / L) % 1 + 1) % 1;
        return <mesh key={k} position={along(route, f)}><sphereGeometry args={[0.055, 10, 8]} /><meshBasicMaterial color={c} transparent opacity={a} toneMapped={false} /></mesh>;
      })}
    </>
  );
};
// a wire drawn as a thin rod chain
const Kabel: React.FC<{route: V3[]; c?: string; glow?: number; r?: number}> = ({route, c = '#3b3f45', glow = 0, r = 0.022}) => (
  <>{route.slice(1).map((b, i) => <Rod key={i} a={route[i]} b={b} r={r} c={c} glow={glow} />)}</>
);
// a lit line growing along a route up to fraction p (the relay's signal)
const Sinyal: React.FC<{route: V3[]; p: number}> = ({route, p}) => {
  if (p <= 0) return null;
  const n = 24, pts = Array.from({length: n + 1}, (_, k) => along(route, p * k / n));
  return <>{pts.slice(1).map((b, i) => (
    <mesh key={i} position={[(pts[i][0] + b[0]) / 2, (pts[i][1] + b[1]) / 2, (pts[i][2] + b[2]) / 2]}
      quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - pts[i][0], b[1] - pts[i][1], b[2] - pts[i][2]).normalize())}>
      <cylinderGeometry args={[0.035, 0.035, Math.hypot(b[0] - pts[i][0], b[1] - pts[i][1], b[2] - pts[i][2]) + 0.01, 8]} /><meshBasicMaterial color="#ffd21f" toneMapped={false} />
    </mesh>
  ))}</>;
};

const Relai: React.FC<{energy: number; jatuh: number}> = ({energy, jatuh}) => {
  const ang = -0.36 * jatuh;     // ~20 degrees down
  return (
    <group>
      {/* bakelite base and back plate */}
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow><boxGeometry args={[1.1, 0.1, 1.3]} /><meshStandardMaterial color="#231d18" roughness={0.7} /></mesh>
      {/* the yoke: a soft-iron L, top bar and the leg the armature hangs from */}
      <mesh position={[0, 1.45, 0]} castShadow><boxGeometry args={[0.5, 0.08, 1.0]} /><meshStandardMaterial color="#6b7077" metalness={0.75} roughness={0.35} /></mesh>
      <mesh position={[0, 0.78, 0.46]} castShadow><boxGeometry args={[0.5, 1.4, 0.08]} /><meshStandardMaterial color="#6b7077" metalness={0.75} roughness={0.35} /></mesh>
      {/* the coil: copper windings round an iron core, lit while the current holds it */}
      <group position={[0, 1.13, -0.12]}>
        <mesh castShadow><cylinderGeometry args={[0.24, 0.24, 0.5, 28]} />
          <meshStandardMaterial color={energy > 0.5 ? '#6ff0ff' : '#b8692d'} metalness={0.6} roughness={0.35} emissive="#20c8ff" emissiveIntensity={energy * 1.8} /></mesh>
        {[-0.18, -0.06, 0.06, 0.18].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.245, 0.012, 6, 28]} /><meshStandardMaterial color="#7a3f17" metalness={0.6} roughness={0.4} /></mesh>)}
        <mesh position={[0, -0.3, 0]}><cylinderGeometry args={[0.09, 0.09, 0.12, 16]} /><meshStandardMaterial color="#888d94" metalness={0.8} roughness={0.3} /></mesh>
      </group>
      {/* the armature: a plate hinged on the yoke leg; pulled up to the pole while the coil is lit, it drops when not */}
      <group position={[0, 0.79, 0.42]} rotation={[ang, 0, 0]}>
        <mesh position={[0, -0.03, -0.45]} castShadow><boxGeometry args={[0.42, 0.06, 0.9]} />
          <meshStandardMaterial color={jatuh > 0.05 ? '#ffb347' : '#9aa1a9'} metalness={0.7} roughness={0.3} emissive="#ff8a00" emissiveIntensity={jatuh * 1.4} /></mesh>
        <mesh position={[0, -0.03, -0.93]}><boxGeometry args={[0.1, 0.05, 0.12]} /><meshStandardMaterial color="#d8b04a" metalness={0.9} roughness={0.2} /></mesh>
      </group>
      <mesh position={[0, 0.79, 0.42]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 0.56, 12]} /><meshStandardMaterial color="#444" metalness={0.8} /></mesh>
      {/* contacts: front (above the armature tip, closed while held = track clear, green) and back (below, closed when dropped) */}
      <mesh position={[0, 0.88, -0.56]}><boxGeometry args={[0.12, 0.04, 0.14]} /><meshStandardMaterial color="#d8b04a" metalness={0.9} roughness={0.2} /></mesh>
      <mesh position={[0, 0.98, -0.56]}><boxGeometry args={[0.04, 0.2, 0.04]} /><meshStandardMaterial color="#d8b04a" metalness={0.9} /></mesh>
      <mesh position={[0, 0.42, -0.56]}><boxGeometry args={[0.12, 0.04, 0.14]} /><meshStandardMaterial color="#d8b04a" metalness={0.9} roughness={0.2} /></mesh>
      <mesh position={[0, 0.25, -0.56]}><boxGeometry args={[0.04, 0.32, 0.04]} /><meshStandardMaterial color="#d8b04a" metalness={0.9} /></mesh>
      {/* the indicator lamps on the case: green = clear, red = occupied */}
      <mesh position={[-0.3, 1.75, -0.45]}><sphereGeometry args={[0.1, 16, 12]} /><meshBasicMaterial color={energy > 0.5 && jatuh < 0.5 ? '#2bff6a' : '#0f3a1c'} toneMapped={false} /></mesh>
      <mesh position={[0.3, 1.75, -0.45]}><sphereGeometry args={[0.1, 16, 12]} /><meshBasicMaterial color={jatuh > 0.5 ? '#ff2a1a' : '#3a0d0a'} toneMapped={false} /></mesh>
      {/* the glass case */}
      <mesh position={[0, 0.98, 0]}><boxGeometry args={[1.1, 1.75, 1.3]} /><meshStandardMaterial color="#cfe3f2" transparent opacity={0.07} depthWrite={false} /></mesh>
      <lineSegments position={[0, 0.98, 0]}><edgesGeometry args={[new THREE.BoxGeometry(1.1, 1.75, 1.3)]} /><lineBasicMaterial color="#6fb6e8" /></lineSegments>
    </group>
  );
};

const Roda: React.FC<{z: number; spin: number; spark: number; t: number}> = ({z, spin, spark, t}) => (
  <group position={[0, RAIL_TOP + WHEEL_R, z]}>
    <group rotation={[-spin, 0, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.075, 0.075, G + 0.5, 16]} />
        <meshStandardMaterial color={spark > 0.5 ? '#9be9ff' : '#7d838a'} metalness={0.85} roughness={0.3} emissive="#2fd2ff" emissiveIntensity={spark * 1.6} /></mesh>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * RAIL_X, 0, 0]} rotation={[0, 0, sd > 0 ? Math.PI / 2 : -Math.PI / 2]}>
          <mesh geometry={wheelGeo} castShadow><meshStandardMaterial color="#a9aeb4" metalness={0.85} roughness={0.28} side={THREE.DoubleSide} /></mesh>
          <mesh position={[0, 0.072, 0]} rotation={[0, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 0.02, 20]} /><meshStandardMaterial color="#4b5057" metalness={0.7} /></mesh>
          {[0, 1, 2, 3, 4, 5].map((k) => <mesh key={k} position={[Math.cos(k * 1.047) * 0.29, 0.07, Math.sin(k * 1.047) * 0.29]}><cylinderGeometry args={[0.04, 0.04, 0.02, 10]} /><meshStandardMaterial color="#3a3e44" /></mesh>)}
        </group>
      ))}
    </group>
    {/* sparks where wheel meets rail */}
    {spark > 0.05 && [-1, 1].map((sd) => rand(Math.floor(t * 24) + sd * 7) > 0.35 && (
      <group key={sd} position={[sd * RAIL_X, -WHEEL_R + 0.01, 0]}>
        <mesh><sphereGeometry args={[0.09 + 0.06 * rand(Math.floor(t * 24) + sd), 10, 8]} /><meshBasicMaterial color="#e8fbff" toneMapped={false} /></mesh>
        <mesh><sphereGeometry args={[0.22, 10, 8]} /><meshBasicMaterial color="#5fe6ff" transparent opacity={0.35} depthWrite={false} toneMapped={false} /></mesh>
      </group>
    ))}
  </group>
);

const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const arus = tl.arus(t), shunt = tl.shunt(t), jatuh = tl.jatuh(t), sinyal = tl.sinyal(t), motor = tl.motor(t);
  const az = tl.axle(t), energy = arus * (1 - shunt);
  const railGeo = useMemo(() => new THREE.ExtrudeGeometry(railShape, {depth: 14, bevelEnabled: false}), []);
  const sleepers = useMemo(() => Array.from({length: 23}, (_, k) => ({p: [0, -0.06, Z_REL + 0.1 + k * 0.6] as V3})), []);
  const bat: V3 = [1.9, 0, Z_BAT], plus: V3 = [1.72, 0.62, Z_BAT], minus: V3 = [2.08, 0.62, Z_BAT];
  const relay: V3 = [0, 0, RELAY_Z];
  const coilA: V3 = [-0.24, 1.13, RELAY_Z - 0.12], coilB: V3 = [0.24, 1.13, RELAY_Z - 0.12];
  const top = (x: number, z: number): V3 => [x, RAIL_TOP + 0.01, z];
  // wiring
  const wPlus: V3[] = [plus, [1.72, 0.9, Z_BAT], [-RAIL_X, 0.9, Z_BAT], top(-RAIL_X, Z_BAT)];
  const wMinus: V3[] = [top(RAIL_X, Z_BAT + 0.2), [RAIL_X + 0.2, 0.75, Z_BAT + 0.2], [2.08, 0.75, Z_BAT + 0.2], minus];
  const wA: V3[] = [top(-RAIL_X, Z_REL), [-RAIL_X, 0.5, Z_REL - 0.2], [-0.5, 1.13, RELAY_Z - 0.12], coilA];
  const wB: V3[] = [coilB, [0.5, 1.13, RELAY_Z - 0.12], [RAIL_X, 0.5, Z_REL - 0.2], top(RAIL_X, Z_REL)];
  const full: V3[] = [...wPlus, top(-RAIL_X, Z_REL), ...wA, [0, 1.4, RELAY_Z - 0.12], ...wB, top(RAIL_X, Z_BAT + 0.2), ...wMinus.slice(1)];
  const zs = Math.min(az, Z_BAT - 0.1);
  const short: V3[] = [...wPlus, top(-RAIL_X, zs), [-RAIL_X + 0.1, RAIL_TOP + WHEEL_R, zs], [RAIL_X - 0.1, RAIL_TOP + WHEEL_R, zs], top(RAIL_X, zs), top(RAIL_X, Z_BAT + 0.2), ...wMinus.slice(1)];
  // the signal mast beyond the relay, and the relay's back contact out to bell, lamps and motor
  const MAST: V3 = [0, 0, RELAY_Z - 2.0];
  const contact: V3 = [0.1, 0.42, RELAY_Z - 0.56];
  const sig = (to: V3): V3[] => [contact, [0.7, 0.42, RELAY_Z - 0.6], [0.7, to[1], to[2] + 0.6], to];
  const toBell: V3 = [MAST[0] + 0.1, 3.62, MAST[2]], toLamp: V3 = [MAST[0] + 0.2, 2.25, MAST[2]], toMotor: V3 = [MAST[0] + 0.3, 0.75, MAST[2]];
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[40, 32, 16]} /><meshBasicMaterial color="#0d1a27" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.14, -1]} receiveShadow><circleGeometry args={[13, 48]} /><meshStandardMaterial color="#142636" roughness={0.9} /></mesh>
      <gridHelper args={[26, 52, '#24435f', '#1c3449']} position={[0, -0.13, -1]} />
      {/* sleepers and two semi-transparent rails; red insulated joints mark the block's near end */}
      <Many at={sleepers}><boxGeometry args={[2.5, 0.12, 0.24]} /><meshStandardMaterial color="#5e4a36" roughness={0.9} transparent opacity={0.8} /></Many>
      {[-RAIL_X, RAIL_X].map((x) => (
        <mesh key={x} geometry={railGeo} position={[x, 0, Z_REL]}>
          <meshStandardMaterial color="#c9d2da" metalness={0.8} roughness={0.25} transparent opacity={0.55} emissive="#1aa8d0" emissiveIntensity={arus * 0.25} />
        </mesh>
      ))}
      {[-RAIL_X, RAIL_X].map((x) => <mesh key={`j${x}`} position={[x, 0.1, Z_BAT + 0.6]}><boxGeometry args={[0.2, 0.2, 0.08]} /><meshStandardMaterial color="#d3202a" roughness={0.6} /></mesh>)}
      {/* battery */}
      <group position={bat}>
        <mesh position={[0, 0.28, 0]} castShadow><boxGeometry args={[0.8, 0.56, 0.5]} /><meshStandardMaterial color="#1e2126" roughness={0.5} /></mesh>
        <mesh position={[0, 0.58, 0]}><boxGeometry args={[0.82, 0.06, 0.52]} /><meshStandardMaterial color="#3a3f47" roughness={0.5} /></mesh>
        <mesh position={[0, 0.3, 0.255]}><boxGeometry args={[0.6, 0.18, 0.01]} /><meshStandardMaterial color="#f2c214" emissive="#5a4500" /></mesh>
        <mesh position={[-0.18, 0.66, 0]}><cylinderGeometry args={[0.05, 0.05, 0.1, 12]} /><meshStandardMaterial color="#d3202a" emissive="#600" /></mesh>
        <mesh position={[0.18, 0.66, 0]}><cylinderGeometry args={[0.05, 0.05, 0.1, 12]} /><meshStandardMaterial color="#222" /></mesh>
      </group>
      <Kabel route={wPlus} c="#b0302a" /><Kabel route={wMinus} c="#30343a" /><Kabel route={wA} c="#b0302a" /><Kabel route={wB} c="#30343a" />
      {/* the current: the full loop through the relay while the block is clear, the shortcut through the axle after */}
      <Arus route={full} t={t} a={arus * (1 - shunt)} />
      <Arus route={short} t={t} a={arus * shunt} v={2.4} />
      <group position={relay}><Relai energy={energy} jatuh={jatuh} /></group>
      <Roda z={az} spin={az / WHEEL_R} spark={shunt * (az < Z_BAT ? 1 : 0)} t={t} />
      {/* the crossing signal it drives */}
      <group position={MAST} rotation={[0, 0, 0]}>
        <Tiang t={t} down={motor} flash={sinyal > 0.6} armLen={1.6} motorLit={sinyal > 0.95 ? 1 : 0} bellShake={sinyal > 0.4 ? 1 : 0} />
        {/* the barrier motor's gear on the shaft */}
        <group position={[0.34, 1.0, 0]} rotation={[-Math.PI / 2 * motor, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.2, 0.06, 24]} /><meshStandardMaterial color="#c9a227" metalness={0.8} roughness={0.3} emissive="#ff9a1a" emissiveIntensity={sinyal > 0.95 ? 0.8 : 0} /></mesh>
          {Array.from({length: 12}, (_, k) => <mesh key={k} position={[0, Math.cos(k * 0.5236) * 0.22, Math.sin(k * 0.5236) * 0.22]} rotation={[k * 0.5236, 0, 0]}><boxGeometry args={[0.06, 0.06, 0.05]} /><meshStandardMaterial color="#c9a227" metalness={0.8} roughness={0.3} /></mesh>)}
        </group>
      </group>
      <Kabel route={sig(toBell)} c="#5a5020" r={0.015} /><Kabel route={sig(toLamp)} c="#5a5020" r={0.015} /><Kabel route={sig(toMotor)} c="#5a5020" r={0.015} />
      <Sinyal route={sig(toBell)} p={sinyal} /><Sinyal route={sig(toLamp)} p={sinyal} /><Sinyal route={sig(toMotor)} p={sinyal} />
      <pointLight position={[3, 4, 3]} intensity={30} distance={18} color="#fff4e6" />
      <pointLight position={[3, 3.5, RELAY_Z - 1]} intensity={22} distance={12} color="#fff4e6" />
      <pointLight position={[-3, 2, 0]} intensity={10} distance={14} color="#7fb6ff" />
    </group>
  );
};

// ------------------------------------------------------------------ the world: a straight line and a busy road across it
const sleeperLayout = () => {
  const out: {p: V3; s: V3; ry: number}[] = [];
  for (let s = S0; s < S1; s += 0.62) { const p = path(s); out.push({p: [p.x, 0.03, p.z], s: [2.6, 1, 1], ry: -p.yaw}); }
  return out;
};
const treeLayout = () => {
  const out: {p: V3; s: V3}[] = [];
  for (let i = 0; out.length < 260 && i < 4000; i++) {
    const x = -180 + rand(i + 11) * 400, z = -320 + rand(i + 23) * 640, h = 6 + rand(i + 37) * 9;
    if (Math.abs(x) > 16 && Math.abs(z) > 14) out.push({p: [x, h * 0.62, z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  return out;
};

// the road: asphalt, a dashed centre line, stop lines, and the planked crossing between the rails
const Jalan: React.FC = () => (
  <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]} receiveShadow><planeGeometry args={[420, ROAD_W]} /><meshStandardMaterial color="#3f4247" roughness={0.95} /></mesh>
    {Array.from({length: 60}, (_, k) => -177 + k * 6).filter((x) => Math.abs(x) > 5).map((x) => (
      <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.06, 0]}><planeGeometry args={[3, 0.15]} /><meshStandardMaterial color="#e8e6dc" roughness={0.8} /></mesh>
    ))}
    {[[5.4, 2], [-5.4, -2]].map(([x, z]) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.061, z]}><planeGeometry args={[0.4, ROAD_W / 2 - 0.2]} /><meshStandardMaterial color="#f4f4ee" roughness={0.8} /></mesh>)}
    <mesh position={[0, 0.48, 0]} receiveShadow><boxGeometry args={[G - 0.15, 0.06, ROAD_W]} /><meshStandardMaterial color="#5a5048" roughness={0.9} /></mesh>
    {[-1, 1].map((sd) => <mesh key={sd} position={[sd * (G / 2 + 0.55), 0.3, 0]} receiveShadow><boxGeometry args={[0.95, 0.42, ROAD_W]} /><meshStandardMaterial color="#4a4d52" roughness={0.95} /></mesh>)}
  </>
);

type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  const hook = (u: number): Shot => ({cam: [16 - 3.2 * u, 3.4, 4.3], at: [3.6, 1.8, 3.0], fov: 50 - 4 * u, shadow: 30});
  return [
    // the hook: behind the car that rolls up and stops, pushing in on the flashing lamps and the arm swinging down
    {from: 0, look: (_u, t) => hook(ramp(t, 0, 2.2))},
    // the stage: battery, rails, relay held up (current flowing)
    {from: tl.at(1) - 0.1, look: (u) => ({cam: st([2.8 - 0.3 * u, 5.2, 4.6 - 0.5 * u]), at: st([0, 0.8, -4.0]), fov: 48, shadow: 12, stage: true})},
    // the wheelset rolls in and shorts the rails
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([3.4 - 0.3 * u, 2.4, 6.4 - 0.5 * u]), at: st([0, 0.5, 0.8]), fov: 44, shadow: 10, stage: true})},
    // the relay drops; its contact drives bell, lamps and barrier motor
    {from: tl.at(3) - 0.1, look: (u) => ({cam: st([9.6 - 0.4 * u, 2.6, RELAY_Z - 1.1]), at: st([0, 1.45, RELAY_Z - 1.1]), fov: 48, shadow: 10, stage: true})},
    // the train rushes past the crossing and away, the last coach clears, the arm rises
    {from: tl.at(4) - 0.1, look: (u) => ({cam: [7 - 0.5 * u, 2.5, 14 - u], at: [0, 2.0, -10], fov: 50, shadow: 50})},
    // the loop: back to the hook's opening frame, the lamps starting to flash again
    {from: tl.length - LOOP, look: () => hook(0)},
  ];
};
const shotAt = (tl: TL, t: number) => {
  const shots = shotsOf(tl);
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].from) i++;
  const end = shots[i + 1]?.from ?? tl.length;
  return shots[i].look((t - shots[i].from) / (end - shots[i].from), t);
};

export const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const tex = useMemo(makeTextures, []);
  const beds = useMemo(() => [bedShape(path, S0, S1, G / 2 + 1.0), bedShape(path, S0, S1, G / 2 + 2.0)], []);
  const sleepers = useMemo(sleeperLayout, []), trees = useMemo(treeLayout, []);
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.05; cam.far = 1500;
  cam.updateProjectionMatrix();
  const S = shot.shadow, focus = shot.at;
  const down = tl.palang(t), flash = tl.flash(t), nose = tl.nose(t), head = path(nose);
  const queue: [number, number, number][] = [[tl.car(t), 2, Math.PI], [14, 2, Math.PI], [-8.2, -2, 0], [-13.6, -2, 0], [-19.2, -2, 0]];
  return (
    <>
      <Environment />
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 90, 640]} />
      <hemisphereLight args={['#cfe2ff', '#4f4636', 0.6]} />
      <directionalLight position={[focus[0] - 40, 38, focus[2] + 28]} target-position={focus} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={260} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Stage t={t} tl={tl} /> : (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow><planeGeometry args={[1600, 1600]} /><meshStandardMaterial map={tex.grass} roughness={1} /></mesh>
          <Trees layout={trees} views={views} />
          <Pemandangan frame={frame} seed={5 + tl.seed} views={views} />
          {beds.map((g, i) => (
            <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i ? -0.02 : 0.1, 0]} receiveShadow>
              <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={1} />
            </mesh>
          ))}
          <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.9} /></Many>
          <Rail path={path} o={() => -G / 2} s1={S0} s2={S1} step={1.5} />
          <Rail path={path} o={() => G / 2} s1={S0} s2={S1} step={1.5} />
          <Jalan />
          {/* the two crossing signals at opposite corners, their arms over the approach lanes */}
          <group position={[3.4, 0, ROAD_W / 2 + 0.5]}><Tiang t={t} down={down} flash={flash} motorLit={0} bellShake={flash ? 1 : 0} /></group>
          <group position={[-3.4, 0, -ROAD_W / 2 - 0.5]} rotation={[0, Math.PI, 0]}><Tiang t={t + 0.19} down={down} flash={flash} /></group>
          {/* the waiting traffic: cars and a motorbike stopped behind the stop lines */}
          {queue.map(([x, z, ry], i) => <group key={i} position={[x, 0.06, z]} rotation={[0, ry, 0]}><PROPS.mobil frame={frame} /></group>)}
          <group position={[6.3, 0.06, 0.6]} rotation={[0, Math.PI, 0]}><PROPS.motor frame={frame} /></group>
          <group position={[-6.4, 0.06, -3.3]}><PROPS.motor frame={frame} /></group>
          <Train path={path} front={nose} frame={frame} cars={CARS} />
          {/* the headlight, bright enough to read as a star far down the line */}
          {nose < -20 && <group position={[head.x, 2.2, head.z - 0.3]}>
            <mesh><sphereGeometry args={[0.5, 12, 10]} /><meshBasicMaterial color="#fffbe6" toneMapped={false} /></mesh>
            <mesh><sphereGeometry args={[Math.min(1.2 - nose * 0.012, 4.5), 16, 12]} /><meshBasicMaterial color="#fff2c0" transparent opacity={0.35} depthWrite={false} toneMapped={false} /></mesh>
          </group>}
        </>
      )}
    </>
  );
};

// on-screen labels on the stage, as the spec asks ("RUANG KOSONG", "KLIK")
const Label: React.FC<{text: string; color: string; o: number}> = ({text, color, o}) => o <= 0 ? null : (
  <div style={{position: 'absolute', top: 250, width: '100%', textAlign: 'center', opacity: o}}>
    <span style={{fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, fontSize: 92, color, letterSpacing: 4,
      padding: '10px 34px', borderRadius: 20, background: 'rgba(5,15,25,0.72)', border: `5px solid ${color}`}}>{text}</span>
  </div>
);

export const PalangPerlintasan: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const t = frame / fps;
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const k = (i: number) => tl.key(i);
  const fade = (a: number, b: number) => interpolate(t, [a, a + 0.15, b - 0.15, b], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} />
      </ThreeCanvas>
      <Label text="RUANG KOSONG" color="#2bff6a" o={fade(k(1) + 0.2, tl.at(2) - 0.1)} />
      <Label text="KLIK" color="#ffb347" o={fade(k(3) - 0.05, k(3) + 1.3)} />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.5} /></Sequence>
      <Sequence from={Math.round((k(0) - 0.6) * fps)}><Audio src={staticFile('sfx/bell.wav')} volume={0.3} /></Sequence>
      <Sequence from={Math.round((k(3) - 0.1) * fps)}><Audio src={staticFile('sfx/metal.wav')} volume={0.4} /></Sequence>
      <Sequence from={Math.round((k(4) - 1.6) * fps)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.35} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
