import {useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {Box, Many, V3} from '../../kit3d/core';
import {Roda, Tabung} from '../../kit3d/kereta/badan';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Diri} from './kardus_keripik_gembung';
import {Di, GD, Jepitan, KeretaUtuh, L, LOK, O, Panggung, SELA, fr, mTangan, rY, sekali, tarno, titik} from './sawah_gerbong_copot';
import {mix, pose, sm} from './tikungan_rel_kampung';

// How the brakes work, told on the climb itself.
// beat 1: low along the whole train, one glowing pale-blue hose from the locomotive to the last wagon, air running
// through it; 2: close on Pak Tarno's hand pressing a red clothes peg open; 3: close on a turning wheel, the brake
// blocks held off it on both sides, the blue hose over it full.
// Exported: the glowing hose and the wheel with its blocks, for rem_menjepit_roda.

export const BIRU = '#1c93ee';
// a hose through p, lit from inside; k 1 = full of air, 0 = empty and grey
export const Nyala: React.FC<{p: V3[]; r: number; k?: number}> = ({p, r, k = 1}) => {
  const c = `#${new THREE.Color('#3b4046').lerp(new THREE.Color(BIRU), k).getHexString()}`;
  return <mesh><tubeGeometry args={[new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q)), false, 'catmullrom', 0.4), p.length * 8, r, 12]} /><meshStandardMaterial color={c} emissive="#0a6fe0" emissiveIntensity={0.7 * k} roughness={0.3} transparent opacity={mix(1, 0.82, k)} depthWrite={k < 0.05} /></mesh>;
};
// beads of air running along p, a bead every `jarak` metres, `geser` metres on
export const Butir: React.FC<{p: V3[]; geser: number; jarak?: number; r?: number}> = ({p, geser, jarak = 0.6, r = 0.05}) => {
  const n: number[] = [0]; for (let i = 1; i < p.length; i++) n.push(n[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]));
  const at: {p: V3}[] = [], T = n[n.length - 1]; let j = 0;
  for (let d = ((geser % jarak) + jarak) % jarak; d < T; d += jarak) { while (n[j + 1] < d) j++; const k = (d - n[j]) / (n[j + 1] - n[j]); at.push({p: [mix(p[j][0], p[j + 1][0], k), mix(p[j][1], p[j + 1][1], k), mix(p[j][2], p[j + 1][2], k)]}); }
  return <group renderOrder={2}><Many key={at.length} at={at}><sphereGeometry args={[r, 12, 10]} /><meshBasicMaterial color="#ffffff" toneMapped={false} transparent opacity={0.95} depthTest /></Many></group>;
};
const ZP = 1.62;
// along the near side of the whole train, dipping at each coupling
const pipaKereta = (hidung: number): V3[] => {
  const o: V3[] = []; let x = hidung;
  for (let i = 0; i < 8; i++) { const l = i ? GD : LOK, a = x - (i ? 0.35 : 1.4), b = x - l + 0.35; for (const q of [a, a - 0.8, (a + b) / 2, b + 0.8, b]) o.push([q, rY(q) + 0.95, ZP]); x -= l; if (i < 7) o.push([x - SELA / 2, rY(x) + 0.55, ZP - 0.1]); x -= SELA; }
  return o;
};

