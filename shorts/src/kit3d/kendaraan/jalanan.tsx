import {useMemo} from 'react';
import * as THREE from 'three';
import {Box, Mat, V3, rand} from '../core';
import {lonjong} from '../tokoh/bentuk';
import {Bola, Panel, Pipa, Roda, RodaJari, Selang, Silinder} from './bodi';
import type {K} from './mobil';

// Motorcycles, the old bicycle, food carts, the pedal rickshaw and the horse carriage, from photographs (README.md).

const HITAM = '#1b1d20';
// a painted board: lines of text, readable from its front (+z)
export const Papan: React.FC<{p: V3; w: number; h: number; baris: [string, number, string][]; dasar?: string; rot?: V3; hiasan?: (g: CanvasRenderingContext2D, w: number, h: number) => void}> = ({p, w, h, baris, dasar, rot, hiasan}) => {
  const map = useMemo(() => {
    const c = document.createElement('canvas'), S = 512 / Math.max(w, h); c.width = Math.round(w * S); c.height = Math.round(h * S); const g = c.getContext('2d')!;
    if (dasar) { g.fillStyle = dasar; g.fillRect(0, 0, c.width, c.height); } hiasan?.(g, c.width, c.height);
    const total = baris.reduce((s, b) => s + b[1], 0); let y = (h - total * 1.18) / 2; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [t, b, w1] of baris) { g.font = `bold ${b * S * 1.15}px sans-serif`; g.fillStyle = w1; g.fillText(t, c.width / 2, (y + b * 0.6) * S, c.width * 0.94); y += b * 1.18; }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh position={p} rotation={rot}><planeGeometry args={[w, h]} /><meshStandardMaterial map={map} transparent={!dasar} roughness={0.6} /></mesh>;
};
const Kaca: React.FC<{p: V3; s: V3}> = ({p, s}) => <mesh position={p}><boxGeometry args={s} /><meshStandardMaterial color="#cfe2ea" transparent opacity={0.22} roughness={0.05} metalness={0.1} depthWrite={false} /></mesh>;
// a tapering limb between two points
const Ruas: React.FC<{a: V3; b: V3; r0: number; r1: number; c: string; pipih?: number}> = ({a, b, r0, r1, c, pipih = 1}) => {
  const {q, p, l} = useMemo(() => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); return {l: d.length(), p: A.add(B).multiplyScalar(0.5), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())}; }, [...a, ...b]);  // eslint-disable-line react-hooks/exhaustive-deps
  return <><mesh position={p} quaternion={q} scale={[1, 1, pipih]} castShadow><cylinderGeometry args={[r1, r0, l, 18]} /><Mat c={c} r={0.7} /></mesh><Bola p={a} s={[r0, r0, r0 * pipih]} c={c} kasar={0.7} /><Bola p={b} s={[r1, r1, r1 * pipih]} c={c} kasar={0.7} /></>;
};
const PelatMotor: React.FC<{x: number; y: number; nomor: string; depan?: boolean}> = ({x, y, nomor, depan}) => <group position={[x, y, 0]} rotation={[0, depan ? Math.PI / 2 : -Math.PI / 2, 0]}><Papan p={[0, 0, 0.006]} w={0.25} h={0.105} dasar="#f5f5f2" baris={[[nomor, 0.046, '#111']]} /><Box p={[0, 0, 0]} s={[0.25, 0.105, 0.008]} c="#e4e4e0" shadow={false} /></group>;
const Stang: React.FC<{x: number; y: number; lebar?: number; kaca?: boolean}> = ({x, y, lebar = 0.33, kaca = true}) => (
  <>{[1, -1].map((s) => <group key={s}><Pipa a={[x + 0.05, y - 0.01, s * 0.07]} b={[x - 0.02, y + 0.015, s * lebar]} r={0.012} c="#8b9197" /><Pipa a={[x - 0.006, y + 0.01, s * (lebar - 0.11)]} b={[x - 0.022, y + 0.016, s * (lebar + 0.01)]} r={0.019} c={HITAM} m={0} /><Pipa a={[x + 0.035, y, s * 0.2]} b={[x + 0.055, y - 0.012, s * (lebar - 0.03)]} r={0.006} c="#a9afb4" />
    {kaca && <><Pipa a={[x + 0.03, y + 0.01, s * 0.2]} b={[x + 0.05, y + 0.19, s * 0.31]} r={0.006} /><Bola p={[x + 0.05, y + 0.215, s * 0.335]} s={[0.018, 0.042, 0.066]} c={HITAM} kasar={0.35} /><mesh position={[x + 0.031, y + 0.215, s * 0.335]} rotation={[0, -Math.PI / 2, 0]} scale={[1.55, 1, 1]}><circleGeometry args={[0.036, 16]} /><Mat c="#8fa3b0" m={0.6} r={0.15} /></mesh></>}</group>)}</>
);

