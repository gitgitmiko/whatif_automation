import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Rod, Sky, TOP, TRAIN, Train, Trees, bedShape, captionLines, makeTextures, viewsOf} from './dunia';

// Mechanism: the dead man's switch and the driver vigilance system. Beats (motion on each line's key word): 1 the
// driver's gloved hand lifts off the controller, a yellow lamp blinks, and outside the train starts braking by itself;
// 2 inside the handle a spring-loaded switch, held down, closes a contact (a green line to the control box); 3 let go
// (or not re-pressed), the spring pushes the contact open, the green line dies, the lamp and bell go and a ring counts
// down; 4 no answer: a valve dumps the brake pipe's air, the blue pressure line empties along the train and every brake
// cylinder presses its shoe on the wheel; 5 the train stands still on the straight, and back in the cab the hand returns
// to the handle and lifts again (the loop). The driver only looks away: no illness, no accident.
// Three places: the world (a straight line), the cab (far at -x), the dark explainer stage (far at +x).

const S0 = -360, S1 = 220;
const path: Path = (s) => ({x: 0, z: -s, yaw: 0});
const STAGE: V3 = [3000, 0, 0];
const CAB: V3 = [-3000, 0, 0];
const S_STOP = 40;      // where the train's nose comes to rest in the last shot
const V5 = 10;          // its speed as that shot opens (m/s)

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const OUT = key(0) + 0.35;                       // the hook cuts from the cab to the line outside
  const STOP = key(4) + 0.6, span = Math.max(STOP - at(4) + 0.1, 1);
  const LOOP = Math.min(key(4) + 1.5, n.length - 1.5);  // back to the cab for the loop
  return {at, key, length: n.length, seed: n.seed ?? 0, OUT, STOP, LOOP,
    // the hook's flash-forward train: rushing at the camera, already braking
    hookNose: (t: number) => { const d = Math.max(t - OUT, 0); return 36 + 18 * d - 2.4 * d * d; },
    nose: (t: number) => t >= STOP ? S_STOP : S_STOP - V5 * (STOP - t) ** 2 / (2 * span),
    lift: (t: number) => t < LOOP ? ramp(t, 0.5, 0.9) : (1 - ramp(t, LOOP, 0.5)) + 0.55 * ramp(t, n.length - 0.8, 0.7),
    tekan: (t: number) => ramp(t, key(1) - 0.1, 0.5) * (1 - ramp(t, key(2) - 0.1, 0.45)),  // the switch held down, then let go
    alarm: (t: number) => ramp(t, key(2), 0.2) * (1 - ramp(t, key(3) + 0.2, 0.3)),
    hitung: (t: number) => 1 - ramp(t, key(2), Math.max(key(3) - key(2) - 0.2, 0.5)),  // the countdown ring shrinking
    katup: (t: number) => ramp(t, key(3) - 0.1, 0.45),                                   // the valve turns open
    kosong: (t: number) => ramp(t, key(3) + 0.05, 1.2)};                                 // the pipe empties front to back
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ parts
// a helical spring as a tube along y, from y0 to y1
const Spring: React.FC<{y0: number; y1: number; r: number; turns: number; w: number; c: string; glow?: number}> = ({y0, y1, r, turns, w, c, glow = 0}) => {
  const geo = useMemo(() => {
    const n = turns * 16;
    const pts = Array.from({length: n + 1}, (_, i) => { const u = i / n, a = u * turns * Math.PI * 2; return new THREE.Vector3(r * Math.cos(a), y0 + (y1 - y0) * u, r * Math.sin(a)); });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 28, w, 8, false);
  }, [y0, y1, r, turns, w]);
  return <mesh geometry={geo} castShadow><meshStandardMaterial color={c} metalness={0.8} roughness={0.25} emissive={c} emissiveIntensity={glow} /></mesh>;
};

