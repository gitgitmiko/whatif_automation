import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Sky, TOP, Trees, bedShape, captionLines, makeTextures, viewsOf} from './dunia';

// Mechanism: the rack railway (Riggenbach). Steel wheels on steel rails slip on a steep grade; a ladder-shaped rack
// laid between the rails gives a pinion under the locomotive something to climb.
// Beats (motion on each line's key word): 1 hook, a steam tank loco's driving wheels spin on the grade and it does not
// move; 2 the stage: friction (green) loses to the weight pulling down the slope (red), the wheels slip in place;
// 3 the rack rises up between the rails, its rungs lighting in turn up the slope; 4 the pinion drops into the rack (an
// orange flash), turns slowly and the whole loco climbs, the biting teeth lit; 5 back in the hills, the loco climbs the
// rack line, the camera pulling back, then a close cut of the turning pinion that loops into the hook's wheel.
// The world: a straight line, flat then climbing a ridge (the track sits in a group tilted about x; uphill is -z).

const A_W = 0.21;              // the world's grade, drawn steep (about 12 degrees) so it reads on a phone
const A_S = 0.26;              // the stage's grade (15 degrees)
const STAGE: V3 = [3000, 0, 0];
const path: Path = (s) => ({x: 0, z: -s, yaw: 0});
const RW = 0.5;                                        // driving wheel radius
const RP = 0.3, NT = 12, PITCH = 2 * Math.PI * RP / NT; // pinion pitch radius, teeth, rack pitch: the teeth mesh the rungs
const RAIL_TOP = TOP + 0.148, AXLE_Y = RAIL_TOP + RW;
const PITCH_Y = 0.56, PIN_Y = PITCH_Y + RP;            // the rack's pitch line and the pinion's axle
const HOOK_S = 30;                                     // where the hook's loco stands (no rack there)
const RACK_S = 55, END_S = 175;                        // the world's rack section
const UP_S = 70;                                       // where the closing loco starts climbing

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const LOCK = key(3), GO = LOCK + 0.35, V = 0.55;
  return {at, key, LOCK, GO, length: n.length, seed: n.seed ?? 0,
    slip: (t: number) => ramp(t, key(1) - 0.1, 1.0),           // friction shrinks, weight grows
    rise: (t: number) => ramp(t, key(2) - 0.45, 0.9),          // the rack comes up between the rails
    wave: (t: number) => (t - key(2) - 0.45) * 30,             // frames since the rung wave set off
    drop: (t: number) => ramp(t, LOCK - 0.5, 0.5),             // the pinion lowers into the rack
    climb: (t: number) => { const u = t - GO; return u <= 0 ? 0 : u < 0.8 ? V * u * u / 1.6 : V * (u - 0.4); },
    up: (t: number) => UP_S + 1.3 * Math.max(0, t - at(4) + 0.1)};
};
type TL = ReturnType<typeof timeline>;

// a point in a group tilted by a about x, then moved to o
const tilt = (a: number, o: V3 = [0, 0, 0]) => (v: V3): V3 =>
  [o[0] + v[0], o[1] + v[1] * Math.cos(a) - v[2] * Math.sin(a), o[2] + v[1] * Math.sin(a) + v[2] * Math.cos(a)];
const inWorld = tilt(A_W), inStage = tilt(A_S, STAGE);

// ------------------------------------------------------------------ the locomotive: a small 0-4-2 rack tank engine
const BLACK = '#1c1e21', RED = '#8e1b1b', BRASS = '#c49a3c', STEEL = '#aab0b6';
const lathe = (r: number) => new THREE.LatheGeometry([[r - 0.07, 0], [r, 0], [r, 0.095], [r + 0.02, 0.1], [r + 0.06, 0.112], [r + 0.06, 0.128], [r - 0.03, 0.135], [r - 0.07, 0.135]]
  .map(([x, y]) => new THREE.Vector2(x, y)), 40);
const toothGeo = (() => {
  const sh = new THREE.Shape();
  sh.moveTo(-0.038, 0.2); sh.lineTo(0.038, 0.2); sh.lineTo(0.017, 0.355); sh.lineTo(-0.017, 0.355); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, {depth: 0.12, bevelEnabled: false});
  g.translate(0, 0, -0.06);
  return g;
})();

