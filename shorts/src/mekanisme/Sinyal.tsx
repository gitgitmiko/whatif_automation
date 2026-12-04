import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Sky, Train, Trees, bedShape, captionLines, makeTextures, viewsOf} from './dunia';

// Mechanism 6, block signalling: how two trains can follow each other without seeing each other. Beats (motion on each
// line's key word): 1 the train races at a red signal standing alone on an empty line; 2 the line is cut into blocks,
// one train per block; 3 the moment its wheels enter a block the track circuit detects it and lights red behind it; 4
// that red forces the next train to stop before entering the same block; 5 detection is automatic, so trains run one
// after another safely. The world: the train brakes to a stop before the red signal, then the signal drops to green.

const S0 = -360, S1 = 220;
const path: Path = (s) => ({x: 0, z: -s, yaw: 0});
const S_STOP = 92;      // where the train stands, short of the signal
const SIGNAL_S = 118;
const V0 = 12;
const STAGE: V3 = [3000, 0, 0];

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const BRAKE = 0.8, STOP = key(3);                        // the train is already slowing and stands at the "stop" word
  const span = Math.max(STOP - BRAKE, 1);
  const nose = (t: number) => t >= key(4) ? S_STOP + 0.5 * 0.55 * (t - key(4)) ** 2   // green: it eases away again
    : t >= STOP ? S_STOP
    : t >= BRAKE ? S_STOP - V0 * (STOP - t) ** 2 / (2 * span)
    : S_STOP - V0 * span / 2 - V0 * (BRAKE - t);
  return {at, length: n.length, seed: n.seed ?? 0, nose,
    blok: (t: number) => ramp(t, key(1) - 0.1, 0.7),   // the block boundaries draw themselves along the line
    detek: (t: number) => ramp(t, key(2) - 0.1, 0.8),  // the block lights up under the train: it is detected
    merah: (t: number) => ramp(t, key(3) - 0.1, 0.5),  // the red lamp behind it burns hard
    hijau: (t: number) => ramp(t, key(4) - 0.1, 0.4)}; // the block ahead clears: green
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------ the explainer: two blocks, one track circuit, a signal head
const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const blok = tl.blok(t), detek = tl.detek(t), merah = tl.merah(t), hijau = tl.hijau(t);
  const mini = 2.8 - 1.6 * detek;                        // the little train rolls into the first block and is caught
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[30, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.17, 0]} receiveShadow><circleGeometry args={[8, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
      <gridHelper args={[16, 32, '#24435f', '#1c3449']} position={[0, -0.165, 0]} />
      {/* the line in two blocks */}
      {[-G / 2, G / 2].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, -0.02, 0]} receiveShadow><boxGeometry args={[0.07, 0.04, 6.4]} /><meshStandardMaterial color="#c9ccd2" metalness={0.8} roughness={0.25} /></mesh>
        </group>
      ))}
      <mesh position={[0, 0.07, 1.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.5, 2.4]} /><meshBasicMaterial color="#2fd2ff" transparent opacity={blok * (0.16 + detek * 0.4)} toneMapped={false} /></mesh>
      <mesh position={[0, 0.07, -1.5]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.5, 2.4]} /><meshBasicMaterial color="#2fd2ff" transparent opacity={blok * 0.16} toneMapped={false} /></mesh>
      {/* the train inside the block: the circuit under it glows */}
      <group position={[0, 0, mini]}>
        <mesh position={[0, 0.72, 0]} castShadow><boxGeometry args={[1.3, 1.0, 2.6]} /><meshStandardMaterial color="#c4382c" metalness={0.5} roughness={0.5} /></mesh>
        <mesh position={[0, 1.34, 0.9]}><boxGeometry args={[1.15, 0.34, 0.5]} /><meshStandardMaterial color="#39424c" metalness={0.4} roughness={0.4} /></mesh>
        {[-0.55, 0.55].map((x) => [-0.8, 0.8].map((z) => (
          <mesh key={`${x}:${z}`} position={[x, 0.34, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.34, 0.34, 0.14, 18]} /><meshStandardMaterial color="#454b52" metalness={0.7} roughness={0.35} /></mesh>
        )))}
      </group>
      {/* the signal head between the blocks */}
      <group position={[1.05, 0, -2.6]}>
        <mesh position={[0, 1.7, 0]}><boxGeometry args={[0.16, 3.4, 0.16]} /><meshStandardMaterial color="#7d838a" metalness={0.5} roughness={0.5} /></mesh>
        <mesh position={[0, 3.1, 0.12]}><boxGeometry args={[0.62, 1.5, 0.3]} /><meshStandardMaterial color="#2b2f34" roughness={0.7} /></mesh>
        {[[0.42, '#e01e2b', Math.max(merah, 1 - hijau)], [0, '#e0b422', 0], [-0.42, '#25d366', hijau]].map(([y, col, on]) => (
          <mesh key={y as number} position={[0, 3.1 + (y as number), 0.3]}>
            <circleGeometry args={[0.19, 20]} /><meshBasicMaterial color={col as string} transparent opacity={0.14 + 0.86 * (on as number)} toneMapped={false} />
          </mesh>
        ))}
      </group>
      <pointLight position={[1.7, 3.2, -1.4]} intensity={9} distance={9} color="#ffb3b3" />
      <pointLight position={[0, 2.6, 2.2]} intensity={8} distance={10} color="#bfe9ff" />
    </group>
  );
};

