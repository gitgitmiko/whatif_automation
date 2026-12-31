import {useMemo} from 'react';
import * as THREE from 'three';
import {Box, Many, V3, rand} from '../../kit3d/core';
import {BanyakBangunan, JenisBangunan, Letak} from '../../kit3d/bangunan';
import {Selang} from '../../kit3d/kendaraan/bodi';
import {UnitKereta} from '../../kit3d/kereta/armada';
import {Hero3D, Pose} from '../../kit3d/person';
import {PEMERAN} from '../../kit3d/tokoh/pemeran';
import {Sky, Trees, makeTextures, sawahTex} from '../../mekanisme/dunia';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Diri} from './kardus_keripik_gembung';
import {Pisang, cl, mix, pose, raih, sm, tokohDari} from './tikungan_rel_kampung';

// Three container wagons break loose on a climb. This file holds what the story's ten shots share: the stage (a single
// track climbing to the right, +x, on a green embankment along z = 0; rice fields in front of it, z > 0; the kampung at
// the foot of the climb, x < -40), the parted train, the air hose, the clothes peg, the hoe, and hands that hold things.
// beat 1: Pak Tarno hoeing, seen over the rice, the gap opening behind him; 2: close on the coupling, the hose tearing;
// 3: from above the lower end, the front part climbing away; 4: over the three wagons, down to the kampung.

// Far out along the story's sunlight (it always shines towards the world's origin), so the stage is lit like the world.
export const O: V3 = [-3000, 3500, 2250];
export const L = ([x, y, z]: V3): V3 => [O[0] + x, O[1] + y, O[2] + z];
export const tarno = (s: ShotIn): Hero3D => tokohDari(s, /tarno/i, 0);
export const seno = (s: ShotIn): Hero3D => tokohDari(s, /seno/i, 1);
export const lilis = (s: ShotIn): Hero3D => tokohDari(s, /lilis/i, 2);
export const IBU: Hero3D[] = [{pemeran: 'ibu', seragam: '#3f9a86', celana: '#2f4a5a', hijab: '#efe6d2', kulit: '#b98058'}, {pemeran: 'ibu', seragam: '#4a74bd', celana: '#39405a', hijab: '#a8486a', kulit: '#a9744d'}];

// ------------------------------------------------------------------ the climb
const lipat = (t: number) => (t < -12 ? 0 : t > 12 ? t : (t + 12) ** 2 / 48);
export const NAIK = 0.05;
export const rY = (x: number) => 2.2 + NAIK * (lipat(x + 45) - lipat(x - 128));  // the rail's top
export const BAHU = 0.85;                                                       // the embankment's crest lies this far under it
const kaki = (x: number) => 3.4 + (rY(x) - BAHU) * 1.5;                         // where its slope meets the ground
export const tanahY = (x: number, z: number) => { const a = Math.abs(z); return a < 3.4 ? rY(x) - BAHU : Math.max(rY(x) - BAHU - (a - 3.4) / 1.5, 0); };

const cache = new Map<string, unknown>();
export const sekali = <T,>(k: string, f: () => T): T => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k) as T; };
// a strip along the track through the given (z, height) corners, a fixed cross-section carried up the climb
const jalur = (titik: (x: number) => [number, number][], x1: number, x2: number, dx: number, uv = 0.45) => {
  const pos: number[] = [], uvs: number[] = [], idx: number[] = [], n = Math.round((x2 - x1) / dx), m = titik(0).length;
  for (let i = 0; i <= n; i++) { const x = x1 + i * dx; titik(x).forEach(([z, y]) => { pos.push(x, y, z); uvs.push(x * uv, z * uv); }); }
  for (let i = 0; i < n; i++) for (let j = 0; j + 1 < m; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx);
  const q = g.toNonIndexed(); q.computeVertexNormals(); return q;
};
// from back (-z) to front (+z), so the faces look up
const GEO = () => sekali('geo', () => ({
  tanggul: jalur((x) => { const y = rY(x) - BAHU, k = kaki(x), g = (q: number) => 0.12 * Math.sin(x * 0.7 + q) + 0.08 * Math.sin(x * 1.9 + q * 3); return [[-k - 0.4, -0.2], [-(k + 3.4) / 2, y / 2 + g(1)], [-3.4, y], [3.4, y], [3.4 + (k - 3.4) * 0.33, y * 0.67 + g(2)], [3.4 + (k - 3.4) * 0.67, y * 0.33 + g(4)], [k + 0.4, -0.2]]; }, -420, 420, 2, 0.008),
  kricak: jalur((x) => [[-2.9, rY(x) - BAHU - 0.05], [-1.9, rY(x) - 0.27], [1.9, rY(x) - 0.27], [2.9, rY(x) - BAHU - 0.05]], -420, 420, 2),
  rel: [-0.75, 0.75].flatMap((z) => [jalur((x) => [[z - 0.07, rY(x) - 0.17], [z - 0.02, rY(x) - 0.13], [z - 0.036, rY(x) - 0.03], [z - 0.036, rY(x)], [z + 0.036, rY(x)], [z + 0.036, rY(x) - 0.03], [z + 0.02, rY(x) - 0.13], [z + 0.07, rY(x) - 0.17]], -420, 420, 4)]),
}));
const BANTALAN = Array.from({length: 620}, (_, i) => { const x = -170 + i * 0.65; return {p: [x, rY(x) - 0.25, 0] as V3}; });

