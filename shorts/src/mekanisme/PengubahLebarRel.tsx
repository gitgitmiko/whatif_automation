import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, V3, rand, smooth} from '../kit3d/core';
import {PersonReal} from '../kit3d/personReal';
import {SoftCaptions} from '../scene3d';
import {Naskah, Sky, TOP, Train, captionLines, viewsOf} from './dunia';
import {DuniaKereta, Kereta, palangFor, path1, trainLen} from './duniaKereta';

// The automatic gauge changer (Talgo RD, Spain). Each wheel slides along its axle: a train rolls slowly (~15 km/h)
// through a 20 m installation where outer guide rails take the car's weight off the wheels, a small rail presses the
// wheel's lock pin down (unlocked), angled rails steer the wheels along the axle to the new gauge, and when the
// presser ends the pin springs up into the next groove (locked); the guide rails drop and the wheels bear the load again.
// 1 hook: low between the tracks at the installation, a train rolling at the camera (flash-forward); cut to a close-up
//   of one wheel: the pin glows orange, the wheel slides out, the pin snaps green (klik); and once more.
// 2 the world at the station's south end: a train stops short of the narrow track (yellow, 1.067) that meets the wide
//   track (cyan, 1.435); the camera rises over the junction.
// 3 the dark stage: one axle, bearing boxes at its ends; the guide rails rise, the wheels lift off, the blue load
//   arrows move from the wheels to the guide rails.
// 4 the dark stage: the presser rail pushes the pins down (orange), the angled rails steer both wheels out, a counter
//   runs 1.067 -> 1.435 mm while the sleepers keep scrolling past (the train never stops).
// 5 the dark stage: the pins snap up into the new groove (green), the guide rails drop, the wheels touch down on the
//   wide rails; cut to a drone over the train leaving the installation towards the crossing, the fields and the sea;
//   loop: back at the camera of the hook with the next train rolling in.

const STAGE: V3 = [5000, 0, 0];
const CARS = 4, LEN = trainLen(CARS);
const clamp = (x: number, a = 0, b = 1) => Math.min(Math.max(x, a), b);
const ramp = (t: number, a: number, d: number) => smooth(clamp((t - a) / d));
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ------------------------------------------------------------------ the installation in the world (track 1, x = 0)
// trains on track 1 run towards -z: they come off the narrow approach (z 120..138) into the changer (z 100..120)
// and leave on the wide track south of it
const ZA = 120, ZB = 100, ZN = 138;

// ------------------------------------------------------------------ the axle on the stage (its own frame)
// axle along x, the track along z; wheels at the narrow or the wide position; stage units are metres
const RT = 0.3;                         // rail top
const WR = 0.45;                        // wheel tread radius
const XN = 0.57, XW = 0.755;            // wheel (tread) centre: narrow 1.067, wide 1.435 (+ the rail head)
const XB = 1.02;                        // bearing boxes / guide rails
const LIFT = 0.07;                      // how far the guide rails lift the axle (drawn larger than real)
const SLV = 0.34;                       // the hub sleeve's length inwards from the wheel
const pinX = (xw: number) => xw - 0.085 - SLV + 0.05;  // the lock pin, near the sleeve's inner end

