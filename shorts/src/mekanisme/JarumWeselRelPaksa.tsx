import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {G, Naskah, Sky, TOP, TRAIN, Train, captionLines, viewsOf} from './dunia';
import {DuniaKereta, JALUR2, Kereta, palangFor, path1, path2, trainLen} from './duniaKereta';

// The frog (jarum wesel) and the check rail (rel paksa). Where two rails cross in a turnout the rail is really broken:
// a gap in front of the frog's point lets the flanges through. The wide tread bridges it, stepping from the wing rail
// onto the point (the "jeglek"); the check rail opposite holds the far wheel's flange, and since both wheels are fixed
// on one axle, the near flange is forced into the right flangeway, never onto the wrong side of the point.
// 1 hook: a crossover between track 1 and 2 north of the level crossing, the station behind; lens just above the
//   sleepers by the frog of track 1, a train rushing at it, frozen as its first wheel reaches the red-blinking gap,
//   then in slow motion the wheels step over it.
// 2 the dark stage: the turnout model from above, orbiting 90°: blades (yellow), stock rails (white), the frog point
//   (orange), the wing rails (light green) light up one by one with labels; the gap pulses red.
// 3 the dark stage, side-on at rail height: one see-through wheel rolls slowly over the frog; its tread (green)
//   touches wing rail and point together, then only the point; the flange (orange) runs in the flangeway. Twice.
// 4 the dark stage, top-down: a whole wheelset; the check rail lights blue; a red ghost without it drifts sideways,
//   its flange heading for the wrong side of the point: red X, fades; the real one: blue sparks at the check rail,
//   a blue arrow through the axle, the flange into the right flangeway: green tick.
// 5 the world: tracking beside a train over the crossover by the closed crossing (queue at the gates), a jeglek per
//   axle; the camera comes down to the frog as the next train rushes at it: the hook's first frame (loop).

const STAGE: V3 = [5000, 0, 0];
const CARS = 4, LEN = trainLen(CARS), LOCO = TRAIN.loco!.len;
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const clamp = (x: number, a = 0, b = 1) => Math.min(Math.max(x, a), b);
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const keys = <T,>(ks: {u: number; v: T}[], lerp: (a: T, b: T, k: number) => T) => (u: number): T => {
  if (u <= ks[0].u) return ks[0].v;
  for (let i = 1; i < ks.length; i++) if (u <= ks[i].u) return lerp(ks[i - 1].v, ks[i].v, smooth((u - ks[i - 1].u) / (ks[i].u - ks[i - 1].u)));
  return ks[ks.length - 1].v;
};
const pl = (ks: [number, number][]) => keys(ks.map(([u, v]) => ({u, v})), (a, b, k) => a + (b - a) * k);

