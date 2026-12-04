import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Environment, G, Naskah, Path, Rail, Sky, TOP, Train, Trees, bedShape, captionLines, makeTextures, off, viewsOf} from './dunia';

// Mechanism 2, the coned wheel: why a train gets round a curve although both wheels are fixed to one axle and the
// outer rail is longer. Beats (one script line each, motion on its key word): 1 the train takes a curve at speed;
// 2 the outer rail is longer than the inner (they light up, orange and blue); 3 the treads are cones (the taper
// lights up green); 4 in the curve the wheelset slides outwards, the outer wheel rolling on its wide part and the inner
// on its narrow part (the two rolling circles light up, big and small); 5 the whole train steers itself round.
// The world: a straight approach along -z, then a right-hand curve. The explainer stage holds one wheelset on two
// rail stubs, far from the world.

const R = 90, TURN = 1.6, LC = R * TURN;   // curve radius, how far it turns (rad), its length
const S0 = -300, S1 = LC + 120;
const path: Path = (s) => {
  if (s <= 0) return {x: 0, z: -s, yaw: 0};
  if (s <= LC) { const f = s / R; return {x: R * (1 - Math.cos(f)), z: -R * Math.sin(f), yaw: f}; }
  const e = path(LC), d = s - LC;
  return {x: e.x + d * Math.sin(TURN), z: e.z - d * Math.cos(TURN), yaw: TURN};
};
const onCurve = (s: number) => s > -1 && s < LC + 1.5;

// the wheel's profile, flange at y = 0 (inside), outer face at y = TW; the tread tapers 1:2.4 (real 1:20-1:40)
const TW = 0.14, R0 = 0.47, R1 = 0.43, Y0 = 0.045, MID = 0.09;
const radiusAt = (y: number) => R0 - (y - Y0) * (R0 - R1) / (TW - Y0);
const SHIFT = 0.05;                     // how far the wheelset slides outwards in the curve (drawn)
const STAGE: V3 = [3000, 0, 0];

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  return {at, length: n.length,
    rails: (t: number) => ramp(t, key(1) - 0.2, 0.6),   // outer and inner rail light up
    taper: (t: number) => ramp(t, key(2) - 0.1, 0.5),   // the cone lights up
    shift: (t: number) => ramp(t, key(3) - 0.1, 1.0),   // the wheelset slides out, the rolling circles show
    nose: (t: number) => 14 * (t - at(4)) + 45};        // the drone shot opens with the train well into the curve
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the explainer: one wheelset, cut-away rails
const lathe = (() => {
  const pts = [[0.09, 0], [0.53, 0], [0.53, 0.02], [0.5, 0.03], [R0, Y0], [R1, TW], [0.09, TW]].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, 48);
})();
const tread = (() => {  // just the coned band, drawn over the wheel so it can light up on its own
  const pts = [[R0 + 0.002, Y0], [R1 + 0.002, TW]].map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, 48);
})();

// side: +1 the right wheel (local y runs to +x), -1 the left; y the contact point on the tread
const Wheel: React.FC<{side: 1 | -1; spin: number; glow: number; contact: number; ring: number; ringColor: string}> = ({side, spin, glow, contact, ring, ringColor}) => (
  <group position={[side * (G / 2 - MID), 0, 0]} rotation={[0, 0, -side * Math.PI / 2]}>
    <group rotation={[0, side * spin, 0]}>
      <mesh geometry={lathe} castShadow><meshStandardMaterial color="#9ca2a9" metalness={0.75} roughness={0.32} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={tread}><meshStandardMaterial color={glow ? '#36e39a' : '#b9bec4'} emissive="#12b070" emissiveIntensity={glow * 1.6} metalness={0.6} roughness={0.3} side={THREE.DoubleSide} /></mesh>
      {/* a painted stripe on the outer face: both wheels turn together */}
      <mesh position={[0.24, TW + 0.002, 0]}><boxGeometry args={[0.3, 0.004, 0.05]} /><meshStandardMaterial color="#f4f4f0" emissive="#ffffff" emissiveIntensity={0.25} /></mesh>
    </group>
    {/* the rolling circle where the tread meets the rail */}
    {ring > 0 && (
      <mesh position={[0, contact, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radiusAt(contact), 0.022, 8, 64]} />
        <meshBasicMaterial color={ringColor} transparent opacity={ring} toneMapped={false} />
      </mesh>
    )}
  </group>
);

