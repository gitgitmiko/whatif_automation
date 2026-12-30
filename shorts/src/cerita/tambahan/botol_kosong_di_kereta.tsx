import * as THREE from 'three';
import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Diri, GerbongEko, KURSI, MEJA, R, bayu, capai} from './kardus_keripik_gembung';
import {mix, mixV, pose, sm} from './tikungan_rel_kampung';

// The way home in the economy coach, Bayu at the window, his empty water bottle.
// beat 1: close on his hands screwing the cap tight on the clear, smooth bottle and standing it on the small table;
// 2: beside the bottle, looking out: hills, then flat rice fields, then the sea far off, while the bottle's side begins
// to sink in; he looks out and does not notice. The bottle is exported for the last shot.

const cache = new Map<string, THREE.BufferGeometry>();
const PROFIL: [number, number][] = [[0, 0.024], [0.004, 0.031], [0.012, 0.0335], [0.05, 0.0335], [0.075, 0.0322], [0.1, 0.0335], [0.135, 0.0335], [0.152, 0.031], [0.172, 0.02], [0.183, 0.0145], [0.2, 0.0135]];
const jari = (y: number) => { for (let i = 1; i < PROFIL.length; i++) if (y <= PROFIL[i][0]) { const [a, b] = [PROFIL[i - 1], PROFIL[i]]; return mix(a[1], b[1], (y - a[0]) / (b[0] - a[0])); } return 0.0135; };
// penyok: 0 smooth, 1 crushed by the air outside: three flutes folded in, the shoulder pulled down askew
const badan = (penyok: number) => {
  const k = `${penyok.toFixed(2)}`;
  if (!cache.has(k)) {
    const nu = 72, nv = 70, pos: number[] = [], idx: number[] = [];
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const y = (j / nv) * 0.2, a = (i / nu) * Math.PI * 2, tengah = Math.exp(-(((y - 0.088) / 0.05) ** 2)), pilin = a + (y - 0.08) * 5 * penyok;
      const lekuk = penyok * tengah * (0.3 + 0.34 * Math.cos(3 * pilin) ** 3 + 0.07 * Math.sin(y * 210 + a * 2)), r = jari(y) * (1 - lekuk) + 0.00035 * Math.sin(y * 520) * (y > 0.02 && y < 0.14 ? 1 : 0);
      pos.push(Math.cos(a) * r + penyok * 0.009 * sm((y - 0.07) / 0.1), y * (1 - 0.07 * penyok * sm(y / 0.15)), Math.sin(a) * r - penyok * 0.006 * sm((y - 0.07) / 0.1));
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); cache.set(k, g);
  }
  return cache.get(k)!;
};
// a clear plastic bottle, 21 cm, its foot at the origin; putar: the cap's turn, angkat: metres it stands off
export const Botol: React.FC<{penyok?: number; putar?: number; angkat?: number}> = ({penyok = 0, putar = 0, angkat = 0}) => {
  const g = badan(Math.round(penyok * 50) / 50), y = 0.2 * (1 - 0.07 * penyok) + angkat;
  return (
    <group>
      <mesh geometry={g} renderOrder={2}><meshStandardMaterial color="#8fcdea" transparent opacity={0.3} roughness={0.08} metalness={0.15} side={THREE.BackSide} depthWrite={false} /></mesh>
      <mesh geometry={g} renderOrder={3} castShadow><meshPhysicalMaterial color="#c9ebfa" transparent opacity={0.42} roughness={0.1} metalness={0.1} clearcoat={1} clearcoatRoughness={0.08} depthWrite={false} /></mesh>
      <mesh position={[0, 0.003, 0]}><cylinderGeometry args={[0.03, 0.026, 0.005, 28]} /><meshStandardMaterial color="#7fc3e4" transparent opacity={0.6} roughness={0.2} /></mesh>
      <group position={[penyok * 0.009, y, -penyok * 0.006]} rotation={[penyok * -0.1, putar, penyok * -0.14]}>
        <mesh position={[0, 0.002, 0]} castShadow><cylinderGeometry args={[0.0165, 0.0168, 0.021, 26]} /><meshStandardMaterial color="#1f6fd0" roughness={0.45} /></mesh>
        {Array.from({length: 14}, (_, i) => <mesh key={i} position={[Math.cos(i * 0.449) * 0.0168, 0.002, Math.sin(i * 0.449) * 0.0168]} rotation={[0, -i * 0.449, 0]}><boxGeometry args={[0.0018, 0.018, 0.0026]} /><meshStandardMaterial color="#1857a8" roughness={0.5} /></mesh>)}
      </group>
    </group>
  );
};
export const TEMPAT_BOTOL: V3 = [MEJA[0] + 0.03, MEJA[1], MEJA[2] + 0.06];

export const botol_kosong_di_kereta = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'lega', d: Diri = {hero: bayu(s), at: R(KURSI.p), ry: KURSI.ry};
  if (beat === 2) {
    const p = pose('duduk', tl, {yaw: 0.95 + 0.04 * Math.sin(tl), pitch: 0.02}), at = R([-0.2, 0.98, -1.42]);
    return {cam: R([mix(0.92, 0.84, u), mix(1.16, 1.12, u), mix(-0.2, -0.28, u)]), at, fov: 56, dalam: true,
      benda: (
        <GerbongEko tl={tl} jalan={mix(0, 420, u)} lintas>
          <Badan d={d} p={p} expr={expr} tl={tl} nama="duduk" />
          <group position={R(TEMPAT_BOTOL)} scale={1.25}><Botol penyok={0.42 * sm((u - 0.35) / 0.6)} /></group>
        </GerbongEko>
      )};
  }
  // beat 1: the cap goes round in three turns of the wrist, then the bottle over to the table
  const t = Math.min(u / 0.5, 1), putar = -(Math.floor(t * 3) + sm(((t * 3) % 1) / 0.7)) * 1.5, k = sm((u - 0.55) / 0.27), lepas = sm((u - 0.86) / 0.12);
  const B = mixV([0.0, 0.7, -1.02], TEMPAT_BOTOL, k), y = B[1] + 0.1 * Math.sin(k * Math.PI), pegang: V3 = [B[0] - 0.035 - 0.07 * lepas, y + 0.1 + 0.05 * lepas, B[2] - 0.03], g = 0.012 * Math.sin(putar * 4);
  const p0 = pose('duduk', tl, {pitch: 0.32, yaw: 0.05, lean: mix(0.04, 0.16, k)});
  const p = capai(d, capai(d, p0, 1, R(pegang)), -1, R([mix(B[0] - 0.045, -0.2, k), mix(y + 0.275, 0.78, k) + g, mix(B[2] + 0.035, -0.86, k) + g]));
  return {cam: R([mix(0.86, 0.78, sm(u)), mix(1.22, 1.26, u), mix(-0.46, -0.42, u)]), at: R([mix(-0.1, 0.11, k), mix(0.97, 0.95, k), -1.08]), fov: 46, dalam: true,
    benda: (
      <GerbongEko tl={tl} jalan={90 + 14 * tl} bukit={1}>
        <Badan d={d} p={p} expr={expr} tl={tl} nama="duduk" />
        <group position={R([B[0], y, B[2]])} scale={1.25}><Botol putar={putar} angkat={0.006 * (1 - t)} /></group>
      </GerbongEko>
    )};
};
