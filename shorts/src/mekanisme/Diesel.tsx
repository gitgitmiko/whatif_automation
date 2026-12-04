import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Sky, Train, Trees, bedShape, captionLines, makeTextures, viewsOf} from './dunia';

// Mechanism 7, the diesel-electric locomotive: how a diesel pulls thousands of tons without ever touching its wheels.
// Beats (motion on each line's key word): 1 the locomotive starts a heavy train although the engine is not linked to
// the wheels; 2 the diesel spins a generator and the current runs down the cables to a motor at the axle; 3 that motor
// turns the wheels, with the biggest pull exactly from a standstill; 4 braking flips the motor into a generator and
// the energy burns off as heat in the resistor grids; 5 that engine-to-electric train is what makes the pull possible.
// The world: the train starts heavy and gathers speed; the stage holds the engine-generator-motor cutaway.

const S0 = -360, S1 = 220;
const path: Path = (s) => ({x: 0, z: -s, yaw: 0});
const STAGE: V3 = [3000, 0, 0];

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  return {at, length: n.length, seed: n.seed ?? 0, nose: (t: number) => -32 + 2 * t + 0.42 * t * t,   // a heavy train gathering speed
    gen: (t: number) => ramp(t, key(1) - 0.1, 0.7),     // the diesel spins the generator
    motor: (t: number) => ramp(t, key(2) - 0.1, 0.8),   // the traction motor turns the wheels
    panas: (t: number) => ramp(t, key(3) - 0.1, 0.9),   // braking: the resistor grids glow hot
    tarik: (t: number) => ramp(t, key(4) - 0.1, 0.8)};  // full power again: the train really pulls
};
type TL = ReturnType<typeof timeline>;

// --------------------------------- the explainer: diesel engine, generator, cables, one traction motor
const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const gen = tl.gen(t), motor = tl.motor(t), panas = tl.panas(t), tarik = tl.tarik(t);
  const spin = t * (2 + 16 * gen + 6 * tarik);                       // the engine's flywheel
  const roll = t * (0.6 + 9 * motor) * (1 - 0.45 * panas) + tarik * t * 4;  // the axle, slowed by the braking heat
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[30, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.17, 0]} receiveShadow><circleGeometry args={[9, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
      <gridHelper args={[18, 36, '#24435f', '#1c3449']} position={[0, -0.165, 0]} />
      {/* the diesel engine with its flywheel */}
      <mesh position={[-2.3, 1.6, 0]} castShadow><boxGeometry args={[1.7, 1.35, 1.25]} /><meshStandardMaterial color="#5d6168" metalness={0.55} roughness={0.45} /></mesh>
      <mesh position={[-2.3, 1.6, 0.66]}><boxGeometry args={[1.35, 0.85, 0.1]} /><meshStandardMaterial color="#2b2f34" roughness={0.8} /></mesh>
      <group position={[-1.28, 1.6, 0]} rotation={[spin, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.58, 0.58, 0.2, 28]} /><meshStandardMaterial color="#8a9096" metalness={0.7} roughness={0.3} /></mesh>
        <mesh position={[0, 0.3, 0.14]}><boxGeometry args={[0.2, 0.42, 0.004]} /><meshStandardMaterial color="#f4f4f0" emissive="#ffffff" emissiveIntensity={0.25} /></mesh>
      </group>
      <mesh position={[-0.62, 1.6, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.1, 1.1, 12]} /><meshStandardMaterial color="#6b7078" metalness={0.6} roughness={0.35} /></mesh>
      {/* the generator: diesel turns it, it makes the current */}
      <group position={[0, 1.6, 0]} rotation={[spin * 0.6, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.52, 0.52, 1.15, 24]} />
          <meshStandardMaterial color="#2f6da8" metalness={0.55} roughness={0.4} emissive="#2fd2ff" emissiveIntensity={gen * 0.7} /></mesh>
      </group>
      {/* the cable run: the current's path down to the axle motor */}
      <mesh position={[0.95, 1.95, 0]} rotation={[0, 0, Math.PI / 2]}><boxGeometry args={[0.13, 0.13, 1.2]} />
        <meshStandardMaterial color={gen > 0 ? '#2fd2ff' : '#5d6168'} emissive="#2fd2ff" emissiveIntensity={motor * 2.2} /></mesh>
      <mesh position={[1.55, 1.5, 0]}><boxGeometry args={[0.13, 1.15, 0.13]} />
        <meshStandardMaterial color={gen > 0 ? '#2fd2ff' : '#5d6168'} emissive="#2fd2ff" emissiveIntensity={motor * 2.2} /></mesh>
      {/* the traction motor on the axle, and the two wheels it turns */}
      <mesh position={[1.55, 0.72, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.44, 0.44, 0.95, 20]} />
        <meshStandardMaterial color="#2f6da8" metalness={0.55} roughness={0.4} emissive="#2fd2ff" emissiveIntensity={motor * 1.5} /></mesh>
      <mesh position={[1.55, 0.72, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.08, 0.08, 2.4, 12]} /><meshStandardMaterial color="#6b7078" metalness={0.6} roughness={0.35} /></mesh>
      <group position={[1.55, 0.72, 1.12]} rotation={[roll, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.72, 0.72, 0.15, 28]} /><meshStandardMaterial color="#9ca2a9" metalness={0.75} roughness={0.32} /></mesh>
        <mesh position={[0, 0.37, 0.11]}><boxGeometry args={[0.12, 0.5, 0.004]} /><meshStandardMaterial color="#f4f4f0" emissive="#ffffff" emissiveIntensity={0.25} /></mesh>
      </group>
      <group position={[1.55, 0.72, -1.12]} rotation={[roll, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.72, 0.72, 0.15, 28]} /><meshStandardMaterial color="#9ca2a9" metalness={0.75} roughness={0.32} /></mesh>
        <mesh position={[0, 0.37, -0.11]}><boxGeometry args={[0.12, 0.5, 0.004]} /><meshStandardMaterial color="#f4f4f0" emissive="#ffffff" emissiveIntensity={0.25} /></mesh>
      </group>
      {[-1.12, 1.12].map((z) => (
        <mesh key={z} position={[1.55, -0.13, z]}><boxGeometry args={[0.07, 0.04, 4.5]} /><meshStandardMaterial color="#c9ccd2" metalness={0.8} roughness={0.25} /></mesh>
      ))}
      {/* the resistor grid that burns the braking energy off as heat */}
      <group position={[0.2, 2.75, -1.15]}>
        <mesh><boxGeometry args={[1.15, 0.75, 0.5]} />
          <meshStandardMaterial color="#575d64" metalness={0.6} roughness={0.45} emissive="#ff5a1e" emissiveIntensity={panas * 1.6} /></mesh>
        {[0.32, 0.16, 0, -0.16, -0.32].map((x) => (
          <mesh key={x} position={[x, 0, 0.28]}><boxGeometry args={[0.06, 0.62, 0.04]} /><meshStandardMaterial color="#3f444a" metalness={0.6} roughness={0.5} emissive="#ff8a3c" emissiveIntensity={panas * 2} /></mesh>
        ))}
        {panas > 0.05 && (
          <Many at={Array.from({length: 10}, (_, i) => ({p: [(rand(i) - 0.5) * 1.1, 0.5 + rand(i + 30) * 0.5, (rand(i + 60) - 0.5) * 0.5] as V3, s: [1, 1, 1], ry: rand(i + 90) * 6}))}>
            <boxGeometry args={[0.02, 0.02, 0.02]} />
            <meshBasicMaterial color="#ffb347" transparent opacity={panas * (0.35 + 0.4 * Math.abs(Math.sin(t * 6)))} toneMapped={false} />
          </Many>
        )}
      </group>
      <pointLight position={[0, 3, 2.4]} intensity={9} distance={11} color="#fff4e6" />
      <pointLight position={[-2.4, 1.2, -2]} intensity={6} distance={8} color="#7fb6ff" />
    </group>
  );
};

