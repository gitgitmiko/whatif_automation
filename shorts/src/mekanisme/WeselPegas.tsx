import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Environment, G, Naskah, P, Path, Pemandangan, Rail, Sky, TOP, Train, Trees, bedShape, captionLines, makeTextures, off, viewsOf} from './dunia';

// Mechanism: the sprung (trailable) points at the end of a crossing loop on a single line. The blades always lie for
// one road; a train coming from behind the points (from the side where the two roads join) pushes them open with its
// wheel flanges, and after the last axle a spring, slowed by a hydraulic damper, swings them back to normal.
// Beats (motion on each line's key word): 1 hook, low beside the points, the blades set the wrong way, the train's
// wheels roll up from behind and shove them across; 2 a crane up to the whole loop, both points glowing, no motor;
// 3 the stage: one wheelset in slow motion, its flange wedging between stock rail and blade, the blade turning
// (orange), the spring stretching; 4 more axles pass, the damper (blue) holds the blades open between them, then lets
// them swing back slowly to a click; 5 back in the world at golden hour, the tail gone, the blades shut as in the
// first frame and the next train's wheels rolling up (loops to the hook).
// World: the main line runs along z, the loop leaves to +x; the hero train runs towards +z through the loop and trails
// the points A at its +z end. s on a road is the distance from A's toe towards -z.

const ZA = 10;                // z of the toe of points A (the trailed points)
const D = 3.8;                // loop road's offset from the main line
const L1 = 22;                // length of each turnout curve
const LL = 64;                // toe A to toe B along the line
const BLADE = 5;              // blade length in the world
const GAP = 0.3;              // an open blade's stand-off at the toe
const S0 = -260, S1 = 330;    // drawn stretch of the main line (s)
const STAGE: V3 = [3000, 0, 0];
const CARS = 3;
const TRAIN_LEN = 17 + CARS * 22.8;   // loco + coaches with their gaps (dunia's Train)
const AXLE = 2.1;                     // first / last axle from the train's ends

const lo = (s: number) => s <= 0 || s >= LL ? 0 : s < L1 ? D * (1 - Math.cos(Math.PI * s / L1)) / 2
  : s > LL - L1 ? D * (1 - Math.cos(Math.PI * (LL - s) / L1)) / 2 : D;
const loD = (s: number) => s <= 0 || s >= LL ? 0 : s < L1 ? D * Math.PI / (2 * L1) * Math.sin(Math.PI * s / L1)
  : s > LL - L1 ? -D * Math.PI / (2 * L1) * Math.sin(Math.PI * (LL - s) / L1) : 0;
const mainPath: Path = (s) => ({x: 0, z: ZA - s, yaw: 0});
const loopPath: Path = (s): P => ({x: lo(s), z: ZA - s, yaw: Math.atan(loD(s))});
const loopDense = (s: number) => (s > -0.6 && s < L1 + 0.6) || (s > LL - L1 - 0.6 && s < LL + 0.6);
// the hero train runs towards +z: its s is z itself, along the loop road
const trainPath: Path = (s) => ({x: lo(ZA - s), z: s, yaw: 0});

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  // world: the lead axle is 1.2 m short of the toe at 1.2 s (the blades jerk across); the last axle clears the toe
  // just after line 5 starts, so the blades swing home in the closing shot
  const LAST = at(4) + 0.3;
  const V = Math.min(Math.max((TRAIN_LEN - 2 * AXLE + 1.2) / (LAST - 1.2), 3), 8);
  const nose = (t: number) => ZA - 1.2 + AXLE + V * (t - 1.2);
  const worldSet = (t: number) => ramp(t, 0.95, 0.35) * (1 - ramp(t, LAST + 0.5, 1.5));
  // stage: one wheelset creeping in (0.3x) during line 3, then four axles in a row during line 4
  const RET = Math.max(at(4) - 2.5, at(3) + 1.2);      // the damper lets go: the blades swing home over 1.5 s
  const KLIK = RET + 1.5;
  const k2 = key(2);
  const z3 = (t: number) => -0.2 + 0.7 * (t - k2);
  const zAt3 = z3(at(3));
  const v4 = Math.max((7.7 - zAt3) / Math.max(RET - 0.3 - at(3), 0.5), 1.5);
  const lead = (t: number) => t < at(3) ? z3(t) : zAt3 + v4 * (t - at(3));
  const open = (t: number) => t < RET ? smooth(Math.min(Math.max((lead(t) + 0.4) / 1.4, 0), 1)) : 1 - ramp(t, RET, 1.5);
  return {at, key, length: n.length, seed: n.seed ?? 0, V, LAST, nose, worldSet, RET, KLIK, lead, open};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the explainer stage (rail top at y = 0)
