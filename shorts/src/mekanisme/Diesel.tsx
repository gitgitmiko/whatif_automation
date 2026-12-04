import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Rod, Sky, Train, Trees, bedShape, captionLines, makeTextures, viewsOf} from './dunia';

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
    panas: (t: number) => ramp(t, Math.min(key(3), at(3) + 1.2) - 0.1, 0.9),   // braking: the grids glow early in the line
    tarik: (t: number) => ramp(t, key(4) - 0.1, 0.8)};  // full power again: the train really pulls
};
type TL = ReturnType<typeof timeline>;

// --------------------------------- the explainer: a cut-away diesel-electric locomotive (half size)
// Inside a glass shell: the V engine with its flywheel and exhaust, the generator it spins, the electrical cabinet,
// the cables down to two three-axle bogies with a traction motor on every axle, the radiator fan, and the dynamic
// brake's resistor grid on the roof. The loco runs along x; light runs along the cables as the current flows.
const LOCO = 0.5;
const AXLES = [-7.4, -5.5, -3.6, 3.6, 5.5, 7.4];
const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const gen = tl.gen(t), motor = tl.motor(t), panas = tl.panas(t), tarik = tl.tarik(t);
  const spin = t * (2 + 16 * gen + 6 * tarik);
  const roll = t * (0.6 + 9 * motor) * (1 - 0.45 * panas) + tarik * t * 4;
  const route: [V3, V3][] = [[[3.4, 2.4, 0], [4.6, 2.6, 0]], [[4.6, 2.6, 0], [4.6, 1.25, 0]], [[4.6, 1.25, 0], [5.5, 1.0, 0]], [[4.6, 1.25, 0], [-5.5, 1.0, 0]]];
  const lit = (k: number) => Math.min(Math.max(motor * route.length - k, 0), 1);
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[40, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow><circleGeometry args={[12, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
      <gridHelper args={[24, 48, '#24435f', '#1c3449']} position={[0, 0, 0]} />
      <group scale={LOCO}>
        {[-0.75, 0.75].map((z) => <mesh key={z} position={[0, 0.07, z]}><boxGeometry args={[22, 0.14, 0.08]} /><meshStandardMaterial color="#c9ccd2" metalness={0.8} roughness={0.25} /></mesh>)}
        {/* underframe, fuel tank */}
        <mesh position={[0, 1.4, 0]} castShadow><boxGeometry args={[18, 0.45, 2.8]} /><meshStandardMaterial color="#2a2c30" metalness={0.5} roughness={0.5} /></mesh>
        <mesh position={[0, 0.95, 0]}><boxGeometry args={[5, 0.6, 2.2]} /><meshStandardMaterial color="#3a3d42" metalness={0.4} roughness={0.6} /></mesh>
        {/* bogies: frames, wheels, a traction motor on every axle */}
        {AXLES.map((x) => (
          <group key={x} position={[x, 0.66, 0]}>
            <group rotation={[0, 0, -roll]}>
              {[-0.75, 0.75].map((z) => (
                <group key={z} position={[0, 0, z]}>
                  <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.52, 0.52, 0.14, 26]} /><meshStandardMaterial color="#a3a8ae" metalness={0.8} roughness={0.3} /></mesh>
                  <mesh position={[0.28, 0, z > 0 ? 0.075 : -0.075]}><boxGeometry args={[0.4, 0.06, 0.01]} /><meshStandardMaterial color="#f4f4f0" emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
                </group>
              ))}
              <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.08, 0.08, 1.7, 12]} /><meshStandardMaterial color="#5d6168" metalness={0.6} roughness={0.4} /></mesh>
            </group>
            <mesh position={[0.35, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.36, 0.36, 1.05, 20]} />
              <meshStandardMaterial color="#2f6da8" metalness={0.55} roughness={0.4} emissive="#2fd2ff" emissiveIntensity={lit(x > 0 ? 2 : 3) * 1.6} /></mesh>
          </group>
        ))}
        {[-5.5, 5.5].map((x) => [-0.95, 0.95].map((z) => <mesh key={`${x}${z}`} position={[x, 0.75, z]}><boxGeometry args={[5, 0.3, 0.14]} /><meshStandardMaterial color="#1f2124" metalness={0.5} roughness={0.5} /></mesh>))}
        {/* the V engine: block, two banks of cylinder heads, flywheel; exhaust smoke while it works */}
        <mesh position={[-1.4, 2.35, 0]} castShadow><boxGeometry args={[6, 1.3, 1.2]} /><meshStandardMaterial color="#5d6168" metalness={0.55} roughness={0.45} /></mesh>
        {[-1, 1].map((sd) => Array.from({length: 6}, (_, k) => (
          <mesh key={`${sd}${k}`} position={[-3.8 + k * 0.95, 3.2, sd * 0.45]} rotation={[sd * 0.55, 0, 0]} castShadow><boxGeometry args={[0.7, 0.55, 0.5]} /><meshStandardMaterial color="#73787e" metalness={0.6} roughness={0.4} /></mesh>
        )))}
        <group position={[1.75, 2.35, 0]} rotation={[0, 0, -spin]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.85, 0.85, 0.25, 30]} /><meshStandardMaterial color="#8a9096" metalness={0.7} roughness={0.3} /></mesh>
          <mesh position={[0.45, 0, 0.14]}><boxGeometry args={[0.6, 0.12, 0.01]} /><meshStandardMaterial color="#f4f4f0" emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
        </group>
        <mesh position={[-3.6, 4.3, 0]}><cylinderGeometry args={[0.18, 0.22, 1.0, 12]} /><meshStandardMaterial color="#2a2a2a" roughness={0.7} /></mesh>
        {gen > 0.05 && Array.from({length: 7}, (_, k) => {
          const a = (t * 0.6 + k / 7) % 1;
          return <mesh key={k} position={[-3.6 - a * 1.5, 4.9 + a * 3, (rand(k) - 0.5) * a]}><sphereGeometry args={[0.3 + a * 0.9, 10, 8]} /><meshStandardMaterial color="#8d9196" transparent opacity={gen * 0.5 * (1 - a)} depthWrite={false} /></mesh>;
        })}
        {/* the generator (main alternator) the engine spins */}
        <group position={[2.9, 2.4, 0]} rotation={[spin * 0.7, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.75, 0.75, 1.5, 28]} />
            <meshStandardMaterial color="#2f6da8" metalness={0.55} roughness={0.4} emissive="#2fd2ff" emissiveIntensity={gen * 1.2} /></mesh>
        </group>
        {/* electrical cabinet, then the cables to the bogies, lit as the current flows */}
        <mesh position={[4.6, 2.6, 0.2]} castShadow><boxGeometry args={[1.0, 1.9, 2.2]} /><meshStandardMaterial color="#4a5f72" metalness={0.4} roughness={0.5} /></mesh>
        {route.map(([a, b], k) => <Rod key={k} a={a} b={b} r={0.09} c="#3a3f46" glow={lit(k) > 0 ? 1 : 0} />)}
        {route.map(([a, b], k) => lit(k) > 0 && lit(k) < 1 && <mesh key={`h${k}`} position={[a[0] + (b[0] - a[0]) * lit(k), a[1] + (b[1] - a[1]) * lit(k), 0]}><sphereGeometry args={[0.2, 12, 8]} /><meshBasicMaterial color="#bff2ff" toneMapped={false} /></mesh>)}
        {/* roof: radiator fan, and the dynamic brake's resistor grid glowing with the heat */}
        <group position={[-6.2, 4.85, 0]} rotation={[0, spin * 0.5, 0]}>
          {[0, 1, 2, 3, 4].map((k) => <mesh key={k} rotation={[0, (k * Math.PI * 2) / 5, 0.25]}><boxGeometry args={[1.0, 0.03, 0.22]} /><meshStandardMaterial color="#454b52" metalness={0.6} roughness={0.4} /></mesh>)}
        </group>
        <group position={[-1.2, 4.85, 0]}>
          <mesh><boxGeometry args={[2.6, 0.5, 2.0]} /><meshStandardMaterial color="#454b52" metalness={0.6} roughness={0.45} emissive="#ff5a1e" emissiveIntensity={panas * 1.2} /></mesh>
          {Array.from({length: 9}, (_, k) => <mesh key={k} position={[-1.1 + k * 0.275, 0.3, 0]}><boxGeometry args={[0.08, 0.12, 1.9]} /><meshStandardMaterial color="#3f444a" metalness={0.6} roughness={0.5} emissive="#ff8a3c" emissiveIntensity={panas * 2.5} /></mesh>)}
          {panas > 0.05 && Array.from({length: 14}, (_, k) => <mesh key={`s${k}`} position={[(rand(k) - 0.5) * 2.4, 0.5 + ((t * 0.8 + rand(k + 9)) % 1) * 1.6, (rand(k + 30) - 0.5) * 1.8]}><boxGeometry args={[0.05, 0.05, 0.05]} /><meshBasicMaterial color="#ffb347" transparent opacity={panas * 0.8} toneMapped={false} /></mesh>)}
        </group>
        {/* the glass shell with its outline and the cab windows */}
        <mesh position={[0, 3.25, 0]}><boxGeometry args={[18, 3.2, 3.0]} /><meshStandardMaterial color="#e86a1c" transparent opacity={0.1} depthWrite={false} /></mesh>
        <lineSegments position={[0, 3.25, 0]}><edgesGeometry args={[new THREE.BoxGeometry(18, 3.2, 3.0)]} /><lineBasicMaterial color="#f2a46a" /></lineSegments>
        <mesh position={[8.4, 4.2, 0]}><boxGeometry args={[1.2, 0.9, 2.9]} /><meshStandardMaterial color="#1b2633" transparent opacity={0.6} roughness={0.15} /></mesh>
        <mesh position={[0, 2.0, 0]}><boxGeometry args={[18.05, 0.35, 3.05]} /><meshStandardMaterial color="#1f4e9c" transparent opacity={0.35} depthWrite={false} /></mesh>
      </group>
      <pointLight position={[3, 5, 6]} intensity={30} distance={22} color="#fff4e6" />
      <pointLight position={[-4, 2, -4]} intensity={10} distance={14} color="#7fb6ff" />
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
    {from: tl.at(1) - 0.1, look: (u) => ({cam: st([6.2 - 0.6 * u, 3.6, 6.8 - 0.6 * u]), at: st([0.4, 1.3, 0]), fov: 44, shadow: 10, stage: true})},
    // the stage, close: the traction motor turns the wheels
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([4.4 - 0.3 * u, 0.45, 3.4]), at: st([2.75, 0.33, 0]), fov: 36, shadow: 8, stage: true})},
    // the stage: the resistor grids burn the braking energy off as heat
    {from: tl.at(3) - 0.1, look: (u) => ({cam: st([0.6 - 0.2 * u, 5.4, 2.8]), at: st([-0.6, 2.35, 0]), fov: 38, shadow: 8, stage: true})},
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