// one wheel with its spokes and crank pin; side +1 right (x+), -1 left; the flange runs inside the rail
const Roda: React.FC<{r: number; side: number; geo: THREE.BufferGeometry; tint: number}> = ({r, side, geo, tint}) => (
  <group position={[side * (G / 2 + 0.05), 0, 0]} scale={[side, 1, 1]}>
    <mesh geometry={geo} rotation={[0, 0, Math.PI / 2]} castShadow>
      <meshStandardMaterial color={STEEL} emissive="#ff2a1a" emissiveIntensity={tint} metalness={0.8} roughness={0.3} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0.005, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.13, 0.13, 0.16, 16]} /><meshStandardMaterial color={RED} roughness={0.5} /></mesh>
    {Array.from({length: 10}, (_, k) => {
      const a = k * Math.PI / 5, rr = (r - 0.02) / 2 + 0.06;
      return <mesh key={k} position={[-0.06, Math.cos(a) * rr, Math.sin(a) * rr]} rotation={[a, 0, 0]}><boxGeometry args={[0.04, r - 0.14, 0.045]} /><meshStandardMaterial color={RED} roughness={0.5} /></mesh>;
    })}
    {/* a white stripe on the tyre: the spin reads even when blurred */}
    <mesh position={[0.012, r - 0.04, 0]}><boxGeometry args={[0.01, 0.07, 0.07]} /><meshStandardMaterial color="#f4f4f0" emissive="#ffffff" emissiveIntensity={0.4} /></mesh>
  </group>
);

const Axle: React.FC<{z: number; r: number; spin: number; geo: THREE.BufferGeometry; tint: number; pin?: boolean}> = ({z, r, spin, geo, tint, pin}) => (
  <group position={[0, RAIL_TOP + r, z]} rotation={[-spin, 0, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, G + 0.3, 12]} /><meshStandardMaterial color="#5d6168" metalness={0.6} roughness={0.4} /></mesh>
    {[-1, 1].map((sd) => <Roda key={sd} r={r} side={sd} geo={geo} tint={tint} />)}
    {pin && [-1, 1].map((sd) => <mesh key={sd} position={[sd * (G / 2 + 0.12), 0.25, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.045, 0.045, 0.1, 10]} /><meshStandardMaterial color={STEEL} metalness={0.8} roughness={0.3} /></mesh>)}
  </group>
);

// the pinion: a hub, a boss and twelve teeth; phase phi = distance climbed / RP, so the teeth fall in the rack's gaps.
// Teeth at the bottom (biting a rung) light orange when 'bite' is on.
const Pinion: React.FC<{phi: number; y: number; bite: number; glow: number}> = ({phi, y, bite, glow}) => {
  const step = 2 * Math.PI / NT;
  return (
    <group position={[0, y, 0]}>
      <group rotation={[-phi, 0, 0]}>
        <group rotation={[0, Math.PI / 2, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.215, 0.215, 0.12, 32]} />
            <meshStandardMaterial color="#8a9096" emissive="#ff7a1a" emissiveIntensity={glow * 0.6} metalness={0.85} roughness={0.25} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.2, 16]} /><meshStandardMaterial color="#6a6f75" metalness={0.7} roughness={0.35} /></mesh>
          {[0, 1, 2, 3, 4, 5].map((k) => <mesh key={k} position={[Math.cos(k * 1.047) * 0.155, Math.sin(k * 1.047) * 0.155, 0.062]}><cylinderGeometry args={[0.025, 0.025, 0.01, 10]} /><meshStandardMaterial color="#3a3d41" /></mesh>)}
          {Array.from({length: NT}, (_, j) => {
            const a = Math.PI + j * step;
            let off = (a - phi - Math.PI) % (2 * Math.PI);
            if (off > Math.PI) off -= 2 * Math.PI;
            if (off < -Math.PI) off += 2 * Math.PI;
            const g = bite * Math.max(0, 1 - Math.abs(off) / (step * 0.9));
            return (
              <mesh key={j} geometry={toothGeo} rotation={[0, 0, a]} castShadow>
                <meshStandardMaterial color={g > 0.3 ? '#ffb15a' : '#9aa1a8'} emissive="#ff7a1a" emissiveIntensity={g * 2.4 + glow * 0.8} metalness={0.85} roughness={0.32} />
              </mesh>
            );
          })}
        </group>
      </group>
      {/* bearing blocks hanging from the frame */}
      {[-0.13].map((x) => <mesh key={x} position={[x, 0.2, 0]}><boxGeometry args={[0.05, 0.42, 0.16]} /><meshStandardMaterial color={RED} roughness={0.5} /></mesh>)}
    </group>
  );
};

