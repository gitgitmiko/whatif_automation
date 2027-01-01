import {useLayoutEffect, useMemo, useRef} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, Many, V3, rand} from '../../kit3d/core';
import {Hero3D, Pose} from '../../kit3d/person';
import {BanyakBangunan} from '../../kit3d/bangunan';
import {KENDARAAN, Kendaraan} from '../../kit3d/kendaraan';
import {Warga, helmDari} from '../../kit3d/tokoh/warga';
import {NamaPemeran} from '../../kit3d/tokoh/pemeran';
import {Warung} from '../../kit3d/warung';
import {Palma, Path, Trees, makeTextures, sawahTex} from '../../mekanisme/dunia';
import {Bentuk, Trotoar} from '../../mekanisme/trotoar';
import {Train} from '../kereta';
import {PENUMPANG, ShotIn, ShotOut} from '../shots';
import {cl, mix, sm, tokohDari} from './tikungan_rel_kampung';

// Bu Yati's level crossing: a kampung road that cuts a SINGLE track on the skew, 30 degrees off the rails. The shared
// world's own crossing is square, so this one is a stage of its own, out over the sea west of it under its own sky.
// Stage frame: the road runs along x, everybody rides towards +x and keeps left (z < 0). The rail through the origin
// runs along (cos 30, -sin 30); `k` is a place's distance across the track (rails at k = +-0.75), `a` along it. y = 0 is
// both the road and the rail head. Beside each rail, on its inner side, is the narrow groove the wheels' flanges need.
// Exported for the other shots of the story (the groove, the bikes, Bu Yati's way over).

const kanvasTekstur = (w: number, h: number, gambar: (g: CanvasRenderingContext2D) => void, ulang: [number, number] = [1, 1]) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; gambar(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...ulang); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};

// ------------------------------------------------------------------ frames
export const OX = -600, OY = 8, OZ = 0;
// the stage is turned so the sun (world -x, +z) falls on the riders' faces and on the warung's front
export const W = ([x, y, z]: V3): V3 => [OX - z, OY + y, OZ + x];
const C = Math.cos(Math.PI / 6), S = Math.sin(Math.PI / 6);
export const RY_REL = Math.PI / 6;                                   // turns +x to point along the rail
export const rel = (a: number, k: number, y = 0): V3 => [a * C + k * S, y, -a * S + k * C];
export const xDi = (k: number, z: number) => (k - C * z) / S;        // where the line k crosses the road's lane z
export const LEBAR_JALAN = 3.6;
export const CELAH = 0.659;                                           // the groove's middle: k = +-CELAH
const G0 = 0.604, G1 = 0.714, DALAM = 0.11;
// the train comes from the far left (+x, -z) and runs to the near right
export const jalurKereta: Path = (s) => ({x: -s * C, z: s * S, yaw: Math.atan2(-C, -S)});
export const Y_KEPALA = 0.506;                                       // the rail head's height in the trains' own frame

// Bu Yati's way over: along the lane, out to the left edge, right until she meets the rails square, back to the lane
export type Titik = {x: number; z: number; yaw: number};
const JALAN_YATI = (() => {
  const p: [number, number][] = [], pel = (x0: number, z0: number, x1: number, z1: number) => { for (let i = 0; i < 60; i++) p.push([mix(x0, x1, i / 60), mix(z0, z1, sm(i / 60))]); };
  const A = Math.PI / 3, R1 = 2.2, R2 = 2.5, ax = 0.35 - R1 * Math.sin(A), az = -1.7 - R1 * (1 - Math.cos(A));
  pel(-60, -1.8, -11, -1.8); pel(-11, -1.8, -3.6, az); pel(-3.6, az, ax, az);
  for (let i = 0; i < 40; i++) { const t = (A * i) / 40; p.push([ax + R1 * Math.sin(t), az + R1 * (1 - Math.cos(t))]); }
  for (let i = 0; i < 20; i++) p.push([mix(0.35, 1.65, i / 20), mix(-1.7, 0.55, i / 20)]);
  const bx = 1.65 + R2 * Math.sin(A), bz = 0.55 + R2 * (1 - Math.cos(A));
  for (let i = 0; i < 40; i++) { const t = A * (1 - i / 40); p.push([bx - R2 * Math.sin(t), bz - R2 * (1 - Math.cos(t))]); }
  pel(bx, bz, 15, -1.8); pel(15, -1.8, 70, -1.8);
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return {p, s};
})();
const diJalan = (s: number): [number, number] => {
  const {p, s: S0} = JALAN_YATI; let i = 1;
  while (i < p.length - 1 && S0[i] < s) i++;
  const k = (s - S0[i - 1]) / (S0[i] - S0[i - 1] || 1);
  return [mix(p[i - 1][0], p[i][0], k), mix(p[i - 1][1], p[i][1], k)];
};
// the bike's middle at s metres along the way, its heading taken between its two wheels
export const jalurYati = (s: number): Titik => { const a = diJalan(s + 0.62), b = diJalan(s - 0.62); return {x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, yaw: Math.atan2(-(a[1] - b[1]), a[0] - b[0])}; };
export const S_TENGAH = (() => { let b = 0, d = 1e9; for (let s = 50; s < 80; s += 0.05) { const q = diJalan(s), e = Math.hypot(q[0] - 1, q[1] + 0.577); if (e < d) { d = e; b = s; } } return b; })();  // on the track's middle

