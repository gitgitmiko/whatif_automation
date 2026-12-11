import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, V3, smooth} from '../kit3d/core';
import {Baju, PersonReal} from '../kit3d/personReal';
import {SoftCaptions} from '../scene3d';
import {Naskah, Rod, Sky, Train, captionLines, viewsOf} from './dunia';
import {DuniaKereta, Kereta, palangFor, path1, path2, trainLen} from './duniaKereta';

// Detachable gondola: the haul cable never stops, yet the cabins crawl through the stations.
// 1 hook: beside the running cable at the mouth of an elevated gondola station by the railway station, a cabin rushes
//   in, its grip opens (orange), the tyres brake it to a crawl in front of the waiting passengers; the cable runs on.
// 2 drone pulls back: one cable loop over the tracks and the kampung to a second station on the beach, many cabins.
// 3 the dark stage: the grip, big: fixed jaw, moving jaw on a pivot, lever with a roller, a stack of disc springs; on the
//   key word the spring extends and the jaws bite the cable (green).
// 4 the stage: the station's guide rail slides in, rides the roller down, the spring is squashed, the jaws open (orange),
//   the cable slips through; then a row of tyres, speed arrows long to short, braking a cabin to walking pace.
// 5 the world: the same cabin that came in during the hook leaves, the tyres speed it up to cable speed (bars), the guide
//   rail ends, the jaws snap shut - KLIK (green) - and it sails out over the tracks towards the sea; the loop: the next
//   cabin rushes into the station.
//
// The gondola line runs east-west at z = 128, just south of the platforms: station A (elevated, deck at y 9.3) east of
// the tracks at x 12..40, towers at x -19 and -128, station B on the beach at x -150..-172. The cable crosses the
// railway at y 17-20, far above the overhead line (6.8) and its masts.

const STAGE: V3 = [5000, 0, 0];
const VT = 20;                       // drawn train speed, m/s
const CARS = 5, LEN = trainLen(CARS);
const VC = 6;                        // cable speed, m/s
const ZL = 128, W = 3;               // the line's centre (z), half the gap between the strands (bullwheel radius)
const ZIN = ZL + W, ZOUT = ZL - W;   // in-strand: cabins coming to A (moving +x); out-strand: leaving A (moving -x)
const AX = 12, LT = 22, LD = 12;     // A's mouth (x), mouth to bullwheel centre, the tyre zone at each end
const YC = 16.5, DECK = 9.32;        // grip height in A, A's deck
const HANG = 4.6, CABH = 2.3;        // grip to cabin roof, cabin height
const BX = -150, LTB = 18, YB = 12.5, BC = BX - LTB;  // B's mouth, length, cable height, bullwheel centre
const PROF: [number, number][] = [[AX, YC], [-19, 21.5], [-128, 21.5], [BX, YB]];  // the span: x, height
const TOWERS = [-19, -128];

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
const ramp = (t: number, a: number, d: number) => smooth(clamp01((t - a) / d));
const mix = (a: number[], b: number[], k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ------------------------------------------------------------------ the cable loop and the station path
const SEGL = PROF.slice(1).map((b, i) => Math.hypot(b[0] - PROF[i][0], b[1] - PROF[i][1]));
const SPAN = SEGL.reduce((a, b) => a + b, 0);
const spanAt = (d: number): [number, number] => {
  let u = Math.min(Math.max(d, 0), SPAN);
  for (let i = 0; i < SEGL.length; i++) {
    if (u <= SEGL[i] || i === SEGL.length - 1) {
      const k = Math.min(u / SEGL[i], 1), a = PROF[i], b = PROF[i + 1];
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    }
    u -= SEGL[i];
  }
  return [BX, YB];
};
const LOOP = 2 * SPAN + 2 * LTB + Math.PI * W;
// c metres along the cable from A's mouth on the out-strand: over to B, round its wheel, back to A's mouth
const cableAt = (c0: number): V3 => {
  let c = ((c0 % LOOP) + LOOP) % LOOP;
  if (c < SPAN) { const [x, y] = spanAt(c); return [x, y, ZOUT]; }
  c -= SPAN;
  if (c < LTB) return [BX - c, YB, ZOUT];
  c -= LTB;
  if (c < Math.PI * W) { const a = c / W; return [BC - W * Math.sin(a), YB, ZL - W * Math.cos(a)]; }
  c -= Math.PI * W;
  if (c < LTB) return [BC + c, YB, ZIN];
  c -= LTB;
  const [x, y] = spanAt(SPAN - c);
  return [x, y, ZIN];
};
// p metres along A's station path (detached): in along the north side, round under the bullwheel, out along the south
const PT = 2 * LT + Math.PI * W;
const termAt = (p: number): V3 => {
  if (p < LT) return [AX + p, YC, ZIN];
  if (p < LT + Math.PI * W) { const a = (p - LT) / W; return [AX + LT + W * Math.sin(a), YC, ZL + W * Math.cos(a)]; }
  return [AX + LT - (p - LT - Math.PI * W), YC, ZOUT];
};
const yawOf = (a: V3, b: V3) => Math.atan2(-(b[2] - a[2]), b[0] - a[0]);

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  // the hero cabin rushes in during the hook (at the mouth 1.3 s in) and leaves, gripping again, on line 5's key word:
  // the crawl speed through the station is whatever makes that come true (about 0.5 m/s for a 70-80 s script)
  const te = 1.3;
  const want = Math.max(key(4) - te, 14);
  const dtOf = (v: number) => 4 * LD / (VC + v) + (PT - 2 * LD) / v;
  let lo = 0.12, hi = 4;
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (dtOf(m) > want) lo = m; else hi = m; }
  const vs = (lo + hi) / 2, DT = dtOf(vs), tdec = 2 * LD / (VC + vs), acc = (VC - vs) / tdec, tslow = (PT - 2 * LD) / vs;
  const prof = (tau: number) => {
    if (tau < tdec) return {p: VC * tau - 0.5 * acc * tau * tau, v: VC - acc * tau};
    if (tau < tdec + tslow) return {p: LD + vs * (tau - tdec), v: vs};
    const u = Math.min(tau - tdec - tslow, tdec);
    return {p: PT - LD + vs * u + 0.5 * acc * u * u, v: vs + acc * u};
  };
  const C = DT + LOOP / VC;                                      // one cabin's round trip
  const N = Math.max(8, Math.round(C / Math.max(9, 4.4 / vs)));  // cabins on the loop, evenly spaced in time
  const P = C / N;
  const kabin = (k: number, t: number) => {
    const tau = (((t - te - k * P) % C) + C) % C;
    if (tau < DT) {
      const {p, v} = prof(tau), pos = termAt(p);
      return {pos, yaw: yawOf(pos, termAt(p + 0.05)), v, open: clamp01((p - 0.6) / 1.6) * clamp01((PT - 0.3 - p) / 1.6), green: 0};
    }
    const c = (tau - DT) * VC, pos = cableAt(c);
    return {pos, yaw: yawOf(pos, cableAt(c + 0.05)), v: VC, open: 0, green: clamp01(1 - c / 7)};
  };
  // the trains below the line (path1 runs south, z = -s; path2 north, z = s)
  const kereta: (Kereta & {cross?: number; dari?: number})[] = [
    {jalur: 2, len: LEN, front: (t) => VT * (t - key(1) - 3) + ZL + LEN / 2, dari: at(1) - 0.1},   // shot 2: north under the line
    {jalur: 1, len: LEN, front: (t) => VT * (t - key(4) - 3) - ZL + LEN / 2, dari: at(4) - 0.1},   // shot 5: south under the cabin
  ];
  kereta[0].cross = key(1) + 3 - (ZL + LEN / 2) / VT;
  kereta[1].cross = key(4) + 3 + (ZL - LEN / 2) / VT;
  const palang = (t: number) => palangFor(kereta.flatMap((k) => (k.cross === undefined ? [] : [{front: k.front, len: k.len, at: k.cross}])), t);
  const ada = (t: number) => kereta.filter((k) => t >= (k.dari ?? -Infinity));
  // where the hero waits at the end of the hook: the passengers stand there
  const stopX = termAt(prof(Math.max(at(1) - 2 - te, 0)).p)[0];
  // the stage. Line 3: the spring snaps the jaws shut on the key word, then squeezes again and again.
  const pulse = (t: number) => (t > key(2) + 1.2 ? Math.max(0, Math.sin((t - key(2) - 1.2) * 2 * Math.PI / 3.4)) ** 2 : 0);
  // line 4: the guide rail comes in from -x, its leading end passes the roller at tc and its ramp rides the roller down
  // at 1.2 m/s; then the grip (braking in the station) creeps on along the rail: railX = how far the leading end is past
  const tc = key(3) - 1.2, VR = 1.2, tr = tc + RAMP / VR;
  const railX = (t: number) => t < tr ? VR * (t - tc) : RAMP + (VR / 0.45) * (1 - Math.exp(-0.45 * (t - tr)));
  // then the camera moves to the tyre row, where a cabin brakes from cable speed to a crawl
  const tB = key(3) + Math.max(3.5, 0.42 * (at(4) - key(3)));
  const X0 = -3.6, LR = 7.2, kB = (VC - vs) / LR, tb0 = tB + 0.9, tRow = Math.log(VC / vs) / kB;
  const bX = (t: number) => t < tb0 ? X0 - VC * (tb0 - t) : t < tb0 + tRow ? X0 + (VC / kB) * (1 - Math.exp(-kB * (t - tb0))) : X0 + LR + vs * (t - tb0 - tRow);
  return {at, key, length: n.length, te, vs, acc, N, P, kabin, kereta, ada, palang, stopX, pulse, tc, VR, railX, tB, X0, LR, kB, bX};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ geometry, built once