// ------------------------------------------------------------------ timeline
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length, from = (i: number) => (i === 0 ? 0 : at(i) - 0.1), end = (i: number) => (i < 4 ? from(i + 1) : L);
  const k = (i: number, lo = 0.3, hi = 1.5) => clamp(key(i), from(i) + lo, end(i) - hi);
  // 1 hook: the rushing train, the cut to the wheel, a slide on the key word and a second (back) later
  const cutA = 2.6, k0 = clamp(key(0), cutA + 1.8, end(0) - 4.5), k0b = k0 + Math.min(5.5, (end(0) - k0) * 0.6);
  const k1 = k(1);
  const k2 = k(2, 1.5, 5), k2b = k2 + Math.min(6, (end(2) - k2) * 0.55);  // the lift; lowered and lifted again later
  const k3 = k(3, 2.0, 4.5), tPress = k3 - 1.4, tSlide = k3, dSlide = 3.0;
  const k4 = k(4, 0.6, 7), tDown = k4 + 1.0;
  const cut5 = Math.min(k4 + 3.8, L - 5.2), tLoop = L - 2.1;
  // trains (front = metres along path1, z = -front); dari / sampai: when it exists
  const kereta: (Kereta & {dari?: number; sampai?: number})[] = [
    {jalur: 1, len: LEN, front: (t) => -117 + 6 * t, sampai: cutA},                                     // hook: rolling at the camera, beside it at 2.4 s
    {jalur: 1, len: LEN, front: (t) => -141 - 0.6 * Math.max(k1 - t, 0) ** 2, dari: from(1) - 0.05, sampai: from(2)},  // stops short of the narrow track
    {jalur: 1, len: LEN, front: (t) => -90 + 4.2 * (t - cut5) + 0.9 * Math.max(t - cut5, 0) ** 2, dari: cut5 - 0.05, sampai: tLoop},  // leaves the changer
    {jalur: 1, len: LEN, front: (t) => -117 + 6 * (t - L), dari: tLoop - 0.05},                         // the loop: the next one rolls in, where frame 0 starts
  ];
  const palang = (t: number) => palangFor([{front: kereta[2].front, len: LEN, at: cut5 + 14}], t);
  const ada = (t: number) => kereta.filter((x) => t >= (x.dari ?? -Infinity) && t < (x.sampai ?? Infinity));
  const beat = (t: number) => (t < from(1) ? 0 : t < from(2) ? 1 : t < from(3) ? 2 : t < from(4) ? 3 : 4);
  // the axle's state on the stage: lift 0..1, w (wheel: 0 narrow, 1 wide), pin (0 up, 1 pressed), load (0 on the
  // wheels, 1 on the guide rails), presser (its z), lit: which part glows
  const state = (t: number) => {
    const b = beat(t);
    let lift = 0, w = 0, pin = 0, load = 0, presser = -4, push = -1, arrows = 0;
    let pinC: 'o' | 'g' | '' = '', slideLit = 0, guideLit = 0;
    if (b === 0) {
      // out on k0, back on k0b, each: lift, press, slide, lock, lower
      const cyc = (c: number, dir: 1 | -1) => ({
        lift: ramp(t, c - 1.3, 0.5) * (1 - ramp(t, c + 2.0, 0.6)),
        pin: ramp(t, c - 0.7, 0.25) * (1 - ramp(t, c + 1.4, 0.12)),
        w: dir > 0 ? ramp(t, c, 1.4) : 1 - ramp(t, c, 1.4),
        on: t > c - 0.7 && t < c + 1.4, green: t >= c + 1.4 && t < c + 3.2,
      });
      const a = cyc(k0, 1), bb = cyc(k0b, -1), cur = t < k0b - 1.5 ? a : bb;
      lift = cur.lift; pin = cur.pin; w = t < k0b - 1.5 ? a.w : bb.w;
      pinC = cur.on ? 'o' : cur.green ? 'g' : '';
      slideLit = cur.on ? 1 : 0;
      presser = -1.2 + 2.4 * ramp(t, (t < k0b - 1.5 ? k0 : k0b) - 1.0, 2.6) - (t < (t < k0b - 1.5 ? k0 : k0b) - 1.0 ? 3 : 0);
      push = t < k0b - 1.5 ? (a.on ? 1 : -1) : (bb.on ? 1 : -1);
    } else if (b === 2) {
      const up = ramp(t, k2, 1.4) * (1 - ramp(t, k2b, 1.0)) + ramp(t, k2b + 2.2, 1.2);
      lift = up; load = up; arrows = 1; guideLit = 1;
    } else if (b === 3) {
      lift = 1; load = 1;
      pin = ramp(t, tPress, 0.35);
      w = ramp(t, tSlide, dSlide);
      pinC = t >= tPress ? 'o' : '';
      slideLit = t >= tPress ? 1 : 0;
      presser = -1.6 + 2.0 * ramp(t, tPress - 1.2, 1.6) + 1.2 * ramp(t, tSlide, dSlide);
      push = t > tSlide - 0.5 ? 1 : -1;
    } else if (b === 4) {
      w = 1; load = 1 - ramp(t, tDown, 1.4);
      lift = 1 - ramp(t, tDown, 1.4);
      pin = 1 - ramp(t, k4, 0.12);
      pinC = t < k4 ? 'o' : 'g';
      presser = 0.4 + 2.5 * ramp(t, k4 - 0.6, 0.8);
      arrows = t > tDown ? 1 : 0;
    } else if (b === 1) {
      w = 0;
    }
    return {lift, w, pin, load, presser, push, arrows, pinC, slideLit, guideLit};
  };
  return {at, key, from, end, length: L, kereta, ada, palang, beat, state, cutA, k0, k0b, k1, k2, k2b, k3, tPress, tSlide, dSlide, k4, tDown, cut5, tLoop};
};
type TL = ReturnType<typeof timeline>;
type St = ReturnType<TL['state']>;

