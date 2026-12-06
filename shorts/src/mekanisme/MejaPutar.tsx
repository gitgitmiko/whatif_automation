import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {PersonReal} from '../kit3d/personReal';
import {SoftCaptions} from '../scene3d';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Rod, Sky, TOP, Train, Trees, bedShape, captionLines, makeTextures, viewsOf} from './dunia';

// Mechanism: the locomotive turntable. A rail bridge resting on one centre pivot, in a round pit; the loco stops exactly
// over the pivot so its weight balances, the locking pin is lifted, a few men push the long poles and the bridge swings
// until its rails line up with the road out: the loco turns round without any curve.
// Beats (motion on each line's key word): 1 hook, flash-forward: workers pushing the poles, the bridge with the loco
// sweeping toward the camera; 2 the dark stage, a dead-end track, a U-turn arrow struck out in red; 3 the stage, the
// turntable cut away: the centre pivot lit yellow, the end wheels rolling on the ring rail; 4 the world: the loco creeps
// on, its centre-of-weight marker meets the pivot (green), the pin lifts, the bridge turns; 5 after 180 deg the pin
// drops with a click, the rails line up, the loco drives off the other way, top-down, then the opening frame (loop).
// The world: a straight line ending in the turntable pit at the far end of the scenery (z = ZC), radial stubs, a shed.