const roundRect = (w: number, h: number, r: number) => {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
};
const pill = (w: number, h: number, d: number, r: number, b: number) => {
  const g = new THREE.ExtrudeGeometry(roundRect(w - 2 * b, h - 2 * b, r), {depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 8});
  g.translate(0, 0, -(d - 2 * b) / 2);
  return g;
};
// a profile drawn in the (z, y) cross-section, extruded along x (mesh rotation [0, -PI/2, 0] maps it back)
const section = (draw: (s: THREE.Shape) => void, depth: number, bevel = 0.03) => {
  const s = new THREE.Shape();
  draw(s);
  const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 20});
  g.translate(0, 0, -depth / 2);
  return g;
};
const makeGeo = () => ({
  body: pill(2.2, CABH, 1.9, 0.5, 0.14),
  glass: pill(2.26, 0.95, 1.96, 0.3, 0.05),
  skirt: pill(2.24, 0.35, 1.94, 0.15, 0.04),
  // the big grip: the frame with its fixed jaw, a cradle under the cable opening to the upper right
  frame: section((s) => {
    s.moveTo(-1.5, -1.5); s.lineTo(0.3, -1.5); s.quadraticCurveTo(0.82, -1.45, 0.72, -0.45); s.lineTo(0.62, -0.08); s.lineTo(0.36, -0.08);
    s.absarc(0, 0, 0.36, Math.atan2(-0.08, 0.36), -Math.PI - 0.3, true);
    s.lineTo(-0.75, 0.2); s.lineTo(-0.75, 0.42); s.lineTo(-1.5, 0.42); s.closePath();
  }, 1.3),
  // the moving jaw: from the pivot over the top of the cable, hooking down its far side
  jaw: section((s) => {
    s.moveTo(-1.35, 0.5); s.lineTo(-1.3, 1.05); s.quadraticCurveTo(-0.2, 1.32, 0.5, 0.66); s.lineTo(0.68, 0.16); s.lineTo(0.42, 0.1);
    s.absarc(0, 0, 0.34, 0.3, 2.55, false);
    s.lineTo(-0.62, 0.42); s.lineTo(-0.9, 0.5); s.closePath();
  }, 1.1),
  // the station's guide rail seen from the side: its underside ramps down from the leading end
  rail: new THREE.ExtrudeGeometry((() => {
    const s = new THREE.Shape();
    s.moveTo(0, Y_HI); s.lineTo(-RAMP, Y_LO); s.lineTo(-16, Y_LO); s.lineTo(-16, Y_LO + 0.32); s.lineTo(-RAMP, Y_LO + 0.32); s.lineTo(0, Y_HI + 0.32);
    s.lineTo(0.7, Y_HI + 0.55); s.lineTo(0.7, Y_HI + 0.4); s.closePath();
    return s;
  })(), {depth: 0.5, bevelEnabled: false}),
});
let GEO: ReturnType<typeof makeGeo> | null = null;
const geo = () => GEO ?? (GEO = makeGeo());

