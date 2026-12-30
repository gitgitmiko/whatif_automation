import {useMemo} from 'react';
import * as THREE from 'three';
import {Box, Many, V3, rand} from '../../kit3d/core';
import {Bangunan} from '../../kit3d/bangunan';
import {UnitKereta} from '../../kit3d/kereta/armada';
import {Palma, Sky} from '../../mekanisme/dunia';
import {ShotIn, ShotOut} from '../shots';
import {lukis} from './kardus_keripik_gembung';
import {mix, sm} from './tikungan_rel_kampung';

// A model landscape on a table, cut open along its front: the sea on the left, rice fields in the middle, mountains on
// the right, and the railway climbing gently from the beach to the station high up (heights stretched, trains 1:12).
// Local frame: x from the sea (-17) to the mountains (17), y = 0 the sea's level, z = 6 the cut front; the line at z = JZ.
// beat 1: from the side: a dashed line runs from the sea's surface in under the mountain, a post rises from its end to
// the station, "709 M"; 2: beside the train, low, as it climbs from the bridge up through the woods.

const O: V3 = [3000, 0, -3000];
const L = (l: V3): V3 => [O[0] + l[0], O[1] + l[1], O[2] + l[2]];
const JZ = 3.4, XS = 10.6, HS = 6.6, SK = 0.085;
const naikRel = (x: number) => { const k = Math.min(Math.max((x + 8.5) / 18, 0), 1); return 0.55 + (HS - 0.55) * (0.72 * k + 0.28 * sm(k)); };
const riak = (x: number, z: number) => Math.sin(x * 0.9 + z * 0.5) * 0.5 + Math.sin(x * 0.37 - z * 0.83 + 2) * 0.7 + Math.sin(x * 1.7 + z * 1.3) * 0.25;
const jurang = (x: number) => Math.exp(-(((x - 2.6) / 1.15) ** 4));  // the valley under the bridge
const PANTAI_X = -10;
const tanah = (x: number, z: number) => {
  const j = naikRel(x), pantai = PANTAI_X + 0.5 * Math.sin(z * 0.6), laut = sm((pantai + 1.2 - x) / 2.4);
  const belakang = sm((1.9 - z) / 13), bukit = belakang * (17 * sm((x + 5) / 13) + 2.2 * riak(x, z) * sm((x + 5) / 6)), depan = z > 5 ? -(j - 0.5) * 0.75 * sm((z - 5) / 20) + 0.5 * riak(x, z) * sm((z - 6) / 6) * sm((x + 4) / 5) : 0;
  const y = j - 0.14 + bukit + depan - 2.6 * jurang(x) * (1 - 0.55 * belakang);
  return mix(y, -1.3, laut);
};
const HIJAU = ['#8fc04e', '#b4cc55', '#79b048'].map((c) => new THREE.Color(c)), PASIR = new THREE.Color('#ecd9a6'), HUTAN = new THREE.Color('#4f8a3c'), BATU = new THREE.Color('#8b8478'), PUNCAK = new THREE.Color('#a9a398');
const warnaTanah = (x: number, z: number, y: number) => {
  if (y < 0.3 && x < PANTAI_X + 1.8) return PASIR.clone();
  const sawah = HIJAU[Math.abs(Math.floor(x / 1.5) * 2 + Math.floor((z + 60) / 2.1)) % 3], c = sawah.clone().lerp(HUTAN, sm((x + 3.5) / 2));
  return c.lerp(BATU, sm((y - 14) / 4)).lerp(PUNCAK, sm((y - 18) / 4)).offsetHSL(0, 0, (rand(Math.round(x * 7 + z * 13)) - 0.5) * 0.035);
};
const lantai = (x1: number, x2: number, z1: number, z2: number, nx: number, nz: number) => {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = mix(x1, x2, i / nx), z = mix(z1, z2, j / nz), y = tanah(x, z), c = warnaTanah(x, z, y); pos.push(x, y, z); col.push(c.r, c.g, c.b); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const q = g.toNonIndexed(); q.computeVertexNormals(); return q;
};
// the cut faces: earth in layers under the land's edge, down to the table
const ALAS = -5, LAPIS: [number, string][] = [[0, '#6f8f3a'], [0.22, '#6b4a2c'], [1.1, '#8a6038'], [2.6, '#a77a4a'], [5, '#8f7454'], [30, '#7b6a55']];
const irisan = (titik: (k: number) => [number, number], n: number) => {
  const pos: number[] = [], col: number[] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j + 1 < LAPIS.length; j++) {
    const [a, b] = [titik(i / n), titik((i + 1) / n)], y = (p: [number, number], d: number) => Math.max(tanah(...p) - d - (d > 0.3 ? 0.18 * Math.sin(p[0] * 1.3 + d * 2) : 0), ALAS), c = new THREE.Color(LAPIS[j + 1][1]);
    const [p, q, r, t] = [[a[0], y(a, LAPIS[j][0]), a[1]], [b[0], y(b, LAPIS[j][0]), b[1]], [b[0], y(b, LAPIS[j + 1][0]), b[1]], [a[0], y(a, LAPIS[j + 1][0]), a[1]]];
    pos.push(...p, ...t, ...r, ...p, ...r, ...q); for (let k = 0; k < 6; k++) col.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
};
// ------------------------------------------------------------------ the railway on it
const pose = (x: number) => ({y: naikRel(x), a: Math.atan2(naikRel(x + 0.2) - naikRel(x - 0.2), 0.4)});
const Rel: React.FC = () => (
  <group>
    {Array.from({length: 56}, (_, i) => { const x = -16.5 + i * 0.6, {y, a} = pose(x), j = jurang(x) > 0.4; return (
      <group key={i} position={[x, y, JZ]} rotation={[0, 0, a]}>
        <Box p={[0, j ? -0.12 : -0.07, 0]} s={[0.66, j ? 0.2 : 0.13, 0.42]} c={j ? '#b5452f' : '#9a948a'} r={0.9} />
        {[-0.066, 0.066].map((z) => <Box key={z} p={[0, 0.005, z]} s={[0.66, 0.03, 0.018]} c="#5b5f64" m={0.5} />)}{[-0.2, 0, 0.2].map((k) => <Box key={k} p={[k, -0.002, 0]} s={[0.05, 0.012, 0.24]} c="#6d5a48" shadow={false} />)}
      </group>); })}
    {[1.75, 2.6, 3.45].map((x) => { const a = naikRel(x) - 0.2, b = tanah(x, JZ) - 0.3; return <Box key={x} p={[x, (a + b) / 2, JZ]} s={[0.2, a - b, 0.34]} c="#d3cdc0" r={0.9} />; })}
  </group>
);
// the economy train, its nose at x = f
const Kereta: React.FC<{f: number; frame: number}> = ({f, frame}) => {
  let x = f;
  return <>{(['cc203', 'k3', 'k3', 'k3', 'k3'] as const).map((n, i) => { const p = (i ? 20.7 : 14.13) * SK, c = x - p / 2, {y, a} = pose(c); x -= p + 0.06; return <group key={i} position={[c, y + 0.02, JZ]} rotation={[0, 0, a]} scale={SK}><UnitKereta nama={n} spin={(f / SK) / 0.46} frame={frame} i={i} /></group>; })}</>;
};
const POHON = Array.from({length: 900}, (_, i) => ({x: -5 + rand(i) * 22, z: -13 + rand(i + 2000) * 40, s: 0.2 + rand(i + 4000) * 0.2})).filter((q) => Math.abs(q.z - JZ) > 0.75 && rand(q.x * 9 + q.z) < sm((q.x + 5) / 6) && !(q.x > 9 && q.x < 12.8 && q.z > 1.2 && q.z < 5) && tanah(q.x, q.z) < 15);
const Pohon: React.FC<{z: number}> = ({z}) => {
  // close by, the strip the drone flies over stays clear
    const d = useMemo(() => [0, 1].map((k) => POHON.filter((q, i) => i % 2 === k && q.z < z && !(z > 10 && q.x > -1.5 && q.z > JZ && q.z < 7.6)).map((q) => ({p: [q.x, tanah(q.x, q.z) + q.s * 1.5, q.z] as V3, s: [q.s, q.s * 1.9, q.s] as V3}))), [z]);
  return <>{d.map((q, k) => <Many key={k} at={q} shadow><coneGeometry args={[1, 2, 7]} /><meshStandardMaterial color={k ? '#2f6b34' : '#3f7f3a'} roughness={1} flatShading /></Many>)}</>;
};
let LABEL: THREE.Texture | null = null;
const label = () => (LABEL ??= lukis(512, 192, (g) => { g.fillStyle = '#ffd21f'; g.beginPath(); g.roundRect(6, 6, 500, 180, 44); g.fill(); g.fillStyle = '#17202c'; g.font = 'bold 132px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('709 M', 256, 102, 470); }));
let KAYU: THREE.Texture | null = null;
const kayu = () => { if (!KAYU) { KAYU = lukis(512, 512, (g) => { for (let i = 0; i < 6; i++) { g.fillStyle = ['#a97a4d', '#b58556', '#a07247'][i % 3]; g.fillRect(0, i * 86, 512, 86); g.fillStyle = 'rgba(60,35,15,0.5)'; g.fillRect(0, i * 86, 512, 3); for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(80,48,20,0.16)'; g.fillRect(rand(i * 9 + k) * 300, i * 86 + 8 + rand(i + k * 3) * 70, 120 + rand(k) * 200, 2.5); } } }); KAYU.wrapS = KAYU.wrapT = THREE.RepeatWrapping; KAYU.repeat.set(9, 9); } return KAYU; };

// luas: the land goes on past the model's edges (seen from close by) instead of standing on its table
const Lanskap: React.FC<{luas: boolean}> = ({luas}) => {
  const g = useMemo(() => ({atas: luas ? lantai(-24, 40, -34, 46, 150, 130) : lantai(-17, 17, -15, 6, 136, 70), sisi: luas ? [] : [irisan((k) => [mix(-17, 17, k), 6], 110), irisan((k) => [17, mix(6, -15, k)], 50), irisan((k) => [-17, mix(-15, 6, k)], 20)]}), [luas]);
  return (
    <group>
      <mesh geometry={g.atas} receiveShadow castShadow><meshStandardMaterial vertexColors roughness={0.95} /></mesh>
      {g.sisi.map((q, i) => <mesh key={i} geometry={q}><meshStandardMaterial vertexColors roughness={0.95} side={THREE.DoubleSide} /></mesh>)}
      {luas ? <><mesh rotation={[-Math.PI / 2, 0, 0]} position={[-405, 0, 0]}><planeGeometry args={[792, 1200]} /><meshStandardMaterial color="#2f8cc4" roughness={0.3} emissive="#1b6ba0" emissiveIntensity={0.3} /></mesh></>
        : <><Box p={[-13.2, -0.75, -4.52]} s={[7.55, 1.5, 21]} c="#3a9ad2" r={0.2} e="#1b6ba0" ei={0.35} shadow={false} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, ALAS, 0]} receiveShadow><planeGeometry args={[260, 260]} /><meshStandardMaterial map={kayu()} roughness={0.75} /></mesh></>}
      <Rel /><Pohon z={luas ? 40 : 5.7} />
      {/* the station up there, a hamlet in the fields, palms on the beach */}
      <Box p={[XS, HS - 0.06, JZ - 0.62]} s={[3.2, 0.16, 0.7]} c="#d9d4c6" r={0.9} />
      <group position={[XS, HS + 0.02, JZ - 1.25]} scale={0.16}><Bangunan jenis="tembokan" c="#f4f1ea" /></group>
      {[[-6.2, 0.8], [-4.6, -1.2], [-3.2, 0.9]].map(([x, z], i) => <group key={i} position={[x, tanah(x, z), z]} rotation={[0, i * 0.5 - 0.4, 0]} scale={0.12}><Bangunan jenis={i % 2 ? 'kampung' : 'tembokan'} c={['#f4ddc0', '#a9c8dc', '#f3e59a'][i]} /></group>)}
      {[[-9.2, 1.6], [-8.8, 5.1], [-9.4, -1.5], [-9.0, -4.4]].map(([x, z], i) => <group key={i} position={[x, tanah(x, z), z]} rotation={[0, i * 1.7, 0.08]}><Palma s={0.24} /></group>)}
    </group>
  );
};

export const kereta_laut_ke_gunung = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  if (beat === 2) {
    // from the side at the train's own height, so the line rises to the right, the way it goes
    const f = mix(3.6, 8.6, u), y = naikRel(f - 1.2), x = f - 0.5;
    return {cam: L([x, naikRel(x) + 0.4, JZ + 4.1]), at: L([f - 1.2, y + 0.75, JZ]), fov: 58, dalam: true,
      benda: <group position={O}><Sky /><Lanskap luas /><Kereta f={f} frame={frame} /></group>};
  }
  const a = sm(u / 0.38), b = sm((u - 0.36) / 0.24), c = sm((u - 0.5) / 0.14), x1 = PANTAI_X - 1.2, n = 24, ZL = 6.12;
  return {cam: L([mix(-2.2, 0.4, u), 11.5, mix(65, 60, u)]), at: L([-0.5, 6.2, 0]), fov: 47, dalam: true,
    benda: (
      <group position={O}><Sky /><Lanskap luas={false} /><Kereta f={mix(-8, -4.5, u)} frame={frame} />
        {Array.from({length: n}, (_, i) => i / n < a ? <Box key={i} p={[mix(x1, XS, (i + 0.5) / n), 0, ZL]} s={[((XS - x1) / n) * 0.6, 0.24, 0.1]} c="#ffffff" e="#ffffff" ei={0.9} shadow={false} /> : null)}
        {b > 0 && <><Box p={[XS, (HS * b) / 2, ZL]} s={[0.3, HS * b, 0.1]} c="#ffd21f" e="#ffd21f" ei={0.9} shadow={false} /><mesh position={[XS, HS * b + 0.1, ZL]}><coneGeometry args={[0.5, 0.9, 4]} /><meshBasicMaterial color="#ffd21f" toneMapped={false} /></mesh></>}
        {c > 0 && <mesh position={[XS - 5.2, -2.5, ZL + 0.2]} scale={c}><planeGeometry args={[10.4, 3.9]} /><meshBasicMaterial map={label()} transparent toneMapped={false} /></mesh>}
      </group>
    )};
};