// ------------------------------------------------------------------ the people
export const yati = (s: ShotIn) => tokohDari(s, /yati/i, 0);
export const fajar = (s: ShotIn) => tokohDari(s, /fajar/i, 1);
export const slamet = (s: ShotIn): Hero3D => { const k = Object.keys(s.tokoh).find((n) => /slamet|petugas|penjaga/i.test(n)); return (k && s.tokoh[k]) || {pemeran: 'petugas_palang'}; };
const orang = (pemeran: NamaPemeran, seragam: string, celana: string, kulit: string): Hero3D => ({pemeran, seragam, celana, kulit, rambut: '#1b1512'});
export const ANTRE: Hero3D[] = [{pemeran: 'ojol'}, orang('bapak', '#c98a2b', '#3b3b42', '#a9744d'), orang('gadis', '#5a63c4', '#2f3340', '#c8946c'), orang('pemuda', '#3f8f56', '#38415a', '#a8714a'), PENUMPANG[4], orang('bapak', '#6a7fa8', '#2c2f38', '#9c6844')];
export const CAT = ['#e9ebec', '#1d1f23', '#cf2027', '#e0a21e', '#7a3f9a', '#2f8f6b'];
export const MOTOR_YATI = '#b3262e', MOTOR_FAJAR = '#2a5fa8';

// ------------------------------------------------------------------ eggs: cardboard trays stacked two abreast, tied with red raffia
const TELUR = ['#d9a27a', '#cf9468', '#e2b48e', '#d49b72'], JARAK = 0.0585, TINGKAT = 0.06;
export const TINGGI_RAK = (n: number) => n * TINGKAT + 0.03;
export const RakTelur: React.FC<{n?: number; goyang?: number}> = ({n = 12, goyang = 0}) => {
  const {telur, baki} = useMemo(() => {
    const t: {p: V3; s: V3; c: number}[] = [], b: {p: V3; s: V3}[] = [];
    for (let l = 0; l < n; l++) {
      for (const z of [-0.153, 0.153]) { b.push({p: [0, l * TINGKAT + 0.006, z], s: [0.303, 0.012, 0.299]}); for (const x of [-0.147, 0.147]) b.push({p: [x, l * TINGKAT + 0.017, z], s: [0.009, 0.018, 0.299]}); for (const w of [-0.145, 0.145]) b.push({p: [0, l * TINGKAT + 0.017, z + w], s: [0.303, 0.018, 0.009]}); }
      for (let i = 0; i < 5; i++) for (let j = 0; j < 10; j++) {
        if (l < n - 1 && i > 0 && i < 4 && j > 0 && j < 9) continue;   // the inner ones are never seen
        const z = (j < 5 ? -0.153 : 0.153) + ((j % 5) - 2) * JARAK * 0.97, x = (i - 2) * JARAK * 0.97;
        t.push({p: [x, l * TINGKAT + 0.034, z], s: [0.0245, 0.0305, 0.0245], c: Math.floor(rand(l * 53 + i * 7 + j * 3) * 4)});
      }
    }
    return {telur: TELUR.map((_, c) => t.filter((e) => e.c === c)), baki: b};
  }, [n]);
  const H = TINGGI_RAK(n) + 0.012, T = 0.013, tali = '#e0252f';
  return (
    <group rotation={[goyang, 0, 0]}>
      <Box p={[0, -0.012, 0]} s={[0.34, 0.024, 0.64]} c="#8a5a32" r={0.9} />
      <Many at={baki} shadow><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#a89680" roughness={1} /></Many>
      {telur.map((t, c) => <Many key={c} at={t} shadow><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color={TELUR[c]} roughness={0.5} /></Many>)}
      {/* the raffia: over the top front to back and side to side, and once round the middle */}
      {[-0.153, 0.153].map((z) => <group key={z}>{[-0.158, 0.158].map((x) => <Box key={x} p={[x, H / 2 - 0.01, z]} s={[T, H + 0.02, 0.022]} c={tali} />)}<Box p={[0, H, z]} s={[0.33, T, 0.022]} c={tali} /></group>)}
      {[-0.309, 0.309].map((z) => <Box key={z} p={[0, H / 2 - 0.01, z]} s={[0.022, H + 0.02, T]} c={tali} />)}<Box p={[0, H + 0.004, 0]} s={[0.022, T, 0.63]} c={tali} />
      {[-0.158, 0.158].map((x) => <Box key={x} p={[x, H * 0.5, 0]} s={[T, 0.022, 0.63]} c={tali} />)}{[-0.309, 0.309].map((z) => <Box key={z} p={[0, H * 0.5, z]} s={[0.33, 0.022, T]} c={tali} />)}
      <mesh position={[0.17, H * 0.5, 0.153]}><sphereGeometry args={[0.022, 10, 8]} /><meshStandardMaterial color={tali} roughness={0.8} /></mesh>
    </group>
  );
};
export const RAK_X = -0.68, RAK_Y = 0.885;  // where the trays stand on the bike