// cut: the near (x+) coupling rod and frame plate are left out, so a camera above the near side sees the pinion bite
type LokoProps = {spin: number; phi?: number; pin?: number; bite?: number; tint?: number; glowPin?: number; shake?: number; cut?: boolean};
const Loko: React.FC<LokoProps> = ({spin, phi = 0, pin, bite = 0, tint = 0, glowPin = 0, shake = 0, cut}) => {
  const drive = useMemo(() => lathe(RW), []), trail = useMemo(() => lathe(0.34), []);
  const cy = 0.25 * Math.cos(spin), cz = -0.25 * Math.sin(spin);
  return (
    <group>
      {[-0.95, 0.95].map((z) => <Axle key={z} z={z} r={RW} spin={spin} geo={drive} tint={tint} pin />)}
      <Axle z={2.05} r={0.34} spin={spin * RW / 0.34} geo={trail} tint={0} />
      {/* coupling rods between the crank pins */}
      {(cut ? [-1] : [-1, 1]).map((sd) => <mesh key={sd} position={[sd * (G / 2 + 0.18), AXLE_Y + cy, cz]} castShadow><boxGeometry args={[0.04, 0.08, 2.1]} /><meshStandardMaterial color={STEEL} metalness={0.85} roughness={0.25} /></mesh>)}
      {pin !== undefined && <Pinion phi={phi} y={PIN_Y + 0.5 * pin} bite={bite} glow={glowPin} />}
      <group position={[0, shake, 0]}>
        {/* frames, buffer beams, footplate */}
        {(cut ? [-0.5] : [-0.5, 0.5]).map((x) => <mesh key={x} position={[x, 1.3, 0.2]} castShadow><boxGeometry args={[0.06, 0.5, 4.6]} /><meshStandardMaterial color={RED} roughness={0.5} metalness={0.2} /></mesh>)}
        {[-2.2, 2.75].map((z) => (
          <group key={z} position={[0, 1.3, z]}>
            <mesh castShadow><boxGeometry args={[2.3, 0.4, 0.14]} /><meshStandardMaterial color={RED} roughness={0.5} /></mesh>
            {[-0.75, 0.75].map((x) => <mesh key={x} position={[x, 0, Math.sign(z) * 0.18]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.12, 0.09, 0.24, 14]} /><meshStandardMaterial color="#2a2c30" metalness={0.6} roughness={0.4} /></mesh>)}
          </group>
        ))}
        <mesh position={[0, 1.58, 0.25]} castShadow receiveShadow><boxGeometry args={[2.3, 0.06, 4.9]} /><meshStandardMaterial color={BLACK} roughness={0.6} /></mesh>
        {/* boiler, smokebox with door, bands, chimney, dome */}
        <mesh position={[0, 2.12, -0.3]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.52, 0.52, 2.8, 28]} /><meshStandardMaterial color={BLACK} metalness={0.4} roughness={0.45} /></mesh>
        <mesh position={[0, 2.12, -1.9]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.56, 0.56, 0.5, 28]} /><meshStandardMaterial color="#121315" metalness={0.3} roughness={0.6} /></mesh>
        <mesh position={[0, 2.12, -2.16]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.42, 0.46, 0.04, 28]} /><meshStandardMaterial color="#2a2c30" metalness={0.5} roughness={0.4} /></mesh>
        {[-1.2, -0.2, 0.8].map((z) => <mesh key={z} position={[0, 2.12, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.53, 0.53, 0.05, 28]} /><meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25} /></mesh>)}
        <mesh position={[0, 2.95, -1.9]} castShadow><cylinderGeometry args={[0.17, 0.13, 0.75, 16]} /><meshStandardMaterial color={BLACK} metalness={0.4} roughness={0.5} /></mesh>
        <mesh position={[0, 3.35, -1.9]}><cylinderGeometry args={[0.21, 0.17, 0.1, 16]} /><meshStandardMaterial color={BLACK} metalness={0.4} roughness={0.5} /></mesh>
        <mesh position={[0, 2.68, -0.5]} castShadow><sphereGeometry args={[0.24, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25} /></mesh>
        <mesh position={[0, 2.6, -0.5]}><cylinderGeometry args={[0.24, 0.26, 0.18, 16]} /><meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25} /></mesh>
        {/* side tanks */}
        {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.86, 2.0, -0.2]} castShadow><boxGeometry args={[0.5, 0.82, 2.2]} /><meshStandardMaterial color={BLACK} metalness={0.3} roughness={0.5} /></mesh>)}
        {[-1, 1].map((sd) => <mesh key={`b${sd}`} position={[sd * 1.115, 2.0, -0.2]}><boxGeometry args={[0.01, 0.06, 2.0]} /><meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25} /></mesh>)}
        {/* the cab: walls with window openings, a roof with overhang, a coal bunker behind */}
        <mesh position={[0, 2.2, 1.55]} castShadow><boxGeometry args={[2.2, 1.24, 1.3]} /><meshStandardMaterial color={BLACK} metalness={0.3} roughness={0.5} /></mesh>
        <mesh position={[0, 3.05, 1.55]} castShadow><boxGeometry args={[2.2, 0.46, 1.3]} /><meshStandardMaterial color={BLACK} metalness={0.3} roughness={0.5} /></mesh>
        {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 1.102, 3.05, 1.55]}><boxGeometry args={[0.01, 0.34, 0.7]} /><meshStandardMaterial color="#e8c77a" emissive="#c98a2a" emissiveIntensity={0.35} roughness={0.4} /></mesh>)}
        <mesh position={[0, 3.32, 1.55]} castShadow><boxGeometry args={[2.4, 0.08, 1.7]} /><meshStandardMaterial color="#3a3d41" roughness={0.6} /></mesh>
        <mesh position={[0, 2.05, 2.45]} castShadow><boxGeometry args={[2.0, 0.9, 0.6]} /><meshStandardMaterial color={BLACK} metalness={0.3} roughness={0.5} /></mesh>
        <mesh position={[0, 2.55, 2.45]}><boxGeometry args={[1.8, 0.14, 0.5]} /><meshStandardMaterial color="#0c0c0d" roughness={1} /></mesh>
        {/* a number plate and a headlamp */}
        {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 1.11, 2.25, 1.4]}><boxGeometry args={[0.01, 0.16, 0.42]} /><meshStandardMaterial color={BRASS} metalness={0.9} roughness={0.25} /></mesh>)}
        <mesh position={[0, 2.75, -2.15]}><cylinderGeometry args={[0.1, 0.1, 0.14, 12]} /><meshStandardMaterial color="#fff2c0" emissive="#ffe08a" emissiveIntensity={1.2} /></mesh>
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ the Riggenbach rack: a ladder laid between the rails
const RUNG = {s: [0.2, 0.06, 0.055] as V3};
const rungS = (s1: number, s2: number) => { const out: number[] = []; for (let k = Math.ceil(s1 / PITCH - 0.5); (k + 0.5) * PITCH < s2; k++) out.push((k + 0.5) * PITCH); return out; };
const RackSides: React.FC<{s1: number; s2: number; y?: number; glow?: number}> = ({s1, s2, y = 0, glow = 0}) => (
  <group position={[0, y, -(s1 + s2) / 2]}>
    {[-0.11, 0.11].map((x) => (
      <group key={x} position={[x, 0, 0]}>
        <mesh position={[0, PITCH_Y - 0.03, 0]} castShadow receiveShadow><boxGeometry args={[0.02, 0.2, s2 - s1]} />
          <meshStandardMaterial color="#6d7378" emissive="#2fa8ff" emissiveIntensity={glow * 0.5} metalness={0.7} roughness={0.4} /></mesh>
        <mesh position={[Math.sign(x) * 0.025, PITCH_Y + 0.065, 0]}><boxGeometry args={[0.07, 0.015, s2 - s1]} /><meshStandardMaterial color="#6d7378" metalness={0.7} roughness={0.4} /></mesh>
        <mesh position={[Math.sign(x) * 0.025, PITCH_Y - 0.125, 0]}><boxGeometry args={[0.07, 0.015, s2 - s1]} /><meshStandardMaterial color="#6d7378" metalness={0.7} roughness={0.4} /></mesh>
      </group>
    ))}
  </group>
);