// a gloved hand gripping a horizontal handle along x at the origin (handle radius ~ 0.045); open 0..1 lifts it off
const Glove: React.FC<{open: number}> = ({open}) => {
  const glove = <meshStandardMaterial color="#2c3542" roughness={0.75} />;
  return (
    <group position={[0, 0.02 + 0.12 * open, -0.03 * open]} rotation={[-0.35 * open, 0, 0]}>
      {/* palm over the top of the handle */}
      <mesh position={[0, 0.06, -0.01]} scale={[1, 0.45, 1]} castShadow><capsuleGeometry args={[0.05, 0.05, 6, 14]} />{glove}</mesh>
      {/* four fingers curling round the front of the handle, opening as the hand lifts */}
      {[-0.036, -0.012, 0.012, 0.036].map((x, k) => (
        <group key={x} position={[x, 0.055, 0.035]} rotation={[0.9 - 1.6 * open + k * 0.04, 0, 0]}>
          <mesh position={[0, -0.04, 0.018]} castShadow><capsuleGeometry args={[0.0115, 0.05 - Math.abs(k - 1.5) * 0.008, 4, 10]} />{glove}</mesh>
        </group>
      ))}
      <mesh position={[-0.065, 0.04, 0.0]} rotation={[0.4, 0, 0.9 + 0.4 * open]} castShadow><capsuleGeometry args={[0.013, 0.045, 4, 10]} />{glove}</mesh>
      {/* cuff and sleeve running back towards the driver */}
      <mesh position={[0, 0.07, -0.1]} rotation={[Math.PI / 2 + 0.25, 0, 0]} castShadow><cylinderGeometry args={[0.048, 0.05, 0.07, 18]} /><meshStandardMaterial color="#1d232c" roughness={0.8} /></mesh>
      <mesh position={[0, 0.12, -0.3]} rotation={[Math.PI / 2 + 0.25, 0, 0]} castShadow><cylinderGeometry args={[0.055, 0.065, 0.36, 18]} /><meshStandardMaterial color="#34507a" roughness={0.85} /></mesh>
    </group>
  );
};

// a flanged rail wheel turning in the x-y plane (axis z): LatheGeometry with the tread and flange profile
const wheelGeo = (() => {
  let g: THREE.LatheGeometry | null = null;
  return () => g ?? (g = new THREE.LatheGeometry([[0.08, -0.07], [0.4, -0.07], [0.43, -0.06], [0.45, 0.03], [0.52, 0.045], [0.52, 0.075], [0.4, 0.075], [0.3, 0.03], [0.08, 0.03]]
    .map(([r, h]) => new THREE.Vector2(r, h)), 40));
})();
const bellGeo = (() => {
  let g: THREE.LatheGeometry | null = null;
  return () => g ?? (g = new THREE.LatheGeometry([[0.0, 0.32], [0.08, 0.31], [0.13, 0.25], [0.15, 0.12], [0.2, 0.02], [0.24, 0.0], [0.23, -0.02]]
    .map(([r, h]) => new THREE.Vector2(r, h)), 32));
})();

