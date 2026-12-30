import {useEffect, useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Pipa, RodaJari, Selang} from '../kit3d/kendaraan/bodi';
import {NamaPemeran, Pemeran} from '../kit3d/tokoh/pemeran';
import {Naskah, Rod, Sky, captionLines, makeTextures, viewsOf} from './dunia';
import {DuniaKereta, palangFor} from './duniaKereta';

// "Andai rel kereta cuma satu": a 12 m car on four double-flanged wheels in one line, on ONE rail over the rice fields.
// 1 hook: close at the front wheel, the two props slide away, the car leans to 15 degrees until its safety rope is taut.
// 2 it runs, still leaning, a cyclist beside it steers to stay up; then it stands, the side wall turns to glass and two
//   flywheels spin up against each other while the gauge's needle creeps to the line (no number on it).
// 3 past the line: the ropes drop, the car rises by itself; 3.000 PUTARAN/MENIT; passengers crowd to one side and it
//   rights itself; the wall closes, ropes and props come back, the camera dives to the front wheel: frame 0 (loop).
// Local coordinates: the car's centre is x = 0, z = 0, its front looks to +z; it leans about the rail's head (0, RY).

const XC = -81.6, Z0 = -110;              // the line of its own, between two columns of rice fields, far from the overhead wire
const TANAH = 0.3, RY = 0.92;             // top of the bank; the rail's head
const F = 1.06, SILL = 1.95, EAVE = 3.72; // the car, above the rail's head: floor, window sill, eaves
const HB = 1.45;                          // half the body's width
const RW = 0.45;                          // wheel tread radius
const V = 7.6;                            // drawn speed in line 2, m/s: per frame under half a sleeper gap and half a bolt gap, or they seem to run backwards
const MAKS = 15;                          // the lean at which the rope is taut (degrees)
const clamp = (x: number, a: number, b: number) => Math.min(Math.max(x, a), Math.max(a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ramp = (t: number, a: number, d: number) => smooth(clamp((t - a) / Math.max(d, 1e-3), 0, 1));
const wordAt = (n: Naskah, i: number, re: RegExp, after = -1) => n.lines[i].words.find((x) => x.s >= after && re.test(x.w.toLowerCase().replace(/[^a-z0-9]/g, '')))?.s;

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length, a1 = at(1), a2 = at(2);
  const LEPAS = clamp((wordAt(n, 0, /^(dilepas|lepas)$/) ?? 0.5) - 0.1, 0.4, a1 - 2.6);   // the props let go on the word
  const K0 = clamp(key(0), LEPAS + 1.3, a1 - 1.2);                  // the last bit of the fall, into the rope
  // line 2: the run, then the flywheels
  const C = clamp(wordAt(n, 1, /^(sekarang|putar)$/) ?? a1 + 0.5 * (a2 - a1), a1 + 2.6, a2 - 2.6);
  const TM = clamp(wordAt(n, 1, /^miring$/) ?? a1 + 1, a1 + 0.3, C - 1.6);
  const SP = clamp(wordAt(n, 1, /^sepeda$/, TM) ?? TM + 0.8, TM + 0.5, C - 1.0);
  const SE = clamp(wordAt(n, 1, /^(punya|setir)$/) ?? SP + 1.6, SP + 0.7, C - 0.3);
  const MK = clamp(wordAt(n, 1, /^makin$/) ?? C + 0.8, C + 0.5, a2 - 0.9);
  // line 3: the ropes go, it rises; the number never before the key word
  const LP = clamp(wordAt(n, 2, /^(dilepas|lepas)$/) ?? a2 + 0.9, a2 + 0.8, L - 6);
  const TG = LP + 1.55;                                      // upright
  const A = Math.max(key(2), Math.min(wordAt(n, 2, /^(tiga|ribu|3000)$/) ?? 0, L - 4.5), TG + 0.1);
  const E = Math.max(L - 1.6, A + 1.6);                      // the ending: everything back to frame 0
  const P0 = clamp((wordAt(n, 2, /^penumpang$/) ?? A + 1.3) - 0.3, A + 0.5, E - 1.9), P = P0 + 0.35;
  const N = clamp(wordAt(n, 2, /^(sungguhan|tahun|1909)$/) ?? P + 1.2, A + 0.7, E - 0.5);
  const R = L - E;
  const bump = (d: number) => ramp(d, 0.25, 0.65) * (1 - ramp(d, 1.05, 0.8)) - 0.12 * ramp(d, 1.6, 0.25) * (1 - ramp(d, 1.85, 0.4));
  const B2 = P + 2.6, dua = B2 + 2.3 < E;                    // time for a second go: they crowd back to the other side
  // the flywheels' speed, 0..1.15 (1: enough to stand)
  const daya = (t: number) => {
    if (t < C) return 0;
    if (t < LP) { const p = (t - C) / (LP - C); return 0.97 * (1 - (1 - p) ** 1.7) + 0.03 * ramp(p, 0.93, 0.07); }
    return lerp(1 + 0.15 * ramp(t, LP, 1.2), 0, ramp(t, E - 0.1, R * 0.75));
  };
  const step = 1 / 60, putar = [0];                          // the angle they have turned, on a grid
  for (let i = 1; i <= Math.ceil(L / step) + 2; i++) putar.push(putar[i - 1] + Math.min(24, 26 * daya(i * step)) * step);
  const sampaiRoda = (x: number) => (x <= 0 ? 0 : x < 1.2 ? V * x * x / 2.4 : V * (x - 0.6));
  return {at, key, length: L, LEPAS, K0, C, TM, SP, SE, MK, LP, TG, A, E, P0, P, N, B2, dua, daya,
    putar: (t: number) => { const x = clamp(t / step, 0, putar.length - 1.001), i = Math.floor(x); return lerp(putar[i], putar[i + 1], x - i); },
    // the car's place along its rail: only line 2's first half runs, braking into its place for the flywheels
    z: (t: number) => (t >= a1 - 0.1 && t < C ? -sampaiRoda(C - t) : 0),
    miring: (t: number) => {
      if (t < LEPAS) return 0;
      if (t < K0) return 11 * ramp(t, LEPAS + 0.15, 1.1) + 1.2 * clamp((t - LEPAS - 0.8) / (K0 - LEPAS - 0.8), 0, 1) + 0.25 * Math.sin(t * 9) * ramp(t, LEPAS + 0.6, 0.4);
      if (t < a1 - 0.1) { const d = t - K0, b = 12.2 + 0.25 * Math.sin(K0 * 9); return MAKS - (MAKS - b) * Math.exp(-4.5 * d) * Math.cos(11 * d) - 0.45 * (1 - Math.cos(d * 1.9)) * 0.5; }
      if (t < C) return MAKS - 0.35 + 0.35 * Math.sin(t * 8.5) + 0.2 * Math.sin(t * 13 + 1);
      if (t < LP) return MAKS - 3 * ramp(t, C + 0.4, LP - C - 0.4) + (0.1 + 0.22 * daya(t)) * Math.sin(t * 41) * ramp(t, C, 0.5);
      const d = t - TG, ayun = d > 0 ? -1.5 * Math.exp(-2.6 * d) * Math.sin(5.2 * d) : 0;
      const orang = 3.2 * bump(t - P) - (dua ? 3.2 * bump(t - B2) : 0);
      return (12 * (1 - ramp(t, LP + 0.12, TG - LP - 0.12)) + ayun + orang) * (1 - ramp(t, E + 0.5 * R, 0.3 * R));
    },
    // the frames turn about their upright pivots, against each other, as the car rises and as it answers the passengers
    presesi: (t: number) => (20 * ramp(t, LP, 1.1) * (1 - ramp(t, TG, 1.2)) + 11 * bump(t - P - 0.15) - (dua ? 11 * bump(t - B2 - 0.15) : 0)) * Math.PI / 180,
    geser: (t: number) => ramp(t, P, 0.8) * (dua ? 1 - ramp(t, B2, 0.8) : 1),
    jalan: (t: number) => (t > P && t < P + 0.8) || (dua && t > B2 && t < B2 + 0.8),
    // the side wall's opacity
    dinding: (t: number) => (t < C ? 1 : t < E ? 1 - 0.9 * ramp(t, C + 0.25, 0.8) : 0.1 + 0.9 * ramp(t, E, 0.4 * R)),
    // the props: distance from the body, and how far they have toppled outwards (0..1); undefined: not in the picture.
    // They slide clear, fall over and lie there until the cut to line 2; at the end they come back upright
    sangga: (t: number): {off: number; rebah: number} | undefined => (t < a1 - 0.1 ? {off: 1.1 * ramp(t, LEPAS - 0.05, 0.9), rebah: clamp((t - LEPAS - 0.5) / 0.85, 0, 1) ** 2.2}
      : t > E ? {off: 6 * (1 - ramp(t, E + 0.1 * R, 0.8 * R)), rebah: 0} : undefined),
    // the ropes: 0 on the roof, 1 fallen to the ground
    tali: (t: number) => (t < LP ? 0 : clamp((t - LP) / 0.75, 0, 1) ** 2 * (1 - ramp(t, E + 0.05 * R, 0.7 * R)))};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the bank with its single rail
const extr = (pts: [number, number][], len: number) => {
  const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return new THREE.ExtrudeGeometry(s, {depth: len, bevelEnabled: false});
};
const Jalur: React.FC = () => {
  const Z1 = -420, Z2 = -16, D = Z2 - Z1;
  const T = useMemo(() => { const m = makeTextures(); m.grass.repeat.set(0.09, 0.09); return m; }, []);
  const g = useMemo(() => ({
    tanggul: extr([[-11.2, 0], [-9.6, TANAH], [7, TANAH], [8.4, 0]], D),
    balas: extr([[-1.95, TANAH - 0.02], [-1.4, 0.56], [1.4, 0.56], [1.95, TANAH - 0.02]], D),
    // a real rail's section: foot, web, rounded head
    rel: extr([[-0.13, 0.65], [0.13, 0.65], [0.13, 0.675], [0.035, 0.71], [0.028, 0.82], [0.062, 0.845], [0.062, 0.9], [0.045, RY], [-0.045, RY], [-0.062, 0.9], [-0.062, 0.845], [-0.028, 0.82], [-0.035, 0.71], [-0.13, 0.675]], D),
  }), []);
  const bantalan = useMemo(() => Array.from({length: Math.floor(D / 0.65)}, (_, i) => ({p: [0, 0.57, Z1 + i * 0.65] as V3, s: [2.1, 1, 1] as V3})), []);
  const klip = useMemo(() => bantalan.flatMap((b) => [-0.17, 0.17].map((x) => ({p: [x, 0.675, b.p[2]] as V3, s: [1, 1, 1] as V3}))), [bantalan]);
  const rumput = useMemo(() => Array.from({length: 260}, (_, i) => {   // tufts on the far side only: near the lens they would be spikes
    const h = 0.18 + rand(i + 60) * 0.3;
    return {p: [5.3 + rand(i) * 1.7, TANAH + h * 0.3, -260 + rand(i + 300) * 230] as V3, s: [h * 0.7, h, h * 0.7] as V3, ry: rand(i + 9) * 6};
  }), []);
  return (
    <group position={[XC, 0, 0]}>
      <mesh geometry={g.tanggul} position={[0, 0, Z1]} receiveShadow><meshStandardMaterial map={T.grass} roughness={1} /></mesh>
      <mesh geometry={g.balas} position={[0, 0, Z1]} receiveShadow><meshStandardMaterial map={T.ballast} bumpMap={T.ballast} bumpScale={2.5} roughness={1} /></mesh>
      <Many at={bantalan} shadow><boxGeometry args={[1, 0.16, 0.27]} /><meshStandardMaterial map={T.wood} roughness={0.9} /></Many>
      <Many at={klip}><boxGeometry args={[0.12, 0.05, 0.16]} /><meshStandardMaterial color="#3a3d42" metalness={0.5} roughness={0.5} /></Many>
      <mesh geometry={g.rel} position={[0, 0, Z1]} castShadow receiveShadow><meshStandardMaterial color="#8a5a40" metalness={0.45} roughness={0.55} /></mesh>
      <mesh position={[0, RY - 0.004, Z1 + D / 2]}><boxGeometry args={[0.088, 0.012, D]} /><meshStandardMaterial color="#f2f6fa" emissive="#cfe4ff" emissiveIntensity={0.25} metalness={0.7} roughness={0.2} /></mesh>
      {/* a footpath along the bank for the bicycle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-6.3, TANAH + 0.012, Z1 + D / 2]} receiveShadow><planeGeometry args={[2.4, D]} /><meshStandardMaterial color="#c2a878" roughness={1} /></mesh>
      <Many at={rumput}><coneGeometry args={[0.5, 1, 5]} /><meshStandardMaterial color="#6f9a3c" roughness={1} flatShading /></Many>
    </group>
  );
};

// ------------------------------------------------------------------ the car
const CAT = '#e2582a', KREM = '#f6edd6', EMAS = '#f0b93a', GELAP = '#2b3036';
// a material that can fade; a new key when it turns see-through, so the shader is rebuilt
const Cat: React.FC<{c: string; o?: number; m?: number; r?: number}> = ({c, o = 1, m = 0.1, r = 0.45}) =>
  <meshStandardMaterial key={o < 1 ? 't' : 'p'} color={c} transparent={o < 1} opacity={o} depthWrite={o > 0.6} metalness={m} roughness={r} side={THREE.DoubleSide} />;
const kotak = <T extends THREE.Path>(s: T, x: number, y: number, w: number, h: number, r: number) => {
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
};
type Titik = [number, number];
const DENAH: Titik[] = [[-HB, -5.15], [-HB, 5.15], [-0.92, 6], [0.92, 6], [HB, 5.15], [HB, -5.15], [0.92, -6], [-0.92, -6]];
const denah = (k = 1, kz = 1) => { const s = new THREE.Shape(); DENAH.forEach(([x, z], i) => (i ? s.lineTo(x * k, z * kz) : s.moveTo(x * k, z * kz))); s.closePath(); return s; };
// one flat piece of the wall between two corners of the plan: painted panel, windows in brass frames, glass
const Dinding: React.FC<{a: Titik; b: Titik; n: number; o: number; kaca: number}> = ({a, b, n, o, kaca}) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), ry = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
  const g = useMemo(() => {
    const w = l / n, tepi = Math.min(0.17, w * 0.13), y = SILL + 0.14, h = EAVE - y - 0.3;
    const atas = new THREE.Shape(); atas.moveTo(0, SILL); atas.lineTo(l, SILL); atas.lineTo(l, EAVE); atas.lineTo(0, EAVE); atas.closePath();
    const kusen: THREE.Shape[] = [], kc: THREE.Shape[] = [];
    for (let i = 0; i < n; i++) {
      const x = i * w + tepi, ww = w - 2 * tepi;
      atas.holes.push(kotak(new THREE.Path(), x, y, ww, h, 0.12));
      const k = kotak(new THREE.Shape(), x - 0.045, y - 0.045, ww + 0.09, h + 0.09, 0.15); k.holes.push(kotak(new THREE.Path(), x, y, ww, h, 0.12)); kusen.push(k);
      kc.push(kotak(new THREE.Shape(), x, y, ww, h, 0.12));
    }
    return {atas: new THREE.ExtrudeGeometry(atas, {depth: 0.06, bevelEnabled: false}), kusen: new THREE.ExtrudeGeometry(kusen, {depth: 0.1, bevelEnabled: false}), kaca: new THREE.ShapeGeometry(kc)};
  }, [l, n]);
  return (
    <group position={[a[0], 0, a[1]]} rotation={[0, ry, 0]}>
      <mesh geometry={g.atas} castShadow={o > 0.6} position={[0, 0, -0.06]}><Cat c={KREM} o={o} /></mesh>
      <mesh position={[l / 2, (F + SILL) / 2, -0.03]} castShadow={o > 0.6}><boxGeometry args={[l, SILL - F, 0.06]} /><Cat c={CAT} o={o} /></mesh>
      <mesh geometry={g.kusen} position={[0, 0, -0.07]}><Cat c={EMAS} o={o < 1 ? Math.min(1, o + 0.1) : 1} m={0.3} /></mesh>
      <mesh geometry={g.kaca} position={[0, 0, -0.03]} renderOrder={2}><meshStandardMaterial color="#1d2f3d" transparent opacity={kaca} depthWrite={false} metalness={0.3} roughness={0.12} side={THREE.DoubleSide} /></mesh>
      {/* the lines that stay when the wall fades: sill, eaves, floor edge */}
      <Box p={[l / 2, SILL, 0.01]} s={[l, 0.07, 0.05]} c={EMAS} m={0.3} /><Box p={[l / 2, EAVE - 0.03, 0]} s={[l, 0.09, 0.08]} c={KREM} /><Box p={[l / 2, F + 0.03, 0.01]} s={[l, 0.12, 0.08]} c={GELAP} />
    </group>
  );
};
// a wheel for one rail: tread between two flanges, turned on a lathe
const profilRoda = () => {
  const p: Titik[] = [[0.1, -0.15], [0.17, -0.15], [0.17, -0.1], [0.36, -0.09], [0.4, -0.15], [0.545, -0.145], [0.55, -0.115], [RW + 0.02, -0.088], [RW, -0.07], [RW, 0.07], [RW + 0.02, 0.088], [0.55, 0.115], [0.545, 0.145], [0.4, 0.15], [0.36, 0.09], [0.17, 0.1], [0.17, 0.15], [0.1, 0.15]];
  return new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 40);
};
const RODA = [4.4, 3.2, -3.2, -4.4];

// a flywheel: a thin web, a heavy rim, white marks that blur into a ring as it speeds up
const RG = 0.8;
const Giroskop: React.FC<{z: number; arah: 1 | -1; sudut: number; f: number; yaw: number; tanda: number}> = ({z, arah, sudut, f, yaw, tanda}) => {
  const g = useMemo(() => ({
    cakram: new THREE.LatheGeometry(([[0.05, -0.2], [0.14, -0.2], [0.17, -0.07], [0.54, -0.045], [0.54, 0.045], [0.17, 0.07], [0.14, 0.2], [0.05, 0.2]] as Titik[]).map(([r, y]) => new THREE.Vector2(r, y)), 48),
    pelek: new THREE.LatheGeometry(([[0.53, -0.1], [0.58, -0.16], [0.76, -0.16], [RG, -0.12], [RG, 0.12], [0.76, 0.16], [0.58, 0.16], [0.53, 0.1], [0.53, -0.1]] as Titik[]).map(([r, y]) => new THREE.Vector2(r, y)), 56),
  }), []);
  const kabur = clamp((f - 0.35) / 0.5, 0, 1), panas = clamp(f, 0, 1.1);
  return (
    <group position={[0, F + 1.2, z]}>
      {/* the upright pivot, in brackets on the floor and under the roof */}
      {[-1, 1].map((s) => <group key={s}><mesh position={[0, s * 1.07, 0]} castShadow><cylinderGeometry args={[0.09, 0.13, 0.2, 18]} /><meshStandardMaterial color="#2f9be0" emissive="#1c86d6" emissiveIntensity={0.5} metalness={0.4} roughness={0.3} /></mesh></group>)}
      <Box p={[0, 1.33, 0]} s={[2.7, 0.12, 0.2]} c={GELAP} m={0.4} />
      <Rod a={[0, 1.15, 0]} b={[0, 1.3, 0]} r={0.05} c="#aab2b9" />
      <group rotation={[0, yaw * arah, 0]}>
        {[-1, 1].map((s) => (
          <group key={s}>
            <Box p={[0, s * 0.94, 0]} s={[0.86, 0.1, 0.24]} c="#4d5a66" m={0.5} r={0.35} />
            <Box p={[s * 0.38, 0, 0]} s={[0.09, 1.96, 0.13]} c="#4d5a66" m={0.5} r={0.35} />
            <mesh position={[s * 0.38, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.13, 0.13, 0.16, 20]} /><meshStandardMaterial color="#c9d0d6" metalness={0.7} roughness={0.25} /></mesh>
          </group>
        ))}
        <group rotation={[-sudut * arah, 0, 0]}>
          <group rotation={[0, 0, Math.PI / 2]}>
            <mesh geometry={g.cakram} castShadow><meshStandardMaterial color="#e0281e" emissive="#d01a10" emissiveIntensity={0.15 + 0.35 * panas} metalness={0.25} roughness={0.4} side={THREE.DoubleSide} /></mesh>
            <mesh geometry={g.pelek} castShadow><meshStandardMaterial color="#ffc21c" emissive="#ff9a00" emissiveIntensity={0.12 + 0.4 * panas} metalness={0.3} roughness={0.35} side={THREE.DoubleSide} /></mesh>
          </group>
          {[0, 1, 2].map((i) => (
            <group key={i} rotation={[i * 2 * Math.PI / 3, 0, 0]}>
              {[-1, 1].map((s) => (
                <group key={s}>
                  <mesh position={[s * 0.166, 0.67, 0]}><boxGeometry args={[0.012, 0.18, 0.13]} /><meshBasicMaterial color="#ffffff" transparent opacity={1 - 0.6 * kabur} /></mesh>
                  <mesh position={[s * 0.06, 0.36, 0]}><boxGeometry args={[0.03, 0.34, 0.07]} /><meshBasicMaterial color="#ffffff" transparent opacity={1 - 0.7 * kabur} /></mesh>
                </group>
              ))}
            </group>
          ))}
        </group>
        {kabur > 0 && [-1, 1].map((s) => (
          <group key={s} position={[s * 0.185, 0, 0]} rotation={[0, s * Math.PI / 2, 0]}>
            <mesh><ringGeometry args={[0.58, 0.77, 48]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.3 * kabur} depthWrite={false} side={THREE.DoubleSide} /></mesh>
            {[0, 1, 2, 3].map((i) => <mesh key={i} rotation={[0, 0, i * 1.7 - s * arah * sudut * 0.37]}><ringGeometry args={[0.24 + i * 0.13, 0.27 + i * 0.135, 40, 1, 0, 1.5 + i * 0.4]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.75 * kabur} depthWrite={false} side={THREE.DoubleSide} /></mesh>)}
          </group>
        ))}
      </group>
      {/* which way it turns: an arrow round it, on the camera's side */}
      {tanda > 0.01 && (
        <group position={[-0.62, 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[arah, 1, 1]}>
          <mesh rotation={[0, 0, 0.55]} renderOrder={5}><torusGeometry args={[0.93, 0.05, 10, 40, 1.9]} /><meshBasicMaterial color="#00c4ff" transparent opacity={tanda} depthTest={false} toneMapped={false} /></mesh>
          <mesh position={[0.93 * Math.cos(2.5), 0.93 * Math.sin(2.5), 0]} rotation={[0, 0, 2.5]} renderOrder={5}><coneGeometry args={[0.15, 0.32, 16]} /><meshBasicMaterial color="#00c4ff" transparent opacity={tanda} depthTest={false} toneMapped={false} /></mesh>
        </group>
      )}
    </group>
  );
};

const PENUMPANG: {siapa: NamaPemeran; x: number; z: number}[] = [
  {siapa: 'pekerja_kantoran', x: 0.95, z: 4.75}, {siapa: 'ibu', x: 0.2, z: 4.3}, {siapa: 'pemuda', x: 0.95, z: 3.75}, {siapa: 'gadis', x: 0.2, z: 3.2}, {siapa: 'bapak', x: 0.95, z: 2.7},
  {siapa: 'bapak_kampung', x: 0.95, z: -2.7}, {siapa: 'ibu_pedagang', x: 0.2, z: -3.2}, {siapa: 'petani', x: 0.95, z: -3.8}, {siapa: 'pemuda', x: 0.2, z: -4.4},
];
const Kereta: React.FC<{t: number; frame: number; tl: TL}> = ({t, frame, tl}) => {
  const g = useMemo(() => {
    const atap = new THREE.ExtrudeGeometry(denah(), {depth: 0.06, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.1, bevelSegments: 6});
    const lentera = new THREE.ExtrudeGeometry(denah(0.5, 0.82), {depth: 0.12, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.08, bevelSegments: 4});
    const lantai = new THREE.ExtrudeGeometry(denah(0.99, 0.995), {depth: 0.12, bevelEnabled: false});
    const bogi = extr([[-1.15, 0.36], [1.15, 0.36], [1.22, 0.55], [0.85, 0.72], [0.35, 0.8], [-0.35, 0.8], [-0.85, 0.72], [-1.22, 0.55]], 0.07);
    return {atap, lentera, lantai, bogi, roda: profilRoda()};
  }, []);
  const o = tl.dinding(t), buka = 1 - (o - 0.1) / 0.9, kaca = lerp(0.96, 0.22, buka), putarRoda = tl.z(t) / RW, f = tl.daya(t);
  const ada = t >= tl.P0 && o < 0.97, geser = tl.geser(t), jalan = tl.jalan(t);
  return (
    <group>
      {/* running gear: four wheels in ONE line, in two trucks */}
      {RODA.map((z) => (
        <group key={z} position={[0, RW, z]} rotation={[putarRoda, 0, 0]}>
          <mesh geometry={g.roda} rotation={[0, 0, Math.PI / 2]} castShadow><meshStandardMaterial color="#c3cad1" metalness={0.75} roughness={0.28} side={THREE.DoubleSide} /></mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.09, 0.09, 0.8, 16]} /><meshStandardMaterial color="#59616a" metalness={0.6} roughness={0.35} /></mesh>
          {[0, 1, 2, 3].flatMap((i) => [-1, 1].map((s) => <mesh key={`${i}${s}`} position={[s * 0.1, 0.27 * Math.cos(i * Math.PI / 2), 0.27 * Math.sin(i * Math.PI / 2)]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.055, 0.055, 0.02, 12]} /><meshStandardMaterial color="#e0281e" /></mesh>))}
        </group>
      ))}
      {[3.8, -3.8].map((z) => (
        <group key={z} position={[0, 0, z]}>
          {[-1, 1].map((s) => (
            <group key={s}>
              <mesh geometry={g.bogi} position={[s * 0.33 - (s < 0 ? 0.07 : 0), 0, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow><meshStandardMaterial color={GELAP} metalness={0.4} roughness={0.5} /></mesh>
              {[-0.6, 0.6].map((d) => <mesh key={d} position={[s * 0.42, RW, d]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.13, 0.13, 0.14, 18]} /><meshStandardMaterial color={EMAS} metalness={0.4} roughness={0.35} /></mesh>)}
              {[0, 1, 2, 3].map((i) => <mesh key={i} position={[s * 0.45, 0.82 + i * 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.11, 0.024, 8, 20]} /><meshStandardMaterial color="#8d979f" metalness={0.6} roughness={0.35} /></mesh>)}
            </group>
          ))}
        </group>
      ))}
      {[-1, 1].map((s) => <Box key={s} p={[s * 0.62, F - 0.13, 0]} s={[0.16, 0.24, 11.4]} c={GELAP} m={0.4} />)}
      <Box p={[0, 0.72, 0]} s={[1.3, 0.5, 2.6]} c="#474f58" m={0.3} />{[-0.8, 0, 0.8].map((z) => <Box key={z} p={[-0.66, 0.72, z]} s={[0.03, 0.36, 0.6]} c="#59636d" m={0.3} />)}
      <mesh geometry={g.lantai} rotation={[Math.PI / 2, 0, 0]} position={[0, F + 0.06, 0]} receiveShadow castShadow><meshStandardMaterial color="#a98a62" roughness={0.8} /></mesh>
      {/* body: eight flat pieces round the plan */}
      {DENAH.map((a, i) => <Dinding key={i} a={a} b={DENAH[(i + 1) % 8]} n={[7, 1, 2, 1, 7, 1, 2, 1][i]} o={i === 0 ? o : 1} kaca={i === 0 ? lerp(0.96, 0.05, buka) : kaca} />)}
      <mesh geometry={g.atap} rotation={[-Math.PI / 2, 0, 0]} position={[0, EAVE + 0.16, 0]} castShadow><meshStandardMaterial color="#47535f" metalness={0.25} roughness={0.5} /></mesh>
      <mesh geometry={g.lentera} rotation={[-Math.PI / 2, 0, 0]} position={[0, EAVE + 0.52, 0]} castShadow><meshStandardMaterial color="#5c6975" metalness={0.25} roughness={0.5} /></mesh>
      {/* the ends: lamps, buffer beam, coupling, a grab rail */}
      {[1, -1].map((s) => (
        <group key={s} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
          {[-0.62, 0.62].map((x) => (
            <group key={x} position={[x, 1.5, 6.03]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.17, 0.14, 0.14, 24]} /><meshStandardMaterial color={EMAS} metalness={0.5} roughness={0.3} /></mesh>
              <mesh position={[0, 0, 0.075]}><circleGeometry args={[0.135, 24]} /><meshStandardMaterial color="#fffbe8" emissive={s > 0 ? '#fff0b8' : '#c01a10'} emissiveIntensity={0.9} /></mesh>
            </group>
          ))}
          <Box p={[0, F - 0.08, 6.03]} s={[1.9, 0.26, 0.16]} c="#c02a1e" /><Box p={[0, F - 0.1, 6.25]} s={[0.24, 0.2, 0.36]} c={GELAP} m={0.5} />
          <Box p={[0, F - 0.1, 6.45]} s={[0.36, 0.26, 0.12]} c="#59616a" m={0.6} />
        </group>
      ))}
      {/* inside */}
      {o < 0.99 && (
        <group>
          {[-1, 1].map((s) => <Rod key={s} a={[s * 0.75, F + 2.15, -5]} b={[s * 0.75, F + 2.15, 5]} r={0.025} c="#e8ecef" />)}
          {[-5, -2.35, 2.35, 5].map((z) => <Rod key={z} a={[0.75, F, z]} b={[0.75, EAVE, z]} r={0.028} c={EMAS} />)}
          <Box p={[0, F + 0.1, 0]} s={[1.5, 0.09, 4.4]} c="#3a434c" m={0.4} />
          {([1, -1] as const).map((s) => <Giroskop key={s} z={s * 1.12} arah={s} sudut={tl.putar(t)} f={f} yaw={tl.presesi(t)} tanda={buka * clamp((t - tl.C - 0.6) / 0.4, 0, 1) * (0.75 + 0.25 * Math.sin(t * 6))} />)}
          <pointLight position={[-0.9, F + 2.3, 0]} intensity={7 * buka} distance={7} color="#fff2d8" />
        </group>
      )}
      {ada && PENUMPANG.map((p, i) => (
        <Pemeran key={i} siapa={p.siapa} pose={jalan ? 'berjalan' : 'berdiri'} expr={geser > 0.5 ? 'senang' : 'biasa'} frame={frame + i * 7} bawa={false}
          position={[p.x - 1.12 * geser, F + 0.06, p.z]} rotationY={-Math.PI / 2 + (rand(i) - 0.5) * 0.5 + (tl.dua && t > tl.B2 && jalan ? Math.PI : 0)} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ what holds it up: two props, two ropes to weighted trolleys
const ZS = 4.95;                              // beside the front corners, where HOOK sees both; just ahead of the far trolley
const KAKI: V3 = [1.75, TANAH + 0.12, 0];     // the brace's foot, which a prop topples over
const Penyangga: React.FC<{s: 1 | -1; off: number; rebah: number}> = ({s, off, rebah}) => {
  const H = RY + 2.35, y = RY + 1.62;
  return (
    <group position={[s * (HB + 0.03 + off), 0, ZS]} scale={[s, 1, 1]}><group position={KAKI} rotation={[0, 0, -rebah * 105 * Math.PI / 180]}><group position={[-KAKI[0], -KAKI[1], 0]}>
      <Box p={[0.07, y, 0]} s={[0.13, 0.5, 0.62]} c="#1a1c1f" r={0.95} /><Box p={[0.17, y, 0]} s={[0.08, 0.56, 0.7]} c="#8d979f" m={0.6} /><Box p={[0.42, y, 0]} s={[0.5, 0.16, 0.16]} c="#8d979f" m={0.6} />
      <Box p={[0.75, (H + TANAH) / 2, 0]} s={[0.28, H - TANAH, 0.28]} c="#ffc21c" />
      {[0, 1, 2, 3].map((i) => <Box key={i} p={[0.75, TANAH + 0.55 + i * 0.62, 0]} s={[0.29, 0.2, 0.29]} c="#1f2226" />)}
      <Rod a={[0.75, H - 0.5, 0]} b={[1.75, TANAH + 0.12, 0]} r={0.07} c="#ffc21c" />
      <Box p={[1.15, TANAH + 0.07, 0]} s={[1.5, 0.12, 0.44]} c={GELAP} m={0.4} />
    </group></group></group>
  );
};
const XT = 4.25, YT = RY + 2.3;               // the ropes' ends on the trolleys
const ZT = {[-1]: -2.6, 1: 3.7};              // far side: ahead, so the taut rope shows past the nose; near side: behind, clear of the flywheels
const ATAP: Titik = [1.42, EAVE + 0.2];       // and on the roof, above the rail's head
const diAtap = (s: 1 | -1, deg: number): V3 => {
  const a = deg * Math.PI / 180, x = s * ATAP[0], y = ATAP[1];
  return [x * Math.cos(a) - y * Math.sin(a), RY + x * Math.sin(a) + y * Math.cos(a), ZT[s]];
};
const PJ = (() => { const p = diAtap(1, MAKS); return Math.hypot(XT - p[0], YT - p[1]); })();   // just long enough for 15 degrees
const Tali: React.FC<{s: 1 | -1; deg: number; jatuh: number; t: number}> = ({s, deg, jatuh, t}) => {
  const atas = diAtap(s, deg), ujung: V3 = [lerp(atas[0], s * 2.9, jatuh), lerp(atas[1], TANAH + 0.06, jatuh), ZT[s] + 0.5 * jatuh];
  const b: V3 = [s * XT, YT, ZT[s]], c = Math.hypot(ujung[0] - b[0], ujung[1] - b[1]);
  const kencang = clamp(1 - (PJ - c) / 0.35, 0, 1) * (1 - jatuh), sag = Math.sqrt(Math.max(0, 0.375 * c * (PJ - c))) * (1 - 0.55 * jatuh);
  const geo = useMemo(() => {
    const pts = Array.from({length: 17}, (_, i) => {
      const u = i / 16, q = 4 * u * (1 - u);
      return new THREE.Vector3(lerp(b[0], ujung[0], u), Math.max(TANAH + 0.05, lerp(b[1], ujung[1], u) - sag * q + 0.03 * kencang * q * Math.sin(t * 60)), lerp(b[2], ujung[2], u));
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.045, 8, false);
  }, [ujung[0], ujung[1], sag, t]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group>
      <mesh geometry={geo} castShadow><meshStandardMaterial color={kencang > 0.5 ? '#ff5a2a' : '#ff9a3c'} emissive="#ff3a10" emissiveIntensity={0.25 + 0.9 * kencang} roughness={0.5} /></mesh>
      <mesh position={ujung}><torusGeometry args={[0.1, 0.035, 8, 20]} /><meshStandardMaterial color="#c9d0d6" metalness={0.7} roughness={0.25} /></mesh>
    </group>
  );
};
const Troli: React.FC<{s: 1 | -1; z: number}> = ({s, z}) => (
  <group position={[s * XT, 0, ZT[s]]}>
    <Box p={[0, TANAH + 0.34, 0]} s={[1.05, 0.14, 1.7]} c="#2f6fa8" m={0.2} />
    {[-0.6, 0.6].flatMap((d) => [-0.42, 0.42].map((x) => (
      <group key={`${d}${x}`} position={[x, TANAH + 0.19, d]} rotation={[z / 0.19, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.19, 0.19, 0.12, 20]} /><meshStandardMaterial color="#1b1d20" roughness={0.8} /></mesh><Box p={[0, 0, 0]} s={[0.13, 0.22, 0.05]} c="#c9d0d6" />
      </group>
    )))}
    {/* round iron weights stacked on the post */}
    {[0, 1, 2].map((i) => <mesh key={i} position={[0, TANAH + 0.54 + i * 0.24, 0]} castShadow><cylinderGeometry args={[0.42 - i * 0.04, 0.42 - i * 0.04, 0.21, 28]} /><meshStandardMaterial color={i % 2 ? '#59636d' : '#3a424a'} metalness={0.5} roughness={0.45} /></mesh>)}
    <Rod a={[0, TANAH + 0.3, 0]} b={[0, YT, 0]} r={0.07} c="#c9d0d6" />
    <mesh position={[0, YT, 0]} castShadow><sphereGeometry args={[0.13, 16, 12]} /><meshStandardMaterial color="#ffc21c" roughness={0.4} /></mesh>
  </group>
);

// ------------------------------------------------------------------ the cyclist: the handlebar and front wheel really turn (the kit's onthel cannot steer)
const DUDUK: V3 = [-0.25, 0.38, 0], TURUN = -0.12, BUNGKUK = 0.5;       // where the rider sits, and how far they lean to the bars
const GAGANG: V3 = [0.24, 1.12, 0.325];                                // the middle of a grip, bars straight: wide, so a turn never brings a hand into the body
// shoulder and elbow angles that put the hand on its grip however far the bars are turned (the arm's measures: kit3d/tokoh)
const lenganKe = (side: 1 | -1, belok: number): {sh: [number, number]; el: number} => {
  const atas = 0.255, bawah = 0.305, dx = GAGANG[0] - 0.38, dz = -side * GAGANG[2];
  const gx = 0.38 + dx * Math.cos(belok) + dz * Math.sin(belok), gz = -dx * Math.sin(belok) + dz * Math.cos(belok);
  const v = new THREE.Vector3(-gz, GAGANG[1] + 0.025 - DUDUK[1] - TURUN - 0.82, gx - DUDUK[0]).applyAxisAngle(new THREE.Vector3(1, 0, 0), -BUNGKUK).sub(new THREE.Vector3(side * 0.18, 0.402, -0.004));
  const d = Math.min(v.length(), atas + bawah - 0.002); v.setLength(d);
  const el = -Math.acos(clamp((d * d - atas * atas - bawah * bawah) / (2 * atas * bawah), -1, 1)), U = atas + bawah * Math.cos(el);
  const buka = Math.asin(clamp(side * v.x / U, -1, 1)), a = Math.atan2(v.z, v.y) - Math.atan2(-bawah * Math.sin(el), -U * Math.cos(buka));
  return {sh: [Math.atan2(Math.sin(a), Math.cos(a)), buka - 0.06], el};
};
const Sepeda: React.FC<{jarak: number; belok: number; frame: number}> = ({jarak, belok, frame}) => {
  const c = '#1f7fd0', P = (a: V3, b: V3, r = 0.02) => <Pipa a={a} b={b} r={r} c={c} m={0.3} />;
  const a = -jarak / 0.8, k = (s: number) => 0.28 * Math.sin(a + (s > 0 ? 0 : Math.PI)), kiri = lenganKe(1, belok), kanan = lenganKe(-1, belok);
  return (
    <group rotation={[0, -Math.PI / 2, 0]}>
      <RodaJari x={-0.55} r={0.345} jarak={jarak} n={28} tebal={0.026} c="#c4c9cd" />
      {P([0.36, 0.83, 0], [-0.17, 0.83, 0])}{P([0.38, 0.75, 0], [-0.03, 0.29, 0])}{P([-0.18, 0.9, 0], [-0.03, 0.29, 0])}{P([-0.03, 0.29, 0], [-0.55, 0.345, 0.05], 0.014)}{P([-0.17, 0.83, 0], [-0.55, 0.345, 0.05], 0.013)}
      <Box p={[-0.2, 0.94, 0]} s={[0.26, 0.05, 0.16]} c="#3a2a20" />
      <group position={[-0.03, 0.29, 0]} rotation={[0, 0, a]}>{[1, -1].map((s) => <group key={s}><Pipa a={[0, 0, s * 0.08]} b={[0, s * 0.165, s * 0.09]} r={0.011} c="#b9bec3" m={0.6} /><Box p={[0, s * 0.165, s * 0.14]} s={[0.09, 0.025, 0.08]} c="#1b1d20" /></group>)}</group>
      <group position={[0.38, 0, 0]} rotation={[0, belok, 0]}><group position={[-0.38, 0, 0]}>
        <RodaJari x={0.56} r={0.345} jarak={jarak} n={28} tebal={0.026} c="#c4c9cd" />
        {P([0.33, 1.12, 0], [0.4, 0.71, 0], 0.024)}{[1, -1].map((s) => (
          <group key={s}>{P([0.4, 0.71, s * 0.045], [0.56, 0.345, s * 0.055], 0.014)}
            <Selang p={[[0.33, 1.1, 0], [0.36, 1.14, s * 0.11], [0.34, 1.14, s * 0.24], [GAGANG[0], GAGANG[1], s * GAGANG[2]], [0.17, 1.11, s * 0.35]]} r={0.018} c="#ffb21c" m={0.3} /></group>
        ))}
      </group></group>
      <Pemeran siapa="pemuda" expr="senang" frame={frame} bawa={false} position={DUDUK} rotationY={Math.PI / 2}
        sendi={{sh: [kiri.sh, kanan.sh], el: [kiri.el, kanan.el], hip: [-1.02 - k(1), -1.02 - k(-1)], knee: [1.05 + k(1) * 1.3, 1.05 + k(-1) * 1.3], lean: BUNGKUK, pitch: -0.35, y: TURUN}} />
    </group>
  );
};

// ------------------------------------------------------------------ the gauge: hangs in front of the lens, drawn in screen pixels (1080 wide)
const BATAS = 0.8;                                                                   // where on the arc the line stands
const sudutJarum = (f: number) => Math.PI * (1 - clamp(f * BATAS, 0, 0.97));
const Pengukur: React.FC<{f: number; k: number; cam: THREE.PerspectiveCamera}> = ({f, k, cam}) => {
  const d = 4, px = 2 * Math.tan(cam.fov * Math.PI / 360) * d / 1920, lewat = f >= 1, R = 250, a = sudutJarum(f), b = Math.PI * (1 - BATAS);
  const pelat = useMemo(() => { const s = new THREE.Shape(); s.absarc(0, 0, 312, 0, Math.PI, false); s.lineTo(-312, -62); s.lineTo(312, -62); s.closePath(); return new THREE.ShapeGeometry(s, 48); }, []);
  if (k <= 0.01) return null;
  return (
    // fresh values every frame: the camera's own objects are mutated in place, so fiber would see no change and leave the gauge behind
    <group position={cam.position.toArray()} quaternion={cam.quaternion.clone()}>
      <group position={[0, 375 * px, -d]} scale={px * k}>
        <mesh geometry={pelat} position={[0, 0, -30]}><meshBasicMaterial color="#101a26" transparent opacity={0.8} fog={false} /></mesh>
        <mesh><torusGeometry args={[R, 27, 12, 64, Math.PI]} /><meshBasicMaterial color="#5a6a7a" fog={false} toneMapped={false} /></mesh>
        <mesh position={[0, 0, 3]} rotation={[0, 0, a]}><torusGeometry args={[R, 28, 12, 64, Math.max(0.01, Math.PI - a)]} /><meshBasicMaterial color={lewat ? '#38e07a' : f > 0.8 ? '#ff7a1c' : '#ffc21c'} fog={false} toneMapped={false} /></mesh>
        <group rotation={[0, 0, b]}><mesh position={[R, 0, 20]}><boxGeometry args={[104, 17, 20]} /><meshBasicMaterial color={lewat ? '#38e07a' : '#ff2a1a'} fog={false} toneMapped={false} /></mesh></group>
        <group rotation={[0, 0, a]} position={[0, 0, 34]}>
          <mesh position={[112, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[19, 224, 4]} /><meshBasicMaterial color="#ffffff" fog={false} toneMapped={false} /></mesh>
        </group>
        <mesh position={[0, 0, 40]}><sphereGeometry args={[33, 24, 16]} /><meshBasicMaterial color="#e0281e" fog={false} toneMapped={false} /></mesh>
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ cameras
type Shot = {cam: V3; at: V3; fov: number; shadow: number};
// round the car: az degrees from its nose (0) towards its left side (90), d metres away, y high, looking at height ay;
// gx: aimed that far to the right of its centre
const kitar = (az: number, d: number, y: number, ay: number, fov = 45, z = 0, gx = 0): Shot => {
  const a = az * Math.PI / 180, ox = XC + gx * Math.cos(a), oz = Z0 + z + gx * Math.sin(a);
  return {cam: [ox - d * Math.sin(a), y, oz + d * Math.cos(a)], at: [ox, ay, oz],fov, shadow: Math.max(d * 0.85, 10)};
};
const campur = (p: Shot, q: Shot, k: number): Shot => ({cam: p.cam.map((v, i) => lerp(v, q.cam[i], k)) as V3, at: p.at.map((v, i) => lerp(v, q.at[i], k)) as V3, fov: lerp(p.fov, q.fov, k), shadow: lerp(p.shadow, q.shadow, k)});
// almost head-on: the front wheel on its rail, a prop on either side of the nose, with room to slide
const HOOK: Shot = {cam: [XC - 2, RY + 0.8, Z0 + 18], at: [XC - 0.05, RY + 1.5, Z0 + 4.8], fov: 56, shadow: 12};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const a2 = tl.at(2);
  return [
    // 1 at the front wheel, creeping; once the props have slid clear and it falls towards the lens the camera backs off and climbs, then circles slowly
    {from: 0, look: (u, t) => campur(HOOK, kitar(32 - 14 * u, 22 - 2.5 * u, 2.6 + 1.5 * u, 2.5, 45, 0, 0.9), lerp(0.07 * Math.min(t / tl.LEPAS, 1), 1, ramp(t, tl.LEPAS + 0.6, 1.8)))},
    // 2a beside the running car, from ahead of it
    {from: tl.at(1) - 0.1, look: (u, t) => kitar(34 - 12 * u, 20.5 - 1.5 * u, 3.2 + 0.5 * u, 2.5, 47, tl.z(t), 0.6)},
    // 2b in on the flywheels; on into line 3 without a cut: out and round to the front as the car rises
    {from: tl.C, look: (_u, t) => {
      const p = clamp((t - tl.C) / (a2 - tl.C), 0, 1), q = clamp((t - tl.TG) / (tl.P0 - tl.TG), 0, 1);
      return campur(kitar(66 - 6 * p, 13.5 - 3.6 * smooth(p), 3.7, 2.75), kitar(32 - 6 * q, 20.5 - 1.2 * q, 3.4, 3.5, 45, 0, 0.7), ramp(t, a2 - 0.25, tl.LP - a2 + 0.75));
    }},
    // 3 the passengers, then down to the front wheel again
    {from: tl.P0, look: (_u, t) => {
      const p = clamp((t - tl.P0) / (tl.E - tl.P0), 0, 1.3);
      return campur(kitar(44 - 8 * p, 20 - 1.5 * p, 4.4, 3.2, 45, 0, 0.4), HOOK, ramp(t, tl.E, tl.length - tl.E - 1 / 30));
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
  const views = useMemo(() => viewsOf((u) => shotAt(tl, Math.min(u, tl.length - 0.01)), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.1; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.shadow, z = tl.z(t), deg = tl.miring(t), sangga = tl.sangga(t), lari = t >= tl.at(1) - 0.1 && t < tl.C;
  // the cyclist keeps pace in the picture's lower left corner (7.6 m before the lens), wobbling: the bars turn towards the side it leans to, which saves it
  const w = (t - tl.SP) * 4.2, masuk = ramp(t, tl.SP - 0.6, 0.8), kanan = lerp(-4.5, -0.75, masuk) + 0.1 * Math.sin(w);
  const jauh = Math.hypot(shot.at[0] - shot.cam[0], shot.at[2] - shot.cam[2]), pandang = [(shot.at[0] - shot.cam[0]) / jauh, (shot.at[2] - shot.cam[2]) / jauh];
  return (
    <>
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 150, 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} />
      <ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - 60, 70, f[2] + 45]} target-position={f} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      <DuniaKereta frame={frame} t={t} palangAt={(u) => palangFor([], u)} kereta={[]} views={views}>
        <Jalur />
        <group position={[XC, 0, Z0 + z]}>
          <group position={[0, RY, 0]} rotation={[0, 0, deg * Math.PI / 180]}><Kereta t={t} frame={frame} tl={tl} /></group>
          {([1, -1] as const).map((s) => <group key={s}><Troli s={s} z={z} /><Tali s={s} deg={deg} jatuh={tl.tali(t)} t={t} />{sangga !== undefined && <Penyangga s={s} {...sangga} />}</group>)}
          {lari && masuk > 0 && (
            <group position={[shot.cam[0] - XC + pandang[0] * 7.6 - pandang[1] * kanan, TANAH + 0.01, shot.cam[2] - Z0 - z + pandang[1] * 7.6 + pandang[0] * kanan]} rotation={[0, 0.1 * Math.cos(w), 0.13 * Math.sin(w)]}>
              <Sepeda jarak={z} belok={-0.4 * Math.sin(w)} frame={frame} />
            </group>
          )}
        </group>
      </DuniaKereta>
      <Pengukur f={tl.daya(t) * (1 + 0.012 * Math.sin(t * 31))} k={ramp(t, tl.C + 0.1, 0.35) * (1 - ramp(t, tl.A - 0.12, 0.12))} cam={cam} />
    </>
  );
};

// ------------------------------------------------------------------ text on screen
const garis = (w: number) => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill' as const, fontFamily: 'Anton'});
const Overlay: React.FC<{tl: TL; fps: number}> = ({tl, fps}) => {
  const frame = useCurrentFrame(), t = frame / fps;
  const pop = (from: number) => (t < from ? 0 : spring({frame: frame - Math.round(from * fps), fps, config: {damping: 9, stiffness: 190}}));
  const akhir = tl.length - 0.5, besar = t < tl.at(1) || t >= akhir;
  const jawab = t < akhir ? pop(tl.A) * (1 - ramp(t, akhir - 0.25, 0.25)) : 0;
  const kata = (isi: string, dari: number, sampai: number, size: number, warna: string, top = 1345) => t >= dari && t < sampai && (
    <div style={{position: 'absolute', top, width: '100%', textAlign: 'center', fontSize: size, lineHeight: 1.05, color: warna, letterSpacing: 2, transform: `scale(${pop(dari)})`, ...garis(12)}}>{isi}</div>
  );
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {besar && <div style={{position: 'absolute', top: 110, width: '100%', boxSizing: 'border-box', textAlign: 'center', fontSize: 158, lineHeight: 1.06, color: '#fff', letterSpacing: 1, padding: '0 50px', ...garis(13)}}>SATU REL,<br /><span style={{color: '#FFD400'}}>BISA BERDIRI?</span></div>}
      {!besar && t < tl.A && <div style={{position: 'absolute', top: 70, left: 50, fontSize: 58, color: '#fff', letterSpacing: 1, ...garis(8)}}>SATU REL, BISA BERDIRI?</div>}
      {kata('MIRING!', tl.K0, tl.at(1) - 0.1, 170, '#ff4a3a')}
      {kata('TETAP MIRING!', tl.TM, tl.SP, 130, '#ff4a3a', 215)}
      {kata('SEPEDA BISA BELOK', tl.SP, tl.SE, 104, '#7ff0ff', 215)}
      {kata('NGGAK PUNYA SETIR', tl.SE, tl.C, 104, '#ff4a3a', 215)}
      {kata('MAKIN KENCANG...', tl.MK, tl.LP, 130, '#FFD400')}
      {kata('TEGAK SENDIRI!', tl.LP + 0.5, Math.max(tl.A, tl.LP + 1.7), 126, '#6dff9e')}
      {jawab > 0.01 && (
        <div style={{position: 'absolute', top: 95, width: '100%', textAlign: 'center', opacity: Math.min(jawab * 1.5, 1), transform: `scale(${jawab})`}}>
          <div style={{fontSize: 310, lineHeight: 1.08, color: '#FFD400', letterSpacing: 4, ...garis(18)}}>3.000</div>
          <div style={{fontSize: 124, lineHeight: 1.1, color: '#fff', letterSpacing: 2, ...garis(12)}}>PUTARAN/MENIT</div>
        </div>
      )}
      {kata('NYATA, 1909', tl.N, akhir, 100, '#fff')}
      {t >= tl.C && t < akhir && (
        <div style={{position: 'absolute', top: 1490, width: '100%', textAlign: 'center'}}>
          <span style={{fontFamily: 'sans-serif', fontWeight: 600, fontSize: 32, color: '#fff', background: 'rgba(12,16,22,0.55)', borderRadius: 14, padding: '6px 18px'}}>{t < tl.A ? 'ilustrasi · ukuran roda gila diperbesar' : 'putaran roda gila kereta Louis Brennan · ilustrasi'}</span>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const AndaiKeretaSatuRel: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const bunyi = (s: number, nama: string, volume: number, lama?: number, laju = 1, loop = false) => (
    <Sequence key={`${nama}${s}`} from={Math.max(0, Math.round(s * fps))} durationInFrames={lama === undefined ? undefined : Math.max(1, Math.round(lama * fps))}><Audio src={staticFile(`sfx/${nama}.wav`)} volume={volume} playbackRate={laju} loop={loop} /></Sequence>
  );
  const dengung = (tl.LP - tl.C) / 5;
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={frame / fps} tl={tl} />
      </ThreeCanvas>
      <Overlay tl={tl} fps={fps} />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.25} /></Sequence>
      {/* line 1: the props let go, the metal groans, the rope snaps taut */}
      {bunyi(tl.LEPAS - 0.05, 'metal', 0.35)}{bunyi(tl.LEPAS + 0.3, 'rem-decit', 0.12, 1.2, 0.7)}{bunyi(tl.LEPAS + 1.3, 'metal', 0.2)}
      {bunyi(tl.K0, 'hit', 0.35)}{bunyi(tl.K0 + 0.08, 'rantai', 0.35)}
      {/* line 2: running; still leaning; the bicycle; then the flywheels' hum, its pitch climbing until the ropes go */}
      {bunyi(tl.at(1) - 0.1, 'kereta', 0.25, tl.C - tl.at(1) + 0.1)}{bunyi(tl.TM, 'wrong', 0.3)}{bunyi(tl.SP, 'bell', 0.2, 1)}
      {[0.7, 0.9, 1.15, 1.45, 1.8].map((laju, i) => bunyi(tl.C + i * dengung, 'machine', 0.13 + i * 0.025, dengung, laju, true))}
      {bunyi(tl.MK, 'heartbeat', 0.3, tl.LP - tl.MK)}
      {/* line 3: the ropes drop, a held breath, upright, the number */}
      {bunyi(tl.LP, 'rantai', 0.25, 0.5)}{bunyi(tl.TG, 'sparkle', 0.3)}{bunyi(tl.A, 'correct', 0.4)}{bunyi(tl.P + 0.3, 'metal', 0.15)}{bunyi(tl.N, 'pop', 0.25)}
      {bunyi(tl.length - 0.15, 'hit', 0.2)}
      {[tl.at(1) - 0.1, tl.C, tl.at(2) - 0.1, tl.P0].map((s) => bunyi(s, 'whoosh', 0.15))}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