const RailStub: React.FC<{x: number; color?: string}> = ({x, color = '#c9ccd2'}) => (
  <group position={[x, 0, 0]}>
    <mesh position={[0, -0.02, 0]} receiveShadow><boxGeometry args={[0.07, 0.04, 3.2]} /><meshStandardMaterial color={color} metalness={0.8} roughness={0.25} /></mesh>
    <mesh position={[0, -0.09, 0]}><boxGeometry args={[0.03, 0.1, 3.2]} /><meshStandardMaterial color="#6e5242" metalness={0.4} roughness={0.7} /></mesh>
    <mesh position={[0, -0.15, 0]}><boxGeometry args={[0.15, 0.025, 3.2]} /><meshStandardMaterial color="#6e5242" metalness={0.4} roughness={0.7} /></mesh>
  </group>
);

const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const taper = tl.taper(t), shift = tl.shift(t), d = SHIFT * shift;
  const spin = t * 5;
  // the curve bends right, so the outer rail is the left one: the set slides left (-x) by d
  const outer = MID - d, inner = MID + d, axleY = (radiusAt(outer) + radiusAt(inner)) / 2;
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[30, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.17, 0]} receiveShadow><circleGeometry args={[8, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
      <gridHelper args={[16, 32, '#24435f', '#1c3449']} position={[0, -0.165, 0]} />
      <RailStub x={-G / 2} />
      <RailStub x={G / 2} />
      <group position={[-d, axleY, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.08, 0.08, G + 0.25, 20]} /><meshStandardMaterial color="#6b7078" metalness={0.6} roughness={0.35} /></mesh>
        <Wheel side={-1} spin={spin} glow={taper} contact={outer} ring={shift} ringColor="#ff9a2e" />
        <Wheel side={1} spin={spin} glow={taper} contact={inner} ring={shift} ringColor="#4fb8ff" />
      </group>
      <pointLight position={[1.5, 2.5, 3]} intensity={18} distance={10} color="#fff4e6" />
      <pointLight position={[-2, 1.2, -2]} intensity={6} distance={8} color="#7fb6ff" />
    </group>
  );
};

