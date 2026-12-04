import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Coach, Lead, RAIL_Y, SPEC, WHEEL_R} from '../worlds/rel/trains';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Rod, Sky, TOP, Trees, bedShape, captionLines, makeTextures, viewsOf} from './dunia';

// Mechanism 8, the KRL door interlock: why a commuter train will not move while one door is still open a finger's width.
// Beats (motion on each line's key word): 1 the KRL brakes into the platform, a door closes onto a box bag and stops
// short, its red side lamp blinking; 2 on the dark stage the door engine: an air cylinder pushes a rack, the pinion turns
// and both leaves slide to the middle; 3 the leaves meet, the latch drops and presses a small switch, click, green;
// 4 back at the platform: every door's switch on one glowing chain to the cab, broken at the open door, until the bag
// is lifted out and the door locks; 5 the cab's pilot lamp lights, the lever goes forward, the train leaves - and the
// last second is the hook's first, a KRL braking into the next platform (loop).
// The world: a straight line through a station platform; the stage holds one door with its engine, and a driver's desk.

const S0 = -360, S1 = 220;
const path: Path = (s) => ({x: 0, z: -s, yaw: 0});
const KRL = SPEC.krl;
const UNITS = 6, UL = KRL.carL + 0.8;      // six cars, 20 m each plus the gap
const STOP = 60;                            // the nose's s when the train stands at the platform
const HERO_D = -6;                          // the held door: the rear door of the leading car
const heroS = (front: number) => front - 10 + HERO_D;
const TSTOP = 1.8, V0 = 24, ACC = V0 / TSTOP;  // the hook: braking from 24 m/s to a stand in 1.8 s
const GAP_O = 0.06;                         // how far open the held door stays (each leaf travels 0.6 m when open)
const ADEP = 7;                             // drawn departure acceleration
const STAGE: V3 = [3000, 0, 0], CAB: V3 = [3000, 0, 260];
const PLAT_Y = 1.75;                        // platform top

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const openA = TSTOP + 0.02, closeA = Math.max(key(0) + 0.4, openA + 0.6);
  // the hook's train: constant speed before t = 0 (the loop's last second), braking to a stand at TSTOP
  const hookFront = (t: number) => t < 0 ? STOP - 0.5 * ACC * TSTOP * TSTOP + V0 * t : t < TSTOP ? STOP - 0.5 * ACC * (TSTOP - t) ** 2 : STOP;
  const hookDoor = (t: number) => {
    if (t < openA) return 0;
    const c = ramp(t, closeA, 0.45), dt = t - closeA - 0.9;
    const retry = dt > 0 ? 0.08 * Math.max(0, Math.sin(dt * Math.PI * 2 / 1.0)) ** 2 : 0;  // it keeps trying to re-close
    return ramp(t, openA, 0.3) * (1 - (1 - GAP_O) * c) + retry;
  };
  const k3 = key(3), k4 = key(4);
  const click4 = k3 + 1.6;
  return {at, key, length: n.length, seed: n.seed ?? 0, hookFront, hookDoor,
    hookBag: (t: number) => ramp(t, openA + 0.2, 0.3),
    blink: (t: number) => t > closeA + 0.45 && Math.floor(t * 5) % 2 === 0,
    // the stage door: open, the cylinder drives it nearly shut on key 1, the last centimetres and the latch on key 2
    drive: (t: number) => ramp(t, key(1) - 0.1, 1.6),
    rapat: (t: number) => ramp(t, key(2) - 0.6, 0.45),
    latch: (t: number) => ramp(t, key(2) - 0.1, 0.18),
    led: (t: number) => ramp(t, key(2) + 0.08, 0.1),
    klik: key(2) + 0.1,
    // the chain: light runs from the tail door forward, stops at the open door, the bag goes, the door locks, on to the cab
    prog: (t: number) => 15 * ramp(t, k3 - 0.1, 1.0) + 3 * ramp(t, click4, 0.5),
    lift: (t: number) => ramp(t, k3 + 0.95, 0.35),
    shut: (t: number) => ramp(t, k3 + 1.25, 0.35),
    click4,
    cabLit: (t: number) => ramp(t, click4 + 0.45, 0.2),
    pilot: (t: number) => ramp(t, k4 - 0.1, 0.25),
    lever: (t: number) => ramp(t, k4 + 0.3, 0.45),
    goFront: (t: number) => STOP + 0.5 * ADEP * Math.max(t - (k4 + 0.6), 0) ** 2};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the KRL with sliding doors
