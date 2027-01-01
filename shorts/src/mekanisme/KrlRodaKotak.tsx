import {useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {UnitKereta} from '../kit3d/kereta/armada';
import {Naskah, Sky, TOP, bedShape, captionLines, makeTextures, viewsOf} from './dunia';
import {DuniaKereta, palangFor, path1} from './duniaKereta';

// "Andai roda KRL kotak": square wheels of side 86 cm, on track 1 between the rice fields.
// 1 hook: a square wheel slams down side after side on flat rail, the whole KRL hops; the camera pulls back.
// 2 a gauge at the axle: 18 cm up and down; faster is only worse; then low humps rise on the rail: half of it is left,
//   the tea on the cut-open floor still spills.
// 3 the humps ahead grow to the right shape (inverted catenaries); the wheel rolls onto them and its axle runs dead
//   straight: 0 CM. The humps end, the wheel drops on flat rail and stands on its corner: frame 0 again.
// The motion is computed: a wheel's angle from where it is, its height as the lowest at which nothing cuts the rail.

const A = 0.43, SISI = 2 * A, B = 2 * A * Math.asinh(1), SUDUT = A * Math.SQRT2;  // half side, side = a quarter turn on the flat, a hump's width, centre to corner
const REL = TOP + 0.146;                    // the rail's top in the world
const AS = 3 * B, POROS = 18 * B;           // axles of a bogie 3 humps apart, bogies 18: every wheel in the same phase
const X_HERO = 6.9 + AS / 2;                // the leading axle on the front car (the car's own x)
const ANGKAT = 0.2;                         // the body rides this much higher, clear of the corners
const S0 = 352, S2 = 432;                   // where the leading axle is at frame 0 (and at the very end), and where line 2 starts
const V0 = 1.25;
const clamp = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ramp = (t: number, a: number, d: number) => smooth(clamp((t - a) / d, 0, 1));

// ------------------------------------------------------------------ rolling
// metres run over time from a speed, tabulated; runs on beyond both ends at the end speeds
const jalan = (v: (t: number) => number, t0: number, t1: number, jangkar: number, X: number) => {
  const dt = 1 / 120, n = Math.ceil((t1 - t0) / dt), s = [0];
  for (let i = 0; i < n; i++) s.push(s[i] + v(t0 + (i + 0.5) * dt) * dt);
  const f = (t: number) => {
    const u = (t - t0) / dt;
    if (u <= 0) return u * dt * v(t0);
    if (u >= n) return s[n] + (u - n) * dt * v(t1);
    const i = Math.floor(u);
    return lerp(s[i], s[i + 1], u - i);
  };
  const geser = X - f(jangkar);
  return (t: number) => f(t) + geser;
};
// quarter turns since standing on a corner -> the wheel's angle (0 = a side flat down)
const putar = (q: number, gundukan: boolean) => {
  const n = Math.floor(q), f = q - n;
  if (gundukan) return n * (Math.PI / 2) + Math.PI / 2 + Math.atan(Math.sinh(((f - 0.5) * B) / A));
  return (n + (f < 0.5 ? 0 : 1)) * (Math.PI / 2) + Math.PI / 4 + Math.asin((SISI * (f < 0.5 ? f : f - 1)) / SUDUT);
};
const profil = (x: number) => A * (Math.SQRT2 - Math.cosh(x / A));  // a hump, x from its top, height above the valley
// the lowest centre height at which the turned square does not cut into the rail
const tinggi = (X: number, sudut: number, rel: (x: number) => number) => {
  const sisi = [0, 1, 2, 3].map((i) => { const a = -sudut + (i * Math.PI) / 2; return [Math.cos(a), Math.sin(a)]; }).filter((n) => n[1] < -1e-4);
  let h = 0;
  for (let i = 0; i <= 124; i++) {
    const dx = (i / 62 - 1) * 0.615;
    let bawah = -9;
    for (const [nx, ny] of sisi) bawah = Math.max(bawah, (A - nx * dx) / ny);
    h = Math.max(h, rel(X + dx) - bawah);
  }
  return h;
};

type Bagian = {X: (t: number) => number; t0: number; asal: number; n: number; k: (j: number, t: number) => number; q: (u: number, d: number) => number};
// X: the leading axle; the humps run from asal, n of them, each k(j, t) of the right height; q: quarter turns of the axle d behind

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6, E = n.length;
  const kata = (i: number, re: RegExp, sejak = 0) => n.lines[i].words.find((w) => re.test(w.w) && w.s >= sejak)?.s;
  const a1 = at(1), a2 = at(2);
  const CEPAT = clamp(kata(1, /cepat/i) ?? key(1), a1 + 1.4, Math.max(a1 + 1.4, a2 - 5));
  const GEL = clamp(kata(1, /^relnya/i, CEPAT + 1) ?? lerp(CEPAT, a2, 0.4), CEPAT + 1.3, Math.max(CEPAT + 1.3, a2 - 3.2));  // low humps rise
  const TEH = clamp(kata(1, /^(masih|teh)/i, GEL + 1) ?? lerp(GEL, a2, 0.55), GEL + 1.3, Math.max(GEL + 1.3, a2 - 1.2));
  const X1 = jalan((t) => lerp(V0, 1.75, ramp(t, 1.4, 2.5)), 0, a1, 0, S0);
  const X2 = jalan((t) => 1.55 + 1.55 * ramp(t, CEPAT, 0.8) - 1.45 * ramp(t, GEL - 0.6, 1), a1 - 0.1, a2, a1, S2);
  const X3 = jalan((t) => lerp(1.8, V0, ramp(t, E - 2.3, 0.9)), a2 - 0.1, E, E, S0);
  const XS = X2(GEL + 0.75);                                // line 2: the first hump
  const XE = S0 - 2 * SISI;                                 // line 3: the last hump ends two quarter turns before the end
  let KELUAR = E; while (KELUAR > a2 && X3(KELUAR) > XE) KELUAR -= 1 / 120;
  const NG = 80, asal3 = XE - NG * B;
  const J = key(2);                                         // the answer
  const jM = Math.ceil((X3(clamp(J - 1.25, a2 + 0.7, KELUAR - 2)) - asal3) / B);  // from this hump on the shape is right
  let MASUK = a2; while (MASUK < E && X3(MASUK) < asal3 + jM * B) MASUK += 1 / 120;
  const naik = Math.max(0.35, MASUK - a2 - 0.75);
  const bagian: Bagian[] = [
    {X: X1, t0: 0, asal: 0, n: 0, k: () => 0, q: (u) => (u - S0) / SISI},
    {X: X2, t0: a1 - 0.1, asal: XS, n: 44, k: (j, t) => 0.5 * ramp(t, GEL - 0.25 + Math.min(j, 8) * 0.07, 0.5),
      q: (x, d) => { const u = x - XS, N = Math.round(d / SISI); return u < 0 ? u / SISI : u < d ? (u / d) * N : N + (u - d) / B; }},
    {X: X3, t0: a2 - 0.1, asal: asal3, n: NG,
      // ahead of the wheel the humps grow to the right height before it comes; behind the front bogie they already have it
      k: (j, t) => (j >= jM ? 0.5 + 0.5 * ramp(t, a2 + 0.15 + Math.min(j - jM, 6) * 0.06, naik) : j < jM - 9 ? 1 : 0.5 + 0.5 * ramp(t, MASUK + AS / 1.8 + 0.3, 0.5)),
      q: (x, d) => { const u = x - XE; return -2 + (u < d ? u / B : d / B + (u - d) / SISI); }},
  ];
  const no = (t: number) => (t < a1 - 0.1 ? 0 : t < a2 - 0.1 ? 1 : 2);
  // the axle d behind the leading one, in part b at time t: place, angle, height over the rail's top
  const as = (b: Bagian, t: number, d: number) => {
    const u = b.X(t), X = u - d, j = Math.floor((X - b.asal) / B + 1e-6), di = j >= 0 && j < b.n;
    const sudut = putar(b.q(u, d), di);
    const rel = (x: number) => { const v = (x - b.asal) / B, i = Math.floor(v); return i < 0 || i >= b.n ? 0 : Math.max(0, b.k(i, t) * profil((v - i - 0.5) * B)); };
    return {X, sudut, y: tinggi(X, sudut, rel), k: di ? b.k(j, t) : 0};
  };
  // every blow of the leading wheel: a side landing on flat rail, or (softer) on a hump that is too low
  const pukulan = bagian.map((b, i) => {
    const out: {t: number; kuat: number}[] = [], akhir = [a1, a2, E][i];
    for (let t = b.t0 - 2; t < akhir; t += 1 / 60) {
      const sisi = (u: number) => Math.floor(b.q(b.X(u), 0) + 0.5), awal = sisi(t);
      if (awal === sisi(t + 1 / 60)) continue;
      let p = t, q = t + 1 / 60;  // the moment itself, halved down to
      for (let m = 0; m < 12; m++) if (sisi((p + q) / 2) === awal) p = (p + q) / 2; else q = (p + q) / 2;
      const kuat = 1 - as(b, q, 0).k;
      if (kuat > 0.03) out.push({t: q, kuat});
    }
    return out;
  });
  // how far the axle went up and down over the last side rolled
  const ayun = (t: number) => {
    // the lowest points are sharp, so the landings themselves are sampled too
    const b = bagian[no(t)], lama = SISI / 1.5, saat = [...Array.from({length: 41}, (_, i) => t - (i / 40) * lama), ...pukulan[no(t)].filter((p) => p.t <= t && p.t > t - lama).map((p) => p.t)];
    const hs = saat.map((u) => as(b, u, 0).y);
    return {lo: Math.min(...hs), hi: Math.max(...hs)};
  };
  return {at, key, length: E, a1, a2, CEPAT, GEL, TEH, MASUK, KELUAR, J, bagian, no, as, pukulan, ayun,
    X: (t: number) => bagian[no(t)].X(t)};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the wheels (car's frame: x forward, z to the camera)
const kotakGeo = (s: number, tebal: number) => {
  const h = s / 2, sh = new THREE.Shape([[-h, -h], [h, -h], [h, h], [-h, h]].map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(sh, {depth: tebal, bevelEnabled: false});
  g.translate(0, 0, -tebal / 2);
  return g;
};
const Silinder: React.FC<{z: number; r: number; l: number; c: string; x?: number; y?: number; m?: number; n?: number}> = ({z, r, l, c, x = 0, y = 0, m = 0.35, n = 28}) => (
  <mesh position={[x, y, z]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow><cylinderGeometry args={[r, r, l, n]} /><meshStandardMaterial color={c} metalness={m} roughness={0.42} /></mesh>
);
const RodaKotak: React.FC<{s: 1 | -1}> = ({s}) => {
  const g = useMemo(() => ({pelat: kotakGeo(SISI, 0.13), bibir: kotakGeo(SISI + 0.05, 0.03)}), []);
  const t = 0.05, e = A - t / 2;
  return (
    <group position={[0, 0, s * 0.75]} scale={[1, 1, s]}>
      <mesh geometry={g.pelat} castShadow receiveShadow><meshStandardMaterial color="#7f8b98" metalness={0.35} roughness={0.45} /></mesh>
      <mesh geometry={g.bibir} position={[0, 0, -0.085]} castShadow><meshStandardMaterial color="#59626c" metalness={0.35} roughness={0.5} /></mesh>
      {/* the bright running edge all round the face */}
      {[[0, e, SISI, t], [0, -e, SISI, t], [e, 0, t, SISI - 2 * t], [-e, 0, t, SISI - 2 * t]].map(([x, y, w, h], i) => <Box key={i} p={[x, y, 0.068]} s={[w, h, 0.016]} c="#f4f7fa" e="#aebccc" ei={0.35} r={0.3} shadow={false} />)}
      <Silinder z={0.07} r={0.3} l={0.05} c="#566270" n={40} /><Silinder z={0.1} r={0.2} l={0.07} c="#aab4be" n={36} />
      {[0, 1, 2, 3, 4, 5].map((k) => <Silinder key={k} x={Math.cos(k * 1.047) * 0.25} y={Math.sin(k * 1.047) * 0.25} z={0.1} r={0.022} l={0.03} c="#232930" n={6} />)}
      {/* the mark that shows it turning */}
      <mesh position={[0.3, 0.3, 0.08]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.03, 24]} /><meshStandardMaterial color="#ff7a1a" emissive="#ff5a00" emissiveIntensity={0.9} /></mesh>
    </group>
  );
};
const Pegas: React.FC<{x: number; z: number; y0: number; y1: number}> = ({x, z, y0, y1}) => (
  <>{Array.from({length: 6}, (_, i) => (
    <mesh key={i} position={[x, lerp(y0, y1, (i + 0.5) / 6), z]} rotation={[Math.PI / 2 + 0.12, 0, 0]} castShadow><torusGeometry args={[0.1, 0.02, 8, 20]} /><meshStandardMaterial color="#e3b23c" metalness={0.3} roughness={0.45} /></mesh>
  ))}</>
);
// a bogie with its frame inside the wheels, so the squares are seen whole. Placed at its own centre, rail top at y = 0;
// a, b: the front and the rear axle; lantai: the car floor above it
type As = {sudut: number; y: number};
const BogiKotak: React.FC<{a: As; b: As; lantai: number}> = ({a, b, lantai}) => {
  const h = (a.y + b.y) / 2;
  return (
    <>
      {[a, b].map((w, i) => (
        <group key={i} position={[(i ? -1 : 1) * AS / 2, w.y, 0]} rotation={[0, 0, -w.sudut]}>
          <Silinder z={0} r={0.075} l={1.98} c="#9aa4ae" />
          <RodaKotak s={1} /><RodaKotak s={-1} />
        </group>
      ))}
      <group position={[0, h, 0]} rotation={[0, 0, Math.atan2(a.y - b.y, AS)]}>
        {[-0.5, 0.5].map((z) => (
          <group key={z}>
            <Box p={[0, 0.2, z]} s={[AS + 0.5, 0.16, 0.14]} c="#3c4652" m={0.2} />
            <Box p={[0, 0.06, z]} s={[0.9, 0.2, 0.15]} c="#3c4652" m={0.2} />
            {[-1, 1].map((s) => <Box key={s} p={[(s * AS) / 2, 0.04, z]} s={[0.28, 0.3, 0.17]} c="#596573" m={0.2} />)}
          </group>
        ))}
        <Box p={[0, 0.2, 0]} s={[0.5, 0.18, 1.1]} c="#333c46" />
      </group>
      {[-0.28, 0.28].map((x) => <Pegas key={x} x={x} z={0.62} y0={h + 0.28} y1={lantai} />)}
    </>
  );
};

// ------------------------------------------------------------------ the tea on the floor of the cut-open car
const KACA_T = 0.5, KACA_R = 0.19, ISI_T = 0.37;
const Teh: React.FC<{t: number; tl: TL; genangan: number}> = ({t, tl, genangan}) => {
  const kaca = useMemo(() => new THREE.LatheGeometry([[0, 0], [0.15, 0], [0.158, 0.03], [KACA_R, KACA_T], [KACA_R - 0.014, KACA_T], [0.146, 0.04], [0, 0.04]].map(([x, y]) => new THREE.Vector2(x, y)), 40), []);
  const dekat = tl.pukulan[tl.no(t)].filter((p) => p.t <= t && t - p.t < 1.3);
  const miring = clamp(dekat.reduce((s, p) => s + p.kuat * 0.75 * Math.exp(-2.6 * (t - p.t)) * Math.sin(12 * (t - p.t)), 0), -0.6, 0.6);
  const lompat = dekat.reduce((s, p) => { const u = t - p.t; return Math.max(s, p.kuat * (u < 0.16 ? 0.09 * Math.sin((u / 0.16) * Math.PI) : 0)); }, 0);
  // the tea's top tilts inside the glass, its bottom stays
  const cair = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.16, 0.136, ISI_T, 32, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, p.getY(i) + miring * p.getX(i));
    g.computeVertexNormals();
    return g;
  }, [miring]);
  useEffect(() => () => cair.dispose(), [cair]);
  return (
    <group>
      <mesh position={[0.05, 0.006, 0.06]} scale={[1.5, 1, 0.8]}><cylinderGeometry args={[0.1 + 0.26 * genangan, 0.1 + 0.26 * genangan, 0.008, 32]} /><meshStandardMaterial color="#9a4f16" roughness={0.15} /></mesh>
      <group position={[0, lompat, 0]} rotation={[0, 0, lompat * 1.2]}>
        <mesh geometry={cair} position={[0, 0.045 + ISI_T / 2, 0]}><meshStandardMaterial color="#8f3a06" emissive="#8a3a04" emissiveIntensity={0.3} roughness={0.3} /></mesh>
        <mesh geometry={kaca} renderOrder={3}><meshStandardMaterial color="#e8f6ff" transparent opacity={0.2} roughness={0.08} metalness={0.1} depthWrite={false} side={THREE.DoubleSide} /></mesh>
        <mesh position={[0, KACA_T, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[KACA_R - 0.007, 0.009, 8, 40]} /><meshStandardMaterial color="#ffffff" emissive="#cfe6f5" emissiveIntensity={0.5} /></mesh>
        <mesh position={[0.2, 0.28, 0]}><torusGeometry args={[0.1, 0.02, 10, 28]} /><meshStandardMaterial color="#e8f6ff" transparent opacity={0.75} roughness={0.1} /></mesh>
      </group>
      {dekat.flatMap((p) => Array.from({length: Math.round(9 * p.kuat) + 1}, (_, i) => {
        const u = t - p.t, r = (k: number) => rand(Math.round(p.t * 60) * 13 + i * 7 + k), a = r(1) * 6.28, v = 0.25 + r(2) * 0.55;
        const y = KACA_T - 0.05 + (1.3 + r(3) * 1.3) * p.kuat ** 0.5 * u - 4.9 * u * u;
        return y < 0.01 ? null : <mesh key={`${p.t}${i}`} position={[Math.cos(a) * (0.1 + v * u), y, Math.abs(Math.sin(a)) * (0.1 + v * 0.4 * u)]}><sphereGeometry args={[0.017 + r(4) * 0.018, 10, 8]} /><meshStandardMaterial color="#b4560f" emissive="#8a3a04" emissiveIntensity={0.5} roughness={0.2} /></mesh>;
      }))}
    </group>
  );
};

// ------------------------------------------------------------------ a KRL car on square wheels
const POT = {x0: X_HERO - 0.78, x1: X_HERO + 0.66, y0: 1.0, y1: 2.42, z: 0.55};  // the hole in the near wall, in the car's frame
const Gerbong: React.FC<{nama: string; x: number; y: number; miring: number; frame: number; potong?: boolean; children?: React.ReactNode}> = ({nama, x, y, miring, frame, potong, children}) => {
  const ref = useRef<THREE.Group>(null);
  const bidang = useMemo(() => Array.from({length: 5}, () => new THREE.Plane()), []);
  if (potong) {
    // the hole moves with the car: five planes looking out of it, in world space (the track's frame is turned a quarter)
    const m = new THREE.Matrix4().makeTranslation(0, REL, 0).multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2))
      .multiply(new THREE.Matrix4().makeTranslation(x, y, 0)).multiply(new THREE.Matrix4().makeRotationZ(miring));
    ([[1, 0, 0, -POT.x1], [-1, 0, 0, POT.x0], [0, 1, 0, -POT.y1], [0, -1, 0, POT.y0], [0, 0, -1, POT.z]] as const)
      .forEach(([a, b, c, d], i) => bidang[i].set(new THREE.Vector3(a, b, c), d).applyMatrix4(m));
  }
  useLayoutEffect(() => {
    const unit = ref.current!.children[0];
    // the round-wheeled bogies of the kit's car stay out of sight: this one has its own
    for (const c of unit.children) if (c.type === 'Group' && c.position.y === 0 && c.position.z === 0 && Math.abs(Math.abs(c.position.x) - 6.9) < 0.05) c.visible = false;
    if (potong) unit.traverse((o) => {
      const mat = (o as THREE.Mesh).material;
      if (mat) for (const q of Array.isArray(mat) ? mat : [mat]) { q.clippingPlanes = bidang; q.clipIntersection = true; q.clipShadows = true; q.needsUpdate = true; }
    });
  }, [bidang, potong]);
  return (
    <group position={[x, y, 0]} rotation={[0, 0, miring]}>
      <group ref={ref}><UnitKereta nama={nama} frame={frame} /></group>
      {children}
    </group>
  );
};
const Ruang: React.FC<{goyang: number}> = ({goyang}) => {
  const {x0, x1, y0, y1, z} = POT, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, zc = (z + 1.42) / 2, dz = 1.42 - z;
  const tepi = 0.045;
  return (
    <>
      <Box p={[cx, cy, z - 0.02]} s={[w + 0.1, h + 0.1, 0.04]} c="#efe9dc" e="#efe9dc" ei={0.22} />
      <Box p={[cx, y0 - 0.015, zc]} s={[w, 0.03, dz]} c="#7b8794" e="#7b8794" ei={0.12} />
      <Box p={[cx, y1 + 0.015, zc]} s={[w, 0.03, dz]} c="#f6f3ec" shadow={false} />
      {[x0 - 0.015, x1 + 0.015].map((x) => <Box key={x} p={[x, cy, zc]} s={[0.03, h, dz]} c="#d9d4c8" e="#d9d4c8" ei={0.12} shadow={false} />)}
      {/* a window over the long bench, the rail with its straps */}
      <Box p={[cx, y0 + 1.02, z + 0.012]} s={[w * 0.8, 0.5, 0.02]} c="#9fc9e6" e="#9fc9e6" ei={0.5} r={0.2} />
      <Box p={[cx, y0 + 0.36, z + 0.15]} s={[w, 0.1, 0.3]} c="#2f62b5" r={0.9} /><Box p={[cx, y0 + 0.58, z + 0.04]} s={[w, 0.34, 0.07]} c="#2f62b5" r={0.9} />
      <mesh position={[cx, y1 - 0.06, z + 0.45]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.017, 0.017, w, 10]} /><meshStandardMaterial color="#e6ebef" metalness={0.3} roughness={0.3} /></mesh>
      {[-0.46, 0.46].map((d) => (
        <group key={d} position={[cx + d, y1 - 0.06, z + 0.45]} rotation={[0, 0, goyang]}>
          <Box p={[0, -0.1, 0]} s={[0.03, 0.2, 0.012]} c="#e8e4da" />
          <mesh position={[0, -0.26, 0]}><torusGeometry args={[0.065, 0.014, 8, 24]} /><meshStandardMaterial color="#ffffff" /></mesh>
        </group>
      ))}
      {/* the cut edge */}
      {[[cx, y0, w + tepi * 2, tepi], [cx, y1, w + tepi * 2, tepi], [x0, cy, tepi, h], [x1, cy, tepi, h]].map(([x, y, a, b], i) => <Box key={i} p={[x, y, 1.46]} s={[a, b, 0.05]} c="#ffd21f" e="#ffb400" ei={0.35} shadow={false} />)}
    </>
  );
};

