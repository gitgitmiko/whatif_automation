import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {Environment, G, Naskah, P, Path, Rail as RailOn, Pemandangan, Sky, TOP, Train, Trees, bedShape as bedOn, captionLines, makeTextures, off, viewsOf} from './dunia';
import {PersonReal} from '../kit3d/personReal';
import {PROPS} from '../kit3d/props';
import {SoftCaptions} from '../scene3d';
import contoh from './wesel-naskah.json';
// The script comes in as props (Naskah, src/mekanisme/dunia.tsx): five lines, one per beat (hook, lever, blades,
// flanges, payoff); each line's key word (kunci) is when that beat's motion happens; rintangan is stalled on the line.

// Prototype of the "how it works" format: a railway switch (wesel). A train comes up the line, a pointsman hauls the
// lever, the blades swing across (glowing green), the train's wheels are steered onto the curve, a drone watches the
// whole train take the branch. Four held shots of 3.5-5 s, no text: the mechanism has to read on its own.
// Coordinates: the line runs along z, trains travel towards -z and the branch leaves to +x. s is the distance along
// a road, 0 at the toe of the points.

const R = 40;             // radius of the branch curve
const ALPHA = 0.31;       // the branch's final angle (~18 deg, steeper than real so it reads on a phone)
const SA = R * ALPHA;     // where the curve ends and the branch runs straight
const Z0 = 4;             // z of the toe
const BLADE = 5;          // blade length, toe to heel
const GAP = 0.3;          // an open blade's stand-off at the toe (about twice real)
const S0 = -260, S1 = 110; // the stretch of road that is drawn

export const WESEL_DEFAULT = contoh as Naskah;

// ------------------------------------------------------------------ geometry of the two roads
const along = (curved: boolean, s: number): P => {
  if (!curved || s <= 0) return {x: 0, z: Z0 - s, yaw: 0};
  if (s <= SA) { const f = s / R; return {x: R * (1 - Math.cos(f)), z: Z0 - R * Math.sin(f), yaw: f}; }
  const e = along(true, SA), d = s - SA;
  return {x: e.x + d * Math.sin(ALPHA), z: e.z - d * Math.cos(ALPHA), yaw: ALPHA};
};
const road = (curved: boolean): Path => (s) => along(curved, s);
// the branch is sampled densely along its curve; the straight road is one span per rail
const Rail: React.FC<{curved: boolean; o: (s: number) => number; s1: number; s2: number; glow?: number; step?: number}> = ({curved, ...r}) =>
  <RailOn path={road(curved)} dense={curved ? (s) => s > 0 && s < SA + 0.6 : undefined} {...r} />;
const bedShape = (curved: boolean, s1: number, s2: number, w: number) => bedOn(road(curved), s1, s2, w);
// where the straight road's right rail meets the branch's left rail: the frog
const FROG = (() => { let s = 0; while (off(along(true, s), -G / 2)[0] < G / 2) s += 0.05; return s; })();

// ------------------------------------------------------------------ timeline (seconds), from the script's beats
const SPEED = 8;                                       // ~30 km/h, the usual limit over a branch
const TRUCK_S = 40;                                    // the stalled obstacle straddles the straight road this far past the toe
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const LEVER_AT = key(1) - 0.4, BLADES_AT = key(2) - 0.15, BLADES_FOR = 1.6;
  const AT_TOE = key(3) - 0.45;                        // the front wheels reach the blades as the flange's word is said
  return {at, LEVER_AT, BLADES_AT, BLADES_FOR, length: n.length, seed: n.seed ?? 0,
    lever: (t: number) => ramp(t, LEVER_AT, 1.4),
    setting: (t: number) => ramp(t, BLADES_AT, BLADES_FOR),   // 0 straight, 1 branch
    moving: (t: number) => t > BLADES_AT && t < BLADES_AT + BLADES_FOR,
    nose: (t: number) => SPEED * (t - AT_TOE)};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the bed: ballast shoulders, sleepers, fastenings