// ------------------------------------------------------------------ text on a plane (small labels on the stage)
const labelTex = (text: string, fg: string) => {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(10,14,20,0.75)';
  g.beginPath(); g.roundRect(6, 6, 500, 148, 30); g.fill();
  g.strokeStyle = fg; g.lineWidth = 8; g.stroke();
  g.fillStyle = fg; g.font = 'bold 100px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 256, 86);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

// ------------------------------------------------------------------ geometry
const wheelGeo = () => new THREE.LatheGeometry(([
  [0.1, 0.05], [0.2, 0.05], [0.23, 0.025], [0.395, 0.025], [0.41, 0.07], [0.44, 0.07], [0.452, -0.045],
  [0.5, -0.06], [0.505, -0.075], [0.49, -0.085], [0.43, -0.085], [0.4, -0.04], [0.23, -0.04], [0.2, -0.1], [0.1, -0.1], [0.1, 0.05],
] as [number, number][]).map(([r, y]) => new THREE.Vector2(r, y)), 48);
const rampGeo = (len: number, top: number, h: number, w: number) => {
  const s = new THREE.Shape();
  s.moveTo(-len / 2, -h); s.lineTo(len / 2, -h); s.lineTo(top / 2, 0); s.lineTo(-top / 2, 0); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: w, bevelEnabled: false});
  g.translate(0, 0, -w / 2);
  g.rotateY(Math.PI / 2);  // shape x -> -z, extrusion -> x
  return g;
};

const STEEL = {color: '#b4bac2', metalness: 0.85, roughness: 0.28};
const DARK = {color: '#3a3f47', metalness: 0.6, roughness: 0.45};

// a load arrow pointing down
const Panah: React.FC<{p: V3; o: number; c: string; s?: number}> = ({p, o, c, s = 1}) => o < 0.02 ? null : (
  <group position={p} scale={s}>
    <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.035, 0.035, 0.32, 12]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.4} transparent opacity={o} toneMapped={false} /></mesh>
    <mesh position={[0, 0, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.09, 0.16, 16]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.4} transparent opacity={o} toneMapped={false} /></mesh>
  </group>
);