// ------------------------------------------------------------------ motorcycles
export const MotorMatic: React.FC<K> = ({c = '#cf2027', jarak, lit, standar}) => {
  const gelap = '#24272b', jok = '#17181a';
  return (
    <group>
      <Roda x={0.665} r={0.272} w={0.085} jarak={jarak} velg="motor" isi={0.74} /><Roda x={-0.6} r={0.268} w={0.1} jarak={jarak} velg="motor" isi={0.72} />
      <Silinder p={[0.665, 0.272, 0.035]} r={0.085} l={0.006} sumbu="z" c="#b9bec3" m={0.6} />{[1, -1].map((s) => <Pipa key={s} a={[0.47, 0.66, s * 0.052]} b={[0.665, 0.272, s * 0.07]} r={0.0165} c="#3a3e44" />)}
      <Panel p={[[0.92, 0.44], [0.8, 0.565], [0.63, 0.575], [0.47, 0.5], [0.49, 0.465], [0.64, 0.53], [0.79, 0.52], [0.89, 0.42]]} w={0.12} c={gelap} />
      {/* legshield, floorboard, the hump under the seat */}
      <Panel p={[[0.33, 0.93], [0.42, 0.76], [0.41, 0.5], [0.31, 0.33], [0.2, 0.3], [0.2, 0.345], [0.29, 0.5], [0.31, 0.7], [0.27, 0.88]]} w={0.37} c={gelap} kasar={0.55} tumpul={0.03} /><Panel p={[[0.33, 0.35], [0.3, 0.25], [0.05, 0.22], [-0.14, 0.25], [-0.16, 0.34], [0.05, 0.335]]} w={0.35} c={gelap} kasar={0.7} />
      <Panel p={[[-0.04, 0.33], [0.045, 0.66], [-0.16, 0.73], [-0.36, 0.6], [-0.3, 0.36]]} w={0.24} c={gelap} kasar={0.55} tumpul={0.04} />
      {/* painted panels */}
      <Panel p={[[0.37, 0.95], [0.48, 0.9], [0.575, 0.76], [0.56, 0.64], [0.47, 0.49], [0.425, 0.52], [0.42, 0.74], [0.35, 0.9]]} w={0.31} c={c} m={0.2} kasar={0.25} tumpul={0.055} />{[1, -1].map((s) => <group key={s}>
        <Panel p={[[0.43, 0.76], [0.5, 0.62], [0.45, 0.42], [0.33, 0.34], [0.31, 0.38], [0.4, 0.52]]} w={0.035} z={s * 0.185} c={c} m={0.2} kasar={0.25} tumpul={0.012} />
        <Panel p={[[0.02, 0.665], [-0.28, 0.725], [-0.8, 0.86], [-0.86, 0.8], [-0.62, 0.64], [-0.34, 0.545], [-0.08, 0.55]]} w={0.06} z={s * 0.108} c={c} m={0.2} kasar={0.25} tumpul={0.024} /><Panel p={[[-0.02, 0.62], [-0.34, 0.65], [-0.72, 0.79], [-0.4, 0.61], [-0.1, 0.575]]} w={0.012} z={s * 0.142} c="#eceeed" tumpul={0.003} />
      </group>)}
      <Panel p={[[-0.1, 0.62], [-0.3, 0.74], [-0.78, 0.86], [-0.8, 0.76], [-0.4, 0.58]]} w={0.18} c={gelap} />
      <Panel p={[[0.075, 0.7], [0.06, 0.755], [-0.24, 0.765], [-0.4, 0.83], [-0.72, 0.875], [-0.745, 0.83], [-0.4, 0.755], [-0.15, 0.7]]} w={0.26} c={jok} kasar={0.85} tumpul={0.035} /><Selang p={[[-0.62, 0.84, 0.12], [-0.82, 0.92, 0.1], [-0.86, 0.925, 0], [-0.82, 0.92, -0.1], [-0.62, 0.84, -0.12]]} r={0.013} c="#4a4e54" />
      {/* handlebar cover, lamps, instruments */}
      <Panel p={[[0.27, 0.96], [0.33, 1.045], [0.42, 1.04], [0.48, 0.97], [0.42, 0.9], [0.31, 0.9]]} w={0.24} c={gelap} tumpul={0.05} /><Stang x={0.33} y={1.0} />{[1, -1].map((s) => <group key={s}><mesh position={[0.555, 0.8, s * 0.062]} rotation={[0, 0, 0.35]} scale={[0.04, 0.042, 0.074]}><sphereGeometry args={[1, 16, 12]} /><Mat c="#f4f7f8" e="#fff2cc" ei={lit ? 3 : 0.3} r={0.15} /></mesh><Bola p={[0.5, 0.86, s * 0.125]} s={[0.04, 0.016, 0.03]} c="#f08a24" /></group>)}
      <mesh position={[0.31, 1.035, 0]} rotation={[0, 0, 0.55]}><boxGeometry args={[0.07, 0.008, 0.13]} /><Mat c="#0c0e10" r={0.1} /></mesh><Bola p={[-0.86, 0.815, 0]} s={[0.03, 0.035, 0.08]} c="#d3232b" /><PelatMotor x={0.605} y={0.68} nomor="AB 4521 OJ" depan /><Panel p={[[-0.78, 0.78], [-0.84, 0.76], [-0.98, 0.5], [-0.95, 0.49], [-0.8, 0.68]]} w={0.11} c={gelap} /><PelatMotor x={-0.945} y={0.63} nomor="AB 4521 OJ" />
      {/* engine and belt case on the left, exhaust on the right */}
      <Panel p={[[-0.12, 0.38], [-0.3, 0.42], [-0.62, 0.36], [-0.68, 0.26], [-0.58, 0.19], [-0.25, 0.2], [-0.12, 0.27]]} w={0.07} z={-0.115} c="#55595f" m={0.4} /><Silinder p={[-0.28, 0.33, 0.02]} r={0.1} l={0.18} sumbu="z" c="#6f747a" m={0.4} /><Pipa a={[-0.18, 0.24, 0.12]} b={[-0.42, 0.25, 0.14]} r={0.017} c="#8b9197" /><Pipa a={[-0.4, 0.26, 0.145]} b={[-0.82, 0.36, 0.155]} r={0.052} c="#2b2e33" /><Pipa a={[-0.45, 0.29, 0.195]} b={[-0.72, 0.355, 0.202]} r={0.018} c="#9ba0a6" /><Pipa a={[-0.6, 0.3, 0.09]} b={[-0.55, 0.66, 0.1]} r={0.022} c="#3a3e44" />
      <Pipa a={[-0.1, 0.25, -0.1]} b={standar ? [-0.18, 0.02, -0.22] : [-0.37, 0.19, -0.165]} r={0.011} c="#3a3e44" />{lit && <pointLight position={[1.6, 0.8, 0]} intensity={40} distance={16} color="#fff2c8" />}
    </group>
  );
};
export const MotorBebek: React.FC<K> = ({c = '#1d1f23', jarak, lit, standar}) => {
  const aksen = c === '#1d1f23' ? '#c9262e' : '#eceeed', gelap = '#202327';
  return (
    <group>
      <RodaJari x={0.66} r={0.295} jarak={jarak} n={28} tebal={0.036} c="#c4c9cd" /><RodaJari x={-0.59} r={0.295} jarak={jarak} n={28} tebal={0.042} c="#c4c9cd" />{[1, -1].map((s) => <group key={s}><Pipa a={[0.45, 0.72, s * 0.055]} b={[0.66, 0.295, s * 0.075]} r={0.017} c="#a9afb4" /><Pipa a={[-0.6, 0.31, s * 0.11]} b={[-0.5, 0.64, s * 0.11]} r={0.024} c="#b9bec3" /><Pipa a={[-0.12, 0.33, s * 0.08]} b={[-0.59, 0.295, s * 0.095]} r={0.018} c="#3a3e44" /></group>)}
      <Panel p={[[0.96, 0.44], [0.82, 0.6], [0.62, 0.625], [0.44, 0.53], [0.46, 0.5], [0.63, 0.585], [0.8, 0.56], [0.93, 0.42]]} w={0.115} c={c} m={0.2} kasar={0.25} /><Panel p={[[-0.3, 0.6], [-0.5, 0.64], [-0.86, 0.6], [-0.95, 0.44], [-0.92, 0.43], [-0.82, 0.56], [-0.5, 0.6]]} w={0.13} c={gelap} />
      <Panel p={[[0.36, 0.98], [0.49, 0.95], [0.56, 0.86], [0.5, 0.74], [0.42, 0.7], [0.36, 0.82]]} w={0.24} c={c} m={0.2} kasar={0.25} tumpul={0.05} />{[1, -1].map((s) => <group key={s}><Panel p={[[0.43, 0.86], [0.5, 0.68], [0.4, 0.42], [0.24, 0.27], [0.2, 0.33], [0.3, 0.52], [0.34, 0.74]]} w={0.045} z={s * 0.155} c={c} m={0.2} kasar={0.25} tumpul={0.016} /><Panel p={[[0.44, 0.72], [0.4, 0.5], [0.27, 0.34], [0.35, 0.52]]} w={0.01} z={s * 0.18} c={aksen} tumpul={0.003} />
        <Panel p={[[0.1, 0.6], [-0.2, 0.68], [-0.78, 0.8], [-0.86, 0.74], [-0.5, 0.58], [-0.15, 0.45], [0.02, 0.48]]} w={0.05} z={s * 0.092} c={c} m={0.2} kasar={0.25} tumpul={0.02} /><Panel p={[[0.0, 0.58], [-0.3, 0.64], [-0.74, 0.75], [-0.4, 0.59], [-0.1, 0.52]]} w={0.01} z={s * 0.12} c={aksen} tumpul={0.003} /></group>)}
      <Panel p={[[0.37, 0.76], [0.12, 0.58], [-0.2, 0.62], [-0.2, 0.5], [0.12, 0.45], [0.36, 0.58]]} w={0.13} c={gelap} /><Panel p={[[0.1, 0.66], [0.08, 0.72], [-0.2, 0.755], [-0.5, 0.8], [-0.76, 0.84], [-0.77, 0.79], [-0.4, 0.71], [-0.1, 0.65]]} w={0.24} c="#17181a" kasar={0.85} tumpul={0.034} /><Selang p={[[-0.55, 0.78, 0.115], [-0.84, 0.86, 0.1], [-0.89, 0.865, 0], [-0.84, 0.86, -0.1], [-0.55, 0.78, -0.115]]} r={0.012} c="#b9bec3" m={0.6} />
      {/* the lying engine, chain case, chromed exhaust */}
      <Silinder p={[-0.02, 0.34, 0]} r={0.115} l={0.24} sumbu="z" c="#9ba0a6" m={0.5} /><Silinder p={[0.17, 0.37, 0]} r={0.068} l={0.2} sumbu="x" c="#7f848a" m={0.5} />{[0.1, 0.13, 0.16, 0.19, 0.22].map((x) => <Silinder key={x} p={[x, 0.37, 0]} r={0.082} l={0.009} sumbu="x" c="#a9afb4" m={0.5} />)}<Panel p={[[-0.1, 0.39], [-0.55, 0.36], [-0.68, 0.32], [-0.68, 0.26], [-0.55, 0.24], [-0.1, 0.29]]} w={0.04} z={-0.105} c={gelap} />
      <Selang p={[[0.25, 0.34, 0.03], [0.24, 0.24, 0.09], [0.0, 0.2, 0.13], [-0.3, 0.24, 0.14]]} r={0.018} c="#c4c9cd" m={0.7} /><Pipa a={[-0.28, 0.24, 0.142]} b={[-0.92, 0.34, 0.155]} r={0.042} c="#c9ced2" m={0.7} /><Pipa a={[0.1, 0.24, -0.2]} b={[0.1, 0.24, 0.2]} r={0.017} c={HITAM} /><Pipa a={[-0.15, 0.24, -0.09]} b={standar ? [-0.24, 0.02, -0.21] : [-0.42, 0.23, -0.13]} r={0.011} c="#3a3e44" />
      <Stang x={0.34} y={1.0} /><Panel p={[[0.29, 0.96], [0.34, 1.05], [0.44, 1.04], [0.53, 0.98], [0.52, 0.9], [0.4, 0.9]]} w={0.2} c={c} m={0.2} kasar={0.25} tumpul={0.05} /><mesh position={[0.52, 0.945, 0]} scale={[0.035, 0.05, 0.08]}><sphereGeometry args={[1, 18, 14]} /><Mat c="#f4f7f8" e="#fff2cc" ei={lit ? 3 : 0.3} r={0.15} /></mesh><Bola p={[-0.86, 0.77, 0]} s={[0.03, 0.035, 0.07]} c="#d3232b" />
      <PelatMotor x={0.585} y={0.74} nomor="H 6723 GK" depan /><PelatMotor x={-0.965} y={0.56} nomor="H 6723 GK" />{lit && <pointLight position={[1.6, 0.8, 0]} intensity={40} distance={16} color="#fff2c8" />}
    </group>
  );
};