// the haul rope: twisted strands drawn as diagonal bands, the texture runs along the rope at cable speed
const ropeTex = () => {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#6a7179'; g.fillRect(0, 0, 64, 64);
  for (let i = -2; i < 4; i++) {
    g.strokeStyle = '#2b2f34'; g.lineWidth = 9; g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 64, 64); g.stroke();
    g.strokeStyle = '#b4bcc4'; g.lineWidth = 3; g.beginPath(); g.moveTo(i * 32 + 14, 0); g.lineTo(i * 32 + 78, 64); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
const PERIOD = 0.3;  // metres of rope per texture tile
type Seg = {a: V3; b: V3};
const Rope: React.FC<{segs: Seg[]; r: number; run: number; cap?: boolean}> = ({segs, r, run, cap}) => {
  const parts = useMemo(() => {
    const base = ropeTex();
    return segs.map(({a, b}) => {
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
      const tex = base.clone();
      tex.repeat.set(2, len / PERIOD); tex.needsUpdate = true;
      return {len, tex, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] as V3,
        q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())};
    });
  }, [segs]);
  for (const p of parts) p.tex.offset.y = -((run / PERIOD) % 1);
  return (
    <>
      {parts.map((p, i) => (
        <mesh key={i} position={p.mid} quaternion={p.q}><cylinderGeometry args={[r, r, p.len, cap ? 24 : 10, 1, !cap]} />
          <meshStandardMaterial map={p.tex} metalness={0.7} roughness={0.35} /></mesh>
      ))}
    </>
  );
};
// every straight piece of the loop, each drawn in the direction the rope moves
const ROPE: Seg[] = (() => {
  const s: Seg[] = [];
  const inA: V3[] = [[AX, YC, ZIN], [AX + 1.6, YC, ZIN], [AX + 4.2, YC + 0.8, ZIN], [AX + LT, YC + 0.8, ZIN]];
  const outA: V3[] = inA.map((p) => [p[0], p[1], ZOUT] as V3).reverse();
  const spanIn: V3[] = [...PROF].reverse().map(([x, y]) => [x, y, ZIN] as V3), spanOut: V3[] = PROF.map(([x, y]) => [x, y, ZOUT] as V3);
  for (const line of [inA, outA, spanIn, spanOut, [[BX, YB, ZOUT], [BC, YB, ZOUT]] as V3[], [[BC, YB, ZIN], [BX, YB, ZIN]] as V3[]])
    for (let i = 0; i + 1 < line.length; i++) s.push({a: line[i], b: line[i + 1]});
  return s;
})();