// ------------------------------------------------------------------ a motorcycle and its rider
// at: its middle and heading; angkat: how far the front wheel is lifted (below 0: sunk into the groove); roll: leaning.
export const N_BEBEK = KENDARAAN.motor_bebek.naik!;
export const RODA_D = 0.66;  // the front wheel, ahead of the bike's middle
export type MotorProps = {at: Titik; y?: number; jarak: number; hero?: Hero3D; expr?: string; c?: string; jenis?: 'motor_bebek' | 'motor_matic'; telur?: number; goyang?: number; frame: number;
  sendi?: Partial<Pose>; pose?: string; diri?: boolean; roll?: number; angkat?: number; bel?: boolean; lepas?: boolean; standar?: boolean; children?: React.ReactNode};
// the horn: yellow strokes bursting out round the headlight
const Bel: React.FC<{frame: number}> = ({frame}) => {
  const k = (frame % 9) / 9;
  return <group position={[0.62, 0.98, 0]}>{[-2.5, -2.05, -1.6, 1.6, 2.05, 2.5].map((a) => { const d = 0.36 + 0.13 * k, t = a > 0 ? a - 1.57 : a + 1.57, sg = Math.sign(a); return <mesh key={a} position={[0, Math.sin(t) * d * -1 * sg + 0.1, sg * Math.cos(t) * d]} rotation={[sg * Math.sin(t) * 0.9 * sg, 0, 0]}><boxGeometry args={[0.02, 0.032, 0.17 * (1 - k * 0.5)]} /><meshBasicMaterial color="#ffd21f" toneMapped={false} /></mesh>; })}</group>;
};
export const Motoris: React.FC<MotorProps> = ({at, y = 0, jarak, hero, expr = 'biasa', c = '#1d1f23', jenis = 'motor_bebek', telur = 0, goyang = 0, frame, sendi, pose = 'menyetir', diri, roll = 0, angkat = 0, bel, lepas, standar, children}) => {
  const n = KENDARAAN[jenis].naik!, X = 0.59;
  return (
    <group position={[at.x, y, at.z]} rotation={[roll, at.yaw, 0, 'YXZ']}>
      <group position={[-X, 0, 0]} rotation={[0, 0, Math.asin(Math.max(Math.min(angkat / (X + RODA_D), 0.9), -0.9))]}><group position={[X, 0, 0]}>
        <Kendaraan jenis={jenis} c={c} jarak={jarak} standar={standar} />
        {telur > 0 && <group position={[RAK_X, RAK_Y, 0]}><RakTelur n={telur} goyang={goyang} /></group>}
        {bel && <Bel frame={frame} />}
        {children}
        {hero && !lepas && !diri && <Warga hero={hero} helm={helmDari(hero)} pose={pose} expr={expr} frame={frame} bawa={false} position={[n.x, n.y, 0]} rotationY={Math.PI / 2} sendi={{...n.sendi, ...sendi}} />}
      </group></group>
      {hero && diri && <Warga hero={hero} helm={helmDari(hero)} pose="berdiri" expr={expr} frame={frame} bawa={false} position={[-0.2, 0, 0]} rotationY={Math.PI / 2} sendi={sendi} />}
    </group>
  );
};
// a queue behind x0: riders in two loose rows, each with its own bike
export const Antrean: React.FC<{x0: number; n: number; frame: number; expr?: string; jarak?: number; dari?: number; bel?: boolean; geser?: (i: number) => number}> = ({x0, n, frame, expr = 'marah', jarak = 0, dari = 0, bel, geser = () => 0}) => (
  <>{Array.from({length: n}, (_, i) => { const k = i + dari, g = geser(i); return <Motoris key={i} at={{x: x0 - i * 2.05 + g, z: [-1.05, -2.6, -1.5, -2.85][k % 4] + rand(k + 5) * 0.25, yaw: (rand(k + 9) - 0.5) * 0.08}} jarak={jarak + g} hero={ANTRE[k % ANTRE.length]} expr={expr} c={CAT[k % CAT.length]} jenis={k % 3 === 1 ? 'motor_bebek' : 'motor_matic'} frame={frame + k * 13} bel={bel && (Math.floor(frame / 9) + k) % 3 !== 0} />; })}</>
);

