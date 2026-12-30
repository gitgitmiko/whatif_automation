import {useMemo} from 'react';
import * as THREE from 'three';
import {Box, Many, V3, rand} from '../../kit3d/core';
import {Palma, Sky} from '../../mekanisme/dunia';
import {ShotIn, ShotOut} from '../shots';
import {Bangku} from './kardus_didorong_balik';
import {Bungkus, Laut, WARNA} from './kardus_keripik_gembung';
import {GUNUNG, PANTAI, PapanNama} from './papan_nama_angka_tinggi';
import {Pegunungan} from './ruang_tunggu_pemesan_curiga';
import {mix, sm} from './tikungan_rel_kampung';

// The explanation: a big plain bag of crisps on a platform bench, the air drawn as small pale-blue balls. Two platforms
// of one stage (its own frame, y = 0 the platform's top, the lens looks towards -z): the seaside station PESISIR, and
// H metres above it, on a ledge of a green slope, the mountain station GUNUNG ASRI.
// beat 1: seaside: the balls press on the bench, the cap and the bag from every side; 2: straight up from the shore to
// the mountain, the balls crowded below and thinning out; 3: seaside, close: many balls push the bag flat; 4: the
// mountain, close: few balls outside, the yellow air inside pushes the bag out tight.

const O: V3 = [3000, 0, -1200];
const L = (l: V3): V3 => [O[0] + l[0], O[1] + l[1], O[2] + l[2]];
const H = 15, SB = 3.6;  // SB: how much bigger than life the bag is
const BIRU = '#7fd0f7', KUNING = '#ffc21f';

export const Bola: React.FC<{at: V3[]; r: number; c: string; o?: number}> = ({at, r, c, o = 0.5}) => (
  <Many at={at.map((p) => ({p}))}><sphereGeometry args={[r, 18, 12]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.3} transparent opacity={o} roughness={0.12} metalness={0.05} depthWrite={false} /></Many>
);
// points spread evenly over a sphere
const SEGALA = (n: number): V3[] => Array.from({length: n}, (_, i) => { const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, q = Math.sqrt(1 - y * y); return [Math.cos(a) * q, y, Math.sin(a) * q]; });
// balls round a thing with half sizes s: each comes in, pushes and springs back, in its own time
const kerubung = (n: number, c: V3, s: V3, tl: number, jauh = 0.12, seed = 0): V3[] => SEGALA(n).map((d, i) => { const k = 1 + rand(i + seed) * 0.25, g = jauh * (0.5 + 0.5 * Math.cos(tl * 6 + rand(i + seed + 50) * 6.28)) ** 2, m = Math.hypot(d[0] * s[0], d[1] * s[1], d[2] * s[2]) || 1, f = (m + 0.05 + g * k) / m; return [c[0] + d[0] * s[0] * f, c[1] + d[1] * s[1] * f, c[2] + d[2] * s[2] * f]; });
const melayang = (p: V3, i: number, tl: number): V3 => [p[0] + 0.05 * Math.sin(tl * 1.7 + i * 2.1), p[1] + 0.05 * Math.sin(tl * 2.1 + i * 1.3), p[2] + 0.05 * Math.cos(tl * 1.5 + i)];