// Car-local frame (as trains.tsx draws a car): x along the car (+ forward), z + towards the platform.
const Leaf: React.FC<{x: number; sd: number; h?: number}> = ({x, sd, h = 2.3}) => (
  <group position={[x, 0, 0]}>
    <mesh castShadow><boxGeometry args={[0.65, h, 0.025]} /><meshStandardMaterial color="#c3c8ce" metalness={0.75} roughness={0.32} /></mesh>
    <mesh position={[0, h * 0.2, 0.014]}><boxGeometry args={[0.44, h * 0.37, 0.008]} /><meshStandardMaterial color="#1a2633" metalness={0.4} roughness={0.08} /></mesh>
    <mesh position={[0, h * 0.2, 0.012]}><boxGeometry args={[0.5, h * 0.42, 0.006]} /><meshStandardMaterial color="#7d848c" metalness={0.6} roughness={0.4} /></mesh>
    <mesh position={[-sd * 0.31, 0, 0.006]}><boxGeometry args={[0.04, h, 0.04]} /><meshStandardMaterial color="#141414" roughness={0.8} /></mesh>
  </group>
);
const Door: React.FC<{d: number; o: number}> = ({d, o}) => (
  <group position={[d, 2.95, 0]}>
    <mesh position={[0, 0, 1.536]}><boxGeometry args={[1.3, 2.4, 0.01]} /><meshStandardMaterial color="#26282c" emissive="#ffdca0" emissiveIntensity={0.05} /></mesh>
    <group position={[0, -0.03, 1.553]}>{[-1, 1].map((sd) => <Leaf key={sd} sd={sd} x={sd * (0.325 + 0.6 * o)} />)}</group>
  </group>
);
// the box bag left in the doorway: a stiff brown case with a handle, sliding out from inside the car
const Bag: React.FC = () => (
  <group>
    <mesh castShadow><boxGeometry args={[0.07, 0.44, 0.5]} /><meshStandardMaterial color="#9c5a24" roughness={0.6} /></mesh>
    <mesh position={[0, 0.02, 0]}><boxGeometry args={[0.075, 0.04, 0.505]} /><meshStandardMaterial color="#5a3212" roughness={0.6} /></mesh>
    <mesh position={[0, 0.27, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.08, 0.015, 8, 16, Math.PI]} /><meshStandardMaterial color="#2a1a0c" roughness={0.6} /></mesh>
    {[-0.12, 0.12].map((z) => <mesh key={z} position={[0, 0.12, z]}><boxGeometry args={[0.08, 0.05, 0.04]} /><meshStandardMaterial color="#d9b25a" metalness={0.8} roughness={0.3} /></mesh>)}
  </group>
);

type Hero = {o: number; bag: number; lift: number; blink: boolean};
const KrlTrain: React.FC<{front: number; frame: number; hero: Hero}> = ({front, frame, hero}) => (
  <>
    {Array.from({length: UNITS}, (_, i) => {
      const uc = front - 10 - i * UL, spin = front / WHEEL_R;
      return (
        <group key={i} position={[0, TOP + 0.146 - RAIL_Y, -uc]} rotation={[0, Math.PI / 2, 0]}>
          {i === 0 ? <Lead s={KRL} front={10} spin={spin} lit frame={frame} roll={0} />
            : i === UNITS - 1 ? <group rotation={[0, Math.PI, 0]}><Lead s={KRL} front={10} spin={spin} lit={false} frame={frame} roll={0} /></group>
              : <Coach s={KRL} x={0} spin={spin} lit pan={i === 2 || i === 3} frame={frame} roll={0} />}
          {[-6, 0, 6].map((d) => <Door key={d} d={d} o={i === 0 && d === HERO_D ? hero.o : 0} />)}
          {i === 0 && (
            <>
              {hero.bag > 0 && hero.lift < 1 && (
                <group position={[HERO_D, 1.75 + 0.22 + hero.lift * 1.1, 1.15 + 0.47 * hero.bag]} scale={1 - hero.lift * 0.6}><Bag /></group>
              )}
              {/* the red side lamp beside the door: lit while a door on this car is not closed */}
              <mesh position={[HERO_D + 0.95, 4.32, 1.56]}><boxGeometry args={[0.24, 0.24, 0.06]} /><meshStandardMaterial color="#30343a" metalness={0.5} roughness={0.4} /></mesh>
              <mesh position={[HERO_D + 0.95, 4.32, 1.6]}><sphereGeometry args={[0.09, 14, 10]} /><meshBasicMaterial color={hero.blink ? '#ff2a1a' : '#4a1410'} toneMapped={false} /></mesh>
              {hero.blink && <mesh position={[HERO_D + 0.95, 4.32, 1.62]}><sphereGeometry args={[0.24, 14, 10]} /><meshBasicMaterial color="#ff3a20" transparent opacity={0.35} depthWrite={false} toneMapped={false} /></mesh>}
            </>
          )}
        </group>
      );
    })}
  </>
);

// a lit stretch of the loop's cable: a bright core in a soft sleeve, readable in daylight from far away
const Glow: React.FC<{a: V3; b: V3; r: number}> = ({a, b, r}) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  if (len < 1e-3) return null;
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <group position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q}>
      <mesh><cylinderGeometry args={[r, r, len, 10]} /><meshBasicMaterial color="#7af0ff" toneMapped={false} /></mesh>
      <mesh><cylinderGeometry args={[r * 2.4, r * 2.4, len, 10]} /><meshBasicMaterial color="#2fd2ff" transparent opacity={0.3} depthWrite={false} toneMapped={false} /></mesh>
    </group>
  );
};