// ------------------------------------------------------------------ geometry of a frog, in its own (u, v) frame
// u along the straight rail (the direction the routes part), v across it: the straight rail is v = 0, the diverging
// rail v = b(u) (crossing it at u = 0, going to v < 0); the other rail of the straight track is v = +G.
const H = 0.036;          // half the rail head
const GW = 0.132;         // wing rail to point, centre to centre (a 60 mm flangeway, drawn a little wide)
const CHK = G - 0.117;    // the check rail's centre line (a 45 mm flangeway from the running rail)
type Frog = {o: [number, number]; du: [number, number]; dv: [number, number]; b: (u: number) => number; ut: number; un: number; uA: number; uW: number; uN: number};
const frogOf = (o: [number, number], du: [number, number], dv: [number, number], b: (u: number) => number, uA: number, uW: number, uN: number): Frog => {
  let lo = -8, hi = 0;  // the throat: where the diverging rail is a wing's width from the straight one
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (b(m) > GW) lo = m; else hi = m; }
  const k = (b(-0.05) - b(0.05)) / 0.1;
  return {o, du, dv, b, ut: (lo + hi) / 2, un: -0.03 / k, uA, uW, uN};
};
const at = (f: Frog, u: number, v: number): [number, number] => [f.o[0] + u * f.du[0] + v * f.dv[0], f.o[1] + u * f.du[1] + v * f.dv[1]];
const c1 = (f: Frog, u: number) => (u < f.ut ? 0 : f.b(u) - GW) - 0.07 * ramp(u, f.uW, 0.5);   // wing rail 1: the straight rail, kinked
const c2 = (f: Frog, u: number) => (u < f.ut ? f.b(u) : GW) + 0.07 * ramp(u, f.uW, 0.5);        // wing rail 2: the diverging rail, kinked
const span = (a: number, b: number, n: number) => Array.from({length: n + 1}, (_, i) => a + (b - a) * i / n);
// polygons in (u, v)
const noseUV = (f: Frog): [number, number][] => {
  const us = span(f.un + 0.1, f.uN, 24);
  return [[f.un, f.b(f.un) / 2], ...us.map((u) => [u, H] as [number, number]), ...us.reverse().map((u) => [u, f.b(u) - H] as [number, number])];
};
const stripUV = (c: (u: number) => number, a: number, b: number, hw: number, n = 40): [number, number][] => {
  const us = span(a, b, n);
  return [...us.map((u) => [u, c(u) + hw] as [number, number]), ...us.reverse().map((u) => [u, c(u) - hw] as [number, number])];
};
const blockUV = (f: Frog): [number, number][] => {
  const us = span(f.uA, f.uN, 40), m = 0.07;
  return [...us.map((u) => [u, Math.max(c2(f, u), 0) + H + m] as [number, number]), ...us.reverse().map((u) => [u, Math.min(c1(f, u), f.b(u)) - H - m] as [number, number])];
};
// an extrusion of a plan polygon given in world/local (x, z)
const plan = (pts: [number, number][], h: number) => {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], -pts[0][1]);
  pts.slice(1).forEach((p) => s.lineTo(p[0], -p[1]));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: h, bevelEnabled: false, curveSegments: 1});
  g.rotateX(-Math.PI / 2);
  return g;
};
const planUV = (f: Frog, uv: [number, number][], h: number) => plan(uv.map(([u, v]) => at(f, u, v)), h);
// a rail with a real profile (foot, web, head) along a centre line of points (x, z)
const railGeos = (pts: [number, number][]) => {
  const n = pts.map((p, i) => {
    const a = pts[Math.max(i - 1, 0)], b = pts[Math.min(i + 1, pts.length - 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    return [dz / l, -dx / l] as [number, number];
  });
  const band = (hw: number) => [...pts.map((p, i) => [p[0] + n[i][0] * hw, p[1] + n[i][1] * hw] as [number, number]),
    ...pts.map((p, i) => [p[0] - n[i][0] * hw, p[1] - n[i][1] * hw] as [number, number]).reverse()];
  const foot = plan(band(0.07), 0.024), web = plan(band(0.012), 0.1), head = plan(band(H), 0.034);
  web.translate(0, 0.02, 0); head.translate(0, 0.114, 0);
  return [foot, web, head];
};
const line = (fn: (s: number) => [number, number], a: number, b: number, n: number) => span(a, b, n).map(fn);

// ------------------------------------------------------------------ the world's crossover: track 1 to track 2, north of the crossing
// s from the toe on track 1 (z = ZT) southwards; the centre line moves over by offX(s), an S-curve 50 m long.
const ZF1 = 38;
const LX = 50, offX = (s: number) => (s <= 0 ? 0 : s >= LX ? -JALUR2 : -JALUR2 * (1 - Math.cos(Math.PI * s / LX)) / 2);
const sOf = (o: number) => LX / Math.PI * Math.acos(1 - 2 * o / -JALUR2);  // the s where the centre line has moved o
const SF1 = sOf(G), SF2 = sOf(-JALUR2 - G), ZT = ZF1 + SF1;
const FROG1 = frogOf([-G / 2, ZF1], [0, -1], [1, 0], (u) => G - offX(u + SF1), -2.4, 1.3, 2.0);
const FROG2 = frogOf([JALUR2 + G / 2, ZT - SF2], [0, 1], [-1, 0], (u) => offX(SF2 - u) + G + JALUR2, -2.4, 1.3, 2.0);
const GAP1 = (FROG1.ut + FROG1.un) / 2;   // u of the middle of track 1's gap
const S_GAP = -(ZF1 - GAP1);               // its s along path1 (z = ZF1 - u)
// axle positions behind a train's front (loco, then the coaches)
const AXLES = [0, ...Array.from({length: CARS}, (_, i) => LOCO + 0.8 + i * (TRAIN.carL + 0.8))].flatMap((f, i) => {
  const L = i === 0 ? LOCO : TRAIN.carL;
  return [f + 2.1, f + 4.3, f + L - 4.3, f + L - 2.1];
});

// ------------------------------------------------------------------ the stage's turnout: a 1:4 frog, real gauge (G), 22 m long
const SF = 12, RR = SF * SF / (2 * G);
const offS = (s: number) => (s <= 0 ? 0 : s * s / (2 * RR));
const FROGS = frogOf([-G / 2, 0], [0, -1], [1, 0], (u) => G - offS(u + SF), -1.6, 0.9, 1.5);
const SL = 0.2;                // stage: top of the sleepers
const RT = SL + 0.148;         // stage: top of the rails
const sxz = (s: number, v: number) => at(FROGS, s - SF, v);  // stage point at s from the toe, v from the straight west rail

const timeline = (n: Naskah) => {
  const atL = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length, from = (i: number) => (i === 0 ? 0 : atL(i) - 0.1), end = (i: number) => (i < 4 ? from(i + 1) : L);
  const u = (i: number, t: number) => clamp((t - from(i)) / (end(i) - from(i)));
  // hook: the first axle rushes at the gap (16 m/s), stops dead just before it (the freeze), creeps over it on the
  // key word, then the bogie's second axle follows
  const V0 = 16, t1 = 1.5, uF = FROG1.ut - 0.55, tk = Math.max(key(0), t1 + 1.6), tE = end(0);
  const vs = (GAP1 - uF) / (tk - t1 - 0.3), vs2 = Math.max(vs, 2.6 / Math.max(tE - tk - 1.5, 2));
  const axle1 = (t: number) => (t < t1 ? uF - V0 * (t1 - t) : t < t1 + 0.3 ? uF : t < tk ? uF + vs * (t - t1 - 0.3) : GAP1 + vs2 * (t - tk));
  const f1 = (t: number) => axle1(t) - ZF1 + 2.1;
  // the ending: T5 over the crossover at 13 m/s, then T6 rushing at the frog exactly as in the first frame
  const T5 = from(4), D5 = L - T5, V5 = 13;
  const f5 = (t: number) => S_GAP - 14 + V5 * (t - T5);
  const f6 = (t: number) => f1(0) + V0 * (t - L);
  const kereta: (Kereta & {cross?: number; dari?: number; sampai?: number})[] = [
    {jalur: 1, len: LEN, front: f1, sampai: from(1)},
    {jalur: 1, len: LEN, front: f5, dari: T5 - 0.05, cross: T5 + (14 - S_GAP) / V5},
    {jalur: 1, len: LEN, front: f6, dari: T5 - 0.05, cross: L + (0 - f1(0)) / V0},
  ];
  const palang = (t: number) => palangFor(kereta.flatMap((k) => (k.cross === undefined ? [] : [{front: k.front, len: k.len, at: k.cross}])), t);
  const ada = (t: number) => kereta.filter((k) => t >= (k.dari ?? -Infinity) && t < (k.sampai ?? Infinity));
  const jeglek5 = AXLES.map((a) => T5 + (a + 14) / V5).filter((t) => t < L - 0.5);
  const tTr = T5 + Math.max(14 / V5 + (LEN + 6) / V5, 0.5 * D5);  // the ending's camera leaves the train once its tail is over the frog
  // shot 2: lights in order, the point on the key word
  const k1 = key(1), a1 = atL(1);
  const early = k1 - a1 > 2.4;
  const lit2 = {lidah: early ? a1 + 0.6 : a1 + 0.2, lantak: early ? a1 + 0.6 + (k1 - a1 - 0.6) / 2 : a1 + 0.5,
    jarum: k1, sayap: k1 + 1.6, celah: k1 + 3.2};
  // shot 3: the wheel's u over the frog, two passes; the first steps over the gap 2 s after the key word
  const s3a = from(2), s3e = end(2), k2 = Math.max(key(2), s3a + 1), mid3 = k2 + 2 + (s3e - k2 - 2) * 0.45;
  const wheel3 = (t: number) => (t < mid3 ? pl([[s3a, -1.7], [k2 + 2, FROGS.un + 0.05], [mid3, 1.0]])(t) : pl([[mid3, -1.4], [s3e - 1.6, FROGS.un + 0.05], [s3e, 0.7]])(t));
  const jeglek3 = [k2 + 2, s3e - 1.6];
  // shot 4: phases as fractions of the time from the key word to the shot's end
  const k3 = key(3), e4 = end(3), d4 = e4 - k3, p = (x: number) => k3 + x * d4;
  const wheel4 = pl([[from(3), -2.6], [k3, -1.9], [p(0.33), -0.3], [p(0.45), -0.22], [p(0.68), FROGS.un + 0.1], [e4, 1.0]]);
  return {at: atL, key, from, end, length: L, u, kereta, ada, palang, f1, f5, f6, axle1, tk, t1, tE, vs2, T5, D5, tTr, jeglek5,
    jeglekHook: [tk, tk + 2.2 / vs2].filter((t) => t < tE - 0.2), lit2, wheel3, mid3, jeglek3, wheel4,
    ghostA: p(0.08), ghostX: p(0.33), ghostOut: p(0.45), passC: p(0.68)};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ labels, arrows, sparks, marks
const Label: React.FC<{text: string; p: V3; h: number; c: string; o?: number}> = ({text, p, h, c, o = 1}) => {
  const tex = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 160;
    const g = cv.getContext('2d')!;
    g.font = 'bold 92px sans-serif';
    const w = Math.min(g.measureText(text).width + 60, 512);
    g.fillStyle = 'rgba(10,16,24,0.78)';
    g.beginPath(); g.roundRect((512 - w) / 2, 14, w, 132, 30); g.fill();
    g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 84);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text, c]);
  if (o <= 0.01) return null;
  return <sprite position={p} scale={[h * 3.2, h, 1]} renderOrder={10}><spriteMaterial map={tex} toneMapped={false} depthTest={false} transparent opacity={o} /></sprite>;
};
const Arrow: React.FC<{from: V3; dir: V3; len: number; c: string; r?: number}> = ({from, dir, len, c, r = 0.02}) => {
  const d = new THREE.Vector3(...dir).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  const sh = len - r * 4;
  return (
    <group position={from} quaternion={q}>
      <mesh position={[0, sh / 2, 0]}><cylinderGeometry args={[r, r, sh, 12]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
      <mesh position={[0, sh + r * 2, 0]}><coneGeometry args={[r * 2.6, r * 4, 16]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
    </group>
  );
};
const Sparks: React.FC<{p: V3; frame: number; c: string}> = ({p, frame, c}) => (
  <group position={p}>
    {Array.from({length: 14}, (_, i) => {
      const age = ((frame + i * 3) % 12) / 12, a = rand(i * 7 + Math.floor((frame + i * 3) / 12)) * Math.PI * 2;
      const v = 0.25 + rand(i + 3) * 0.2;
      return <mesh key={i} position={[Math.cos(a) * v * age * 0.6 + 0.05 * age, 0.25 * age - 0.3 * age * age, Math.sin(a) * v * age * 0.6]}>
        <boxGeometry args={[0.03, 0.03, 0.03]} /><meshBasicMaterial color={c} toneMapped={false} transparent opacity={1 - age} /></mesh>;
    })}
  </group>
);
const Silang: React.FC<{p: V3; s: number}> = ({p, s}) => (s < 0.01 ? null : (
  <group position={p} scale={s} rotation={[-Math.PI / 2, 0, 0]}>
    {[0.785, -0.785].map((r) => <mesh key={r} rotation={[0, 0, r]}><boxGeometry args={[0.36, 0.06, 0.02]} /><meshBasicMaterial color="#ff2a1a" toneMapped={false} depthTest={false} /></mesh>)}
  </group>
));
const Centang: React.FC<{p: V3; s: number}> = ({p, s}) => (s < 0.01 ? null : (
  <group position={p} scale={s} rotation={[-Math.PI / 2, 0, 0]}>
    <mesh position={[-0.06, -0.03, 0]} rotation={[0, 0, -0.8]}><boxGeometry args={[0.14, 0.05, 0.02]} /><meshBasicMaterial color="#3dff7a" toneMapped={false} depthTest={false} /></mesh>
    <mesh position={[0.06, 0.04, 0]} rotation={[0, 0, 0.9]}><boxGeometry args={[0.28, 0.05, 0.02]} /><meshBasicMaterial color="#3dff7a" toneMapped={false} depthTest={false} /></mesh>
  </group>
));
// a glowing outline round a rectangle in a frog's (u, v), just above the rails
const Outline: React.FC<{f: Frog; u0: number; u1: number; v0: number; v1: number; y: number; c: string; o: number; w?: number}> = ({f, u0, u1, v0, v1, y, c, o, w = 0.018}) => {
  const seg = (a: [number, number], b: [number, number], k: number) => {
    const dx = b[0] - a[0], dz = b[1] - a[1];
    return <mesh key={k} position={[(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2]} rotation={[0, Math.atan2(dx, dz), 0]}>
      <boxGeometry args={[w, w, Math.hypot(dx, dz) + w]} /><meshBasicMaterial color={c} toneMapped={false} transparent opacity={o} /></mesh>;
  };
  const p = [at(f, u0, v0), at(f, u1, v0), at(f, u1, v1), at(f, u0, v1)];
  return o < 0.02 ? null : <>{p.map((a, i) => seg(a, p[(i + 1) % 4], i))}{
    <mesh position={[(p[0][0] + p[2][0]) / 2, y - 0.005, (p[0][1] + p[2][1]) / 2]} rotation={[-Math.PI / 2, 0, Math.atan2(f.du[0], f.du[1])]}>
      <planeGeometry args={[Math.abs(v1 - v0), Math.abs(u1 - u0)]} /><meshBasicMaterial color={c} toneMapped={false} transparent opacity={o * 0.35} depthWrite={false} /></mesh>}</>;
};

// ------------------------------------------------------------------ steel
const Steel: React.FC<{glow?: number; c?: string; head?: boolean}> = ({glow = 0, c = '#ffb020', head}) => (
  glow > 0.02
    ? <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.25 + glow * 0.9} metalness={0.4} roughness={0.4} />
    : <meshStandardMaterial color={head ? '#dde2e6' : '#9aa1a8'} metalness={0.35} roughness={head ? 0.3 : 0.45} />
);
const RailM: React.FC<{g: THREE.BufferGeometry[]; y: number; glow?: number; c?: string}> = ({g, y, glow, c}) => (
  <group position={[0, y, 0]}>
    {g.map((x, i) => <mesh key={i} geometry={x} castShadow receiveShadow><Steel glow={glow} c={c} head={i === 2} /></mesh>)}
  </group>
);

// ------------------------------------------------------------------ the world's crossover (children of DuniaKereta)
const Crossover: React.FC<{blink: number}> = ({blink}) => {
  const g = useMemo(() => {
    const rails = [
      railGeos(line((s) => [G / 2 - offX(s), ZT - s], 0.3, LX, 120)),
      railGeos(line((s) => [-G / 2 - offX(s), ZT - s], 0.3, LX, 120)),
    ];
    const frogs = [FROG1, FROG2].map((f) => ({
      block: planUV(f, blockUV(f), 0.152),
      parts: [noseUV(f), stripUV((u) => c1(f, u), f.uA, f.uW + 0.5, H), stripUV((u) => c2(f, u), f.uA, f.uW + 0.5, H)].map((p) => planUV(f, p, 0.006)),
      chk: railGeos(span(-2.2, 2.2, 30).map((u) => at(f, u, CHK - 0.05 * (ramp(-u, 1.7, 0.5) + ramp(u, 1.7, 0.5))))),
    }));
    const sleepers = span(-3, LX + 3, 86).map((s) => {
      const a = [-offX(s), ZT - s], b = [-offX(s + 0.5), ZT - s - 0.5];
      return {p: [a[0], TOP - 0.08, a[1]] as V3, ry: Math.atan2(b[0] - a[0], b[1] - a[1])};
    });
    return {rails, frogs, sleepers};
  }, []);
  return (
    <>
      {g.rails.map((r, i) => <RailM key={i} g={r} y={TOP} />)}
      {g.sleepers.map((s, i) => <mesh key={i} position={s.p} rotation={[0, s.ry, 0]} receiveShadow><boxGeometry args={[2.9, 0.16, 0.26]} /><meshStandardMaterial color="#a9a69e" roughness={0.9} /></mesh>)}
      {g.frogs.map((f, i) => (
        <group key={i}>
          {/* a cast crossing: one steel block, the running surfaces polished on top, the flangeways and the gap dark */}
          <mesh geometry={f.block} position={[0, TOP, 0]} castShadow receiveShadow><meshStandardMaterial color="#3e4246" metalness={0.6} roughness={0.55} /></mesh>
          {f.parts.map((p, k) => <mesh key={k} geometry={p} position={[0, TOP + 0.152, 0]}><meshStandardMaterial color="#d5dade" metalness={0.8} roughness={0.2} /></mesh>)}
          <RailM g={f.chk} y={TOP} />
        </group>
      ))}
      <Outline f={FROG1} u0={FROG1.ut} u1={FROG1.un} v0={-H - 0.02} v1={H + 0.02} y={TOP + 0.165} c="#ff2a1a" o={blink} w={0.03} />
    </>
  );
};

// ------------------------------------------------------------------ the stage: the turnout model
type Lit = {lidah: number; lantak: number; jarum: number; sayap: number; celah: number; paksa: number};
const NOLIT: Lit = {lidah: 0, lantak: 0, jarum: 0, sayap: 0, celah: 0, paksa: 0};
const Turnout: React.FC<{lit: Lit; frame: number}> = ({lit, frame}) => {
  const f = FROGS;
  const g = useMemo(() => ({
    stockE: railGeos(line((s) => sxz(s, G), -5, 19, 2)),
    stockW: railGeos([...line((s) => sxz(s, 0), -5, 0, 2), ...line((s) => sxz(s, -offS(s)), 0.25, 19, 60)]),
    bladeS: railGeos(line((s) => sxz(s, 0), 0.1, 5, 2)),
    bladeC: railGeos(line((s) => sxz(s, G - offS(s) - 0.004 * (5 - s)), 0.1, 5, 30)),
    closS: railGeos(line((s) => sxz(s, 0), 5.05, SF + f.uA + 0.02, 2)),
    closC: railGeos(line((s) => sxz(s, G - offS(s)), 5.05, SF + f.uA + 0.02, 30)),
    legS: railGeos(line((s) => sxz(s, 0), SF + f.uN - 0.02, 19, 2)),
    legC: railGeos(line((s) => sxz(s, G - offS(s)), SF + f.uN - 0.02, 19, 30)),
    chk: railGeos(span(-1.9, 1.9, 30).map((u) => at(f, u, CHK - 0.06 * (ramp(-u, 1.4, 0.5) + ramp(u, 1.4, 0.5))))),
    nose: planUV(f, noseUV(f), 0.148),
    w1: planUV(f, stripUV((u) => c1(f, u), f.uA, f.uW + 0.5, H), 0.148),
    w2: planUV(f, stripUV((u) => c2(f, u), f.uA, f.uW + 0.5, H), 0.148),
    base: planUV(f, blockUV(f), 0.02),
    sleepers: span(-4.5, 18.5, 38).map((s) => {
      const vl = -offS(s + 0.5) - 0.7, vr = G + 0.7, [x, z] = sxz(s, (vl + vr) / 2);
      return {p: [x, SL / 2, z] as V3, w: vr - vl};
    }),
  }), [f]);
  const pulse = lit.celah * (0.55 + 0.45 * Math.sin(frame * 0.35));
  const Y = '#ffd23a', W = '#ffffff', O = '#ff8a1a', LG = '#9dff8a', B = '#38a8ff';
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial color="#1a2028" roughness={0.95} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-1.6, 0.005, 1]} receiveShadow><planeGeometry args={[7.5, 26]} /><meshStandardMaterial color="#3a3d42" roughness={1} /></mesh>
      {g.sleepers.map((s, i) => <mesh key={i} position={s.p} castShadow receiveShadow><boxGeometry args={[s.w, SL, 0.26]} /><meshStandardMaterial color="#b3b0a8" roughness={0.9} /></mesh>)}
      <mesh geometry={g.base} position={[0, SL, 0]} receiveShadow><meshStandardMaterial color="#3e4246" metalness={0.5} roughness={0.6} /></mesh>
      <RailM g={g.stockE} y={SL} glow={lit.lantak} c={W} />
      <RailM g={g.stockW} y={SL} glow={lit.lantak} c={W} />
      <RailM g={g.bladeS} y={SL} glow={lit.lidah} c={Y} />
      <RailM g={g.bladeC} y={SL} glow={lit.lidah} c={Y} />
      <RailM g={g.closS} y={SL} />
      <RailM g={g.closC} y={SL} />
      <RailM g={g.legS} y={SL} />
      <RailM g={g.legC} y={SL} />
      <RailM g={g.chk} y={SL} glow={lit.paksa} c={B} />
      <mesh geometry={g.nose} position={[0, SL, 0]} castShadow receiveShadow><Steel glow={lit.jarum} c={O} head /></mesh>
      <mesh geometry={g.w1} position={[0, SL, 0]} castShadow receiveShadow><Steel glow={lit.sayap} c={LG} head /></mesh>
      <mesh geometry={g.w2} position={[0, SL, 0]} castShadow receiveShadow><Steel glow={lit.sayap} c={LG} head /></mesh>
      <Outline f={f} u0={f.ut} u1={f.un} v0={-H - 0.015} v1={H + 0.015} y={RT + 0.01} c="#ff2a1a" o={pulse} w={0.022} />
    </group>
  );
};