// ------------------------------------------------------------------ the ground's shapes (x, z) laid flat, `tebal` thick, the top at y
type XZ = [number, number];
const potong = (p: XZ[], batas: number, sisi: 1 | -1): XZ[] => {  // keep the side k * sisi > batas
  const f = ([x, z]: XZ) => (x * S + z * C) * sisi - batas, out: XZ[] = [];
  p.forEach((a, i) => { const b = p[(i + 1) % p.length], fa = f(a), fb = f(b); if (fa >= 0) out.push(a); if (fa * fb < 0) { const t = fa / (fa - fb); out.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); } });
  return out;
};
const lempeng = (semua: XZ[][], tebal: number) => new THREE.ExtrudeGeometry(semua.filter((p) => p.length > 2).map((p) => new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)))), {depth: tebal, bevelEnabled: false});
const Datar: React.FC<{g: THREE.BufferGeometry; y: number; tebal: number; children: React.ReactNode}> = ({g, y, tebal, children}) => <mesh geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, y - tebal, 0]} receiveShadow castShadow>{children}</mesh>;
const kotak = (x0: number, x1: number, z0: number, z1: number): XZ[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const pita = (k0: number, k1: number, z: number): XZ[] => [[xDi(k0, -z), -z], [xDi(k1, -z), -z], [xDi(k1, z), z], [xDi(k0, z), z]];
const PJ = 150, TROTOAR: Bentuk = {titik: [[-PJ, 0], [PJ, 0]], tepi: LEBAR_JALAN, lebar: 1.7, tinggi: () => 0.09, putus: (x, z) => Math.abs(x * S + z * C) < 2.6};
export const Y_TROTOAR = 0.135;

export const WARUNG_P: V3 = [-16.5, 0, -7.4];  // its front (z -5.6) on the pavement
export const POS_P: V3 = [-7.4, 0, -7.0];
export const GERBANG: XZ = [-4.7, -4.15];       // the west gate's post; the east one is its mirror through the origin
const RUMAH = {
  kampung: [{p: [-27, 0, -13] as V3, ry: 0.05, c: '#d9c7a0'}, {p: [-62, 0, -13.5] as V3, ry: 0, c: '#cdb68c'}],
  tembokan: [{p: [-41, 0, -13.2] as V3, ry: 0, c: '#cfe0d4'}, {p: [-9, 0, -20] as V3, ry: 0.1, c: '#f0ddc0'}, {p: [-53, 0, -14] as V3, ry: 0, c: '#ead7d7'}],
};

// a small keeper's post: white over blue, a window on two sides, an open door, a zinc roof
const PosJaga: React.FC = () => {
  const map = useMemo(() => kanvasTekstur(512, 96, (g) => { g.fillStyle = '#1f4f94'; g.fillRect(0, 0, 512, 96); g.fillStyle = '#fff'; g.font = 'bold 62px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POS JAGA', 256, 52); }), []);
  return (
    <group position={POS_P}>
      <Box p={[0, 0.08, 0.1]} s={[2.7, 0.2, 2.7]} c="#a29e96" r={1} />
      <Box p={[0, 0.65, 0]} s={[2.2, 1.0, 2.0]} c="#2f69ad" r={0.8} /><Box p={[0, 1.8, 0]} s={[2.18, 1.4, 1.98]} c="#f3f2ec" r={0.85} />
      <Box p={[1.1, 1.75, -0.1]} s={[0.04, 0.85, 1.2]} c="#2c3a46" m={0.3} r={0.2} /><Box p={[1.12, 1.75, -0.1]} s={[0.04, 0.92, 0.06]} c="#e9e9e4" />
      <Box p={[-0.5, 1.75, 1.0]} s={[0.85, 0.85, 0.04]} c="#2c3a46" m={0.3} r={0.2} /><Box p={[0.55, 1.2, 1.0]} s={[0.8, 2.05, 0.04]} c="#23282d" r={0.9} />
      <Box p={[0, 2.62, 0.1]} s={[2.9, 0.08, 2.9]} rot={[0.09, 0, 0]} c="#9aa1a6" m={0.5} r={0.45} />
      <mesh position={[0, 2.34, 1.03]}><planeGeometry args={[1.5, 0.28]} /><meshStandardMaterial map={map} roughness={0.7} /></mesh>
      <mesh position={[1.12, 2.34, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.5, 0.28]} /><meshStandardMaterial map={map} roughness={0.7} /></mesh>
    </group>
  );
};
// the gates: a red and white post at the road's edge with a pair of lamps on both faces, the arm over the left lane.
// turun: 0 = straight up .. 1 = down; nyala: the lamps flash in turn
export const Gerbang: React.FC<{turun: number; nyala: boolean; frame: number}> = ({turun, nyala, frame}) => {
  const kedip = Math.floor(frame / 9) % 2 === 0;
  return (
    <>{[0, Math.PI].map((ry) => (
      <group key={ry} rotation={[0, ry, 0]}><group position={[GERBANG[0], 0, GERBANG[1]]}>
        <Box p={[0, 1.35, 0]} s={[0.16, 2.7, 0.16]} c="#eeeeea" />{[1.3, 1.7].map((y) => <Box key={y} p={[0, y, 0]} s={[0.17, 0.2, 0.17]} c="#d42a2a" shadow={false} />)}
        <Box p={[0, 0.5, -0.02]} s={[0.42, 1.0, 0.42]} c="#f2c21f" r={0.6} /><Box p={[0, 2.05, 0]} s={[0.05, 0.1, 0.9]} c="#1d1d1f" />
        {[0.7, -0.7].map((r) => <group key={r} position={[0, 2.75, 0]} rotation={[r, 0, 0]}><Box p={[0, 0, 0]} s={[0.04, 0.14, 1.1]} c="#f4f4f0" />{[-0.47, 0.47].map((z) => <Box key={z} p={[0, 0, z]} s={[0.05, 0.145, 0.16]} c="#d42a2a" />)}</group>)}
        {[-0.34, 0.34].flatMap((z, i) => [-1, 1].map((m) => { const on = nyala && kedip === (i === 0); return (
          <group key={`${z}${m}`} position={[m * 0.06, 2.05, z]}>
            <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.18, 0.18, 0.05, 22]} /><meshStandardMaterial color="#111" /></mesh>
            <mesh position={[m * 0.035, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.13, 0.13, 0.02, 22]} /><meshStandardMaterial color={on ? '#ff3020' : '#5a1410'} emissive="#ff2a10" emissiveIntensity={on ? 3 : 0} toneMapped={!on} /></mesh>
            {on && <mesh position={[m * 0.06, 0, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.34, 24]} /><meshBasicMaterial color="#ff3a20" transparent opacity={0.32} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} /></mesh>}
          </group>); }))}
        <group position={[0.17, 1.02, 0]} rotation={[-(1 - turun) * 1.45, 0, 0]}><Box p={[0, 0, -0.4]} s={[0.2, 0.2, 0.5]} c="#444" />{Array.from({length: 9}, (_, i) => <Box key={i} p={[0, 0, 0.25 + i * 0.5]} s={[0.07, 0.11, 0.5]} c={i % 2 ? '#f4f4f0' : '#d42a2a'} />)}</group>
      </group></group>
    ))}</>
  );
};