// -------------------------------------------------- the world: the line, its blocks, and the red signal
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

// the signal beside the line: red from the start, green once the block ahead is clear
const Signal: React.FC<{hijau: number; blok: number}> = ({hijau, blok}) => {
  const [x, z] = [3.2, -SIGNAL_S];
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.9, 0]}><boxGeometry args={[0.2, 3.8, 0.2]} /><meshStandardMaterial color="#7d838a" metalness={0.5} roughness={0.5} /></mesh>
      <mesh position={[0, 3.5, -0.14]}><boxGeometry args={[0.7, 1.7, 0.34]} /><meshStandardMaterial color="#2b2f34" roughness={0.7} /></mesh>
      <mesh position={[0, 3.92, -0.33]} rotation={[0, Math.PI, 0]}><circleGeometry args={[0.22, 20]} /><meshBasicMaterial color="#e01e2b" transparent opacity={0.12 + 0.88 * (1 - hijau)} toneMapped={false} /></mesh>
      <mesh position={[0, 3.08, -0.33]} rotation={[0, Math.PI, 0]}><circleGeometry args={[0.22, 20]} /><meshBasicMaterial color="#25d366" transparent opacity={0.12 + 0.88 * hijau} toneMapped={false} /></mesh>
      <mesh position={[0, 0.12, -28]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.2, 0.5]} /><meshBasicMaterial color="#2fd2ff" transparent opacity={blok * 0.35} toneMapped={false} /></mesh>
    </group>
  );
};

type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  return [
    // the hook: the red signal beside the camera and the train racing at it
    {from: 0, look: (u) => ({cam: [4.6, 2.6 + 0.3 * u, -130], at: [0.8, 2.8, -50], fov: 46, shadow: 70})},
    // the stage: the line splits into blocks and a train rolls into one
    {from: tl.at(1) - 0.1, look: (u) => ({cam: st([1.6 - 0.1 * u, 3.3, 10.5 - 0.6 * u]), at: st([0, 1.0, -0.8]), fov: 40, shadow: 6, stage: true})},
    // the stage, close: the circuit under the train glows and the signal behind it burns red
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([1.8, 2.2 + 0.25 * u, 5.2]), at: st([0, 0.85, 1.4]), fov: 36, shadow: 6, stage: true})},
    // the world: the train glides to a stop right before the red signal
    {from: tl.at(3) - 0.1, look: (u) => ({cam: [-8, 2.8, -138 + 4 * u], at: [1.5, 2.6, -110], fov: 46, shadow: 80})},
    // the end: the signal drops to green and the train eases away
    {from: tl.at(4) - 0.1, look: (u) => ({cam: [9, 3.4, -146 + 6 * u], at: [1.5, 2.8, -114], fov: 42, shadow: 80})},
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
          <Pemandangan frame={frame} seed={4 + tl.seed} views={views} />
          {beds.map((g, i) => (
            <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i ? -0.02 : 0.1, 0]} receiveShadow>
              <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={1} />
            </mesh>
          ))}
          <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.9} /></Many>
          <Rail path={path} o={() => -G / 2} s1={S0} s2={S1} step={1.5} />
          <Rail path={path} o={() => G / 2} s1={S0} s2={S1} step={1.5} />
          <Signal hijau={tl.hijau(t)} blok={tl.blok(t)} />
          <Train path={path} front={tl.nose(t)} frame={frame} />
        </>
      )}
    </>
  );
};

export const Sinyal: React.FC<Naskah> = (naskah) => {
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
      <Sequence from={Math.round(((naskah.lines[2].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/correct.wav')} volume={0.3} /></Sequence>
      <Sequence from={Math.round(((naskah.lines[3].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/hit.wav')} volume={0.35} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