// a wheelset on the stage: lathe wheels (conical tread, flange inside), u along the frog, v shift sideways
const wheelGeo = () => new THREE.LatheGeometry(([[0.09, 0.13], [0.18, 0.13], [0.2, 0.05], [0.4, 0.05], [0.4, 0.11], [0.455, 0.11], [0.465, -0.04],
  [0.462, -0.075], [0.4, -0.075], [0.4, -0.03], [0.2, -0.03], [0.18, -0.09], [0.09, -0.09], [0.09, 0.13]] as [number, number][])
  .map(([r, y]) => new THREE.Vector2(r, y)), 64);
const flangeGeo = () => new THREE.LatheGeometry(([[0.461, -0.039], [0.508, -0.053], [0.508, -0.066], [0.461, -0.076], [0.461, -0.039]] as [number, number][])
  .map(([r, y]) => new THREE.Vector2(r, y)), 64);
const treadGeo = () => new THREE.LatheGeometry(([[0.468, 0.105], [0.473, -0.035], [0.466, -0.035], [0.461, 0.105], [0.468, 0.105]] as [number, number][])
  .map(([r, y]) => new THREE.Vector2(r, y)), 64);
const RW = 0.464;  // rolling radius
const Wheelset: React.FC<{u: number; v?: number; dy?: number; both?: boolean; see?: number; ghost?: number; flange?: number; tread?: number}> = (p) => {
  const [x, z] = at(FROGS, p.u, p.v ?? 0);
  return <WheelsetAt {...p} p={[x + G / 2, RT + RW + (p.dy ?? 0), z]} spin={p.u / RW} />;
};
// the world's trains: real wheels (flange inside, conical tread) over the model's plain ones on the lead axles
const RodaDunia: React.FC<{front: number}> = ({front}) => (
  <>{AXLES.slice(0, 4).map((a) => {
    const s = front - a;
    return <WheelsetAt key={a} p={[0, TOP + 0.148 + RW, -s]} spin={s / RW} />;
  })}</>
);
const WheelsetAt: React.FC<{p: V3; spin: number; both?: boolean; see?: number; ghost?: number; flange?: number; tread?: number}> =
  ({p, spin, both = true, see = 1, ghost = 0, flange = 0, tread = 0}) => {
    const g = useMemo(() => ({w: wheelGeo(), f: flangeGeo(), t: treadGeo()}), []);
    const mat = (c: string, glow: number) => (ghost > 0
      ? <meshBasicMaterial color="#ff3b30" transparent opacity={0.35 * ghost} depthWrite={false} side={THREE.DoubleSide} />
      : glow > 0.02 ? <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.9 * glow} transparent={see < 1} opacity={Math.max(see, 0.85)} toneMapped={false} />
        : <meshStandardMaterial color="#9aa1a8" metalness={0.75} roughness={0.3} transparent={see < 1} opacity={see} depthWrite={see >= 1} side={THREE.DoubleSide} />);
    return (
      <group position={p} rotation={[-spin, 0, 0]}>
        {[-1, 1].filter((s) => both || s < 0).map((s) => (
          <group key={s} position={[s * G / 2, 0, 0]} rotation={[0, 0, -s * Math.PI / 2]}>
            <mesh geometry={g.w}>{mat('#9aa1a8', 0)}</mesh>
            <mesh geometry={g.f}>{mat('#ff8a1a', flange)}</mesh>
            {tread > 0.02 && ghost === 0 && <mesh geometry={g.t}>{mat('#3dff7a', tread)}</mesh>}
            {ghost === 0 && <mesh position={[0, 0.135, 0.3]}><boxGeometry args={[0.05, 0.01, 0.12]} /><meshBasicMaterial color="#f2f2f2" transparent opacity={see} /></mesh>}
          </group>
        ))}
        <mesh rotation={[0, 0, Math.PI / 2]} position={[both ? 0 : -G / 4 - 0.1, 0, 0]}><cylinderGeometry args={[0.07, 0.07, both ? G + 0.3 : G / 2, 16]} />
          {ghost > 0 ? <meshBasicMaterial color="#ff3b30" transparent opacity={0.3 * ghost} depthWrite={false} /> : <meshStandardMaterial color="#5d6168" metalness={0.7} roughness={0.35} transparent={see < 1} opacity={see} />}</mesh>
      </group>
    );
  };

