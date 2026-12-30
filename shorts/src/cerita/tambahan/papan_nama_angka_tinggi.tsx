import * as THREE from 'three';
import {Box, Many, V3} from '../../kit3d/core';
import {UnitKereta} from '../../kit3d/kereta/armada';
import {PANGGUNG} from '../../kit3d/ruang';
import {Sky} from '../../mekanisme/dunia';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Diri, R, bayu, capai, lukis} from './kardus_keripik_gembung';
import {Pegunungan, RuangGunung} from './ruang_tunggu_pemesan_curiga';
import {mix, pose, sm} from './tikungan_rel_kampung';

// The platform before the mountain station's waiting hall (the ruang_tunggu room, its -z side): the track, the home
// train's last coach off to the left, and across the track the big name board GUNUNG ASRI with its height, +709 M, green
// hills and mist behind it.
// beat 1: before Bayu's face, then the lens swings round to the board; 2: closing on the small figure; 3: over his
// shoulder: his phone's photo of the board PESISIR, +4 M, the +709 M board behind it.

const SIMPAN = new Map<string, THREE.Texture>();
const gambarPapan = (g: CanvasRenderingContext2D, nama: string, tinggi: string) => {
  g.fillStyle = '#fbfbf7'; g.fillRect(0, 0, 1024, 390); g.strokeStyle = '#1f3f6b'; g.lineWidth = 20; g.strokeRect(10, 10, 1004, 370);
  g.fillStyle = '#1f3f6b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 142px sans-serif'; g.fillText(nama, 512, 138, 940); g.font = 'bold 92px sans-serif'; g.fillText(tinggi, 512, 296);
};
const muka = (nama: string, tinggi: string) => { const k = nama + tinggi; if (!SIMPAN.has(k)) SIMPAN.set(k, lukis(1024, 390, (g) => gambarPapan(g, nama, tinggi))); return SIMPAN.get(k)!; };
// a station's name board, w metres wide, its middle at the origin, looking towards +z; kaki: how far its posts go down
export const PAPAN_RASIO = 390 / 1024;
export const PapanNama: React.FC<{nama: string; tinggi: string; w?: number; kaki?: number}> = ({nama, tinggi, w = 4.2, kaki = 3.2}) => (
  <group>
    <mesh position={[0, 0, 0.045]} receiveShadow><planeGeometry args={[w, w * PAPAN_RASIO]} /><meshStandardMaterial map={muka(nama, tinggi)} roughness={0.6} emissive="#ffffff" emissiveMap={muka(nama, tinggi)} emissiveIntensity={0.22} /></mesh>
    <Box p={[0, 0, 0]} s={[w + 0.06, w * PAPAN_RASIO + 0.06, 0.08]} c="#1f3f6b" r={0.5} />
    {[-1, 1].map((k) => <Box key={k} p={[k * w * 0.38, -kaki / 2 + w * 0.12, -0.08]} s={[w * 0.035, kaki + w * 0.24, 0.1]} c="#5b6b7d" m={0.3} />)}
  </group>
);
export const GUNUNG: [string, string] = ['GUNUNG ASRI', '+709 M'], PANTAI: [string, string] = ['PESISIR', '+4 M'];
const PAPAN: V3 = [3.2, 2.1, -15.4], TEKS_Y = PAPAN[1] - (4.2 * PAPAN_RASIO * (296 - 195)) / 390;
const BANTALAN = Array.from({length: 90}, (_, i) => ({p: [-29 + i * 0.65, -1.0, -12.3] as V3}));
const Peron: React.FC<{tl: number}> = ({tl}) => (
  <group position={PANGGUNG}>
    <Sky />
    <Box p={[0, -0.62, -7.0]} s={[60, 1.2, 7]} c="#c9c4b8" r={0.9} /><Box p={[0, -0.005, -9.95]} s={[60, 0.02, 0.32]} c="#f2c21f" shadow={false} />
    <Box p={[0, -1.2, -12.3]} s={[90, 0.24, 3.6]} c="#8a857c" r={1} /><Many at={BANTALAN}><boxGeometry args={[0.26, 0.16, 2.5]} /><meshStandardMaterial color="#a8a49a" roughness={0.9} /></Many>{[-0.53, 0.53].map((z) => <Box key={z} p={[0, -0.88, -12.3 + z]} s={[90, 0.13, 0.07]} c="#8b8f94" m={0.7} r={0.35} />)}
    <group position={[-14.6, -0.82, -12.3]}><UnitKereta nama="k3" /></group>
    <group position={[0, -1.24, -9]}><Pegunungan tl={tl} /></group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.31, 0]}><planeGeometry args={[400, 60]} /><meshStandardMaterial color="#79a350" roughness={1} /></mesh>
    <group position={PAPAN}><PapanNama nama={GUNUNG[0]} tinggi={GUNUNG[1]} /></group>
    {[-9, -5.4, -1.8, 8.2, 11.8].map((x) => <group key={x} position={[x, -0.7, -16.4]}>{[-1.2, 0, 1.2].map((k) => <Box key={k} p={[k, 0, 0]} s={[0.1, 1.2, 0.1]} c="#e8e6dc" />)}{[0.25, -0.2].map((y) => <Box key={y} p={[0, y, 0]} s={[3.6, 0.09, 0.05]} c="#e8e6dc" />)}</group>)}
    {/* the hall's outside wall, round its way out */}
    <Box p={[-2.15, 1.9, -3.62]} s={[6.7, 3.9, 0.08]} c="#f4f1ea" r={0.9} /><Box p={[5.2, 1.9, -3.62]} s={[0.7, 3.9, 0.08]} c="#f4f1ea" r={0.9} /><Box p={[3.0, 3.35, -3.62]} s={[3.8, 1.0, 0.08]} c="#f4f1ea" r={0.9} /><Box p={[0, 3.95, -4.2]} s={[12, 0.14, 1.6]} c="#a8483a" r={0.7} />
  </group>
);
// the photo on the phone: the sea, a palm, the board PESISIR
let FOTO: THREE.Texture | null = null;
const foto = () => (FOTO ??= lukis(1024, 560, (g) => {
  const l = g.createLinearGradient(0, 0, 0, 300); l.addColorStop(0, '#6db6ea'); l.addColorStop(1, '#d9effa'); g.fillStyle = l; g.fillRect(0, 0, 1024, 560);
  g.fillStyle = '#2f8cc4'; g.fillRect(0, 285, 1024, 130); g.fillStyle = 'rgba(255,255,255,0.6)'; for (const y of [318, 350, 386]) g.fillRect((y * 7) % 300, y, 420, 5); g.fillStyle = '#ecd9a6'; g.fillRect(0, 410, 1024, 150);
  g.strokeStyle = '#7a5636'; g.lineWidth = 20; g.beginPath(); g.moveTo(950, 470); g.quadraticCurveTo(930, 250, 965, 90); g.stroke(); g.strokeStyle = '#3f8a3c'; g.lineWidth = 22; for (const a of [-2.7, -2.1, -0.9, -0.3, 0.4, 2.7]) { g.beginPath(); g.moveTo(965, 90); g.quadraticCurveTo(965 + Math.cos(a) * 70, 60 + Math.sin(a) * 70, 965 + Math.cos(a) * 140, 120 + Math.sin(a) * 80); g.stroke(); }
  g.fillStyle = '#5b6b7d'; g.fillRect(190, 330, 26, 200); g.fillRect(700, 330, 26, 200); g.save(); g.translate(60, 95); g.scale(0.78, 0.78); gambarPapan(g, 'PESISIR', '+4 M'); g.restore();
}));

