import * as THREE from 'three';
import {V3, rand} from '../../kit3d/core';
import {Pipa} from '../../kit3d/kendaraan/bodi';
import {ShotIn, ShotOut} from '../shots';
import {Inst, Kepul, KeretaTangki, LOK, M, Panggung, YR, ZR, adegan, daunGeo, gumpalan, sekali} from './ember_padamkan_sampah';
import {Cahaya} from './kereta_menuju_asap';
import {lukis} from './kardus_keripik_gembung';
import {mix, mixV, sm} from './tikungan_rel_kampung';

// Why smoke stops a train: the driver's line of sight, a cone of soft yellow light from the cab, ends in the smoke; then
// the lens slides past the smoke to the fallen branch on the rails that it was hiding.

const X = 178;  // a stretch of plain line far from the school
const kerucutTeks = () => sekali('kerucut', () => lukis(16, 256, (g) => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, 'rgba(255,214,60,0.95)'); q.addColorStop(0.5, 'rgba(255,214,60,0.62)'); q.addColorStop(1, 'rgba(255,222,90,0.42)'); g.fillStyle = q; g.fillRect(0, 0, 16, 256); }));
// a cone of light from a (its tip) to b, r wide there
const Pandangan: React.FC<{a: V3; b: V3; r: number; o: number}> = ({a, b, r, o}) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
  return <group position={mixV(a, b, 0.5)} quaternion={q}>{[1, 0.55].map((k) => <mesh key={k} renderOrder={6}><cylinderGeometry args={[0.07, r * k, l, 48, 1, true]} /><meshBasicMaterial map={kerucutTeks()} transparent opacity={o * (k < 1 ? 0.75 : 0.6)} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} /></mesh>)}</group>;
};
const RANTING: [V3, V3, number][] = [[[0.5, 0.95, 0.2], [1.5, 1.75, 1.1], 0.06], [[0.2, 0.92, -0.5], [-0.9, 1.7, -1.1], 0.055], [[0.1, 0.95, 0.9], [-0.8, 1.45, 1.7], 0.05], [[0.9, 1.3, 0.55], [1.9, 1.5, 0.4], 0.035], [[-0.4, 1.35, -0.8], [-0.5, 2.1, -0.5], 0.035], [[0.1, 1.0, 1.4], [0.9, 1.4, 2.3], 0.045]];
const DAUN = Array.from({length: 420}, (_, i) => { const [, b] = RANTING[i % 6], a = rand(i) * 6.28, e = Math.acos(2 * rand(i + 500) - 1), r = 0.62 * Math.cbrt(rand(i + 900)), k = 0.2 + rand(i + 3) * 0.14; return M([b[0] + Math.cos(a) * Math.sin(e) * r, b[1] + Math.cos(e) * r * 0.75, b[2] + Math.sin(a) * Math.sin(e) * r], [rand(i + 1) * 6, rand(i + 2) * 6, rand(i + 4) * 6], [k, k * 1.3, k]); });
const Dahan: React.FC = () => (
  <group>
    <Pipa a={[0.9, 1.05, -2.5]} b={[0.15, 0.95, 0.6]} r={0.17} c="#6e4a2c" m={0} /><Pipa a={[0.15, 0.95, 0.5]} b={[-0.2, 0.85, 2.3]} r={0.12} c="#6e4a2c" m={0} /><mesh position={[0.905, 1.05, -2.51]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.165, 24]} /><meshStandardMaterial color="#d9b27a" side={THREE.DoubleSide} /></mesh>
    {RANTING.map(([a, b, r], i) => <Pipa key={i} a={a} b={b} r={r} c="#7a5433" m={0} />)}
    {['#4f9a34', '#6db944', '#3d7f2c'].map((c, j) => <Inst key={c} m={DAUN.filter((_, i) => i % 3 === j)} shadow><primitive object={daunGeo()} attach="geometry" /><meshStandardMaterial color={c} side={THREE.DoubleSide} roughness={0.8} /></Inst>)}
  </group>
);

export const asap_tirai_pandangan = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, geser = sm((u - 0.5) / 0.34), h = X - 0.9, mata: V3 = [h - LOK / 2 + 5.35, YR + 2.78, ZR + 1.06], panjang = sm(u / 0.22), B: V3 = [X + 3.0, YR + 1.7, ZR + 0.5], cx = X + 0.5 + 0.3 * u + 8.4 * geser, x = X + 10.2, denyut = 1 + 0.07 * Math.sin(tl * 9);
  return adegan([cx, 5.4 - 0.7 * geser, ZR + 16.2 - 2.6 * geser], [cx + 0.15, 4.4 - 0.6 * geser, ZR], 46, (
    <>
      <Panggung tl={tl} /><KeretaTangki hidung={h} n={2} frame={0} />
      <Pandangan a={mata} b={mixV(mata, B, Math.max(panjang, 0.03))} r={mix(0.08, 1.15, panjang)} o={1} /><Cahaya p={mata} s={0.9} c="#ffe27a" />
      {panjang > 0.9 && <Cahaya p={[B[0] - 0.1, B[1], B[2] + 0.4]} s={2.1 * denyut} o={0.55} c="#ffe27a" />}
      <Kepul b={gumpalan([X + 3.6, 0.9, ZR - 1.5], [X + 5.3, 5, ZR + 1.3], tl, {n: 48, s: 2.5, o: 0.9, arus: [0.08, 0.18, 0.05]})} />
      <group position={[x, -0.16 + YR * 0.28, ZR]}><Dahan /></group>
      {/* the danger, ringed in red once it comes into view */}
      {geser > 0.3 && <group position={[x + 0.3, YR + 0.14, ZR]} rotation={[-Math.PI / 2, 0, 0]} scale={denyut * sm((geser - 0.3) / 0.3)}><mesh><ringGeometry args={[2.35, 2.62, 64]} /><meshBasicMaterial color="#ff3322" transparent opacity={0.85} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} /></mesh></group>}
    </>
  ));
};
