import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {WHEEL_R} from '../worlds/rel/trains';
import {Environment, G, Naskah, P, Path, Pemandangan, Rail, Sky, TOP, Trees, View, bedShape, captionLines, makeTextures, off, viewsOf} from './dunia';

// Mechanism: the bogie, how a rigid 20 m car takes a sharp curve. Beats (motion on each line's key word):
// 1 hook: a KRL rushes into a curve at the camera, which dives under it — the body stays straight while the wheeled
//   frame beneath turns (yellow dashed: the body's axis, cyan: the bogie's); 2 the problem: wheels pinned to the body
//   (red) cannot follow the bending rails and end up off the rail line; 3 the bogie: the body lifts off and the two
//   bogies swivel on their glowing pivots as the rails bend, the body a straight bridge above; 4 two layers of springs:
//   on a bumpy rail the primary coils squeeze first, then the air springs, and a glass of water in the cabin stays
//   calm; 5 the camera cranes back to the opening curve, the next train coming round (loops into the hook).
// The world: a straight line running into a sharp right-hand curve; the explainer stage sits far away.
// Coordinates: trains travel towards -z, s = 0 where the curve begins, the curve turns to +x.

const R = 40, ALPHA = 1.0, SA = R * ALPHA;  // a sharp curve: 40 m radius, 57 degrees
const S0 = -300, S1 = 52;                   // the drawn line (ends before the road at x = 34.5)
const XE = R * (1 - Math.cos(ALPHA)), ZE = -R * Math.sin(ALPHA);
const path: Path = (s) => s < 0 ? {x: 0, z: -s, yaw: 0}
  : s <= SA ? {x: R * (1 - Math.cos(s / R)), z: -R * Math.sin(s / R), yaw: s / R}
    : {x: XE + (s - SA) * Math.sin(ALPHA), z: ZE - (s - SA) * Math.cos(ALPHA), yaw: ALPHA};
