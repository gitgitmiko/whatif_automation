import * as THREE from 'three';
import {Box, Many, V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Api, Bara, Kepul, Langit, Panggung, TEKS, Tumpukan, YR, ZF, adegan, apiTumpukan, kolom, sekali} from './ember_padamkan_sampah';
import {Cahaya} from './kereta_menuju_asap';
import {lukis} from './kardus_keripik_gembung';
import {cl, mix, mixV, sm} from './tikungan_rel_kampung';

// What the fire does under the ground.
// beat 1: a slice of earth cut like cake, a small fire on top; the lens sinks to the orange signal cable, lights running
// through it, the heat creeping down in red until the lights die; 2: the sign on the fence, the clean track behind it.

const TEBAL = 3.4, LEBAR = 22, YK = -1.35;  // the slab's depth and length; the cable's height on the cut face, z = 0
const tanahIris = () => sekali('iris', () => lukis(2048, 320, (g) => {
  const q = g.createLinearGradient(0, 0, 0, 320); q.addColorStop(0, '#5f3d22'); q.addColorStop(0.13, '#7a4f2c'); q.addColorStop(0.5, '#a06c3c'); q.addColorStop(1, '#b98350'); g.fillStyle = q; g.fillRect(0, 0, 2048, 320);
  for (const [y, c] of [[46, 'rgba(70,42,20,0.5)'], [170, 'rgba(120,76,40,0.55)'], [250, 'rgba(205,160,104,0.4)']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= 2048; x += 24) g.lineTo(x, y + 7 * Math.sin(x * 0.013 + y) + 4 * Math.sin(x * 0.041)); g.lineTo(2048, y + 34); g.lineTo(0, y + 34); g.fill(); }
  for (let i = 0; i < 5200; i++) { g.fillStyle = i % 2 ? 'rgba(60,36,16,0.35)' : 'rgba(230,186,128,0.3)'; g.fillRect(rand(i) * 2048, rand(i + 6000) * 320, 1.5 + rand(i + 9) * 2, 1.5); }
  for (let i = 0; i < 150; i++) { const x = rand(i + 11) * 2048, y = 60 + rand(i + 22) * 250, r = 3 + rand(i + 33) * 9, v = 150 + rand(i + 44) * 60; g.fillStyle = 'rgba(50,30,14,0.4)'; g.beginPath(); g.ellipse(x + 1.5, y + 2, r, r * 0.7, rand(i) * 3, 0, 7); g.fill(); g.fillStyle = `rgb(${v},${v - 14},${v - 34})`; g.beginPath(); g.ellipse(x, y, r, r * 0.7, rand(i) * 3, 0, 7); g.fill(); }
}));
const panasTeks = () => sekali('panas', () => lukis(256, 256, (g) => { const q = g.createRadialGradient(128, 0, 0, 128, 0, 250); q.addColorStop(0, 'rgba(255,90,20,0.95)'); q.addColorStop(0.4, 'rgba(255,50,20,0.78)'); q.addColorStop(0.75, 'rgba(235,40,25,0.4)'); q.addColorStop(1, 'rgba(230,40,30,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); }));
const RUMPUT = Array.from({length: 620}, (_, i) => ({p: [(rand(i) - 0.5) * LEBAR, 0.05, -0.04 - rand(i + 700) ** 1.6 * 1.9] as V3, s: [1, 0.6 + rand(i + 3) * 0.9, 1] as V3, ry: rand(i + 5) * 3})).filter(({p}) => Math.hypot(p[0], p[2] + 0.85) > 0.85);
const Irisan: React.FC = () => (
  <group>
    <mesh position={[0, -TEBAL / 2, 0]}><planeGeometry args={[LEBAR, TEBAL]} /><meshStandardMaterial map={tanahIris()} roughness={1} /></mesh><Box p={[0, -TEBAL / 2, -3.05]} s={[LEBAR, TEBAL - 0.01, 6]} c="#8a5a32" r={1} />
    <Box p={[0, 0.02, -3]} s={[LEBAR, 0.1, 6.04]} c="#7f9a3c" r={1} /><Box p={[0, -0.05, 0.005]} s={[LEBAR, 0.06, 0.04]} c="#5d7a2c" r={1} />
    <Many at={RUMPUT} shadow><coneGeometry args={[0.014, 0.2, 4]} /><meshStandardMaterial color="#9fb84a" roughness={1} /></Many>
    <Box p={[0, 0.17, -3.3]} s={[LEBAR, 0.26, 3]} c="#a39b8f" r={1} /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.305, -3.3]}><planeGeometry args={[LEBAR, 3]} /><meshStandardMaterial map={TEKS().ballast} roughness={1} /></mesh>
    <Many at={Array.from({length: 34}, (_, i) => ({p: [-10.7 + i * 0.65, 0.36, -3.3] as V3}))}><boxGeometry args={[0.24, 0.14, 2.4]} /><meshStandardMaterial color="#b0a696" roughness={1} /></Many>
    {[-2.55, -4.05].map((z) => <group key={z}><Box p={[0, 0.5, z]} s={[LEBAR, 0.14, 0.04]} c="#7d5a44" /><Box p={[0, 0.58, z]} s={[LEBAR, 0.045, 0.085]} c="#e9e6e0" m={0.5} r={0.3} /></group>)}
  </group>
);
const papan = () => sekali('papan-larangan', () => lukis(768, 832, (g) => {
  g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 768, 832); g.strokeStyle = '#d8231f'; g.lineWidth = 30; g.strokeRect(24, 24, 720, 784);
  const api = (k: number, c: string) => { g.save(); g.translate(384, 420); g.scale(k, k); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-130, 0, -135, -130, -70, -190); g.bezierCurveTo(-62, -150, -40, -140, -28, -150); g.bezierCurveTo(-52, -230, 0, -280, 22, -320); g.bezierCurveTo(28, -240, 128, -180, 112, -84); g.bezierCurveTo(104, -24, 60, 0, 0, 0); g.fill(); g.restore(); };
  api(1, '#ff6a14'); api(0.66, '#ffb020'); api(0.36, '#fff0a0');
  g.fillStyle = '#6a4426'; g.beginPath(); g.ellipse(384, 424, 128, 20, 0, 0, 7); g.fill();
  g.strokeStyle = '#d8231f'; g.lineWidth = 36; g.beginPath(); g.arc(384, 272, 196, 0, 7); g.stroke(); g.beginPath(); g.moveTo(246, 134); g.lineTo(522, 410); g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d8231f'; g.fillRect(40, 548, 688, 118); g.fillStyle = '#ffffff'; g.font = '900 104px Montserrat, sans-serif'; g.fillText('DILARANG', 384, 612, 640);
  g.fillStyle = '#16181c'; g.font = '900 78px Montserrat, sans-serif'; g.fillText('BAKAR SAMPAH', 384, 732, 650);
}));

