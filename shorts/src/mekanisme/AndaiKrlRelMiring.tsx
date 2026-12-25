import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {KeretaIndonesia, panjangKereta} from '../kit3d/kereta/armada';
import {Pemeran} from '../kit3d/tokoh/pemeran';
import {Naskah, Path, Rod, TOP, captionLines, viewsOf} from './dunia';
import {DuniaKereta, palangFor} from './duniaKereta';

// "Andai KRL 350 ton diparkir tanpa rem di rel yang dimiringkan pelan-pelan": an empty 12-car KRL (cli125) stands on one
// long straight track on a dark explainer stage (x = 5000, inside DuniaKereta but far beyond its world). The track is a
// steel girder hinged at its low end (x = 0); a giant screw jack under its high end (behind the train's tail) lifts it.
// The slope g is kept in mm per metre (real); the wide hook draws it 20x exaggerated (labelled), lines 2 and 3 are true.
// 1 hook: low and close on the tail bogie, the camera backs up and away while the jack's thread turns and the rail rises.
// 2 two guesses are crossed out; the camera pushes into a level-laser gauge on the rail's side: a 1 m yellow ruler with a
//   level green beam from its low end; at its high end a mm scale shows how far the beam has dropped: 0,5 ... 2,4 mm,
//   the wheels shiver and the ballast pebbles slip at each half millimetre; a red limit line at 2,5.
// 3 at the high end, true scale: the counter breaks 2,5, the line turns green, the KRL creeps off downhill on its own and
//   comes to rest against a sand mound; a red-white pole beside a passenger: the rail at the tail is up by ~60 cm, knee
//   height; the jack winds down, the rail lies flat, a short fade and the camera is back at frame 0 (loop). Nobody aboard.