const Topi: React.FC = () => (
  <group>
    <mesh castShadow scale={[1, 0.82, 1.1]}><sphereGeometry args={[0.17, 26, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#d63f36" roughness={0.8} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 0.012, 0.19]} scale={[1, 0.12, 1]} castShadow><sphereGeometry args={[0.15, 22, 10]} /><meshStandardMaterial color="#a92c25" roughness={0.8} /></mesh>
    <mesh position={[0, 0.14, 0]}><sphereGeometry args={[0.018, 10, 8]} /><meshStandardMaterial color="#a92c25" roughness={0.8} /></mesh>
  </group>
);
// x1: where the platform and its fence begin on the left
const Lantai: React.FC<{z2?: number; x1?: number}> = ({z2 = 3, x1 = -12}) => (
  <group><Box p={[(12 + x1) / 2, -0.5, (z2 - 2.6) / 2]} s={[12 - x1, 1.0, z2 + 2.6]} c="#c9c4b8" r={0.9} /><Box p={[(12 + x1) / 2, 0.003, -2.2]} s={[12 - x1, 0.012, 0.3]} c="#f2c21f" shadow={false} />
    {Array.from({length: 13}, (_, i) => -9 + i * 1.5).filter((x) => x > x1).map((x) => <Box key={x} p={[x, 0.002, (z2 - 2.6) / 2]} s={[0.02, 0.006, z2 + 2.6]} c="#aca79b" shadow={false} />)}</group>
);
const Pagar: React.FC<{x1?: number}> = ({x1 = -9.5}) => <group>{Array.from({length: 13}, (_, i) => -9 + i * 1.5).filter((x) => x > x1).map((x) => <Box key={x} p={[x, 0.45, -2.5]} s={[0.07, 0.9, 0.07]} c="#f1efe6" />)}{[0.4, 0.82].map((y) => <Box key={y} p={[(9.5 + x1) / 2, y, -2.5]} s={[9.5 - x1, 0.07, 0.05]} c="#f1efe6" />)}</group>;
const Pesisir: React.FC<{papanX?: number; ry?: number}> = ({papanX = 0.35, ry = 0}) => (
  <group>
    <Lantai /><Pagar />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.02, 0]}><planeGeometry args={[700, 60]} /><meshStandardMaterial color="#ecd9a6" roughness={1} /></mesh>
    <group position={[0, -1.02, 0]}><Laut z={-13} /></group>
    {[[-3.6, -7, 1.05], [2.9, -8.5, 1.2], [6.5, -6.5, 1], [-7.5, -8, 1.25]].map(([x, z, k], i) => <group key={i} position={[x, -1, z]} rotation={[0, i * 1.9, 0.07 * (i % 2 ? 1 : -1)]}><Palma s={k} /></group>)}
    <group position={[papanX, 2.25, -2.85]} rotation={[0, ry, 0]}><PapanNama nama={PANTAI[0]} tinggi={PANTAI[1]} w={2.3} kaki={2.6} /></group>
  </group>
);
const Asri: React.FC<{tl: number; papanX?: number; ry?: number; tebing?: boolean}> = ({tl, papanX = 0.35, ry = 0, tebing}) => (
  <group>
    <Lantai z2={tebing ? 1.4 : 3} x1={tebing ? -1.7 : -12} /><Pagar x1={tebing ? -1.6 : -9.5} />
    {/* the mountain goes on behind the ledge; on the left the sea lies far below */}
    {tebing && ([[8, -8, -20, 12, 13.5, 8, '#5f9a45'], [15, -8, -30, 16, 19, 9, '#7fae86'], [4.2, -4, -13, 5.2, 6, 4, '#4f8a3c']] as const).map(([x, y, z, a, b, c, w]) => <mesh key={x} position={[x, y, z]} scale={[a, b, c]}><sphereGeometry args={[1, 26, 18]} /><meshStandardMaterial color={w} roughness={1} flatShading /></mesh>)}
    {!tebing && <group position={[0, -1.3, 8]}><Pegunungan tl={tl} /></group>}
    {!tebing && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.32, 0]}><planeGeometry args={[400, 60]} /><meshStandardMaterial color="#79a350" roughness={1} /></mesh>}
    <group position={[papanX, 2.25, -2.85]} rotation={[0, ry, 0]}><PapanNama nama={GUNUNG[0]} tinggi={GUNUNG[1]} w={2.3} kaki={2.6} /></group>
  </group>
);
// the steep green slope between the two stations, trees on it
const Lereng: React.FC = () => {
  const {geo, pohon} = useMemo(() => {
    // a slope leaning back from the upper platform's edge; on the left it turns away, so the sea stays in sight
    const z = (x: number, y: number) => 0.9 - (1 - y / H) * 9.5 - (1 - y / H) * (0.7 * Math.sin(x * 0.8 + y * 0.5) + 0.5 * Math.sin(y * 1.1 - x * 0.4)) - 26 * sm((-1.2 - x - 0.35 * Math.sin(y * 0.9)) / 7), nx = 60, ny = 44, pos: number[] = [], col: number[] = [], idx: number[] = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = mix(-16, 30, i / nx), y = mix(-1.2, H - 0.9, j / ny), c = new THREE.Color(['#5f9a45', '#6faa4c', '#558c3e'][Math.floor(rand(i * 7 + j * 13) * 3)]); if (rand(i * 3 + j * 5) > 0.93) c.set('#9b917f'); pos.push(x, y, z(x, y)); col.push(c.r, c.g, c.b); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); const q = g.toNonIndexed(); q.computeVertexNormals();
    return {geo: q, pohon: Array.from({length: 110}, (_, i) => { const x = -2.2 + rand(i) * 14, y = 0.6 + rand(i + 300) * (H - 5), k = 0.3 + rand(i + 600) * 0.3; return {p: [x, y + k * 1.5, z(x, y)] as V3, s: [k, k * 1.9, k] as V3}; })};
  }, []);
  return <group><mesh geometry={geo} receiveShadow><meshStandardMaterial vertexColors roughness={1} flatShading side={THREE.DoubleSide} /></mesh><Many at={pohon} shadow><coneGeometry args={[1, 2, 7]} /><meshStandardMaterial color="#2f6b34" roughness={1} flatShading /></Many></group>;
};
// the bag standing on the bench (its middle at BUNG), see-through when its own air is to be seen
const YB = 0.45, BUNG: V3 = [-0.26, YB + 0.36, 0];
const BungkusBesar: React.FC<{g: number; at?: V3; tembus?: number; s?: number}> = ({g, at = BUNG, tembus, s = SB}) => <group position={at} rotation={[-0.05, 0.12, 0]} scale={s}><Bungkus g={g} c={WARNA[4]} tembus={tembus} /></group>;
const UDARA = Array.from({length: 90}, (_, i): V3 => [(rand(i) - 0.5) * 3.4, 0.1 + rand(i + 200) * 2.9, -1.5 + rand(i + 400) * 2.5]);
// thinning upwards over the whole rise
const TIANG = Array.from({length: 620}, (_, i): V3 => { const y = 0.1 - (Math.log(1 - rand(i + 900) * (1 - Math.exp(-3))) / 3) * (H + 3); return [(rand(i + 11) - 0.5) * 6.4, y, (y > H ? -1.9 : mix(-1.9, 1.6, Math.min(y / H, 1))) + rand(i + 1700) * 3]; });