// ------------------------------------------------------------------ the fields
export const PETAK = {x1: 13.5, x2: 25.5, z1: 19.5, z2: 27.5};           // the bare, wet plot Pak Tarno is hoeing
export const PEMATANG: [V3, V3] = [[17, 0.2, 28.2], [-38, 0.2, 39.5]];   // the path on the bund he runs along, away from the line
export const WARUNG_P: V3 = [12.4, 0, 45.5];
const GX = [-26, -8, 10, 28, 46, 64, 82, 100, 118], GZ = [13, 18.7, 28.2, 39, 52];
const keJalan = (x: number, z: number) => { const [a, b] = PEMATANG, dx = b[0] - a[0], dz = b[2] - a[2], k = cl(((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - dx * k, z - a[2] - dz * k); };
const kosong = (x: number, z: number) => z < kaki(x) + 1.4 || GX.some((g) => Math.abs(g - x) < 0.45) || GZ.some((g) => Math.abs(g - z) < 0.45) || keJalan(x, z) < 0.75
  || (x > PETAK.x1 && x < PETAK.x2 && z > PETAK.z1 && z < PETAK.z2) || (x > 17 && x < 21.5 && z > 27 && z < 28.9) /* the lens of lari_pematang */ || (x > 6 && x < 30 && z > 40.5);
const rumpunPadi = () => {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], A = new THREE.Color('#4f8a2a'), B = new THREE.Color('#a9d44e');
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, h = 0.5 + rand(i) * 0.28, d = 0.1 + rand(i + 9) * 0.2, w = 0.017, cx = Math.cos(a), cz = Math.sin(a), q = (r: number, y: number, s: number): V3 => [cx * r - cz * s, y, cz * r + cx * s];
    const [p1, p2, p3, p4, p5] = [q(0.03, 0, -w), q(0.03, 0, w), q(0.04 + d * 0.35, h * 0.68, -w * 0.9), q(0.04 + d * 0.35, h * 0.68, w * 0.9), q(0.04 + d, h, 0)];
    for (const t of [[p1, p2, p4], [p1, p4, p3], [p3, p4, p5]]) for (const u of [t, [t[0], t[2], t[1]]]) for (const v of u) { pos.push(...v); nor.push(cx * 0.25, 0.95, cz * 0.25); const c = A.clone().lerp(B, v[1] / 0.75); col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
};
const PADI = () => sekali('padi', () => { const o: {p: V3; s: V3; ry: number}[] = []; for (let x = -25.6; x < 118; x += 0.5) for (let z = 11; z < 51.6; z += 0.5) { const i = Math.round(x * 211 + z * 97), px = x + (rand(i) - 0.5) * 0.22, pz = z + (rand(i + 1) - 0.5) * 0.22, k = 0.85 + rand(i + 2) * 0.35; if (!kosong(px, pz)) o.push({p: [px, 0.03, pz], s: [k, k, k], ry: rand(i + 3) * 6}); } return o; });

// ------------------------------------------------------------------ the kampung, the yard of the washing lines at (-59, 32)
export const HALAMAN: V3 = [-59, 0, 31];
const RUMAH: [JenisBangunan, Letak[]][] = [
  ['kampung', [{p: [-64.2, 0, 21.5], ry: 0, c: '#a9c8dc'}, {p: [-77, 0, 33], ry: 1.35, c: '#d9cfb8'}, {p: [-52, 0, 50.5], ry: 2.9, c: '#b9d4b4'}, {p: [-88, 0, 20], ry: 0.2, c: '#d9cfb8'}, {p: [-68, 0, 53], ry: 3.05, c: '#a9c8dc'}, {p: [-97, 0, 41], ry: 1.5, c: '#b9d4b4'}]],
  ['joglo', [{p: [-83, 0, 50], ry: 2.4, c: '#f2d34a'}]], ['tembokan', [{p: [-76, 0, 17.5], ry: 0.1, c: '#f4ddc0'}, {p: [-103, 0, 25], ry: 0.6, c: '#cfe3d6'}, {p: [-111, 0, 48], ry: 1.2, c: '#f0d4cf'}]],
];
export const PISANG: [number, number, number][] = [[-33.6, 34.6, 1.15], [-30.2, 35.6, 1], [-36.8, 35.4, 1.05], [-35, 38.4, 1.2], [-31.4, 39, 1.1], [-28, 38, 0.95], [-39.6, 37.2, 1]];
const POHON = Array.from({length: 150}, (_, i) => { const h = 5 + rand(i) * 6, sisi = i % 5, x = sisi === 4 ? -128 - rand(i + 300) * 60 : sisi === 3 ? -120 + rand(i + 300) * 260 : -190 + rand(i + 300) * 400, z = sisi === 4 ? 6 + rand(i + 600) * 70 : sisi === 3 ? 66 + rand(i + 600) * 40 : -32 - rand(i + 600) * 75; return {p: [x, h * 0.62, z] as V3, s: [h * 0.42, h * 0.38, h * 0.42] as V3}; });
const BUKIT = [0, 1, 2].flatMap((j) => Array.from({length: 15}, (_, i) => { const a = (i / 15) * Math.PI * 2 + j * 0.2 + rand(i + j * 20) * 0.15, r = [250, 340, 470][j], h = [26, 58, 105][j] * (0.7 + rand(i * 3 + j) * 0.6); return {j, p: [Math.cos(a) * r, -h * 0.15, Math.sin(a) * r] as V3, s: [[62, 88, 130][j], h, [62, 88, 130][j]] as V3}; }));
const SEMAK = Array.from({length: 130}, (_, i) => { const x = -90 + rand(i) * 230, k = 0.12 + rand(i + 70) * 0.22, z = 4.4 + rand(i + 40) * (kaki(x) - 3.6); return {p: [x, tanahY(x, z) + k * 0.4, z] as V3, s: [k * 1.3, k, k * 1.2] as V3}; });

const TEKS = () => sekali('teks', () => { const t = makeTextures(), s = sawahTex(); s.repeat.set(4, 2); t.ballast.repeat.set(1, 1); return {...t, sawah: s}; });
// tanpa: banana plants left out (one stands where the camera needs to be)
export const Panggung: React.FC<{tanpa?: number[]}> = ({tanpa = []}) => {
  const g = GEO(), t = TEKS(), padi = PADI();
  const jauh = useMemo(() => [0, 1, 2].map((j) => BUKIT.filter((b) => b.j === j)), []);
  return (
    <group>
      <Sky />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow><planeGeometry args={[1300, 1300]} /><meshStandardMaterial color="#7fa84a" roughness={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-60, -0.01, 30]} receiveShadow><planeGeometry args={[130, 80]} /><meshStandardMaterial map={t.grass} color="#d9e8a8" roughness={1} /></mesh>
      {jauh.map((b, j) => <Many key={j} at={b}><sphereGeometry args={[1, 30, 16]} /><meshStandardMaterial color={['#6f9f55', '#7fa98a', '#93b4c0'][j]} roughness={1} flatShading /></Many>)}
      <mesh position={[-60, 60, -560]}><coneGeometry args={[210, 190, 40, 1]} /><meshStandardMaterial color="#8fabbd" roughness={1} flatShading /></mesh>
      <mesh geometry={g.tanggul} receiveShadow castShadow><meshStandardMaterial map={t.grass} color="#c8e08e" roughness={1} /></mesh>
      <mesh geometry={g.kricak} receiveShadow><meshStandardMaterial map={t.ballast} color="#d8d2c8" roughness={1} /></mesh>
      {g.rel.map((r, i) => <mesh key={i} geometry={r} castShadow><meshStandardMaterial color="#aab0b6" metalness={0.5} roughness={0.4} /></mesh>)}
      <Many at={BANTALAN}><boxGeometry args={[0.26, 0.17, 2.4]} /><meshStandardMaterial color="#8d857a" roughness={1} /></Many>
      <Many at={SEMAK}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#5f9238" roughness={1} flatShading /></Many>
      {/* the rice: water and mud under it, the bunds between the plots, the bare plot, the path */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[46, 0.0, 32.5]} receiveShadow><planeGeometry args={[146, 40]} /><meshStandardMaterial color="#6f8a3c" roughness={0.7} /></mesh>
      {[[-45, 60, -40], [60, 90, -42], [160, 70, -36], [160, 60, 32]].map(([x, w, z]) => <mesh key={`${x}${z}`} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.02, z]} receiveShadow><planeGeometry args={[w, 34]} /><meshStandardMaterial map={t.sawah} color="#c5e08a" roughness={0.8} /></mesh>)}
      <Many at={padi}><primitive object={sekali('rumpun', rumpunPadi)} attach="geometry" /><meshStandardMaterial vertexColors roughness={0.75} /></Many>
      {GX.map((x) => <Box key={x} p={[x, 0.04, 32.5]} s={[0.55, 0.28, 39.6]} c="#7f8f45" r={1} />)}
      {GZ.map((z) => <Box key={z} p={[46, 0.045, z]} s={[144.5, 0.28, 0.55]} c="#7f8f45" r={1} />)}
      <Box p={[(PEMATANG[0][0] + PEMATANG[1][0]) / 2, 0.06, (PEMATANG[0][2] + PEMATANG[1][2]) / 2]} s={[56.2, 0.28, 0.95]} c="#a88f5c" r={1} rot={[0, Math.atan2(-(PEMATANG[1][2] - PEMATANG[0][2]), PEMATANG[1][0] - PEMATANG[0][0]), 0]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(PETAK.x1 + PETAK.x2) / 2, 0.05, (PETAK.z1 + PETAK.z2) / 2]} receiveShadow><planeGeometry args={[PETAK.x2 - PETAK.x1, PETAK.z2 - PETAK.z1]} /><meshStandardMaterial color="#7a5a3a" roughness={0.45} /></mesh>
      <Many at={GUMPAL} shadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#6b4c2f" roughness={0.8} flatShading /></Many>
      <Box p={[18, 0.03, 48]} s={[25, 0.1, 15.5]} c="#b59a68" r={1} />
      {RUMAH.map(([jenis, di]) => <BanyakBangunan key={jenis} jenis={jenis} di={di} />)}
      {PISANG.map(([x, z, k], i) => tanpa.includes(i) ? null : <group key={i} position={[x, 0, z]}><Pisang s={k} ry={i * 1.7} /></group>)}
      <Trees layout={POHON} />
    </group>
  );
};
const GUMPAL = Array.from({length: 190}, (_, i) => { const k = 0.06 + rand(i + 9) * 0.1; return {p: [mix(PETAK.x1 + 0.3, PETAK.x2 - 0.3, rand(i)), 0.05, PETAK.z1 + 0.5 + Math.floor(rand(i + 400) * 9) * 0.85 + rand(i + 60) * 0.2] as V3, s: [k * 1.4, k * 0.7, k] as V3, ry: rand(i) * 6}; });