// A real switch half-size of the world's: two stock rails (I-section), two tapered blades pivoting at their heels,
// tied by a stretcher bar; the bar runs out past the +x stock rail to the 'mechanical switchman': a coil spring and
// a hydraulic damper (glass cylinder, blue oil, piston head) side by side on a timber. Wheelsets with flanged lathe
// wheels roll towards +z, from the heels to the toes (a trailing move).
const LB = 3.2, TOE = 1.6, HEEL = -1.6;
const PIV = 0.615;            // blade pivot (outer face) at the heel, |x|
const SHUT = 0.715;           // stock rail's gauge face: a closed blade's toe lies here
const SWING = 0.22;           // toe travel
const R = 0.46;
const railGeo = (len: number) => {
  const s = new THREE.Shape();
  const pts: [number, number][] = [[-0.075, -0.148], [0.075, -0.148], [0.075, -0.134], [0.02, -0.12], [0.016, -0.048], [0.036, -0.04], [0.038, -0.008],
    [0.028, 0.0], [-0.028, 0.0], [-0.038, -0.008], [-0.036, -0.04], [-0.016, -0.048], [-0.02, -0.12], [-0.075, -0.134]];
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return new THREE.ExtrudeGeometry(s, {depth: len, bevelEnabled: false});
};
const STOCK = railGeo(9), CLOSURE = railGeo(3.6);
const bladeGeo = (side: 1 | -1) => {
  // top view: the outer face straight (x = 0), planed thinner towards the toe; extruded up, toe at +z after rotation
  const s = new THREE.Shape();
  const pts: [number, number][] = [[0, 0], [0, -LB], [-0.012, -LB], [-0.07, -0.5], [-0.072, 0]];
  pts.forEach(([x, y], i) => (i ? s.lineTo(x * side, y) : s.moveTo(x * side, y)));
  return new THREE.ExtrudeGeometry(s, {depth: 0.13, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1});
};
const BLADE_P = bladeGeo(1), BLADE_M = bladeGeo(-1);
const wheelGeo = (() => {
  const k = R / 1.15;
  const p: [number, number][] = [[0.0, -0.24], [0.3, -0.24], [0.36, -0.09], [1.15 - 0.2, -0.06], [1.15 - 0.13, -0.21], [1.15 - 0.035, -0.21],
    [1.15, 0.16], [1.21, 0.2], [1.31, 0.25], [1.32, 0.29], [1.26, 0.33], [1.03, 0.33], [0.95, 0.07], [0.36, 0.09], [0.3, 0.26], [0.0, 0.26]];
  return new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r * k, y * k)), 64);
})();
const springGeo = (() => {
  // a coil along +y, unit length (scaled to the gap between the bar's bracket and the anchor post)
  const pts = Array.from({length: 200}, (_, i) => { const a = i / 199 * Math.PI * 2 * 9; return new THREE.Vector3(Math.cos(a) * 0.075, i / 199, Math.sin(a) * 0.075); });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.014, 6, false);
})();
const cylGeo = (() => {
  // the damper's barrel, a lathe: end caps and a gland where the rod enters
  const p: [number, number][] = [[0, 0], [0.1, 0], [0.11, 0.02], [0.11, 0.06], [0.095, 0.07], [0.095, 0.75], [0.11, 0.76], [0.11, 0.8], [0.05, 0.84], [0.04, 0.86], [0, 0.86]];
  return new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 32);
})();