// ------------------------------------------------------------------ the cab: the controller desk, close
const Cab: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const lift = tl.lift(t), warn = t < tl.LOOP && lift > 0.6;
  const blink = warn && Math.floor(t * 5) % 2 === 0;
  return (
    <group position={CAB}>
      {/* the cab shell, the windscreen bright with the day outside */}
      <mesh><boxGeometry args={[4, 3, 4]} /><meshStandardMaterial color="#3b4048" roughness={0.9} side={THREE.BackSide} /></mesh>
      <mesh position={[0, 0.75, -1.4]}><planeGeometry args={[2.6, 0.9]} /><meshBasicMaterial color="#cfe3f2" toneMapped={false} /></mesh>
      <mesh position={[0, 0.38, -1.39]}><planeGeometry args={[2.6, 0.18]} /><meshBasicMaterial color="#6f8f4a" toneMapped={false} /></mesh>
      {[-0.07, 0.07].map((x) => <mesh key={x} position={[x * (1 + 3 * Math.abs(x)), 0.4, -1.385]} rotation={[0, 0, x > 0 ? -0.5 : 0.5]}><planeGeometry args={[0.02, 0.3]} /><meshBasicMaterial color="#d9dde2" toneMapped={false} /></mesh>)}
      {/* the desk: a sloped panel with gauges and the vigilance lamp */}
      <mesh position={[0, -0.05, -0.2]} castShadow receiveShadow><boxGeometry args={[2.2, 0.08, 1.4]} /><meshStandardMaterial color="#4c535c" roughness={0.7} metalness={0.2} /></mesh>
      <mesh position={[0, 0.18, -0.95]} rotation={[-0.9, 0, 0]} castShadow><boxGeometry args={[2.2, 0.6, 0.06]} /><meshStandardMaterial color="#2d3238" roughness={0.6} metalness={0.3} /></mesh>
      {[-0.55, -0.25, 0.4].map((x) => (
        <group key={x} position={[x, 0.2, -0.9]} rotation={[0.67, 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.03, 28]} /><meshStandardMaterial color="#1a1d21" metalness={0.6} roughness={0.3} /></mesh>
          <mesh position={[0, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.085, 28]} /><meshStandardMaterial color="#eef0ea" roughness={0.6} /></mesh>
          <mesh position={[0.02, 0.02, 0.0]} rotation={[0, 0.7 + x, 0]}><boxGeometry args={[0.008, 0.004, 0.07]} /><meshStandardMaterial color="#d4202a" /></mesh>
        </group>
      ))}
      {/* the vigilance lamp: yellow, blinking once the hand is off */}
      <group position={[-0.3, 0.02, -0.5]}>
        <mesh position={[0, 0.03, 0]}><cylinderGeometry args={[0.07, 0.08, 0.06, 24]} /><meshStandardMaterial color="#222" metalness={0.6} roughness={0.3} /></mesh>
        <mesh position={[0, 0.07, 0]}><sphereGeometry args={[0.055, 20, 14]} /><meshStandardMaterial color={blink ? '#ffe14d' : '#6a5a1c'} emissive="#ffc400" emissiveIntensity={blink ? 4 : 0.05} toneMapped={!blink} /></mesh>
        {blink && <pointLight position={[0, 0.1, 0.15]} intensity={1.6} distance={1.4} color="#ffc400" />}
      </group>
      {/* the master controller: a housing with a notched quadrant, the handle and its grip with the deadman bar */}
      <group position={[0, 0.0, -0.15]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0.07, 0]} castShadow><boxGeometry args={[0.26, 0.14, 0.42]} /><meshStandardMaterial color="#5b626b" metalness={0.5} roughness={0.4} /></mesh>
        <mesh position={[0, 0.141, 0]}><boxGeometry args={[0.04, 0.004, 0.34]} /><meshStandardMaterial color="#111" /></mesh>
        {[-0.12, -0.06, 0, 0.06, 0.12].map((z) => <mesh key={z} position={[0.04, 0.142, z]}><boxGeometry args={[0.025, 0.003, 0.006]} /><meshStandardMaterial color="#f0f0ea" /></mesh>)}
        <group position={[0, 0.14, 0.03]} rotation={[0.3, 0, 0]}>
          <mesh position={[0, 0.11, 0]} castShadow><cylinderGeometry args={[0.018, 0.022, 0.22, 14]} /><meshStandardMaterial color="#9ca2a9" metalness={0.85} roughness={0.25} /></mesh>
          <group position={[0, 0.235, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.042, 0.042, 0.2, 22]} /><meshStandardMaterial color="#1c1c1e" roughness={0.6} /></mesh>
            {/* the deadman bar on top of the grip: green while held, yellow when let go */}
            <mesh position={[0, 0.04, 0]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.014, 0.15, 4, 12]} />
              <meshStandardMaterial color={warn ? '#e0b020' : '#2fbf6a'} emissive={warn ? '#ffb000' : '#1fd38a'} emissiveIntensity={warn ? 1.2 : 0.8} /></mesh>
            <Glove open={lift} />
          </group>
        </group>
      </group>
      <pointLight position={[0.6, 0.9, 0.6]} intensity={3.5} distance={4} color="#fff1dc" />
      <pointLight position={[-0.8, 0.5, 0.4]} intensity={1.5} distance={3} color="#9fc4ff" />
    </group>
  );
};