const R = 10.5;                 // bridge half length (m); the pit wall is at R + 0.3
const PIT = 1.8;                // pit depth
const ZC = -470;                // pit centre (beyond the scenery's bushes and posts, which run along x = 0)
const GT = 0.24;                // girder top (the bridge timbers sit on it, the rails on them at TOP)
const RING_Y = -PIT + 0.18, WR = 0.28, RR = Math.hypot(R - 0.4, G / 2);   // ring rail top, end wheel radius, ring radius
const S0 = -150, S1 = -(ZC + R + 0.3);   // main line s range (z = -s), ending at the pit edge
const path: Path = (s) => ({x: 0, z: -s, yaw: 0});
const local: Path = (s) => ({x: 0, z: -s, yaw: 0});       // the bridge's own straight, inside its rotating group
const STUBS = [2.2, Math.PI, 4.1];                        // radial roads (angle psi: x = sin psi, z = cos psi from the centre)
const stub = (psi: number): Path => (s) => ({x: (R + 0.3 + s) * Math.sin(psi), z: ZC + (R + 0.3 + s) * Math.cos(psi), yaw: Math.atan2(Math.sin(psi), -Math.cos(psi))});
const STAGE2: V3 = [3000, 0, 0], STAGE3: V3 = [3000, 0, 300];

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const k3 = key(3), k4 = key(4), turnA = k3 + 1.3, turnB = Math.max(k4 + 0.1, turnA + 2.2), loopAt = n.length - 0.45;
  // the world's turntable at time t (the hook is a flash-forward: mid-turn, the men pushing)
  const world = (t0: number) => {
    const t = t0 >= loopAt ? 0 : t0;
    if (t < at(3) - 0.1) return {theta: 0.5 + 0.16 * t, c: 0, pin: 1, push: true, ball: 0, glow: 0, flash: 0};
    const c = t < k4 + 0.9 ? 12 * (1 - ramp(t, at(3) - 0.1, k3 - at(3) + 0.1)) : -4 * (t - k4 - 0.9) ** 2;
    const tb = t - (k4 + 0.37);
    const bounce = tb > 0 ? 0.14 * Math.abs(Math.sin(tb * 16)) * Math.exp(-tb * 7) : 0;
    return {theta: Math.PI * ramp(t, turnA, turnB - turnA), c,
      pin: ramp(t, k3 + 0.4, 0.5) * (1 - ramp(t, k4 + 0.15, 0.22)) + bounce,
      push: t > turnA - 0.4 && t < turnB, ball: t < k4 ? 1 : 0, glow: ramp(t, k4 + 0.3, 0.3),
      flash: tb > 0 && tb < 0.35 ? 1 - tb / 0.35 : 0};
  };
  return {at, key, length: n.length, seed: n.seed ?? 0, loopAt, world,
    arc: (t: number) => ramp(t, at(1) + 0.2, Math.max(key(1) - at(1) - 0.3, 0.4)),   // the U-turn arrow draws itself
    cross: (t: number) => ramp(t, key(1), 0.25),                                        // and is struck out
    theta3: (t: number) => 0.12 * (t - at(2)) - 0.25,                                  // the cutaway bridge turning slowly
    pivot: (t: number) => ramp(t, key(2) - 0.1, 0.4),                                  // the centre pivot lights
    wheel: (t: number) => ramp(t, key(2) + 0.9, 0.4)};                                 // then the end wheels and ring rail
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the turntable: pit and bridge (local, centre at 0)
const concrete = '#a7a196';
// pit wall, floor, ring rail, pivot pedestal, coping and the two pin sockets; cut: a wedge facing psiCut is left open
const Pit: React.FC<{cut?: number; ring: number}> = ({cut, ring}) => {
  const tS = cut === undefined ? 0 : cut + 0.95, tL = cut === undefined ? Math.PI * 2 : Math.PI * 2 - 1.9;
  const rS = cut === undefined ? 0 : cut + 0.95 - Math.PI / 2;
  return (
    <group>
      <mesh position={[0, -PIT / 2, 0]} receiveShadow><cylinderGeometry args={[R + 0.3, R + 0.3, PIT, 72, 1, true, tS, tL]} />
        <meshStandardMaterial color="#8d877c" roughness={0.95} side={THREE.DoubleSide} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -PIT, 0]} receiveShadow><circleGeometry args={[R + 0.3, 72]} /><meshStandardMaterial color="#5d5a54" roughness={1} /></mesh>
      {/* coping stones round the rim */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} receiveShadow><ringGeometry args={[R + 0.3, R + 1.3, 72, 1, rS, tL]} /><meshStandardMaterial color={concrete} roughness={0.9} /></mesh>
      {/* the ring rail the end wheels run on, on its foot ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -PIT + 0.02, 0]}><ringGeometry args={[RR - 0.35, RR + 0.35, 96]} /><meshStandardMaterial color="#77736b" roughness={1} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, RING_Y - 0.07, 0]}><torusGeometry args={[RR, 0.07, 8, 128]} />
        <meshStandardMaterial color={ring > 0.5 ? '#ffb347' : '#cfd3d8'} emissive="#ff8a00" emissiveIntensity={ring * 1.6} metalness={0.9} roughness={0.25} /></mesh>
      <mesh position={[0, -PIT + 0.06, 0]}><cylinderGeometry args={[RR + 0.12, RR + 0.12, 0.1, 96, 1, true]} /><meshStandardMaterial color="#4b4a47" side={THREE.DoubleSide} /></mesh>
      {/* the pivot's concrete pedestal */}
      <mesh position={[0, -PIT + 0.225, 0]} castShadow receiveShadow><cylinderGeometry args={[1.3, 1.5, 0.45, 32]} /><meshStandardMaterial color={concrete} roughness={0.9} /></mesh>
      {/* pin sockets where the bridge locks, at both ends of the main road */}
      {[1, -1].map((e) => (
        <group key={e} position={[0, 0.14, e * (R + 0.4)]}>
          <mesh castShadow><boxGeometry args={[0.7, 0.26, 0.7]} /><meshStandardMaterial color="#e2b81c" roughness={0.6} /></mesh>
          <mesh position={[0, 0.131, 0]}><boxGeometry args={[0.22, 0.01, 0.22]} /><meshStandardMaterial color="#111" /></mesh>
        </group>
      ))}
    </group>
  );
};