const STAGE: V3 = [5000, 0, 0];
const JENIS = 'krl_cli125', LEN = panjangKereta(JENIS);   // 12 cars, ~240 m
const FLOOR = -2.0;            // the stage floor
const PIV = -0.6;              // the girder's underside and its hinge
const RH0 = TOP + 0.146;       // rail head, flat
const EX = 20;                 // the hook's exaggeration
const PITCH = 0.1;             // the jack's thread
const RZ = 0.75;               // rail centre off the track's middle
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / Math.max(d, 1e-3), 0), 1));
const clamp = (x: number, a: number, b: number) => Math.min(Math.max(x, a), Math.max(a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const fmt = (g: number) => (Math.floor(g * 10 + 1e-6) / 10).toFixed(1).replace('.', ',');

// a flat-track point (x, y) once the girder is turned by th about its hinge (stage coordinates)
const toWorld = (x: number, y: number, th: number): [number, number] => {
  const dy = y - PIV, c = Math.cos(th), s = Math.sin(th);
  return [x * c - dy * s, PIV + x * s + dy * c];
};

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length, a1 = at(1), a2 = at(2);
  const E = L - 0.8;                                  // the loop tail: frame 0's picture again
  const K = Math.max(key(2), a2 + 0.3);  // the answer (never before the key word): the counter breaks 2,5, the train moves
  // after the answer: the creep, the push in to the pole and the passenger, a hold on "knee height", then the jack winds
  // down; the jack waits until the close-up has been seen (the creep is shortened first when time is tight)
  const CD = clamp(0.25 * (E - K), 0.6, 1.2);         // the push in
  const HOLD = clamp(0.2 * (E - K), 0.5, 1.0);        // the close-up held, answer on screen
  const WD = 0.5;                                     // the wind-down's minimum
  const S = K + clamp(E - K - 0.25 - CD - HOLD - WD, 1.0, 2.4);  // the train has come to rest
  const F = K + 0.55 * (S - K);                       // line 3: the cut to the train's front and the sand mound
  const C = S + 0.25;                                 // line 3: back at the high end, in to the pole and the passenger
  const D0 = Math.min(Math.max(C + CD + HOLD, E - 1.0), E - 0.3);  // the jack winds down (after the close-up)
  const WDN = Math.min(0.85, E - D0);                 // the wind-down, over by the loop tail
  const D = clamp(1.6 * (S - K), 2.5, 10);           // how far it creeps
  const P1 = clamp(key(1) + 0.5, a1 + 1.6, a2 - 2.6); // line 2: the push into the gauge
  const c2 = a2 - 0.3;                                // line 2's creep reaches 2,4 here
  const g = (t: number) => {
    if (t < 0 || t >= E) return 0;
    if (t < a1) return 0.5 * Math.min(Math.max((t - 0.1) / (a1 - 0.4), 0), 1) ** 0.9;
    if (t < a2) return 0.5 + 1.9 * Math.min((t - a1) / (c2 - a1), 1) ** 1.15;
    if (t < K) return 2.4 + 0.05 * Math.min((t - a2) / Math.max(K - a2, 0.1), 1);
    return 2.5 * (1 - ramp(t, D0, WDN));
  };
  // the half millimetres of line 2: a click, the wheels shiver, the pebbles slip
  const steps = [1.0, 1.5, 2.0].map((v) => a1 + (c2 - a1) * ((v - 0.5) / 1.9) ** (1 / 1.15));
  const shiver = (t: number) => (t >= E ? 0 : [...steps, K].reduce((s, ti) => s + (t >= ti ? Math.exp(-(t - ti) * 7) * Math.sin((t - ti) * 55) * 0.02 : 0), 0));
  const slip = (t: number) => (t >= E ? 0 : steps.filter((s) => t >= s).length + (t >= K ? 1 : 0));
  const roll = (t: number) => (t < K || t >= E ? 0 : D * ramp(t, K, S - K) ** 1.3);
  const FX0 = 4 + D;            // the train's front, parked (it rolls towards x = 4, the sand mound)
  const XT = FX0 + LEN;         // its tail
  return {at, key, length: L, E, K, D0, S, F, C, CD, D, P1, g, steps, shiver, slip, roll, FX0, XT,
    XJ: XT + 3.4, XP: XT + 3.6, XR0: XT + 1.0, XR1: XT + 2.0, XB: XT + 6.5};
};
type TL = ReturnType<typeof timeline>;
// line 3's push in to the pole and the passenger, once the train has been seen creeping off and resting on the mound
const closeK = (tl: TL, t: number) => (t < tl.C ? 0 : ramp(t, tl.C, tl.CD));
const hookT = (tl: TL, t: number) => (t >= tl.E ? t - tl.E - 0.8 : t);  // the tail runs into frame 0

// ------------------------------------------------------------------ textures
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
// the 1 m ruler: mm ticks, cm numbers
const rulerTex = () => canvasTex(4096, 128, (g) => {
  g.fillStyle = '#ffd21a'; g.fillRect(0, 0, 4096, 128);
  g.fillStyle = '#111';
  for (let mm = 0; mm <= 1000; mm++) {
    const x = mm * 4.08 + 2, h = mm % 10 === 0 ? 60 : mm % 5 === 0 ? 40 : 24;
    g.fillRect(x, 0, mm % 10 === 0 ? 3 : 2, h);
  }
  g.font = 'bold 40px sans-serif'; g.textAlign = 'center';
  for (let cm = 10; cm < 100; cm += 10) g.fillText(`${cm}`, cm * 40.8, 112);
});
// the gauge's mm scale: 16 mm tall, zero 3 mm from the top, numbers downwards, a limit line at 2,5 (red, then green)
const SCALE_W = 0.012, SCALE_H = 0.016, SCALE_ZERO = 0.003;
const scaleTex = (ok: boolean) => canvasTex(384, 512, (g) => {
  const px = 512 / 16;  // per mm
  g.fillStyle = '#ffd21a'; g.fillRect(0, 0, 384, 512);
  g.fillStyle = '#111'; g.font = 'bold 34px sans-serif'; g.textBaseline = 'middle';
  for (let mm = -3; mm <= 13; mm += 0.5) {
    const y = (mm + 3) * px, whole = Math.abs(mm % 1) < 1e-6;
    g.fillRect(0, y - (whole ? 2 : 1), whole ? 150 : 80, whole ? 4 : 2);
    if (whole && mm >= 0 && mm <= 6) g.fillText(`${mm}`, 170, y);
  }
  g.font = 'bold 26px sans-serif'; g.fillText('mm', 250, 1.5 * px);
  g.fillStyle = ok ? '#18c44a' : '#e0241b';
  g.fillRect(0, 5.5 * px - 4, 384, 8);
});
const poleTex = () => canvasTex(64, 256, (g) => {
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#f4f4f4' : '#d8261e'; g.fillRect(0, 256 - (i + 1) * (256 / 12), 64, 256 / 12); }
});

// a rail's cross-section, extruded along x
const railGeo = (len: number) => {
  const s = new THREE.Shape();
  const P: [number, number][] = [[-0.065, 0], [0.065, 0], [0.065, 0.012], [0.012, 0.03], [0.009, 0.1], [0.036, 0.108], [0.036, 0.146],
    [-0.036, 0.146], [-0.036, 0.108], [-0.009, 0.1], [-0.012, 0.03], [-0.065, 0.012]];
  P.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  const g = new THREE.ExtrudeGeometry(s, {depth: len, bevelEnabled: false});
  g.rotateY(Math.PI / 2);  // extrusion along +x
  return g;
};
const ballastGeo = (len: number) => {
  const s = new THREE.Shape();
  [[-1.6, 0], [1.6, 0], [1.25, 0.24], [-1.25, 0.24]].forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  const g = new THREE.ExtrudeGeometry(s, {depth: len, bevelEnabled: false});
  g.rotateY(Math.PI / 2);
  return g;
};
const helixGeo = () => {
  const pts: THREE.Vector3[] = [], turns = 40, R = 0.25;
  for (let i = 0; i <= turns * 40; i++) { const a = (i / 40) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * R, -(i / 40) * PITCH, Math.sin(a) * R)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), turns * 40, 0.035, 6, false);
};
const jackGeo = () => {
  const P: [number, number][] = [[0, 0], [1.15, 0], [1.15, 0.14], [0.85, 0.22], [0.66, 0.38], [0.6, 0.82], [0.72, 0.86], [0.72, 1.0], [0.3, 1.0], [0, 1.0]];
  return new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r, y)), 40);
};

