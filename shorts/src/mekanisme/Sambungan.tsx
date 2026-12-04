import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Sky, Train, Trees, bedShape, captionLines, makeTextures, off, viewsOf} from './dunia';

// Mechanism 5, couplers and buffers: how twenty cars move as one train. Beats (motion on each line's key word): 1 the
// train brakes and the cars behind keep rolling up against the ones in front; 2 two big iron buffers on every car end
// take that shove; 3 one coupler knuckle in the middle links the whole train like a chain; 4 starting off, that chain
// stretches car by car from the front; 5 every joint absorbs its own shock, so the train moves off smoothly.
// The world: a straight line, cars rolling with their joints visible; the stage holds two car ends facing each other.

const S0 = -360, S1 = 220;
const path: Path = (s) => ({x: 0, z: -s, yaw: 0});
const STAGE: V3 = [3000, 0, 0];

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const A = 0.8, D = 5, VF = 11, VS = 5.5;   // the train eases from 11 to 5.5 m/s: the braking the script describes
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const nose = (t: number) => t <= A ? 25 + VF * t
    : t <= A + D ? 25 + VF * A + VF * (t - A) - (VF - VS) * (t - A) ** 2 / (2 * D)
    : 25 + VF * A + (VF + VS) * D / 2 + VS * (t - A - D);
  return {at, length: n.length, seed: n.seed ?? 0, nose,
    remuk: (t: number) => ramp(t, key(1) - 0.1, 0.7),   // the buffers squeeze together as the cars close up
    kait: (t: number) => ramp(t, key(2) - 0.1, 0.6),    // the coupler knuckle locks the cars into one chain
    regang: (t: number) => ramp(t, key(3) - 0.1, 1.2),  // the chain stretches from the front as the train moves off
    halus: (t: number) => ramp(t, key(4) - 0.1, 0.9)};  // every joint settles and the train glides
};
type TL = ReturnType<typeof timeline>;

// --------------------------------------------- the explainer: two car ends, buffers, one coupler knuckle
const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const remuk = tl.remuk(t), kait = tl.kait(t), regang = tl.regang(t), halus = tl.halus(t);
  const G2 = 0.95 - 0.25 * remuk + 0.35 * regang;   // the gap between the two end faces: closes on the buffers, then stretches
  const pump = Math.sin(t * 2.2) * 0.012 * (1 - halus);  // the joints' slack settling down to nothing
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[30, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.17, 0]} receiveShadow><circleGeometry args={[8, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
      <gridHelper args={[16, 32, '#24435f', '#1c3449']} position={[0, -0.165, 0]} />
      {[-G / 2, G / 2].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, -0.02, 0]} receiveShadow><boxGeometry args={[0.07, 0.04, 7]} /><meshStandardMaterial color="#c9ccd2" metalness={0.8} roughness={0.25} /></mesh>
          <mesh position={[0, -0.09, 0]}><boxGeometry args={[0.03, 0.1, 7]} /><meshStandardMaterial color="#6e5242" metalness={0.4} roughness={0.7} /></mesh>
        </group>
      ))}
      {/* the left-hand car end: body, buffers and the draw bar with its knuckle */}
      <group position={[0, 0, -G2 / 2 + pump]}>
        <mesh position={[0, 1.45, -1.45]} castShadow><boxGeometry args={[2.6, 2.1, 2.8]} /><meshStandardMaterial color="#6a727a" metalness={0.5} roughness={0.5} /></mesh>
        <mesh position={[0, 1.45, 0]}><boxGeometry args={[2.62, 2.12, 0.12]} /><meshStandardMaterial color="#5d6168" metalness={0.5} roughness={0.5} /></mesh>
        {[-0.85, 0.85].map((x) => (
          <mesh key={x} position={[x, 1.15, 0.26 + 0.12 * remuk]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.23, 0.23, 0.55, 20]} />
            <meshStandardMaterial color="#454b52" metalness={0.7} roughness={0.35} /></mesh>
        ))}
        <mesh position={[0, 0.85, 0.42]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.09, 0.09, 0.85, 12]} />
          <meshStandardMaterial color="#6b7078" metalness={0.6} roughness={0.35} emissive="#2fd2ff" emissiveIntensity={kait * 1.6} /></mesh>
        <group position={[0, 0.85, 0.72 - 0.16 * kait]} rotation={[0, (1 - kait) * 0.5, 0]}>
          <mesh position={[0, 0, 0.14]} castShadow><boxGeometry args={[0.24, 0.38, 0.52]} /><meshStandardMaterial color="#575d64" metalness={0.7} roughness={0.35} emissive="#2fd2ff" emissiveIntensity={kait * 1.2} /></mesh>
        </group>
      </group>
      {/* the right-hand end that rolls up against it */}
      <group position={[0, 0, G2 / 2 - pump]}>
        <mesh position={[0, 1.45, 1.45]} castShadow><boxGeometry args={[2.6, 2.1, 2.8]} /><meshStandardMaterial color="#5c636a" metalness={0.5} roughness={0.5} /></mesh>
        <mesh position={[0, 1.45, 0]}><boxGeometry args={[2.62, 2.12, 0.12]} /><meshStandardMaterial color="#5d6168" metalness={0.5} roughness={0.5} /></mesh>
        {[-0.85, 0.85].map((x) => (
          <mesh key={x} position={[x, 1.15, -0.08]}><boxGeometry args={[0.5, 0.5, 0.12]} /><meshStandardMaterial color="#3f444a" metalness={0.7} roughness={0.4} /></mesh>
        ))}
        <mesh position={[0, 0.85, -0.08]}><boxGeometry args={[0.42, 0.42, 0.12]} /><meshStandardMaterial color="#3f444a" metalness={0.7} roughness={0.4} /></mesh>
      </group>
      {/* the brake hose arching between the ends: one joint carries air and signals too */}
      <mesh position={[0.55, 1.02, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.42, 0.055, 8, 16, Math.PI]} /><meshStandardMaterial color="#2b2f34" roughness={0.8} /></mesh>
      <pointLight position={[0, 2.2, 2]} intensity={5} distance={9} color="#fff4e6" />
      <pointLight position={[-2, 1.2, -2]} intensity={6} distance={8} color="#7fb6ff" />
    </group>
  );
};