// the safety loop drawn over the train: a lamp on every door (green when shut and locked), a cable door to door from the
// tail to the cab, lit as far as the chain is unbroken, and the cab's pilot lamp on the roof of the leading car
const Chain: React.FC<{front: number; prog: number; heroShut: boolean; cab: number; frame: number}> = ({front, prog, heroShut, cab, frame}) => {
  const doors: number[] = [];
  for (let i = 0; i < UNITS; i++) for (const d of [-6, 0, 6]) doors.push(front - 10 - i * UL + d);
  doors.sort((a, b) => a - b);
  const pts: V3[] = [...doors.map((s): V3 => [1.66, 4.52, -s]), [1.0, 5.45, -(front - 1.0)]];
  const hs = heroS(front);
  return (
    <>
      {pts.slice(1).map((b, k) => {
        const a = pts[k], f = Math.min(Math.max(prog - k, 0), 1);
        return (
          <group key={k}>
            <Rod a={a} b={b} r={0.04} c="#1d4352" />
            {f > 0 && <Glow a={a} b={[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]} r={0.13} />}
          </group>
        );
      })}
      {doors.map((s) => {
        const open = Math.abs(s - hs) < 0.1 && !heroShut;
        const on = open ? Math.floor(frame / 6) % 2 === 0 : true;
        return (
          <group key={s} position={[1.68, 4.52, -s]}>
            <mesh><sphereGeometry args={[0.17, 14, 10]} /><meshBasicMaterial color={open ? (on ? '#ff3020' : '#5a1510') : '#3dff8a'} toneMapped={false} /></mesh>
            {open && on && <mesh><sphereGeometry args={[0.5, 14, 10]} /><meshBasicMaterial color="#ff3020" transparent opacity={0.3} depthWrite={false} toneMapped={false} /></mesh>}
          </group>
        );
      })}
      <group position={pts[pts.length - 1]}>
        <mesh><boxGeometry args={[0.8, 0.8, 0.8]} /><meshStandardMaterial color={cab > 0.5 ? '#3dff8a' : '#5b6066'} emissive="#22ff77" emissiveIntensity={cab * 2.2} roughness={0.4} /></mesh>
        <mesh position={[0, -0.55, 0]}><cylinderGeometry args={[0.08, 0.08, 0.4, 8]} /><meshStandardMaterial color="#444" /></mesh>
        {cab > 0 && <mesh><sphereGeometry args={[0.9 + 0.5 * cab, 16, 12]} /><meshBasicMaterial color="#3dff8a" transparent opacity={0.28 * cab} depthWrite={false} toneMapped={false} /></mesh>}
      </group>
    </>
  );
};