export const kabel_di_bawah_tanah = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    const x = -3, y = 1.98;
    return adegan([x + 0.75 - 0.5 * u, 1.66 + 0.06 * u, 6.1 + 1.25 * u], [x + 0.03, 1.74, ZF], 42, (
      <>
        <Panggung tl={tl} tumpukan={false} kosong={[[-12, 6, 8, 13.6]]} />
        {[-0.5, 0.5].map((k) => <Box key={k} p={[x + k, 1.3, ZF + 0.03]} s={[0.07, 2.6, 0.07]} c="#d9dcdd" m={0.3} />)}<Box p={[x, y, ZF - 0.03]} s={[1.32, 1.42, 0.05]} c="#b9bfc2" m={0.3} />
        <mesh position={[x, y, ZF - 0.058]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.28, 1.386]} /><meshBasicMaterial map={papan()} color="#f4ecdf" toneMapped={false} /></mesh>
      </>
    ));
  }
  const turun = sm((u - 0.08) / 0.36), panas = sm((u - 0.3) / 0.34), mati = u > 0.66, kedip = u > 0.54 && !mati ? (Math.floor(tl * 14) % 2 ? 1 : 0.15) : mati ? 0 : 1, S: V3 = [0, 0.06, -0.85];
  const titik = Array.from({length: 22}, (_, i) => -11 + ((i + tl * 1.9) % 22)).map((x) => ({x, n: x > -0.55 ? (Math.abs(x) < 0.55 && u > 0.54 ? 0 : kedip) : 1})).filter((q) => q.n > 0.05);
  return adegan(mixV([0.75, 0.85, 3.3], [0.35 - 0.3 * u, -0.72, 4.5], turun), mixV([0, 0.48, -0.85], [0, -0.82, 0], turun), 48, (
    <>
      <Langit /><Irisan /><Tumpukan p={S} s={0.85} /><Api di={apiTumpukan([S[0], S[1] - 0.03, S[2]], 0.95, 9)} tl={tl} cahaya={[S[0], 0.9, S[2] + 0.3]} /><Bara p={S} tl={tl} /><Kepul b={kolom([S[0], 0.6, S[2]], tl, {n: 16, h: 2.6, r: 0.26, o: 0.4})} />
      {/* the heat, sinking from the fire to the cable */}
      <group position={[0, 0.02, 0.014]} scale={[mix(0.7, 1.25, panas), Math.max(mix(0.12, 1.95, panas), 0.01), 1]}><mesh position={[0, -0.5, 0]}><planeGeometry args={[2, 1]} /><meshBasicMaterial map={panasTeks()} transparent opacity={0.82 + 0.12 * Math.sin(tl * 7)} depthWrite={false} toneMapped={false} /></mesh></group>
      {[0, 1, 2].map((i) => { const k = (tl * 0.8 + i / 3) % 1; return <mesh key={i} position={[0, -0.15 - k * 1.1 * panas, 0.03]}><torusGeometry args={[0.35 + 0.35 * k, 0.022, 8, 30, Math.PI]} /><meshBasicMaterial color="#ffd08a" transparent opacity={0.6 * panas * (1 - k)} toneMapped={false} depthWrite={false} /></mesh>; })}
      {/* the cable in its trench: whole on the left, scorched in the heat, dead beyond it */}
      <mesh position={[0, YK, 0.012]}><planeGeometry args={[LEBAR, 0.42]} /><meshStandardMaterial color="#d9bd86" roughness={1} /></mesh>
      <mesh position={[0, YK, 0.05]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.1, 0.1, LEBAR, 24]} /><meshStandardMaterial color="#ff8a1c" emissive="#ff6a00" emissiveIntensity={0.18} roughness={0.4} /></mesh>
      {panas > 0.5 && <mesh position={[0, YK, 0.05]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.106, 0.106, 1.15 * sm((panas - 0.5) / 0.5), 24]} /><meshStandardMaterial color="#2a1510" emissive="#ff2a10" emissiveIntensity={0.55 + 0.3 * Math.sin(tl * 12)} roughness={0.9} /></mesh>}
      {titik.map((q, i) => <group key={i}><Cahaya p={[q.x, YK, 0.2]} s={0.62} o={q.n} c="#dff6ff" /><mesh position={[q.x, YK, 0.13]}><sphereGeometry args={[0.055, 16, 12]} /><meshBasicMaterial color="#ffffff" transparent opacity={q.n} toneMapped={false} /></mesh></group>)}
      {u > 0.54 && <><Cahaya p={[0.1, YK + 0.05, 0.3]} s={0.9 * (Math.floor(tl * 18) % 3 ? 1 : 0.3) * (1 - cl((u - 0.7) / 0.2))} c="#fff2b0" /><Kepul c="#5a5450" b={kolom([0, YK + 0.05, 0.16], tl, {n: 9, h: 0.8, r: 0.1, o: 0.7, c: [0.1, 0.1]})} /></>}
      <Box p={[0, -TEBAL - 0.1 - YR * 0, -3]} s={[LEBAR, 0.1, 6]} c="#6a4426" />
    </>
  ));
};