// one side of the axle (x > 0); the other side is its mirror
const Sisi: React.FC<{s: St; t: number; A: number; geo: ReturnType<typeof useGeo>; spin: number}> = ({s, t, A, geo, spin}) => {
  const xw = XN + (XW - XN) * s.w, px = pinX(xw);
  const pinCol = s.pinC === 'o' ? '#ff8a1a' : s.pinC === 'g' ? '#2dff7a' : '#c9b48a';
  const guideTop = RT + WR + 0.05 - 0.2 + LIFT * s.lift;  // the shoe under the bearing box rests on it when lifted
  const lit = s.slideLit;
  return (
    <group>
      {/* the wheel: tapered tread and flange (inner side), turning */}
      <group position={[xw, A, 0]} rotation={[spin, 0, 0]}>
        <mesh geometry={geo.wheel} rotation={[0, 0, -Math.PI / 2]} castShadow receiveShadow>
          <meshStandardMaterial {...STEEL} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[0.03, Math.cos(i * 1.2566) * 0.31, Math.sin(i * 1.2566) * 0.31]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.055, 0.03, 14]} /><meshStandardMaterial color="#20242a" roughness={0.6} />
          </mesh>
        ))}
      </group>
      {/* the hub sleeve sliding on the splined axle, two collars, the lock pin on top */}
      <mesh position={[xw - 0.085 - SLV / 2, A, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.15, 0.15, SLV, 24]} /><meshStandardMaterial color="#9aa1a9" metalness={0.7} roughness={0.35} />
      </mesh>
      {[0.03, SLV - 0.03].map((d) => (
        <mesh key={d} position={[xw - 0.085 - d, A, 0]} rotation={[0, 0, Math.PI / 2]}><torusGeometry args={[0.152, 0.018, 8, 24]} /><meshStandardMaterial {...DARK} /></mesh>
      ))}
      <group position={[px, A + 0.15 + 0.065 - 0.1 * s.pin, 0]}>
        <mesh castShadow><boxGeometry args={[0.065, 0.14, 0.14]} />
          <meshStandardMaterial color={pinCol} emissive={s.pinC ? pinCol : '#000'} emissiveIntensity={s.pinC ? 1.6 : 0} toneMapped={!s.pinC} /></mesh>
        <mesh position={[0, 0.075, 0]}><boxGeometry args={[0.09, 0.025, 0.2]} /><meshStandardMaterial color={pinCol} emissive={s.pinC ? pinCol : '#000'} emissiveIntensity={s.pinC ? 1.2 : 0} toneMapped={!s.pinC} /></mesh>
      </group>
      {/* the locking plate: fixed over the sleeves, a groove for the narrow and one for the wide position */}
      {(() => {
        const g1 = pinX(XN), g2 = pinX(XW), y = A + 0.245, gw = 0.075;
        const segs: [number, number][] = [[0.03, g1 - gw / 2], [g1 + gw / 2, g2 - gw / 2], [g2 + gw / 2, g2 + 0.12]];
        return segs.map(([a, b], i) => <mesh key={i} position={[(a + b) / 2, y, 0]} castShadow><boxGeometry args={[b - a, 0.05, 0.2]} /><meshStandardMaterial color="#59606a" metalness={0.6} roughness={0.4} /></mesh>);
      })()}
      {/* the bearing box at the axle's end, its slide shoe, and the guide rail below */}
      <group position={[XB, A, 0]}>
        <Box p={[0, 0, 0]} s={[0.24, 0.3, 0.38]} c="#2f343b" m={0.5} r={0.45} />
        <mesh position={[0.13, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.12, 0.12, 0.04, 24]} /><meshStandardMaterial color="#c9a227" metalness={0.6} roughness={0.35} /></mesh>
        <Box p={[0, -0.175, 0]} s={[0.2, 0.05, 0.62]} c="#6d757e" m={0.7} r={0.3} />
        {/* the spring up to the car body */}
        {[0, 1, 2, 3].map((i) => <mesh key={i} position={[0, 0.2 + i * 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.08, 0.014, 6, 18]} /><meshStandardMaterial color="#c2272d" roughness={0.5} /></mesh>)}
        <Box p={[0, 0.39, 0]} s={[0.3, 0.06, 0.5]} c="#2f343b" m={0.5} r={0.45} />
      </group>
      <mesh geometry={geo.guide} position={[XB, guideTop - 0.03, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={s.guideLit ? '#4fb7ff' : '#8a8f96'} emissive="#1e8fff" emissiveIntensity={s.guideLit * 0.8 * (0.3 + s.lift)} metalness={0.6} roughness={0.35} />
      </mesh>
      {/* the presser rail: comes along over the pin, pushes it down out of its groove */}
      <group position={[pinX(XN), A + 0.21, s.presser]} visible={Math.abs(s.presser) < 3}>
        <mesh geometry={geo.presser} position={[0, 0, 0]} rotation={[Math.PI, 0, 0]}>
          <meshStandardMaterial color="#7d848c" metalness={0.7} roughness={0.35} />
        </mesh>
      </group>
      {/* the steering rails: a V that widens, bearing on the inside of the flange while the wheel is free */}
      {s.push > 0 && (
        <group position={[0, 0, (s.w - 0.5) * 2.4]}>
          <mesh position={[(XN + XW) / 2 - 0.115, RT + 0.06, 0]} rotation={[0, -Math.atan2(XW - XN, 2.4), 0]} castShadow>
            <boxGeometry args={[0.04, 0.1, 2.45]} /><meshStandardMaterial color="#7fa9bf" emissive="#2fb6ff" emissiveIntensity={0.25} metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      )}
      {/* load arrows: on the wheel while it carries the car, on the guide rail once it has taken over */}
      <Panah p={[xw, A + 0.62, 0]} o={s.arrows * (1 - s.load)} c="#3aa8ff" />
      <Panah p={[XB, A + 0.6, 0]} o={s.arrows * s.load} c="#3aa8ff" s={1.2} />
    </group>
  );
};

const useGeo = () => useMemo(() => ({
  wheel: wheelGeo(),
  guide: rampGeo(6.5, 4.5, 0.32, 0.16),
  presser: rampGeo(2.2, 1.4, 0.12, 0.05),
}), []);