// ------------------------------------------------------------------ the world: approach, curve, train
// glowing ribbons over the outer and inner rails for the top-down shot (a rail itself is under a pixel wide from there)
const Ribbon: React.FC<{o: number; color: string; on: number}> = ({o, color, on}) => {
  const segs = useMemo(() => {
    const out: {x: number; z: number; len: number; yaw: number}[] = [];
    for (let s = -40; s < LC + 40; s += 2) {
      const [ax, az] = off(path(s), o), [bx, bz] = off(path(s + 2), o);
      out.push({x: (ax + bx) / 2, z: (az + bz) / 2, len: Math.hypot(bx - ax, bz - az) + 0.05, yaw: Math.atan2(bx - ax, bz - az)});
    }
    return out;
  }, [o]);
  if (on <= 0) return null;
  return (
    <>
      {segs.map((g, i) => (
        <mesh key={i} position={[g.x, TOP + 0.2, g.z]} rotation={[0, g.yaw, 0]}>
          <boxGeometry args={[1.6, 0.02, g.len]} /><meshBasicMaterial color={color} transparent opacity={on * 0.9} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
};

const sleeperLayout = () => {
  const out: {p: V3; s: V3; ry: number}[] = [];
  for (let s = S0; s < S1; s += 0.62) { const p = path(s); out.push({p: [p.x, TOP - 0.08, p.z], s: [2.6, 1, 1], ry: -p.yaw}); }
  return out;
};
const treeLayout = () => {
  const out: {p: V3; s: V3}[] = [], probe = Array.from({length: 120}, (_, i) => path(S0 + (S1 - S0) * i / 119));
  for (let i = 0; out.length < 260 && i < 4000; i++) {
    const x = -180 + rand(i + 11) * 400, z = -260 + rand(i + 23) * 480, h = 6 + rand(i + 37) * 9;
    if (probe.every((p) => Math.hypot(p.x - x, p.z - z) > 16)) out.push({p: [x, h * 0.62, z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  return out;
};

type Shot = {cam: V3; at: V3; fov: number; shadow: number; up?: V3; stage?: boolean; ribbons?: boolean; nose?: (t: number) => number};
const shotsOf = (tl: TL): {from: number; look: (u: number) => Shot}[] => {
  const camHook = off(path(12), -6.5);
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  return [
    // the hook: low on the outside of the curve, the train rushing in at speed and thundering past
    {from: 0, look: (u) => ({cam: [camHook[0], 1.3 + 0.2 * u, camHook[1]], at: [0, 2.0, 38 - 10 * u], fov: 40, shadow: 50,
      nose: (t) => -48 + 17.5 * t})},
    // straight down on the curve: the outer rail (orange) is longer than the inner (blue)
    {from: tl.at(1) - 0.1, look: (u) => ({cam: [44, 190 - 15 * u, -44], at: [44, 0, -45], fov: 50, shadow: 140, up: [0, 0, -1], ribbons: true})},
    // the stage, three-quarter: one wheelset turning, the coned treads light up
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([4.4 - 0.5 * u, 1.9, 5.6 - 0.5 * u]), at: st([0, 0.3, 0]), fov: 30, shadow: 6, stage: true})},
    // the stage, head-on: the set slides outwards, the rolling circles big (outer) and small (inner)
    {from: tl.at(3) - 0.1, look: (u) => ({cam: st([0, 0.5, 7.6 - 0.6 * u]), at: st([0, 0.36, 0]), fov: 28, shadow: 6, stage: true})},
    // drone: the whole train steering itself round
    {from: tl.at(4) - 0.1, look: (u) => ({cam: [-30 + 10 * u, 48, 26], at: [32, 0, -36], fov: 46, shadow: 110})},
  ];
};
const shotAt = (tl: TL, t: number) => {
  const shots = shotsOf(tl);
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].from) i++;
  const end = shots[i + 1]?.from ?? tl.length;
  return shots[i].look((t - shots[i].from) / (end - shots[i].from));
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const tex = useMemo(makeTextures, []);
  const beds = useMemo(() => [bedShape(path, S0, S1, G / 2 + 1.0), bedShape(path, S0, S1, G / 2 + 2.0)], []);
  const sleepers = useMemo(sleeperLayout, []), trees = useMemo(treeLayout, []);
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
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
      <fog attach="fog" args={['#d4e2ec', 80, 520]} />
      <hemisphereLight args={['#cfe2ff', '#4f4636', 0.6]} />
      <directionalLight position={[focus[0] - 40, 38, focus[2] + 28]} target-position={focus} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={260} shadow-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Stage t={t} tl={tl} /> : (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow><planeGeometry args={[1400, 1400]} /><meshStandardMaterial map={tex.grass} roughness={1} /></mesh>
          <Trees layout={trees} views={views} />
          {beds.map((g, i) => (
            <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i ? -0.02 : 0.1, 0]} receiveShadow>
              <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={1} />
            </mesh>
          ))}
          <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.9} /></Many>
          <Rail path={path} dense={onCurve} o={() => -G / 2} s1={S0} s2={S1} step={1.5} />
          <Rail path={path} dense={onCurve} o={() => G / 2} s1={S0} s2={S1} step={1.5} />
          {shot.ribbons && <><Ribbon o={-G / 2 - 1.6} color="#ff9a2e" on={tl.rails(t)} /><Ribbon o={G / 2 + 1.6} color="#4fb8ff" on={tl.rails(t)} /></>}
          <Train path={path} front={shot.nose ? shot.nose(t) : tl.nose(t)} frame={frame} />
        </>
      )}
    </>
  );
};

export const Kerucut: React.FC<Naskah> = (naskah) => {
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
      <Sequence from={Math.round(((naskah.lines[2].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/sparkle.wav')} volume={0.25} /></Sequence>
      <Sequence from={Math.round(((naskah.lines[3].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.25} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