// ------------------------------------------------------------------ the stage
const Stage: React.FC<{t: number; frame: number; tl: TL; th: number; real: boolean}> = ({t, frame, tl, th, real}) => {
  const {XA, len} = useMemo(() => ({XA: -3, len: tl.XB + 3}), [tl]);
  const geo = useMemo(() => ({rail: railGeo(len), bed: ballastGeo(len), helix: helixGeo(), jack: jackGeo()}), [len]);
  const tex = useMemo(() => ({ruler: rulerTex(), red: scaleTex(false), green: scaleTex(true), pole: poleTex()}), []);
  const sleepers = useMemo(() => Array.from({length: Math.floor(len / 0.65)}, (_, i) => ({p: [XA + 0.3 + i * 0.65, TOP - 0.08, 0] as V3})), [XA, len]);
  const ribs = useMemo(() => Array.from({length: Math.floor(len / 5)}, (_, i) => [-1.02, 1.02].map((z) => ({p: [XA + 2.5 + i * 5, PIV + 0.3, z] as V3}))).flat(), [XA, len]);
  const pebbles = useMemo(() => Array.from({length: 36}, (_, i) => ({x: tl.XT - 6 + rand(i * 3) * 8, z: (i % 2 ? 1 : -1) * (1.2 + rand(i * 5 + 1) * 0.28), r: 0.035 + rand(i * 7 + 2) * 0.03})), [tl]);
  const g = tl.g(t), ok = t >= tl.K && t < tl.E;
  // the train: front along a path that runs towards -x on the girder (s = -x)
  const path: Path = (s) => ({x: -s, z: 0, yaw: 0});
  const front = tl.FX0 - tl.roll(t) + tl.shiver(t);
  // the jack: its saddle under the girder's underside, the thread turning as it rises
  const [, yTop] = toWorld(tl.XJ, PIV, th);
  const rise = yTop - PIV, spin = (rise / PITCH) * Math.PI * 2;
  // the level beam: from the laser on the ruler's low end, level in the world
  const yb = RH0 + 0.012 + 0.004;
  const [bx0, by0] = toWorld(tl.XR0 + 0.02, yb, th), [bx1] = toWorld(tl.XR1, yb, th);
  // the pole: the rail head's height at the pole, above the flat level (the platform's top)
  const [, rhP] = toWorld(tl.XP, RH0, th);
  const mark = Math.max(rhP, RH0);
  const slip = tl.slip(t);
  return (
    <group position={STAGE}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[150, FLOOR, 0]} receiveShadow><planeGeometry args={[1400, 600]} /><meshStandardMaterial color="#161c25" roughness={0.85} /></mesh>
      {/* the hinge at the low end */}
      {[-1.55, 1.55].map((z) => <Box key={z} p={[0, (FLOOR + PIV) / 2, z]} s={[0.9, PIV - FLOOR, 0.3]} c="#3a4452" m={0.5} r={0.4} />)}
      <mesh position={[0, PIV, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.16, 0.16, 3.5, 20]} /><meshStandardMaterial color="#c9ced3" metalness={0.9} roughness={0.25} /></mesh>

      {/* the girder, the track and the train: one group turned about the hinge */}
      <group position={[0, PIV, 0]} rotation={[0, 0, th]}>
        <group position={[0, -PIV, 0]}>
          <Box p={[XA + len / 2, PIV + 0.04, 0]} s={[len, 0.08, 2.9]} c="#2c3846" m={0.6} r={0.4} />
          <Box p={[XA + len / 2, -0.08, 0]} s={[len, 0.08, 2.9]} c="#2c3846" m={0.6} r={0.4} />
          {[-1.02, 1.02].map((z) => <Box key={z} p={[XA + len / 2, PIV + 0.3, z]} s={[len, 0.44, 0.05]} c="#36475a" m={0.6} r={0.4} />)}
          <Many at={ribs}><boxGeometry args={[0.08, 0.44, 0.12]} /><meshStandardMaterial color="#e0b12a" metalness={0.4} roughness={0.5} /></Many>
          <mesh geometry={geo.bed} position={[XA, -0.04, 0]} receiveShadow><meshStandardMaterial color="#77716a" roughness={1} /></mesh>
          <Many at={sleepers} shadow><boxGeometry args={[0.24, 0.16, 2.5]} /><meshStandardMaterial color="#8c8a86" roughness={0.9} /></Many>
          {[-RZ, RZ].map((z) => <mesh key={z} geometry={geo.rail} position={[XA, TOP, z]} castShadow receiveShadow><meshStandardMaterial color="#b8bec5" metalness={0.85} roughness={0.3} /></mesh>)}
          {/* pebbles on the ballast shoulder by the tail: they slip downhill at each half millimetre */}
          {pebbles.map((p, i) => (
            <mesh key={i} position={[p.x - slip * 0.012 * (1 + (i % 3)), 0.24 + p.r * 0.6 + Math.abs(tl.shiver(t)) * 0.4, p.z]} castShadow>
              <dodecahedronGeometry args={[p.r, 0]} /><meshStandardMaterial color={i % 3 ? '#9a948a' : '#6d675f'} roughness={1} />
            </mesh>
          ))}
          {/* the sand mound at the low end, where the train comes to rest */}
          <group position={[tl.FX0 - tl.D - 1.7, 0.2, 0]}>
            <mesh scale={[1.8, 0.75, 1.5]} castShadow receiveShadow><sphereGeometry args={[1, 24, 14]} /><meshStandardMaterial color="#dcc89a" roughness={1} /></mesh>
            <mesh position={[-0.9, -0.05, 0.4]} scale={[1.3, 0.5, 1.2]} receiveShadow><sphereGeometry args={[1, 18, 10]} /><meshStandardMaterial color="#d2bd8c" roughness={1} /></mesh>
          </group>
          <Box p={[tl.FX0 - tl.D - 3.2, 0.9, 0]} s={[0.3, 1.0, 2.6]} c="#c8312a" />
          <KeretaIndonesia jenis={JENIS} path={path} front={-front} frame={frame} />
          {/* the 1 m ruler on the near rail's outer side, the laser at its low end, the mm scale at its high end */}
          <group position={[0, 0, RZ + 0.11]}>
            <mesh position={[(tl.XR0 + tl.XR1) / 2, RH0 + 0.003, 0]} receiveShadow><boxGeometry args={[1.0, 0.006, 0.05]} /><meshStandardMaterial color="#ffd21a" roughness={0.5} /></mesh>
            <mesh position={[(tl.XR0 + tl.XR1) / 2, RH0 + 0.0062, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.0, 0.05]} /><meshStandardMaterial map={tex.ruler} roughness={0.5} /></mesh>
            {/* the bracket down to the rail foot */}
            <Box p={[(tl.XR0 + tl.XR1) / 2, TOP + 0.07, -0.04]} s={[1.0, 0.14, 0.01]} c="#3d4147" m={0.6} />
            {/* the laser: a little black box with a green lens */}
            <Box p={[tl.XR0 + 0.0, yb, 0.004]} s={[0.035, 0.02, 0.03]} c="#1d2024" m={0.3} />
            <mesh position={[tl.XR0 + 0.019, yb, 0.012]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.004, 0.004, 0.004, 12]} /><meshStandardMaterial color="#58ff7a" emissive="#2bff5a" emissiveIntensity={2} /></mesh>
            {/* the scale's post and the scale itself (zero at the laser's height above the ruler) */}
            <Box p={[tl.XR1 - 0.004, RH0 + 0.0, -0.002]} s={[0.006, 0.04, 0.006]} c="#3d4147" m={0.6} />
            <mesh position={[tl.XR1, yb + SCALE_ZERO - SCALE_H / 2, 0.004]}>
              <planeGeometry args={[SCALE_W, SCALE_H]} /><meshStandardMaterial map={ok ? tex.green : tex.red} roughness={0.5} emissive="#ffffff" emissiveIntensity={0.15} emissiveMap={ok ? tex.green : tex.red} />
            </mesh>
          </group>
        </group>
      </group>
      {/* the level beam (world-level) and its spot on the scale */}
      <mesh position={[(bx0 + bx1) / 2, by0, RZ + 0.11 + 0.012]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.00025, 0.00025, bx1 - bx0, 6]} /><meshBasicMaterial color="#5dff7e" toneMapped={false} />
      </mesh>
      <mesh position={[bx1 - 0.0005, by0, RZ + 0.11 + 0.0045]}><circleGeometry args={[0.0006, 16]} /><meshBasicMaterial color="#b8ffc6" toneMapped={false} /></mesh>

      {/* the screw jack: base and body (lathe), the turning thread lit orange, the saddle, the handwheel */}
      <group position={[tl.XJ, FLOOR, 0]}>
        <mesh geometry={geo.jack} castShadow receiveShadow><meshStandardMaterial color="#59626e" metalness={0.6} roughness={0.35} /></mesh>
        <group position={[0, yTop - 0.18 - FLOOR, 0]} rotation={[0, spin, 0]}>
          <mesh position={[0, -2, 0]}><cylinderGeometry args={[0.23, 0.23, 4, 24]} /><meshStandardMaterial color="#8f969e" metalness={0.8} roughness={0.3} /></mesh>
          <mesh geometry={geo.helix} castShadow><meshStandardMaterial color="#ff9a2a" emissive="#ff6a00" emissiveIntensity={0.9} metalness={0.5} roughness={0.3} /></mesh>
        </group>
        <Box p={[0, yTop - 0.09 - FLOOR, 0]} s={[1.1, 0.18, 1.1]} c="#2b3036" m={0.6} />
        {/* the gearbox on its side and the handwheel, turning with the screw */}
        <Box p={[0, 0.62, 0.78]} s={[0.5, 0.42, 0.34]} c="#4a525c" m={0.6} r={0.4} />
        <group position={[0, 0.62, 1.12]} rotation={[0, 0, -spin * 0.5]}>
          <mesh><torusGeometry args={[0.42, 0.045, 12, 40]} /><meshStandardMaterial color="#e0362c" metalness={0.4} roughness={0.4} /></mesh>
          {[0, 1, 2, 3].map((i) => <mesh key={i} rotation={[0, 0, (i * Math.PI) / 4]}><boxGeometry args={[0.84, 0.04, 0.04]} /><meshStandardMaterial color="#c9ced3" metalness={0.8} roughness={0.3} /></mesh>)}
          <mesh position={[0.42, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.24, 10]} /><meshStandardMaterial color="#1d2024" /></mesh>
        </group>
      </group>

      {/* the walkway beside the high end (its top = the flat rail head), the measuring pole and a passenger */}
      <Box p={[tl.XT + 3, (FLOOR + RH0) / 2, -2.95]} s={[14, RH0 - FLOOR, 2.4]} c="#8d939b" r={0.8} />
      <Box p={[tl.XT + 3, RH0 + 0.003, -1.82]} s={[14, 0.008, 0.14]} c="#f2c214" shadow={false} />
      <group position={[tl.XP, RH0, -1.95]}>
        <mesh position={[0, 0.6, 0]} castShadow><cylinderGeometry args={[0.045, 0.045, 1.2, 16]} /><meshStandardMaterial map={tex.pole} roughness={0.5} /></mesh>
        <mesh position={[0, -0.01, 0]}><cylinderGeometry args={[0.16, 0.18, 0.03, 20]} /><meshStandardMaterial color="#2b3036" /></mesh>
        {/* the marker at the rail head's height, joined to the rail */}
        <mesh position={[0, mark - RH0, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.075, 0.018, 10, 24]} /><meshStandardMaterial color="#3cff6e" emissive="#22e050" emissiveIntensity={real ? 1.4 : 0.6} /></mesh>
      </group>
      <Rod a={[tl.XP, mark, -1.95]} b={[tl.XP, mark, -RZ]} r={0.012} c="#3cff6e" glow={0} />
      <Pemeran siapa="pemuda" pose={ok ? 'menunjuk' : 'berdiri'} expr={ok ? 'kaget' : 'biasa'} frame={frame} position={[tl.XP + 0.7, RH0, -2.35]} rotationY={0.35} />
    </group>
  );
};