// ------------------------------------------------------------------ the explainer stage
// Left: the controller stand, glass, its handle; inside, the plunger rod with its spring and the contact bridge, a green
// line to the control box (lamp, bell, countdown ring). Below the box the vent valve, and the brake pipe running right
// along three wheels, each with a brake cylinder and shoe.
const FLOOR = -1.95, PIPE_Y = -0.55, WHEELS = [3.0, 4.7, 6.4], WY = FLOOR + 0.52, BOX: V3 = [1.35, 0.35, -0.3];
const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const press = tl.tekan(t), alarm = tl.alarm(t), katup = tl.katup(t), kosong = tl.kosong(t), hitung = tl.hitung(t);
  const closed = press > 0.85, blink = alarm > 0.5 && Math.floor(t * 6) % 2 === 0;
  const dy = -0.25 * press;                         // the plunger's travel
  const empty = (x: number) => kosong * 7.2 > x - 1.4;   // the pressure line has emptied up to x
  const shoe = (x: number) => ramp(kosong * 7.2 - (x - 1.4), 0, 0.6);
  const spin = t * 6 * (1 - kosong);
  const glass = <meshStandardMaterial color="#cfe3f2" transparent opacity={0.12} depthWrite={false} roughness={0.1} />;
  const steel = <meshStandardMaterial color="#8a9096" metalness={0.8} roughness={0.3} />;
  const copper = (on: boolean) => <meshStandardMaterial color={on ? '#9dffc6' : '#c77b3e'} emissive="#1fd38a" emissiveIntensity={on ? 1.6 : 0} metalness={0.8} roughness={0.3} />;
  const green = closed ? 1 : 0;
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[40, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[3, FLOOR - 0.01, 0]} receiveShadow><circleGeometry args={[12, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
      <gridHelper args={[24, 48, '#24435f', '#1c3449']} position={[3, FLOOR, 0]} />

      {/* the controller stand: a glass housing, the column above it, the grip on top */}
      <mesh position={[0, (FLOOR + 0.6) / 2, 0]}><boxGeometry args={[1.2, 0.6 - FLOOR, 0.8]} />{glass}</mesh>
      <lineSegments position={[0, (FLOOR + 0.6) / 2, 0]}><edgesGeometry args={[new THREE.BoxGeometry(1.2, 0.6 - FLOOR, 0.8)]} /><lineBasicMaterial color="#6fb6e8" /></lineSegments>
      <mesh position={[0, 0.62, 0]}><boxGeometry args={[1.26, 0.06, 0.86]} /><meshStandardMaterial color="#5b626b" metalness={0.5} roughness={0.4} /></mesh>
      <mesh position={[0, 1.55, 0]}><cylinderGeometry args={[0.3, 0.3, 1.8, 28, 1, true]} />{glass}</mesh>
      {[0.65, 2.45].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.3, 0.015, 8, 32]} /><meshStandardMaterial color="#6fb6e8" /></mesh>)}
      <mesh position={[0, 2.62, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.17, 0.17, 1.1, 28]} /><meshStandardMaterial color="#1c1c1e" roughness={0.6} transparent opacity={0.85} /></mesh>
      {/* the deadman cap on the grip, pushed down by the glove */}
      <mesh position={[0, 2.86 + dy * 0.6, 0]} castShadow><cylinderGeometry args={[0.2, 0.22, 0.1, 28]} />
        <meshStandardMaterial color={closed ? '#2fbf6a' : alarm > 0 ? '#e0b020' : '#8a9096'} emissive={closed ? '#1fd38a' : '#ffb000'} emissiveIntensity={closed ? 1.2 : alarm} /></mesh>
      <group position={[0, 2.62, 0]} scale={4.2}><Glove open={1 - Math.min(press * 1.4, 1)} /></group>
      {/* the plunger rod, its collar, the spring between collar and seat, the contact bridge at its foot */}
      <mesh position={[0, 1.55 + dy, 0]}><cylinderGeometry args={[0.03, 0.03, 2.4, 10]} />{steel}</mesh>
      <mesh position={[0, 1.75 + dy, 0]}><cylinderGeometry args={[0.2, 0.2, 0.05, 24]} />{steel}</mesh>
      <mesh position={[0, 0.95, 0]}><cylinderGeometry args={[0.24, 0.24, 0.05, 24]} />{steel}</mesh>
      <Spring y0={0.97} y1={1.73 + dy} r={0.16} turns={7} w={0.022} c={closed ? '#3fe08f' : '#d8dde2'} glow={closed ? 0.5 : 0} />
      <mesh position={[0, 0.48 + dy, 0]} castShadow><boxGeometry args={[0.56, 0.07, 0.16]} />{copper(closed)}</mesh>
      {[-0.22, 0.22].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.15, 0]} castShadow><boxGeometry args={[0.14, 0.12, 0.18]} />{copper(closed)}</mesh>
          <mesh position={[x, 0.0, 0]}><boxGeometry args={[0.2, 0.18, 0.24]} /><meshStandardMaterial color="#e8e2d6" roughness={0.4} /></mesh>
        </group>
      ))}
      {/* the switch circuit to the control box: glowing green while the contacts are closed */}
      <Rod a={[0.22, 0.15, 0]} b={[0.7, 0.15, 0]} r={0.025} c="#3f4a40" glow={0} />
      <Rod a={[0.7, 0.15, 0]} b={[BOX[0] - 0.36, BOX[1], BOX[2]]} r={0.025} c="#3f4a40" />
      <Rod a={[-0.22, 0.15, 0]} b={[-0.22, -0.4, 0.2]} r={0.02} c="#555" />
      <Rod a={[-0.22, -0.4, 0.2]} b={[BOX[0] - 0.2, -0.4, 0.2]} r={0.02} c="#555" />
      {green > 0 && [[[0.22, 0.15, 0], [0.7, 0.15, 0]], [[0.7, 0.15, 0], [BOX[0] - 0.36, BOX[1], BOX[2]]]].map(([a, b], k) => (
        <mesh key={k} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]}
          quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize())}>
          <cylinderGeometry args={[0.045, 0.045, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), 10]} /><meshBasicMaterial color="#5dff9e" toneMapped={false} />
        </mesh>
      ))}
      {/* the control box: green "held" lamp, yellow alarm lamp, the bell on top, the countdown ring in front */}
      <group position={BOX}>
        <mesh castShadow><boxGeometry args={[0.72, 0.9, 0.5]} /><meshStandardMaterial color="#3b4350" metalness={0.4} roughness={0.5} /></mesh>
        <mesh position={[0, 0.26, 0.26]}><sphereGeometry args={[0.08, 16, 12]} /><meshStandardMaterial color={closed ? '#5dff9e' : '#1d3a28'} emissive="#1fd38a" emissiveIntensity={closed ? 3 : 0} toneMapped={!closed} /></mesh>
        <mesh position={[0, 0.0, 0.26]}><sphereGeometry args={[0.11, 16, 12]} /><meshStandardMaterial color={blink ? '#ffe14d' : '#4d4214'} emissive="#ffc400" emissiveIntensity={blink ? 4 : 0} toneMapped={!blink} /></mesh>
        {[-0.2, 0.2].map((x) => <mesh key={x} position={[x, -0.27, 0.255]}><boxGeometry args={[0.18, 0.1, 0.01]} /><meshStandardMaterial color="#1a1d21" /></mesh>)}
        <group position={[0, 0.47, 0]} rotation={[0, 0, alarm > 0.3 ? Math.sin(t * 40) * 0.25 : 0]}>
          <mesh position={[0, 0.02, 0]} geometry={bellGeo()} castShadow><meshStandardMaterial color="#d9a83a" metalness={0.85} roughness={0.25} side={THREE.DoubleSide} emissive="#ffb000" emissiveIntensity={alarm * 0.5} /></mesh>
        </group>
        {alarm > 0.05 && (
          <mesh position={[0, 0.0, 0.3]} scale={0.25 + 0.75 * hitung}><torusGeometry args={[0.55, 0.035, 10, 64, Math.PI * 2 * hitung + 0.01]} />
            <meshBasicMaterial color="#ffb000" transparent opacity={alarm} toneMapped={false} /></mesh>
        )}
        {blink && <pointLight position={[0, 0, 0.8]} intensity={4} distance={4} color="#ffc400" />}
      </group>
      {/* the signal line from the box to the vent valve */}
      <Rod a={[BOX[0], BOX[1] - 0.45, BOX[2]]} b={[BOX[0], PIPE_Y + 0.3, BOX[2]]} r={0.02} c={katup > 0 ? '#ff7a2f' : '#555'} glow={0} />
      {/* the vent valve on the brake pipe: brass body, a lever that swings open, the exhaust nozzle */}
      <group position={[BOX[0], PIPE_Y, 0]}>
        <mesh castShadow><cylinderGeometry args={[0.2, 0.2, 0.4, 24]} /><meshStandardMaterial color="#c9a04a" metalness={0.85} roughness={0.3} emissive="#ff7a2f" emissiveIntensity={katup * 0.6} /></mesh>
        <mesh position={[0, 0.24, 0]}><cylinderGeometry args={[0.07, 0.07, 0.1, 12]} />{steel}</mesh>
        <group position={[0, 0.3, 0]} rotation={[0, -katup * Math.PI / 2, 0]}>
          <mesh position={[0.25, 0, 0]} castShadow><boxGeometry args={[0.5, 0.05, 0.07]} /><meshStandardMaterial color="#d4202a" roughness={0.5} emissive="#ff3b30" emissiveIntensity={katup * 0.8} /></mesh>
        </group>
        <mesh position={[0, 0.05, 0.3]} rotation={[Math.PI / 4, 0, 0]}><cylinderGeometry args={[0.1, 0.07, 0.25, 14]} />{steel}</mesh>
        {/* the air dumped out: a white burst from the nozzle */}
        {katup > 0.05 && kosong < 0.98 && (
          <Many at={Array.from({length: 40}, (_, i) => {
            const life = ((t * 1.6 + rand(i)) % 1), sp = 0.3 + rand(i + 10) * 0.25;
            return {p: [(rand(i + 20) - 0.5) * life * 0.8, 0.05 + life * 1.3 + (rand(i + 30) - 0.5) * life * 0.4, 0.4 + life * 0.5] as V3, s: [sp * (0.4 + life), sp * (0.4 + life), sp * (0.4 + life)] as V3};
          })}>
            <sphereGeometry args={[0.13, 10, 8]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.55 * (1 - kosong)} depthWrite={false} emissive="#ffffff" emissiveIntensity={0.4} />
          </Many>
        )}
      </group>
      {/* the brake pipe along the train: blue under pressure, emptying from the valve back */}
      {Array.from({length: 20}, (_, k) => 1.55 + k * 0.28).map((x) => (
        <mesh key={x} position={[x + 0.14, PIPE_Y, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 0.29, 12]} />
          {empty(x) ? <meshStandardMaterial color="#4c5560" metalness={0.6} roughness={0.4} /> : <meshBasicMaterial color="#2fd2ff" toneMapped={false} />}</mesh>
      ))}
      <mesh position={[4.4, FLOOR + 0.03, 0]} receiveShadow><boxGeometry args={[5.6, 0.06, 0.1]} /><meshStandardMaterial color="#c9ccd2" metalness={0.8} roughness={0.25} /></mesh>
      {WHEELS.map((x) => {
        const p = shoe(x), gap = 0.15 * (1 - p);
        return (
          <group key={x}>
            {/* the wheel on its rail */}
            <group position={[x, WY, 0]} rotation={[0, 0, -spin]}>
              <mesh geometry={wheelGeo()} rotation={[Math.PI / 2, 0, 0]} castShadow><meshStandardMaterial color="#9ca2a9" metalness={0.8} roughness={0.3} side={THREE.DoubleSide} emissive="#ff5a1e" emissiveIntensity={p * 0.12} /></mesh>
              <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.42, 0.42, 0.06, 32]} /><meshStandardMaterial color="#7d838a" metalness={0.75} roughness={0.35} /></mesh>
              <mesh position={[0, 0.25, 0.04]}><boxGeometry args={[0.05, 0.25, 0.01]} /><meshStandardMaterial color="#f4f4f0" emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
            </group>
            {/* the brake shoe on the tread's side, the piston rod, the cylinder, the branch from the pipe */}
            <mesh position={[x - 0.03 - gap, WY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.5, 0.5, 0.13, 20, 1, true, Math.PI * 1.32, Math.PI * 0.36]} />
              <meshStandardMaterial color={p > 0.5 ? '#ffb347' : '#3b3f45'} emissive="#ff5a1e" emissiveIntensity={p * 1.4} side={THREE.DoubleSide} metalness={0.6} roughness={0.5} /></mesh>
            <mesh position={[x - 0.72 - gap / 2, WY, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 0.42 - gap, 10]} />{steel}</mesh>
            <mesh position={[x - 1.05, WY, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.15, 0.15, 0.4, 20]} />
              <meshStandardMaterial color="#2f6da8" metalness={0.55} roughness={0.4} emissive="#ff7a2f" emissiveIntensity={p * 0.5} /></mesh>
            <Rod a={[x - 1.05, PIPE_Y, 0]} b={[x - 1.05, WY + 0.15, 0]} r={0.03} c="#5d6168" />
            {/* sparks where the shoe grinds */}
            {p > 0.3 && kosong < 0.999 && (
              <Many at={Array.from({length: 12}, (_, i) => ({p: [x - 0.5 - rand(i + x) * 0.3, WY + (rand(i + 7 + Math.floor(t * 20)) - 0.6) * 0.5, 0.1 + rand(i + 3) * 0.2] as V3, s: [1, 1, 1] as V3}))}>
                <boxGeometry args={[0.03, 0.03, 0.03]} /><meshBasicMaterial color="#ffb347" toneMapped={false} />
              </Many>
            )}
          </group>
        );
      })}
      <pointLight position={[1.5, 3.5, 3.5]} intensity={24} distance={16} color="#fff4e6" />
      <pointLight position={[5, 0.5, 3]} intensity={14} distance={12} color="#9fc4ff" />
      <pointLight position={[-2, 1, 2]} intensity={6} distance={8} color="#7fb6ff" />
    </group>
  );
};