// the black roadster bicycle
export const Onthel: React.FC<K> = ({c = '#1a1c1f', jarak}) => {
  const e = (a: V3, b: V3, r = 0.0145) => <Pipa a={a} b={b} r={r} c={c} m={0.3} />, a = -jarak / 0.33 / 2.4;
  return (
    <group>
      <RodaJari x={0.56} r={0.345} jarak={jarak} n={32} tebal={0.019} c="#c4c9cd" /><RodaJari x={-0.55} r={0.345} jarak={jarak} n={32} tebal={0.019} c="#c4c9cd" />
      {e([0.36, 0.83, 0], [-0.17, 0.83, 0])}{e([0.38, 0.75, 0], [-0.03, 0.29, 0])}{e([-0.18, 0.9, 0], [-0.03, 0.29, 0])}{e([0.34, 0.95, 0], [0.4, 0.7, 0], 0.018)}{[1, -1].map((s) => <group key={s}>{e([-0.03, 0.29, s * 0.035], [-0.55, 0.345, s * 0.055], 0.01)}{e([-0.17, 0.83, s * 0.02], [-0.55, 0.345, s * 0.055], 0.009)}{e([0.4, 0.71, s * 0.045], [0.56, 0.345, s * 0.055], 0.011)}
        <Selang p={[[0.35, 0.98, 0], [0.37, 1.0, s * 0.1], [0.4, 0.99, s * 0.2], [0.26, 0.985, s * 0.27], [0.14, 0.97, s * 0.28]]} r={0.0105} c="#b9bec3" m={0.6} /><Pipa a={[0.24, 0.983, s * 0.272]} b={[0.12, 0.968, s * 0.281]} r={0.017} c="#5a3a22" m={0} />{e([-0.55, 0.36, s * 0.07], [-0.52, 0.745, s * 0.07], 0.006)}{e([-0.2, 0.745, s * 0.07], [-0.78, 0.745, s * 0.07], 0.007)}</group>)}
      {[-0.3, -0.45, -0.6, -0.76].map((x) => <Pipa key={x} a={[x, 0.745, -0.07]} b={[x, 0.745, 0.07]} r={0.006} c={c} />)}
      {[[0.56, -0.25, 2.3], [-0.55, 0.5, 2.7]].map(([x, d, l]) => <mesh key={x} position={[x, 0.345, 0]} rotation={[0, 0, d]} castShadow><torusGeometry args={[0.368, 0.021, 6, 30, l]} /><Mat c={c} r={0.3} m={0.2} /></mesh>)}
      <Panel p={[[0.07, 0.33], [-0.03, 0.41], [-0.3, 0.4], [-0.6, 0.41], [-0.63, 0.34], [-0.3, 0.27], [0.0, 0.18], [0.07, 0.24]]} w={0.028} z={0.052} c={c} tumpul={0.008} /><group position={[-0.03, 0.29, 0]} rotation={[0, 0, a]}>{[1, -1].map((s) => <group key={s}><Pipa a={[0, 0, s * 0.085]} b={[0, s * 0.165, s * 0.095]} r={0.009} c="#b9bec3" m={0.6} /><group position={[0, s * 0.165, s * 0.14]} rotation={[0, 0, -a]}><Box p={[0, 0, 0]} s={[0.09, 0.022, 0.075]} c={HITAM} /></group></group>)}</group>
      <Panel p={[[-0.06, 0.93], [-0.14, 0.955], [-0.33, 0.985], [-0.35, 0.945], [-0.2, 0.92]]} w={0.17} c="#6b4326" kasar={0.8} tumpul={0.03} /><Pipa a={[-0.18, 0.86, 0]} b={[-0.2, 0.93, 0]} r={0.013} c="#b9bec3" /><Silinder p={[0.47, 0.86, 0]} r={0.05} r2={0.05} l={0.06} sumbu="x" c="#b9bec3" m={0.6} /><mesh position={[0.501, 0.86, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[0.045, 18]} /><Mat c="#fff4d0" e="#fff2cc" ei={0.4} /></mesh><Box p={[-0.93, 0.5, 0]} s={[0.02, 0.05, 0.04]} c="#d3232b" />
    </group>
  );
};

// ------------------------------------------------------------------ food carts: they are pushed towards +x, the seller at -x or beside
const Mangkuk: React.FC<{p: V3; n?: number}> = ({p: [x, y, z], n = 4}) => <>{Array.from({length: n}, (_, i) => <Silinder key={i} p={[x, y + i * 0.026, z]} r={0.04} r2={0.075} l={0.045} c={i % 2 ? '#f4f5f2' : '#e9ece8'} />)}</>;
const Botol: React.FC<{p: V3; c: string; tutup?: string}> = ({p: [x, y, z], c, tutup = '#d3352c'}) => <><Silinder p={[x, y + 0.085, z]} r={0.03} l={0.17} c={c} kasar={0.25} /><Silinder p={[x, y + 0.2, z]} r={0.028} r2={0.011} l={0.06} c={c} kasar={0.25} /><Silinder p={[x, y + 0.24, z]} r={0.013} l={0.025} c={tutup} /></>;
export const GerobakBakso: React.FC<K> = ({c = '#2f6fb5', jarak}) => {
  const X = 0.8, Z = 0.36, y0 = 0.36, y1 = 1.0, y2 = 1.86;
  return (
    <group>
      <Box p={[0, (y0 + y1) / 2, 0]} s={[X * 2 - 0.03, y1 - y0, Z * 2 - 0.03]} c="#f1f3f2" r={0.5} />{[1, -1].flatMap((s) => Array.from({length: 23}, (_, i) => <Box key={`${s}${i}`} p={[-X + 0.055 + i * 0.0678, (y0 + y1) / 2, s * (Z - 0.012)]} s={[0.012, y1 - y0 - 0.05, 0.01]} c="#cdd3d4" shadow={false} />))}
      {[-X, X].flatMap((x) => [-Z, Z].map((z) => <Box key={`${x}${z}`} p={[x, (y0 + y2) / 2 - 0.02, z]} s={[0.045, y2 - y0, 0.045]} c={c} />))}<Box p={[0.12, (y1 + y2) / 2, Z]} s={[0.035, y2 - y1, 0.035]} c={c} />{[y0, y1, y2 - 0.03].flatMap((y) => [-Z, Z].map((z) => <Box key={`${y}${z}`} p={[0, y, z]} s={[X * 2, 0.05, 0.05]} c={c} />))}{[y0, y1, y2 - 0.03].flatMap((y) => [-X, X].map((x) => <Box key={`${y}${x}`} p={[x, y, 0]} s={[0.05, 0.05, Z * 2]} c={c} />))}
      {[1, -1].map((s) => <Papan key={s} p={[0.27, 0.69, s * (Z + 0.004)]} rot={[0, s > 0 ? 0 : Math.PI, 0]} w={0.98} h={0.52} baris={[['SEDIA', 0.055, '#1c2027'], ['BAKSO URAT', 0.15, '#1c2027'], ['ASLI', 0.05, '#1c2027'], ['SOLO', 0.13, '#1c2027']]} />)}<Papan p={[X + 0.03, 0.69, 0]} rot={[0, Math.PI / 2, 0]} w={0.62} h={0.4} baris={[['MIE AYAM', 0.09, '#c3202a'], ['BAKSO', 0.11, '#c3202a']]} />
      {/* counter: glass case of meatballs, the steaming pot, sauces, bowls */}
      <Box p={[0, y1 + 0.03, 0]} s={[X * 2 + 0.04, 0.03, Z * 2 + 0.06]} c="#c4c9cb" m={0.4} r={0.35} /><Kaca p={[0.46, 1.42, 0]} s={[0.64, 0.76, 0.66]} /><Box p={[0.46, 1.4, 0]} s={[0.62, 0.018, 0.62]} c="#d9dee0" m={0.3} />
      {Array.from({length: 70}, (_, i) => <Bola key={i} p={[0.46 + (((i * 0.618034) % 1) - 0.5) * 0.5, 1.435 + Math.floor(i / 28) * 0.045 + 0.005, (((i * 0.7548777) % 1) - 0.5) * 0.5]} s={0.031 + rand(i) * 0.007} c={i % 5 ? '#b9a08a' : '#a78c75'} />)}{Array.from({length: 9}, (_, i) => <mesh key={i} position={[0.28 + (i % 3) * 0.17, 1.1, -0.18 + Math.floor(i / 3) * 0.17]} scale={[1, 0.62, 1]}><torusKnotGeometry args={[0.042, 0.016, 48, 6, 3, 5]} /><Mat c="#f0d683" r={0.8} /></mesh>)}
      <Silinder p={[-0.42, 1.18, 0]} r={0.23} l={0.28} c="#c9ced0" m={0.55} kasar={0.25} n={36} /><Silinder p={[-0.42, 1.33, 0]} r={0.24} r2={0.05} l={0.075} c="#d9dddf" m={0.55} kasar={0.25} n={36} /><Bola p={[-0.42, 1.385, 0]} s={0.024} c={HITAM} /><Mangkuk p={[-0.04, 1.07, 0.2]} n={6} /><Botol p={[-0.72, 1.04, 0.24]} c="#c3301f" tutup="#2f8a3f" /><Botol p={[-0.72, 1.04, 0.13]} c="#2b1710" /><Botol p={[-0.04, 1.04, -0.1]} c="#e9e6da" />
      <Box p={[0, y2 + 0.03, 0]} s={[X * 2 + 0.3, 0.05, Z * 2 + 0.34]} c={c} />{[1, -1].map((s) => <Papan key={s} p={[0, y2 - 0.09, s * (Z + 0.05)]} rot={[0, s > 0 ? 0 : Math.PI, 0]} w={1.6} h={0.17} dasar="#f2c61f" baris={[['BAKSO  &  MIE AYAM', 0.1, '#c3202a']]} />)}
      {[1, -1].map((s) => <group key={s}><RodaJari x={-0.42} z={s * (Z + 0.055)} r={0.31} jarak={jarak} n={28} tebal={0.021} c="#b9bec3" /><Pipa a={[-X, 0.93, s * (Z - 0.03)]} b={[-X - 0.36, 0.97, s * (Z - 0.03)]} r={0.019} c={c} /></group>)}<Pipa a={[-X - 0.35, 0.97, -Z + 0.02]} b={[-X - 0.35, 0.97, Z - 0.02]} r={0.021} c="#c9ced2" /><Pipa a={[-0.42, 0.31, -Z - 0.08]} b={[-0.42, 0.31, Z + 0.08]} r={0.016} />{[-Z + 0.05, Z - 0.05].map((z) => <Pipa key={z} a={[X - 0.05, y0, z]} b={[X - 0.05, 0, z]} r={0.02} c={c} />)}
    </group>
  );
};
export const GerobakKayu: React.FC<K> = ({c = '#8e4a24', jarak}) => {
  const X = 0.78, Z = 0.37, y0 = 0.42, y1 = 0.96, y2 = 1.78, tua = '#6d3518';
  return (
    <group>
      <Box p={[0, (y0 + y1) / 2, 0]} s={[X * 2, y1 - y0, Z * 2]} c="#b9bdbd" m={0.45} r={0.4} />{[-0.52, 0, 0.52].flatMap((x) => [1, -1].map((s) => <Box key={`${x}${s}`} p={[x, (y0 + y1) / 2, s * (Z + 0.004)]} s={[0.012, y1 - y0, 0.006]} c="#8f9595" shadow={false} />))}<Box p={[0, y1 + 0.02, 0]} s={[X * 2 + 0.06, 0.05, Z * 2 + 0.08]} c={c} r={0.6} /><Box p={[0, y0 - 0.02, 0]} s={[X * 2 + 0.03, 0.05, Z * 2 + 0.03]} c={tua} />
      {[-X + 0.03, -0.18, X - 0.03].flatMap((x) => [-Z, Z].map((z) => <Box key={`${x}${z}`} p={[x, (y1 + y2) / 2, z]} s={[0.05, y2 - y1, 0.045]} c={c} />))}{[1.2, y2 - 0.04].flatMap((y) => [-Z, Z].map((z) => <Box key={`${y}${z}`} p={[y < 1.5 ? 0.3 : 0, y, z]} s={[y < 1.5 ? 0.94 : X * 2, 0.05, 0.045]} c={c} />))}{[-X + 0.03, -0.18, X - 0.03].map((x) => <Box key={x} p={[x, y2 - 0.04, 0]} s={[0.045, 0.05, Z * 2]} c={c} />)}
      <Kaca p={[0.29, 1.37, 0]} s={[0.92, 0.72, Z * 2 - 0.03]} /><Box p={[0.29, 1.2, 0]} s={[0.92, 0.02, Z * 2 - 0.04]} c="#c08a55" />
      {[1, -1].map((s) => <Papan key={s} p={[0.29, 1.5, s * (Z + 0.026)]} rot={[0, s > 0 ? 0 : Math.PI, 0]} w={0.9} h={0.4} baris={[['NASI GORENG', 0.115, '#e2341f'], ['MIE  -  KWETIAU', 0.07, '#f2b81f']]} />)}<Papan p={[X + 0.004, 0.69, 0]} rot={[0, Math.PI / 2, 0]} w={0.66} h={0.34} baris={[['SPESIAL', 0.08, '#c3202a'], ['PEDAS', 0.1, '#c3202a']]} />
      {/* behind the glass: eggs, greens, noodles, a rice pot; at the open end the wok over its flame */}
      {Array.from({length: 18}, (_, i) => <Bola key={i} p={[0.06 + (i % 6) * 0.052, 1.245, 0.1 + Math.floor(i / 6) * 0.055]} s={[0.025, 0.031, 0.025]} c="#d9a47c" />)}{Array.from({length: 12}, (_, i) => <Bola key={i} p={[0.5 + rand(i) * 0.2, 1.25 + rand(i + 4) * 0.08, 0.04 + rand(i + 8) * 0.2]} s={[0.055, 0.03, 0.04]} c={i % 3 ? '#4f9a3a' : '#79b84c'} />)}{[0.08, 0.24, 0.4].map((x) => <mesh key={x} position={[x, 1.245, -0.17]} scale={[1, 0.6, 1]}><torusKnotGeometry args={[0.048, 0.017, 48, 6, 3, 5]} /><Mat c="#f0d683" r={0.8} /></mesh>)}{[0, 1, 2].map((i) => <Bola key={i} p={[0.56 + i * 0.075, 1.24, -0.2]} s={0.034} c="#d3352c" />)}
      <Silinder p={[-0.48, 1.03, 0]} r={0.13} l={0.07} c="#3a3e44" m={0.4} />{[0, 1, 2, 3, 4, 5, 6].map((i) => <mesh key={i} position={[-0.48 + Math.cos(i * 0.9) * 0.085, 1.09, Math.sin(i * 0.9) * 0.085]}><coneGeometry args={[0.018, 0.06, 8]} /><Mat c="#4aa3ff" e="#3f8dff" ei={1.6} /></mesh>)}<mesh position={[-0.48, 1.3, 0]} castShadow><sphereGeometry args={[0.235, 32, 12, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.4]} /><meshStandardMaterial color="#2a2d31" metalness={0.5} roughness={0.45} side={2} /></mesh><Silinder p={[-0.48, 1.18, 0]} r={0.12} r2={0.175} l={0.05} c="#c98a45" kasar={0.9} />{Array.from({length: 16}, (_, i) => <Bola key={i} p={[-0.48 + Math.cos(i * 2.4) * 0.14 * Math.sqrt(i / 16), 1.21, Math.sin(i * 2.4) * 0.14 * Math.sqrt(i / 16)]} s={[0.022, 0.012, 0.018]} c={['#e0a45a', '#4f9a3a', '#d3352c', '#f3e3b0'][i % 4]} />)}<Pipa a={[-0.68, 1.24, 0.02]} b={[-0.93, 1.32, 0.06]} r={0.017} c="#7a4a2c" />
      <Botol p={[-0.24, 0.98, 0.25]} c="#2b1710" /><Botol p={[-0.24, 0.98, 0.15]} c="#c3301f" tutup="#2f8a3f" /><Mangkuk p={[-0.24, 1.02, -0.22]} n={5} />
      {/* roof, wheels, props, the melon-green gas bottle */}
      <group position={[0, y2 + 0.06, 0]} rotation={[0, 0, 0.055]}><Box p={[0, 0, 0]} s={[X * 2 + 0.34, 0.07, Z * 2 + 0.36]} c={c} r={0.6} /><Box p={[0, 0.045, 0]} s={[X * 2 + 0.3, 0.025, Z * 2 + 0.32]} c="#9aa09f" m={0.4} />{[1, -1].map((s) => <Box key={s} p={[0, -0.045, s * (Z + 0.17)]} s={[X * 2 + 0.34, 0.07, 0.02]} c={tua} />)}</group>
      {[1, -1].map((s) => <group key={s}><RodaJari x={0.22} z={s * (Z + 0.055)} r={0.325} jarak={jarak} n={28} tebal={0.021} c="#b9bec3" /><Box p={[-X - 0.17, 0.92, s * (Z - 0.02)]} s={[0.42, 0.045, 0.045]} c={c} /></group>)}<Pipa a={[0.22, 0.325, -Z - 0.08]} b={[0.22, 0.325, Z + 0.08]} r={0.016} />{[-Z + 0.05, Z - 0.05].map((z) => <Box key={z} p={[-X + 0.06, 0.2, z]} s={[0.05, 0.42, 0.05]} c={tua} />)}
      <group position={[-X - 0.18, 0, 0]}><Silinder p={[0, 0.17, 0]} r={0.13} l={0.18} c="#8fc13a" /><Bola p={[0, 0.255, 0]} s={[0.13, 0.075, 0.13]} c="#8fc13a" /><Bola p={[0, 0.085, 0]} s={[0.13, 0.065, 0.13]} c="#8fc13a" /><mesh position={[0, 0.355, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.072, 0.013, 8, 20]} /><Mat c="#7fae30" /></mesh><Selang p={[[0, 0.35, 0], [0.05, 0.46, 0.04], [0.14, 0.6, 0.05], [0.18, 0.92, 0.04]]} r={0.009} c="#e2701f" m={0} /></group>
    </group>
  );
};

// ------------------------------------------------------------------ the pedal rickshaw: passengers in front, the rider behind
export const Becak: React.FC<K> = ({c = '#c3262e', jarak}) => {
  const kuning = '#f2c230', a = -jarak / 0.34 / 2;
  return (
    <group>
      {[1, -1].map((s) => <group key={s}><RodaJari x={0.5} z={s * 0.54} r={0.35} jarak={jarak} n={32} tebal={0.02} c="#c9ced2" /><mesh position={[0.5, 0.35, s * 0.54]} rotation={[0, 0, 0.35]} castShadow><torusGeometry args={[0.385, 0.028, 6, 30, 2.5]} /><Mat c={kuning} r={0.35} /></mesh>
        {/* the painted side of the bench */}
        <Panel p={[[1.02, 0.42], [0.98, 0.56], [0.72, 0.62], [0.42, 0.72], [0.18, 1.06], [0.06, 1.1], [0.02, 0.5], [0.12, 0.38], [0.7, 0.34]]} w={0.035} z={s * 0.455} c={c} kasar={0.3} tumpul={0.012} /><Panel p={[[0.9, 0.46], [0.66, 0.54], [0.4, 0.62], [0.16, 0.9], [0.12, 0.52], [0.4, 0.42]]} w={0.012} z={s * 0.478} c={kuning} tumpul={0.004} /><Panel p={[[0.62, 0.48], [0.4, 0.56], [0.2, 0.74], [0.19, 0.55], [0.38, 0.47]]} w={0.012} z={s * 0.484} c="#2f8a5a" tumpul={0.004} />
        {[[0.1, 1.08, 0.08, 1.62], [0.45, 0.72, 0.62, 1.58]].map(([x0, y0, x1, y1]) => <Pipa key={x0} a={[x0, y0, s * 0.45]} b={[x1, y1, s * 0.5]} r={0.012} c="#c9ced2" m={0.6} />)}<Pipa a={[0.02, 0.4, s * 0.3]} b={[-0.42, 0.42, s * 0.03]} r={0.018} c={c} /></group>)}
      <Box p={[0.62, 0.36, 0]} s={[0.76, 0.04, 0.88]} c="#7a4a2c" /><Box p={[0.32, 0.6, 0]} s={[0.44, 0.13, 0.84]} c="#9c2f36" r={0.85} /><group position={[0.08, 0.9, 0]} rotation={[0, 0, 0.14]}><Box p={[0, 0, 0]} s={[0.1, 0.56, 0.86]} c="#9c2f36" r={0.85} /><Box p={[-0.07, 0, 0]} s={[0.035, 0.62, 0.92]} c={c} />{[-0.28, 0, 0.28].map((z) => <Box key={z} p={[0.052, 0, z]} s={[0.012, 0.5, 0.012]} c={kuning} shadow={false} />)}</group><Box p={[0.5, 0.48, 0]} s={[0.05, 0.24, 0.86]} c={c} />
      {/* the folding hood */}
      <Panel p={[[0.82, 1.55], [0.6, 1.66], [0.3, 1.7], [0.02, 1.62], [-0.12, 1.42], [-0.1, 1.38], [0.06, 1.55], [0.3, 1.64], [0.6, 1.61], [0.81, 1.52]]} w={1.1} c="#efe6cf" kasar={0.9} tumpul={0.012} />{[0.78, 0.45, 0.1].map((x, i) => <Pipa key={x} a={[x, [1.55, 1.665, 1.6][i], -0.56]} b={[x, [1.55, 1.665, 1.6][i], 0.56]} r={0.014} c="#8a5a34" m={0} />)}{Array.from({length: 13}, (_, i) => <Box key={i} p={[0.835, 1.5, -0.51 + i * 0.085]} s={[0.012, 0.09, 0.075]} c={i % 2 ? c : kuning} shadow={false} />)}
      {/* the cycle half: frame, saddle, chain wheel, bar */}
      <RodaJari x={-1.0} r={0.35} jarak={jarak} n={32} tebal={0.02} c="#c9ced2" /><mesh position={[-1.0, 0.35, 0]} rotation={[0, 0, 0.5]} castShadow><torusGeometry args={[0.385, 0.026, 6, 30, 2.6]} /><Mat c={c} r={0.35} /></mesh><Pipa a={[-0.02, 0.92, 0]} b={[-0.44, 0.36, 0]} r={0.02} c={c} /><Pipa a={[-0.06, 0.78, 0]} b={[-0.6, 0.8, 0]} r={0.018} c={c} /><Pipa a={[-0.62, 0.9, 0]} b={[-0.44, 0.36, 0]} r={0.018} c={c} />{[1, -1].map((s) => <group key={s}><Pipa a={[-0.44, 0.36, s * 0.04]} b={[-1.0, 0.35, s * 0.06]} r={0.012} c={c} /><Pipa a={[-0.6, 0.82, s * 0.02]} b={[-1.0, 0.35, s * 0.06]} r={0.011} c={c} /></group>)}
      <Panel p={[[-0.5, 0.97], [-0.6, 0.995], [-0.78, 1.02], [-0.8, 0.97], [-0.64, 0.95]]} w={0.18} c="#2b2320" kasar={0.8} tumpul={0.03} /><Pipa a={[-0.62, 0.88, 0]} b={[-0.64, 0.97, 0]} r={0.014} c="#b9bec3" /><Selang p={[[0.0, 1.04, -0.46], [-0.15, 1.1, -0.38], [-0.21, 1.115, 0], [-0.15, 1.1, 0.38], [0.0, 1.04, 0.46]]} r={0.017} c="#c9ced2" m={0.6} /><mesh position={[-0.44, 0.36, 0.05]}><torusGeometry args={[0.085, 0.008, 6, 24]} /><Mat c="#8b9197" m={0.6} /></mesh>{[0.4, 0.3].map((y, i) => <Pipa key={y} a={[-0.44, i ? 0.275 : 0.445, 0.05]} b={[-1.0, i ? 0.32 : 0.385, 0.05]} r={0.005} c="#55595f" />)}
      <group position={[-0.44, 0.36, 0]} rotation={[0, 0, a]}>{[1, -1].map((s) => <group key={s}><Pipa a={[0, 0, s * 0.075]} b={[0, s * 0.165, s * 0.085]} r={0.009} c="#b9bec3" m={0.6} /><group position={[0, s * 0.165, s * 0.13]} rotation={[0, 0, -a]}><Box p={[0, 0, 0]} s={[0.09, 0.022, 0.08]} c={HITAM} /></group></group>)}</group>
    </group>
  );
};

// ------------------------------------------------------------------ the horse and the andong
export const Kuda: React.FC<{jarak: number; c?: string; pakaian?: boolean}> = ({jarak, c = '#7b4a29', pakaian = true}) => {
  const surai = '#23160f', kuku = '#2a211c', f = jarak * 2.5, goyang = Math.sin(f * 2) * 0.02, jalan = jarak ? 1 : 0;
  const badan = useMemo(() => lonjong([[-0.7, 0.002, 0.002], [-0.67, 0.13, 0.12], [-0.52, 0.245, 0.2], [-0.25, 0.262, 0.222], [0.05, 0.262, 0.225], [0.32, 0.275, 0.205], [0.5, 0.21, 0.155], [0.6, 0.09, 0.08], [0.62, 0.002, 0.002]], {nu: 30, nv: 40}), []);
  const kaki = (x: number, z: number, fase: number, blk: boolean) => {
    const s = Math.sin(f + fase) * 0.42 * jalan, k = Math.max(Math.cos(f + fase), 0) * 0.75 * jalan;
    return (
      <group key={`${x}${z}`} position={[x, 0.93, z]} rotation={[0, 0, s]}><Ruas a={[0, 0.02, 0]} b={[blk ? -0.03 : 0, -0.4, 0]} r0={blk ? 0.125 : 0.1} r1={0.05} c={c} pipih={0.8} />
        <group position={[blk ? -0.03 : 0, -0.4, 0]} rotation={[0, 0, blk ? -k * 0.8 : -k]}><Ruas a={[0, 0, 0]} b={[0, -0.4, 0]} r0={0.047} r1={0.036} c={c} /><Bola p={[0, -0.4, 0]} s={0.044} c={surai} /><Ruas a={[0, -0.41, 0]} b={[0.03, -0.47, 0]} r0={0.035} r1={0.038} c={surai} /><Silinder p={[0.035, -0.5, 0]} r={0.056} r2={0.042} l={0.065} c={kuku} /></group></group>
    );
  };
  return (
    <group position={[0, goyang * 0.5 * jalan, 0]}>
      <group position={[0, 1.13, 0]} rotation={[0, 0, -Math.PI / 2]}><mesh geometry={badan} castShadow><Mat c={c} r={0.6} /></mesh></group>
      {kaki(0.4, 0.115, 0, false)}{kaki(0.4, -0.115, Math.PI, false)}{kaki(-0.47, 0.12, Math.PI * 1.5, true)}{kaki(-0.47, -0.12, Math.PI * 0.5, true)}
      <group position={[0.42, 1.2, 0]} rotation={[0, 0, goyang * 2 * jalan]}>
        <Ruas a={[0, 0, 0]} b={[0.33, 0.47, 0]} r0={0.2} r1={0.105} c={c} pipih={0.72} /><Ruas a={[0.33, 0.49, 0]} b={[0.42, 0.44, 0]} r0={0.115} r1={0.11} c={c} pipih={0.78} /><Ruas a={[0.4, 0.45, 0]} b={[0.61, 0.2, 0]} r0={0.105} r1={0.068} c={c} pipih={0.78} /><Bola p={[0.63, 0.175, 0]} s={[0.07, 0.065, 0.056]} c="#4a2c1a" />{[1, -1].map((s) => <group key={s}><mesh position={[0.315, 0.63, s * 0.052]} rotation={[s * 0.2, 0, -0.15]} castShadow><coneGeometry args={[0.032, 0.13, 10]} /><Mat c={c} /></mesh><Bola p={[0.465, 0.445, s * 0.082]} s={0.02} c="#0d0a08" kasar={0.1} /><Bola p={[0.668, 0.185, s * 0.034]} s={0.012} c="#1a100a" /></group>)}
        <Panel p={[[0.3, 0.64], [0.38, 0.58], [0.34, 0.54], [0.18, 0.42], [0.02, 0.2], [-0.12, 0.16], [-0.06, 0.3], [0.1, 0.5]]} w={0.05} c={surai} kasar={0.95} tumpul={0.018} />{[0, 1, 2].map((i) => <Bola key={i} p={[0.42 - i * 0.022, 0.56 - i * 0.025, 0]} s={[0.05, 0.028, 0.034]} c={surai} />)}
        {pakaian && <>{[1, -1].map((s) => <group key={s}><Box p={[0.445, 0.45, s * 0.103]} s={[0.075, 0.085, 0.008]} rot={[0, s * -0.35, -0.8]} c={HITAM} /><Pipa a={[0.36, 0.57, s * 0.078]} b={[0.575, 0.235, s * 0.064]} r={0.008} c={HITAM} /><Selang p={[[0.57, 0.23, s * 0.066], [0.3, 0.2, s * 0.17], [-0.2, 0.2, s * 0.24], [-1.3, 0.22, s * 0.2]]} r={0.007} c={HITAM} /></group>)}<mesh position={[0.53, 0.3, 0]} rotation={[Math.PI / 2, 0.86, 0]} scale={[1, 0.8, 1]}><torusGeometry args={[0.09, 0.014, 8, 24]} /><Mat c="#c3202a" /></mesh><Pipa a={[0.35, 0.6, 0]} b={[0.33, 0.74, 0]} r={0.007} /><Bola p={[0.325, 0.79, 0]} s={[0.036, 0.075, 0.036]} c="#d3232b" kasar={0.95} /></>}
      </group>
      <Selang p={[[-0.66, 1.24, 0], [-0.8, 1.18, 0], [-0.84, 0.95, 0], [-0.8, 0.66, 0]]} r={0.045} c={surai} m={0} />
      {pakaian && <><mesh position={[0.38, 1.13, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.8, 1.04, 1]}><torusGeometry args={[0.285, 0.026, 10, 36]} /><Mat c={HITAM} r={0.6} /></mesh><mesh position={[-0.02, 1.13, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.86, 1, 1]}><torusGeometry args={[0.27, 0.016, 8, 36]} /><Mat c={HITAM} /></mesh><Box p={[-0.02, 1.41, 0]} s={[0.17, 0.04, 0.24]} c="#c3202a" /></>}
    </group>
  );
};
export const Andong: React.FC<K> = ({c = '#17181b', jarak, lit}) => {
  const kuning = '#e9a91c', merah = '#a3262e';
  return (
    <group>
      <group position={[1.62, 0, 0]}><Kuda jarak={jarak} /></group>
      {[1, -1].map((s) => <group key={s}><RodaJari x={-1.42} z={s * 0.66} r={0.56} jarak={jarak} c={kuning} n={14} tebal={0.022} kayu /><RodaJari x={0.02} z={s * 0.6} r={0.42} jarak={jarak} c={kuning} n={12} tebal={0.022} kayu /><Selang p={[[-0.12, 0.62, s * 0.34], [0.5, 0.72, s * 0.34], [1.2, 0.98, s * 0.31], [2.05, 1.12, s * 0.29]]} r={0.027} c={kuning} m={0} />
        {/* leaf springs, side panels, lamps */}
        <Selang p={[[-1.75, 0.66, s * 0.5], [-1.42, 0.6, s * 0.5], [-1.08, 0.66, s * 0.5]]} r={0.022} c={HITAM} /><Panel p={[[-0.62, 0.72], [-0.7, 0.98], [-1.0, 1.08], [-1.62, 1.12], [-1.72, 1.4], [-1.84, 1.4], [-1.84, 0.76], [-1.6, 0.68]]} w={0.04} z={s * 0.52} c={c} kasar={0.25} tumpul={0.014} /><Panel p={[[-0.8, 0.8], [-1.05, 0.96], [-1.6, 1.0], [-1.7, 0.84], [-1.5, 0.77]]} w={0.01} z={s * 0.545} c={kuning} tumpul={0.003} /><Panel p={[[-0.92, 0.82], [-1.08, 0.92], [-1.56, 0.96], [-1.64, 0.85], [-1.5, 0.8]]} w={0.01} z={s * 0.55} c={c} tumpul={0.003} />
        <group position={[-0.34, 1.12, s * 0.5]}><Box p={[0, 0, 0]} s={[0.1, 0.15, 0.1]} c="#d9b252" m={0.5} e="#ffd890" ei={lit ? 2 : 0.15} /><Bola p={[0, 0.1, 0]} s={[0.06, 0.04, 0.06]} c="#d9b252" m={0.5} /></group>{[[-0.42, 0.95], [-1.78, 1.3]].map(([x, y]) => <Pipa key={x} a={[x, y, s * 0.5]} b={[x, 2.0, s * 0.53]} r={0.014} c="#d9b252" m={0.5} />)}</group>)}
      <Pipa a={[-1.42, 0.56, -0.66]} b={[-1.42, 0.56, 0.66]} r={0.03} c={HITAM} /><Pipa a={[0.02, 0.42, -0.6]} b={[0.02, 0.42, 0.6]} r={0.03} c={HITAM} /><Box p={[-0.86, 0.7, 0]} s={[1.98, 0.06, 0.98]} c={c} /><Box p={[0.02, 0.58, 0]} s={[0.3, 0.2, 0.5]} c={c} />
      <Box p={[-0.36, 0.94, 0]} s={[0.4, 0.46, 0.94]} c={c} r={0.3} /><Box p={[-0.36, 1.2, 0]} s={[0.42, 0.09, 0.96]} c={merah} r={0.85} /><Panel p={[[0.12, 0.7], [0.24, 1.0], [0.2, 1.02], [0.06, 0.74]]} w={0.94} c={c} tumpul={0.01} />
      <Box p={[-1.55, 1.02, 0]} s={[0.46, 0.12, 0.94]} c={merah} r={0.85} /><Box p={[-1.8, 1.28, 0]} s={[0.1, 0.5, 0.98]} c={merah} r={0.85} /><Box p={[-0.78, 1.0, 0]} s={[0.32, 0.1, 0.94]} c={merah} r={0.85} />
      <Panel p={[[-0.2, 1.96], [-0.5, 2.06], [-1.1, 2.1], [-1.7, 2.06], [-1.98, 1.94], [-1.7, 1.99], [-1.1, 2.04], [-0.5, 2.0]]} w={1.16} c={c} kasar={0.75} tumpul={0.015} />{[1, -1].map((s) => Array.from({length: 17}, (_, i) => <Box key={`${s}${i}`} p={[-0.27 - i * 0.103, 1.97 + Math.sin((i / 16) * Math.PI) * 0.07, s * 0.585]} s={[0.09, 0.11, 0.012]} c={i % 2 ? kuning : '#c3202a'} shadow={false} />))}
    </group>
  );
};
