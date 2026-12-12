import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {PROPS} from '../kit3d/props';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Sky, TOP, Train, Trees, bedShape, captionLines, makeTextures, off, viewsOf} from './dunia';

// Mechanism 3, the air brake: how a train of hundreds of tons stops from speed. Beats (one script line each, motion on
// its key word): 1 the train races at a stalled obstacle; 2 the brake order runs along the train in the air pipe (it
// lights up); 3 in each car compressed air pushes the piston out of the brake cylinder; 4 the piston presses the brake
// shoe against the wheel, friction turning speed into heat; 5 the whole train comes to rest just short of the obstacle.
// The world: a straight line, trains running towards -z, the truck standing at s = TRUCK_S. The explainer stage holds
// one wheelset with its brake gear, far from the world.

const S0 = -360, S1 = 220;
const path: Path = (s) => ({x: 0, z: -s, yaw: 0});
const TRUCK_S = 120;    // the stalled obstacle stands on the line this far along
const S_STOP = 92;      // the train's nose comes to rest here, short of the truck
const V0 = 12;          // drawn approach speed (m/s); the braking is compressed so it fits the screen
const STAGE: V3 = [3000, 0, 0];

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
export const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const BRAKE = key(1) - 0.2;                      // the brake order reaches the pipe
  const STOP = key(4);                             // the last line's key word: the train is standing
  const span = Math.max(STOP - BRAKE, 1);          // constant deceleration over the braking
  const nose = (t: number) => t >= STOP ? S_STOP
    : t >= BRAKE ? S_STOP - V0 * (STOP - t) ** 2 / (2 * span)
    : S_STOP - V0 * span / 2 - V0 * (BRAKE - t);
  return {at, length: n.length, seed: n.seed ?? 0, nose,
    prog: (t: number) => ramp(t, key(1) - 0.1, 1.3),    // the brake order runs down the pipe from the driver's end
    piston: (t: number) => ramp(t, key(2) - 0.1, 0.8),  // the piston pushes out of the cylinder
    press: (t: number) => ramp(t, key(3) - 0.1, 0.7)};  // the shoe squeezes the wheel
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the explainer: one wheelset, its brake gear
const RW = 0.5;                       // wheel radius
const PHI = Math.PI * 0.22;           // where the shoe sits on the wheel, up and towards the front
const DIR: V3 = [0, Math.sin(PHI), Math.cos(PHI)];