// ------------------------------------------------------------------ cameras: one shot per line, moving all through it
type Shot = {cam: V3; at: V3; fov: number; shadow: number; near: number; real: boolean; stage: true};
const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
const thOf = (tl: TL, t: number, real: boolean) => (tl.g(t) / 1000) * (real ? 1 : EX);
const hookShot = (tl: TL, t: number): Shot => {
  const ht = hookT(tl, t), p = clamp(ht / 1.5, -1, 1), b = ramp(ht, 1.0, clamp(tl.at(1) - 2.5, 1.5, 2.6));
  const drift = Math.max(0, ht - 3.6) * 0.35;  // after that a slow slide sideways so the shot never freezes
  const [, yT] = toWorld(tl.XT, RH0, thOf(tl, t, false));
  const half = (yT - RH0) * 0.5;  // the camera follows the rising tail only halfway: the rail is seen to rise
  const e = smooth((p + 1) / 2);   // 0 at the tail's start, 0.5 at frame 0, 1 at 1.5 s
  // from low beside the tail bogie, back along the track past the jack: the jack in front, the tail, the rail running down
  const c0: V3 = [tl.XT + lerp(0.6, 3.5, e), RH0 + lerp(0.2, 0.6, e) + half, lerp(2.0, 2.5, e)], a0: V3 = [tl.XT - 3.2, RH0 + 0.5 + half * 1.4, 0.4];
  // then up and behind the tail, looking down the track: the 12 cars recede along the one long rail in the middle band,
  // the turning jack close below them, under the caption band
  const c1: V3 = [tl.XT + 16 - drift, RH0 + 3.4 + half + drift * 0.2, 4.8 + drift * 0.4], a1: V3 = [tl.XT - 10, RH0 - 1.7 + half * 0.5, -1.2];
  const v = (a: V3, c: V3): V3 => [lerp(a[0], c[0], b), lerp(a[1], c[1], b), lerp(a[2], c[2], b)];
  return {cam: st(v(c0, c1)), at: st(v(a0, a1)), fov: lerp(52, 48, b), shadow: 30, near: 0.05, real: false, stage: true};
};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => [
  {from: 0, look: (_u, t) => hookShot(tl, t)},
  // 2 true scale: beside the tail while the guesses are crossed out, then in to the gauge's scale, creeping closer
  {from: tl.at(1) - 0.1, look: (u, t) => {
    const th = thOf(tl, t, true);
    const [, yT] = toWorld(tl.XT, RH0, th);
    const wide = {cam: [tl.XT + 7.5 - 1.2 * u, yT + 1.4, 6.2 - 0.8 * u] as V3, at: [tl.XT + 0.5, yT + 0.3, 0] as V3, fov: 50};
    const [gx, gy] = toWorld(tl.XR1, RH0 + 0.012 + 0.004 - 0.002, th), gz = RZ + 0.11;
    const c = Math.max(0, (t - tl.P1 - 1.3) / Math.max(tl.at(2) - tl.P1 - 1.3, 0.5));
    const near = {cam: [gx + 0.012, gy + 0.003, gz + 0.06 - 0.012 * c] as V3, at: [gx - 0.001, gy, gz] as V3, fov: 34};
    const k = ramp(t, tl.P1, 1.3), kk = k ** 0.35;  // log-ish: most of the distance early, a gentle landing
    const v = (a: V3, b: V3): V3 => [lerp(a[0], b[0], kk), lerp(a[1], b[1], kk), lerp(a[2], b[2], kk)];
    return {cam: st(v(wide.cam, near.cam)), at: st(v(wide.at, near.at)), fov: lerp(wide.fov, near.fov, k), shadow: k > 0.9 ? 1 : 20,
      near: k > 0.5 ? 0.004 : 0.05, real: true, stage: true};
  }},
  // 3 true scale at the high end: the tail, the jack, the pole and the passenger; the train creeps off downhill
  {from: tl.at(2) - 0.1, look: (u, t) => {
    const th = thOf(tl, t, true);
    const [, yT] = toWorld(tl.XT, RH0, th);
    // wide on the tail, the jack, the pole and the passenger; after the answer, in to the pole at the passenger's knee
    const rl = tl.roll(t);
    if (t >= tl.F && t < tl.C) {
      // the front: the KRL creeps in from the right and comes to rest against the sand mound (its front stops at x = 4)
      // aimed high so the mound and the cab sit in the lower half, below the answer text
      const ax = lerp(tl.FX0 - tl.D + 0.8, tl.FX0 - tl.D - 0.3, ramp(t, tl.F, tl.C - tl.F));
      return {cam: st([ax - 2, RH0 + 2.2, 18]), at: st([ax, RH0 + 1.5, 0]), fov: 42, shadow: 25, near: 0.05, real: true, stage: true};
    }
    const k = closeK(tl, t);
    // the wide on the high end: once the train moves the aim slides after its tail, the gap to the jack opening
    const c0: V3 = [tl.XT + 16 - 1.5 * u - 0.5 * rl, RH0 + 2.2 + 0.3 * (yT - RH0), 6], a0: V3 = [tl.XT + 3 - 0.8 * rl, RH0 + 0.4, -1.5];
    // aimed a little high so the passenger's head sits below the answer text in the upper third
    const c1: V3 = [tl.XT + 8.5, RH0 + 1.45, 2.6], a1: V3 = [tl.XT + 3.9, RH0 + 0.85, -2.0];
    const v = (a: V3, c: V3): V3 => [lerp(a[0], c[0], k), lerp(a[1], c[1], k), lerp(a[2], c[2], k)];
    return {cam: st(v(c0, c1)), at: st(v(a0, a1)), fov: 42,
      shadow: 25, near: 0.05, real: true, stage: true};
  }},
  // the loop tail: back at the tail bogie, as at frame 0
  {from: tl.E, look: (_u, t) => hookShot(tl, t)},
];
const shotAt = (tl: TL, t: number) => {
  const shots = shotsOf(tl);
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].from) i++;
  const end = shots[i + 1]?.from ?? tl.length;
  return shots[i].look((t - shots[i].from) / (end - shots[i].from), t);
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = shot.near; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.shadow;
  return (
    <>
      <color attach="background" args={['#0b1017']} />
      <fog attach="fog" args={['#0b1017', 60, 420]} />
      <hemisphereLight args={['#dbe8ff', '#3a3630', 0.9]} />
      <ambientLight intensity={0.7} color="#fff8ee" />
      <directionalLight position={[f[0] + 40, f[1] + 70, f[2] + 45]} target-position={f} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {/* the shared world, far behind; the stage stands 5 km away from it */}
      <DuniaKereta frame={frame} t={t} palangAt={(u) => palangFor([], u)} kereta={[]} views={views}>
        <Stage t={t} frame={frame} tl={tl} th={thOf(tl, t, shot.real)} real={shot.real} />
      </DuniaKereta>
    </>
  );
};