const STAGE: V3 = [3000, 0, 0];
const V0 = 8;                    // drawn speed through the curve (m/s)
const N0 = 4;                    // the nose at the first and the last frame (the loop)
const CARL = 20, PIV = 6.8, CARS = 4;  // car length, bogie pivot from the car's centre, cars
const WC = TOP + 0.146 + WHEEL_R;      // wheel centre height above the ground
const AX = 1.1;                        // half wheelbase
const FRAME_Y = 0.42;                  // side frame (ends) above the wheel centre
const AIR_H = 0.52;                    // air spring height
const BODY_REL = FRAME_Y + 0.02 + AIR_H + 0.04;  // body floor above the wheel centre
const BB = WC + BODY_REL;              // body floor above the ground (world)

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const T5 = at(4) - 0.1;
  return {at, key, length: n.length, seed: n.seed ?? 0,
    // the train; in the last shot the next one comes round so the last frame matches the first
    nose: (t: number) => t < T5 ? N0 + V0 * t : N0 + V0 * (t - n.length),
    dive: (t: number) => ramp(t, key(0) - 0.45, 0.85),         // the camera dives under the car
    merah: (t: number) => ramp(t, at(1) + 0.2, 0.6),          // pinned wheels glow red
    kunci: (t: number) => ramp(t, key(1) - 0.1, 0.7),         // the rails bend, the pinned wheels can't follow
    angkat: (t: number) => ramp(t, at(2) + 0.1, 0.9),         // the body lifts off its bogies
    putar: (t: number) => ramp(t, key(2) - 0.1, 1.3),         // the rails bend and the bogies swivel
    pegas: (t: number) => ramp(t, key(3) - 0.1, 0.5)};        // the rail goes bumpy
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the bogie, modelled
// Origin at track centre, wheel-centre height; -z forward, +x right. Two wheelsets (lathe-turned wheels with flanges,
// axle, axle boxes), primary coil springs on the axle boxes, two fish-bellied side frames, a transom with the pivot
// in its middle, and the two air-spring bellows the body rests on.
let geoCache: {wheel: THREE.LatheGeometry; frame: THREE.ExtrudeGeometry; coil: THREE.TubeGeometry} | null = null;
const geos = () => {
  if (geoCache) return geoCache;
  const prof = [[0.1, -0.07], [0.44, -0.07], [0.455, 0.035], [0.47, 0.05], [0.53, 0.07], [0.53, 0.085], [0.46, 0.095], [0.2, 0.08], [0.2, 0.13], [0.1, 0.13]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const wheel = new THREE.LatheGeometry(prof, 36);
  const sh = new THREE.Shape();
  [[-1.55, 0], [-1.55, 0.26], [-0.8, 0.26], [-0.55, 0.02], [0.55, 0.02], [0.8, 0.26], [1.55, 0.26], [1.55, 0], [0.85, 0], [0.6, -0.26], [-0.6, -0.26], [-0.85, 0]]
    .forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
  const frame = new THREE.ExtrudeGeometry(sh, {depth: 0.16, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 1});
  const helix = new THREE.CatmullRomCurve3(Array.from({length: 89}, (_, i) => {
    const u = i / 88;
    return new THREE.Vector3(Math.cos(u * Math.PI * 11) * 0.09, u, Math.sin(u * Math.PI * 11) * 0.09);
  }));
  const coil = new THREE.TubeGeometry(helix, 160, 0.02, 6, false);
  geoCache = {wheel, frame, coil};
  return geoCache;
};

type BogieProps = {spin: number; red?: number; pivot?: number; axleY?: [number, number]; frameY?: number; bodyY?: number;
  primGlow?: number; airGlow?: number};
const BogieModel: React.FC<BogieProps> = ({spin, red = 0, pivot = 0, axleY = [0, 0], frameY = 0, bodyY = 0, primGlow = 0, airGlow = 0}) => {
  const g = geos();
  const fy = FRAME_Y + frameY, airBase = fy + 0.02, airTop = BODY_REL + bodyY - 0.04, airS = (airTop - airBase) / AIR_H;
  const steel = <meshStandardMaterial color={red > 0.05 ? '#ff4a3d' : '#b4b9bf'} emissive="#e0180c" emissiveIntensity={red * 1.6} metalness={0.8} roughness={0.3} />;
  const dark = <meshStandardMaterial color="#33363b" metalness={0.55} roughness={0.45} />;
  return (
    <group>
      {[-AX, AX].map((z, k) => (
        <group key={z} position={[0, axleY[k], z]}>
          <group rotation={[-spin, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.075, 0.075, 2.2, 12]} /><meshStandardMaterial color="#6a6f76" metalness={0.6} roughness={0.4} /></mesh>
            {[-G / 2, G / 2].map((x) => (
              <group key={x} position={[x, 0, 0]}>
                <mesh geometry={g.wheel} rotation={[0, 0, x > 0 ? Math.PI / 2 : -Math.PI / 2]} castShadow>{steel}</mesh>
                <mesh position={[x > 0 ? 0.075 : -0.075, 0.28, 0]}><boxGeometry args={[0.01, 0.16, 0.06]} /><meshStandardMaterial color="#f4f4f0" /></mesh>
              </group>
            ))}
          </group>
          {/* axle boxes outside the wheels, a coil spring on each, carrying the side frame */}
          {[-1, 1].map((sd) => {
            const y0 = 0.14, len = fy - axleY[k] - y0;
            return (
              <group key={sd} position={[sd * 1.0, 0, 0]}>
                <mesh castShadow><boxGeometry args={[0.2, 0.28, 0.34]} />{dark}</mesh>
                <mesh position={[0, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.1, 0.22, 16]} /><meshStandardMaterial color="#4a4e55" metalness={0.6} roughness={0.4} /></mesh>
                {[-0.1, 0.1].map((dz) => (
                  <mesh key={dz} geometry={g.coil} position={[0, y0, dz]} scale={[1, Math.max(len, 0.05), 1]}>
                    <meshStandardMaterial color={primGlow > 0.05 ? '#ffb347' : '#7a8088'} emissive="#ff8a00" emissiveIntensity={primGlow * 2.2} metalness={0.6} roughness={0.35} />
                  </mesh>
                ))}
              </group>
            );
          })}
        </group>
      ))}
      {/* brake blocks on the treads */}
      {[-AX, AX].flatMap((z, k) => [-G / 2, G / 2].map((x) => (
        <mesh key={`${z}${x}`} position={[x, axleY[k] + 0.05, z - Math.sign(z) * 0.5]}><boxGeometry args={[0.1, 0.3, 0.1]} /><meshStandardMaterial color="#5a4a3a" roughness={0.8} /></mesh>
      )))}
      {/* side frames and transom */}
      {[-1, 1].map((sd) => (
        <mesh key={sd} geometry={g.frame} position={[sd * 1.0 - 0.08, fy, 0]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow>{dark}</mesh>
      ))}
      <mesh position={[0, fy - 0.12, 0]} castShadow><boxGeometry args={[2.0, 0.24, 0.42]} />{dark}</mesh>
      {/* the pivot: the bogie turns about this */}
      <mesh position={[0, fy + 0.07, 0]}><cylinderGeometry args={[0.22, 0.22, 0.14, 24]} />
        <meshStandardMaterial color={pivot > 0.05 ? '#ffa640' : '#8a6a3a'} emissive="#ff7a00" emissiveIntensity={pivot * 2.4} metalness={0.4} roughness={0.4} /></mesh>
      {/* air springs: rubber bellows between the frame and the body */}
      {[-1, 1].map((sd) => (
        <group key={sd} position={[sd * 1.0, airBase, 0]}>
          <group scale={[1, airS, 1]}>
            {[0.13, 0.39].map((y) => (
              <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.2, 0.13, 12, 28]} />
                <meshStandardMaterial color={airGlow > 0.05 ? '#5fc8ff' : '#3a3d42'} emissive="#1aa8ff" emissiveIntensity={airGlow * 1.8} roughness={0.75} /></mesh>
            ))}
          </group>
          <mesh position={[0, airTop - airBase + 0.02, 0]}><cylinderGeometry args={[0.3, 0.3, 0.04, 20]} />{dark}</mesh>
          <mesh position={[0, -0.0, 0]}><cylinderGeometry args={[0.24, 0.24, 0.04, 20]} />{dark}</mesh>
        </group>
      ))}
    </group>
  );
};