// ------------------------------------------------------------------ the humps on the rail, the gauge, the trace, the dust
const gundukanGeo = (dari: number, lebar: number) => {
  const N = 28, xs = Array.from({length: N + 1}, (_, i) => (i / N - 0.5) * B);
  const sh = new THREE.Shape(xs.map((x) => new THREE.Vector2(x, Math.max(0, profil(x)))));
  if (dari) [...xs].reverse().forEach((x) => sh.lineTo(x, Math.max(0, profil(x)) - dari));
  const g = new THREE.ExtrudeGeometry(sh, {depth: lebar, bevelEnabled: false});
  g.translate(0, 0, -lebar / 2);
  return g;
};
// kit3d's Many keeps the bounding sphere of its first frame, and these move along with the train: never culled
const Deret: React.FC<{at: {p: V3; s: V3}[]; children: React.ReactNode; shadow?: boolean}> = ({at, children, shadow}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    at.forEach((a, i) => ref.current!.setMatrixAt(i, m.makeScale(...a.s).setPosition(...a.p)));
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [at]);
  return <instancedMesh ref={ref} args={[undefined, undefined, at.length]} frustumCulled={false} castShadow={shadow} receiveShadow>{children}</instancedMesh>;
};
// pas: how far they are on the way to the right shape, blue to green
const Gundukan: React.FC<{b: Bagian; t: number; X: number; pas: number}> = ({b, t, X, pas}) => {
  const g = useMemo(() => ({isi: gundukanGeo(0, 0.1), atas: gundukanGeo(0.016, 0.112)}), []);
  // the 46 humps round the train: each [place, height]
  const di = Array.from({length: 46}, (_, i) => { const j = Math.floor((X - b.asal) / B) - 28 + i; return {j, x: b.asal + (j + 0.5) * B, k: j < 0 || j >= b.n ? 0 : b.k(j, t)}; });
  const at = [0.75, -0.75].flatMap((z) => di.map((d) => ({p: [d.x, d.k ? 0.001 : -3, z] as V3, s: [1, Math.max(d.k, 0.001), 1] as V3})));
  const c =new THREE.Color('#2f9bd6').lerp(new THREE.Color('#22c46c'), pas);
  return (
    <>
      <Deret at={at} shadow><primitive object={g.isi} attach="geometry" /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.35} roughness={0.5} /></Deret>
      <Deret at={at}><primitive object={g.atas} attach="geometry" /><meshStandardMaterial color="#f1f5f8" emissive="#9fb0bf" emissiveIntensity={0.25} metalness={0.3} roughness={0.25} /></Deret>
    </>
  );
};
const LUAR = 1.02;  // the gauge and the trace stand just outside the wheels
const Jejak: React.FC<{tl: TL; t: number; sisa: number}> = ({tl, t, sisa}) => {
  const geo = useMemo(() => {
    const b = tl.bagian[tl.no(t)], n = 170, pos: number[] = [], idx: number[] = [], r = 0.021;
    const p = Array.from({length: n}, (_, i) => { const w = as3(tl, b, t - i * 0.016 * sisa); return [w.X, w.y]; });
    p.forEach(([x, y], i) => {
      const a = p[Math.max(i - 1, 0)], c = p[Math.min(i + 1, n - 1)], L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, nx = -(c[1] - a[1]) / L, ny = (c[0] - a[0]) / L;
      pos.push(x + nx * r, y + ny * r, LUAR, x - nx * r, y - ny * r, LUAR);
      if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    return g;
  }, [tl, t, sisa]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} frustumCulled={false}><meshBasicMaterial color="#ff6a00" side={THREE.DoubleSide} toneMapped={false} /></mesh>;
};
const as3 = (tl: TL, b: Bagian, t: number) => tl.as(b, t, 0);

// a ruler that keeps its height while the axle goes up and down; the lit band is what the last side of the wheel swept
const Penggaris: React.FC<{X: number; y: number; lo: number; hi: number}> = ({X, y, lo, hi}) => {
  const x = X + 0.74, y0 = 0.33, y1 = 0.71;
  return (
    <group position={[0, 0, LUAR]}>
      <Box p={[x, (y0 + y1) / 2, 0]} s={[0.27, y1 - y0, 0.03]} c="#fbfbf6" e="#fbfbf6" ei={0.25} shadow={false} />
      <Box p={[x, (y0 + y1) / 2, -0.012]} s={[0.31, y1 - y0 + 0.04, 0.03]} c="#1a222b" shadow={false} />
      <mesh position={[x + 0.045, (lo + hi) / 2, 0.018]}><boxGeometry args={[0.15, Math.max(hi - lo, 0.012), 0.01]} /><meshBasicMaterial color="#ffab5e" toneMapped={false} /></mesh>
      {Array.from({length: 19}, (_, i) => <mesh key={i} position={[x - 0.135 + (i % 5 ? 0.03 : 0.05), y0 + 0.01 + i * 0.02, 0.018]}><boxGeometry args={[i % 5 ? 0.06 : 0.1, 0.006, 0.008]} /><meshBasicMaterial color="#1a222b" /></mesh>)}
      <mesh position={[(X + x) / 2 + 0.05, y, 0.03]}><boxGeometry args={[x - X + 0.1, 0.022, 0.012]} /><meshBasicMaterial color="#ff6a00" toneMapped={false} /></mesh>
      <mesh position={[X, y, 0.03]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.055, 0.055, 0.03, 24]} /><meshBasicMaterial color="#ff6a00" toneMapped={false} /></mesh>
    </group>
  );
};
const Debu: React.FC<{tl: TL; t: number}> = ({tl, t}) => (
  <>{tl.pukulan[tl.no(t)].filter((p) => p.t <= t && t - p.t < 0.55 && p.kuat > 0.9).flatMap((p) => {
    const u = (t - p.t) / 0.55, X = tl.X(p.t);
    return Array.from({length: 10}, (_, i) => {
      const s = i % 2 ? 1 : -1, r = rand(i * 5 + Math.round(p.t * 30));
      return <mesh key={`${p.t}${i}`} position={[X + s * (0.4 + r * 0.15 + u * 0.35), 0.02 + u * (0.12 + r * 0.16), 0.82 + r * 0.16 + u * 0.2]}><sphereGeometry args={[0.04 + u * 0.13, 12, 10]} /><meshStandardMaterial color="#d8cbb2" transparent opacity={0.5 * (1 - u)} depthWrite={false} roughness={1} /></mesh>;
    });
  })}</>
);

const Kereta: React.FC<{t: number; tl: TL; frame: number}> = ({t, tl, frame}) => {
  const b = tl.bagian[tl.no(t)], X = b.X(t);
  // car 1 and, 27 humps behind, car 2; each bogie's two axles, the body resting on both
  const mobil = [0, 27 * B].map((d) => {
    const w = [0, AS, POROS, POROS + AS].map((e) => tl.as(b, t, d + e)), h1 = (w[0].y + w[1].y) / 2, h2 = (w[2].y + w[3].y) / 2;
    const miring = Math.atan2(h1 - h2, POROS), xb = X - d - AS / 2;           // the front bogie's place
    return {w, xb, miring, x: d ? X - X_HERO - 20.7 : X - X_HERO, y: h1 - 0.46 + ANGKAT - Math.sin(miring) * 6.9};
  });
  const goyang = clamp(tl.pukulan[tl.no(t)].filter((p) => p.t <= t && t - p.t < 1.5).reduce((s, p) => s + p.kuat * 0.5 * Math.exp(-2 * (t - p.t)) * Math.sin(8 * (t - p.t)), 0), -0.6, 0.6);
  const ukur = t >= tl.a1 - 0.1 && t < tl.KELUAR - 0.3, a = ukur ? tl.ayun(t) : null, no = tl.no(t);
  const genangan = no === 1 ? 0.3 + 0.7 * clamp((t - tl.a1) / (tl.a2 - tl.a1), 0, 1) : 0.3;
  return (
    <group position={[0, REL, 0]} rotation={[0, Math.PI / 2, 0]}>
      {mobil.map((m, i) => (
        <group key={i}>
          {[0, 1].map((j) => (
            <group key={j} position={[m.xb - j * POROS, 0, 0]}><BogiKotak a={m.w[j * 2]} b={m.w[j * 2 + 1]} lantai={m.y + 0.9 + Math.sin(m.miring) * (j ? -6.9 : 6.9)} /></group>
          ))}
          <Gerbong nama={i ? 'cli225_tengah' : 'cli225'} x={m.x} y={m.y} miring={m.miring} frame={frame} potong={!i}>
            {!i && <><Ruang goyang={goyang} /><group position={[X_HERO - 0.08, POT.y0, 1.12]}><Teh t={t} tl={tl} genangan={genangan} /></group></>}
          </Gerbong>
        </group>
      ))}
      <Gundukan b={b} t={t} X={X} pas={no === 2 ? ramp(t, tl.a2 + 0.2, Math.max(0.4, tl.MASUK - tl.a2 - 0.3)) : 0} />
      <Debu tl={tl} t={t} />
      {ukur && <Jejak tl={tl} t={t} sisa={1 - 0.95 * ramp(t, tl.KELUAR - 1.0, 0.7)} />}
      {a && <Penggaris X={X} y={mobil[0].w[0].y} lo={a.lo} hi={a.hi} />}
    </group>
  );
};

// ------------------------------------------------------------------ cameras, riding along with the leading wheel
// poses: metres out from the track, height, metres ahead of the wheel
type Pose = {cam: V3; at: V3; fov: number};
type Shot = Pose & {shadow: number};
const LOOP: Pose = {cam: [4.6, 0.98, 0.5], at: [0.75, 0.86, 0.02], fov: 44};  // the first and the very last picture
const jalur = (titik: [number, Pose][], t: number): Pose => {
  let i = 0;
  while (i + 2 < titik.length && t >= titik[i + 1][0]) i++;
  const [ta, a] = titik[i], [tb, b] = titik[i + 1], k = smooth(clamp((t - ta) / Math.max(tb - ta, 0.01), 0, 1)), m = (p: V3, q: V3) => p.map((v, j) => lerp(v, q[j], k)) as V3;
  return {cam: m(a.cam, b.cam), at: m(a.at, b.at), fov: lerp(a.fov, b.fov, k)};
};
const kamera = (tl: TL, t: number): Pose => {
  const {a1, a2, CEPAT, GEL, TEH, MASUK, KELUAR, J, length: E} = tl;
  if (tl.no(t) === 0) return jalur([
    [0, LOOP], [1.3, {cam: [3.6, 0.86, 0.45], at: [0.75, 0.82, 0.0], fov: 44}], [Math.min(3.4, a1 - 1.5), {cam: [6.3, 1.25, 5.0], at: [0.4, 1.2, -0.7], fov: 48}],
    [a1, {cam: [7.6, 1.6, 8.2], at: [0.1, 1.35, -1.7], fov: 48}]], t);
  if (tl.no(t) === 1) return jalur([
    [a1 - 0.1, {cam: [5.6, 1.2, 0.9], at: [0.8, 0.98, 0.12], fov: 46}], [CEPAT, {cam: [5.4, 1.15, 0.5], at: [0.8, 1.0, 0.1], fov: 43}],
    [GEL - 0.4, {cam: [5.6, 1.3, 0.1], at: [0.8, 0.95, 0.1], fov: 45}], [GEL + 0.5, {cam: [5.2, 1.7, 1.3], at: [0.8, 0.85, 0.5], fov: 47}],
    [TEH, {cam: [5.2, 1.4, 0.5], at: [0.8, 1.15, 0.05], fov: 42}], [a2, {cam: [4.7, 1.5, 0.35], at: [0.9, 1.16, 0.0], fov: 41}]], t);
  const lebar = Math.min(J + 1.3, KELUAR - 1.6), balik = KELUAR - 0.55;
  return jalur([
    [a2 - 0.1, {cam: [4.8, 1.5, 2.6], at: [0.75, 0.75, 0.7], fov: 48}], [MASUK - 0.1, {cam: [4.6, 1.3, 2.0], at: [0.75, 0.85, 0.55], fov: 46}],
    [Math.max(J, MASUK + 0.4), {cam: [5.2, 1.1, 0.5], at: [0.8, 0.95, 0.0], fov: 46}], [lebar, {cam: [7.6, 1.5, 5.2], at: [0.3, 1.25, -0.7], fov: 47}],
    [balik, {cam: [8.2, 1.6, 7.4], at: [0.2, 1.3, -1.4], fov: 47}], [E - 0.05, LOOP]], t);
};
const shotAt = (tl: TL, t: number): Shot => {
  const p = kamera(tl, t), X = tl.X(t), g = tl.pukulan[tl.no(t)].filter((q) => q.t <= t && t - q.t < 0.5 && q.kuat > 0.9)
    .reduce((s, q) => s + Math.exp(-10 * (t - q.t)) * Math.sin(52 * (t - q.t)), 0) * (tl.no(t) === 1 ? 0.007 : 0.02);
  return {cam: [p.cam[0], p.cam[1] + g, -X - p.cam[2]], at: [p.at[0], p.at[1] + g * 1.4, -X - p.at[2]], fov: p.fov, shadow: 24};
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, Math.min(u, tl.length - 0.01)), tl.length), [tl]);
  const kereta = useMemo(() => [{jalur: 1 as const, len: 41, front: (u: number) => tl.X(u) + 2}], [tl]);
  const palang = useMemo(() => (u: number) => palangFor([], u), []), sasaran = useMemo(() => new THREE.Object3D(), []);
  const bahu = useMemo(() => ({geo: bedShape(path1, 240, 560, 4.3), batu: makeTextures().ballast}), []);
  const {camera, gl} = useThree();
  gl.localClippingEnabled = true;
  const cam = camera as THREE.PerspectiveCamera, f = shot.at, S = shot.shadow;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.1; cam.far = 3000;
  cam.updateProjectionMatrix();
  return (
    <>
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 150, 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} />
      <ambientLight intensity={0.9} color="#fff8ee" />
      {/* the sun on the camera's side of the train */}
      <primitive object={sasaran} position={[0, 1, f[2]]} />
      <directionalLight target={sasaran} position={[52, 56, f[2] - 34]} intensity={3.2} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={300} shadow-bias={-0.0002} shadow-normalBias={0.02} />
      <DuniaKereta frame={frame} t={t} palangAt={palang} kereta={kereta} views={views}>
        {/* a wide ballast shoulder over the field's edge, so the track stays clean down to the bottom of a close-up */}
        <mesh geometry={bahu.geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.145, 0]} receiveShadow><meshStandardMaterial map={bahu.batu} bumpMap={bahu.batu} bumpScale={2.5} roughness={1} /></mesh>
        <Kereta t={t} tl={tl} frame={frame} />
      </DuniaKereta>
    </>
  );
};

