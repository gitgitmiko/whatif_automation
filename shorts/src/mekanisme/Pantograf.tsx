import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Sky, Train, Trees, bedShape, captionLines, makeTextures, off, viewsOf} from './dunia';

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

// ------------------------------------------------------------------ the explainer: pantograph, wire, one motor
const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const tekan = tl.tekan(t), alir = tl.alir(t), putar = tl.putar(t), balik = tl.balik(t);
  const H = 1.15 + 1.05 * tekan;                   // the pantograph head's height, pressed up by air
  const spin = t * (1 + 9 * putar);
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[30, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.17, 0]} receiveShadow><circleGeometry args={[8, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
      <gridHelper args={[16, 32, '#24435f', '#1c3449']} position={[0, -0.165, 0]} />
      {/* the contact wire the pantograph presses */}
      <mesh position={[0, 2.42, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.045, 0.045, 6.5, 12]} />
        <meshStandardMaterial color={alir > 0 ? '#2fd2ff' : '#8a9096'} emissive="#2fd2ff" emissiveIntensity={alir * (2 + balik * 1.2)} metalness={0.6} roughness={0.35} /></mesh>
      <mesh position={[0, 2.62, 0]}><boxGeometry args={[6.5, 0.03, 0.03]} /><meshStandardMaterial color="#454b52" metalness={0.5} roughness={0.5} /></mesh>
      {/* the pantograph: a lifting arm with the carbon head on top, pressed up against the wire */}
      <group position={[0, 0.4, 0]} rotation={[0, 0, -0.5 + 0.22 * tekan]}>
        <mesh position={[0, 1.05, 0]} castShadow><boxGeometry args={[0.11, 2.1, 0.11]} />
          <meshStandardMaterial color="#c4382c" metalness={0.55} roughness={0.4} emissive="#2fd2ff" emissiveIntensity={alir * 1.4} /></mesh>
        <mesh position={[0, 2.12, 0]} rotation={[0, 0, 0.5 - 0.22 * tekan]}><boxGeometry args={[0.75, 0.07, 0.16]} />
          <meshStandardMaterial color="#33373c" metalness={0.7} roughness={0.3} emissive="#2fd2ff" emissiveIntensity={alir * 1.8} /></mesh>
      </group>
      {/* the roof box and the cable running the current down to the motor */}
      <mesh position={[0, 0.32, 0]} castShadow><boxGeometry args={[1.1, 0.45, 0.8]} /><meshStandardMaterial color="#5d6168" metalness={0.6} roughness={0.4} /></mesh>
      <mesh position={[0.62, 0.1, 0.35]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.06, 0.06, 1.6, 10]} />
        <meshStandardMaterial color={alir > 0 ? '#2fd2ff' : '#5d6168'} emissive="#2fd2ff" emissiveIntensity={alir * 2} /></mesh>
      {/* one traction motor turning a wheel on a rail stub */}
      <group position={[1.45, 0, 0.75]}>
        <mesh position={[0, -0.14, 0]} receiveShadow><boxGeometry args={[0.55, 0.04, 2]} /><meshStandardMaterial color="#c9ccd2" metalness={0.8} roughness={0.25} /></mesh>
        <mesh position={[0, 0.62, 0.35]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.34, 0.34, 0.12, 24]} />
          <meshStandardMaterial color="#9ca2a9" metalness={0.75} roughness={0.32} /></mesh>
        <group position={[0, 0.62, -0.35]} rotation={[0, spin, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.34, 0.34, 0.12, 24]} />
            <meshStandardMaterial color="#9ca2a9" metalness={0.75} roughness={0.32} /></mesh>
          <mesh position={[0, 0.17, 0.28]}><boxGeometry args={[0.18, 0.035, 0.004]} /><meshStandardMaterial color="#f4f4f0" emissive="#ffffff" emissiveIntensity={0.25} /></mesh>
        </group>
        <mesh position={[0, 0.62, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.75, 12]} /><meshStandardMaterial color="#6b7078" metalness={0.6} roughness={0.35} /></mesh>
        <mesh position={[0, 0.62, 0.02]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.17, 0.17, 0.5, 16]} />
          <meshStandardMaterial color="#2f6da8" metalness={0.55} roughness={0.4} emissive="#2fd2ff" emissiveIntensity={alir * 1.6} /></mesh>
      </group>
      {/* sparks at the head-wire contact and the current's glow */}
      {alir > 0.05 && (
        <Many at={Array.from({length: 12}, (_, i) => ({
          p: [(rand(i) - 0.5) * 0.6, 2.42 + (rand(i + 30) - 0.5) * 0.22, (rand(i + 60) - 0.5) * 0.3] as V3,
          s: [1, 1, 1], ry: rand(i + 90) * 6}))}>
          <boxGeometry args={[0.022, 0.022, 0.022]} />
          <meshBasicMaterial color="#bfe9ff" transparent opacity={alir * (0.5 + 0.5 * Math.abs(Math.sin(t * 26)))} toneMapped={false} />
        </Many>
      )}
      <pointLight position={[0, 2.5, 1.6]} intensity={8 + balik * 8} distance={9} color="#7fd8ff" />
      <pointLight position={[-2, 1.2, -2]} intensity={6} distance={8} color="#7fb6ff" />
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
    {from: tl.at(1) - 0.1, look: (u) => ({cam: st([5.2 - 0.4 * u, 2.6, 6.2 - 0.5 * u]), at: st([0, 1.35, 0.2]), fov: 33, shadow: 6, stage: true})},
    // the stage, close: the current runs down the arm into the traction motor
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([3.9 - 0.3 * u, 2.15, 4.7 - 0.35 * u]), at: st([0.85, 0.85, 0.6]), fov: 34, shadow: 6, stage: true})},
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
