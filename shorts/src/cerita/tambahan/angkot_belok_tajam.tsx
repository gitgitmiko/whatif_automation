import * as THREE from 'three';
import {Box, V3} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {Panggung, Sosok, W, XS, dariLokal, mix, pose, sm} from './tikungan_rel_kampung';

// The comparison: inside a blue angkot taking a sharp right turn at the crossroads where the kampung road meets the
// crossing road (tikungan_rel_kampung's stage), midday. The lens sits on the back seat facing forward and turns with
// the van. All the passengers on the two side benches sway together to the outside of the turn (left), a shopping
// bag slides along the seat, the driver winds the wheel round. Pushed, not thrown: nobody falls.
// The van's inside is a set: blue panels, red vinyl benches, the windows open to the street.

const LANTAI = 0.36, DUDUK = LANTAI + 0.47, ATAP = 1.84, HW = 0.84;
// the turn: northbound up the kampung road's left lane (x = -5.5), right into the crossing road's westbound lane
const RB = 5.5, CX = -5.5 - RB, CZ = XS - 4.5;
const posAngkot = (phi: number) => ({p: [CX + RB * Math.cos(phi), 0, CZ + RB * Math.sin(phi)] as V3, ry: Math.atan2(-Math.cos(phi), -Math.sin(phi))});
const IBU: Hero3D[] = [{pemeran: 'ibu_pedagang'}, {pemeran: 'ibu', seragam: '#3aa38a', hijab: '#f4f0e6'}, {pemeran: 'pekerja_kantoran'}, {pemeran: 'nenek'}];