// a KRL car body in its own frame (front at z = -CARL/2), floor at BB above the ground
const KrlBody: React.FC<{lead?: boolean}> = ({lead}) => (
  <>
    <Box p={[0, BB + 1.5, 0]} s={[3.0, 3.0, CARL]} c="#f2f2ef" m={0.2} r={0.35} />
    <Box p={[0, BB + 0.85, 0]} s={[3.04, 0.32, CARL + 0.02]} c="#d4202a" r={0.4} />
    <Box p={[0, BB + 1.95, 0]} s={[3.04, 0.9, CARL - 1.2]} c="#152030" e="#ffd88a" ei={0.05} r={0.1} />
    {[-6, 0, 6].map((z) => <Box key={z} p={[0, BB + 1.55, z]} s={[3.06, 2.3, 1.3]} c="#9aa2ad" m={0.4} r={0.3} />)}
    <Box p={[0, BB + 3.1, 0]} s={[2.6, 0.2, CARL - 0.4]} c="#b8bcc2" m={0.5} />
    <Box p={[0, BB - 0.22, 2.5]} s={[2.2, 0.44, 4.5]} c="#3a3d42" />
    {lead && (
      <>
        <Box p={[0, BB + 1.5, -CARL / 2 - 0.15]} s={[3.0, 3.0, 0.3]} c="#d4202a" r={0.4} />
        <Box p={[0, BB + 2.15, -CARL / 2 - 0.32]} s={[2.5, 1.0, 0.05]} c="#0e1622" r={0.05} m={0.3} />
        {[-1.0, 1.0].map((x) => <mesh key={x} position={[x, BB + 0.95, -CARL / 2 - 0.33]}><sphereGeometry args={[0.18, 14, 12]} /><meshStandardMaterial color="#fff" emissive="#fff6d0" emissiveIntensity={8} /></mesh>)}
      </>
    )}
  </>
);

// where a car's body and its two bogies are, for the car whose front is at s = f
const carAt = (f: number) => {
  const a = path(f - (CARL / 2 - PIV)), b = path(f - (CARL / 2 + PIV));
  return {a, b, cx: (a.x + b.x) / 2, cz: (a.z + b.z) / 2, yaw: Math.atan2(a.x - b.x, b.z - a.z)};
};
const fwd = (yaw: number) => [Math.sin(yaw), -Math.cos(yaw)];
const rgt = (yaw: number) => [Math.cos(yaw), Math.sin(yaw)];