// ------------------------------------------------------------------ text on screen
const garis = (w: number) => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill' as const, fontFamily: 'Anton'});
const Overlay: React.FC<{tl: TL; fps: number}> = ({tl, fps}) => {
  const frame = useCurrentFrame(), t = frame / fps, {a1, MASUK, J, KELUAR} = tl;
  const pop = (from: number) => (t < from ? 0 : spring({frame: frame - Math.round(from * fps), fps, config: {damping: 10, stiffness: 190}}));
  const jawab = pop(J) * (1 - ramp(t, KELUAR - 0.15, 0.2));
  const besar = t < a1 || t >= KELUAR + 0.2;                    // the question is back for the loop
  const ukur = t >= a1 + 0.3 && t < Math.min(MASUK, J), a = ukur ? tl.ayun(t) : null, cm = a ? Math.round((a.hi - a.lo) * 100) : 0;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {besar && <div style={{position: 'absolute', top: 100, width: '100%', textAlign: 'center', fontSize: 158, lineHeight: 1.08, color: '#fff', letterSpacing: 1, ...garis(14)}}>RODA KOTAK,<br /><span style={{color: '#FFD400'}}>BISA MULUS?</span></div>}
      {!besar && t < J && <div style={{position: 'absolute', top: 80, left: 50, fontSize: 56, color: '#fff', letterSpacing: 1, ...garis(8)}}>RODA KOTAK, BISA MULUS?</div>}
      {ukur && (
        <div style={{position: 'absolute', top: 1375, width: '100%', textAlign: 'center', transform: `scale(${pop(a1 + 0.3)})`}}>
          <div style={{fontSize: 52, lineHeight: 1.1, color: '#fff', letterSpacing: 2, ...garis(8)}}>NAIK-TURUN</div>
          <div style={{fontSize: 150, lineHeight: 1.1, color: '#ff9a3c', letterSpacing: 3, ...garis(13)}}>{cm} CM</div>
        </div>
      )}
      {jawab > 0.01 && (
        <div style={{position: 'absolute', top: 1345, width: '100%', textAlign: 'center', opacity: Math.min(jawab * 1.5, 1), transform: `scale(${jawab})`}}>
          <div style={{fontSize: 62, lineHeight: 1.1, color: '#fff', letterSpacing: 3, ...garis(9)}}>NAIK-TURUN</div>
          <div style={{fontSize: 250, lineHeight: 1.05, color: '#FFD400', letterSpacing: 6, ...garis(18)}}>0 CM</div>
        </div>
      )}
      <div style={{position: 'absolute', top: 30, right: 40, fontFamily: 'sans-serif', fontWeight: 600, fontSize: 30, color: '#fff', background: 'rgba(12,16,22,0.55)', borderRadius: 14, padding: '5px 16px'}}>ilustrasi</div>
    </AbsoluteFill>
  );
};