// ------------------------------------------------------------------ the still part of the stage. basah: 0 dry .. 1 wet
const Statis: React.FC<{basah: number; mendung: boolean}> = ({basah, mendung}) => {
  const T = useMemo(() => {
    const m = makeTextures(), balas = m.ballast.clone(), rumput = m.grass.clone(), sawah = sawahTex();
    balas.repeat.set(0.5, 0.5); rumput.repeat.set(0.16, 0.16); sawah.repeat.set(0.16, 0.16); balas.needsUpdate = rumput.needsUpdate = true;
    const rumputJauh = m.grass.clone(); rumputJauh.repeat.set(110, 110); rumputJauh.needsUpdate = true;
    const butir = (dasar: string, lo: number, hi: number, n: number) => kanvasTekstur(512, 512, (g) => {
      g.fillStyle = dasar; g.fillRect(0, 0, 512, 512);
      for (let i = 0; i < n; i++) { const v = lo + rand(i) * (hi - lo); g.fillStyle = `rgba(${v},${v},${v + 3},0.55)`; g.fillRect(rand(i + 1) * 512, rand(i + 2) * 512, 2, 2); }
      for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(25,25,28,0.1)'; g.lineWidth = 1.2; g.beginPath(); let x = rand(i + 90) * 512, y = rand(i + 91) * 512; g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (rand(i * 9 + k) - 0.5) * 60; y += (rand(i * 7 + k + 3) - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
    }, [0.25, 0.25]);
    const tanah = kanvasTekstur(256, 256, (g) => { g.fillStyle = '#a08a63'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 3500; i++) { const v = 110 + rand(i) * 70; g.fillStyle = `rgba(${v + 22},${v},${v - 32},0.45)`; g.fillRect(rand(i + 1) * 256, rand(i + 2) * 256, 2, 2); } for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(80,120,45,0.5)'; g.fillRect(rand(i + 7) * 256, rand(i + 8) * 256, 1.6, 6); } }, [0.2, 0.2]);
    return {balas, rumput, rumputJauh, sawah, kayu: m.wood, tanah, aspal: butir('#5b5e63', 70, 125, 9000), beton: butir('#8f8f8b', 125, 175, 6000)};
  }, []);
  const g = useMemo(() => {
    const J = LEBAR_JALAN, D = 1.5, garis = (z: number) => [...[-1, 1].map((sisi) => potong(kotak(-PJ, PJ, z - 0.06, z + 0.06), D, sisi as 1 | -1))];
    const putus: XZ[][] = []; for (let x = -PJ; x < PJ; x += 3) for (const sisi of [-1, 1] as const) putus.push(potong(kotak(x, x + 1.5, -0.055, 0.055), D + 0.2, sisi));
    const sawah: XZ[][] = [], pematang = 0.45;
    for (let i = -8; i < 8; i++) for (let j = 0; j < 7; j++) for (const sisi of [-1, 1] as const) for (const kk of [-1, 1] as const) {
      const x0 = i * 15 + (j % 2) * 5, z0 = sisi > 0 ? 6.2 + j * 11 : -6.2 - (j + 1) * 11;
      if (sisi < 0 && kk < 0 && j < 2) continue;  // the kampung's own ground
      const c = potong(kotak(x0 + pematang, x0 + 15 - pematang, z0 + pematang, z0 + 11 - pematang), 3.4, kk); if (c.length > 2) sawah.push(c);
    }
    return {
      jalan: lempeng([potong(kotak(-PJ, PJ, -J, J), D, -1), potong(kotak(-PJ, PJ, -J, J), D, 1)], 0.5),
      bahu: lempeng(([-1, 1] as const).flatMap((k) => ([-1, 1] as const).map((z) => potong(z > 0 ? kotak(-PJ, PJ, J, J + 2.1) : kotak(-PJ, PJ, -J - 2.1, -J), 2.5, k))), 0.5),
      halaman: lempeng([potong(kotak(-PJ, 40, -28, -J - 2.1), 2.6, -1)], 0.5),
      beton: lempeng([pita(-D, -0.786, J + 0.5), pita(-G0, G0, J + 0.5), pita(0.786, D, J + 0.5)], 0.2),
      garis: lempeng([...garis(J - 0.16), ...garis(-J + 0.16), ...putus], 0.004),
      sawah: lempeng(sawah, 0.04),
      balas: (() => { const s = new THREE.Shape([[-2.9, -0.6], [2.9, -0.6], [1.75, -0.17], [-1.75, -0.17]].map(([x, y]) => new THREE.Vector2(x, y))); const e = new THREE.ExtrudeGeometry(s, {depth: 640, bevelEnabled: false}); e.translate(0, 0, -320); e.rotateY(Math.PI / 2); return e; })(),
    };
  }, []);
  const L = useMemo(() => {
    const r = (i: number) => rand(i * 23 + 771), tidur: {p: V3; s: V3}[] = [], pohon: {p: V3; s: V3}[] = [], rumpun: {p: V3; s: V3; ry: number}[] = [];
    for (let a = -150; a < 150; a += 0.65) if (Math.abs(a) > 8.6) tidur.push({p: [a, -0.21, 0], s: [0.26, 0.14, 2.6]});
    for (let i = 0; i < 260; i++) {
      const a = r(i) * Math.PI * 2, d = 130 + r(i + 300) * 190, h = 5 + r(i + 600) * 7;
      if (Math.abs(Math.sin(a) * d) > 9 && Math.abs(Math.cos(a) * d * S + Math.sin(a) * d * C) > 9) pohon.push({p: [Math.cos(a) * d, h * 0.6, Math.sin(a) * d], s: [h * 0.5, h * 0.42, h * 0.5]});
    }
    for (const [x, z, h] of [[-21.5, -13, 6], [-34, -17, 7], [-47, -18, 7.5], [-2, -22, 6.5], [-18, -20, 8], [-70, -15, 7], [-31, -21, 6], [16, -25, 5]]) pohon.push({p: [x, h * 0.62, z], s: [h * 0.4, h * 0.36, h * 0.4]});
    // young rice standing in the near fields
    for (let i = 0; i < 2600; i++) {
      const x = -45 + r(i + 2000) * 80, z = (r(i + 5000) > 0.45 ? 6.8 + r(i + 8000) * 22 : -29 + r(i + 8000) * 22), k = x * S + z * C;
      if (Math.abs(k) < 3.8 || (z < 0 && k < 0)) continue;
      rumpun.push({p: [x, -0.28, z], s: [0.16 + r(i) * 0.1, 0.4 + r(i + 1) * 0.2, 0.16 + r(i) * 0.1], ry: r(i + 3) * 3});
    }
    return {tidur, pohon, rumpun};
  }, []);
  const langit = useMemo(() => {
    const e = new THREE.SphereGeometry(368, 40, 20), pos = e.attributes.position, col: number[] = [], c = new THREE.Color(), v = new THREE.Vector3();
    const [atas, tengah, bawah] = (mendung ? ['#8d98a4', '#a9b3bc', '#c3cad0'] : ['#4f8fd6', '#9cc6ea', '#f6e2c2']).map((x) => new THREE.Color(x));
    for (let i = 0; i < pos.count; i++) { v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize(); const t = Math.max(v.y, 0); c.copy(bawah).lerp(tengah, Math.min(t / 0.2, 1)); if (t > 0.2) c.lerp(atas, Math.min((t - 0.2) / 0.6, 1)); col.push(c.r, c.g, c.b); }
    e.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return e;
  }, [mendung]);
  const awan = useMemo(() => Array.from({length: 16}, (_, i) => ({a: rand(i + 70) * 6.28, e: 0.13 + rand(i + 80) * 0.3, s: 14 + rand(i + 90) * 20})), []);
  const genang = useMemo(() => Array.from({length: 30}, (_, i) => ({x: -24 + rand(i + 11) * 40, z: -3.2 + rand(i + 21) * 6.4, s: 0.35 + rand(i + 31) * 0.8, r: rand(i + 41) * 3})).filter((q) => Math.abs(q.x * S + q.z * C) > 2.3), []);
  const gelap = new THREE.Color('#ffffff').lerp(new THREE.Color('#c2c9d0'), basah), warna = `#${gelap.getHexString()}`;
  return (
    <>
      <mesh geometry={langit}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} /></mesh>
      {!mendung && awan.map((w, i) => <group key={i} position={[Math.cos(w.a) * 330 * Math.cos(w.e), 330 * Math.sin(w.e), Math.sin(w.a) * 330 * Math.cos(w.e)]}>{[0, 1, 2].map((j) => <mesh key={j} position={[(j - 1) * w.s * 0.6, (j % 2) * w.s * 0.16, (j - 1) * w.s * 0.2]} scale={[w.s, w.s * 0.38, w.s * 0.6]}><sphereGeometry args={[1, 14, 10]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.85} fog={false} /></mesh>)}</group>)}
      {/* two far volcanoes */}
      {[[250, -170, 120, 78], [-140, -290, 100, 52], [-280, 130, 90, 45]].map(([x, z, r, h]) => <mesh key={x} position={[x, h / 2 - 2, z]}><coneGeometry args={[r, h, 40, 1, true]} /><meshBasicMaterial color={mendung ? '#a3aeb6' : '#8fb0c6'} fog={false} /></mesh>)}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow><circleGeometry args={[367, 64]} /><meshStandardMaterial map={T.rumputJauh} color={mendung ? '#a9b596' : '#c3d196'} roughness={1} /></mesh>
      <Datar g={g.sawah} y={-0.42} tebal={0.04}><meshStandardMaterial map={T.sawah} color="#d3e6a8" roughness={0.6} /></Datar>
      <Many at={L.rumpun}><coneGeometry args={[1, 1, 5]} /><meshStandardMaterial color="#7fb23c" roughness={0.9} flatShading /></Many>
      <Datar g={g.halaman} y={-0.01} tebal={0.5}><meshStandardMaterial map={T.tanah} color={warna} roughness={1} /></Datar>
      <Datar g={g.bahu} y={-0.005} tebal={0.5}><meshStandardMaterial map={T.tanah} color={warna} roughness={1} /></Datar>
      <Datar g={g.jalan} y={0} tebal={0.5}><meshStandardMaterial map={T.aspal} color={warna} roughness={mix(0.95, 0.5, basah)} /></Datar>
      <Datar g={g.garis} y={0.006} tebal={0.004}><meshStandardMaterial color="#f1f0e8" roughness={0.8} /></Datar>
      <Datar g={g.beton} y={0} tebal={0.2}><meshStandardMaterial map={T.beton} color={warna} roughness={mix(0.95, 0.5, basah)} /></Datar>
      <Trotoar jalan={TROTOAR} />
      {basah > 0.3 && genang.map((q, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, q.r]} position={[q.x, 0.008, q.z]} scale={[q.s * 1.5, q.s * 0.7, 1]}><circleGeometry args={[1, 22]} /><meshBasicMaterial color={mendung ? '#b4bfc8' : '#bcd3e6'} transparent opacity={0.3 * Math.min(basah * 1.3, 1)} depthWrite={false} /></mesh>)}
      {/* the line, in its own frame */}
      <group rotation={[0, RY_REL, 0]}>
        <mesh geometry={g.balas} receiveShadow><meshStandardMaterial map={T.balas} color={mendung ? '#9a9691' : '#c4beb4'} roughness={1} /></mesh>
        <Many at={L.tidur} shadow><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial map={T.kayu} color="#c9b8a4" roughness={0.9} /></Many>
        {[-0.75, 0.75].map((k) => (
          <group key={k}>
            <Box p={[0, -0.13, k]} s={[640, 0.03, 0.15]} c="#6e5242" m={0.4} /><Box p={[0, -0.08, k]} s={[640, 0.1, 0.03]} c="#6e5242" m={0.4} />
            <Box p={[0, -0.018, k]} s={[640, 0.036, 0.072]} c="#7d7f82" m={0.5} r={0.45} />
            <mesh position={[0, 0.003, k]} receiveShadow><boxGeometry args={[640, 0.006, 0.058]} /><meshStandardMaterial color={basah > 0.5 ? '#eaf3fb' : '#dfe3e6'} metalness={0.55} roughness={mix(0.3, 0.12, basah)} emissive="#9fb6c9" emissiveIntensity={0.12 + 0.22 * basah} /></mesh>
            {/* the groove on its inner side: dark, its far lip a steel edge */}
            <Box p={[0, -DALAM - 0.01, k - Math.sign(k) * 0.091]} s={[17.6, 0.02, G1 - G0 + 0.004]} c="#17181a" r={1} shadow={false} />
            <Box p={[0, -0.05, k - Math.sign(k) * 0.041]} s={[17.6, 0.1, 0.006]} c="#2a2522" r={1} shadow={false} />
            <Box p={[0, -0.05, k - Math.sign(k) * 0.143]} s={[17.6, 0.106, 0.008]} c="#4b4a48" r={0.8} shadow={false} />
          </group>
        ))}
      </group>
      <PosJaga />
      {(Object.keys(RUMAH) as (keyof typeof RUMAH)[]).map((j) => <BanyakBangunan key={j} jenis={j} di={RUMAH[j]} />)}
      {[[-23, -10.5, 1.1], [-12, -13, 1.25], [-37, -10.8, 0.95], [9, -22, 1.2], [-30, 14, 1.15], [18, 19, 1.0], [-56, 11, 1.2]].map(([x, z, s]) => <group key={x} position={[x, -0.1, z]} rotation={[0, x, 0]}><Palma s={s} /></group>)}
      <Trees layout={L.pohon} />
    </>
  );
};