type Inst = {p: V3; s: V3; ry: number};
const sleeperLayout = () => {
  const sleepers: Inst[] = [], clips: Inst[] = [];
  const put = (curved: boolean, s: number, left: number, right: number) => {
    const p = along(curved, s), [x, z] = off(p, (left + right) / 2);
    sleepers.push({p: [x, TOP - 0.08, z], s: [right - left, 1, 1], ry: -p.yaw});
    for (const o of [-G / 2, G / 2]) {
      const [cx, cz] = off(p, o);
      clips.push({p: [cx, TOP + 0.01, cz], s: [1, 1, 1], ry: -p.yaw});
    }
  };
  for (let s = S0; s < FROG + 4; s += 0.62) {
    // inside the switch the sleepers lengthen to carry both roads
    const spread = s > 0 ? off(along(true, s), G / 2)[0] - G / 2 : 0;
    put(false, s, -1.3, 1.3 + spread);
  }
  for (let s = FROG + 4; s < S1; s += 0.62) { put(false, s, -1.3, 1.3); put(true, s, -1.3, 1.3); }
  return {sleepers, clips};
};

// ------------------------------------------------------------------ scenery: grass, trees, sky reflections
const treeLayout = () => {
  const out: {p: V3; s: V3}[] = [];
  const clear = (x: number, z: number) => {
    if (Math.abs(x) < 14) return false;
    const e = along(true, SA), dx = x - e.x, dz = z - e.z;
    return z > Z0 || Math.abs(dx * Math.cos(ALPHA) + dz * Math.sin(ALPHA)) > 14;
  };
  for (let i = 0; out.length < 220 && i < 3000; i++) {
    const x = -160 + rand(i + 11) * 320, z = -220 + rand(i + 23) * 420, h = 6 + rand(i + 37) * 9;
    if (clear(x, z) && Math.hypot(x, z) > 22) out.push({p: [x, h * 0.62, z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  return out;
};

// ------------------------------------------------------------------ the stalled truck, hazard lights blinking
const Truck: React.FC<{frame: number; jenis?: string}> = ({frame, jenis = 'truk'}) => {
  const on = Math.floor(frame / 12) % 2 === 0, Body = PROPS[jenis] ?? PROPS.truk;
  return (
    <group position={[0.6, TOP + 0.1, Z0 - TRUCK_S]} rotation={[0, Math.PI + 0.25, 0]}>
      <Body frame={frame} />
      {[[3.32, 1.0], [3.32, -1.0], [-3.2, 1.0], [-3.2, -1.0]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.9, z]}><boxGeometry args={[0.06, 0.16, 0.22]} />
          <meshStandardMaterial color="#5a3000" emissive="#ff9a00" emissiveIntensity={on ? 6 : 0.1} /></mesh>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ the ground lever and its rod
const LX = -G / 2 - 2.2, LZ = Z0 - 0.4;
const LeverStand: React.FC<{u: number; set: number; glow: number; left: (s: number) => number; woodTex: THREE.Texture}> = ({u, set, glow, left, woodTex}) => {
  // leaning towards the track, hauled over towards the pointsman; pivot, length and swing fitted to the 'menarik' pose's hands
  const a = -0.4 + 0.65 * u;
  const crank = LX + 0.35 - GAP * set, blade = off(along(true, 0.3), left(0.3))[0];
  return (
    <group>
      {/* cast-iron stand on a timber, a quadrant the lever runs in, the lever with its handle and counterweight */}
      <mesh position={[LX, 0.06, LZ]} castShadow receiveShadow><boxGeometry args={[1.0, 0.12, 0.3]} /><meshStandardMaterial map={woodTex} roughness={0.9} /></mesh>
      <mesh position={[LX, 0.15, LZ]} castShadow><boxGeometry args={[0.36, 0.14, 0.2]} /><meshStandardMaterial color="#33402f" metalness={0.5} roughness={0.6} /></mesh>
      <mesh position={[LX, 0.14, LZ]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.3, 0.022, 6, 24, Math.PI]} /><meshStandardMaterial color="#33402f" metalness={0.5} roughness={0.6} /></mesh>
      <group position={[LX, 0.14, LZ]} rotation={[0, 0, a]}>
        <mesh position={[0, 0.52, 0]} castShadow><boxGeometry args={[0.045, 1.04, 0.04]} /><meshStandardMaterial color="#e9e9e4" metalness={0.3} roughness={0.5} /></mesh>
        <mesh position={[0, 1.04, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.03, 0.03, 0.22, 10]} /><meshStandardMaterial color="#1b1b1b" roughness={0.6} /></mesh>
        <mesh position={[0, -0.1, 0]} castShadow><boxGeometry args={[0.18, 0.2, 0.14]} /><meshStandardMaterial color="#c1121f" metalness={0.3} roughness={0.5} /></mesh>
      </group>
      {/* the rod to the blades: rigid, it slides as the lever goes over */}
      <mesh position={[(crank + blade) / 2, TOP + 0.03, Z0 - 0.3]} castShadow>
        <boxGeometry args={[blade - crank, 0.04, 0.05]} />
        <meshStandardMaterial color={glow > 1 ? '#1fd38a' : '#3a3d41'} emissive={glow > 1 ? '#0f9a60' : '#000'} emissiveIntensity={glow} metalness={0.7} roughness={0.4} />
      </mesh>
    </group>
  );
};

// ------------------------------------------------------------------ cameras: four held shots
// nose: the hook's own train, bearing down the straight road on the truck (a flash-forward: the rest of the video rewinds)
type Shot = {cam: V3; at: V3; fov: number; shadow: number; up?: V3; xray?: boolean; nose?: (t: number) => number};
const shotsOf = (tl: TL): {from: number; look: (u: number) => Shot}[] => [
  // the hook: behind the truck stalled across the rails, a long lens down the line at the train coming
  // the hook: above and behind the stalled truck, the train rushing straight at it, horn blaring, the camera pushing in
  {from: 0, look: (u) => ({cam: [-0.8, 7.5 - 0.8 * u, Z0 - TRUCK_S - 9 + 2.5 * u], at: [0.3, 0.4, Z0 - 6], fov: 44 - 4 * u, shadow: 50,
    nose: (t) => -40 + 14 * t})},
  // the pointsman at the lever
  {from: tl.at(1) - 0.1, look: (u) => ({cam: [LX + 1.3 - 0.2 * u, 1.45, LZ + 3.3 - 0.3 * u], at: [LX - 0.35, 0.95, LZ], fov: 40, shadow: 8})},
  // straight down on the points: the blades finish their swing, then the wheels are steered onto the branch
  {from: tl.at(2) - 0.1, look: () => ({cam: [0.9, 13, Z0 + 2.4], at: [0.9, 0, Z0 - 3.2], fov: 40, shadow: 14, up: [0, 0, -1]})},
  // the same view with the train's bodies turned to glass: the flanges being steered
  {from: tl.at(3) - 0.1, look: () => ({cam: [0.9, 13, Z0 + 2.4], at: [0.9, 0, Z0 - 3.2], fov: 40, shadow: 14, up: [0, 0, -1], xray: true})},
  // drone: the whole train taking the branch, past the truck
  {from: tl.at(4) - 0.1, look: (u) => ({cam: [-30 + 6 * u, 30, Z0 + 4], at: [3, 0, Z0 - 28], fov: 46, shadow: 90})},
];
const shotAt = (tl: TL, t: number) => {
  const SHOTS = shotsOf(tl);
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].from) i++;
  const end = SHOTS[i + 1]?.from ?? tl.length;
  return SHOTS[i].look((t - SHOTS[i].from) / (end - SHOTS[i].from));
};

// ------------------------------------------------------------------ the scene
const Scene: React.FC<{frame: number; t: number; tl: TL; rintangan?: string}> = ({frame, t, tl, rintangan}) => {
  const tex = useMemo(makeTextures, []);
  // the bed's top, then a wider, lower shoulder: two flat steps read as a sloped bank without stretching the stones
  const beds = useMemo(() => [bedShape(false, S0, S1, G / 2 + 1.0), bedShape(true, 0, S1, G / 2 + 1.0),
    bedShape(false, S0, S1, G / 2 + 2.0), bedShape(true, 0, S1, G / 2 + 2.0)], []);
  const lay = useMemo(sleeperLayout, []);
  const trees = useMemo(treeLayout, []);
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.up.set(...(shot.up ?? [0, 1, 0]));
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.1; cam.far = 1500;
  cam.updateProjectionMatrix();

  const set = tl.setting(t), pulse = tl.moving(t) ? 1.5 + Math.sin(frame * 0.9) * 0.5 : 0.45;
  const swing = (s: number) => 1 - Math.min(Math.max(s / BLADE, 0), 1);
  // the left blade belongs to the branch and closes on the left stock rail; the right one belongs to the straight road
  const left = (s: number) => -G / 2 + 0.09 + GAP * (1 - set) * swing(s);
  const right = (s: number) => G / 2 - 0.09 - GAP * set * swing(s);
  const S = shot.shadow, focus = shot.at;

  return (
    <>
      <Environment />
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 80, 520]} />
      <hemisphereLight args={['#cfe2ff', '#4f4636', 0.6]} />
      <directionalLight position={[focus[0] - 40, 38, focus[2] + 28]} target-position={focus} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={200} shadow-bias={-0.0002} shadow-normalBias={0.02} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow><planeGeometry args={[1200, 1200]} /><meshStandardMaterial map={tex.grass} roughness={1} /></mesh>
      <Trees layout={trees} views={views} />
      <Pemandangan frame={frame} seed={6 + tl.seed} views={views} />
      {beds.map((g, i) => (
        <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i < 2 ? 0.1 + i * 0.004 : -0.02 + i * 0.002, 0]} receiveShadow>
          <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={1} />
        </mesh>
      ))}
      <Many at={lay.sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.9} /></Many>
      <Many at={lay.clips}><boxGeometry args={[0.34, 0.03, 0.2]} /><meshStandardMaterial color="#2a2b2d" metalness={0.6} roughness={0.6} /></Many>
      {/* stock rails: the left runs straight through, the right bends onto the branch */}
      <Rail curved={false} o={() => -G / 2} s1={S0} s2={S1} />
      <Rail curved={false} o={() => G / 2} s1={S0} s2={0} />
      <Rail curved o={() => G / 2} s1={0} s2={S1} />
      {/* behind the heels each road's inner rail runs on to the frog, leaves a flangeway gap, and carries on */}
      <Rail curved={false} o={() => G / 2} s1={BLADE} s2={FROG - 0.15} />
      <Rail curved o={() => -G / 2} s1={BLADE} s2={FROG - 0.15} />
      <Rail curved={false} o={() => G / 2} s1={FROG + 0.7} s2={S1} />
      <Rail curved o={() => -G / 2} s1={FROG + 0.7} s2={S1} />
      {/* check rails opposite the frog hold the far wheel's flange */}
      <Rail curved={false} o={() => -G / 2 + 0.11} s1={FROG - 1.8} s2={FROG + 2.2} />
      <Rail curved o={() => G / 2 - 0.11} s1={FROG - 1.8} s2={FROG + 2.2} />
      {/* the moving part: two blades on tie bars */}
      <Rail curved o={left} s1={0} s2={BLADE} glow={pulse} step={0.35} />
      <Rail curved={false} o={right} s1={0} s2={BLADE} glow={pulse} step={0.35} />
      {[0.3, 1.8].map((s) => {
        const l = off(along(true, s), left(s))[0], r = right(s);
        return <mesh key={s} position={[(l + r) / 2, TOP + 0.02, Z0 - s]} castShadow><boxGeometry args={[r - l, 0.04, 0.07]} /><meshStandardMaterial color="#2c2e31" metalness={0.6} roughness={0.5} /></mesh>;
      })}
      <LeverStand u={tl.lever(t)} set={set} glow={pulse} left={left} woodTex={tex.wood} />
      <PersonReal pose="menarik" u={tl.lever(t)} frame={frame} position={[LX - 0.38 - 0.3 * tl.lever(t), 0, LZ]} rotationY={Math.PI / 2} />
      <Train path={road(!shot.nose)} front={shot.nose ? shot.nose(t) : tl.nose(t)} frame={frame} xray={shot.xray} />
      <Truck frame={frame} jenis={rintangan} />
    </>
  );
};

export const Wesel: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const {LEVER_AT, BLADES_AT, BLADES_FOR} = tl;
  const {width, height, fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} rintangan={naskah.rintangan} />
      </ThreeCanvas>
      <Audio src={staticFile(naskah.voice)} />
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.55} /></Sequence>
      {/* the lever going over, the blades sliding, the lock */}
      <Sequence from={Math.round(LEVER_AT * fps)}><Audio src={staticFile('sfx/metal.wav')} volume={0.25} /></Sequence>
      <Sequence from={Math.round(BLADES_AT * fps)} durationInFrames={Math.round(BLADES_FOR * fps)}><Audio src={staticFile('sfx/machine.wav')} volume={0.18} /></Sequence>
      <Sequence from={Math.round((BLADES_AT + BLADES_FOR) * fps)}><Audio src={staticFile('sfx/slam.wav')} volume={0.3} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