// the centre pivot: a turned steel king post, mushroom-shaped, on the pedestal up to the bridge's centre casting
const PIVOT_Y0 = -PIT + 0.45, PIVOT_Y1 = GT - 1.1;
const pivotGeo = () => {
  const h = PIVOT_Y1 - PIVOT_Y0;
  const pts = [[0, 0], [0.95, 0], [0.95, 0.07], [0.55, 0.14], [0.32, 0.26], [0.3, h * 0.62], [0.62, h * 0.8], [0.72, h * 0.92], [0.72, h], [0, h]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, 48);
};
const Pivot: React.FC<{glow: number}> = ({glow}) => {
  const geo = useMemo(pivotGeo, []);
  return (
    <mesh geometry={geo} position={[0, PIVOT_Y0, 0]} castShadow>
      <meshStandardMaterial color={glow > 0.3 ? '#ffd23a' : '#7d848c'} emissive="#ffb800" emissiveIntensity={glow * 1.8} metalness={0.8} roughness={0.3} />
    </mesh>
  );
};

// a fish-belly plate girder, deeper over the pivot than at the ends (shape: x along the bridge, y down from the top)
const girderGeo = () => {
  const sh = new THREE.Shape();
  sh.moveTo(-R, 0); sh.lineTo(R, 0); sh.lineTo(R, -0.45); sh.quadraticCurveTo(0, -1.75, -R, -0.45); sh.lineTo(-R, 0);
  return new THREE.ExtrudeGeometry(sh, {depth: 0.2, bevelEnabled: false, curveSegments: 24});
};
const timbers = Array.from({length: Math.floor((2 * R - 0.4) / 0.6) + 1}, (_, i) => ({p: [0, GT + 0.06, -R + 0.2 + i * 0.6] as V3, s: [2.5, 1, 1] as V3}));