// ------------------------------------------------------------------ the station
const Station: React.FC = () => {
  const sign = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#1d4e89'; g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#ffffff'; g.font = 'bold 64px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('PERON 1', 256, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const pillars = useMemo(() => Array.from({length: 9}, (_, k) => -36 + k * 10.5), []);
  return (
    <>
      <mesh position={[4.9, PLAT_Y / 2, -2]} castShadow receiveShadow><boxGeometry args={[6.3, PLAT_Y, 146]} /><meshStandardMaterial color="#a9a59c" roughness={0.9} /></mesh>
      <mesh position={[1.86, PLAT_Y + 0.006, -2]} receiveShadow><boxGeometry args={[0.18, 0.012, 146]} /><meshStandardMaterial color="#efefe8" roughness={0.8} /></mesh>
      <mesh position={[2.35, PLAT_Y + 0.006, -2]} receiveShadow><boxGeometry args={[0.32, 0.012, 146]} /><meshStandardMaterial color="#f2c21b" roughness={0.7} /></mesh>
      {pillars.map((z) => <mesh key={z} position={[6.6, PLAT_Y + 1.85, z]} castShadow><boxGeometry args={[0.3, 3.7, 0.3]} /><meshStandardMaterial color="#5f6873" metalness={0.4} roughness={0.5} /></mesh>)}
      <mesh position={[6.1, PLAT_Y + 3.75, 6]} castShadow><boxGeometry args={[3.8, 0.12, 90]} /><meshStandardMaterial color="#8b939c" metalness={0.3} roughness={0.6} /></mesh>
      <group position={[4.4, PLAT_Y + 3.1, -30]}>
        <mesh><boxGeometry args={[0.06, 0.55, 2.2]} /><meshStandardMaterial color="#1d4e89" /></mesh>
        <mesh position={[-0.035, 0, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[2.2, 0.55]} /><meshBasicMaterial map={sign} /></mesh>
        {[-0.8, 0.8].map((z) => <mesh key={z} position={[0, 0.5, z]}><boxGeometry args={[0.03, 0.5, 0.03]} /><meshStandardMaterial color="#444" /></mesh>)}
      </group>
      {[-20, 12, 34].map((z) => (
        <group key={z} position={[6.0, PLAT_Y, z]}>
          <mesh position={[0, 0.45, 0]} castShadow><boxGeometry args={[0.45, 0.06, 1.8]} /><meshStandardMaterial color="#c8762a" roughness={0.6} /></mesh>
          {[-0.7, 0.7].map((dz) => <mesh key={dz} position={[0, 0.22, dz]}><boxGeometry args={[0.4, 0.44, 0.06]} /><meshStandardMaterial color="#555" metalness={0.5} /></mesh>)}
        </group>
      ))}
    </>
  );
};

// ------------------------------------------------------------------ the explainer: one double door and its air engine
// Stage frame: the doorway in the x-y plane facing +z, sill at y = 0, the door engine in a glass housing above it.
// The engine: a double-acting air cylinder on the left drives a rack fixed to the left leaf; that rack turns a pinion
// whose other side drives a second rack fixed to the right leaf, so both leaves meet in the middle. When they meet, a
// latch drops behind a pin on the left leaf and presses the plunger of a small limit switch: the door is locked.
const PIN_Y = 2.33, PR = 0.12;
const Pinion: React.FC<{a: number; glow: number}> = ({a, glow}) => (
  <group position={[0, PIN_Y, 0.05]} rotation={[0, 0, a]}>
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[PR - 0.015, PR - 0.015, 0.22, 24]} /><meshStandardMaterial color="#d08a2a" metalness={0.7} roughness={0.3} emissive="#ff8a20" emissiveIntensity={glow * 0.9} /></mesh>
    {Array.from({length: 14}, (_, k) => (
      <mesh key={k} position={[Math.cos(k * Math.PI / 7) * PR, Math.sin(k * Math.PI / 7) * PR, 0]} rotation={[0, 0, k * Math.PI / 7]}>
        <boxGeometry args={[0.04, 0.035, 0.22]} /><meshStandardMaterial color="#d08a2a" metalness={0.7} roughness={0.3} emissive="#ff8a20" emissiveIntensity={glow * 0.9} />
      </mesh>
    ))}
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 0.3, 10]} /><meshStandardMaterial color="#888" metalness={0.8} roughness={0.3} /></mesh>
  </group>
);
// a rack from x1 to x2 at height y, teeth on its top (up = 1) or bottom (up = -1)
const Rack: React.FC<{x1: number; x2: number; y: number; z: number; up: number; glow: number}> = ({x1, x2, y, z, up, glow}) => {
  const n = Math.floor((x2 - x1) / 0.06);
  const mat = <meshStandardMaterial color={glow > 0.5 ? '#ffc070' : '#b8bcc2'} metalness={0.75} roughness={0.3} emissive="#ff8a20" emissiveIntensity={glow * 0.8} />;
  return (
    <group position={[0, y, z]}>
      <mesh position={[(x1 + x2) / 2, 0, 0]}><boxGeometry args={[x2 - x1, 0.06, 0.08]} />{mat}</mesh>
      {Array.from({length: n}, (_, k) => <mesh key={k} position={[x1 + 0.03 + k * 0.06, up * 0.045, 0]}><boxGeometry args={[0.03, 0.03, 0.08]} />{mat}</mesh>)}
    </group>
  );
};