export const KrlRodaKotak: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const bunyi = (s: number, nama: string, volume: number, lama?: number, laju = 1) => (
    <Sequence key={`${nama}${s}`} from={Math.max(0, Math.round(s * fps))} durationInFrames={lama === undefined ? undefined : Math.max(1, Math.round(lama * fps))}><Audio src={staticFile(`sfx/${nama}.wav`)} volume={volume} playbackRate={laju} /></Sequence>
  );
  const mulai = [0, tl.a1 - 0.1, tl.a2 - 0.1];
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={frame / fps} tl={tl} />
      </ThreeCanvas>
      <Overlay tl={tl} fps={fps} />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.3} /></Sequence>
      {/* every side that lands: a blow on flat rail, a dull knock on the low humps, nothing on the right ones */}
      {tl.pukulan.flatMap((ps, i) => ps.filter((p) => p.t >= mulai[i]).map((p) => bunyi(p.t, p.kuat > 0.9 ? 'slam' : 'hit', p.kuat > 0.9 ? (i === 1 ? 0.22 : 0.34) : 0.1, 0.45)))}
      {bunyi(tl.key(0), 'question', 0.2)}
      {bunyi(tl.key(1), 'metal', 0.25)}{bunyi(tl.GEL - 0.2, 'pop-up', 0.3)}{bunyi(tl.TEH, 'splash', 0.28)}
      {bunyi(tl.a2, 'riser', 0.2, Math.max(0.5, tl.MASUK - tl.a2))}{bunyi(tl.J, 'correct', 0.4)}{bunyi(tl.J + 0.2, 'sparkle', 0.22)}
      {tl.KELUAR > tl.MASUK && bunyi(tl.MASUK, 'kereta', 0.1, tl.KELUAR - tl.MASUK)}
      {mulai.slice(1).map((s) => bunyi(s, 'whoosh', 0.15))}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