// the bridge, along local z; ghost: steelwork as glass (the cutaway); pin 0..1 lifted; workers on the nose-end poles
const Bridge: React.FC<{theta: number; ghost?: boolean; pin: number; wheelGlow: number; railGlow: number; push?: boolean; workers?: boolean; frame: number; spin?: number}> =
  ({theta, ghost, pin, wheelGlow, railGlow, push, workers, frame, spin}) => {
    const geo = useMemo(girderGeo, []);
    const steel = ghost
      ? <meshStandardMaterial color="#7fb2d9" transparent opacity={0.22} depthWrite={false} metalness={0.3} roughness={0.5} />
      : <meshStandardMaterial color="#3e4a55" metalness={0.55} roughness={0.5} />;
    const wood = ghost
      ? <meshStandardMaterial color="#9a7a55" transparent opacity={0.25} depthWrite={false} />
      : <meshStandardMaterial color="#5e4128" roughness={0.9} />;
    const wspin = (spin ?? theta) * RR / WR;
    const pinMat = <meshStandardMaterial color={pin > 0.05 ? '#ff7a1a' : '#c0261e'} emissive="#ff5a00" emissiveIntensity={pin > 0.05 ? 1.2 : 0.15} roughness={0.5} />;
    return (
      <group rotation={[0, theta, 0]}>
        {/* main girders under the rails, their top flanges, cross ties, the centre casting over the pivot, end beams */}
        {[-G / 2, G / 2].map((x) => (
          <group key={x}>
            <mesh geometry={geo} position={[x + 0.1, GT, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow={!ghost}>{steel}</mesh>
            <mesh position={[x, GT - 0.02, 0]} castShadow={!ghost}><boxGeometry args={[0.46, 0.04, 2 * R]} />{steel}</mesh>
          </group>
        ))}
        {Array.from({length: 13}, (_, k) => -R + 0.8 + k * ((2 * R - 1.6) / 12)).map((z) => (
          <mesh key={z} position={[0, GT - 0.2, z]}><boxGeometry args={[G - 0.2, 0.28, 0.14]} />{steel}</mesh>
        ))}
        <mesh position={[0, PIVOT_Y1 + 0.1, 0]}><boxGeometry args={[G + 0.3, 0.2, 1.3]} />{steel}</mesh>
        {[1, -1].map((e) => <mesh key={e} position={[0, GT - 0.24, e * (R - 0.15)]} castShadow={!ghost}><boxGeometry args={[4.4, 0.48, 0.3]} />{steel}</mesh>)}
        {/* timbers and the two rails */}
        <Many at={timbers}><boxGeometry args={[1, 0.12, 0.22]} />{wood}</Many>
        <Rail path={local} o={() => -G / 2} s1={-R} s2={R} glow={railGlow} step={2 * R} />
        <Rail path={local} o={() => G / 2} s1={-R} s2={R} glow={railGlow} step={2 * R} />
        {/* walkways with handrails on both sides */}
        {[-1, 1].map((sd) => (
          <group key={sd}>
            <mesh position={[sd * 1.75, GT - 0.03, 0]} receiveShadow><boxGeometry args={[0.9, 0.05, 2 * R]} />{wood}</mesh>
            {Array.from({length: 11}, (_, k) => -R + 0.2 + k * ((2 * R - 0.4) / 10)).map((z) => (
              <mesh key={z} position={[sd * 2.15, GT + 0.45, z]}><boxGeometry args={[0.05, 0.95, 0.05]} />{steel}</mesh>
            ))}
            <mesh position={[sd * 2.15, GT + 0.92, 0]}><boxGeometry args={[0.06, 0.06, 2 * R - 0.4]} />{steel}</mesh>
          </group>
        ))}
        {/* end carriages: a leg under each girder end down to a wheel on the ring rail */}
        {[1, -1].flatMap((e) => [-G / 2, G / 2].map((x) => (
          <group key={`${e}${x}`} position={[x, 0, e * (R - 0.4)]}>
            <mesh position={[0, (GT - 0.45 + RING_Y + WR) / 2, 0]}><boxGeometry args={[0.26, GT - 0.45 - RING_Y - WR + 0.1, 0.55]} />{steel}</mesh>
            <group position={[0, RING_Y + WR, 0]} rotation={[0, 0, 0]}>
              <group rotation={[0, 0, wspin]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[WR, WR, 0.16, 24]} />
                  <meshStandardMaterial color={wheelGlow > 0.5 ? '#ffb347' : '#a3a8ae'} emissive="#ff8a00" emissiveIntensity={wheelGlow * 1.6} metalness={0.8} roughness={0.3} /></mesh>
                <mesh position={[0, WR * 0.6, 0.09]}><boxGeometry args={[0.06, WR * 0.7, 0.02]} /><meshStandardMaterial color="#f4f4f0" /></mesh>
              </group>
            </group>
          </group>
        )))}
        {/* locking pins at both ends: a bracket off the end beam, the pin sliding up and down through it */}
        {[1, -1].map((e) => (
          <group key={e} position={[0, 0, e * (R + 0.4)]}>
            <mesh position={[0, GT - 0.12, -e * 0.15]}><boxGeometry args={[0.5, 0.12, 0.6]} />{steel}</mesh>
            <group position={[0, 0.27 + 0.6 * pin, 0]}>
              <mesh castShadow><boxGeometry args={[0.18, 0.62, 0.18]} />{pinMat}</mesh>
              <mesh position={[0, 0.33, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.6, 8]} />{pinMat}</mesh>
            </group>
          </group>
        ))}
        {/* push poles out past the rim at both ends */}
        {[1, -1].map((e) => (
          <group key={e}>
            <Rod a={[e * 1.2, GT + 0.1, e * (R - 0.9)]} b={[e * 1.2, 1.15, e * (R + 0.9)]} r={0.07} c="#6b4a2c" />
            <Rod a={[e * 1.2, 1.15, e * (R + 0.9)]} b={[e * 1.2, 1.15, e * (R + 4.6)]} r={0.07} c="#6b4a2c" />
          </group>
        ))}
        {/* three men on the nose-end pole (z < 0), pushing it the way the bridge turns (-x there) */}
        {workers && [R + 1.6, R + 2.7, R + 3.8].map((z, k) => (
          <group key={z} position={[-1.2 + 0.6, 0, -z]} rotation={[0, -Math.PI / 2, 0]}>
            <group rotation={[push ? 0.28 : 0, 0, 0]}>
              <PersonReal pose={push ? 'memegang' : 'berdiri'} frame={frame + k * 9} />
            </group>
          </group>
        ))}
      </group>
    );
  };

// ------------------------------------------------------------------ stage 2: a dead-end track, a U-turn struck out
const sleepers2 = Array.from({length: 54}, (_, i) => ({p: [0, 0.03, -7 + i * 0.62] as V3, s: [2.6, 1, 1] as V3}));
const Stage2: React.FC<{t: number; tl: TL; frame: number}> = ({t, tl, frame}) => {
  const arc = tl.arc(t), x = tl.cross(t), r = 3.6, h = 0.5, cx = -r, cz = -5.8;
  const a = Math.max(arc * Math.PI, 0.001);
  const head: V3 = [cx + r * Math.cos(a), h, cz - r * Math.sin(a)];
  const tan = new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
  const pop = x * (1 + 0.35 * Math.sin(x * Math.PI));
  return (
    <group position={STAGE2}>
      <mesh><sphereGeometry args={[45, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow><circleGeometry args={[24, 64]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
      <gridHelper args={[48, 48, '#24435f', '#1c3449']} position={[0, -0.01, 0]} />
      <Many at={sleepers2} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial color="#4a3a2c" roughness={0.9} /></Many>
      <Rail path={local} o={() => -G / 2} s1={-26} s2={7.2} step={40} />
      <Rail path={local} o={() => G / 2} s1={-26} s2={7.2} step={40} />
      {/* buffer stop at the dead end */}
      <group position={[0, 0, -7.6]}>
        {[-0.75, 0.75].map((bx) => <mesh key={bx} position={[bx, 0.6, 0]} castShadow><boxGeometry args={[0.2, 1.2, 0.3]} /><meshStandardMaterial color="#5a6068" metalness={0.5} roughness={0.5} /></mesh>)}
        <mesh position={[0, 1.15, 0.05]} castShadow><boxGeometry args={[2.6, 0.45, 0.3]} /><meshStandardMaterial color="#d1262b" roughness={0.6} /></mesh>
        {[-0.8, 0, 0.8].map((bx) => <mesh key={bx} position={[bx, 1.15, 0.21]}><boxGeometry args={[0.32, 0.46, 0.02]} /><meshStandardMaterial color="#f2f2ee" /></mesh>)}
      </group>
      <Train path={local} front={5.6} frame={frame} cars={0} />
      {/* the U-turn the loco cannot make: a red arrow drawing itself round, then a cross over it */}
      <mesh position={[cx, h, cz]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[r, 0.22, 10, 64, a]} />
        <meshBasicMaterial color="#ff3b30" toneMapped={false} /></mesh>
      <mesh position={head} quaternion={q}><coneGeometry args={[0.6, 1.2, 20]} /><meshBasicMaterial color="#ff3b30" toneMapped={false} /></mesh>
      {x > 0 && (
        <group position={[cx, 3.2, cz]} rotation={[0, -0.7, 0]} scale={pop}>
          {[1, -1].map((s) => <mesh key={s} rotation={[0, 0, s * Math.PI / 4]}><boxGeometry args={[6.2, 0.75, 0.3]} /><meshBasicMaterial color="#ff1a1a" toneMapped={false} /></mesh>)}
        </group>
      )}
      <pointLight position={[6, 9, 8]} intensity={60} distance={40} color="#fff4e6" />
      <pointLight position={[-8, 5, -4]} intensity={25} distance={30} color="#7fb6ff" />
    </group>
  );
};

// ------------------------------------------------------------------ stage 3: the turntable cut away
const Stage3: React.FC<{t: number; tl: TL; frame: number}> = ({t, tl, frame}) => {
  const th = tl.theta3(t), pv = tl.pivot(t), wh = tl.wheel(t), CUT = 0.35;
  const rS = CUT + 0.95 - Math.PI / 2;
  return (
    <group position={STAGE3}>
      <mesh><sphereGeometry args={[45, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow><ringGeometry args={[R + 1.3, 24, 72, 1, rS, Math.PI * 2 - 1.9]} />
        <meshStandardMaterial color="#16293b" roughness={0.9} side={THREE.DoubleSide} /></mesh>
      <Pit cut={CUT} ring={wh} />
      <Pivot glow={pv} />
      <Bridge theta={th} ghost pin={1} wheelGlow={wh} railGlow={0} frame={frame} />
      {/* a halo round the pivot once it lights */}
      {pv > 0 && <mesh position={[0, PIVOT_Y1 - 0.2, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.2 + 0.2 * Math.sin(t * 6), 0.04, 8, 48]} />
        <meshBasicMaterial color="#ffd23a" transparent opacity={pv * 0.9} toneMapped={false} /></mesh>}
      <pointLight position={[6, 7, 10]} intensity={70} distance={40} color="#fff4e6" />
      <pointLight position={[-6, 2, -6]} intensity={30} distance={30} color="#7fb6ff" />
      <pointLight position={[0, -0.4, 4]} intensity={8} distance={10} color="#ffe2a0" />
    </group>
  );
};

// ------------------------------------------------------------------ the world
const sleeperLayout = () => {
  const out: {p: V3; s: V3; ry: number}[] = [];
  for (let s = S0; s < S1 - 0.2; s += 0.62) { const p = path(s); out.push({p: [p.x, 0.03, p.z], s: [2.6, 1, 1], ry: -p.yaw}); }
  for (const psi of STUBS) for (let s = 0.3; s < 19.5; s += 0.62) { const p = stub(psi)(s); out.push({p: [p.x, 0.03, p.z], s: [2.6, 1, 1], ry: -p.yaw}); }
  return out;
};
const treeLayout = () => {
  const out: {p: V3; s: V3}[] = [];
  const near = (x: number, z: number) => {
    if (Math.abs(x) < 16 && z > ZC) return true;
    if (Math.hypot(x, z - ZC) < R + 34) return true;
    return false;
  };
  for (let i = 0; out.length < 240 && i < 5000; i++) {
    const x = -170 + rand(i + 11) * 340, z = ZC - 140 + rand(i + 23) * 420, h = 6 + rand(i + 37) * 9;
    if (!near(x, z)) out.push({p: [x, h * 0.62, z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  return out;
};
const groundGeo = () => {
  const sh = new THREE.Shape();
  sh.moveTo(-0.5, -0.5); sh.lineTo(0.5, -0.5); sh.lineTo(0.5, 0.5); sh.lineTo(-0.5, 0.5); sh.lineTo(-0.5, -0.5);
  const hole = new THREE.Path();
  hole.absarc(0, -ZC / 1600, (R + 0.3) / 1600, 0, Math.PI * 2, false);
  sh.holes.push(hole);
  return new THREE.ShapeGeometry(sh, 96);
};

// a buffer stop at a stub's end, and the engine shed over the stub straight across from the main line
const Buffer: React.FC<{psi: number}> = ({psi}) => {
  const p = stub(psi)(19.6);
  return (
    <group position={[p.x, 0, p.z]} rotation={[0, psi, 0]}>
      {[-0.75, 0.75].map((bx) => <mesh key={bx} position={[bx, 0.6, 0]} castShadow><boxGeometry args={[0.2, 1.2, 0.3]} /><meshStandardMaterial color="#5a6068" metalness={0.5} roughness={0.5} /></mesh>)}
      <mesh position={[0, 1.15, 0]} castShadow><boxGeometry args={[2.6, 0.45, 0.3]} /><meshStandardMaterial color="#d1262b" roughness={0.6} /></mesh>
    </group>
  );
};
const Shed: React.FC = () => {
  const z0 = ZC - (R + 0.3 + 6), L = 26, zc = z0 - L / 2, W = 9;
  return (
    <group position={[0, 0, zc]}>
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * W / 2, 3, 0]} castShadow receiveShadow><boxGeometry args={[0.4, 6, L]} /><meshStandardMaterial color="#c9b79a" roughness={0.9} /></mesh>)}
      <mesh position={[0, 3, -L / 2]} castShadow><boxGeometry args={[W, 6, 0.4]} /><meshStandardMaterial color="#c9b79a" roughness={0.9} /></mesh>
      {[-1, 1].map((sd) => <mesh key={`r${sd}`} position={[sd * W / 4, 6.9, 0]} rotation={[0, 0, -sd * 0.42]} castShadow><boxGeometry args={[W / 2 + 0.9, 0.2, L + 0.8]} /><meshStandardMaterial color="#7a3b2a" roughness={0.85} /></mesh>)}
      <mesh position={[0, 6.6, L / 2 - 0.1]}><boxGeometry args={[W, 1.4, 0.3]} /><meshStandardMaterial color="#c9b79a" roughness={0.9} /></mesh>
      <mesh position={[0, 2.9, -L / 2 + 0.3]}><boxGeometry args={[W - 0.5, 5.8, 0.1]} /><meshStandardMaterial color="#1b1a18" roughness={1} /></mesh>
    </group>
  );
};

type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: 2 | 3; up?: V3};
const st = (S: V3, v: V3): V3 => [S[0] + v[0], S[1] + v[1], S[2] + v[2]];
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => [
  // the hook: low at the pit's rim, just ahead of the nose end; the men push the pole and the loco sweeps at the lens
  {from: 0, look: (_u, t) => {
    const th = tl.world(t).theta, gap = 0.36 + 0.4 * (1 - smooth(Math.min(t / 1.5, 1))), pc = th + Math.PI + gap, pa = th + Math.PI - 0.02;
    return {cam: [(R + 8.5) * Math.sin(pc), 3.0, ZC + (R + 8.5) * Math.cos(pc)], at: [11 * Math.sin(pa), 1.5, ZC + 11 * Math.cos(pa)], fov: 54, shadow: 30};
  }},
  // the dark stage: the dead end, the U-turn drawn and struck out
  {from: tl.at(1) - 0.1, look: (u) => ({cam: st(STAGE2, [10 - u, 17 - u, -22 + 1.5 * u]), at: st(STAGE2, [-2.4, 0.5, -1]), fov: 50, shadow: 30, stage: 2})},
  // the stage: the turntable cut open, the pivot and end wheels
  {from: tl.at(2) - 0.1, look: (u) => ({cam: st(STAGE3, [6 - 0.6 * u, 6.5 - 0.5 * u, 17.5 - u]), at: st(STAGE3, [0, -1.1, 2.5]), fov: 48, shadow: 30, stage: 3})},
  // the world, three-quarter from above: the loco creeps on to the balance point, the pin lifts, the bridge turns
  {from: tl.at(3) - 0.1, look: (u) => ({cam: [19 - 1.5 * u, 22, ZC - 27 + u], at: [0, 0.5, ZC + 3], fov: 50, shadow: 40})},
  // top-down: 180 degrees, locked, the loco drives off the other way
  {from: tl.at(4) - 0.1, look: (u) => ({cam: [0, 54 - 7 * u, ZC + 3], at: [0, 0, ZC + 3], fov: 50, shadow: 40, up: [0, 0, -1]})},
];
const shotAt = (tl: TL, t: number) => {
  const shots = shotsOf(tl);
  if (t >= tl.loopAt) return shots[0].look(0, 0);   // the loop: back to the opening frame
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].from) i++;
  const end = shots[i + 1]?.from ?? tl.length;
  return shots[i].look((t - shots[i].from) / (end - shots[i].from), t);
};

const World: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const tex = useMemo(makeTextures, []);
  const ground = useMemo(groundGeo, []);
  const beds = useMemo(() => [bedShape(path, S0, S1, G / 2 + 1.0), bedShape(path, S0, S1 - 0.6, G / 2 + 2.0),
    ...STUBS.map((psi) => bedShape(stub(psi), 0, 20, G / 2 + 1.0))], []);
  const sleepers = useMemo(sleeperLayout, []), trees = useMemo(treeLayout, []);
  const views = useMemo(() => viewsOf((u) => { const s = shotAt(tl, u); return {cam: s.cam, at: s.at, stage: !!s.stage}; }, tl.length), [tl]);
  const w = tl.world(t);
  const green = Math.abs(w.c) < 0.4;
  return (
    <>
      <mesh geometry={ground} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} scale={[1600, 1600, 1]} receiveShadow><meshStandardMaterial map={tex.grass} roughness={1} /></mesh>
      <Trees layout={trees} views={views} />
      <Pemandangan frame={frame} seed={9 + tl.seed} views={views} />
      {beds.map((g, i) => (
        <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i === 1 ? -0.02 : 0.1, 0]} receiveShadow>
          <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={1} />
        </mesh>
      ))}
      <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.9} /></Many>
      {[-G / 2, G / 2].map((o) => (
        <group key={o}>
          <Rail path={path} o={() => o} s1={S0} s2={S1 - 22} step={1.5} />
          <Rail path={path} o={() => o} s1={S1 - 22} s2={S1} glow={w.glow} step={30} />
          {STUBS.map((psi) => <Rail key={psi} path={stub(psi)} o={() => o} s1={0} s2={19.8} step={30} />)}
        </group>
      ))}
      {STUBS.map((psi) => <Buffer key={psi} psi={psi} />)}
      <Shed />
      <group position={[0, 0, ZC]}>
        <Pit ring={0} />
        <Pivot glow={0} />
        <Bridge theta={w.theta} pin={w.pin} wheelGlow={0} railGlow={w.glow} push={w.push} workers frame={frame} />
        <group rotation={[0, w.theta, 0]}>
          <Train path={local} front={8.5 - w.c} frame={frame} cars={0} />
          {/* the centre-of-weight marker above the loco, the target over the pivot: they meet and turn green */}
          {w.ball > 0 && (
            <>
              <mesh position={[0, 6.4, w.c]}><sphereGeometry args={[0.5, 24, 16]} /><meshBasicMaterial color={green ? '#2dff8a' : '#ff9a1f'} toneMapped={false} /></mesh>
              <mesh position={[0, 5.2, w.c]}><cylinderGeometry args={[0.04, 0.04, 2.4, 6]} /><meshBasicMaterial color={green ? '#2dff8a' : '#ff9a1f'} toneMapped={false} /></mesh>
              <mesh position={[0, 6.4, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.85, 0.08, 10, 40]} /><meshBasicMaterial color={green ? '#2dff8a' : '#ffd23a'} toneMapped={false} /></mesh>
              {Array.from({length: 7}, (_, k) => <mesh key={k} position={[0, -0.5 + k * 0.95, 0]}><boxGeometry args={[0.06, 0.5, 0.06]} /><meshBasicMaterial color={green ? '#2dff8a' : '#ffd23a'} toneMapped={false} /></mesh>)}
            </>
          )}
        </group>
        {/* the click: a flash at both pins as they drop home */}
        {w.flash > 0 && [1, -1].map((e) => (
          <mesh key={e} position={[0, 0.6, e * (R + 0.4)]} scale={1 + (1 - w.flash) * 2.2}><sphereGeometry args={[0.6, 16, 12]} />
            <meshBasicMaterial color="#fff2a0" transparent opacity={w.flash} toneMapped={false} depthWrite={false} /></mesh>
        ))}
      </group>
    </>
  );
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const shot = shotAt(tl, t);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.up.set(...(shot.up ?? [0, 1, 0]));
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.05; cam.far = 1500;
  cam.updateProjectionMatrix();
  const S = shot.shadow, focus = shot.at;
  return (
    <>
      <Environment />
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 90, 620]} />
      <hemisphereLight args={['#cfe2ff', '#4f4636', 0.6]} />
      <directionalLight position={[focus[0] - 40, 38, focus[2] + 28]} target-position={focus} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={260} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage === 2 ? <Stage2 t={t} tl={tl} frame={frame} /> : shot.stage === 3 ? <Stage3 t={t} tl={tl} frame={frame} /> : <World frame={frame} t={t} tl={tl} />}
    </>
  );
};

export const MejaPutar: React.FC<Naskah> = (naskah) => {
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
      <Sequence from={Math.round((tl.key(1) - 0.05) * fps)}><Audio src={staticFile('sfx/wrong.wav')} volume={0.35} /></Sequence>
      <Sequence from={Math.round((tl.key(2) - 0.1) * fps)}><Audio src={staticFile('sfx/machine.wav')} volume={0.3} /></Sequence>
      <Sequence from={Math.round((tl.key(4) + 0.3) * fps)}><Audio src={staticFile('sfx/metal.wav')} volume={0.45} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