// ------------------------------------------------------------------ a cabin and its grip (local +x = travel, origin = the rope)
const CABC = ['#d8352a', '#f2f2ee', '#2a7fc9', '#f2b21a', '#2f9e6b'];
const glowMat = (c: string, open: number, green: number) => ({
  color: green > 0.05 ? '#5dff9e' : open > 0.05 ? '#ffb36b' : c,
  emissive: green > 0.05 ? '#19e07a' : open > 0.05 ? '#ff7a10' : '#000000',
  emissiveIntensity: green > 0.05 ? 2.2 * green : open > 0.05 ? 1.6 * open : 0,
});
const Kabin: React.FC<{pos: V3; yaw: number; open: number; green: number; c: string}> = ({pos, yaw, open, green, c}) => {
  const g = geo(), a = 0.6 * open, gm = glowMat('#aab3bc', open, green);
  return (
    <group position={pos} rotation={[0, yaw, 0]}>
      {/* grip head, friction plate on top for the station tyres */}
      <Box p={[0, 0.05, 0.22]} s={[0.75, 0.5, 0.26]} c="#4f5760" m={0.6} r={0.35} />
      <Box p={[0, 0.33, 0.28]} s={[1.15, 0.05, 0.3]} c="#c9ced3" m={0.8} r={0.25} />
      {/* the jaw over the rope and the lever with its roller: one piece on a pivot */}
      <group position={[0, 0.2, 0.12]} rotation={[a, 0, 0]}>
        <mesh position={[0, 0.02, -0.17]}><boxGeometry args={[0.6, 0.1, 0.36]} /><meshStandardMaterial {...gm} metalness={0.6} roughness={0.3} /></mesh>
        <mesh position={[0, -0.08, -0.33]}><boxGeometry args={[0.6, 0.22, 0.06]} /><meshStandardMaterial {...gm} metalness={0.6} roughness={0.3} /></mesh>
        <Box p={[0, 0.15, 0.22]} s={[0.12, 0.08, 0.45]} c="#3b4148" m={0.6} />
        <mesh position={[0, 0.25, 0.43]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.12, 14]} /><meshStandardMaterial color="#1c1f23" roughness={0.6} /></mesh>
      </group>
      {/* the hanger, round the outside, down to the roof */}
      <Rod a={[0, -0.2, 0.25]} b={[0, -0.85, 0.45]} r={0.06} c="#7d858d" />
      <Rod a={[0, -0.85, 0.45]} b={[0, -HANG + 0.1, 0]} r={0.06} c="#7d858d" />
      <Box p={[0, -HANG + 0.05, 0]} s={[0.7, 0.12, 0.5]} c="#5b636b" m={0.5} />
      <group position={[0, -HANG - CABH / 2, 0]}>
        <mesh geometry={g.body} castShadow><meshStandardMaterial color={c} metalness={0.2} roughness={0.4} /></mesh>
        <mesh geometry={g.glass} position={[0, 0.32, 0]}><meshStandardMaterial color="#1a2733" metalness={0.5} roughness={0.08} /></mesh>
        <mesh geometry={g.skirt} position={[0, -0.92, 0]}><meshStandardMaterial color="#30353b" metalness={0.4} roughness={0.5} /></mesh>
        <Box p={[0, -0.1, 0.97]} s={[0.03, 1.9, 0.02]} c="#2a2e33" shadow={false} />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ the stations, towers and tyres
const Bullwheel: React.FC<{p: V3; t: number}> = ({p, t}) => (
  <group position={p} rotation={[0, (VC / W) * t, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[W, 0.16, 10, 64]} /><meshStandardMaterial color="#c9372c" metalness={0.5} roughness={0.4} /></mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[W, 0.07, 8, 64]} /><meshStandardMaterial color="#3a3f45" metalness={0.7} roughness={0.35} /></mesh>
    <mesh><cylinderGeometry args={[0.45, 0.45, 0.5, 18]} /><meshStandardMaterial color="#8a939b" metalness={0.7} roughness={0.3} /></mesh>
    {Array.from({length: 8}, (_, i) => i * Math.PI / 4).map((a) => <Rod key={a} a={[0.4 * Math.cos(a), 0, 0.4 * Math.sin(a)]} b={[(W - 0.1) * Math.cos(a), 0, (W - 0.1) * Math.sin(a)]} r={0.07} c="#b8332a" />)}
  </group>
);
// a station: mouth at mx, running towards sgn (+1 east for A, -1 west for B), deck at deck, rope at yc
const Terminal: React.FC<{mx: number; sgn: 1 | -1; deck: number; yc: number; len: number; t: number}> = ({mx, sgn, deck, yc, len, t}) => {
  const X = (d: number) => mx + sgn * d, L = len + W + 3, xc = X(L / 2 + 0.5), roof = yc + 3.2;
  return (
    <group>
      {[2, L * 0.4, L * 0.72, L - 0.5].flatMap((d) => [ZL - 7, ZL + 7].map((z) => <Box key={`${d}${z}`} p={[X(d), (deck - 0.5) / 2, z]} s={[0.7, deck - 0.5, 0.7]} c="#c7c3ba" r={0.9} />))}
      <Box p={[xc, deck - 0.27, ZL]} s={[L, 0.5, 16]} c="#bdb8ae" r={0.9} />
      <Box p={[xc, deck - 0.01, ZL]} s={[L, 0.02, 16]} c="#d9d4c8" r={0.9} shadow={false} />
      {[ZIN + 1.35, ZOUT - 1.35].map((z) => <Box key={z} p={[X(len / 2 + 2), deck + 0.01, z]} s={[len - 2, 0.02, 0.22]} c="#f2c214" shadow={false} />)}
      {/* railings along the long edges */}
      {[ZL - 7.85, ZL + 7.85].map((z) => (
        <group key={z}>
          <Box p={[xc, deck + 1.05, z]} s={[L, 0.07, 0.07]} c="#9aa3ab" m={0.6} />
          {Array.from({length: Math.floor(L / 2.5) + 1}, (_, i) => <Box key={i} p={[X(0.5 + i * 2.5), deck + 0.52, z]} s={[0.06, 1.05, 0.06]} c="#9aa3ab" m={0.6} />)}
        </group>
      ))}
      {/* centre columns (between the strands, clear of every cabin), the roof truss and the roof */}
      {[2, L * 0.45].map((d) => <Box key={d} p={[X(d), (deck + roof) / 2, ZL]} s={[0.5, roof - deck, 0.5]} c="#8d949b" m={0.5} />)}
      <mesh position={[X(len), (yc + 0.8 + roof) / 2, ZL]}><cylinderGeometry args={[0.25, 0.25, roof - yc - 0.8, 12]} /><meshStandardMaterial color="#8d949b" metalness={0.6} /></mesh>
      {[ZL - 4, ZL + 4].map((z) => <Box key={z} p={[xc, roof - 0.45, z]} s={[L, 0.3, 0.3]} c="#9aa3ab" m={0.6} />)}
      {[2, L * 0.45, len].map((d) => <Box key={d} p={[X(d), roof - 0.45, ZL]} s={[0.3, 0.3, 16]} c="#9aa3ab" m={0.6} />)}
      {[0, 1, 2, 3].map((k) => <Rod key={k} a={[X(2 + k * (len - 2) / 4), roof - 0.45, ZL - 4]} b={[X(2 + (k + 1) * (len - 2) / 4), roof - 0.45, ZL + 4]} r={0.06} c="#9aa3ab" />)}
      <Box p={[xc, roof, ZL]} s={[L + 1, 0.35, 17]} c="#eef1f3" r={0.7} />
      {[ZL - 8.5, ZL + 8.5].map((z) => <Box key={z} p={[xc, roof - 0.05, z]} s={[L + 1, 0.55, 0.12]} c="#c9372c" r={0.6} />)}
      <Box p={[X(len), roof + 0.9, ZL]} s={[5, 1.6, 4]} c="#d8dde2" r={0.6} />
      <Bullwheel p={[X(len), yc + 0.8, ZL]} t={t} />
    </group>
  );
};
const Tower: React.FC<{x: number; top: number}> = ({x, top}) => (
  <group position={[x, 0, ZL]}>
    <Box p={[0, 0.3, 0]} s={[3.2, 0.6, 3.6]} c="#b9b4aa" r={0.9} />
    {[-1.2, 1.2].map((z) => <mesh key={z} position={[0, (top - 0.8) / 2, z * 0.75]} rotation={[z > 0 ? -0.03 : 0.03, 0, 0]} castShadow>
      <boxGeometry args={[0.5, top - 0.8, 0.5]} /><meshStandardMaterial color="#8a949c" metalness={0.5} roughness={0.45} /></mesh>)}
    {Array.from({length: Math.floor(top / 4)}, (_, i) => <Rod key={i} a={[0, 1 + i * 4, -0.9]} b={[0, 4.6 + i * 4, 0.9]} r={0.07} c="#8a949c" />)}
    {/* the crossarm reaches out to the sheave trains on the inside of each strand: the hangers pass outside */}
    <Box p={[0, top - 0.75, 0]} s={[0.5, 0.45, 2 * W - 0.4]} c="#8a949c" m={0.5} />
    {[ZIN - ZL, ZOUT - ZL].map((z) => (
      <group key={z} position={[0, top, z]}>
        <Box p={[0, -0.42, 0]} s={[4, 0.18, 0.2]} c="#c9372c" m={0.5} />
        {[-1.5, -0.5, 0.5, 1.5].map((sx) => <mesh key={sx} position={[sx, -0.25, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.18, 0.18, 0.16, 14]} /><meshStandardMaterial color="#2a2e33" roughness={0.6} /></mesh>)}
      </group>
    ))}
  </group>
);
// A's tyres over the friction plates (local z 0.28 outside each strand), each spinning at the speed of its place in the
// braking or launching zone; the guide rails (rel pemandu) above the levers; the passengers on the deck
const TYRE_R = 0.31;
const StationA: React.FC<{t: number; tl: TL; frame: number}> = ({t, tl, frame}) => {
  const ty = useMemo(() => {
    const out: {x: number; z: number; v: number; s: number}[] = [];
    for (let p = 0.6; p < LT; p += 1.2) {
      out.push({x: AX + p, z: ZIN + 0.28, v: Math.sqrt(Math.max(tl.vs ** 2, VC * VC - 2 * tl.acc * p)), s: 1});
      const q = PT - p;  // the mirror place on the way out
      out.push({x: AX + LT - (q - LT - Math.PI * W), z: ZOUT - 0.28, v: Math.sqrt(Math.max(tl.vs ** 2, VC * VC - 2 * tl.acc * p)), s: -1});
    }
    return out;
  }, [tl]);
  const crowd = useMemo(() => {
    const B: Baju[] = [{baju: '#2f5d8a', celana: '#262b33'}, {baju: '#e8c547', celana: '#2f3e57', hijab: '#8e3b5b'}, {baju: '#c2272d', celana: '#262b33'},
      {baju: '#f2f2f2', celana: '#4a3b2c', hijab: '#1f2f4f'}, {baju: '#3f7f4f', celana: '#262b33'}, {baju: '#6b4c9a', celana: '#1b1b1b'}];
    const x = tl.stopX;
    return [
      {p: [x + 1.9, DECK, ZIN + 2.2] as V3, ry: Math.PI + 0.3, pose: 'berdiri', b: B[0]}, {p: [x + 2.9, DECK, ZIN + 2.7] as V3, ry: Math.PI, pose: 'menelepon', b: B[1]},
      {p: [x + 4.0, DECK, ZIN + 2.2] as V3, ry: Math.PI - 0.4, pose: 'menoleh', b: B[2]}, {p: [x - 2.8, DECK, ZIN + 2.4] as V3, ry: Math.PI + 0.5, pose: 'berdiri', b: B[3]},
      {p: [x + 0.9, DECK, ZIN + 3.6] as V3, ry: Math.PI - 0.6, pose: 'menunjuk', b: {kerja: true, baju: '#1f2f4f'} as Baju},
      {p: [AX + 17, DECK, ZOUT - 2.3] as V3, ry: 0.2, pose: 'berdiri', b: B[4]}, {p: [AX + 19, DECK, ZOUT - 2.6] as V3, ry: -0.3, pose: 'melambai', b: B[5]},
    ];
  }, [tl]);
  return (
    <>
      {ty.map((k, i) => (
        <group key={i} position={[k.x, YC + 0.38 + TYRE_R, k.z]} rotation={[0, 0, k.s * t * k.v / TYRE_R]}>
          <mesh castShadow><torusGeometry args={[TYRE_R - 0.09, 0.09, 8, 20]} /><meshStandardMaterial color="#17191c" roughness={0.85} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.13, 0.13, 0.16, 6]} /><meshStandardMaterial color="#9aa3ab" metalness={0.7} roughness={0.3} /></mesh>
        </group>
      ))}
      {[ZIN + 0.28, ZOUT - 0.28].map((z) => <Box key={z} p={[AX + LT / 2 + 0.3, YC + 1.12, z]} s={[LT - 0.6, 0.16, 0.34]} c="#5b636b" m={0.5} />)}
      {[ZIN + 0.55, ZOUT - 0.55].map((z) => (
        <group key={`g${z}`}>
          <Box p={[AX + 2.2 + (LT - 2.2) / 2, YC + 0.43, z]} s={[LT - 2.2, 0.16, 0.14]} c="#d9a520" m={0.4} r={0.4} />
          <Box p={[AX + 1.4, YC + 0.56, z]} s={[1.7, 0.14, 0.14]} rot={[0, 0, 0.17]} c="#d9a520" m={0.4} r={0.4} />
        </group>
      ))}
      {/* the stairs up to the deck */}
      <Box p={[AX + 31, DECK / 2, ZL - 6]} s={[11.1, 0.4, 2.4]} rot={[0, 0, -Math.atan2(DECK, 6)]} c="#bdb8ae" r={0.9} />
      {crowd.map((o, i) => <PersonReal key={i} pose={o.pose} frame={frame + i * 17} position={o.p} rotationY={o.ry} baju={o.b} />)}
    </>
  );
};

