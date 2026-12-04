import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Rod, Sky, Train, Trees, bedShape, captionLines, makeTextures, off, viewsOf} from './dunia';

// Mechanism 4, the pantograph: how a train with no fuel tank runs, its power coming down from the overhead wire.
// Beats (motion on each line's key word): 1 the train races along under the wire with nothing to burn; 2 the pantograph
// on the roof presses the contact wire with steady force; 3 the current runs down from the wire to the motors under the
// floor; 4 those motors turn the wheels; 5 braking flips the motors into generators and sends power back to the wire.
// The world: a straight line with a glowing catenary above it; the explainer stage holds the pantograph and one motor.

const S0 = -360, S1 = 220;
const path: Path = (s) => ({x: 0, z: -s, yaw: 0});
const V0 = 13;          // drawn speed (m/s); the camera tracks the train through most shots
const STAGE: V3 = [3000, 0, 0];

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  return {at, length: n.length, seed: n.seed ?? 0, nose: (t: number) => -20 + V0 * t,
    tekan: (t: number) => ramp(t, key(1) - 0.1, 0.7),   // the pantograph rises and presses the wire
    alir: (t: number) => ramp(t, key(2) - 0.1, 0.6),    // the current runs down the arm to the motor
    putar: (t: number) => ramp(t, key(3) - 0.1, 0.8),   // the traction motor turns the wheel
    balik: (t: number) => ramp(t, key(4) - 0.1, 1.2)};  // braking: power flows back up into the wire
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the explainer: a roof, a real pantograph, one motor
// A single-arm pantograph on insulators on a car roof (roof top at y = 0), the contact wire hung from its messenger
// above, the car body below drawn as glass so the bogie's traction motor shows. The current is drawn as light running
// along the path wire -> head -> arms -> roof cable -> down through the car -> motor.
const HINGE: V3 = [0, 0.42, -0.6], L1 = 1.45, L2 = 1.55, WIRE_Y = 2.75;
// the knuckle where the two arms meet, for the head at height y above the hinge's z-plane (forward solution)
const knee = (headY: number): V3 => {
  const dz = 0 - HINGE[2], dy = headY - HINGE[1], d = Math.hypot(dz, dy), a = (L1 * L1 - L2 * L2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(L1 * L1 - a * a, 0)), mz = HINGE[2] + a * dz / d, my = HINGE[1] + a * dy / d;
  return [0, my - h * dz / d, mz + h * dy / d];
};
const Insulator: React.FC<{p: V3}> = ({p}) => (
  <group position={p}>
    {[0, 1, 2, 3].map((k) => <mesh key={k} position={[0, 0.06 + k * 0.075, 0]}><cylinderGeometry args={[0.1, 0.1, 0.035, 16]} /><meshStandardMaterial color="#e8e2d6" roughness={0.35} /></mesh>)}
    <mesh position={[0, 0.17, 0]}><cylinderGeometry args={[0.045, 0.045, 0.34, 10]} /><meshStandardMaterial color="#d8d0c0" roughness={0.4} /></mesh>
  </group>
);