export const udara_menekan_bungkus = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    const y = mix(0, H, sm(u));
    return {cam: L([0, y + 1.35, 5.2 + 4 * Math.sin(Math.PI * sm(u))]), at: L([0, y + 1.2 + 0.32 * (1 - Math.sin(Math.PI * sm(u))), 0]), fov: 52, dalam: true,
      benda: (
        <group position={O}><Sky />
          <Pesisir /><Bangku L={2} /><BungkusBesar g={0.12} /><group position={[0.5, YB, 0.02]}><Topi /></group><Lereng />
          <group position={[0, H, 0]}><Asri tl={tl} tebing /><Bangku L={2} /><BungkusBesar g={1} /><group position={[0.5, YB, 0.02]}><Topi /></group></group>
          <Bola at={TIANG.filter((p) => Math.abs(p[1] - y - 1.3) < 7).map((p, i) => melayang(p, i, tl))} r={0.11} c={BIRU} o={0.62} />
        </group>
      )};
  }
  if (beat === 3 || beat === 4) {
    // one close view of the bag at each station: the same yellow air inside, many or few blue balls outside
    const laut = beat === 3, k = sm((u - 0.08) / 0.55), g = laut ? mix(0.95, 0.1, k) : mix(0.1, 1, k), S = 4.4, C: V3 = [0, YB + 0.44, 0], getar = laut ? 0 : 0.012 * Math.sin(tl * 28) * k;
    const tebal = (0.006 + 0.044 * g) * S, luar: V3 = [0.35, 0.44, tebal + 0.02], n = laut ? 92 : 15;
    const dalam = SEGALA(11).map((d, i): V3 => { const q = 0.85 + 0.1 * Math.sin(tl * 9 + i * 2); return [C[0] + d[0] * 0.25 * q, C[1] - 0.02 + d[1] * 0.27 * q, C[2] + d[2] * Math.max(tebal - 0.055, 0.005)]; });
    return {cam: laut ? L([mix(1.75, 1.5, u), 1.36, mix(1.95, 2.0, u)]) : L([mix(-1.8, -1.6, u), 1.36, mix(2.0, 2.1, u)]), at: L([0, 1.18, 0]), fov: 46, dalam: true,
      benda: (
        <group position={O}><Sky />{laut ? <Pesisir papanX={-2.1} ry={0.5} /> : <Asri tl={tl} papanX={2.1} ry={-0.5} />}{!laut && <pointLight position={[-1.7, 2.3, 1.5]} intensity={7} distance={6} decay={1.3} color="#fff1d8" />}<Bangku L={2} />
          <group position={[0, YB, 0]} scale={laut ? 1 : [mix(0.9, 1.14, k) + getar, mix(0.94, 1.08, k) - getar, 1 + 0.6 * k + getar]}><group position={[0, -YB, 0]}>
            {/* drawn in this order: the air behind, the bag, the air inside as if seen through its skin, the air before it */}
            <BungkusBesar g={g} at={C} s={S} tembus={0.14} /><group renderOrder={1}><Bola at={dalam} r={laut ? mix(0.055, 0.042, k) : mix(0.042, 0.062, k)} c={KUNING} o={0.8} /></group>
          </group></group>
          {[-1, 2].map((urut) => <group key={urut} renderOrder={urut}><Bola at={kerubung(n, C, luar, tl, laut ? 0.13 : 0.34, 7).filter((p, i) => p[1] > YB + 0.05 && p[2] > 0 === urut > 0 && !(p[2] > 0 && Math.abs(p[0] - (laut ? 0.08 : -0.08)) < 0.3 && Math.abs(p[1] - C[1]) < 0.36 && i % 6))} r={0.062} c={BIRU} o={0.68} /></group>)}
          <Bola at={UDARA.slice(0, laut ? 90 : 12).filter((p) => p[2] < -0.45 || Math.abs(p[0]) > 0.62).map((p, i) => melayang(p, i, tl))} r={0.062} c={BIRU} o={0.5} />
        </group>
      )};
  }
  // beat 1: from the front, drifting along the bench
  const tekan = 0.5 + 0.5 * Math.cos(tl * 6);
  return {cam: L([mix(0.55, 0.1, u), 1.32, mix(3.5, 3.15, u)]), at: L([0.08, 1.02, 0]), fov: 46, dalam: true,
    benda: (
      <group position={O}><Sky /><Pesisir />
        <Bangku L={2} /><BungkusBesar g={0.32 - 0.07 * tekan} /><group position={[0.5, YB, 0.02]} scale={[1, 1 - 0.05 * tekan, 1]}><Topi /></group>
        <Bola at={[...kerubung(44, BUNG, [0.28, 0.36, 0.1], tl), ...kerubung(26, [0.5, YB + 0.07, 0.04], [0.19, 0.1, 0.23], tl, 0.12, 100), ...kerubung(50, [0, YB - 0.03, 0], [1.02, 0.03, 0.25], tl, 0.1, 200)].filter((p) => p[1] > 0.05)} r={0.052} c={BIRU} o={0.72} />
        <Bola at={UDARA.filter((p) => p[2] < 0.6).map((p, i) => melayang(p, i, tl))} r={0.052} c={BIRU} o={0.45} />
      </group>
    )};
};