// ------------------------------------------------------------------ the train in its two parts, each given by its nose
export const LOK = 15.85, GD = 13.6, SELA = 0.7;
export const PANJANG_DEPAN = LOK + 4 * (GD + SELA), PANJANG_BELAKANG = 3 * GD + 2 * SELA;
export const XB = 20, XF = 35;  // at rest: the loose wagons' nose, the front part's tail
export const Unit: React.FC<{nama: string; x: number; b: number; i?: number; jalan: number; frame: number}> = ({nama, x, b, i = 0, jalan, frame}) => (
  <group position={[x, (rY(x + b) + rY(x - b)) / 2, 0]} rotation={[0, 0, Math.atan2(rY(x + b) - rY(x - b), 2 * b)]}><UnitKereta nama={nama} spin={jalan / 0.46} frame={frame} i={i} /></group>
);
const WARNA_DEPAN = [2, 1, 4, 2], WARNA_BELAKANG = [0, 3, 1];
// ekor: x of the front part's tail; hidung: x of the loose wagons' nose
export const BagianDepan: React.FC<{ekor: number; frame: number}> = ({ekor, frame}) => { const n = ekor + PANJANG_DEPAN; return <><Unit nama="cc206" x={n - LOK / 2} b={4.7} jalan={n} frame={frame} />{WARNA_DEPAN.map((c, i) => <Unit key={i} nama="gd" x={n - LOK - SELA - GD / 2 - i * (GD + SELA)} b={4.7} i={c} jalan={n} frame={frame} />)}</>; };
export const BagianBelakang: React.FC<{hidung: number; frame: number}> = ({hidung, frame}) => <>{WARNA_BELAKANG.map((c, i) => <Unit key={i} nama="gd" x={hidung - GD / 2 - i * (GD + SELA)} b={4.7} i={c} jalan={hidung} frame={frame} />)}</>;
export const KeretaUtuh: React.FC<{hidung: number; frame: number}> = ({hidung, frame}) => <><BagianDepan ekor={hidung - PANJANG_DEPAN} frame={frame} /><BagianBelakang hidung={hidung - PANJANG_DEPAN - SELA} frame={frame} /></>;