// ------------------------------------------------------------------ one wheel close by: a flat wagon drawn without its side
// frames, so the blocks show. x: the wheel's place on the climb; tutup 0-1: blocks off the wheel / pressed on it
const balok = () => sekali('balok', () => { const s = new THREE.Shape(), a = 0.62; s.absarc(0, 0, 0.605, -a, a, false); s.absarc(0, 0, 0.468, a, -a, true); s.closePath(); const g = new THREE.ExtrudeGeometry(s, {depth: 0.17, bevelEnabled: false, curveSegments: 16}); g.translate(0, 0, -0.085); return g; });
export const RodaDekat: React.FC<{x: number; spin: number; tutup: number; panas?: number}> = ({x, spin, tutup, panas = 0}) => {
  const jauh = mix(0.17, 0, tutup), h = GD / 2 - 2.1 + 1.1;  // the target wheel is the upper axle of the upper bogie
  const c = x - h, Y = (rY(c + 4.7) + rY(c - 4.7)) / 2, a = Math.atan2(rY(c + 4.7) - rY(c - 4.7), 9.4);
  return (
    <group position={[c, Y, 0]} rotation={[0, 0, a]}>
      <Box p={[0, 1.0, 0]} s={[GD, 0.26, 2.5]} c="#3a3f46" m={0.3} /><Box p={[0, 2.43, 0]} s={[12.19, 2.59, 2.44]} c="#2b6aa5" r={0.6} />
      {Array.from({length: 30}, (_, j) => <Box key={j} p={[-5.8 + j * 0.4, 2.43, 1.225]} s={[0.16, 2.3, 0.05]} c="#1f5284" r={0.7} shadow={false} />)}
      {[h, h - 2.2, -h, -h + 2.2].map((q, i) => (
        <group key={i}>
          <Roda x={q} spin={spin} />
          <group position={[q, 0.46, 0.84]} rotation={[0, 0, -spin]}>{[0, 1, 2].map((k) => <group key={k} rotation={[0, 0, (k * Math.PI * 2) / 3]}><Box p={[0.24, 0, 0]} s={[0.17, 0.06, 0.02]} c="#f4f1e6" e="#f4f1e6" ei={0.25} shadow={false} /></group>)}</group>
          {[1, -1].map((k) => <group key={k} position={[q + k * jauh, 0.46, 0.76]}><group rotation={[0, 0, k > 0 ? 0 : Math.PI]}><mesh geometry={balok()} castShadow><meshStandardMaterial color="#f08a1e" emissive={panas > 0 ? '#ff3a10' : '#f08a1e'} emissiveIntensity={0.18 + panas * 0.6} roughness={0.6} /></mesh></group>
            <Box p={[k * 0.66, 0.0, 0]} s={[0.14, 0.2, 0.15]} c="#565d65" m={0.4} /><Box p={[k * 0.69, 0.24, 0]} s={[0.07, 0.42, 0.09]} c="#565d65" m={0.4} /></group>)}
          <Tabung p={[q, 0.46, 0.83]} r={0.1} l={0.12} c="#6b7078" n={18} />
        </group>
      ))}
    </group>
  );
};
export const pipaRoda = (x: number): V3[] => Array.from({length: 13}, (_, i) => { const q = x - 3 + i * 0.5; return [q, rY(q) + 1.24, 1.42] as V3; });