const DoorStage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const o = 1 - 0.88 * tl.drive(t) - 0.12 * tl.rapat(t);
  const L = -(0.325 + 0.6 * o), R = 0.325 + 0.6 * o;           // leaf centres
  const travel = 0.6 * (1 - o);
  const air = tl.drive(t) > 0 ? 1 - 0.75 * ramp(t, tl.at(2) - 0.1, 0.3) : ramp(t, tl.at(1) - 0.1, 0.4) * 0.3;  // the cylinder and racks lit on beat 2
  const latch = tl.latch(t), led = tl.led(t), lock = Math.max(latch, ramp(t, tl.key(2) - 0.4, 0.3) * 0.25);
  const upY = PIN_Y + PR + 0.03, loY = PIN_Y - PR - 0.03;     // the racks' centre lines
  const rodEnd = L - 0.1, cylR = -1.2;
  const pulse = air * (0.75 + 0.25 * Math.sin(t * 18));
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[40, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.13, 0]} receiveShadow><circleGeometry args={[10, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
      <gridHelper args={[20, 40, '#24435f', '#1c3449']} position={[0, -0.12, 0]} />
      {/* the car floor and sill */}
      <mesh position={[-0.15, -0.06, -0.4]} receiveShadow><boxGeometry args={[4.4, 0.12, 1.2]} /><meshStandardMaterial color="#5a5f66" roughness={0.8} /></mesh>
      <mesh position={[0, 0.012, 0.06]}><boxGeometry args={[1.4, 0.025, 0.14]} /><meshStandardMaterial color="#d2d6da" metalness={0.8} roughness={0.3} /></mesh>
      {/* the car wall either side of the doorway: white panels with the red band, a dark rubber frame round the opening */}
      {[[-1.4, 1.5], [1.15, 1.0]].map(([x, w]) => (
        <group key={x} position={[x, 0, -0.03]}>
          <mesh position={[0, 1.0, 0]} receiveShadow><boxGeometry args={[w, 2.0, 0.04]} /><meshStandardMaterial color="#e9ebe7" roughness={0.5} /></mesh>
          <mesh position={[0, 1.05, 0.022]}><boxGeometry args={[w, 0.22, 0.01]} /><meshStandardMaterial color="#d4202a" roughness={0.5} /></mesh>
        </group>
      ))}
      {[-0.67, 0.67].map((x) => <mesh key={x} position={[x, 1.0, 0.0]}><boxGeometry args={[0.04, 2.0, 0.06]} /><meshStandardMaterial color="#1c1c1c" roughness={0.8} /></mesh>)}
      <mesh position={[0, -0.0, -0.08]}><boxGeometry args={[1.3, 0.02, 0.04]} /><meshStandardMaterial color="#1c1c1c" /></mesh>
      {/* the leaves on their hangers, rollers on the hanger rail */}
      <group position={[0, 0.97, 0.06]}>{[[L, -1], [R, 1]].map(([x, sd]) => <Leaf key={sd} x={x} sd={sd} h={1.92} />)}</group>
      <mesh position={[-0.2, 2.05, 0.1]}><boxGeometry args={[3.2, 0.05, 0.05]} /><meshStandardMaterial color="#6d737a" metalness={0.7} roughness={0.35} /></mesh>
      {[L, R].map((x) => (
        <group key={x} position={[x, 1.98, 0.1]}>
          <mesh><boxGeometry args={[0.5, 0.1, 0.03]} /><meshStandardMaterial color="#545a61" metalness={0.6} roughness={0.4} /></mesh>
          {[-0.17, 0.17].map((dx) => <mesh key={dx} position={[dx, 0.1, 0.02]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.045, 0.045, 0.04, 16]} /><meshStandardMaterial color="#222" roughness={0.6} /></mesh>)}
        </group>
      ))}
      {/* the brackets tying each leaf to its rack */}
      <mesh position={[L - 0.05, (1.98 + upY) / 2, -0.03]}><boxGeometry args={[0.05, upY - 1.98, 0.04]} /><meshStandardMaterial color="#545a61" metalness={0.6} roughness={0.4} /></mesh>
      <mesh position={[R + 0.05, (1.98 + loY) / 2, 0.13]}><boxGeometry args={[0.05, loY - 1.98, 0.04]} /><meshStandardMaterial color="#545a61" metalness={0.6} roughness={0.4} /></mesh>
      {/* rack and pinion */}
      <Rack x1={L - 0.1} x2={L + 1.0} y={upY} z={-0.03} up={-1} glow={air} />
      <Rack x1={R - 1.0} x2={R + 0.1} y={loY} z={0.13} up={1} glow={air} />
      <Pinion a={-travel / PR} glow={air} />
      {/* the air cylinder: barrel, end caps, tie rods, the piston rod pushing the upper rack; hose to the magnet valve */}
      <group position={[cylR - 0.42, upY, -0.03]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.11, 0.11, 0.8, 24]} />
          <meshStandardMaterial color={air > 0.5 ? '#9be9ff' : '#7f9fb5'} metalness={0.6} roughness={0.3} emissive="#2fd2ff" emissiveIntensity={pulse * 1.6} /></mesh>
        {[-0.42, 0.42].map((x) => <mesh key={x} position={[x, 0, 0]}><boxGeometry args={[0.06, 0.28, 0.28]} /><meshStandardMaterial color="#3b4047" metalness={0.6} roughness={0.4} /></mesh>)}
        {[[0.11, 0.11], [0.11, -0.11], [-0.11, 0.11], [-0.11, -0.11]].map(([y, z]) => <mesh key={`${y}${z}`} position={[0, y, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.012, 0.012, 0.86, 6]} /><meshStandardMaterial color="#9aa0a6" metalness={0.8} roughness={0.3} /></mesh>)}
      </group>
      <Rod a={[cylR, upY, -0.03]} b={[rodEnd, upY, -0.03]} r={0.032} c="#e6e9ec" glow={air} />
      <mesh position={[rodEnd, upY, -0.03]}><boxGeometry args={[0.07, 0.1, 0.1]} /><meshStandardMaterial color="#3b4047" metalness={0.6} /></mesh>
      <Rod a={[cylR - 0.75, upY + 0.13, -0.03]} b={[cylR - 0.75, upY + 0.36, -0.03]} r={0.025} c="#2a2a2a" glow={pulse} />
      <Rod a={[cylR - 0.75, upY + 0.36, -0.03]} b={[cylR - 0.3, upY + 0.36, -0.03]} r={0.025} c="#2a2a2a" glow={pulse} />
      <mesh position={[cylR - 0.2, upY + 0.36, -0.03]}><boxGeometry args={[0.2, 0.14, 0.14]} /><meshStandardMaterial color="#2c5a8a" metalness={0.4} roughness={0.4} /></mesh>
      {/* the lock: a pin on the left leaf's hanger, the latch that drops behind it, the limit switch it presses */}
      <mesh position={[L + 0.38, 2.04, 0.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.022, 0.022, 0.2, 10]} /><meshStandardMaterial color="#d8dce0" metalness={0.8} roughness={0.25} /></mesh>
      <mesh position={[L + 0.3, 2.0, 0.12]}><boxGeometry args={[0.2, 0.04, 0.04]} /><meshStandardMaterial color="#545a61" metalness={0.6} /></mesh>
      <group position={[0.35, 2.12, 0.27]} rotation={[0, 0, -0.52 * (1 - latch)]}>
        <mesh position={[-0.17, 0, 0]}><boxGeometry args={[0.36, 0.06, 0.05]} /><meshStandardMaterial color={lock > 0.5 ? '#6bff9e' : '#9aa0a6'} metalness={0.5} roughness={0.35} emissive="#22ff77" emissiveIntensity={lock * 1.6} /></mesh>
        <mesh position={[-0.335, -0.06, 0]}><boxGeometry args={[0.03, 0.12, 0.04]} /><meshStandardMaterial color={lock > 0.5 ? '#6bff9e' : '#9aa0a6'} metalness={0.5} roughness={0.35} emissive="#22ff77" emissiveIntensity={lock * 1.6} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.035, 0.08, 14]} /><meshStandardMaterial color="#3b4047" metalness={0.7} /></mesh>
      </group>
      <group position={[0.17, 1.98, 0.27]}>
        <mesh><boxGeometry args={[0.14, 0.12, 0.1]} /><meshStandardMaterial color="#2f3c4a" roughness={0.5} /></mesh>
        <mesh position={[0, 0.085 - 0.014 * latch, 0]}><cylinderGeometry args={[0.02, 0.02, 0.05, 12]} /><meshStandardMaterial color={lock > 0.5 ? '#6bff9e' : '#cfd3d6'} emissive="#22ff77" emissiveIntensity={lock * 1.4} metalness={0.6} /></mesh>
        <mesh position={[-0.035, 0.01, 0.055]}><sphereGeometry args={[0.025, 12, 8]} /><meshBasicMaterial color={led > 0.5 ? '#3dff8a' : '#1d3a26'} toneMapped={false} /></mesh>
        {led > 0 && <mesh position={[-0.035, 0.01, 0.06]}><sphereGeometry args={[0.05, 12, 8]} /><meshBasicMaterial color="#3dff8a" transparent opacity={0.25 * led} depthWrite={false} toneMapped={false} /></mesh>}
      </group>
      {/* the switch's wire: the start of the safety loop, lit once the switch is closed */}
      <Rod a={[0.24, 1.98, 0.27]} b={[1.55, 1.98, 0.27]} r={0.014} c="#244a58" glow={led} />
      {/* the glass housing of the door engine */}
      <mesh position={[-0.35, 2.36, 0.05]}><boxGeometry args={[3.5, 0.78, 0.5]} /><meshStandardMaterial color="#cfe3f2" transparent opacity={0.08} depthWrite={false} /></mesh>
      <lineSegments position={[-0.35, 2.36, 0.05]}><edgesGeometry args={[new THREE.BoxGeometry(3.5, 0.78, 0.5)]} /><lineBasicMaterial color="#6fb6e8" /></lineSegments>
      <pointLight position={[1.8, 3.2, 3]} intensity={18} distance={12} color="#fff4e6" />
      <pointLight position={[-2.2, 1.0, 2.5]} intensity={8} distance={10} color="#7fb6ff" />
    </group>
  );
};