// the rubber air hose: whole between two wagons, or hanging from the end at x (arah 1: a nose, looking uphill; -1: a
// tail), swung by ayun radians
export const ZS = 0.62, YS = 0.92;
const HITAM = '#17181a';
export const ujungSelang = (x: number, arah: 1 | -1, ayun: number, tarik = 0): V3 => [x + arah * (0.1 + 0.62 * Math.sin(ayun + 0.12) + tarik), rY(x) + YS - 0.66 * Math.cos(ayun + 0.12), ZS + 0.06];
export const SelangGantung: React.FC<{x: number; arah: 1 | -1; ayun: number; r?: number; c?: string}> = ({x, arah, ayun, r = 0.045, c = HITAM}) => {
  const e = ujungSelang(x, arah, ayun), y = rY(x) + YS;
  return <group><Selang p={[[x - arah * 0.25, y + 0.02, ZS - 0.05], [x + arah * 0.02, y, ZS], [mix(x, e[0], 0.55) + arah * 0.05, mix(y, e[1], 0.5), ZS + 0.03], e]} r={r} c={c} m={0} /><mesh position={e} rotation={[0, 0, arah * (ayun + 0.12)]} castShadow><cylinderGeometry args={[r * 1.5, r * 1.5, 0.12, 16]} /><meshStandardMaterial color="#c9a13a" metalness={0.5} roughness={0.4} /></mesh><Box p={[x - arah * 0.12, y, ZS - 0.02]} s={[0.12, 0.15, 0.15]} c="#b9862f" m={0.4} /></group>;
};
export const SelangUtuh: React.FC<{a: number; b: number; r?: number; c?: string}> = ({a, b, r = 0.045, c = HITAM}) => {  // a: the lower wagon's nose, b: the upper one's tail
  const ya = rY(a) + YS, yb = rY(b) + YS, lendut = Math.max(0.5 - (b - a - SELA) * 0.9, 0.03), m = (a + b) / 2;
  return <group><Selang p={[[a - 0.25, ya + 0.02, ZS - 0.05], [a + 0.02, ya, ZS], [mix(a, m, 0.6), (ya + yb) / 2 - lendut * 0.85, ZS + 0.05], [m, (ya + yb) / 2 - lendut, ZS + 0.06], [mix(b, m, 0.6), (ya + yb) / 2 - lendut * 0.85, ZS + 0.05], [b - 0.02, yb, ZS], [b + 0.25, yb + 0.02, ZS - 0.05]]} r={r} c={c} m={0} /><mesh position={[m, (ya + yb) / 2 - lendut, ZS + 0.06]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[r * 1.5, r * 1.5, 0.16, 16]} /><meshStandardMaterial color="#c9a13a" metalness={0.5} roughness={0.4} /></mesh>{[a - 0.12, b + 0.12].map((x) => <Box key={x} p={[x, rY(x) + YS, ZS - 0.02]} s={[0.12, 0.15, 0.15]} c="#b9862f" m={0.4} />)}</group>;
};
// air rushing out of a hose: white puffs from `dari` along `arah`, growing as they go; kuat 0-1
export const Angin: React.FC<{dari: V3; arah: V3; tl: number; kuat?: number; l?: number; r?: number; n?: number; o?: number}> = ({dari, arah, tl, kuat = 1, l = 1.6, r = 0.16, n = 46, o = 0.42}) => {
  const at = Array.from({length: n}, (_, i) => { const k = (tl * (1.6 + rand(i) * 0.8) + rand(i + 50)) % 1, d = k * l * (0.7 + rand(i + 90) * 0.5) * kuat, s = r * (0.18 + k * 1.1) * (1 - Math.max(k - 0.75, 0) * 3.4) * (0.35 + 0.65 * kuat), g = k * l * 0.3; return {p: [dari[0] + arah[0] * d + (rand(i + 7) - 0.5) * g, dari[1] + arah[1] * d + (rand(i + 17) - 0.4) * g, dari[2] + arah[2] * d + (rand(i + 27) - 0.5) * g] as V3, s: [s, s, s] as V3}; });
  return kuat <= 0.01 ? null : <Many at={at}><sphereGeometry args={[1, 14, 10]} /><meshBasicMaterial color="#ffffff" transparent opacity={o} depthWrite={false} /></Many>;
};