const Stage: React.FC<{s: St; t: number; spray: boolean}> = ({s, t, spray}) => {
  const geo = useGeo();
  const tex = useMemo(() => ({n: labelTex('1.067', '#ffd23a'), w: labelTex('1.435', '#5ad8ff')}), []);
  const A = RT + WR + LIFT * s.lift, v = 1.3, roll = (t * v) % 0.6, spin = -t * v / WR;
  return (
    <group position={STAGE}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#141a22" roughness={0.9} /></mesh>
      {/* sleepers scrolling past: the train keeps moving */}
      {Array.from({length: 26}, (_, i) => -7.8 + i * 0.6 + roll).map((z) => (
        <Box key={z} p={[0, 0.06, z]} s={[2.5, 0.12, 0.24]} c="#4a4038" r={0.9} />
      ))}
      {/* running rails: the narrow track behind the wheel, the wide one ahead (the train runs towards -z) */}
      {[-1, 1].flatMap((sx) => [
        <group key={`n${sx}`} position={[sx * XN, 0, 4.1]}>
          <Box p={[0, 0.15, 0]} s={[0.07, 0.3, 7.8]} c="#8a8f96" m={0.7} r={0.35} />
          <Box p={[0, RT - 0.01, 0]} s={[0.075, 0.02, 7.8]} c="#ffd23a" e="#ffb000" ei={0.35} />
        </group>,
        <group key={`w${sx}`} position={[sx * XW, 0, -4.1]}>
          <Box p={[0, 0.15, 0]} s={[0.07, 0.3, 7.8]} c="#8a8f96" m={0.7} r={0.35} />
          <Box p={[0, RT - 0.01, 0]} s={[0.075, 0.02, 7.8]} c="#5ad8ff" e="#1ea8ff" ei={0.35} />
        </group>,
      ])}
      <mesh position={[-1.55, 0.02, 2.6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.9, 0.28]} /><meshBasicMaterial map={tex.n} transparent toneMapped={false} /></mesh>
      <mesh position={[-1.55, 0.02, -2.6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.9, 0.28]} /><meshBasicMaterial map={tex.w} transparent toneMapped={false} /></mesh>
      {/* the axle: a splined shaft between the bearing boxes */}
      <mesh position={[0, A, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.085, 0.085, 2 * XB, 24]} /><meshStandardMaterial {...DARK} /></mesh>
      {Array.from({length: 8}, (_, i) => i * Math.PI / 4).map((a) => (
        <mesh key={a} position={[0, A + Math.cos(a) * 0.088, Math.sin(a) * 0.088]} rotation={[0, 0, Math.PI / 2]}><boxGeometry args={[0.02, 2 * XB - 0.3, 0.015]} /><meshStandardMaterial color="#6d757e" metalness={0.7} roughness={0.3} /></mesh>
      ))}
      <mesh position={[0, A + 0.13, 0]}><boxGeometry args={[0.06, 0.18, 0.12]} /><meshStandardMaterial color="#59606a" metalness={0.6} roughness={0.4} /></mesh>
      <Sisi s={s} t={t} A={A} geo={geo} spin={spin} />
      <group scale={[-1, 1, 1]}><Sisi s={s} t={t} A={A} geo={geo} spin={spin} /></group>
      {spray && <Semprot t={t} base={[0, 0, 0]} />}
    </group>
  );
};

// a fine water spray on the wheels (white droplets), deterministic
const Semprot: React.FC<{t: number; base: V3}> = ({t, base}) => (
  <group position={base}>
    {Array.from({length: 36}, (_, i) => {
      const side = i % 2 ? 1 : -1, ph = (t * 1.6 + rand(i) ) % 1, sp = 0.8 + rand(i + 50) * 0.5;
      const x = side * (1.25 - ph * 0.55 * sp), y = 0.95 + ph * 0.1 - ph * ph * 0.5, z = -0.5 + (rand(i + 90) - 0.5) * 0.8 + ph * 0.25;
      return <mesh key={i} position={[x, y, z]}><sphereGeometry args={[0.012 + rand(i + 7) * 0.012, 6, 6]} /><meshBasicMaterial color="#eef6ff" transparent opacity={0.75 * (1 - ph)} /></mesh>;
    })}
  </group>
);