const Gondola: React.FC<{t: number; tl: TL; frame: number}> = ({t, tl, frame}) => (
  <>
    <Rope segs={ROPE} r={0.07} run={t * VC} />
    <Terminal mx={AX} sgn={1} deck={DECK} yc={YC} len={LT} t={t} />
    <Terminal mx={BX} sgn={-1} deck={YB - HANG - CABH - 0.3} yc={YB} len={LTB} t={t} />
    {TOWERS.map((x) => <Tower key={x} x={x} top={21.5} />)}
    <StationA t={t} tl={tl} frame={frame} />
    {Array.from({length: tl.N}, (_, k) => {
      const c = tl.kabin(k, t);
      return <Kabin key={k} pos={c.pos} yaw={c.yaw} open={c.open} green={c.green} c={CABC[k % CABC.length]} />;
    })}
  </>
);

// ------------------------------------------------------------------ the explainer stage
const Arrow: React.FC<{a: V3; b: V3; c: string; r?: number; op?: number}> = ({a, b, c, r = 0.06, op = 1}) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = Math.max(d.length(), 0.01), head = Math.min(0.4, len * 0.45);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <group position={a} quaternion={q}>
      <mesh position={[0, (len - head) / 2, 0]}><cylinderGeometry args={[r, r, len - head, 10]} /><meshBasicMaterial color={c} transparent opacity={op} toneMapped={false} /></mesh>
      <mesh position={[0, len - head / 2, 0]}><coneGeometry args={[r * 2.6, head, 14]} /><meshBasicMaterial color={c} transparent opacity={op} toneMapped={false} /></mesh>
    </group>
  );
};
const PIV: V3 = [0, 0.78, -1.05];          // the jaw's pivot (x, y, z), relative to the rope's centre
const ROLL = {y: 0.78, z: -3.4, r: 0.3};  // the lever's roller
const ARM = PIV[2] - ROLL.z;              // pivot to roller
const Y_HI = ROLL.y + ROLL.r + 0.08, Y_LO = ROLL.y + ROLL.r - ARM * Math.sin(0.42);
const RAMP = 1.8;                         // the guide rail's ramp (m), ridden at VR
const SEAT = -2.4, SHELF = -0.55;        // spring seat on the lever (z), the frame's spring shelf (y)
const Penjepit: React.FC<{t: number; tl: TL; frame: number}> = ({t, tl}) => {
  const g = geo(), line4 = t >= tl.at(3) - 0.1;
  // the rail's underside at the roller: the guide rail rides it down, the spring is squashed, the jaws open
  const k = clamp01(tl.railX(t) / RAMP), under = Y_HI + (Y_LO - Y_HI) * k;
  const openRail = clamp01((ROLL.y + ROLL.r - under) / (ARM * Math.sin(0.42)));
  const pulse = tl.pulse(t);
  const open3 = 0.5 * (1 - ramp(t, tl.key(2) - 0.15, 0.35)) + 0.13 * pulse;
  const open = line4 ? openRail : open3, a = -Math.asin(Math.min(open * Math.sin(0.42), 0.9));
  const green = line4 ? 0 : ramp(t, tl.key(2) - 0.1, 0.35) * (1 - 0.7 * pulse), orange = line4 ? openRail : 0;
  const gm = glowMat('#9aa5b0', orange, green);
  // the spring between the shelf and the lever's seat
  const seatY = PIV[1] - 0.13 + (PIV[2] - SEAT) * Math.sin(a), h = seatY - SHELF, n = 9, pitch = h / n;
  const slip = Math.max(0, t - (tl.tc + RAMP / tl.VR * 0.75)) * 2.2;  // the rope slides through the open jaws
  // a cut-away: the rope ends just past the grip so its cross-section and the jaws round it show
  const ropeSegs = useMemo<Seg[]>(() => [{a: [-16, 0, 0], b: [1.1, 0, 0]}], []);
  return (
    <group>
      <Rope segs={ropeSegs} r={0.3} run={slip} cap />
      {/* frame and fixed jaw, the spring shelf, the hanger down to the cabin */}
      <mesh geometry={g.frame} rotation={[0, -Math.PI / 2, 0]} castShadow><meshStandardMaterial color="#59626c" metalness={0.65} roughness={0.35} /></mesh>
      <Box p={[0, SHELF - 0.1, -2.1]} s={[0.9, 0.2, 1.3]} c="#59626c" m={0.65} r={0.35} />
      <Rod a={[0, -1.45, -1.1]} b={[0, -2.4, -0.7]} r={0.13} c="#7d858d" />
      <Rod a={[0, -2.4, -0.7]} b={[0, -3.3, 0]} r={0.13} c="#7d858d" />
      <group position={[0, -3.3 - 1.1 * CABH / 2, 0]} scale={1.1} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={g.body} castShadow><meshStandardMaterial color="#d8352a" metalness={0.2} roughness={0.4} /></mesh>
        <mesh geometry={g.glass} position={[0, 0.32, 0]}><meshStandardMaterial color="#1a2733" metalness={0.5} roughness={0.08} /></mesh>
        <mesh geometry={g.skirt} position={[0, -0.92, 0]}><meshStandardMaterial color="#30353b" metalness={0.4} roughness={0.5} /></mesh>
      </group>
      {/* the spring: a stack of disc springs on a guide rod, squashed as the lever goes down */}
      <mesh position={[0, (SHELF + seatY) / 2, SEAT]}><cylinderGeometry args={[0.07, 0.07, h + 0.3, 10]} /><meshStandardMaterial color="#c9ced3" metalness={0.8} roughness={0.25} /></mesh>
      {Array.from({length: n}, (_, i) => (
        <mesh key={i} position={[0, SHELF + (i + 0.5) * pitch, SEAT]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, Math.min(1, pitch / 0.13)]}>
          <torusGeometry args={[0.28, 0.065, 10, 24]} /><meshStandardMaterial color="#f2b21a" metalness={0.4} roughness={0.35} emissive="#ffb000" emissiveIntensity={line4 ? 0 : 0.25 + 0.6 * pulse} /></mesh>
      ))}
      {/* the moving jaw and its lever, one piece on the pivot */}
      <group position={PIV} rotation={[a, 0, 0]}>
        <mesh geometry={g.jaw} rotation={[0, -Math.PI / 2, 0]} position={[0, -PIV[1], -PIV[2]]} castShadow><meshStandardMaterial {...gm} metalness={0.6} roughness={0.3} /></mesh>
        {[-0.32, 0.32].map((x) => <Box key={x} p={[x, 0, (ROLL.z - PIV[2]) / 2]} s={[0.14, 0.26, ARM + 0.3]} c="#3b4148" m={0.6} r={0.35} />)}
        <Box p={[0, -0.08, SEAT - PIV[2]]} s={[0.6, 0.08, 0.6]} c="#3b4148" m={0.6} />
        <group position={[0, 0, ROLL.z - PIV[2]]} rotation={[t * (line4 ? 3 : 0), 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[ROLL.r, ROLL.r, 0.42, 24]} /><meshStandardMaterial color="#1c1f23" roughness={0.6} emissive="#ff7a10" emissiveIntensity={orange * 0.8} /></mesh>
          <Box p={[0, ROLL.r * 0.7, 0]} s={[0.44, 0.08, 0.08]} c="#c9ced3" />
        </group>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.17, 0.17, 1.5, 18]} /><meshStandardMaterial color="#c9ced3" metalness={0.85} roughness={0.2} /></mesh>
      </group>
      {/* the guide rail: a beam whose underside ramps down behind its leading end; it slides in from the left */}
      <group position={[tl.railX(t), 0, ROLL.z]} visible={line4}>
        <mesh geometry={g.rail} position={[0, 0, -0.25]} castShadow>
          <meshStandardMaterial color="#d9a520" metalness={0.4} roughness={0.4} emissive="#ff7a10" emissiveIntensity={orange * 0.35} /></mesh>
      </group>
      {/* the forces: the spring pushes the lever up, the jaw bites down (line 3); the rail pushes the roller down (line 4) */}
      {!line4 && green > 0.05 && <>
        <Arrow a={[0.75, seatY + 0.15, SEAT]} b={[0.75, seatY + 0.95, SEAT]} c="#38ff8f" r={0.07} op={green} />
        <Arrow a={[0.85, 2.1, 0]} b={[0.85, 1.35, 0]} c="#38ff8f" r={0.07} op={green} />
      </>}
      {line4 && openRail > 0.05 && openRail < 0.999 && <Arrow a={[0.7, Y_HI + 1.4, ROLL.z]} b={[0.7, Y_HI + 0.55, ROLL.z]} c="#ffa040" r={0.07} />}
    </group>
  );
};
// the tyre row: a cabin rolls in at cable speed and each tyre, turning slower than the one before, brakes it
const N_TY = 7, BAN_X = 60;  // the tyre row stands beside the grip, out of each other's shots
const BanBan: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const x = tl.bX(t);
  const ropeSegs = useMemo<Seg[]>(() => [{a: [-16, 7.85, -0.1], b: [16, 7.85, -0.1]}], []);
  return (
    <group>
      <Rope segs={ropeSegs} r={0.07} run={t * VC} />
      <Kabin pos={[x, 7, 0]} yaw={0} open={1} green={0} c="#d8352a" />
      <Box p={[0, 7 + 1.12, 0.28]} s={[11, 0.16, 0.34]} c="#5b636b" m={0.5} />
      <Box p={[0, 7 + 0.43, 0.55]} s={[16, 0.16, 0.14]} c="#d9a520" m={0.4} r={0.4} />
      {Array.from({length: N_TY}, (_, k) => {
        const tx = tl.X0 + k * tl.LR / (N_TY - 1), v = VC - (VC - tl.vs) * k / (N_TY - 1), on = Math.abs(x - tx) < 0.65;
        return (
          <group key={k}>
            <group position={[tx, 7 + 0.38 + TYRE_R, 0.28]} rotation={[0, 0, t * v / TYRE_R]}>
              <mesh castShadow><torusGeometry args={[TYRE_R - 0.09, 0.09, 8, 20]} /><meshStandardMaterial color="#17191c" roughness={0.85} emissive="#ff7a10" emissiveIntensity={on ? 0.5 : 0} /></mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.13, 0.13, 0.16, 6]} /><meshStandardMaterial color="#9aa3ab" metalness={0.7} roughness={0.3} /></mesh>
              <Box p={[0, 0.17, 0.09]} s={[0.05, 0.08, 0.02]} c="#f4f4f0" shadow={false} />
            </group>
            <Arrow a={[tx - (0.2 + 0.85 * v / VC) / 2, 9.0, 0.28]} b={[tx + (0.2 + 0.85 * v / VC) / 2, 9.0, 0.28]} c={on ? '#ffd27a' : '#ff8a2a'} r={0.06} />
          </group>
        );
      })}
    </group>
  );
};
const Stage: React.FC<{t: number; tl: TL; frame: number}> = ({t, tl, frame}) => (
  <group position={STAGE}>
    <mesh><sphereGeometry args={[150, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[110, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
    <gridHelper args={[200, 200, '#24435f', '#1c3449']} position={[0, 0.01, 0]} />
    <group position={[0, 6.3, 0]}><Penjepit t={t} tl={tl} frame={frame} /></group>
    <group position={[BAN_X, 0, 0]}><BanBan t={t} tl={tl} /></group>
    <pointLight position={[5, 10, 5]} intensity={60} distance={30} color="#fff4e6" />
    <pointLight position={[-4, 4, -6]} intensity={25} distance={22} color="#7fb6ff" />
    <pointLight position={[BAN_X + 3, 10, 8]} intensity={60} distance={30} color="#fff4e6" />
  </group>
);

// ------------------------------------------------------------------ cameras: one shot per line, moving all through it
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  const hook = (t: number): Shot => {
    // beside the running rope at the station mouth, the cabin rushing at the lens; then a pan after it as it brakes,
    // ending side-on at the deck where it crawls past the waiting passengers
    const h = tl.kabin(0, t).pos, hx = h[0];
    const camA: V3 = [AX + 6 + 0.5 * Math.min(t, 6), YC - 3.0, ZIN + 6.5], atA: V3 = [hx, YC - 3.6, ZIN];
    const u = clamp01((t - tl.te) / (tl.at(1) - tl.te));
    const camB: V3 = [hx + 4.6 - 1.2 * u, 14.0, ZIN + 11], atB: V3 = [hx - 0.6, 13.1, ZIN];
    const w = ramp(t, tl.te + 0.9, 2.6);
    return {cam: mix(camA, camB, w), at: mix(atA, atB, w), fov: 50 - 4 * w, shadow: 30};
  };
  // the loop: the hook's opening view at the station mouth, looking up the in-strand as the next cabin rushes in
  const tail = (s: number): Shot => ({cam: [AX + 6 - 0.8 * s, YC - 3.0, ZIN + 6.5], at: [AX - 12, YC - 3.6, ZIN], fov: 50, shadow: 30});
  return [
    // 1 hook
    {from: 0, look: (_u, t) => hook(t)},
    // 2 drone pulls back and up from behind station A: the whole loop to the beach, every cabin on it, a train below
    {from: tl.at(1) - 0.1, look: (u, t) => {
      const q = 0.18 * u + 0.82 * ramp(t, tl.key(1) - 1.5, Math.max(tl.at(2) - tl.key(1), 2));
      return {cam: mix([AX + 30, 27, ZL + 16], [AX + 62, 64, ZL + 40], q), at: mix([AX - 25, 13, ZL], [-58, 6, ZL - 10], q), fov: 50, shadow: 120};
    }},
    // 3 the stage: the grip from the front, three-quarters, drifting round
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([7.8 - 1.8 * u, 7.4 + 0.6 * u, 6.2 + 1.8 * u]), at: st([0, 4.7, -1.3]), fov: 46, shadow: 14, stage: true})},
    // 4 the stage: higher, the guide rail slides in behind the grip and rides the roller down; then over to the tyre row
    {from: tl.at(3) - 0.1, look: (u, t) => {
      const b = ramp(t, tl.tB - 0.2, 1.4);
      const camA = st([6.6 - 1.0 * u, 9.4, 5.4 + 1.0 * u]), atA = st([0, 6.7, -1.9]);
      const cx = BAN_X + Math.max(-2, Math.min(2.5, tl.bX(t) * 0.6));
      const camB = st([cx + 2.5, 5.8, 15]), atB = st([cx, 4.9, 0]);
      return {cam: mix(camA, camB, b), at: mix(atA, atB, b), fov: 44 + 6 * b, shadow: 14, stage: true};
    }},
    // 5 the hero cabin leaves: side-on as the tyres launch it, the grip closes on the key word, then a chase out over the
    // tracks towards the sea; the last two seconds the next cabin rushes in, as in the hook
    {from: tl.at(4) - 0.1, look: (_u, t) => {
      if (t > tl.length - 2) return tail(t - tl.length + 2);
      const h = tl.kabin(0, t).pos, e = ramp(t, tl.key(4) + 0.2, 5.5);
      return {cam: [h[0] - 2.8 + 14.8 * e, h[1] - 2.9 + 5.9 * e, ZOUT - 10.5 + 0.5 * e], at: [h[0] + 0.3 - 4.3 * e, h[1] - 4.0 - 1.5 * e, ZOUT], fov: 48, shadow: 40 + 50 * e};
    }},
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
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.1; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.shadow;
  return (
    <>
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 150, 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} />
      <ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - 60, 70, f[2] + 45]} target-position={f} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Stage t={t} tl={tl} frame={frame} /> : (
        <DuniaKereta frame={frame} t={t} palangAt={tl.palang} kereta={tl.ada(t)} views={views}>
          {tl.ada(t).map((k, i) => {
            const fr = k.front(t);
            return fr > -720 && fr - k.len < 720 && <Train key={i} path={k.jalur === 1 ? path1 : path2} front={fr} frame={frame} cars={CARS} />;
          })}
          <Gondola t={t} tl={tl} frame={frame} />
        </DuniaKereta>
      )}
    </>
  );
};