// ------------------------------------------------------------------ hands and heads that carry things
const tinggiDari = (h: Hero3D) => (PEMERAN as Record<string, {tinggi?: number; bahu?: number}>)[h.pemeran ?? 'pemuda'] ?? {};
const G3 = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z), R3 = (x: number, y = 0, z = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z));
const badan = (d: Diri, p: Pose) => { const t = tinggiDari(d.hero).tinggi ?? 1; return G3(...d.at).multiply(R3(0, d.ry)).multiply(new THREE.Matrix4().makeScale(t, t, t)).multiply(G3(0, 0.82 + (p.y ?? 0), 0)).multiply(R3(p.lean ?? 0)).multiply(G3(0, -0.82, 0)); };
// the wrist's own frame (tokoh.tsx): the hand hangs down -y, its thumb in front, +z
export const mTangan = (d: Diri, p: Pose, side: 1 | -1) => { const k = side === 1 ? 0 : 1; return badan(d, p).multiply(G3(side * 0.18 * (tinggiDari(d.hero).bahu ?? 1), 1.222, -0.004)).multiply(R3(p.sh[k][0], 0, side * (p.sh[k][1] + 0.06))).multiply(G3(0, -0.255, 0)).multiply(R3(p.el[k])).multiply(G3(0, -0.24, 0)).multiply(R3(0, side * -1.1)); };
// the head's own frame: its middle at the origin, the face towards +z
export const mKepala = (d: Diri, p: Pose) => badan(d, p).multiply(G3(0, 1.36, 0)).multiply(R3(p.pitch ?? 0, p.yaw ?? 0)).multiply(G3(0, 0.165, 0.004));
export const titik = (m: THREE.Matrix4, l: V3 = [0, 0, 0]): V3 => { const v = new THREE.Vector3(...l).applyMatrix4(m); return [v.x, v.y, v.z]; };
export const Di: React.FC<{m: THREE.Matrix4; children: React.ReactNode}> = ({m, children}) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); return <group position={p} quaternion={q} scale={s}>{children}</group>; };