// a guide line on the ground: dashed (yellow, the body's axis) or solid (cyan, the bogie's)
const Guide: React.FC<{x: number; z: number; yaw: number; len: number; y: number; c: string; dashed?: boolean; w?: number}> = ({x, z, yaw, len, y, c, dashed, w = 0.07}) => (
  <group position={[x, y, z]} rotation={[0, -yaw, 0]}>
    {dashed ? Array.from({length: Math.floor(len / 0.9)}, (_, i) => -len / 2 + 0.45 + i * 0.9).map((d) => (
      <mesh key={d} position={[0, 0, d]}><boxGeometry args={[w, 0.03, 0.55]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
    )) : <mesh><boxGeometry args={[w, 0.035, len]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>}
  </group>
);

const KrlTrain: React.FC<{front: number; guides?: boolean}> = ({front, guides}) => (
  <>
    {Array.from({length: CARS}, (_, i) => {
      const f = front - i * (CARL + 0.8), c = carAt(f), spin = f / WHEEL_R;
      return (
        <group key={i}>
          <group position={[c.cx, 0, c.cz]} rotation={[0, -c.yaw, 0]}><KrlBody lead={i === 0} /></group>
          {[c.a, c.b].map((p, k) => (
            <group key={k} position={[p.x, WC, p.z]} rotation={[0, -p.yaw, 0]}><BogieModel spin={spin} pivot={guides && i === 0 ? 0.8 : 0} /></group>
          ))}
          {guides && i === 0 && (
            <>
              <Guide x={c.cx} z={c.cz} yaw={c.yaw} len={CARL + 4} y={TOP + 0.2} c="#ffd21f" dashed w={0.1} />
              {[c.a, c.b].map((p, k) => <Guide key={k} x={p.x} z={p.z} yaw={p.yaw} len={6.5} y={TOP + 0.185} c="#2ff3ff" w={0.1} />)}
            </>
          )}
        </group>
      );
    })}
  </>
);

// ------------------------------------------------------------------ the explainer stage
// A car on a short track whose curve can be dialled from straight to sharp. 'kunci': wheels pinned to the body (red),
// the rails bend away from under them; 'putar': the body lifted, the bogies swivel on their pivots;
// 'pegas': one bogie close up on a bumpy rail with the cabin above and a glass of water inside.
const KST = 1 / 22;   // the stage curve (sharper than the world's so it reads in one frame)
const stagePath = (k: number, shift: number): Path => (s) => k < 1e-5 ? {x: shift, z: -s, yaw: 0}
  : {x: (1 - Math.cos(k * s)) / k + shift, z: -Math.sin(k * s) / k, yaw: k * s};

const StageTrack: React.FC<{p: Path; s1: number; s2: number}> = ({p, s1, s2}) => {
  const sl = [] as {x: number; z: number; yaw: number}[];
  for (let s = s1; s <= s2; s += 0.62) sl.push(p(s));
  return (
    <>
      {sl.map((q, i) => <mesh key={i} position={[q.x, TOP - 0.08, q.z]} rotation={[0, -q.yaw, 0]} receiveShadow><boxGeometry args={[2.5, 0.16, 0.24]} /><meshStandardMaterial color="#6b5a48" roughness={0.9} /></mesh>)}
      <Rail path={p} dense={() => true} step={0.4} o={() => -G / 2} s1={s1} s2={s2} />
      <Rail path={p} dense={() => true} step={0.4} o={() => G / 2} s1={s1} s2={s2} />
    </>
  );
};

const GlassBody: React.FC<{len: number; y: number; op: number; floor?: boolean}> = ({len, y, op, floor}) => (
  <group position={[0, y, 0]}>
    <mesh position={[0, 1.5, 0]}><boxGeometry args={[3.0, 3.0, len]} /><meshStandardMaterial color="#e6eef5" transparent opacity={op} depthWrite={false} /></mesh>
    <lineSegments position={[0, 1.5, 0]}><edgesGeometry args={[new THREE.BoxGeometry(3.0, 3.0, len)]} /><lineBasicMaterial color="#8fc8f0" /></lineSegments>
    {[-1.51, 1.51].map((x) => <mesh key={x} position={[x, 0.85, 0]}><boxGeometry args={[0.02, 0.3, len + 0.02]} /><meshStandardMaterial color="#d4202a" transparent opacity={0.8} depthWrite={false} /></mesh>)}
    {floor && <mesh position={[0, 0.03, 0]}><boxGeometry args={[2.96, 0.06, len - 0.05]} /><meshStandardMaterial color="#8d949c" transparent opacity={0.55} depthWrite={false} /></mesh>}
  </group>
);

const StageCar: React.FC<{t: number; tl: TL; mode: 'kunci' | 'putar'}> = ({t, tl, mode}) => {
  const pinned = mode === 'kunci';
  const k = KST * (pinned ? tl.kunci(t) : tl.putar(t));
  // pinned: the track runs through the car's centre and curves away at the ends; bogies: it runs through both pivots
  const sp = k > 1e-5 ? Math.asin(Math.min(PIV * k, 1)) / k : PIV;
  const shift = pinned || k < 1e-5 ? 0 : -(1 - Math.cos(k * sp)) / k;
  const p = stagePath(k, shift);
  const lift = pinned ? 0 : tl.angkat(t) * 2.4;
  const pulse = pinned ? 0 : (0.6 + 0.4 * Math.sin(t * 9)) * Math.max(tl.angkat(t), tl.putar(t));
  const red = pinned ? tl.merah(t) : 0;
  const spin = t * 3;
  return (
    <>
      <StageTrack p={p} s1={-13} s2={13} />
      {[{z: -PIV, s: sp}, {z: PIV, s: -sp}].map(({z, s}) => {
        const q = p(s), yaw = pinned ? 0 : q.yaw;
        return (
          <group key={z}>
            <group position={[0, WC, z]} rotation={[0, -yaw, 0]}><BogieModel spin={spin} red={red} pivot={pulse} /></group>
            {!pinned && <Guide x={0} z={z} yaw={yaw} len={4.4} y={WC + FRAME_Y + 0.17} c="#2ff3ff" w={0.08} />}
            {pinned && [-1, 1].map((sd) => <mesh key={sd} position={[sd * 1.0, WC + 0.75, z]}><cylinderGeometry args={[0.06, 0.06, 0.65, 10]} />
              <meshStandardMaterial color="#ff4a3d" emissive="#e0180c" emissiveIntensity={red * 1.6} /></mesh>)}
          </group>
        );
      })}
      <Guide x={0} z={0} yaw={0} len={CARL} y={WC + FRAME_Y + (pinned ? 0.62 : 0.16)} c="#ffd21f" dashed w={0.09} />
      <GlassBody len={CARL} y={BB + lift} op={pinned ? 0.16 : 0.3} />
    </>
  );
};

// the bumpy rail: bumps scroll back under a bogie standing still
const LAM = 3.0, VB = 3.2;
const StagePegas: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const A = 0.13 * tl.pegas(t);
  const bump = (z: number, tt: number) => A * (0.5 - 0.5 * Math.cos(2 * Math.PI * (z - VB * tt) / LAM));
  const wheels = (tt: number): [number, number] => [bump(-AX, tt), bump(AX, tt)];
  const ax = wheels(t), lag = wheels(t - 0.09), slow = wheels(t - 0.35);
  const frameY = 0.55 * (lag[0] + lag[1]) / 2, bodyY = 0.1 * (slow[0] + slow[1]) / 2;
  const primGlow = A > 0 ? Math.min(Math.abs(ax[0] - frameY) + Math.abs(ax[1] - frameY), 0.12) / 0.12 * 0.8 + 0.2 * tl.pegas(t) : 0;
  const airGlow = A > 0 ? Math.min(Math.abs(frameY - bodyY) / 0.05, 1) * 0.8 + 0.2 * tl.pegas(t) : 0;
  const segs = Array.from({length: 48}, (_, i) => -6 + i * 0.25);
  const sleepers = Array.from({length: 18}, (_, i) => ((i * 0.62 + VB * t) % (18 * 0.62)) - 18 * 0.31);
  return (
    <>
      {sleepers.map((z, i) => <mesh key={i} position={[0, TOP - 0.08 + bump(z, t), z]} receiveShadow><boxGeometry args={[2.5, 0.16, 0.24]} /><meshStandardMaterial color="#6b5a48" roughness={0.9} /></mesh>)}
      {[-G / 2, G / 2].map((x) => segs.map((z) => {
        const y0 = bump(z, t), y1 = bump(z + 0.25, t);
        return (
          <group key={`${x}${z}`} position={[x, TOP + 0.07 + (y0 + y1) / 2, z + 0.125]} rotation={[Math.atan2(y0 - y1, 0.25), 0, 0]}>
            <mesh><boxGeometry args={[0.15, 0.03, 0.26]} /><meshStandardMaterial color="#6e5242" metalness={0.5} roughness={0.7} /></mesh>
            <mesh position={[0, 0.05, 0]}><boxGeometry args={[0.03, 0.1, 0.26]} /><meshStandardMaterial color="#6e5242" metalness={0.5} roughness={0.7} /></mesh>
            <mesh position={[0, 0.11, 0]}><boxGeometry args={[0.072, 0.04, 0.26]} /><meshStandardMaterial color="#d9dde2" metalness={0.95} roughness={0.18} /></mesh>
          </group>
        );
      }))}
      <group position={[0, WC, 0]}>
        <BogieModel spin={VB * t / WHEEL_R} axleY={ax} frameY={frameY} bodyY={bodyY} primGlow={primGlow} airGlow={airGlow} />
      </group>
      <GlassBody len={7} y={BB + bodyY} op={0.2} floor />
      {/* a table by the window and a glass of water on it: the surface stays flat */}
      <group position={[0.8, BB + bodyY, 0.2]}>
        <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.04, 0.04, 0.8, 8]} /><meshStandardMaterial color="#5d6168" metalness={0.6} /></mesh>
        <mesh position={[0, 0.82, 0]}><boxGeometry args={[0.8, 0.05, 0.8]} /><meshStandardMaterial color="#c9b79a" roughness={0.6} /></mesh>
        <mesh position={[0, 1.08, 0]}><cylinderGeometry args={[0.2, 0.17, 0.48, 24, 1, true]} /><meshStandardMaterial color="#eaf6ff" transparent opacity={0.35} side={THREE.DoubleSide} depthWrite={false} /></mesh>
        <mesh position={[0, 1.0, 0]}><cylinderGeometry args={[0.185, 0.165, 0.3, 24]} /><meshStandardMaterial color="#2f8fe0" transparent opacity={0.8} /></mesh>
        <mesh position={[0, 1.152, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.186, 24]} /><meshBasicMaterial color="#7fd0ff" toneMapped={false} /></mesh>
      </group>
    </>
  );
};