// the scene's sun aims at a target nobody updates, which lands at the world's origin: point it at this stage's subject
const Matahari: React.FC = () => {
  const {scene} = useThree();
  useLayoutEffect(() => {
    const l: THREE.DirectionalLight[] = [];
    for (const o of scene.children) if ((o as THREE.DirectionalLight).isDirectionalLight) l.push(o as THREE.DirectionalLight);
    l.forEach((o) => { o.target.position.set(o.position.x + 60, OY, o.position.z - 45); o.target.updateMatrixWorld(true); });
    return () => l.forEach((o) => o.target.matrixWorld.identity());
  });
  return null;
};

export type PanggungProps = {frame: number; basah?: number; mendung?: boolean; turun?: number; nyala?: boolean; warung?: boolean; penjual?: NamaPemeran | false; pembeli?: NamaPemeran[]; kereta?: number; children?: React.ReactNode};
export const Panggung: React.FC<PanggungProps> = ({frame, basah = 0, mendung = false, turun = 0, nyala = turun > 0, warung = true, penjual, pembeli = ['petani'], kereta, children}) => (
  <group position={[OX, OY, OZ]} rotation={[0, -Math.PI / 2, 0]}>
    <Matahari />
    <Statis basah={basah} mendung={mendung} />
    <Gerbang turun={turun} nyala={nyala} frame={frame} />
    {warung && <Warung jenis="warung_kampung" nama="WARUNG BU SRI" position={WARUNG_P} frame={frame} penjual={penjual} pembeli={pembeli} />}
    {kereta !== undefined && <group position={[0, -Y_KEPALA, 0]}><Train path={jalurKereta} front={kereta} frame={frame} /></group>}
    {children}
  </group>
);