// ------------------------------------------------------------------ the world: a straight line in quiet country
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

// sparks at the leading unit's wheels while braking
const Sparks: React.FC<{nose: number; t: number; k: number}> = ({nose, t, k}) => {
  if (k <= 0.02) return null;
  const L = TRAIN.loco!.len, axles = [nose - 3.2 - 1.1, nose - 3.2 + 1.1, nose - L + 3.2 - 1.1, nose - L + 3.2 + 1.1];
  const pts = axles.flatMap((s, a) => [-1, 1].flatMap((sd) => Array.from({length: 6}, (_, i) => {
    const r = rand(a * 50 + i * 7 + (sd + 1) * 3 + Math.floor(t * 24) * 13);
    return rand(i + a * 9 + Math.floor(t * 30)) > 1 - k ? [{p: [sd * (G / 2 + 0.08 + r * 0.25), TOP + 0.2 + r * 0.35, -s + 0.4 + r * 0.9] as V3, s: [1, 1, 1] as V3}] : [];
  }).flat()));
  return (
    <Many at={pts}><boxGeometry args={[0.07, 0.07, 0.07]} /><meshBasicMaterial color="#ffae3a" toneMapped={false} /></Many>
  );
};

type Kind = 'dunia' | 'panggung' | 'kabin';
type Shot = {cam: V3; at: V3; fov: number; shadow: number; kind: Kind; stage?: boolean; hook?: boolean};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  const cb = (v: V3): V3 => [CAB[0] + v[0], CAB[1] + v[1], CAB[2] + v[2]];
  const cabShot = (u: number): Shot => ({cam: cb([0.72 - 0.2 * u, 0.8 - 0.14 * u, 0.72 - 0.18 * u]), at: cb([-0.02, 0.33, -0.32]), fov: 40, shadow: 3, kind: 'kabin', stage: true});
  return [
    // 1 the hook, in the cab: pushing in on the controller as the glove lifts off and the lamp blinks
    {from: 0, look: (u) => cabShot(u)},
    // ...then outside: low beside the line, the train rushing at the camera, sparks flying from its wheels
    {from: tl.OUT, look: (u) => ({cam: [-3.2, 1.0 + 0.3 * u, -74], at: [0.3, 2.0, -50 - 8 * u], fov: 36, shadow: 50, kind: 'dunia', hook: true})},
    // 2 the stage: the switch in the handle held down, contact closed, the green line to the box
    {from: tl.at(1) - 0.1, look: (u) => ({cam: st([2.0 - 0.3 * u, 2.7, 6.9 - 0.4 * u]), at: st([0.6, 1.3, 0]), fov: 40, shadow: 8, kind: 'panggung', stage: true})},
    // 3 the stage, on the box: let go, the spring opens the contact, lamp, bell and countdown ring
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([2.6 - 0.2 * u, 2.0, 6.3 - 0.4 * u]), at: st([0.85, 0.9, 0]), fov: 40, shadow: 8, kind: 'panggung', stage: true})},
    // 4 the stage, along the pipe: the valve dumps the air, the blue line empties, the shoes clamp every wheel
    {from: tl.at(3) - 0.1, look: (u) => ({cam: st([-1.4 + 0.3 * u, 1.0, 4.6 - 0.3 * u]), at: st([2.7, -0.55, 0]), fov: 50, shadow: 10, kind: 'panggung', stage: true})},
    // 5 the train glides to a stop on the quiet straight
    {from: tl.at(4) - 0.1, look: (u) => ({cam: [-6.5, 2.4 + 0.4 * u, -S_STOP - 15 + 2 * u], at: [0, 2.2, -S_STOP + 8], fov: 46, shadow: 60, kind: 'dunia'})},
    // ...and back in the cab, the same angle as the hook: the hand returns to the handle and starts lifting (loop)
    {from: tl.LOOP, look: () => cabShot(0)},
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
  cam.fov = shot.fov; cam.near = 0.02; cam.far = 1500;
  cam.updateProjectionMatrix();
  const S = shot.shadow, focus = shot.at;
  const nose = shot.hook ? tl.hookNose(t) : tl.nose(t);
  const sparks = shot.hook ? ramp(t, tl.OUT + 0.3, 0.4) : Math.min(Math.max((tl.STOP - t) / 1.5, 0), 0.7);
  return (
    <>
      <Environment />
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 80, 620]} />
      <hemisphereLight args={['#cfe2ff', '#4f4636', 0.6]} />
      <directionalLight position={[focus[0] - 40, 38, focus[2] + 28]} target-position={focus} intensity={shot.kind === 'dunia' ? 3.4 : 1.2} color="#fff1dc" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={260} shadow-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.kind === 'panggung' && <Stage t={t} tl={tl} />}
      {shot.kind === 'kabin' && <Cab t={t} tl={tl} />}
      {shot.kind === 'dunia' && (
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
          <Train path={path} front={nose} frame={frame} />
          <Sparks nose={nose} t={t} k={sparks} />
        </>
      )}
    </>
  );
};

export const Deadman: React.FC<Naskah> = (naskah) => {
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
      <Sequence from={Math.round(((naskah.lines[2].kunci ?? 0)) * fps)}><Audio src={staticFile('sfx/bell.wav')} volume={0.35} /></Sequence>
      <Sequence from={Math.round(((naskah.lines[3].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.4} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