// a clothes peg about 8 cm long, its mouth up (+y), the spring at the origin; buka: 0 shut, 1 pressed wide open
export const Jepitan: React.FC<{buka?: number; c?: string; s?: number; nyala?: number}> = ({buka = 0, c = '#e02b26', s = 1, nyala = 0.12}) => {
  const a = mix(0.13, -0.16, buka);
  return (
    <group scale={s}>
      {[1, -1].map((k) => <group key={k} position={[k * 0.0092, 0, 0]} rotation={[0, 0, k * a]}>
        <Box p={[0, 0.002, 0]} s={[0.008, 0.08, 0.013]} c={c} e={c} ei={nyala} r={0.45} /><Box p={[-k * 0.0035, 0.035, 0]} s={[0.006, 0.013, 0.013]} c={c} e={c} ei={nyala} r={0.45} />
        {[0, 1, 2].map((i) => <Box key={i} p={[k * 0.0045, -0.022 - i * 0.005, 0]} s={[0.002, 0.002, 0.0132]} c="#7d1512" shadow={false} />)}</group>)}
      <mesh rotation={[0, 0, 0]}><torusGeometry args={[0.0085, 0.0024, 8, 20]} /><meshStandardMaterial color="#d5d9dd" metalness={0.7} roughness={0.3} /></mesh>
      {[1, -1].map((k) => <mesh key={k} position={[0, 0, k * 0.0072]}><torusGeometry args={[0.0085, 0.0017, 8, 20]} /><meshStandardMaterial color="#d5d9dd" metalness={0.7} roughness={0.3} /></mesh>)}
    </group>
  );
};
// the red peg on the rim of Pak Tarno's hat, sisi: round the rim from the front (radians)
export const DI_CAPING = (sisi: number): V3 => [Math.sin(sisi) * 0.365, 0.097 + 0.033 * Math.cos(sisi), Math.cos(sisi) * 0.365];
export const JepitCaping: React.FC<{d: Diri; p: Pose; sisi?: number; s?: number}> = ({d, p, sisi = 0.55, s = 1.7}) => <Di m={mKepala(d, p)}><group position={DI_CAPING(sisi)} rotation={[0, sisi, 0]}>{/* standing on the rim, its mouth biting down on it, clear of the eyes */}<group position={[0, 0.03 * s, 0.012 * s]} rotation={[Math.PI + 0.38, 0, 0]}><Jepitan s={s} /></group></group></Di>;