// ------------------------------------------------------------------ the driver's desk: pilot lamp, speedometer, lever
const CabStage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const lamp = tl.pilot(t), lever = tl.lever(t), v = Math.max(t - (tl.key(4) + 0.6), 0);
  return (
    <group position={CAB}>
      <mesh><sphereGeometry args={[40, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      {/* windscreen ahead: the dark frame and the view of the platform lights */}
      <mesh position={[0, 1.75, -0.9]}><boxGeometry args={[2.4, 1.2, 0.04]} /><meshStandardMaterial color="#1b3550" emissive="#2a5a88" emissiveIntensity={0.35} roughness={0.5} /></mesh>
      <mesh position={[0, 1.75, -0.92]}><boxGeometry args={[2.6, 1.4, 0.03]} /><meshStandardMaterial color="#20252b" /></mesh>
      {/* the desk */}
      <mesh position={[0, 0.5, -0.35]}><boxGeometry args={[2.0, 1.0, 0.8]} /><meshStandardMaterial color="#5b636c" roughness={0.6} /></mesh>
      <mesh position={[0, 1.08, -0.3]} rotation={[0.35, 0, 0]}><boxGeometry args={[2.0, 0.06, 0.8]} /><meshStandardMaterial color="#3a4048" roughness={0.6} /></mesh>
      <group position={[0, 1.13, -0.3]} rotation={[0.35, 0, 0]}>
        {/* the door pilot lamp: a chrome bezel, the green lens, its plate */}
        <group position={[-0.25, 0.02, -0.12]}>
          <mesh><cylinderGeometry args={[0.1, 0.1, 0.04, 24]} /><meshStandardMaterial color="#c9ced4" metalness={0.9} roughness={0.2} /></mesh>
          <mesh position={[0, 0.03, 0]}><sphereGeometry args={[0.075, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshBasicMaterial color={lamp > 0.5 ? '#3dff8a' : '#2a3a2e'} toneMapped={false} /></mesh>
          {lamp > 0 && <mesh position={[0, 0.05, 0]}><sphereGeometry args={[0.22 * lamp, 16, 12]} /><meshBasicMaterial color="#3dff8a" transparent opacity={0.35} depthWrite={false} toneMapped={false} /></mesh>}
          <mesh position={[0, 0.0, 0.17]}><boxGeometry args={[0.26, 0.01, 0.07]} /><meshStandardMaterial color="#e8e8e0" /></mesh>
        </group>
        {[[-0.1, '#ffb020'], [0.05, '#ffffff'], [0.2, '#ff3020']].map(([x, c]) => (
          <mesh key={x as number} position={[x as number, 0.03, -0.12]}><sphereGeometry args={[0.035, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color={c as string} roughness={0.3} emissive={c as string} emissiveIntensity={0.08} /></mesh>
        ))}
        {/* the speedometer */}
        <group position={[0.15, 0.03, 0.15]}>
          <mesh><cylinderGeometry args={[0.15, 0.15, 0.03, 32]} /><meshStandardMaterial color="#f2f2ec" roughness={0.5} /></mesh>
          {Array.from({length: 9}, (_, k) => <mesh key={k} position={[Math.cos(Math.PI * 1.25 - k * Math.PI * 0.19) * 0.12, 0.02, -Math.sin(Math.PI * 1.25 - k * Math.PI * 0.19) * 0.12]}><boxGeometry args={[0.012, 0.01, 0.012]} /><meshStandardMaterial color="#111" /></mesh>)}
          <group position={[0, 0.025, 0]} rotation={[0, Math.PI * 0.75 - Math.min(v * 0.8, 1.2), 0]}>
            <mesh position={[0.05, 0, 0]}><boxGeometry args={[0.11, 0.008, 0.01]} /><meshStandardMaterial color="#d4202a" /></mesh>
            <mesh><boxGeometry args={[0.02, 0.01, 0.02]} /><meshStandardMaterial color="#111" /></mesh>
          </group>
          <mesh position={[0, 0.0, 0]}><torusGeometry args={[0.15, 0.012, 8, 32]} /><meshStandardMaterial color="#c9ced4" metalness={0.9} roughness={0.2} /></mesh>
        </group>
      </group>
      {/* the master controller: a drum on the desk, its handle swung forward on the power notch */}
      <group position={[0.5, 1.2, -0.2]}>
        <mesh><cylinderGeometry args={[0.13, 0.15, 0.16, 24]} /><meshStandardMaterial color="#2a2e33" metalness={0.5} roughness={0.4} /></mesh>
        <group position={[0, 0.08, 0]} rotation={[0.55 - 1.15 * lever, 0, 0]}>
          <mesh position={[0, 0.17, 0]}><boxGeometry args={[0.045, 0.34, 0.045]} /><meshStandardMaterial color="#c9ced4" metalness={0.8} roughness={0.25} emissive="#ff8a20" emissiveIntensity={lever > 0 && lever < 1 ? 0.8 : lever * 0.4} /></mesh>
          <mesh position={[0, 0.36, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 0.24, 16]} /><meshStandardMaterial color="#1a1a1a" roughness={0.6} emissive="#ff8a20" emissiveIntensity={lever * 0.5} /></mesh>
        </group>
      </group>
      <pointLight position={[0.6, 2.4, 1.2]} intensity={10} distance={8} color="#fff4e6" />
      <pointLight position={[-1.2, 1.6, 0.8]} intensity={4} distance={6} color="#7fb6ff" />
      {lamp > 0 && <pointLight position={[-0.25, 1.3, -0.3]} intensity={3 * lamp} distance={2} color="#3dff8a" />}
    </group>
  );
};

// ------------------------------------------------------- the world: a straight line through a station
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

type Mode = 'hook' | 'chain' | 'go';
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: 'pintu' | 'kabin'; mode?: Mode; tt?: number};
// the hook camera: low on the platform, ahead of the door, pushing in as the train brakes to a stand
const hookLook = (tl: TL, tt: number): Shot => {
  const u = smooth(Math.min(Math.max(tt / tl.at(1), 0), 1)), z = -heroS(STOP);
  return {cam: [4.9 - 1.0 * u, 2.55 + 0.25 * u, z - 9 + 3.6 * u], at: [1.5, 2.95, z + 0.3], fov: 42 - 6 * u, shadow: 40, mode: 'hook', tt};
};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  const cb = (v: V3): V3 => [CAB[0] + v[0], CAB[1] + v[1], CAB[2] + v[2]];
  const z = -heroS(STOP);
  const goFrom = Math.min(tl.key(4) + 1.0, tl.length - 2.0);
  return [
    // the hook: the KRL brakes in towards the low camera, the door closes on the bag and stops short
    {from: 0, look: (_u, t) => hookLook(tl, t)},
    // the stage: the whole door with its engine; the cylinder pushes, the pinion turns, the leaves meet
    {from: tl.at(1) - 0.1, look: (u) => ({cam: st([2.2 - 0.3 * u, 3.3, 8.4 - 0.6 * u]), at: st([-0.45, 1.55, 0]), fov: 50, shadow: 8, stage: 'pintu'})},
    // the stage, close: the latch drops, the switch is pressed, the green lamp
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([1.2 - 0.1 * u, 2.95, 3.5 - 0.3 * u]), at: st([0.0, 2.0, 0.15]), fov: 40, shadow: 6, stage: 'pintu'})},
    // the platform from above the nose, pulling back: the chain of door lamps, broken at the open door
    {from: tl.at(3) - 0.1, look: (u) => {
      const e = smooth(u);
      return {cam: [4.0 + 0.5 * e, 7.5 + 8.5 * e, z - 14 - 18 * e], at: [0.8 - 0.3 * e, 3.0 - 1.0 * e, z + 8 + 6 * e], fov: 46, shadow: 70, mode: 'chain'};
    }},
    // the cab: the pilot lamp lights, the lever goes forward
    {from: tl.at(4) - 0.1, look: (u) => ({cam: cb([0.55 - 0.1 * u, 2.15, 2.35 - 0.15 * u]), at: cb([0.15, 1.2, -0.3]), fov: 40, shadow: 6, stage: 'kabin'})},
    // the train pulls out of the platform
    {from: goFrom, look: (u) => ({cam: [6.5, 3.6, -96 + 2 * u], at: [0.5, 3.2, -56], fov: 38, shadow: 60, mode: 'go'})},
    // the loop: the hook's first second, a KRL braking into the next platform
    {from: tl.length - 1.0, look: (_u, t) => hookLook(tl, t - tl.length)},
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
  const views = useMemo(() => viewsOf((u) => {
    const s = shotAt(tl, u);
    return {cam: s.cam, at: s.at, stage: !!s.stage};
  }, tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.05; cam.far = 1500;
  cam.updateProjectionMatrix();
  const S = shot.shadow, focus = shot.at;
  // the train's state in this shot
  let front = STOP, hero: Hero = {o: 0, bag: 0, lift: 0, blink: false};
  if (shot.mode === 'hook') {
    const tt = shot.tt ?? t;
    front = tl.hookFront(tt);
    hero = {o: tl.hookDoor(tt), bag: tl.hookBag(tt), lift: 0, blink: tl.blink(tt)};
  } else if (shot.mode === 'chain') {
    const shut = tl.shut(t);
    hero = {o: (0.35 + 0.05 * Math.sin(t * 6)) * (1 - shut), bag: 1, lift: tl.lift(t), blink: shut < 1 && Math.floor(t * 5) % 2 === 0};
  } else if (shot.mode === 'go') front = tl.goFront(t);
  return (
    <>
      <Environment />
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 80, 620]} />
      <hemisphereLight args={['#cfe2ff', '#4f4636', 0.6]} />
      <directionalLight position={[focus[0] + 40, 38, focus[2] - 20]} target-position={focus} intensity={3.2} color="#fff1dc" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={260} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage === 'pintu' ? <DoorStage t={t} tl={tl} /> : shot.stage === 'kabin' ? <CabStage t={t} tl={tl} /> : (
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
          <Station />
          <KrlTrain front={front} frame={frame} hero={hero} />
          {shot.mode === 'chain' && <Chain front={front} prog={tl.prog(t)} heroShut={t >= tl.click4} cab={tl.cabLit(t)} frame={frame} />}
          {shot.mode === 'go' && <Chain front={front} prog={18} heroShut cab={1} frame={frame} />}
        </>
      )}
    </>
  );
};