const Wheelset: React.FC<{z: number; flange: number}> = ({z, flange}) => (
  <group position={[0, R, z]}>
    <group rotation={[z / R, 0, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 1.95, 14]} /><meshStandardMaterial color="#5d6168" metalness={0.7} roughness={0.35} /></mesh>
      {[1, -1].map((sd) => (
        <group key={sd} position={[sd * 0.75, 0, 0]}>
          <mesh geometry={wheelGeo} rotation={[0, 0, sd * Math.PI / 2]} castShadow><meshStandardMaterial color="#9aa0a7" metalness={0.85} roughness={0.3} /></mesh>
          <mesh position={[sd * 0.04, 0.27, 0]}><boxGeometry args={[0.02, 0.16, 0.05]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} /></mesh>
        </group>
      ))}
    </group>
    {/* axle boxes outside the wheels */}
    {[1, -1].map((sd) => <mesh key={sd} position={[sd * 0.98, 0, 0]} castShadow><boxGeometry args={[0.18, 0.22, 0.3]} /><meshStandardMaterial color="#33373d" metalness={0.5} roughness={0.5} /></mesh>)}
    {/* the flange of the +x wheel, the one that wedges in beside the stock rail */}
    <mesh position={[0.75 - 0.11, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[R + 0.05, 0.022, 8, 48]} />
      <meshStandardMaterial color={flange > 0.3 ? '#ffe24a' : '#9aa0a7'} emissive="#ffc800" emissiveIntensity={flange * 3} toneMapped={flange < 0.3} metalness={0.6} roughness={0.3} /></mesh>
  </group>
);

const OFFS = [0, -1.9, -4.2, -6.1];
const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const open = tl.open(t), lead = tl.lead(t);
  const moving = Math.abs(tl.open(t + 0.05) - open) > 0.002;
  const push = t < tl.at(3) ? ramp(t, tl.key(2) - 0.4, 0.3) : 0;     // line 3: the pushed blade glows orange
  const bladeGlow = moving ? 1.8 : push * 1.2;
  const damper = t >= tl.at(3) ? ramp(t, tl.key(3) - 0.4, 0.4) * (1 - ramp(t, tl.KLIK + 0.3, 0.6)) : 0;
  const tipP = 0.1 - SWING * open, tipM = 0.12 - SWING * open;        // toe offsets from the pivots
  const BAR_Z = TOE - 0.3, barDx = -SWING * open * (BAR_Z - HEEL) / LB;
  const springLen = 2.05 - (1.2 + barDx);
  const klik = t > tl.KLIK ? Math.max(1 - (t - tl.KLIK) / 0.45, 0) : 0;
  const axles = OFFS.map((o, i) => ({z: lead + o, show: i === 0 || t >= tl.at(3)})).filter((a) => a.show && a.z > -5.5 && a.z < 6);
  const bladeMat = <meshStandardMaterial color={bladeGlow > 0.3 ? '#ffb070' : '#d6dbe0'} emissive="#ff6a10" emissiveIntensity={bladeGlow} metalness={0.85} roughness={0.25} />;
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[40, 32, 16]} /><meshBasicMaterial color="#0f1b28" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.4, 0]} receiveShadow><circleGeometry args={[11, 48]} /><meshStandardMaterial color="#15273a" roughness={0.9} /></mesh>
      <gridHelper args={[22, 44, '#24435f', '#1c3449']} position={[0, -0.39, 0]} />
      {/* timbers, a long one under the switchman */}
      {Array.from({length: 15}, (_, k) => -5.2 + k * 0.62).map((z) => (
        <mesh key={z} position={[0, -0.228, z]} receiveShadow castShadow><boxGeometry args={[2.6, 0.16, 0.26]} /><meshStandardMaterial color="#5e4632" roughness={0.9} /></mesh>
      ))}
      <mesh position={[0.95, -0.226, BAR_Z]} receiveShadow castShadow><boxGeometry args={[4.5, 0.16, 0.9]} /><meshStandardMaterial color="#5a4330" roughness={0.9} /></mesh>
      {/* stock rails, the closure rails behind the heels, slide chairs under the blades */}
      {[1, -1].map((sd) => <mesh key={sd} geometry={STOCK} position={[sd * 0.75, 0, -5.5]} castShadow receiveShadow><meshStandardMaterial color="#b9bec4" metalness={0.85} roughness={0.3} /></mesh>)}
      {[1, -1].map((sd) => <mesh key={sd} geometry={CLOSURE} position={[sd * (PIV - 0.036), 0, HEEL - 3.6]} castShadow><meshStandardMaterial color="#aeb3b9" metalness={0.85} roughness={0.32} /></mesh>)}
      {[-1.1, -0.2, 0.7, 1.4].map((z) => [1, -1].map((sd) => (
        <mesh key={`${z}${sd}`} position={[sd * 0.6, -0.14, z]}><boxGeometry args={[0.36, 0.016, 0.2]} /><meshStandardMaterial color="#3b3f45" metalness={0.6} roughness={0.4} /></mesh>
      )))}
      {/* the blades, pivoting at the heels */}
      <group position={[PIV, -0.135, HEEL]} rotation={[0, Math.asin(tipP / LB), 0]}>
        <mesh geometry={BLADE_P} rotation={[-Math.PI / 2, 0, 0]} castShadow>{bladeMat}</mesh>
      </group>
      <group position={[-PIV, -0.135, HEEL]} rotation={[0, Math.asin(tipM / LB), 0]}>
        <mesh geometry={BLADE_M} rotation={[-Math.PI / 2, 0, 0]} castShadow>{bladeMat}</mesh>
      </group>
      {/* stretcher bar under the rails, out to a bracket; the spring and the damper rod hang off the bracket */}
      <group position={[barDx, 0, 0]}>
        <mesh position={[0.2, -0.105, BAR_Z]} castShadow><boxGeometry args={[2.0, 0.04, 0.09]} /><meshStandardMaterial color="#c4382c" metalness={0.4} roughness={0.5} emissive="#ff6a10" emissiveIntensity={bladeGlow * 0.5} /></mesh>
        <mesh position={[1.17, -0.06, BAR_Z]} castShadow><boxGeometry args={[0.06, 0.2, 0.55]} /><meshStandardMaterial color="#3b3f45" metalness={0.6} roughness={0.4} /></mesh>
      </group>
      {/* anchor post */}
      <mesh position={[2.1, -0.06, BAR_Z]} castShadow><boxGeometry args={[0.12, 0.3, 0.7]} /><meshStandardMaterial color="#2c3036" metalness={0.5} roughness={0.5} /></mesh>
      {/* coil spring: bracket -> post, stretching as the bar moves away */}
      <mesh geometry={springGeo} position={[2.05, -0.03, BAR_Z + 0.17]} rotation={[0, 0, Math.PI / 2]} scale={[1, springLen, 1]}>
        <meshStandardMaterial color="#e2b93b" metalness={0.6} roughness={0.35} emissive="#9fff6a" emissiveIntensity={open * 0.25 + (moving && t > tl.RET ? 0.8 : 0)} />
      </mesh>
      {/* hydraulic damper: barrel fixed at the post, rod from the bracket into it, a piston head in blue oil */}
      <group position={[2.04, -0.03, BAR_Z - 0.17]} rotation={[0, 0, Math.PI / 2]}>
        <mesh geometry={cylGeo}><meshStandardMaterial color="#8fd8ff" transparent opacity={0.35} metalness={0.3} roughness={0.1} depthWrite={false} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, 0.41, 0]}><cylinderGeometry args={[0.085, 0.085, 0.68, 20]} />
          <meshStandardMaterial color="#1e7bd8" emissive="#2fa8ff" emissiveIntensity={0.25 + damper * 2.2} transparent opacity={0.8} toneMapped={damper < 0.3} /></mesh>
        {/* the piston head, drawn out along the barrel as the bar moves away */}
        <mesh position={[0, 0.6 - barDx, 0]}><cylinderGeometry args={[0.088, 0.088, 0.05, 20]} /><meshStandardMaterial color="#d8dde2" metalness={0.8} roughness={0.25} /></mesh>
      </group>
      <Rod2 a={[1.2 + barDx, -0.03, BAR_Z - 0.17]} b={[2.04 - 0.6 + barDx, -0.03, BAR_Z - 0.17]} glow={damper} />
      {/* wheelsets */}
      {axles.map((a, i) => <Wheelset key={i} z={a.z} flange={a.z > HEEL - 0.2 && a.z < TOE + 0.3 && open < 0.999 ? 1 : a.z > HEEL && a.z < TOE + 0.2 ? 0.45 : 0} />)}
      {/* the click as the blade shuts on the stock rail */}
      {klik > 0 && <>
        <mesh position={[SHUT, 0.05, TOE]}><sphereGeometry args={[0.08 + 0.25 * (1 - klik), 16, 12]} /><meshBasicMaterial color="#ffffff" transparent opacity={klik} toneMapped={false} /></mesh>
        <pointLight position={[SHUT, 0.3, TOE]} intensity={8 * klik} distance={3} color="#ffffff" />
      </>}
      {damper > 0.05 && <pointLight position={[1.6, 0.4, BAR_Z - 0.5]} intensity={3 * damper} distance={2.2} color="#2fa8ff" />}
      {bladeGlow > 0.3 && <pointLight position={[0.5, 0.35, 0.6]} intensity={2.5} distance={2.2} color="#ff8a30" />}
      <pointLight position={[-2.5, 4, 4]} intensity={30} distance={16} color="#fff4e6" />
      <pointLight position={[3, 2, -3]} intensity={10} distance={12} color="#7fb6ff" />
    </group>
  );
};
// the damper rod (chrome; glows blue with the damper)
const Rod2: React.FC<{a: V3; b: V3; glow: number}> = ({a, b, glow}) => {
  const len = Math.abs(b[0] - a[0]);
  return (
    <mesh position={[(a[0] + b[0]) / 2, a[1], a[2]]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, len, 12]} />
      <meshStandardMaterial color={glow > 0.4 ? '#bfe8ff' : '#e4e8ec'} emissive="#2fa8ff" emissiveIntensity={glow * 1.2} metalness={0.9} roughness={0.15} /></mesh>
  );
};