// a hoe from its butt a towards b (the blade's end), in the frame both points are given in; x: the way its blade is wide
export const Cangkul: React.FC<{a: V3; b: V3; x?: V3; l?: number}> = ({a, b, x = [1, 0, 0], l = 1.25}) => {
  const y = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), z = new THREE.Vector3(...x).cross(y).normalize(), X = y.clone().cross(z), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, y, z));
  return <group position={a} quaternion={q}><mesh position={[0, l / 2, 0]} castShadow><cylinderGeometry args={[0.018, 0.018, l, 12]} /><meshStandardMaterial color="#a8743f" roughness={0.8} /></mesh><mesh position={[0, l - 0.03, 0]} castShadow><cylinderGeometry args={[0.032, 0.032, 0.1, 14]} /><meshStandardMaterial color="#5f666d" metalness={0.5} roughness={0.4} /></mesh><Box p={[0, l - 0.03, 0.13]} s={[0.2, 0.016, 0.25]} c="#8d959c" m={0.6} r={0.35} rot={[-0.18, 0, 0]} /><Box p={[0, l - 0.052, 0.245]} s={[0.2, 0.008, 0.03]} c="#d3d8dc" m={0.7} r={0.25} rot={[-0.18, 0, 0]} /></group>;
};
// Pak Tarno hoeing: both hands on the handle, lifting it and striking; k 0 = up, 1 = in the mud
const Mencangkul: React.FC<{d: Diri; tl: number}> = ({d, tl}) => {
  const f = (tl / 1.15) % 1, k = f < 0.55 ? 1 - sm(f / 0.55) : f < 0.75 ? ((f - 0.55) / 0.2) ** 2 : 1, H1: V3 = [mix(0.05, 0.03, k), mix(1.02, 0.98, k), mix(0.3, 0.32, k)], H2: V3 = [mix(-0.04, -0.03, k), mix(1.34, 0.74, k), mix(0.42, 0.62, k)];
  const p0 = pose('berdiri', tl, {lean: mix(0.1, 0.42, k), hip: [-0.45, 0.12], knee: [0.45, 0.2], y: -0.05, pitch: mix(0.05, 0.3, k)}), p = raih(raih(p0, 1, H1), -1, H2);
  return <><Badan d={d} p={p} expr="fokus" tl={tl} /><group position={d.at} rotation={[0, d.ry, 0]} scale={0.99}><Cangkul a={[H1[0] + (H1[0] - H2[0]) * 0.25, H1[1] + (H1[1] - H2[1]) * 0.25, H1[2] + (H1[2] - H2[2]) * 0.25]} b={H2} /></group></>;
};
export const fr = (s: ShotIn) => Math.round(s.tl * 30);