// ------------------------------------------------------------------ text on screen
const stroke = {WebkitTextStroke: '10px #000', paintOrder: 'stroke fill' as const};
const Card: React.FC<{text: string; inn: number; cross: number; out: number; y: number; side: 1 | -1}> = ({text, inn, cross, out, y, side}) => (
  <div style={{position: 'absolute', top: y, left: 0, width: '100%', display: 'flex', justifyContent: 'center',
    transform: `translateX(${side * (1 - inn) * 1100 + side * out * -1100}px) rotate(${side * -3}deg)`}}>
    <div style={{position: 'relative', background: '#f7f4ea', borderRadius: 22, padding: '18px 40px', boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
      fontFamily: 'Anton', fontSize: 78, color: '#1a1c20', letterSpacing: 1}}>
      {text}
      {cross > 0.01 && [45, -45].map((a) => (
        <div key={a} style={{position: 'absolute', left: '50%', top: '50%', width: `${110 * cross}%`, height: 16, background: '#e0241b', borderRadius: 8,
          transform: `translate(-50%, -50%) rotate(${a * 0.32}deg)`}} />
      ))}
    </div>
  </div>
);
const Overlay: React.FC<{tl: TL; fps: number; tanya: string; angka: string}> = ({tl, fps, tanya, angka}) => {
  const frame = useCurrentFrame(), t = frame / fps;
  const pop = (from: number) => spring({frame: frame - Math.round(from * fps), fps, config: {damping: 9, stiffness: 190}});
  const a1 = tl.at(1), a2 = tl.at(2), k1 = tl.key(1);
  const g = tl.g(t), ok = t >= tl.K && t < tl.D0;
  const big = t < a1 || t >= tl.E;
  const last = [...tl.steps, tl.K].filter((s) => s <= t && t < tl.E).reduce((a, b) => Math.max(a, b), -9);
  const bump = 1 + 0.22 * Math.max(0, 1 - (t - last) * 4);
  const answer = ok ? pop(tl.K) : 0, sub = ok && t >= tl.K + 1.3 ? pop(tl.K + 1.3) : 0;
  const kc = closeK(tl, t);  // the answer moves up out of the passenger's face as the camera pushes in
  const fadeA = 1 - ramp(t, tl.D0 - 0.15, 0.3);  // the answer leaves as the jack starts winding down
  const fade = Math.max(0, 1 - Math.abs(t - tl.E) / 0.35);
  const c1 = t >= a1 && t < a2 ? pop(a1 + 0.15) : 0, c2 = t >= a1 && t < a2 ? pop(a1 + 0.8) : 0;
  const x = t >= k1 ? ramp(t, k1, 0.3) : 0, out = ramp(t, tl.P1 + 0.2, 0.5);
  const col = ok ? '#3ee06a' : g >= 2 ? '#ff9a2a' : '#ffffff';
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {big && (
        <div style={{position: 'absolute', top: 110, width: '100%', textAlign: 'center', fontFamily: 'Anton', fontSize: 150, lineHeight: 1.02, color: '#fff', letterSpacing: 2, padding: '0 50px', ...stroke}}>
          {tanya}
        </div>
      )}
      {!big && t < tl.K && (
        <div style={{position: 'absolute', top: 60, left: 50, fontFamily: 'Anton', fontSize: 52, color: '#fff', letterSpacing: 1, ...stroke, WebkitTextStroke: '6px #000'}}>{tanya}</div>
      )}
      <div style={{position: 'absolute', top: big ? 600 : 150, right: 50, transform: `scale(${bump})`, transformOrigin: '100% 50%',
        background: 'rgba(12,16,22,0.78)', borderRadius: 24, padding: '6px 26px', display: 'flex', alignItems: 'baseline', gap: 16, border: `4px solid ${ok ? '#3ee06a' : 'transparent'}`}}>
        <span style={{fontFamily: 'Anton', fontSize: 44, color: '#e8e2d0', letterSpacing: 2}}>MM PER METER</span>
        <span style={{fontFamily: 'Anton', fontSize: 96, color: col, minWidth: 140, textAlign: 'right'}}>{fmt(g)}</span>
      </div>
      {/* the two guesses, crossed out on the key word */}
      {c1 > 0.01 && out < 0.99 && <Card text="SECURAM TANJAKAN JALAN?" inn={c1} cross={x} out={out} y={640} side={-1} />}
      {c2 > 0.01 && out < 0.99 && <Card text="SETINGGI RUMAH?" inn={c2} cross={x} out={out} y={880} side={1} />}
      {answer > 0.01 && (
        <div style={{position: 'absolute', top: lerp(400, 325, kc), width: '100%', transform: `scale(${answer})`, opacity: Math.min(answer * 1.5, 1) * fadeA,
          textAlign: 'center', fontFamily: 'Anton', fontSize: lerp(150, 96, kc), whiteSpace: kc > 0.5 ? 'nowrap' : 'normal', lineHeight: 1.0, color: '#FFD400', letterSpacing: 2, padding: '0 40px', ...stroke}}>
          {angka}
        </div>
      )}
      {sub > 0.01 && (
        <div style={{position: 'absolute', top: lerp(730, 440, kc), width: '100%', transform: `scale(${sub})`, opacity: fadeA, textAlign: 'center',
          fontFamily: 'Anton', fontSize: lerp(84, 70, kc), color: '#fff', letterSpacing: 2, ...stroke, WebkitTextStroke: '8px #000'}}>
          240 m → 60 cm
        </div>
      )}
      <div style={{position: 'absolute', top: 1110, width: '100%', textAlign: 'center', fontFamily: 'Anton', fontSize: 34, letterSpacing: 3,
        color: big ? '#ffb02e' : '#9fe3ff', ...stroke, WebkitTextStroke: '5px #000'}}>
        {big ? 'KEMIRINGAN DILEBIH-LEBIHKAN' : 'SKALA NYATA'}
      </div>
      {fade > 0 && <AbsoluteFill style={{background: '#000', opacity: fade}} />}
    </AbsoluteFill>
  );
};