// where the west wheel's tread (v from -0.11 to +0.04) rests: on wing rail 1, on the point, or both
const contact = (u: number) => {
  const f = FROGS, wing = c1(f, u) + H > -0.11 && u < f.uW + 0.3, nose = u >= f.un;
  return {wing, nose};
};
const Patch: React.FC<{u: number; v0: number; v1: number}> = ({u, v0, v1}) => {
  const [x, z] = at(FROGS, u, (v0 + v1) / 2);
  return <mesh position={[x, RT + 0.004, z]}><boxGeometry args={[Math.abs(v1 - v0), 0.008, 0.07]} /><meshBasicMaterial color="#3dff7a" toneMapped={false} /></mesh>;
};

const Stage: React.FC<{t: number; frame: number; tl: TL; i: number}> = ({t, frame, tl, i}) => {
  const f = FROGS, L2 = tl.lit2;
  if (i === 1) {
    const lit: Lit = {...NOLIT, lidah: ramp(t, L2.lidah, 0.4), lantak: ramp(t, L2.lantak, 0.4), jarum: ramp(t, L2.jarum, 0.4), sayap: ramp(t, L2.sayap, 0.4), celah: ramp(t, L2.celah, 0.4)};
    const lab = (text: string, p: [number, number], c: string, t0: number, y = 0.9, h = 0.75) => <Label text={text} p={[p[0], RT + y, p[1]]} h={h} c={c} o={ramp(t, t0, 0.3)} />;
    return (
      <group position={STAGE}>
        <Turnout lit={lit} frame={frame} />
        {lab('LIDAH', sxz(2.5, G / 2), '#ffd23a', L2.lidah, 1.0)}
        {lab('REL LANTAK', sxz(-2.5, G + 0.3), '#ffffff', L2.lantak, 1.2)}
        {lab('JARUM', at(f, 0.75, -0.55), '#ff8a1a', L2.jarum, 0.5, 0.4)}
        {lab('REL SAYAP', at(f, -0.8, 0.95), '#9dff8a', L2.sayap, 0.6, 0.4)}
        {lab('CELAH', at(f, (f.ut + f.un) / 2, -0.75), '#ff5a4a', L2.celah, 0.35, 0.36)}
      </group>
    );
  }
  if (i === 2) {
    const u = tl.wheel3(t), c = contact(u), dip = -0.012 * Math.exp(-(((u - (f.un + 0.04)) / 0.05) ** 2));
    const on = ramp(t, tl.key(2), 0.4);
    return (
      <group position={STAGE}>
        <Turnout lit={{...NOLIT, jarum: 0.35, sayap: 0.35, celah: 0.6 * (1 - on)}} frame={frame} />
        <Wheelset u={u} dy={dip} both={false} see={0.32} flange={on} tread={on} />
        {on > 0.5 && c.wing && <Patch u={u} v0={Math.max(c1(f, u) - H, -0.11)} v1={Math.min(c1(f, u) + H, 0.04)} />}
        {on > 0.5 && c.nose && <Patch u={u} v0={Math.max(f.b(u) - H, -0.11)} v1={H} />}
        <Label text="BIBIR RODA" p={[...((): V3 => { const [x, z] = at(f, u, 0.45); return [x, RT + 0.08, z - 0.35]; })()]} h={0.13} c="#ff8a1a" o={on * ramp(t, tl.key(2) + 1, 0.4)} />
      </group>
    );
  }
  // i === 3: the whole wheelset, the check rail, the ghost
  const u = tl.wheel4(t), paksa = ramp(t, tl.key(3), 0.4);
  const gIn = ramp(t, tl.ghostA, 0.4) * (1 - ramp(t, tl.ghostOut - 0.4, 0.6)), gShift = -0.095 * ramp(t, tl.ghostA + 0.2, (tl.ghostX - tl.ghostA) * 0.6);
  const xS = ramp(t, tl.ghostX - 0.1, 0.25) * (1 - ramp(t, tl.ghostOut + 0.4, 0.4));
  const real = ramp(t, tl.ghostOut, 0.5), tick = ramp(t, tl.passC, 0.3);
  const [ax, az] = at(f, u, G / 2), [cx, cz] = at(f, u, CHK + H), [nx, nz] = at(f, f.un, 0);
  return (
    <group position={STAGE}>
      <Turnout lit={{...NOLIT, paksa, jarum: 0.3}} frame={0} />
      <Wheelset u={u} />
      {gIn > 0.01 && <Wheelset u={u} v={gShift} ghost={gIn} />}
      <Label text="REL PAKSA" p={[cx - 0.3, RT + 0.6, cz - 1.1]} h={0.24} c="#38a8ff" o={paksa} />
      <Silang p={[nx, RT + 0.5, nz]} s={xS} />
      {real > 0.05 && <Sparks p={[cx - 0.02, RT + 0.03, cz]} frame={Math.round(t * 30)} c="#7fd0ff" />}
      {real > 0.05 && <Arrow from={[ax - 0.62, RT + RW + 0.3, az]} dir={[1, 0, 0]} len={1.2 * real} c="#38a8ff" r={0.025} />}
      <Centang p={[nx - 0.12, RT + 0.5, nz]} s={tick} />
    </group>
  );
};