// ------------------------------------------------------------------ arrows (forces)
const Arrow: React.FC<{from: V3; dir: V3; len: number; c: string; op?: number}> = ({from, dir, len, c, op = 1}) => {
  const d = new THREE.Vector3(...dir).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  const head = Math.min(0.22, len * 0.45), shaft = Math.max(len - head, 0.01);
  return (
    <group position={from} quaternion={q}>
      <mesh position={[0, shaft / 2, 0]}><cylinderGeometry args={[0.045, 0.045, shaft, 12]} /><meshBasicMaterial color={c} transparent opacity={op} toneMapped={false} /></mesh>
      <mesh position={[0, shaft + head / 2, 0]}><coneGeometry args={[0.11, head, 16]} /><meshBasicMaterial color={c} transparent opacity={op} toneMapped={false} /></mesh>
    </group>
  );
};

// ------------------------------------------------------------------ the explainer stage
const Stage: React.FC<{t: number; frame: number; tl: TL; wood: THREE.Texture}> = ({t, frame, tl, wood}) => {
  const slip = tl.slip(t), rise = tl.rise(t), drop = tl.drop(t), d = tl.climb(t), wave = tl.wave(t);
  const locked = t >= tl.LOCK;
  const spin = t < tl.GO ? t * 9 : tl.GO * 9 + d / RW;
  const flash = locked ? Math.max(0, 1 - (t - tl.LOCK) / 0.35) : 0;
  const rungs = useMemo(() => rungS(-6.5, 4.6), []);
  const sleepers = useMemo(() => { const o: number[] = []; for (let s = -7.2; s < 5.4; s += 0.62) o.push(s); return o; }, []);
  const redOp = locked ? 1 - 0.7 * ramp(t, tl.LOCK, 0.6) : 1;
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[40, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.2, 0]} receiveShadow><circleGeometry args={[14, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
      <gridHelper args={[28, 56, '#24435f', '#1c3449']} position={[0, -2.19, 0]} />
      <group rotation={[A_S, 0, 0]}>
        {/* a cut-away embankment block carrying the track */}
        <mesh position={[0, -0.5, 1]} receiveShadow castShadow><boxGeometry args={[3.0, 1.56, 12.8]} /><meshStandardMaterial color="#2a3644" roughness={0.9} /></mesh>
        <mesh position={[0, 0.2, 1]} receiveShadow><boxGeometry args={[3.0, 0.16, 12.8]} /><meshStandardMaterial color="#555049" roughness={1} /></mesh>
        {sleepers.map((s) => <mesh key={s} position={[0, TOP - 0.08, -s]} castShadow receiveShadow><boxGeometry args={[2.6, 0.16, 0.26]} /><meshStandardMaterial map={wood} roughness={0.9} /></mesh>)}
        <Rail path={path} o={() => -G / 2} s1={-7.4} s2={5.4} step={3} />
        <Rail path={path} o={() => G / 2} s1={-7.4} s2={5.4} step={3} />
        {/* the rack, rising from inside the block; its rungs light in turn up the slope, the bitten one orange */}
        <group position={[0, -1.0 * (1 - rise), 0]}>
          <RackSides s1={-6.5} s2={4.6} glow={rise < 1 ? rise : 0} />
          {rungs.map((s, k) => {
            const w = Math.max(0, 1 - Math.abs(wave - 2 * k - 4) / 5);
            const bit = locked ? Math.max(0, 1 - Math.abs(s - d) / (PITCH * 0.9)) * 0.9 : 0;
            return (
              <mesh key={s} position={[0, PITCH_Y, -s]} castShadow>
                <boxGeometry args={RUNG.s} />
                <meshStandardMaterial color={w > 0.2 ? '#8fd8ff' : bit > 0.3 ? '#ffb15a' : '#9aa1a8'} emissive={bit > w ? '#ff7a1a' : '#2fa8ff'} emissiveIntensity={Math.max(w * 3, bit * 2)} metalness={0.75} roughness={0.3} />
              </mesh>
            );
          })}
        </group>
        {/* the locomotive, climbing once the pinion has bitten */}
        <group position={[0, 0, -d]}>
          <Loko spin={spin} phi={d / RP} pin={1 - drop} bite={locked ? 1 : 0} tint={0.3 * slip * (locked ? 0 : 1)}
            glowPin={rise >= 1 && !locked ? 0.4 + 0.3 * Math.sin(frame * 0.4) : 0}
            shake={!locked ? Math.sin(frame * 2.1) * 0.006 : 0} cut={t >= tl.at(3) - 0.1} />
          {/* slip: sparks where the near wheels meet the rail */}
          {!locked && [-0.95, 0.95].map((z) => rand(frame * 3 + z) > 0.35 && (
            <mesh key={z} position={[G / 2, RAIL_TOP + 0.02, z]}><sphereGeometry args={[0.05, 8, 6]} /><meshBasicMaterial color="#fff6dc" toneMapped={false} /></mesh>))}
          {flash > 0 && <mesh position={[0.08, PITCH_Y, 0]} scale={0.06 + 0.16 * (1 - flash)}><sphereGeometry args={[1, 16, 12]} /><meshBasicMaterial color="#ffb050" transparent opacity={0.85 * flash} toneMapped={false} depthWrite={false} /></mesh>}
          {flash > 0 && <pointLight position={[0.3, PITCH_Y + 0.2, 0.3]} intensity={12 * flash} distance={3} color="#ff9a3a" />}
          {/* forces on the near downhill wheel: friction (green) up the slope, weight (red) down it */}
          {(t < tl.at(2) - 0.1 || t >= tl.at(3) - 0.1) && (
            <>
              {!locked && <Arrow from={[G / 2 + 0.4, RAIL_TOP + 0.03, 1.1]} dir={[0, 0, -1]} len={1.0 - 0.65 * slip} c="#3dff8a" />}
              <Arrow from={[G / 2 + 0.6, 1.75, -0.4]} dir={[0, 0, 1]} len={0.6 + 1.3 * slip} c="#ff3b30" op={redOp} />
            </>
          )}
        </group>
      </group>
      <pointLight position={[3.5, 3.5, 3]} intensity={30} distance={16} color="#fff4e6" />
      <pointLight position={[2.5, -0.5, 2.5]} intensity={5} distance={8} color="#ffffff" />
      <pointLight position={[-3, 2, -2]} intensity={12} distance={14} color="#7fb6ff" />
      <pointLight position={[2, 3, 7]} intensity={18} distance={12} color="#fff4e6" />
    </group>
  );
};