// ----------------------------------------------- the world: the heavy train gathering speed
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

type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  return [
    // the hook: low beside the line as the heavy locomotive starts and looms past
    {from: 0, look: (u) => ({cam: [-5.8, 1.3 + 0.25 * u, -8], at: [0, 2.4, 40 - 8 * u], fov: 42, shadow: 60})},
    // the stage: the diesel spins the generator and the current starts flowing
    {from: tl.at(1) - 0.1, look: (u) => ({cam: st([8.2 - 0.6 * u, 4.1, 9.2 - 0.7 * u]), at: st([-0.4, 1.3, 0]), fov: 42, shadow: 6, stage: true})},
    // the stage, close: the traction motor turns the wheels
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([4.8, 1.9 + 0.3 * u, 4.8]), at: st([1.55, 0.8, 0]), fov: 33, shadow: 6, stage: true})},
    // the stage: the resistor grids burn the braking energy off as heat
    {from: tl.at(3) - 0.1, look: (u) => ({cam: st([2.3, 3.5, 1.9 - 0.3 * u]), at: st([0.1, 2.55, -1.1]), fov: 34, shadow: 6, stage: true})},
    // the end: the whole train is pulling now, gathering speed down the line
    {from: tl.at(4) - 0.1, look: (_u, t) => ({cam: [-26, 6, -tl.nose(t) - 10], at: [0, 2.6, -tl.nose(t) + 55], fov: 46, shadow: 90})},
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
          <Pemandangan frame={frame} seed={5 + tl.seed} views={views} />
          {beds.map((g, i) => (
            <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i ? -0.02 : 0.1, 0]} receiveShadow>
              <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={1} />
            </mesh>
          ))}
          <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.9} /></Many>
          <Rail path={path} o={() => -G / 2} s1={S0} s2={S1} step={1.5} />
          <Rail path={path} o={() => G / 2} s1={S0} s2={S1} step={1.5} />
          <Train path={path} front={tl.nose(t)} frame={frame} />
        </>
      )}
    </>
  );
};

export const Diesel: React.FC<Naskah> = (naskah) => {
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
      <Sequence from={Math.round(((naskah.lines[1].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/machine.wav')} volume={0.35} /></Sequence>
      <Sequence from={Math.round(((naskah.lines[3].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/boom.wav')} volume={0.25} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