// everything in one group at the wheel's centre, turned so local +Z points at the shoe's place on the tread
const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const pipe = tl.prog(t) > 0, piston = tl.piston(t), press = tl.press(t);
  const spin = Math.max(tl.nose(t), 0) / RW;        // the wheel turns with the train, slowing to a stop
  const gap = 0.16 * (1 - press);                   // the shoe's stand-off when released
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[30, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.17, 0]} receiveShadow><circleGeometry args={[8, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
      <gridHelper args={[16, 32, '#24435f', '#1c3449']} position={[0, -0.165, 0]} />
      {[-G / 2, G / 2].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, -0.02, 0]} receiveShadow><boxGeometry args={[0.07, 0.04, 3.2]} /><meshStandardMaterial color="#c9ccd2" metalness={0.8} roughness={0.25} /></mesh>
          <mesh position={[0, -0.09, 0]}><boxGeometry args={[0.03, 0.1, 3.2]} /><meshStandardMaterial color="#6e5242" metalness={0.4} roughness={0.7} /></mesh>
        </group>
      ))}
      {/* the wheelset: both wheels fixed to one axle, so both brake together */}
      <group position={[0, 0.5, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.08, 0.08, G + 0.25, 20]} /><meshStandardMaterial color="#6b7078" metalness={0.6} roughness={0.35} /></mesh>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * (G / 2 - 0.09), 0, 0]} rotation={[0, side * spin, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[RW, RW, 0.13, 32]} />
              <meshStandardMaterial color="#9ca2a9" metalness={0.75} roughness={0.32} emissive="#ff5a1e" emissiveIntensity={press * 0.1} /></mesh>
            <mesh position={[-side * 0.085, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.53, 0.53, 0.035, 32]} /><meshStandardMaterial color="#7d838a" metalness={0.7} roughness={0.4} /></mesh>
            <mesh position={[0, 0.24, 0.44]}><boxGeometry args={[0.3, 0.05, 0.004]} /><meshStandardMaterial color="#f4f4f0" emissive="#ffffff" emissiveIntensity={0.25} /></mesh>
          </group>
        ))}
      </group>
      {/* the brake gear along the shoe's radius: shoe, carrier rod, cylinder with its piston, the air pipe feeding it */}
      <group position={[G / 2 - 0.09, 0.5, 0]} rotation={[-PHI, 0, 0]}>
        <mesh position={[0, 0, gap]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[RW + 0.02, RW + 0.02, 0.17, 24, 1, true, -0.42, 0.84]} />
          <meshStandardMaterial color="#3b3f45" metalness={0.7} roughness={0.45} side={THREE.DoubleSide}
            emissive="#ff5a1e" emissiveIntensity={press * 0.7} />
        </mesh>
        <mesh position={[0, 0, 0.85 + (1 - piston) * 0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 0.85, 12]} /><meshStandardMaterial color="#c9ccd2" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, 1.45]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.16, 0.16, 0.55, 20]} /><meshStandardMaterial color="#2f6da8" metalness={0.55} roughness={0.4} />
        </mesh>
        <mesh position={[-1.3, 0.25, 1.45]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.055, 0.055, 2.2, 12]} />
          <meshStandardMaterial color={pipe ? '#2fd2ff' : '#5d6168'} emissive="#2fd2ff" emissiveIntensity={pipe ? 2.2 : 0} metalness={0.5} roughness={0.4} />
        </mesh>
        <mesh position={[-0.15, 0.28, 1.45]}><cylinderGeometry args={[0.055, 0.055, 0.45, 12]} /><meshStandardMaterial color="#5d6168" metalness={0.5} roughness={0.4} /></mesh>
      </group>
      {/* sparks where the shoe grinds the tread */}
      {press > 0.02 && (
        <Many at={Array.from({length: 16}, (_, i) => ({
          p: [0.66 + (rand(i) - 0.5) * 0.55, 0.5 + DIR[1] * (RW + 0.03) + (rand(i + 30) - 0.4) * 0.45, DIR[2] * (RW + 0.03) + (rand(i + 60) - 0.5) * 0.45] as V3,
          s: [1, 1, 1], ry: rand(i + 90) * 6}))}>
          <boxGeometry args={[0.02, 0.02, 0.02]} />
          <meshBasicMaterial color="#ffb347" transparent opacity={press * (0.5 + 0.5 * Math.abs(Math.sin(t * 30)))} toneMapped={false} />
        </Many>
      )}
      <pointLight position={[0.7, 2.4, DIR[2] * 2.2]} intensity={10} distance={10} color="#fff4e6" />
      <pointLight position={[-2, 1.2, -2]} intensity={6} distance={8} color="#7fb6ff" />
    </group>
  );
};