// ------------------------------------------------------------------ the changer in the world
const Instalasi: React.FC<{tl: TL; t: number; frame: number}> = ({tl, t, frame}) => {
  const geo = useMemo(() => ({guide: rampGeo(20, 12, 0.42, 0.18)}), []);
  const b = tl.beat(t), mark = b === 1 ? ramp(t, tl.k1 - 1.5, 1.2) : 0;
  const zc = (ZA + ZB) / 2;
  const slabTop = b === 1 ? 0.53 : 0.47;  // the approach slab covers the world's rails while the narrow track is shown
  return (
    <group>
      {/* the changer's concrete pit floor and its low side walls with hazard stripes */}
      <Box p={[0, 0.2, zc]} s={[3.8, 0.28, ZA - ZB]} c="#a7a49c" r={0.95} />
      {[-1.95, 1.95].map((x) => (
        <group key={x}>
          <Box p={[x, 0.3, zc]} s={[0.25, 0.6, ZA - ZB]} c="#b9b5ab" r={0.9} />
          {Array.from({length: 20}, (_, i) => <Box key={i} p={[x, 0.63, ZB + 0.5 + i]} s={[0.27, 0.06, 0.5]} c={i % 2 ? '#1b1b1b' : '#f2c214'} shadow={false} />)}
          {/* spray nozzles */}
          {[104, 110, 116].map((z) => <Box key={z} p={[x * 0.92, 0.72, z]} s={[0.12, 0.12, 0.12]} c="#2f5d8a" m={0.5} />)}
        </group>
      ))}
      {/* the outer guide rails: they ramp up to take the car's weight off the wheels */}
      {[-1.25, 1.25].map((x) => (
        <mesh key={x} geometry={geo.guide} position={[x, 0.75, zc]} castShadow receiveShadow>
          <meshStandardMaterial color="#9aa0a7" metalness={0.65} roughness={0.35} />
        </mesh>
      ))}
      {/* the steering rails, a V inside the wheels in the middle of the changer */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * 0.58, 0.42, zc]} rotation={[0, sx * 0.03, 0]}><boxGeometry args={[0.07, 0.12, 6]} /><meshStandardMaterial color="#8de0ff" emissive="#2fb6ff" emissiveIntensity={0.4} metalness={0.6} roughness={0.3} /></mesh>
      ))}
      {/* the narrow approach: embedded track (1.067) on a slab */}
      <Box p={[0, slabTop / 2, (ZA + ZN) / 2]} s={[3.2, slabTop, ZN - ZA]} c="#9d9a93" r={0.95} />
      {[-0.565, 0.565].map((x) => (
        <Box key={x} p={[x, slabTop + 0.02, (ZA + ZN) / 2]} s={[0.1, 0.04, ZN - ZA]} c={mark ? '#ffd23a' : '#c9ced3'} e="#ffb000" ei={mark * 1.6} m={0.8} r={0.25} />
      ))}
      {/* the wide track south of the changer lights up while the two gauges are compared */}
      {mark > 0.01 && [-0.75, 0.75].map((x) => <Box key={x} p={[x, TOP + 0.15, ZB - 15]} s={[0.08, 0.02, 30]} c="#5ad8ff" e="#1ea8ff" ei={mark} shadow={false} />)}
      {/* the two widths, side by side: dimension bars across each track */}
      {mark > 0.01 && (
        <>
          <group position={[0, slabTop + 0.25, ZA + 3]}>
            <Box p={[0, 0, 0]} s={[1.13, 0.06, 0.08]} c="#ffd23a" e="#ffb000" ei={mark * 1.5} shadow={false} />
            {[-0.565, 0.565].map((x) => <Box key={x} p={[x, -0.1, 0]} s={[0.05, 0.3, 0.08]} c="#ffd23a" e="#ffb000" ei={mark * 1.5} shadow={false} />)}
          </group>
          <group position={[0, TOP + 0.4, ZB - 1.5]}>
            <Box p={[0, 0, 0]} s={[1.5, 0.06, 0.08]} c="#5ad8ff" e="#1ea8ff" ei={mark * 1.5} shadow={false} />
            {[-0.75, 0.75].map((x) => <Box key={x} p={[x, -0.1, 0]} s={[0.05, 0.3, 0.08]} c="#5ad8ff" e="#1ea8ff" ei={mark * 1.5} shadow={false} />)}
          </group>
        </>
      )}
      {/* a buffer stop at the end of the narrow track while the problem is shown */}
      {b === 1 && (
        <group position={[0, slabTop, ZA + 0.6]}>
          <Box p={[0, 0.5, 0]} s={[1.8, 0.35, 0.4]} c="#c2272d" />
          {[-0.6, 0.6].map((x) => <Box key={x} p={[x, 0.25, 0.3]} s={[0.15, 0.6, 0.8]} c="#5a5f66" />)}
        </group>
      )}
      {/* water spray over the wheels as a train passes */}
      {(b === 0 || b === 4) && Array.from({length: 40}, (_, i) => {
        const side = i % 2 ? 1 : -1, ph = (t * 1.3 + rand(i)) % 1, z = 104 + (i % 3) * 6 + (rand(i + 3) - 0.5);
        return <mesh key={i} position={[side * (1.8 - ph * 0.9), 0.8 + ph * 0.2 - ph * ph * 0.6, z]}><sphereGeometry args={[0.03, 6, 6]} /><meshBasicMaterial color="#eef6ff" transparent opacity={0.7 * (1 - ph)} /></mesh>;
      })}
      {/* passengers at the platform's south end waving the train through */}
      {[0, 1, 2].map((i) => (
        <PersonReal key={i} pose="melambai" frame={frame + i * 7} position={[3.4 + i * 0.9, 1, 143 + i * 1.6]} rotationY={-Math.PI / 2 - 0.5} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ cameras
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
const sl = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
const hookA = (t: number): Shot => {
  // low between the tracks inside the changer, the train rolling at the camera, a slow push in
  const u = clamp(t / 2.6, -1, 1);  // negative: the loop shot, arriving at frame 0's pose as the video ends
  return {cam: [-2.3, 1.15 + 0.1 * u, 99 + 2 * u], at: [0.1, 1.3 - 0.1 * u, 125], fov: 46, shadow: 40};
};
const shotAt = (tl: TL, t: number): Shot => {
  const b = tl.beat(t), u = (t - tl.from(b)) / (tl.end(b) - tl.from(b));
  if (b === 0) {
    if (t < tl.cutA) return hookA(t);
    // close on the right wheel from the front, dollying along
    const q = clamp((t - tl.cutA) / (tl.end(0) - tl.cutA));
    return {cam: sl([-0.5 + 0.5 * q, 2.3 - 0.1 * q, 2.4 - 0.2 * q]), at: sl([0.5, 0.75, 0]), fov: 42, shadow: 4, stage: true};
  }
  if (b === 1) {
    // at the platform's south end: low behind the buffer stop, rising over the junction of the two gauges
    const q = smooth(clamp((t - tl.from(1)) / (tl.end(1) - tl.from(1))));
    return {cam: mix([-2.3, 3.0, 93], [-2.3, 13, 80], q), at: mix([0.2, 1.2, 128], [0, 0.4, 110], q), fov: 46, shadow: 50};
  }
  if (b === 2) {
    // the whole axle from the front three-quarter, drifting round
    return {cam: sl([3.2 - 3.6 * u, 2.3 + 0.3 * u, -5.4 + 0.4 * u]), at: sl([0, 0.7, 0]), fov: 42, shadow: 5, stage: true};
  }
  if (b === 3) {
    // close on the right lock while it is pressed, through the slide, then back to see both wheels part
    const back = ramp(t, tl.tSlide + tl.dSlide + 0.3, 3.0);
    const camC: V3 = [-0.4 + 0.3 * u, 2.3, 2.5], atC: V3 = [0.5, 0.75, 0];
    return {cam: sl(mix(camC, [-2.0, 2.8, 5.2], back)), at: sl(mix(atC, [0, 0.65, 0], back)), fov: 42, shadow: 5, stage: true};
  }
  // 5: the left lock snapping up, the axle touching down, then the drone, then the loop
  if (t < tl.cut5) {
    const q = clamp((t - tl.from(4)) / (tl.cut5 - tl.from(4))), w = ramp(t, tl.tDown - 0.6, 2.2);
    return {cam: sl(mix([0.5 - 0.3 * q, 2.4, 2.9], [-2.6, 2.3, 4.4], w)), at: sl(mix([-0.55, 0.72, 0], [-0.2, 0.55, 0], w)), fov: 42, shadow: 5, stage: true};
  }
  if (t < tl.tLoop) {
    // drone beside the train leaving the changer, rising, the crossing, the fields and the sea ahead
    const q = smooth(clamp((t - tl.cut5) / (tl.tLoop - tl.cut5))), zf = -tl.kereta[2].front(t);
    return {cam: [9 - 2 * q, 13 + 9 * q, zf + 30 - 6 * q], at: [-4, 0, zf - 30 - 30 * q], fov: 52, shadow: 90};
  }
  return hookA(t - tl.length);
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = shot.stage ? 0.05 : 0.1; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.shadow, st = tl.state(t), b = tl.beat(t);
  return (
    <>
      {shot.stage ? <color attach="background" args={['#0c1016']} /> : <Sky />}
      <fog attach="fog" args={[shot.stage ? '#0c1016' : '#d4e2ec', shot.stage ? 12 : 150, shot.stage ? 60 : 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', shot.stage ? 0.8 : 1.0]} />
      <ambientLight intensity={shot.stage ? 0.7 : 0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - (shot.stage ? 4 : 60), shot.stage ? 9 : 70, f[2] - (shot.stage ? 6 : -45)]} target-position={f} intensity={shot.stage ? 2.6 : 3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? (
        <>
          <pointLight position={[STAGE[0] - 2, 3, STAGE[2] - 3]} intensity={14} distance={14} color="#bcd6ff" />
          <pointLight position={[STAGE[0] + 2.5, 2.5, STAGE[2] - 2]} intensity={10} distance={12} color="#ffe2c0" />
          <Stage s={st} t={t} spray={b === 0 || b === 3} />
        </>
      ) : (
        <DuniaKereta frame={frame} t={t} palangAt={tl.palang} kereta={tl.ada(t)} views={views}>
          {tl.ada(t).map((k, i) => {
            const fr = k.front(t);
            return fr > -720 && fr - k.len < 720 && <Train key={i} path={path1} front={fr} frame={frame} cars={CARS} />;
          })}
          <Instalasi tl={tl} t={t} frame={frame} />
        </DuniaKereta>
      )}
    </>
  );
};

// ------------------------------------------------------------------ one key word on screen at a time
const mm = (w: number) => { const n = Math.round(1067 + 368 * w); return `${Math.floor(n / 1000)}.${String(n % 1000).padStart(3, '0')} mm`; };
const KATA = (tl: TL, t: number): {text: string; c: string; at: number} | null => {
  const b = tl.beat(t);
  if (b === 0) return t >= tl.k0 + 1.4 && t < tl.k0b - 0.8 ? {text: 'KLIK!', c: '#3dff7a', at: tl.k0 + 1.4} : null;
  if (b === 1) return t >= tl.k1 ? {text: '1.067 ≠ 1.435', c: '#ffd23a', at: tl.k1} : null;
  if (b === 2) return t >= tl.k2 + 1.2 ? {text: 'RODA BEBAS BEBAN', c: '#5ab8ff', at: tl.k2 + 1.2} : null;
  if (b === 3) return t >= tl.tSlide ? {text: mm(tl.state(t).w), c: '#ffffff', at: tl.tSlide} : t >= tl.tPress ? {text: 'TERBUKA', c: '#ff9a3a', at: tl.tPress} : null;
  return t >= tl.k4 && t < tl.cut5 ? {text: 'TERKUNCI', c: '#3dff7a', at: tl.k4} : null;
};
const Overlay: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const kata = KATA(tl, t);
  if (!kata) return null;
  const pop = 1 + 0.18 * (1 - Math.min((t - kata.at) / 0.25, 1));
  return (
    <AbsoluteFill style={{pointerEvents: 'none', fontFamily: 'sans-serif'}}>
      <div style={{position: 'absolute', top: 250, width: '100%', textAlign: 'center', fontWeight: 900, fontSize: 92 * pop, color: kata.c,
        textShadow: '0 0 24px rgba(0,0,0,0.6), 0 6px 0 rgba(0,0,0,0.55)', letterSpacing: 2}}>{kata.text}</div>
    </AbsoluteFill>
  );
};

export const PengubahLebarRel: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const t = frame / fps, fr = (s: number) => Math.max(0, Math.round(s * fps));
  const S = (at: number, name: string, v: number, k?: string, dur?: number) =>
    <Sequence key={k ?? `${name}${at}`} from={fr(at)} durationInFrames={dur ? fr(dur) : undefined}><Audio src={staticFile(`sfx/${name}.wav`)} volume={v} /></Sequence>;
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} />
      </ThreeCanvas>
      <Overlay t={t} tl={tl} />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.4} /></Sequence>
      {S(0, 'kereta', 0.3, 'k0', 2.6)}
      {/* 1: the wheel slides (machine) and snaps locked (metal klik), and back */}
      {S(tl.k0 - 0.05, 'machine', 0.3, 'm0', 1.5)}
      {S(tl.k0 + 1.38, 'metal', 0.45, 'c0')}
      {S(tl.k0b - 0.05, 'machine', 0.25, 'm0b', 1.5)}
      {S(tl.k0b + 1.38, 'metal', 0.4, 'c0b')}
      {/* 2: the gauges do not match */}
      {S(tl.k1 - 0.05, 'wrong', 0.3)}
      {/* 3: the guide rails rise, the weight comes off */}
      {S(tl.k2 - 0.05, 'riser', 0.3)}
      {/* 4: the pin pressed open, the slide, the counter */}
      {S(tl.tPress - 0.02, 'pop', 0.35)}
      {S(tl.k3 - 0.05, 'machine', 0.3, 'm3', tl.dSlide)}
      {S(tl.k3 + 0.2, 'clock', 0.2, 'cl3')}
      {/* 5: locked again (klik), the wheels down, the train rolls on */}
      {S(tl.k4 - 0.03, 'metal', 0.45, 'c4')}
      {S(tl.k4 + 0.15, 'correct', 0.3)}
      {S(tl.tDown + 0.8, 'hit', 0.2)}
      {S(tl.cut5, 'kereta', 0.3, 'k5', tl.tLoop - tl.cut5)}
      {/* a quiet whoosh on every cut */}
      {[tl.cutA, tl.from(1), tl.from(2), tl.from(3), tl.from(4), tl.cut5, tl.tLoop].map((c, i) => S(c, 'whoosh', 0.15, `w${i}`))}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