// ----------------------------------- the world: the long train rolling, its joints glowing as they stretch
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

// the joints along the train, lit one after another from the front as the chain stretches
const Chain: React.FC<{front: number; prog: number}> = ({front, prog}) => (
  <>
    {Array.from({length: 34}, (_, k) => k).map((k) => {
      const s = front - 6 - k * 4.4, [x, z] = off(path(s), -2.2);
      const lit = k / 33 <= prog;
      return (
        <mesh key={k} position={[x, 1.15, z]}>
          <boxGeometry args={[0.16, 0.16, 0.5]} /><meshBasicMaterial color="#2fd2ff" transparent opacity={lit ? 0.9 : 0.16} toneMapped={false} />
        </mesh>
      );
    })}
  </>
);

type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean; chain?: boolean};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  return [
    // the hook: low beside the line, the train rolling in and thundering past the camera
    {from: 0, look: (u) => ({cam: [-6.2, 1.35 + 0.25 * u, -15], at: [0, 2.1, 52 - 14 * u], fov: 40, shadow: 60})},
    // the stage: the coupling in profile — the buffers squeeze as the car ends close up
    {from: tl.at(1) - 0.1, look: (u) => ({cam: st([7.0 - 0.4 * u, 2.35, 0]), at: st([0, 1.15, 0]), fov: 40, shadow: 6, stage: true})},
    // the stage, looking down into the gap: the coupler knuckle locks the two ends together
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([0, 5.3 - 0.35 * u, 0.85]), at: st([0, 0.85, 0.1]), fov: 46, shadow: 6, stage: true})},
    // across the line: the joints stretch from the front as the train moves off
    {from: tl.at(3) - 0.1, look: (_u, t) => ({cam: [-24, 5.5, -tl.nose(t) + 6], at: [0, 2.2, -tl.nose(t) + 60], fov: 46, shadow: 90, chain: true})},
    // the end: the whole train glides away, every joint settled
    {from: tl.at(4) - 0.1, look: (_u, t) => ({cam: [9, 3, -tl.nose(t) - 30], at: [0, 2.4, -tl.nose(t) + 45], fov: 42, shadow: 80})},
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
          <Pemandangan frame={frame} seed={3 + tl.seed} views={views} />
          {beds.map((g, i) => (
            <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i ? -0.02 : 0.1, 0]} receiveShadow>
              <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={1} />
            </mesh>
          ))}
          <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.9} /></Many>
          <Rail path={path} o={() => -G / 2} s1={S0} s2={S1} step={1.5} />
          <Rail path={path} o={() => G / 2} s1={S0} s2={S1} step={1.5} />
          {shot.chain && <Chain front={tl.nose(t)} prog={tl.regang(t)} />}
          <Train path={path} front={tl.nose(t)} frame={frame} />
        </>
      )}
    </>
  );
};

export const Sambungan: React.FC<Naskah> = (naskah) => {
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
      <Sequence from={Math.round(((naskah.lines[1].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/metal.wav')} volume={0.4} /></Sequence>
      <Sequence from={Math.round(((naskah.lines[2].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/hit.wav')} volume={0.35} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
