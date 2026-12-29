import * as THREE from 'three';
import {RodaJari} from '../../kit3d/kendaraan/bodi';
import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {CELAH, Panggung, RY_REL, W, rel} from './perlintasan_serong_atas';
import {cl, mix, sm} from './tikungan_rel_kampung';

// Why the groove is there, close up on the crossing's own rail in soft morning light, nobody about.
// beat 1: low along the rail, one railway wheel rolls slowly on it, its lip (painted red to be seen) running in the
// groove; 2: from above, the wheel is gone, a motorcycle's wheel comes almost along the rail and slips into the groove;
// 3: low from the side, the same wheel comes square to the rail and rolls over the groove without noticing.
// All in the rail's own frame: x along it, z across (this rail at -0.75, its groove at -CELAH).

// a railway wheel, y its axle: tread 0.46 m, its lip 3 cm bigger on the inner side
const R = 0.46;
const PROFIL = (p: [number, number][]) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 72);
const PIRINGAN = PROFIL([[0, -0.09], [0.1, -0.09], [0.12, -0.03], [0.34, -0.02], [0.375, -0.062], [R, -0.062], [R + 0.004, 0.048], [0.375, 0.052], [0.34, 0.015], [0.12, 0.03], [0.1, 0.06], [0, 0.06]]);
const BIBIR = PROFIL([[0.375, 0.05], [R + 0.004, 0.048], [R + 0.02, 0.058], [R + 0.034, 0.07], [R + 0.034, 0.084], [R + 0.024, 0.092], [0.375, 0.092]]);
const RodaKereta: React.FC<{a: number}> = ({a}) => (
  <group position={[a, R + 0.004, -0.75]} rotation={[0, 0, -a / R]}><group rotation={[Math.PI / 2, 0, 0]}>
    <mesh geometry={PIRINGAN} castShadow><meshStandardMaterial color="#8d939a" metalness={0.45} roughness={0.38} side={THREE.DoubleSide} /></mesh>
    <mesh geometry={BIBIR} castShadow><meshStandardMaterial color="#e2412f" metalness={0.2} roughness={0.4} side={THREE.DoubleSide} /></mesh>
    {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} position={[Math.cos(i * 1.047) * 0.23, 0.02, Math.sin(i * 1.047) * 0.23]}><cylinderGeometry args={[0.04, 0.04, 0.05, 20]} /><meshStandardMaterial color="#3a3e44" roughness={0.6} /></mesh>)}
    <mesh position={[0, 0.2, 0]} castShadow><cylinderGeometry args={[0.075, 0.075, 0.3, 24]} /><meshStandardMaterial color="#5a5f66" metalness={0.4} roughness={0.45} /></mesh>
  </group></group>
);
// a motorcycle's wheel (kit3d/kendaraan) touching the ground at p, heading along `arah`
const Ban: React.FC<{p: V3; arah: number; jarak: number; miring?: number}> = ({p, arah, jarak, miring = 0}) => (
  <group position={p} rotation={[miring, arah, 0, 'YXZ']}><RodaJari x={0} r={0.295} jarak={jarak} n={28} tebal={0.036} c="#c4c9cd" /></group>
);

export const celah_rel_penjelas = (s: ShotIn): ShotOut => {
  const {tl, u} = s, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  const di = (anak: React.ReactNode) => <Panggung frame={frame} pembeli={[]} penjual={false}><group rotation={[0, RY_REL, 0]}>{anak}</group></Panggung>;
  if (beat === 2) {
    // sixteen degrees off the rail: over its head, into the groove, and led along it
    const v = cl(u / 0.7), jalan = mix(-1.35, 0.75, v * (2 - v) * 0.6 + v * 0.4), sudut = -0.28;
    const masuk = sm((jalan + 0.12) / 0.2), x = jalan, z = jalan < 0 ? -CELAH + jalan * Math.tan(0.28) : -CELAH;
    const arah = mix(sudut, 0, sm(jalan / 0.25)), jatuh = -0.085 * masuk + 0.004;
    return {cam: W(rel(mix(0.4, 1.3, sm(u)), 0.0, 1.8 - 0.15 * u)), at: W(rel(mix(-0.4, 0.75, sm(u)), -0.74, 0.16)), fov: 44, benda: di(<Ban p={[x, jatuh, z]} arah={arah} jarak={jalan} miring={0.1 * Math.sin(tl * 16) * masuk * (1 - u)} />)};
  }
  if (beat === 3) {
    // square to the rail: a small nod at the head and the groove, no more
    // the camera glides along with the wheel, which stays in frame from the first word to the last
    const z = mix(-1.35, 0.05, u), ikut = mix(-1.2, -0.12, u), d = z + CELAH, y = -0.012 * Math.exp(-((d / 0.05) ** 2)) + 0.004;
    return {cam: W(rel(2.3, ikut + 0.75, 0.55)), at: W(rel(-0.1, ikut, 0.2)), fov: 42, benda: di(<Ban p={[-0.1, y, z]} arah={-Math.PI / 2} jarak={z} />)};
  }
  const a = -0.55 + 0.32 * tl;
  return {cam: W(rel(1.35 - 0.1 * u, -0.22 - 0.05 * u, 0.3)), at: W(rel(-0.2, -0.735, 0.17)), fov: 42, benda: di(<RodaKereta a={a} />)};
};