export const papan_nama_angka_tinggi = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'fokus', hero = bayu(s);
  const latar = <><RuangGunung tl={tl} luar={false} /><Peron tl={tl} /></>;
  if (beat === 2) {
    // out over the track towards the board, the small figure coming to fill the picture above the caption
    const k = sm(u * 1.15), jarak = mix(7.6, 3.6, k), fov = mix(56, 46, k), turun = 0.42 * jarak * Math.tan((fov * Math.PI) / 360);  // the figure stays this far over the picture's middle
    return {cam: R([mix(2.7, PAPAN[0], k), mix(1.7, TEKS_Y - 0.1, k), PAPAN[2] + jarak]), at: R([PAPAN[0], TEKS_Y - turun, PAPAN[2]]), fov, dalam: true, benda: latar};
  }
  if (beat === 3) {
    const k = sm(u / 0.4), H: V3 = [3.07, mix(1.15, 1.385, k), -4.85], d: Diri = {hero, at: R([2.72, 0, -4.6]), ry: Math.PI + 0.05};
    const p0 = pose('berdiri', tl, {yaw: -0.12, pitch: 0.06}), p = capai(d, capai(d, p0, -1, R([H[0] + 0.1, H[1] - 0.06, H[2] + 0.03])), 1, R([H[0] - 0.075, H[1] - 0.08, H[2] + 0.03]));
    return {cam: R([mix(3.06, 3.02, u), 1.6, mix(-3.86, -3.96, u)]), at: R([3.08, 1.5, -4.86]), fov: 46, dalam: true,
      benda: (
        <group>{latar}<Badan d={d} p={p} expr={expr} tl={tl} />
          <group position={R(H)} rotation={[-0.12, 0, 0.02 * Math.sin(tl * 3)]}>
            <Box p={[0, 0, -0.006]} s={[0.222, 0.124, 0.01]} c="#1b1d21" m={0.4} r={0.3} />
            <mesh position={[0, 0, 0.0005]}><planeGeometry args={[0.21, 0.115]} /><meshBasicMaterial map={foto()} toneMapped={false} /></mesh>
          </group>
        </group>
      )};
  }
  // beat 1: his face; from the middle of the line the lens swings round to what he sees
  const d: Diri = {hero, at: R([3.0, 0, -4.55]), ry: Math.PI}, henti = sm(u / 0.3), k = sm((u - 0.6) / 0.28), a = k * (Math.PI - 0.02), cam: V3 = [3.0, mix(1.5, 1.62, k), -6.12];
  const p = pose('berdiri', tl, {yaw: mix(0.55, 0, henti), pitch: mix(0.15, -0.05, henti), sh: [[-0.1, 0.12], [-0.1, 0.12]]});
  return {cam: R(cam), at: R([cam[0] + 3 * Math.sin(a), cam[1] + mix(-0.42, -0.4, k), cam[2] + 3 * Math.cos(a)]), fov: mix(44, 48, k), dalam: true,
    benda: <group>{latar}<pointLight position={R([3.5, 1.9, -6.3])} intensity={2.6 * (1 - k)} distance={4} decay={1.4} color="#fff3df" /><Badan d={d} p={p} expr={henti > 0.6 ? expr : 'takut'} tl={tl} /></group>};
};