const Stage: React.FC<{t: number; tl: TL; mode: 'kunci' | 'putar' | 'pegas'}> = ({t, tl, mode}) => (
  <group position={STAGE}>
    <mesh><sphereGeometry args={[70, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow><circleGeometry args={[30, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
    <gridHelper args={[60, 60, '#24435f', '#1c3449']} position={[0, 0.0, 0]} />
    {mode === 'pegas' ? <StagePegas t={t} tl={tl} /> : <StageCar t={t} tl={tl} mode={mode} />}
    <pointLight position={[4, 9, 6]} intensity={60} distance={40} color="#fff4e6" />
    <pointLight position={[-5, 3, -4]} intensity={25} distance={30} color="#7fb6ff" />
  </group>
);

// ------------------------------------------------------------------ the world
const sleeperLayout = () => {
  const out: {p: V3; s: V3; ry: number}[] = [];
  for (let s = S0; s < S1; s += 0.62) { const p = path(s); out.push({p: [p.x, 0.03, p.z], s: [2.6, 1, 1], ry: -p.yaw}); }
  return out;
};
const treeLayout = () => {
  const out: {p: V3; s: V3}[] = [], probe = Array.from({length: 160}, (_, i) => path(S0 + (S1 - S0) * i / 159));
  for (let i = 0; out.length < 260 && i < 4000; i++) {
    const x = -180 + rand(i + 11) * 400, z = -320 + rand(i + 23) * 560, h = 6 + rand(i + 37) * 9;
    if (probe.every((p) => Math.hypot(p.x - x, p.z - z) > 16)) out.push({p: [x, h * 0.62, z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  return out;
};
// low sight lines along the track itself, so the countryside never stands on the curve
const trackViews = (): View[] => Array.from({length: Math.ceil((S1 + 10 - S0) / 5)}, (_, i) => {
  const a = path(S0 + i * 5), b = path(S0 + i * 5 + 6);
  return {cam: [a.x, 0.6, a.z] as V3, at: [b.x, 0.6, b.z] as V3};
});

type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: 'kunci' | 'putar' | 'pegas'; guides?: boolean};
const ground = (p: P, o: number, y: number): V3 => { const [x, z] = off(p, o); return [x, y, z]; };
const opening = (u: number): {cam: V3; at: V3} => ({cam: ground(path(26 - 2 * u), -3.4, 1.5 - 0.15 * u), at: ground(path(4), 0, 1.9)});
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  return [
    // the hook: low on the outside of the curve, the KRL rushing round at the camera; then the camera dives beside
    // the front bogie and rides with the body: the body stays straight (yellow), the bogie turns under it (cyan)
    {from: 0, look: (u, t) => {
      const A = opening(Math.min(u * 2, 1)), c = carAt(tl.nose(t)), f = fwd(c.yaw), r = rgt(c.yaw), a = c.a;
      // under the car, between its bogies, looking forward at the front bogie
      const B = {cam: [a.x - f[0] * 6.2, WC + 0.5, a.z - f[1] * 6.2] as V3,
        at: [a.x + f[0] * 0.8, TOP + 0.3, a.z + f[1] * 0.8] as V3};
      const d = tl.dive(t);
      return {cam: lerp3(A.cam, B.cam, d), at: lerp3(A.at, B.at, d), fov: lerp(48, 58, d), shadow: lerp(50, 15, d), guides: true};
    }},
    // the stage from above: the rails bend, the pinned wheels (red) stay in line with the body and leave the rails
    {from: tl.at(1) - 0.1, look: (u) => ({cam: st([0.8, 25 - u, 9 - 0.5 * u]), at: st([0.4, 0.6, -0.6]), fov: 46, shadow: 16, stage: 'kunci'})},
    // the body lifts; the two bogies swivel on their glowing pivots as the rails bend
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([3.4 - 0.5 * u, 13.5, 17 - u]), at: st([0.3, 1.2, -1.2]), fov: 50, shadow: 16, stage: 'putar'})},
    // one bogie close up on a bumpy rail: coil springs first, then the air springs; the glass of water stays calm
    {from: tl.at(3) - 0.1, look: (u) => ({cam: st([6.6 - 0.4 * u, 2.5, 4.2 - 0.3 * u]), at: st([0, 1.8, 0]), fov: 46, shadow: 8, stage: 'pegas'})},
    // the crane back up to the opening curve as the next KRL comes round: the last frame is the first
    {from: tl.at(4) - 0.1, look: (u) => {
      const e = smooth(u), O = opening(0);
      const cam0 = ground(path(12), -2.6, 0.6), at0 = ground(path(-24), 0, 1.4);
      const cam = lerp3(cam0, O.cam, e);
      cam[1] += Math.sin(Math.PI * e) * 3.5;
      return {cam, at: lerp3(at0, O.at, e), fov: 48, shadow: 50};
    }},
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
  const beds = useMemo(() => [bedShape(path, S0, S1, G / 2 + 1.0), bedShape(path, S0, S1, G / 2 + 2.0)], []);
  const sleepers = useMemo(sleeperLayout, []), trees = useMemo(treeLayout, []);
  const shot = shotAt(tl, t);
  const views = useMemo(() => [...viewsOf((u) => { const s = shotAt(tl, u); return {cam: s.cam, at: s.at, stage: !!s.stage}; }, tl.length), ...trackViews()], [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.05; cam.far = 1500;
  cam.updateProjectionMatrix();
  const S = shot.shadow, focus = shot.at;
  return (
    <>
      <Environment />
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 80, 620]} />
      <hemisphereLight args={['#cfe2ff', '#4f4636', 0.6]} />
      <directionalLight position={[focus[0] - 40, 38, focus[2] + 28]} target-position={focus} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={260} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Stage t={t} tl={tl} mode={shot.stage} /> : (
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
          <Rail path={path} dense={(s) => s > -1 && s < SA + 1} o={() => -G / 2} s1={S0} s2={S1} />
          <Rail path={path} dense={(s) => s > -1 && s < SA + 1} o={() => G / 2} s1={S0} s2={S1} />
          <KrlTrain front={tl.nose(t)} guides={shot.guides} />
        </>
      )}
    </>
  );
};

export const BogieBelok: React.FC<Naskah> = (naskah) => {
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
      <Sequence from={Math.round((tl.key(1) - 0.1) * fps)}><Audio src={staticFile('sfx/metal.wav')} volume={0.3} /></Sequence>
      <Sequence from={Math.round((tl.key(2) - 0.1) * fps)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.3} /></Sequence>
      <Sequence from={Math.round((tl.key(3) - 0.1) * fps)}><Audio src={staticFile('sfx/machine.wav')} volume={0.3} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