const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const tekan = tl.tekan(t), alir = tl.alir(t), putar = tl.putar(t);
  const headY = 1.75 + (WIRE_Y - 0.08 - 1.75) * tekan;    // folded down, then pressed up against the wire
  const K = knee(headY), P: V3 = [0, headY, 0];
  // the current's path and how far along it the light has run (0..1 over the 'alir' beat)
  const route: V3[] = [[0, WIRE_Y, 0], P, K, HINGE, [0.55, 0.42, -0.6], [1.3, 0.05, -0.6], [1.3, -2.2, -0.6], [0.35, -2.9, 0.4]];
  const seg = route.slice(1).map((b, k) => ({a: route[k], b}));
  const lit = (k: number) => Math.min(Math.max(alir * seg.length - k, 0), 1);
  const spin = t * (0.6 + 9 * putar);
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[40, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -4.05, 0]} receiveShadow><circleGeometry args={[10, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
      <gridHelper args={[20, 40, '#24435f', '#1c3449']} position={[0, -4.04, 0]} />
      {/* the roof: a curved white KRL roof panel, the car body below as glass with its outline */}
      <mesh position={[0, -0.1, 0]} castShadow receiveShadow><boxGeometry args={[2.6, 0.2, 6]} /><meshStandardMaterial color="#e6e8ea" roughness={0.5} metalness={0.2} /></mesh>
      {[-1.3, 1.3].map((x) => <mesh key={x} position={[x, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.22, 0.22, 6, 16, 1, false, x > 0 ? 0 : Math.PI, Math.PI]} /><meshStandardMaterial color="#e6e8ea" roughness={0.5} side={THREE.DoubleSide} /></mesh>)}
      <mesh position={[0, -1.85, 0]}><boxGeometry args={[3.0, 3.3, 6]} /><meshStandardMaterial color="#cfe3f2" transparent opacity={0.1} depthWrite={false} /></mesh>
      <lineSegments position={[0, -1.85, 0]}><edgesGeometry args={[new THREE.BoxGeometry(3.0, 3.3, 6)]} /><lineBasicMaterial color="#6fb6e8" /></lineSegments>
      <mesh position={[0, -2.6, 0]}><boxGeometry args={[3.02, 0.22, 6.02]} /><meshStandardMaterial color="#d4202a" transparent opacity={0.22} depthWrite={false} /></mesh>
      {/* insulators, base frame and the single arm: lower arm, knuckle, upper arm, head with carbon strips and horns */}
      {[[-0.5, -0.75], [0.5, -0.75], [-0.5, 0.45], [0.5, 0.45]].map(([x, z]) => <Insulator key={`${x}${z}`} p={[x, 0, z]} />)}
      <mesh position={[0, 0.38, -0.15]} castShadow><boxGeometry args={[1.25, 0.07, 1.45]} /><meshStandardMaterial color="#565c63" metalness={0.6} roughness={0.4} /></mesh>
      <Rod a={HINGE} b={K} r={0.055} c="#c4382c" glow={lit(2)} />
      <Rod a={[0, HINGE[1] + 0.12, HINGE[2] + 0.18]} b={[0, K[1] - 0.12, K[2] - 0.05]} r={0.022} c="#8a9096" />
      <Rod a={K} b={P} r={0.045} c="#c4382c" glow={lit(1)} />
      <mesh position={K}><sphereGeometry args={[0.075, 14, 10]} /><meshStandardMaterial color="#33373c" metalness={0.7} roughness={0.3} /></mesh>
      <group position={P}>
        <mesh castShadow><boxGeometry args={[1.5, 0.05, 0.1]} /><meshStandardMaterial color="#454b52" metalness={0.6} roughness={0.35} emissive="#2fd2ff" emissiveIntensity={lit(0) * 2} /></mesh>
        {[-0.07, 0.07].map((z) => <mesh key={z} position={[0, 0.045, z]}><boxGeometry args={[1.3, 0.04, 0.05]} /><meshStandardMaterial color="#1c1c1e" roughness={0.6} emissive="#2fd2ff" emissiveIntensity={lit(0) * 1.4} /></mesh>)}
        {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.75, -0.18, 0]} rotation={[0, 0, sd > 0 ? 0 : Math.PI]}><torusGeometry args={[0.2, 0.02, 6, 16, Math.PI / 2]} /><meshStandardMaterial color="#454b52" metalness={0.6} roughness={0.35} /></mesh>)}
      </group>
      {/* the catenary: messenger wire, droppers, contact wire along the track (z) */}
      <mesh position={[0, WIRE_Y, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.022, 0.022, 9, 8]} />
        <meshStandardMaterial color={alir > 0 ? '#9be9ff' : '#b07a3a'} emissive="#2fd2ff" emissiveIntensity={alir * 1.6} metalness={0.7} roughness={0.3} /></mesh>
      <mesh position={[0, WIRE_Y + 1.0, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.018, 0.018, 9, 8]} /><meshStandardMaterial color="#8a9096" metalness={0.6} roughness={0.4} /></mesh>
      {[-3.6, -2.4, -1.2, 1.2, 2.4, 3.6].map((z) => <mesh key={z} position={[0, WIRE_Y + 0.5, z]}><boxGeometry args={[0.01, 1.0, 0.01]} /><meshStandardMaterial color="#8a9096" /></mesh>)}
      {/* the current's light, segment by segment from the wire down to the motor */}
      {seg.map(({a, b}, k) => lit(k) > 0 && <Rod key={k} a={a} b={[a[0] + (b[0] - a[0]) * lit(k), a[1] + (b[1] - a[1]) * lit(k), a[2] + (b[2] - a[2]) * lit(k)]} r={0.03} c="#2fd2ff" glow={1} />)}
      {/* under the floor: one bogie, its traction motor (blue) turning the wheels on rail stubs */}
      <group position={[0, -3.55, 0.4]}>
        {[-G / 2, G / 2].map((x) => <mesh key={x} position={[x, -0.48, 0]}><boxGeometry args={[0.07, 0.05, 3.4]} /><meshStandardMaterial color="#c9ccd2" metalness={0.8} roughness={0.25} /></mesh>)}
        {[-0.9, 0.9].map((z) => (
          <group key={z} position={[0, 0, z]} rotation={[-spin, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, G + 0.3, 12]} /><meshStandardMaterial color="#5d6168" metalness={0.6} roughness={0.4} /></mesh>
            {[-G / 2, G / 2].map((x) => (
              <group key={x} position={[x, 0, 0]}>
                <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.43, 0.43, 0.12, 28]} /><meshStandardMaterial color="#a3a8ae" metalness={0.8} roughness={0.3} /></mesh>
                <mesh position={[x > 0 ? 0.065 : -0.065, 0.2, 0]}><boxGeometry args={[0.01, 0.2, 0.05]} /><meshStandardMaterial color="#f4f4f0" emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
              </group>
            ))}
          </group>
        ))}
        {[-1.0, 1.0].map((x) => <mesh key={x} position={[x, 0.1, 0]}><boxGeometry args={[0.12, 0.25, 2.6]} /><meshStandardMaterial color="#2a2c30" metalness={0.5} roughness={0.5} /></mesh>)}
        <mesh position={[0, 0.12, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.3, 0.3, 1.0, 20]} />
          <meshStandardMaterial color="#2f6da8" metalness={0.55} roughness={0.4} emissive="#2fd2ff" emissiveIntensity={lit(seg.length - 1) * 1.6} /></mesh>
      </group>
      {/* the arc where the carbon meets the wire */}
      {tekan > 0.95 && rand(Math.floor(t * 20)) > 0.55 && <mesh position={[(rand(Math.floor(t * 20) + 3) - 0.5) * 0.8, WIRE_Y - 0.02, 0]}><sphereGeometry args={[0.07, 8, 6]} /><meshBasicMaterial color="#d8f4ff" toneMapped={false} /></mesh>}
      <pointLight position={[2.5, 3.2, 3]} intensity={22} distance={14} color="#fff4e6" />
      <pointLight position={[-2.5, -1.5, 3]} intensity={10} distance={12} color="#7fb6ff" />
    </group>
  );
};

