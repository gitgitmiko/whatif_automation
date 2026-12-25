import {Box, Many, V3, rand} from '../core';
import {BANGUNAN, BanyakBangunan, JenisBangunan, Letak} from '../bangunan';
import {UnitKereta} from '../kereta/armada';
import {Sky} from '../../mekanisme/dunia';

// What is seen through a room's windows. jalan: a coach under way, its x axis the line, the land passing at the metres
// travelled; halaman: a quiet yard with neighbours' houses. y = 0 is the room's floor; the ground lies `turun` below it.
const P = 240;  // the land repeats after so many metres
const rumah = (jenis: JenisBangunan, sisi: 1 | -1, geser: number, n: number): Letak[] => Array.from({length: n * 3}, (_, i) => { const k = i % n, r = Math.floor(i / n) - 1; return {p: [r * P + ((k + 0.5) * P) / n + geser + rand(k * 7 + geser) * 9, 0, sisi * (24 + rand(k * 3 + geser) * 16)] as V3, ry: sisi > 0 ? Math.PI : 0, c: BANGUNAN[jenis].warna[k % BANGUNAN[jenis].warna.length]}; });
const DERET: {jenis: JenisBangunan; di: Letak[]}[] = [{jenis: 'tembokan', di: [...rumah('tembokan', 1, 0, 5), ...rumah('tembokan', -1, 13, 4)]}, {jenis: 'kampung', di: [...rumah('kampung', 1, 24, 4), ...rumah('kampung', -1, 31, 3)]}, {jenis: 'tingkat', di: [...rumah('tingkat', 1, 44, 2), ...rumah('tingkat', -1, 60, 3)]}];
const TAJUK = Array.from({length: 3 * 44}, (_, i) => { const k = i % 44, r = Math.floor(i / 44) - 1, s = 1.6 + rand(k) * 1.8, sisi = k % 2 ? 1 : -1; return {p: [r * P + rand(k + 90) * P, 2.2 + s * 0.8, sisi * (13 + rand(k + 40) * 60)] as V3, s: [s * 1.2, s, s * 1.2] as V3}; });
const BATANG = TAJUK.map((q) => ({p: [q.p[0], q.p[1] / 2, q.p[2]] as V3, s: [1, q.p[1], 1] as V3}));
const TIANG = Array.from({length: 18}, (_, i) => ({p: [-360 + i * 40, 3.5, i % 2 ? 4.6 : -8.4] as V3}));
const SAWAH = Array.from({length: 27}, (_, i) => ({p: [-360 + (i % 9) * 80, 0.02, (i < 9 ? 1 : -1) * (i < 18 ? 88 : 150)] as V3, s: [72, 1, 50] as V3}));
const BUKIT = Array.from({length: 12}, (_, i) => ({p: [-700 + (i % 6) * 280 + rand(i) * 90, -12, (i < 6 ? 1 : -1) * (430 + rand(i + 5) * 120)] as V3, s: [190 + rand(i + 2) * 90, 48 + rand(i + 8) * 46, 60] as V3}));
export const Jalan: React.FC<{jalan: number; turun?: number}> = ({jalan, turun = 1.3}) => (
  <group position={[0, -turun, 0]}>
    <Sky />
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow><planeGeometry args={[1900, 1900]} /><meshStandardMaterial color="#6f9a45" roughness={1} /></mesh>
    {BUKIT.map((b, i) => <mesh key={i} position={b.p} scale={b.s}><sphereGeometry args={[1, 20, 10]} /><meshStandardMaterial color={i % 2 ? '#7fa58a' : '#8fb39a'} roughness={1} /></mesh>)}
    <group position={[-(jalan % P), 0, 0]}>
      <Many at={SAWAH}><boxGeometry args={[1, 0.03, 1]} /><meshStandardMaterial color="#8fb84f" roughness={0.9} /></Many>
      <Many at={TIANG}><cylinderGeometry args={[0.1, 0.13, 7, 8]} /><meshStandardMaterial color="#8f979c" roughness={0.6} /></Many>
      <Many at={BATANG}><cylinderGeometry args={[0.13, 0.2, 1, 6]} /><meshStandardMaterial color="#5f4630" roughness={1} /></Many>
      <Many at={TAJUK} shadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#4a7a35" roughness={1} flatShading /></Many>
      {DERET.map((d) => <BanyakBangunan key={d.jenis} {...d} />)}
    </group>
  </group>
);
const TETANGGA: {jenis: JenisBangunan; di: Letak[]}[] = [
  {jenis: 'tembokan', di: [{p: [-9, 0, 15], ry: Math.PI, c: '#f4ddc0'}, {p: [14, 0, -13], ry: -0.1, c: '#cfe3d6'}, {p: [-15, 0, -4], ry: Math.PI / 2, c: '#f0d4cf'}]}, {jenis: 'kampung', di: [{p: [1, 0, 17], ry: Math.PI, c: '#a9c8dc'}, {p: [15, 0, 3], ry: -Math.PI / 2, c: '#d9cfb8'}]}, {jenis: 'tingkat', di: [{p: [11, 0, 17], ry: Math.PI, c: '#f3e59a'}, {p: [-3, 0, -16], ry: 0, c: '#cfdeea'}]},
];
const POHON = [[-4.5, 9], [6.5, 9.5], [-8.5, 5], [9, -6], [-7, -9], [3, -10], [18, 12], [-19, 14]].map(([x, z], i) => ({p: [x, 3.2, z] as V3, s: [1.7 + rand(i) * 0.6, 1.5 + rand(i + 3) * 0.5, 1.7 + rand(i + 5) * 0.6] as V3}));
const BATANG_POHON = POHON.map((q) => ({p: [q.p[0], 1.2, q.p[2]] as V3}));
// the same yard in front of a station: nothing behind it, the platform is there
const DEPAN = <T extends {p: V3}>(q: T[]) => q.filter((x) => x.p[2] > 0), POHON_D = DEPAN(POHON), BATANG_D = DEPAN(BATANG_POHON), TETANGGA_D = TETANGGA.map((d) => ({...d, di: DEPAN(d.di)}));
export const Halaman: React.FC<{turun?: number; depan?: boolean}> = ({turun = 0.3, depan = false}) => (
  <group position={[0, -turun, 0]}>
    <Sky />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[1900, 1900]} /><meshStandardMaterial color="#7a9a50" roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 10.5]} receiveShadow><planeGeometry args={[120, 3.4]} /><meshStandardMaterial color="#8d8a84" roughness={1} /></mesh>
    <Many at={depan ? POHON_D : POHON} shadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#4a7a35" roughness={1} flatShading /></Many>
    <Many at={depan ? BATANG_D : BATANG_POHON}><cylinderGeometry args={[0.13, 0.2, 2.4, 6]} /><meshStandardMaterial color="#5f4630" roughness={1} /></Many>
    {(depan ? TETANGGA_D : TETANGGA).map((d) => <BanyakBangunan key={d.jenis} {...d} />)}
  </group>
);
// behind the ticket gates (z below -3.5): platform 1 with its roof, the track, a train standing at it
const TIANG_PERON = Array.from({length: 9}, (_, i) => ({p: [-32 + i * 8, 1.9, -8.6] as V3}));
const BANTALAN = Array.from({length: 120}, (_, i) => ({p: [-39 + i * 0.65, -1.0, -12.3] as V3}));
export const Peron: React.FC = () => (
  <group>
    <Box p={[0, -0.62, -7.0]} s={[80, 1.2, 7]} c="#c9c4b8" r={0.9} /><Box p={[0, -0.005, -9.95]} s={[80, 0.02, 0.32]} c="#f2c21f" shadow={false} /><Box p={[0, 3.95, -7.6]} s={[80, 0.14, 7.6]} c="#a8483a" r={0.7} /><Box p={[0, 3.86, -7.6]} s={[80, 0.05, 7.4]} c="#f1efe8" r={0.8} />
    <Many at={TIANG_PERON}><boxGeometry args={[0.24, 3.9, 0.24]} /><meshStandardMaterial color="#2f5d8a" roughness={0.5} metalness={0.3} /></Many>
    <Box p={[0, -1.2, -12.3]} s={[80, 0.24, 3.6]} c="#8a857c" r={1} /><Many at={BANTALAN}><boxGeometry args={[0.26, 0.16, 2.5]} /><meshStandardMaterial color="#a8a49a" roughness={0.9} /></Many>{[-0.53, 0.53].map((z) => <Box key={z} p={[0, -0.88, -12.3 + z]} s={[80, 0.13, 0.07]} c="#8b8f94" m={0.7} r={0.35} />)}
    {[-10.4, 10.4].map((x) => <group key={x} position={[x, -0.82, -12.3]}><UnitKereta nama="k3" /></group>)}
    {[-6, 6].map((x) => <Box key={x} p={[x, 0.45, -6.4]} s={[2, 0.08, 0.4]} c="#8a5a32" />)}
  </group>
);