// ------------------------------------------------------------------ the world: straight line, train, truck
// the brake pipe running along the train's flank: the brake order lights it from the driver's end backward
const Pipe: React.FC<{front: number; prog: number}> = ({front, prog}) => {
  const segs = useMemo(() => Array.from({length: 40}, (_, k) => k * 3.75), []);
  return (
    <>
      {segs.map((d) => {
        const [x1, z1] = off(path(front - d), -2.35), [x2, z2] = off(path(front - d - 3.75), -2.35);
        const lit = d / segs[segs.length - 1] <= prog;
        return (
          <mesh key={d} position={[(x1 + x2) / 2, 1.6, (z1 + z2) / 2]}>
            <boxGeometry args={[0.22, 0.22, 3.8]} /><meshBasicMaterial color={lit ? '#2fd2ff' : '#5d6168'} transparent opacity={lit ? 0.95 : 0.22} toneMapped={false} />
          </mesh>
        );
      })}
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
    const x = -180 + rand(i + 11) * 400, z = -320 + rand(i + 23) * 560, h = 6 + rand(i + 37) * 9;
    if (probe.every((p) => Math.hypot(p.x - x, p.z - z) > 16)) out.push({p: [x, h * 0.62, z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  return out;
};

// the stalled obstacle on the line, hazard lights blinking (shorts/mekanisme.py picks the kind from the script)
const Truck: React.FC<{frame: number; jenis?: string}> = ({frame, jenis = 'truk'}) => {
  const on = Math.floor(frame / 12) % 2 === 0, Body = PROPS[jenis] ?? PROPS.truk;
  return (
    <group position={[0.7, TOP + 0.1, -TRUCK_S]} rotation={[0, Math.PI + 0.22, 0]}>
      <Body frame={frame} />
      {[[3.32, 1.0], [3.32, -1.0], [-3.2, 1.0], [-3.2, -1.0]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.9, z]}><boxGeometry args={[0.06, 0.16, 0.22]} />
          <meshStandardMaterial color="#5a3000" emissive="#ff9a00" emissiveIntensity={on ? 6 : 0.1} /></mesh>
      ))}
    </group>
  );
};

type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean; pipe?: boolean; nose?: (t: number) => number};  // nose: the hook's flash-forward train
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  return [
    // the hook (the Wesel hook that drew 18K views): above and behind the stalled truck, the train coming straight at it
    {from: 0, look: (u) => ({cam: [-0.8, 7.5 - 0.8 * u, -TRUCK_S - 9 + 2.5 * u], at: [0.3, 0.6, -TRUCK_S + 40], fov: 36 - 4 * u, shadow: 60,
      nose: (t) => TRUCK_S - 62 + 14 * t})},
    // across the line: the train thunders past and the brake order runs down the glowing pipe
    {from: tl.at(1) - 0.1, look: (_u, t) => ({cam: [-30, 6, -78], at: [0, 2.5, -tl.nose(t) + 2], fov: 44, shadow: 90, pipe: true})},
    // the stage, three-quarter: compressed air pushes the piston out of the brake cylinder
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([4.2 - 0.4 * u, 2.2, 5.8 - 0.5 * u]), at: st([0, 0.75, 0.25]), fov: 30, shadow: 6, stage: true})},
    // the stage, close: the shoe squeezes the tread, sparks where speed becomes heat
    {from: tl.at(3) - 0.1, look: (u) => ({cam: st([2.6 - 0.3 * u, 1.6, 3.6 - 0.3 * u]), at: st([0.55, 0.9, 0.5]), fov: 30, shadow: 6, stage: true})},
    // the stop: the train glides to a standstill a few metres short of the truck
    {from: tl.at(4) - 0.1, look: (u) => ({cam: [-7.5, 2.6 + 0.3 * u, -142 + 6 * u], at: [0, 2.3, -105], fov: 48, shadow: 60})},
  ];
};
const shotAt = (tl: TL, t: number) => {
  const shots = shotsOf(tl);
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].from) i++;
  const end = shots[i + 1]?.from ?? tl.length;
  return shots[i].look((t - shots[i].from) / (end - shots[i].from), t);
};

export const Scene: React.FC<{frame: number; t: number; tl: TL; rintangan?: string}> = ({frame, t, tl, rintangan}) => {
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
        shadow-camera-far={260} shadow-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Stage t={t} tl={tl} /> : (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow><planeGeometry args={[1600, 1600]} /><meshStandardMaterial map={tex.grass} roughness={1} /></mesh>
          <Trees layout={trees} views={views} />
          <Pemandangan frame={frame} seed={1 + tl.seed} views={views} />
          {beds.map((g, i) => (
            <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i ? -0.02 : 0.1, 0]} receiveShadow>
              <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={1} />
            </mesh>
          ))}
          <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.9} /></Many>
          <Rail path={path} o={() => -G / 2} s1={S0} s2={S1} step={1.5} />
          <Rail path={path} o={() => G / 2} s1={S0} s2={S1} step={1.5} />
          {shot.pipe && <Pipe front={shot.nose ? shot.nose(t) : tl.nose(t)} prog={tl.prog(t)} />}
          <Train path={path} front={shot.nose ? shot.nose(t) : tl.nose(t)} frame={frame} />
          <Truck frame={frame} jenis={rintangan} />
        </>
      )}
    </>
  );
};

export const Rem: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const t = frame / fps;
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} rintangan={naskah.rintangan} />
      </ThreeCanvas>
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.5} /></Sequence>
      <Sequence from={Math.round(((naskah.lines[1].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.3} /></Sequence>
      <Sequence from={Math.round(((naskah.lines[3].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/metal.wav')} volume={0.4} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