// ------------------------------------------------------------------ 2D overlays: the count, the speed bars, KLIK
const chip: React.CSSProperties = {background: 'rgba(10,20,30,0.62)', borderRadius: 22, padding: '16px 30px', color: '#fff', fontFamily: 'sans-serif', fontWeight: 800};
const Overlay: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const k1 = tl.key(1), k4 = tl.key(4);
  const count = t > k1 && t < tl.at(2) - 0.3 ? Math.min(clamp01((t - k1) / 0.4), clamp01((tl.at(2) - 0.3 - t) / 0.4)) : 0;
  const bars = t > tl.at(4) && t < k4 + 2.6 ? Math.min(clamp01((t - tl.at(4)) / 0.5), clamp01((k4 + 2.6 - t) / 0.5)) : 0;
  const v = tl.kabin(0, t).v, same = v > VC * 0.97;
  const klik = t > k4 - 0.05 && t < k4 + 1.4 ? 1 - clamp01((t - k4 - 0.9) / 0.5) : 0;
  const Bar = ({label, val, c}: {label: string; val: number; c: string}) => (
    <div style={{display: 'flex', alignItems: 'center', gap: 22, margin: '14px 0'}}>
      <div style={{width: 170, fontSize: 40, textAlign: 'right'}}>{label}</div>
      <div style={{width: 560, height: 46, background: 'rgba(255,255,255,0.15)', borderRadius: 23, overflow: 'hidden'}}>
        <div style={{width: `${clamp01(val / VC) * 100}%`, height: '100%', background: c, borderRadius: 23}} />
      </div>
    </div>
  );
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {count > 0 && <div style={{position: 'absolute', top: 230, width: '100%', display: 'flex', justifyContent: 'center', opacity: count}}>
        <div style={{...chip, fontSize: 58}}>1 KABEL · {tl.N} KABIN</div></div>}
      {bars > 0 && <div style={{position: 'absolute', top: 200, width: '100%', display: 'flex', justifyContent: 'center', opacity: bars}}>
        <div style={{...chip, padding: '22px 36px'}}>
          <Bar label="KABEL" val={VC} c="#4fb3ff" />
          <Bar label="KABIN" val={v} c={same ? '#38e07f' : '#ff8a2a'} />
        </div></div>}
      {klik > 0 && <div style={{position: 'absolute', top: 560, width: '100%', textAlign: 'center', opacity: klik, fontFamily: 'sans-serif', fontWeight: 900,
        fontSize: 150 * (1 + 0.15 * (1 - clamp01((t - k4) / 0.25))), color: '#4dff9a', textShadow: '0 0 30px #19e07a, 0 6px 0 #0b5a33'}}>KLIK!</div>}
    </AbsoluteFill>
  );
};