// ------------------------------------------------------------------ cameras: one shot per line, moving all through it
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean; i: number};
const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
const shotAt = (tl: TL, t: number): Shot => {
  const i = t < tl.from(1) ? 0 : t < tl.from(2) ? 1 : t < tl.from(3) ? 2 : t < tl.from(4) ? 3 : 4, u = tl.u(i, t);
  const g1 = at(FROG1, GAP1, 0);
  if (i === 0) {
    // low by the frog, backing off in front of the rushing wheel; after the freeze round to its side, creeping in
    const a = ramp(t, tl.t1 + 0.3, 2.2);
    const c0: V3 = [-1.95, 0.8, g1[1] - 3.6 - 0.9 * Math.min(t / tl.t1, 1)], l0: V3 = [-0.5, 0.6, g1[1] + 6];
    const c1v: V3 = [-2.9 + 0.2 * u, 1.1 - 0.1 * u, g1[1] - 2.3 + 0.4 * u], l1: V3 = [-0.75, 0.5, g1[1] + 0.7];
    return {cam: mix(c0, c1v, a), at: mix(l0, l1, a), fov: 48 - 6 * a, shadow: 25, i};
  }
  if (i === 1) {
    // the model from above: the whole turnout, then orbiting 90° and closing in on the frog
    const kj = clamp((tl.lit2.jarum - tl.from(1)) / (tl.end(1) - tl.from(1)), 0.2, 0.8);  // the point lights here: be over it
    const th = (Math.PI / 2) * smooth(u), k = smooth(clamp((u - 0.1) / (kj - 0.1))), k2 = smooth(clamp((u - kj) / (1 - kj)));
    const c = mix([-1.5, 0, 5.5], [-0.8, 0, 0.0], k), r = 11 - 5.5 * k - 0.8 * k2, h = 24 - 15 * k - 1.4 * k2;
    return {cam: st([c[0] - Math.sin(th) * r, h, c[2] + Math.cos(th) * r]), at: st([c[0], 0.2, c[2]]), fov: 42, shadow: 20, stage: true, i};
  }
  if (i === 2) {
    // from above the field side and ahead, following the wheel (tops of wing rail and point in sight);
    // the second pass side-on, low
    const uw = tl.wheel3(t), [x, z] = at(FROGS, uw, 0), b = ramp(t, tl.mid3 - 0.2, 0.9);
    const camA: V3 = [x - 4.3 + 0.4 * u, RT + 1.6, z - 1.3], atA: V3 = [x, RT - 0.2, z + 0.05];
    const camB: V3 = [x - 3.7, RT + 0.6, z - 0.5], atB: V3 = [x + 0.1, RT + 0.32, z];
    return {cam: st(mix(camA, camB, b)), at: st(mix(atA, atB, b)), fov: 42, shadow: 8, stage: true, i};
  }
  if (i === 3) {
    // top-down on the wheelset, turning a little and closing in on the point
    const uw = tl.wheel4(t), [x, z] = at(FROGS, uw, G / 2), k = ramp(t, tl.ghostA, tl.end(3) - tl.ghostA);
    const cx = x - 0.1 * k, d = 6.3 - 0.9 * k, rot = 0.25 - 0.4 * u;
    return {cam: st([cx + Math.sin(rot) * 0.6, RT + d, z + 1.0]), at: st([cx, RT, z - 0.1]), fov: 44, shadow: 8, stage: true, i};
  }
  // 5: tracking beside the train over the crossover, the closed crossing ahead; then down to the frog = the hook's frame 0
  const tr = ramp(t, tl.tTr, Math.max(tl.length - 0.25 - tl.tTr, 1));
  const zc = g1[1] + 12 - 1.6 * (t - tl.T5);
  // from the west, beyond track 2 (outside its masts): the crossover in front, the train on track 1, the crossing and
  // its queue ahead
  const camA: V3 = [-12.5, 4.5, zc], atA: V3 = [-1.0, 0.6, zc - 14];
  const h0 = shotAt(tl, 0);
  const camM: V3 = mix(camA, [-3.2, 2.2, g1[1] - 6.5], smooth(clamp(tr * 1.6)));
  return {cam: mix(camM, h0.cam, smooth(clamp((tr - 0.35) / 0.65))), at: mix(atA, h0.at, smooth(clamp(tr * 1.3))), fov: 48 + (h0.fov - 48) * tr, shadow: 40, i};
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = shot.stage ? 0.05 : 0.08; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.shadow;
  // the hook's gap blinks; it stays lit while the wheels are near it
  const blink = shot.i === 0 || shot.i === 4 ? (Math.floor(frame / 6) % 2 === 0 ? 1 : 0.35) : 0;
  return (
    <>
      {shot.stage ? <color attach="background" args={['#0c1016']} /> : <Sky />}
      <fog attach="fog" args={[shot.stage ? '#0c1016' : '#d4e2ec', shot.stage ? 40 : 150, shot.stage ? 160 : 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', shot.stage ? 0.8 : 1.0]} />
      <ambientLight intensity={shot.stage ? 0.7 : 0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - (shot.stage ? 8 : 60), shot.stage ? 22 : 70, f[2] + (shot.stage ? 12 : 45)]} target-position={f} intensity={shot.stage ? 2.6 : 3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? (
        <>
          <pointLight position={[STAGE[0] - 6, 7, STAGE[2] + 8]} intensity={50} distance={40} color="#bcd6ff" />
          <Stage t={t} frame={frame} tl={tl} i={shot.i} />
        </>
      ) : (
        <DuniaKereta frame={frame} t={t} palangAt={tl.palang} kereta={tl.ada(t)} views={views}>
          {tl.ada(t).map((k, i) => {
            const fr = k.front(t);
            return fr > -720 && fr - k.len < 720 && <Train key={i} path={k.jalur === 1 ? path1 : path2} front={fr} frame={frame} cars={CARS} />;
          })}
          {tl.ada(t).map((k, i) => k.jalur === 1 && Math.abs(-k.front(t) - ZF1) < 60 && <RodaDunia key={`r${i}`} front={k.front(t)} />)}
          <Crossover blink={blink} />
        </DuniaKereta>
      )}
    </>
  );
};

// ------------------------------------------------------------------ one key word on screen per beat (max three words)
const KATA = (tl: TL, t: number): {text: string; c: string; at: number} | null => {
  const k = tl.key;
  if (t < tl.from(1)) return t >= tl.t1 ? {text: 'REL TERPUTUS?', c: '#ff5a4a', at: tl.t1} : null;
  if (t < tl.from(2)) return t >= tl.lit2.celah ? {text: 'SENGAJA BOLONG', c: '#ff5a4a', at: tl.lit2.celah} : t >= k(1) ? {text: 'JARUM WESEL', c: '#ff8a1a', at: k(1)} : null;
  if (t < tl.from(3)) return t >= tl.jeglek3[0] ? {text: 'MELANGKAHI CELAH', c: '#3dff7a', at: tl.jeglek3[0]} : t >= k(2) ? {text: 'TAPAK LEBAR', c: '#3dff7a', at: k(2)} : null;
  if (t < tl.from(4)) return t >= tl.passC ? {text: 'DIPAKSA LURUS', c: '#3dff7a', at: tl.passC} : t >= tl.ghostA && t < tl.ghostOut + 0.3 ? {text: 'TANPA REL PAKSA', c: '#ff5a4a', at: tl.ghostA}
    : t >= k(3) ? {text: 'REL PAKSA', c: '#38a8ff', at: k(3)} : null;
  return t >= k(4) ? {text: 'JEGLEK!', c: '#ffffff', at: k(4)} : null;
};
const Overlay: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const kata = KATA(tl, t);
  if (!kata) return null;
  const pop = 1 + 0.18 * (1 - Math.min((t - kata.at) / 0.25, 1));
  return (
    <AbsoluteFill style={{pointerEvents: 'none', fontFamily: 'sans-serif'}}>
      <div style={{position: 'absolute', top: 250, width: '100%', textAlign: 'center', fontWeight: 900, fontSize: 96 * pop, color: kata.c,
        textShadow: '0 0 24px rgba(0,0,0,0.6), 0 6px 0 rgba(0,0,0,0.55)', letterSpacing: 2}}>{kata.text}</div>
    </AbsoluteFill>
  );
};