// ------------------------------------------------------------------ the pinch, in the hand's own frame (tokoh.tsx): fingers
// down -y, palm towards +z, the thumb on -x. The peg stands on the palm's side, its mouth towards +z, its legs apart along y.
const SP = 1.6, TEKAN = 0.032;                    // the peg's size; how far under the spring the fingers press
const PUTAR: V3 = [0.25, 0, 0];                   // the wrist: palm up, bent back a little
const JP: V3 = [-0.028, -0.06, 0.036 + TEKAN * SP];
const QP = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, 0, 0)));
// two joints bringing a fingertip from its root to the point (y, z); arah 1 curls the fingers' way, -1 the thumb's way
const tekuk = (jari: THREE.Object3D, l: number, y: number, z: number, arah: 1 | -1) => {
  const A = l * 0.56, B = l * 0.38, dy = jari.position.y - y, dz = z - jari.position.z, D = Math.min(Math.hypot(dy, dz), A + B - 1e-4);
  const a = Math.acos((A * A + D * D - B * B) / (2 * A * D)), b = Math.PI - Math.acos((A * A + B * B - D * D) / (2 * A * B));
  jari.rotation.set(-(Math.atan2(dz, dy) - arah * a), 0, 0); jari.children[1].rotation.set(-arah * b, 0, 0);
};
// poses the right hand of the person inside: thumb and two fingers on the outer sides of the peg's legs, following them
const Mencubit: React.FC<{k: number; children: React.ReactNode}> = ({k, children}) => {
  const g = useRef<THREE.Group>(null), tangan = useRef<THREE.Object3D | null>(null);
  useLayoutEffect(() => {
    if (!tangan.current) g.current?.traverse((o) => { if (o.children.length === 7 && Math.abs(o.rotation.y - 1.1) < 1e-3) tangan.current = o; });
    const t = tangan.current; if (!t) return;
    const a = mix(0.13, -0.16, k), luar = (0.0092 + 0.004 * Math.cos(a) + TEKAN * Math.sin(a)) * SP, z = JP[2] - TEKAN * SP, [, , f0, f1, f2, f3, ibu] = t.children;
    t.rotation.set(...PUTAR);
    tekuk(f0, 0.054, JP[1] - luar - 0.0088, z, 1); tekuk(f1, 0.06, JP[1] - luar - 0.0088, z, 1); tekuk(ibu, 0.046, JP[1] + luar + 0.01, z, -1);
    [f2, f3].forEach((f, i) => { const q = 0.5 + 0.12 * i + 0.12 * k; f.rotation.set(-q, 0, 0); f.children[1].rotation.set(-q * 1.3, 0, 0); });
  });
  return <group ref={g}>{children}</group>;
};

export const selang_dan_jepitan = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = fr(s);
  if (beat === 2) {
    // his hand held out before the lens, seen from the thumb's side: thumb and fingers on the two legs of the peg,
    // pressing them together so the mouth opens; the train going by far behind
    const k = sm((u - 0.18) / 0.35), d: Diri = {hero: tarno(s), at: [40, 0, 24.5], ry: 1.3}, p = pose('berdiri', tl, {sh: [[0, 0.12], [-0.45, 0.02]], el: [-0.2, -1.6], pitch: 0.3, yaw: -0.2});
    const m = mTangan(d, p, -1).multiply(new THREE.Matrix4().makeRotationY(-1.1)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...PUTAR))), q = titik(m, [JP[0], JP[1], JP[2] + 0.03]);
    return {cam: L([q[0] + 0.1 - 0.05 * u, q[1] + 0.03, q[2] + 0.72 - 0.07 * u]), at: L([q[0] - 0.035, q[1] - 0.155, q[2]]), fov: 38, dalam: true,
      benda: <group position={O}><Panggung /><KeretaUtuh hidung={80 + 3 * tl} frame={frame} /><Mencubit k={k}><Badan d={d} p={p} expr="fokus" tl={tl} /></Mencubit><Di m={m}><group position={JP} quaternion={QP}><Jepitan buka={k} s={SP} nyala={0.25} /></group></Di></group>};
  }
  if (beat === 3) {
    const x = 6 + 2.4 * tl, P = pipaRoda(x);
    return {cam: L([x + 0.55 - 0.4 * u, rY(x) + 0.78, 4.5 - 0.25 * u]), at: L([x, rY(x) + 0.86, 0.75]), fov: 40, dalam: true,
      benda: <group position={O}><Panggung /><RodaDekat x={x} spin={x / 0.46} tutup={0} /><Nyala p={P} r={0.1} /><Butir p={P} geser={-2.2 * tl} jarak={0.36} r={0.052} /></group>};
  }
  const n = 92 + 3 * tl, P = pipaKereta(n), x = n + 3 - 24 * sm(u);
  return {cam: L([x, rY(x) + 0.75, 6.4 - 0.6 * u]), at: L([x - 9, rY(x - 9) + 1.15, 0.8]), fov: 52, dalam: true,
    benda: <group position={O}><Panggung /><KeretaUtuh hidung={n} frame={frame} /><Nyala p={P} r={0.13} /><Butir p={P} geser={7 * tl} jarak={0.85} r={0.09} /></group>};
};