// ------------------------------------------------------------------ the world: single line, a crossing loop
type Inst = {p: V3; s: V3; ry: number};
const sleeperLayout = () => {
  const out: Inst[] = [];
  for (let s = S0; s < S1; s += 0.62) {
    const o = lo(s);
    if (o < 3.0) out.push({p: [o / 2, 0.03, ZA - s], s: [2.6 + o, 1, 1], ry: 0});
    else { out.push({p: [0, 0.03, ZA - s], s: [2.6, 1, 1], ry: 0}); const p = loopPath(s); out.push({p: [p.x, 0.03, p.z], s: [2.6, 1, 1], ry: -p.yaw}); }
  }
  return out;
};
const treeLayout = () => {
  const out: {p: V3; s: V3}[] = [], probe = Array.from({length: 160}, (_, i) => mainPath(S0 + (S1 - S0) * i / 159));
  for (let i = 0; out.length < 260 && i < 4000; i++) {
    const x = -180 + rand(i + 11) * 400, z = -320 + rand(i + 23) * 560, h = 6 + rand(i + 37) * 9;
    if (probe.every((p) => Math.hypot(p.x - x, p.z - z) > 16) && Math.hypot(x - D, Math.max(Math.abs(z - (ZA - LL / 2)) - LL / 2, 0)) > 18) out.push({p: [x, h * 0.62, z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  return out;
};

// a glowing band along a road (the top view's map of the two roads)
const Ribbon: React.FC<{path: Path; s1: number; s2: number; o: number; c: string}> = ({path, s1, s2, o, c}) => {
  const segs = useMemo(() => {
    const out: {x: number; z: number; len: number; ry: number}[] = [];
    for (let s = s1; s < s2; s += 2) {
      const a = path(s), b = path(Math.min(s + 2, s2)), dx = b.x - a.x, dz = b.z - a.z;
      out.push({x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, len: Math.hypot(dx, dz) + 0.05, ry: Math.atan2(dx, dz)});
    }
    return out;
  }, [path, s1, s2]);
  return <>{segs.map((g, i) => <mesh key={i} position={[g.x, 0.62, g.z]} rotation={[0, g.ry, 0]}><boxGeometry args={[1.0, 0.04, g.len]} />
    <meshBasicMaterial color={c} transparent opacity={o} toneMapped={false} depthWrite={false} /></mesh>)}</>;
};

// 'no motor': a gear with a red ring and slash, laid flat beside a set of points
const NoMotor: React.FC<{p: V3; o: number}> = ({p, o}) => (
  <group position={p} rotation={[-Math.PI / 2, 0, 0]} scale={o}>
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[1.6, 1.6, 0.2, 32]} /><meshBasicMaterial color="#e8edf2" toneMapped={false} /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.05]}><cylinderGeometry args={[0.6, 0.6, 0.25, 24]} /><meshBasicMaterial color="#5a6470" toneMapped={false} /></mesh>
    {Array.from({length: 8}, (_, k) => k * Math.PI / 4).map((a) => <mesh key={a} position={[Math.cos(a) * 1.75, Math.sin(a) * 1.75, 0]} rotation={[0, 0, a]}><boxGeometry args={[0.6, 0.55, 0.2]} /><meshBasicMaterial color="#e8edf2" toneMapped={false} /></mesh>)}
    <mesh position={[0, 0, 0.15]}><torusGeometry args={[2.9, 0.32, 10, 48]} /><meshBasicMaterial color="#ff2a2a" toneMapped={false} /></mesh>
    <mesh position={[0, 0, 0.2]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[5.8, 0.6, 0.1]} /><meshBasicMaterial color="#ff2a2a" toneMapped={false} /></mesh>
  </group>
);

type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean; top?: boolean; gold?: boolean};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  return [
    // the hook: ankle-high beside the points, pushing in on the blades as the train's wheels roll up from behind them
    {from: 0, look: (_u, t) => {
      const e = ramp(t, 0, 1.6), d = Math.max(t - 1.6, 0) * 0.12;
      return {cam: [-3.0 + 0.3 * e, 1.5 - 0.15 * e, ZA + 7 - 1.6 * e - d], at: [0.4, 0.3, ZA - 4 + 1.5 * e], fov: 42 - 5 * e, shadow: 14};
    }},
    // up to the whole loop: the single line splits into two roads and joins again, a set of points at each end
    {from: tl.at(1) - 0.1, look: (u) => {
      const e = smooth(Math.min(u * 1.6, 1));
      return {cam: [D / 2 + 3, 14 + 96 * e, ZA - 8 - 14 * e - 40 * (1 - e)], at: [D / 2, 0, ZA - LL / 2 + 22 * (1 - e)], fov: 50, shadow: 80, top: true};
    }},
    // the stage, close: one wheelset creeping in, its flange wedging between stock rail and blade
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([0.2, 2.5 - 0.15 * u, 5.4 - 0.3 * u]), at: st([1.0, 0.0, 0.1]), fov: 40, shadow: 8, stage: true})},
    // the stage, wider: axles in a row, the damper holding the blades, then the swing home and the click
    {from: tl.at(3) - 0.1, look: (u) => ({cam: st([3.2 - 0.2 * u, 3.6, 4.0 - 0.3 * u]), at: st([0.6, 0.0, -0.2]), fov: 44, shadow: 10, stage: true})},
    // back in the world at golden hour, the same low corner as the hook: the blades shut, the next train rolling up
    {from: tl.at(4) - 0.1, look: (u) => ({cam: [-2.7, 1.35, ZA + 5.8 - 0.5 * u], at: [0.4, 0.3, ZA - 2.5], fov: 37, shadow: 14, gold: true})},
  ];
};
const shotAt = (tl: TL, t: number) => {
  const shots = shotsOf(tl);
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].from) i++;
  const end = shots[i + 1]?.from ?? tl.length;
  return shots[i].look((t - shots[i].from) / (end - shots[i].from), t);
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const tex = useMemo(makeTextures, []);
  const beds = useMemo(() => [bedShape(mainPath, S0, S1, G / 2 + 1.0), bedShape(loopPath, 0, LL, G / 2 + 1.0),
    bedShape(mainPath, S0, S1, G / 2 + 2.0), bedShape(loopPath, 0, LL, G / 2 + 2.0)], []);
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
  // points A: 0 = set for the main line (normal), 1 = pushed over for the loop
  const set = tl.worldSet(t), moving = Math.abs(tl.worldSet(t + 0.05) - set) > 0.002;
  const swing = (s: number) => 1 - Math.min(Math.max(s / BLADE, 0), 1);
  const swingB = (s: number) => 1 - Math.min(Math.max((LL - s) / BLADE, 0), 1);
  const left = (s: number) => -G / 2 + 0.09 + GAP * (1 - set) * swing(s);
  const right = (s: number) => G / 2 - 0.09 - GAP * set * swing(s);
  const glow = moving ? 1.6 + Math.sin(frame * 0.9) * 0.4 : 0;
  const shut = set < 0.02, blink = Math.floor(frame / 8) % 2 === 0;
  const topO = shot.top ? ramp(t, tl.key(1) - 0.3, 0.6) : 0, pulse = 0.55 + 0.35 * Math.sin(frame * 0.25);
  const next = t > tl.at(4) - 0.2 ? tl.nose(t - tl.length) : null;
  return (
    <>
      <Environment />
      <Sky />
      <fog attach="fog" args={[shot.gold ? '#e8cfae' : '#d4e2ec', 80, 620]} />
      <hemisphereLight args={[shot.gold ? '#ffd9b0' : '#cfe2ff', '#4f4636', 0.6]} />
      <directionalLight position={shot.gold ? [focus[0] - 60, 14, focus[2] - 30] : [focus[0] - 40, 38, focus[2] + 28]} target-position={focus}
        intensity={shot.gold ? 3.6 : 3.4} color={shot.gold ? '#ffb46a' : '#fff1dc'} castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={300} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Stage t={t} tl={tl} /> : (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow><planeGeometry args={[1600, 1600]} /><meshStandardMaterial map={tex.grass} roughness={1} /></mesh>
          <Trees layout={trees} views={views} />
          <Pemandangan frame={frame} seed={5 + tl.seed} views={views} />
          {beds.map((g, i) => (
            <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i < 2 ? 0.1 + i * 0.004 : -0.02 + i * 0.002, 0]} receiveShadow>
              <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={1} />
            </mesh>
          ))}
          <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.9} /></Many>
          {/* the -x rail runs straight through both points; the +x one bends round the loop */}
          <Rail path={mainPath} o={() => -G / 2} s1={S0} s2={S1} step={1.5} />
          <Rail path={mainPath} o={() => G / 2} s1={S0} s2={0} step={1.5} />
          <Rail path={loopPath} dense={loopDense} o={() => G / 2} s1={0} s2={LL} />
          <Rail path={mainPath} o={() => G / 2} s1={LL} s2={S1} step={1.5} />
          {/* the inner rails between the heels */}
          <Rail path={mainPath} o={() => G / 2} s1={BLADE} s2={LL - BLADE} step={1.5} />
          <Rail path={loopPath} dense={loopDense} o={() => -G / 2} s1={BLADE} s2={LL - BLADE} />
          {/* points A (trailed by the hero train) and points B (lying for the loop) */}
          <Rail path={loopPath} o={left} s1={0} s2={BLADE} glow={glow} step={0.35} />
          <Rail path={mainPath} o={right} s1={0} s2={BLADE} glow={glow} step={0.35} />
          <Rail path={loopPath} o={() => -G / 2 + 0.09} s1={LL - BLADE} s2={LL} step={0.35} />
          <Rail path={mainPath} o={(s) => G / 2 - 0.09 - GAP * swingB(s)} s1={LL - BLADE} s2={LL} step={0.35} />
          {[0.3, 1.8, LL - 1.8, LL - 0.3].map((s) => {
            const a = s < LL / 2, l = off(loopPath(s), a ? left(s) : -G / 2 + 0.09)[0], r = a ? right(s) : G / 2 - 0.09 - GAP * swingB(s);
            return <mesh key={s} position={[(l + r) / 2, TOP + 0.02, ZA - s]} castShadow><boxGeometry args={[r - l, 0.04, 0.07]} /><meshStandardMaterial color="#2c2e31" metalness={0.6} roughness={0.5} /></mesh>;
          })}
          {/* the closed road, flashing red while the blades lie against it */}
          {shut && blink && !shot.top && <mesh position={[G / 2 - 0.05, TOP + 0.16, ZA - BLADE / 2]}><boxGeometry args={[0.05, 0.02, BLADE]} />
            <meshBasicMaterial color="#ff2a2a" toneMapped={false} /></mesh>}
          {shut && !shot.top && <mesh position={[G / 2 + 0.25, TOP + 0.05, ZA - 0.6]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.12, 0.2, 24]} />
            <meshBasicMaterial color="#ff2a2a" transparent opacity={blink ? 0.9 : 0.25} toneMapped={false} /></mesh>}
          {/* the top view: both roads drawn in light, both points glowing white, no motor at either */}
          {topO > 0.01 && <>
            <Ribbon path={mainPath} s1={-30} s2={LL + 30} o={0.9 * topO} c="#7fe8ff" />
            <Ribbon path={loopPath} s1={0} s2={LL} o={0.9 * topO} c="#ffe066" />
            {[ZA - 6, ZA - LL + 6].map((z) => (
              <mesh key={z} position={[0.8, 0.7, z]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[6.5, 7.6, 48]} />
                <meshBasicMaterial color="#ffffff" transparent opacity={topO * pulse} toneMapped={false} depthWrite={false} /></mesh>
            ))}
            {[ZA - 6, ZA - LL + 6].map((z) => <NoMotor key={z} p={[-9.5, 0.8, z]} o={2.2 * topO} />)}
          </>}
          <Train path={trainPath} front={tl.nose(t)} frame={frame} cars={CARS} xray={shot.top} />
          {next !== null && <Train path={trainPath} front={next} frame={frame} cars={CARS} />}
        </>
      )}
    </>
  );
};