// ------------------------------------------------------------------ the shot
// beat 1: the drone straight above the empty crossing, sinking: road and rails make a squashed X; 2: at waist height by
// the road, two riders rush over it along the road's own slanting way; 3: the drone behind Bu Yati, who edges out to
// the left and turns until her bike meets the rails square.
export const perlintasan_serong_atas = (s: ShotIn): ShotOut => {
  const {u, tl, T} = s, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  if (beat === 2) {
    const x = -6.5 + 6.6 * tl, a = {x, z: -1.0, yaw: 0}, b = {x: x - 3.1, z: -2.1, yaw: 0};
    return {cam: W([2.4 + 1.2 * u, 1.25, 5.3 - 0.3 * u]), at: W([Math.min(x - 1.5, 9), 1.32, -1.3]), fov: 52, benda: (
      <Panggung frame={frame}>
        <Motoris at={a} jarak={x} hero={ANTRE[3]} expr="senang" jenis="motor_matic" c="#e0a21e" frame={frame} />
        <Motoris at={b} jarak={x} hero={ANTRE[0]} expr="fokus" jenis="motor_matic" c="#1d1f23" frame={frame + 20} />
      </Panggung>)};
  }
  if (beat === 3) {
    const p = S_TENGAH - 8.4 + 8.3 * (0.35 * cl(tl / T) + 0.65 * sm(u)), at = jalurYati(p);
    return {cam: W([at.x - 6.4 + 1.0 * u, 6.4 + 1.2 * u, mix(-1.6, 0.1, u)]), at: W([at.x + 1.7, 0, at.z + 0.75]), fov: 46, benda: (
      <Panggung frame={frame}><Motoris at={at} jarak={p} hero={yati(s)} expr="fokus" c={MOTOR_YATI} telur={12} goyang={Math.sin(tl * 7) * 0.012} frame={frame} roll={at.yaw * 0.06} /></Panggung>)};
  }
  const h = mix(47, 30, sm(u)), t: XZ = [2.6 * C, -2.6 * S];
  return {cam: W([t[0] - 0.9, h, t[1] + 0.25]), at: W([t[0], 0, t[1]]), fov: 40, benda: <Panggung frame={frame} />};
};