export const JarumWeselRelPaksa: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const t = frame / fps, sfx = (s: number) => Math.max(0, Math.round(s * fps));
  const S = (at: number, name: string, v: number, k?: string | number) => <Sequence key={k ?? `${name}${at}`} from={sfx(at)}><Audio src={staticFile(`sfx/${name}.wav`)} volume={v} /></Sequence>;
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} />
      </ThreeCanvas>
      <Overlay t={t} tl={tl} />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.5} /></Sequence>
      {S(0, 'kereta', 0.3)}
      {S(tl.t1 - 0.05, 'heartbeat', 0.3)}
      {tl.jeglekHook.map((h, i) => S(h - 0.03, 'hit', 0.45, `jh${i}`))}
      {S(tl.key(1) - 0.05, 'pop-up', 0.35)}
      {S(tl.lit2.celah - 0.05, 'heartbeat', 0.25)}
      {S(tl.key(2) - 0.05, 'sparkle', 0.3)}
      {tl.jeglek3.map((h, i) => S(h - 0.03, 'hit', 0.4, `j3${i}`))}
      {S(tl.key(3) - 0.05, 'metal', 0.35)}
      {S(tl.ghostX - 0.05, 'wrong', 0.28)}
      {S(tl.passC - 0.05, 'correct', 0.3)}
      {S(tl.key(4) - 0.05, 'kereta', 0.3)}
      {tl.jeglek5.map((h, i) => S(h - 0.02, 'hit', 0.22, `j5${i}`))}
      {[1, 2, 3, 4].map((i) => S(tl.from(i), 'whoosh', 0.15, `w${i}`))}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