export const sawah_gerbong_copot = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = fr(s);
  if (beat === 2) {
    // the coupling from the side: the hose pulled straight, then torn; its two ends swing free
    const P = 0.34, k = Math.max(u - P, 0) / (1 - P), a = 12 + 1.2 * u, b = a + SELA + 0.35 * sm(u / P) + 1.5 * k, ayun = 1.15 * Math.exp(-k * 2.2) * Math.cos(k * 9);
    return {cam: L([a + 0.75 + 0.35 * k, rY(a) + 1.0 - 0.15 * u, 4.6 - 0.5 * u]), at: L([a + 0.38 + 0.6 * k, rY(a) + 1.36, 0]), fov: 52, dalam: true, shake: u > P && k < 0.3 ? 0.05 * (1 - k / 0.3) : 0,
      benda: (
        <group position={O}><Panggung /><BagianBelakang hidung={a} frame={frame} /><BagianDepan ekor={b} frame={frame} />
          {u < P ? <SelangUtuh a={a} b={b} r={0.055} /> : <><SelangGantung x={a} arah={1} ayun={ayun} r={0.055} /><SelangGantung x={b} arah={-1} ayun={ayun * 0.9} r={0.055} /><Angin dari={ujungSelang(b, -1, ayun * 0.9)} arah={[-0.5, -0.5, 0.2]} tl={tl} l={0.9} r={0.13} /></>}
        </group>
      )};
  }
  if (beat === 3) {
    // from above the lower end, along the train: the locomotive climbs on, the gap, the three wagons lagging behind
    const a = 9 + 3.5 * (1 - (1 - u) ** 2), b = 14.5 + 26 * u;
    return {cam: L([-75 + 4 * u, 32, 14]), at: L([3.4 + 5 * u, -2 + 1 * u, -2]), fov: 43, dalam: true,
      benda: <group position={O}><Panggung /><BagianBelakang hidung={a} frame={frame} /><BagianDepan ekor={b} frame={frame} /><SelangGantung x={a} arah={1} ayun={0.2 * Math.sin(tl * 5)} /><SelangGantung x={b} arah={-1} ayun={0.2} /></group>};
  }
  if (beat === 4) {
    // over the three wagons, tilting down the climb to the kampung at its foot
    return {cam: L([mix(39, -4, sm(u)), mix(17, 18, sm(u)), mix(8, 15, sm(u))]), at: L([mix(5, -54, sm(u * 1.15)), mix(4, -3.5, u), mix(1, 26, sm(u * 1.15))]), fov: 52, dalam: true,
      benda: <group position={O}><Panggung /><BagianBelakang hidung={XB} frame={frame} /><BagianDepan ekor={XF + 6} frame={frame} />{[0, 1, 2].map((i) => <JemuranJauh key={i} i={i} />)}</group>};
  }
  // low behind the rice: Pak Tarno at his hoe, over him the train climbing and the gap opening before the last three
  const a = 17.2 + 3 * u, b = a + SELA + 5 * u * u, d: Diri = {hero: tarno(s), at: [17.6, 0.05, 26.2], ry: 0.75};
  return {cam: L([17.7 + 0.5 * u, 2.45 - 0.15 * u, 30.5 - 0.6 * u]), at: L([18.3 + 0.7 * u, 1.55, 24]), fov: 60, dalam: true,
    benda: <group position={O}><Panggung /><BagianBelakang hidung={a} frame={frame} /><BagianDepan ekor={b} frame={frame} />{u > 0.25 && <SelangGantung x={a} arah={1} ayun={0.3} r={0.07} />}<Mencangkul d={d} tl={tl + 0.35} /></group>};
};
// washing seen from the air: bright pieces on lines between bamboo posts beside the houses
const JEMUR: [V3, number][] = [[[-59, 0, 31], 0], [[-57.5, 0, 16.5], 0.2], [[-46.5, 0, 38], 1.2]];
const JemuranJauh: React.FC<{i: number}> = ({i}) => <group position={JEMUR[i][0]} rotation={[0, JEMUR[i][1], 0]}>{[-3.4, 3.4].map((x) => <Box key={x} p={[x, 1, 0]} s={[0.09, 2, 0.09]} c="#c9a75a" />)}<Box p={[0, 1.85, 0]} s={[6.8, 0.02, 0.02]} c="#f4f1e6" />{Array.from({length: 8}, (_, k) => <Box key={k} p={[-2.9 + k * 0.83, 1.4 - (k % 2) * 0.12, 0]} s={[0.66, 0.9 + (k % 2) * 0.24, 0.03]} c={['#e0453a', '#f4f1e6', '#2f7fc4', '#f2c230', '#3f9b57', '#d9578a', '#f0812a', '#7a5ab0'][(k + i * 3) % 8]} />)}</group>;