export const PintuKrl: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const t = frame / fps;
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const klik = Math.round(tl.klik * fps), sf = (s: number) => Math.round(s * fps);
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} />
      </ThreeCanvas>
      {/* KLIK: the switch closing */}
      {frame >= klik && frame < klik + 32 && (
        <div style={{position: 'absolute', top: 260, width: '100%', textAlign: 'center', fontFamily: 'sans-serif', fontWeight: 900,
          fontSize: 150 * (1 + 0.25 * Math.max(0, 1 - (frame - klik) / 5)), color: '#5dff9a', letterSpacing: 6,
          WebkitTextStroke: '6px #062a14', paintOrder: 'stroke fill', textShadow: '0 0 30px rgba(61,255,138,.7)'}}>KLIK</div>
      )}
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.5} /></Sequence>
      <Sequence from={sf(TSTOP + 0.4)}><Audio src={staticFile('sfx/bell.wav')} volume={0.3} /></Sequence>
      <Sequence from={sf(tl.key(1) - 0.1)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.3} /></Sequence>
      <Sequence from={klik}><Audio src={staticFile('sfx/pop.wav')} volume={0.45} /></Sequence>
      <Sequence from={sf(tl.click4)}><Audio src={staticFile('sfx/pop.wav')} volume={0.35} /></Sequence>
      <Sequence from={sf(tl.key(4) + 0.3)}><Audio src={staticFile('sfx/machine.wav')} volume={0.35} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