// ------------------------------------------------------------------ the world: flat, then up a ridge
const hill = (x: number, z: number) => Math.max(0, -z) * Math.tan(A_W) * (1 - smooth(Math.min(Math.max((Math.abs(x) - 6) / 150, 0), 1)));
const hillGeo = () => {
  const g = new THREE.PlaneGeometry(320, 300, 120, 120);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, -150);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, hill(p.getX(i), p.getZ(i)) - 0.03);
  g.computeVertexNormals();
  return g;
};
const treeLayout = () => {
  const out: {p: V3; s: V3}[] = [];
  for (let i = 0; out.length < 240 && i < 4000; i++) {
    const x = -150 + rand(i + 11) * 300, z = -280 + rand(i + 23) * 380, h = 6 + rand(i + 37) * 9;
    if (Math.abs(x) > 26 || (z > 10 && Math.abs(x) > 14)) out.push({p: [x, h * 0.62 + hill(x, z), z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  return out;
};
const Track: React.FC<{s1: number; s2: number; tex: ReturnType<typeof makeTextures>; rack?: [number, number]}> = ({s1, s2, tex, rack}) => {
  const beds = useMemo(() => [bedShape(path, s1, s2, G / 2 + 1.0), bedShape(path, s1, s2, G / 2 + 2.0)], [s1, s2]);
  const sleepers = useMemo(() => { const o: {p: V3; s: V3}[] = []; for (let s = s1; s < s2; s += 0.62) o.push({p: [0, TOP - 0.08, -s], s: [2.6, 1, 1]}); return o; }, [s1, s2]);
  const rungs = useMemo(() => (rack ? rungS(rack[0], rack[1]) : []).map((s) => ({p: [0, PITCH_Y, -s] as V3})), [rack]);
  return (
    <>
      {beds.map((g, i) => (
        <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i ? -0.02 : 0.1, 0]} receiveShadow>
          <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={1} />
        </mesh>
      ))}
      <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.9} /></Many>
      <Rail path={path} o={() => -G / 2} s1={s1} s2={s2} step={3} />
      <Rail path={path} o={() => G / 2} s1={s1} s2={s2} step={3} />
      {rack && <RackSides s1={rack[0]} s2={rack[1]} />}
      {rack && <Many at={rungs} shadow><boxGeometry args={RUNG.s} /><meshStandardMaterial color="#9aa1a8" metalness={0.75} roughness={0.3} /></Many>}
    </>
  );
};

// steam from the chimney: puffs rising and spreading behind the loco (in the track's tilted frame)
const Steam: React.FC<{t: number; sAt: (t: number) => number; rate: number}> = ({t, sAt, rate}) => {
  const puffs = [];
  for (let k = Math.floor(t / rate); k > Math.floor(t / rate) - Math.ceil(2.4 / rate); k--) {
    const tb = k * rate, age = t - tb;
    if (tb < 0 || age < 0) continue;
    const s = sAt(tb);
    puffs.push(
      <mesh key={k} position={[(rand(k) - 0.5) * 0.6 * age, 3.4 + age * 1.6, -s - 1.9 + age * 1.1]} scale={0.25 + age * 0.5}>
        <sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color="#f2f2f0" transparent opacity={0.45 * (1 - age / 2.4)} depthWrite={false} roughness={1} />
      </mesh>);
  }
  return <>{puffs}</>;
};

// ------------------------------------------------------------------ shots: one per line
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const wheel = -HOOK_S - 0.95;
  const shakeAt = (t: number): V3 => { const k = t - tl.LOCK; if (k < 0 || k > 0.4) return [0, 0, 0]; const a = 0.035 * (1 - k / 0.4); return [Math.sin(t * 90) * a, Math.cos(t * 77) * a, 0]; };
  return [
    // the hook: low beside the rail, pushing in fast on the spinning driving wheel, the loco not moving
    {from: 0, look: (_u, t) => {
      const k = 1 - Math.pow(1 - Math.min(t / 1.5, 1), 3), orb = 0.15 * Math.max(t - 1.5, 0);
      return {cam: inWorld([2.7 + 3.0 * (1 - k) + orb * 0.8, 1.0 + 0.8 * (1 - k), wheel + 2.6 + 4.5 * (1 - k) - orb]), at: inWorld([0.5, 1.15, wheel - 0.6]), fov: 46 - 6 * k, shadow: 16};
    }},
    // the stage: one driving wheel slipping, friction losing to weight
    {from: tl.at(1) - 0.1, look: (u) => ({cam: inStage([9.0 - 0.7 * u, 1.3, 1.2]), at: inStage([0.7, 0.55, 0.3]), fov: 40, shadow: 8, stage: true})},
    // the stage from downhill and above: the rack rising between the rails, its rungs lighting up the slope
    {from: tl.at(2) - 0.1, look: (u) => ({cam: inStage([1.5 - 0.3 * u, 2.7, 10.0 - 0.6 * u]), at: inStage([0, 0.6, 2.4]), fov: 42, shadow: 10, stage: true})},
    // close, low 3/4 from the side: the pinion drops in, bites and climbs
    {from: tl.at(3) - 0.1, look: (_u, t) => {
      const d = tl.climb(t), s = shakeAt(t), c = inStage([3.3, 2.0, 0.35 - d]);
      return {cam: [c[0] + s[0], c[1] + s[1], c[2]], at: inStage([0, 0.5, -d]), fov: 34, shadow: 8, stage: true};
    }},
    // back in the hills: the loco climbing the rack line, the camera pulling back and up; then the pinion, close, to loop
    {from: tl.at(4) - 0.1, look: (u, t) => {
      const s = tl.up(t);
      if (t > tl.length - 0.9) return {cam: inWorld([3.3, 2.0, -s + 0.35]), at: inWorld([0, 0.5, -s]), fov: 34, shadow: 8};
      return {cam: inWorld([9 + 7 * u, 4.5 + 5 * u, -s + 3 + 8 * u]), at: inWorld([0, 1.4, -s - 0.2]), fov: 44, shadow: 40};
    }},
  ];
};
const shotAt = (tl: TL, t: number) => {
  const shots = shotsOf(tl);
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].from) i++;
  const end = shots[i + 1]?.from ?? tl.length;
  return shots[i].look(Math.min((t - shots[i].from) / (end - shots[i].from), 1), t);
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const tex = useMemo(makeTextures, []);
  const hillG = useMemo(hillGeo, []), trees = useMemo(treeLayout, []);
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.05; cam.far = 1500;
  cam.updateProjectionMatrix();
  const S = shot.shadow, focus = shot.at;
  const hook = t < tl.at(1) - 0.1;
  const s = hook ? HOOK_S : tl.up(t);
  return (
    <>
      <Environment />
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 80, 620]} />
      <hemisphereLight args={['#cfe2ff', '#4f4636', 0.6]} />
      <directionalLight position={[focus[0] - 40, focus[1] + 38, focus[2] + 28]} target-position={focus} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={260} shadow-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Stage t={t} frame={frame} tl={tl} wood={tex.wood} /> : (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow><planeGeometry args={[1600, 1600]} /><meshStandardMaterial map={tex.grass} roughness={1} /></mesh>
          <mesh geometry={hillG} receiveShadow><meshStandardMaterial map={tex.grass} roughness={1} /></mesh>
          <Trees layout={trees} views={views} />
          <Pemandangan frame={frame} seed={4 + tl.seed} views={views} />
          <Track s1={-90} s2={0} tex={tex} />
          <group rotation={[A_W, 0, 0]}>
            <Track s1={0} s2={END_S} tex={tex} rack={[RACK_S, END_S]} />
            <group position={[0, 0, -s]}>
              {hook ? <Loko spin={t * 9} shake={Math.sin(frame * 2.3) * 0.005} />
                : <Loko spin={s / RW} phi={s / RP} pin={0} bite={t > tl.length - 0.9 ? 1 : 0} cut={t > tl.length - 0.9} />}
              {/* slip: sparks at the contact */}
              {hook && [-0.95, 0.95].map((z) => rand(frame * 5 + z) > 0.3 && (
                <group key={z} position={[G / 2, RAIL_TOP + 0.015, z]}>
                  <mesh><sphereGeometry args={[0.04 + rand(frame + z) * 0.04, 8, 6]} /><meshBasicMaterial color="#fff6dc" toneMapped={false} /></mesh>
                  <mesh position={[0, 0, 0.18]}><boxGeometry args={[0.03, 0.012, 0.36]} /><meshBasicMaterial color="#ffe9b0" transparent opacity={0.8} toneMapped={false} /></mesh>
                  <pointLight intensity={1.5} distance={1.2} color="#ffd9a0" />
                </group>))}
            </group>
            <Steam t={t} sAt={(tb) => (tb < tl.at(1) - 0.1 ? HOOK_S : tl.up(tb))} rate={hook ? 0.18 : 0.3} />
          </group>
        </>
      )}
    </>
  );
};

export const RelGigi: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const t = frame / fps;
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} />
      </ThreeCanvas>
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.5} /></Sequence>
      <Sequence from={Math.round((tl.key(2) - 0.45) * fps)}><Audio src={staticFile('sfx/riser.wav')} volume={0.25} /></Sequence>
      <Sequence from={Math.round(tl.LOCK * fps)}><Audio src={staticFile('sfx/metal.wav')} volume={0.35} /></Sequence>
      <Sequence from={Math.round(tl.GO * fps)}><Audio src={staticFile('sfx/machine.wav')} volume={0.3} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