export const AndaiKrlRelMiring: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const at = (s: number) => Math.max(0, Math.round(s * fps));
  return (
    <AbsoluteFill style={{background: '#0b1017'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={frame / fps} tl={tl} />
      </ThreeCanvas>
      <Overlay tl={tl} fps={fps} tanya="SEMIRING APA BARU MELUNCUR?" angka="2,5 MM PER METER" />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.3} /></Sequence>
      {/* line 1: the jack's screw grinding, the question */}
      <Sequence from={0} durationInFrames={at(naskah.lines[1].at)}><Audio src={staticFile('sfx/machine.wav')} volume={0.3} /></Sequence>
      <Sequence from={at(tl.key(0))}><Audio src={staticFile('sfx/question.wav')} volume={0.35} /></Sequence>
      {/* line 2: the guesses are wrong, the counter ticks, a click and the pebbles at each half millimetre */}
      <Sequence from={at(tl.key(1))}><Audio src={staticFile('sfx/wrong.wav')} volume={0.35} /></Sequence>
      <Sequence from={at(tl.P1)} durationInFrames={at(naskah.lines[2].at) - at(tl.P1)}><Audio src={staticFile('sfx/clock.wav')} volume={0.3} /></Sequence>
      {tl.steps.map((s) => <Sequence key={s} from={at(s)}><Audio src={staticFile('sfx/pop.wav')} volume={0.2} /></Sequence>)}
      {/* line 3: the ding of the answer, the wheels' slow hum, the jack winding back */}
      <Sequence from={at(tl.K)}><Audio src={staticFile('sfx/correct.wav')} volume={0.4} /></Sequence>
      <Sequence from={at(tl.K + 0.2)} durationInFrames={at(tl.S - tl.K)}><Audio src={staticFile('sfx/kereta.wav')} volume={0.18} /></Sequence>
      <Sequence from={at(tl.D0)} durationInFrames={at(tl.E - tl.D0 + 0.3)}><Audio src={staticFile('sfx/machine.wav')} volume={0.2} /></Sequence>
      {[naskah.lines[1].at - 0.1, naskah.lines[2].at - 0.1, tl.E].map((s) => <Sequence key={`w${s}`} from={at(s)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.15} /></Sequence>)}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