// a word or two at the top of the frame for each beat
const Label: React.FC<{text: string; frames: number; c?: string; size?: number}> = ({text, frames, c = '#ffd23a', size = 92}) => {
  const f = useCurrentFrame();
  const k = Math.min(6, frames / 3);
  const o = interpolate(f, [0, k, frames - k, frames + 0.01], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top: 130, width: '100%', textAlign: 'center', opacity: o}}>
      <span style={{fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, fontSize: size, color: c, letterSpacing: 4,
        textShadow: '0 6px 18px rgba(0,0,0,0.75), 0 0 4px #000'}}>{text}</span>
    </div>
  );
};

export const WeselPegas: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const t = frame / fps;
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const F = (s: number) => Math.round(s * fps);
  const labels: {text: string; a: number; b: number; c?: string}[] = [
    {text: 'SALAH ARAH', a: 0.3, b: tl.at(1) - 0.2, c: '#ff4a3a'},
    {text: 'TANPA MOTOR', a: tl.key(1) - 0.2, b: tl.at(2) - 0.2},
    {text: 'BIBIR RODA', a: tl.key(2) - 0.2, b: tl.at(3) - 0.2},
    {text: 'DITAHAN SEBENTAR', a: tl.key(3) - 0.2, b: tl.KLIK - 0.05, c: '#6fd0ff'},
    {text: 'KLIK', a: tl.KLIK, b: Math.min(tl.KLIK + 0.8, tl.at(4) - 0.15), c: '#ffffff'},
    {text: 'SIAP LAGI', a: tl.key(4) - 0.2, b: tl.length},
  ];
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} />
      </ThreeCanvas>
      {/* golden hour over the closing shot */}
      {t > tl.at(4) - 0.1 && <AbsoluteFill style={{background: 'linear-gradient(rgba(255,150,60,0.22), rgba(255,110,30,0.10) 60%, rgba(120,50,10,0.12))'}} />}
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.5} /></Sequence>
      <Sequence from={F(1.0)}><Audio src={staticFile('sfx/metal.wav')} volume={0.35} /></Sequence>
      <Sequence from={F(tl.key(1) - 0.1)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.25} /></Sequence>
      <Sequence from={F(tl.key(2) - 0.3)}><Audio src={staticFile('sfx/metal.wav')} volume={0.25} /></Sequence>
      <Sequence from={F(tl.KLIK - 0.03)}><Audio src={staticFile('sfx/hit.wav')} volume={0.35} /></Sequence>
      <Sequence from={F(tl.LAST + 1.95)}><Audio src={staticFile('sfx/metal.wav')} volume={0.2} /></Sequence>
      {labels.filter((l) => l.b > l.a + 0.2).map((l) => <Sequence key={l.text} from={F(l.a)} durationInFrames={F(l.b - l.a)}><Label text={l.text} frames={F(l.b - l.a)} c={l.c} size={l.text.length > 12 ? 78 : 92} /></Sequence>)}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