const Kabin: React.FC<{tl: number; k: number; dorong: number; setir: number}> = ({tl, k, dorong, setir}) => {
  const ayun = (lean: number, at: V3, children: React.ReactNode, key: string) => (
    <group key={key} position={[at[0], DUDUK, at[2]]} rotation={[-lean, 0, 0]}><group position={[0, -DUDUK, 0]}>{children}</group></group>
  );
  const panel = '#3f8fd0', putih = '#eef2f4';
  const kaca = (x: number, w: number, z: number, key: string) => (
    <group key={key}>
      <mesh position={[x, 1.38, z]}><planeGeometry args={[w, 0.5]} /><meshStandardMaterial color="#cfe3ee" transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    </group>
  );
  return (
    <group>
      {/* floor, roof, walls with their window gaps */}
      <Box p={[0, LANTAI - 0.03, 0]} s={[4.0, 0.06, HW * 2]} c="#2b2d30" r={0.9} />
      <Box p={[0, ATAP + 0.02, 0]} s={[4.0, 0.04, HW * 2]} c="#e9e3d2" r={0.8} />
      {[1, -1].map((side) => (
        <group key={side}>
          <Box p={[-0.7, (LANTAI + 1.12) / 2, side * HW]} s={[2.6, 1.12 - LANTAI, 0.04]} c={panel} r={0.6} />
          <Box p={[-0.7, (1.64 + ATAP) / 2, side * HW]} s={[2.6, ATAP - 1.64, 0.04]} c={putih} r={0.6} />
          {[-1.98, -1.17, -0.37, 0.5].map((x) => <Box key={x} p={[x, 1.38, side * HW]} s={[0.1, 0.52, 0.05]} c={panel} r={0.6} />)}
          {kaca(-1.57, 0.7, side * HW, 'a')}{kaca(-0.77, 0.7, side * HW, 'b')}
          {side > 0 && kaca(0.06, 0.78, side * HW, 'c')}
          {side < 0 && <Box p={[0.06, (LANTAI + 1.12) / 2, side * HW]} s={[0.01, 0.01, 0.01]} c={panel} />}
          {/* red vinyl bench along the side */}
          <Box p={[-0.8, DUDUK - 0.06, side * (HW - 0.22)]} s={[2.1, 0.1, 0.4]} c="#a3343a" r={0.5} />
          <Box p={[-0.8, (LANTAI + DUDUK - 0.1) / 2, side * (HW - 0.22)]} s={[2.0, DUDUK - 0.1 - LANTAI, 0.34]} c="#3a3d42" m={0.4} />
          <Box p={[-0.8, 1.05, side * (HW - 0.04)]} s={[2.1, 0.36, 0.06]} c="#8c2e33" r={0.5} />
        </group>
      ))}
      {/* the rail to hold, along the roof */}
      {[1, -1].map((side) => <mesh key={side} position={[-0.6, ATAP - 0.12, side * 0.45]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.014, 0.014, 2.6, 8]} /><meshStandardMaterial color="#c9ced2" metalness={0.8} roughness={0.3} /></mesh>)}
      {/* the front: driver's seat, dashboard, wheel, windscreen frame */}
      <Box p={[1.62, 0.98, 0]} s={[0.4, 0.22, HW * 2]} c="#22252a" r={0.6} />
      <Box p={[1.85, 1.42, 0]} s={[0.04, 0.05, HW * 2]} c="#22252a" />
      <Box p={[1.82, ATAP - 0.05, 0]} s={[0.1, 0.1, HW * 2]} c={panel} />
      {[1, -1].map((side) => <Box key={side} p={[1.75, 1.45, side * (HW - 0.03)]} s={[0.08, 0.85, 0.06]} rot={[0, 0, -0.35]} c={panel} />)}
      <Box p={[1.0, DUDUK - 0.06, 0.4]} s={[0.45, 0.1, 0.48]} c="#2e3136" r={0.8} />
      <Box p={[0.78, 0.86, 0.4]} s={[0.06, 0.1, 0.44]} c="#2e3136" r={0.8} />
      <group position={[1.42, 1.15, 0.4]} rotation={[0, 0, 0.55]}>
        <group rotation={[0, setir, 0]}>
          <mesh><torusGeometry args={[0.19, 0.018, 8, 28]} /><meshStandardMaterial color="#141517" roughness={0.6} /></mesh>
          {[0, 2.1, 4.2].map((a) => <Box key={a} p={[Math.cos(a) * 0.09, 0, Math.sin(a) * 0.09]} s={[0.18, 0.015, 0.03]} rot={[0, -a, 0]} c="#141517" />)}
        </group>
      </group>
      {/* a dangling air freshener on the mirror */}
      <group position={[1.7, ATAP - 0.12, 0]} rotation={[0, 0, -dorong * 0.6]}><Box p={[0, -0.12, 0]} s={[0.005, 0.2, 0.005]} c="#111" /><Box p={[0, -0.25, 0]} s={[0.06, 0.08, 0.01]} c="#f2c214" /></group>
      {/* the driver */}
      {ayun(dorong * 0.35, [1.0, 0, 0.4], <Sosok hero={{pemeran: 'bapak_kampung'}} nama="menyetir" p={pose('menyetir', tl, {yaw: 0.25 * k})} expr="fokus" at={[1.0, LANTAI, 0.4]} ry={Math.PI / 2} tl={tl} />, 'sopir')}
      {/* the passengers: right bench (z +) facing left, left bench facing right; all pushed towards -z */}
      {[[-0.75, 1], [0.12, 1], [-0.4, -1], [0.2, -1]].map(([x, side], i) =>
        ayun(dorong * (side > 0 ? 0.6 : 0.4), [x, 0, side * (HW - 0.32)],
          <Sosok hero={IBU[i]} p={pose('duduk', tl + i, {yaw: -0.3 * dorong * side, pitch: 0.05})} expr={dorong > 0.4 ? 'kaget' : 'biasa'} at={[x, LANTAI, side * (HW - 0.32)]} ry={side > 0 ? Math.PI : 0} tl={tl + i * 0.4} />, `p${i}`))}
      {/* the shopping bag on the right bench sliding towards the aisle */}
      <group position={[-0.32, DUDUK - 0.01, HW - 0.25 - 0.22 * dorong]} rotation={[-0.45 * dorong, 0.2, 0]}>
        <Box p={[0, 0.16, 0]} s={[0.3, 0.32, 0.16]} c="#e8e8e2" r={0.8} />
        <Box p={[0, 0.25, 0]} s={[0.31, 0.06, 0.17]} c="#d23a3a" r={0.8} />
        {[0.08, -0.08].map((x) => <Box key={x} p={[x, 0.36, 0]} s={[0.015, 0.1, 0.015]} c="#e8e8e2" />)}
        <mesh position={[0.05, 0.34, 0.03]}><sphereGeometry args={[0.05, 10, 8]} /><meshStandardMaterial color="#e5932a" /></mesh>
        <Box p={[-0.07, 0.36, -0.02]} s={[0.04, 0.14, 0.04]} c="#4aa64a" />
      </group>
    </group>
  );
};

export const angkot_belok_tajam = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl;
  const phi = mix(0.05, 1.45, sm(u * 0.95 + 0.03)), A = posAngkot(phi);
  // how hard the turn pushes: up quickly as the wheel goes round, easing at the end
  const dorong = sm(u / 0.3) * (1 - 0.35 * sm((u - 0.75) / 0.25)), setir = -2.4 * sm(u / 0.35) * (1 - 0.3 * sm((u - 0.7) / 0.3));
  const ke = (l: V3) => W(dariLokal(A.p, A.ry, l));
  const shake = 0.006 * Math.sin(tl * 23);
  return {
    cam: ke([-1.95, 1.5 + shake, -0.05]), at: ke([1.7, 1.05, 0.08 - 0.1 * dorong]), fov: 92,
    benda: (
      <Panggung tl={tl}>
        <group position={A.p} rotation={[0, A.ry, 0]}><Kabin tl={tl} k={u} dorong={dorong} setir={setir} /></group>
      </Panggung>
    ),
  };
};