// ------------------------------------------------------- the world: straight line under a glowing catenary
const sleeperLayout = () => {
  const out: {p: V3; s: V3; ry: number}[] = [];
  for (let s = S0; s < S1; s += 0.62) { const p = path(s); out.push({p: [p.x, 0.03, p.z], s: [2.6, 1, 1], ry: -p.yaw}); }
  return out;
};
const treeLayout = () => {
  const out: {p: V3; s: V3}[] = [], probe = Array.from({length: 120}, (_, i) => path(S0 + (S1 - S0) * i / 119));
  for (let i = 0; out.length < 260 && i < 4000; i++) {
    const x = -180 + rand(i + 11) * 400, z = -320 + rand(i + 23) * 560, h = 6 + rand(i + 37) * 9;
    if (probe.every((p) => Math.hypot(p.x - x, p.z - z) > 16)) out.push({p: [x, h * 0.62, z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  return out;
};

// the catenary above the train: masts, and the wire segments the current lights from the pantograph backward
const Wire: React.FC<{front: number; prog: number; balik: number}> = ({front, prog, balik}) => {
  const masts = useMemo(() => Array.from({length: 22}, (_, k) => 100 - k * 24), []);
  return (
    <>
      {masts.map((s) => {
        const [x, z] = off(path(s), 3.6);
        return (
          <group key={s} position={[x, 0, z]}>
            <mesh position={[0, 3.9, 0]}><boxGeometry args={[0.18, 7.8, 0.18]} /><meshStandardMaterial color="#7d838a" metalness={0.5} roughness={0.5} /></mesh>
            <mesh position={[-1.7, 7.5, 0]}><boxGeometry args={[3.6, 0.12, 0.12]} /><meshStandardMaterial color="#7d838a" metalness={0.5} roughness={0.5} /></mesh>
          </group>
        );
      })}
      {Array.from({length: 56}, (_, k) => k).map((k) => {
        const s = front + 8 - k * 2.8, [x, z] = off(path(s), 0);
        const back = k / 55 <= prog, fwd = (55 - k) / 55 <= balik;
        const lit = back || fwd;
        return (
          <mesh key={k} position={[x, 7.5, z]}>
            <boxGeometry args={[0.22, 0.22, 2.9]} /><meshBasicMaterial color={fwd ? '#8dffb0' : '#2fd2ff'} transparent opacity={lit ? 0.95 : 0.5} toneMapped={false} />
          </mesh>
        );
      })}
      {/* the wire itself, seen even where no current is flowing */}
      <mesh position={[0, 7.5, -70]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 620, 8]} /><meshStandardMaterial color="#6b7078" metalness={0.6} roughness={0.4} /></mesh>
    </>
  );
};

type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean; wire?: boolean};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  return [
    // the hook: low beside the line and looking up, the wire overhead and the train thundering past below
    {from: 0, look: (u) => ({cam: [-6.5, 1.5 + 0.3 * u, -15], at: [0, 6.5, 40 - 12 * u], fov: 46, shadow: 60, wire: true})},
    // the stage: the pantograph rises and presses the contact wire
    {from: tl.at(1) - 0.1, look: (u) => ({cam: st([4.6 - 0.5 * u, 2.3, 5.4 - 0.5 * u]), at: st([0, 1.45, 0]), fov: 34, shadow: 8, stage: true})},
    // the stage, close: the current runs down the arm into the traction motor
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([7.6 - 0.6 * u, 0.4, 8.6 - 0.6 * u]), at: st([0.3, -0.7, 0]), fov: 40, shadow: 10, stage: true})},
    // wide: the whole train running under the lit wire
    {from: tl.at(3) - 0.1, look: (_u, t) => ({cam: [-24, 7, -tl.nose(t) - 6], at: [0, 3.8, -tl.nose(t) + 40], fov: 46, shadow: 90, wire: true})},
    // the end: the train moves away and braking sends the power back up the wire (green)
    {from: tl.at(4) - 0.1, look: (_u, t) => ({cam: [6, 5, -tl.nose(t) - 30], at: [0, 5, -tl.nose(t) + 30], fov: 44, shadow: 80, wire: true})},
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
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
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
      {shot.stage ? <Stage t={t} tl={tl} /> : (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow><planeGeometry args={[1600, 1600]} /><meshStandardMaterial map={tex.grass} roughness={1} /></mesh>
          <Trees layout={trees} views={views} />
          <Pemandangan frame={frame} seed={2 + tl.seed} views={views} />
          {beds.map((g, i) => (
            <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i ? -0.02 : 0.1, 0]} receiveShadow>
              <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={1} />
            </mesh>
          ))}
          <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.9} /></Many>
          <Rail path={path} o={() => -G / 2} s1={S0} s2={S1} step={1.5} />
          <Rail path={path} o={() => G / 2} s1={S0} s2={S1} step={1.5} />
          {shot.wire && <Wire front={tl.nose(t)} prog={tl.alir(t)} balik={tl.balik(t)} />}
          <Train path={path} front={tl.nose(t)} frame={frame} />
        </>
      )}
    </>
  );
};

export const Pantograf: React.FC<Naskah> = (naskah) => {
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
      <Sequence from={Math.round(((naskah.lines[1].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.3} /></Sequence>
      <Sequence from={Math.round(((naskah.lines[3].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/machine.wav')} volume={0.35} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
