import * as THREE from 'three';
import {Many, V3, rand} from '../../kit3d/core';
import {PANGGUNG, Ruang} from '../../kit3d/ruang';
import {NamaPemeran} from '../../kit3d/tokoh/pemeran';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Bungkus, Diri, Kardus, R, WARNA, bayu, capai, kepalaDi, lukis, wati} from './kardus_keripik_gembung';
import {mix, pose, sm} from './tikungan_rel_kampung';

// The waiting hall of the mountain station GUNUNG ASRI (the ruang_tunggu room, green hills and mist round it). Bayu's box
// stands on the last seat of the front row; Bu Wati, who ordered the crisps, bends over it from behind the seats, Bayu
// beside the row's end. Exported for the story's other shots in this hall.
// beat 1: wide from the ticket windows; 2: over Bayu's shoulder at Bu Wati's face, a swollen bag shaken in her hand.

// green hills in three rows and mist between them, going off towards -z (turn it for the other side); y = 0 the ground
const BARIS = [{z: -46, h: 15, r: 24, n: 9, c: ['#5f9a45', '#6faa4c']}, {z: -92, h: 36, r: 42, n: 9, c: ['#6b9f63', '#7bac70']}, {z: -180, h: 74, r: 84, n: 8, c: ['#86aeb0', '#93b8bb']}];
const HIJAU = Array.from({length: 46}, (_, i) => { const s = 1.6 + rand(i + 5) * 1.6; return {x: (rand(i) - 0.5) * 96, z: -20 - rand(i + 50) * 16, s}; });
let KABUT: THREE.Texture | null = null;
const kabut = () => (KABUT ??= lukis(256, 128, (g) => { for (let i = 0; i < 14; i++) { const x = rand(i) * 256, y = 50 + rand(i + 3) * 30, r = 34 + rand(i + 8) * 26; for (const k of [-256, 0, 256]) { const l = g.createRadialGradient(x + k, y, 2, x + k, y, r); l.addColorStop(0, 'rgba(255,255,255,0.42)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, 256, 128); } } }));
export const Pegunungan: React.FC<{tl?: number}> = ({tl = 0}) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, -200]}><planeGeometry args={[900, 372]} /><meshStandardMaterial color="#6f9f48" roughness={1} /></mesh>
    {BARIS.map((b, j) => [0, 1].map((k) => (
      <Many key={`${j}${k}`} at={Array.from({length: b.n}, (_, i) => ({p: [(i - (b.n - 1) / 2) * b.r * 1.15 + (rand(i + j * 9) - 0.5) * b.r * 0.5, -b.h * 0.12, b.z - rand(i + j * 5) * b.r * 0.4] as V3, s: [b.r, b.h * (0.7 + rand(i * 3 + j) * 0.55), b.r * 0.7] as V3})).filter((_, i) => i % 2 === k)}>
        <sphereGeometry args={[1, 26, 14]} /><meshStandardMaterial color={b.c[k]} roughness={1} flatShading /></Many>)))}
    <Many at={HIJAU.map((q) => ({p: [q.x, 1.4 + q.s, q.z] as V3, s: [q.s * 0.95, q.s * 1.35, q.s * 0.95] as V3}))} shadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#3f7434" roughness={1} flatShading /></Many>
    <Many at={HIJAU.map((q) => ({p: [q.x, 0.8, q.z] as V3}))}><cylinderGeometry args={[0.14, 0.2, 1.6, 6]} /><meshStandardMaterial color="#5f4630" roughness={1} /></Many>
    {[[-40, 7, 110, 9], [-76, 15, 190, 16], [-150, 30, 380, 34]].map(([z, y, w, h], i) => <mesh key={z} position={[Math.sin(tl * 0.3 + i) * 2 + (i - 1) * 9, y, z]}><planeGeometry args={[w * 1.5, h]} /><meshBasicMaterial map={kabut()} transparent depthWrite={false} fog={false} /></mesh>)}
  </group>
);
let SELAMAT: THREE.Texture | null = null;
const selamat = () => (SELAMAT ??= lukis(1024, 76, (g) => { g.fillStyle = '#1f3f6b'; g.fillRect(0, 0, 1024, 76); g.fillStyle = '#ffffff'; g.font = 'bold 44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SELAMAT DATANG DI STASIUN GUNUNG ASRI', 512, 41, 980); }));
// the hall, in the room's own place (R); isi: extras on its named seats; children: world coordinates
export const RuangGunung: React.FC<{tl: number; isi?: Record<string, NamaPemeran>; luar?: boolean; children?: React.ReactNode}> = ({tl, isi = {}, luar = true, children}) => (
  <group>
    <Ruang jenis="ruang_tunggu" frame={Math.round(tl * 30)} isi={isi} luar={luar} />
    <group position={PANGGUNG}>
      <mesh position={[0.35, 3.05, 3.4]} rotation={[0, Math.PI, 0]}><planeGeometry args={[6.6, 0.49]} /><meshStandardMaterial map={selamat()} roughness={0.6} /></mesh>
      <group position={[0, -0.32, 0]} rotation={[0, Math.PI, 0]}><Pegunungan tl={tl} /></group>
    </group>
    {children}
  </group>
);
export const KURSI_KARDUS: V3 = [-0.06, 0.457, -0.93];  // the box on the front row's last seat
export const BAYU_P: V3 = [0.74, 0, -0.72], WATI_P: V3 = [-0.36, 0, -0.22];
// turned so its first flap hangs over the seat's front, towards the ticket windows
export const KardusKursi: React.FC<{g?: number; kecuali?: number[]}> = ({g = 1, kecuali}) => <group position={R(KURSI_KARDUS)} rotation={[0, Math.PI, 0]}><Kardus g={g} tutup={1.9} muka={2.75} kecuali={kecuali} /></group>;

export const ruang_tunggu_pemesan_curiga = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, o = s.opsi, exB = o.expr_kiri ?? 'takut', exW = o.expr_kanan ?? 'fokus';
  if (beat === 2) {
    // over Bayu's shoulder: she shakes the bag beside her face and complains
    const dB: Diri = {hero: bayu(s), at: R(BAYU_P), ry: Math.atan2(-1.04, 0.42)}, dW: Diri = {hero: wati(s), at: R([-0.3, 0, -0.3]), ry: 2.09};
    const goyang = Math.sin(tl * 21), B: V3 = [-0.12 + 0.012 * goyang, 1.34 + 0.018 * goyang, -0.63];
    const p0 = pose('berdiri', tl, {lean: 0.06, pitch: 0.02 + 0.03 * Math.sin(tl * 7), yaw: 0.04}), p1 = capai(dW, p0, 1, R([B[0] - 0.02, B[1] - 0.1, B[2] + 0.02]));
    const p = {...p1, sh: [p1.sh[0], [0.15, 0.55] as [number, number]] as typeof p1.sh, el: [p1.el[0], -1.7] as [number, number]};
    const h = kepalaDi(dW, p);
    return {cam: R([1.2 - 0.1 * u, 1.6, -1.47]), at: [h[0] - 0.02, h[1] - 0.06, h[2] - 0.02], fov: 38, dalam: true,
      benda: (
        <RuangGunung tl={tl} isi={{kursi10: 'bapak_kampung'}}>
          <Badan d={dB} p={pose('berdiri', tl, {pitch: 0.05})} expr={exB} tl={tl} /><Badan d={dW} p={p} expr={exW} tl={tl} />
          <group position={R(B)} rotation={[0.08 * goyang, 2.0, 0.16 * goyang]}><Bungkus g={1} c={WARNA[3]} /></group>
          <KardusKursi kecuali={[13]} />
        </RuangGunung>
      )};
  }
  // beat 1: wide, drifting in; she bends over the box and narrows her eyes, he stands stiff
  const k = sm(u / 0.45), dB: Diri = {hero: bayu(s), at: R(BAYU_P), ry: Math.PI + 0.1}, dW: Diri = {hero: wati(s), at: R(WATI_P), ry: Math.PI - 0.25};
  const pW0 = pose('berdiri', tl, {lean: mix(0.12, 0.52, k), pitch: mix(0, 0.02, k), yaw: mix(0, -0.1, k)});
  const pW = capai(dW, capai(dW, pW0, -1, R([0.1, 0.99, -0.62])), 1, R([-0.5, 0.99, -0.62]));
  const pB = pose('berdiri', tl, {sh: [[-0.5, -0.12], [-0.5, -0.12]], el: [-1.25, -1.25], yaw: 0.5 + 0.05 * Math.sin(tl * 5), pitch: 0.08});
  return {cam: R([mix(1.02, 0.82, u), 1.68, mix(-3.36, -3.1, u)]), at: R([0.14, 0.94, -0.75]), fov: 57, dalam: true,
    benda: (
      <RuangGunung tl={tl} isi={{kursi5: 'nenek', kursi13: 'pekerja_kantoran', kursi11: 'petani'}}>
        <Badan d={dB} p={pB} expr={exB} tl={tl} /><Badan d={dW} p={pW} expr={k > 0.5 ? exW : 'biasa'} tl={tl} />
        <KardusKursi />
      </RuangGunung>
    )};
};