export const KeretaGantungLepasPasang: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const t = frame / fps, sfx = (s: number) => Math.max(0, Math.round(s * fps));
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} />
      </ThreeCanvas>
      <Overlay t={t} tl={tl} />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.35} /></Sequence>
      <Sequence from={sfx(tl.te + 0.2)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.35} /></Sequence>
      <Sequence from={sfx(tl.key(2) - 0.15)}><Audio src={staticFile('sfx/metal.wav')} volume={0.35} /></Sequence>
      <Sequence from={sfx(tl.key(3) - 0.2)}><Audio src={staticFile('sfx/machine.wav')} volume={0.3} /></Sequence>
      <Sequence from={sfx(tl.key(4) - 0.05)}><Audio src={staticFile('sfx/pop.wav')} volume={0.45} /></Sequence>
      {/* earshot sounds: the station tyres braking the hook's cabin, a quiet whoosh on each shot change, and the
          trains under the line in shots 2 and 5 (their fronts pass the camera about 3 s after the key word) */}
      <Sequence from={sfx(tl.te + 0.6)}><Audio src={staticFile('sfx/rem-decit.wav')} volume={0.15} /></Sequence>
      {[1, 2, 3, 4].map((i) => <Sequence key={i} from={sfx(tl.at(i) - 0.1)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.15} /></Sequence>)}
      {[1, 4].map((i) => <Sequence key={`k${i}`} from={sfx(tl.key(i) + 1.5)}><Audio src={staticFile('sfx/kereta.wav')} volume={0.3} /></Sequence>)}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
