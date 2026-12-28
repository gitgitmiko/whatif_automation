import * as THREE from 'three';
import {Box, V3} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {Ekonomi, Panggung, YR, cabang} from './kereta_belok_cabang';
import {keLokal} from './udin_berdiri_panik';
import {Sosok, dariLokal, mix, pose, raih, sm} from './tikungan_rel_kampung';

// The cab of the economy train's CC203, midday, coming up to the switch (kereta_belok_cabang's stage). From behind
// the driver's shoulder: the desk with its levers, buttons and the speed dial, no steering wheel anywhere; his right
// hand calmly eases the power handle back a notch, the needle sinks slowly, and the switch shows through the windscreen.
// The cab inside is drawn here in the locomotive's own frame (x towards the nose, y over the rail head), within its body.

const MASINIS: Hero3D = {pemeran: 'masinis'};
const KURSI: V3 = [5.35, 1.42, -0.48];
const PANEL = {x: 6.22, y: 2.22, miring: 0.42};   // the desk's sloping face, turned up towards the driver
const TUAS_Z = -0.02, REM_Z = -0.98;
// a point on the sloping face: d along it (+ towards the windscreen), z across, h off it
const diPanel = (d: number, z: number, h = 0): V3 => {
  const c = Math.cos(PANEL.miring), s = Math.sin(PANEL.miring);
  return [PANEL.x + d * c - h * s, PANEL.y + d * s + h * c, z];
};
const Kabin: React.FC<{v: number; tuas: number}> = ({v, tuas}) => {
  const jarum = 2.3 - (v / 120) * 4.6;  // the needle: 0 km/h low on the left, round to 120 on the right
  const pivot = diPanel(-0.2, TUAS_Z, 0.02);
  return (
    <group>
      {/* the cab's shell: floor, roof, back wall, sides with windows, the windscreen's frame */}
      <Box p={[5.2, 1.39, 0]} s={[3.4, 0.06, 2.5]} c="#4a4f55" />
      <Box p={[5.2, 3.5, 0]} s={[3.4, 0.06, 2.6]} c="#d9dde2" />
      <Box p={[3.52, 2.45, 0]} s={[0.06, 2.1, 2.6]} c="#c7ccd2" />
      <Box p={[3.55, 2.45, 0.2]} s={[0.07, 1.8, 0.7]} c="#9aa2a9" />
      {[1, -1].map((k) => (
        <group key={k}>
          <Box p={[5.2, 1.86, k * 1.28]} s={[3.4, 0.9, 0.05]} c="#b5bbc2" />
          <Box p={[5.2, 3.33, k * 1.28]} s={[3.4, 0.36, 0.05]} c="#b5bbc2" />
          {[3.62, 4.7, 6.55].map((x) => <Box key={x} p={[x, 2.73, k * 1.28]} s={[x > 6 ? 0.6 : 0.14, 0.86, 0.06]} c="#9aa2a9" />)}
        </group>
      ))}
      <Box p={[6.86, 1.85, 0]} s={[0.06, 0.9, 2.5]} c="#b5bbc2" />
      <Box p={[6.78, 3.38, 0]} s={[0.06, 0.26, 2.5]} c="#1b1f24" />
      <Box p={[6.82, 2.8, 0]} s={[0.07, 0.95, 0.12]} c="#1b1f24" />
      <Box p={[6.83, 2.3, 0]} s={[0.07, 0.07, 2.5]} c="#1b1f24" />
      {[1.22, -1.22].map((z) => <Box key={z} p={[6.82, 2.8, z]} s={[0.07, 0.95, 0.1]} c="#1b1f24" />)}
      <mesh position={[6.8, 2.8, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[2.4, 0.95]} /><meshBasicMaterial color="#cfe6f2" transparent opacity={0.06} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      {/* the desk: a block under the windscreen, its face sloping up towards the driver */}
      <Box p={[6.45, 1.82, -0.42]} s={[0.75, 0.8, 1.7]} c="#2b3139" />
      <group position={[PANEL.x, PANEL.y, -0.42]} rotation={[0, 0, PANEL.miring]}><Box p={[0, 0, 0]} s={[0.62, 0.05, 1.7]} c="#353c45" /></group>
      {/* the speed dial with its needle, two small dials, a row of buttons, the lamps */}
      <group position={diPanel(0.08, -0.48, 0.03)} rotation={[0, 0, PANEL.miring]}>
        <group rotation={[-Math.PI / 2, 0, -Math.PI / 2]}>
          <mesh><circleGeometry args={[0.105, 32]} /><meshBasicMaterial color="#f4f4ee" /></mesh>
          <mesh position={[0, 0, -0.002]}><circleGeometry args={[0.122, 32]} /><meshBasicMaterial color="#111" /></mesh>
          {Array.from({length: 13}, (_, i) => { const a = 2.3 - (i / 12) * 4.6; return <mesh key={i} position={[Math.cos(a) * 0.088, Math.sin(a) * 0.088, 0.001]} rotation={[0, 0, a]}><planeGeometry args={[i % 3 ? 0.012 : 0.024, 0.004]} /><meshBasicMaterial color="#111" /></mesh>; })}
          <group rotation={[0, 0, jarum]}><mesh position={[0.042, 0, 0.003]}><planeGeometry args={[0.09, 0.007]} /><meshBasicMaterial color="#d7262c" /></mesh></group>
          <mesh position={[0, 0, 0.004]}><circleGeometry args={[0.012, 12]} /><meshBasicMaterial color="#222" /></mesh>
          {[-0.2, 0.2].map((x) => <group key={x} position={[x, -0.02, 0]}><mesh><circleGeometry args={[0.055, 24]} /><meshBasicMaterial color="#e9e9e2" /></mesh><mesh position={[0.012, 0.012, 0.002]} rotation={[0, 0, 0.8]}><planeGeometry args={[0.045, 0.005]} /><meshBasicMaterial color="#111" /></mesh></group>)}
        </group>
      </group>
      {[['#2ecc71', -0.95], ['#f1c40f', -0.85], ['#e74c3c', -0.75], ['#3498db', -0.2], ['#ecf0f1', -0.1]].map(([c, z], i) => (
        <mesh key={i} position={diPanel(-0.14, z as number, 0.025)} rotation={[0, 0, PANEL.miring]}><cylinderGeometry args={[0.02, 0.02, 0.02, 12]} /><meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={i < 3 ? 0.6 : 0.2} /></mesh>
      ))}
      {/* the power handle, eased back (tuas), and the brake handle on the left */}
      <group position={pivot} rotation={[0, 0, PANEL.miring - tuas]}>
        <Box p={[0, 0.12, 0]} s={[0.025, 0.24, 0.025]} c="#9aa2a9" m={0.6} />
        <mesh position={[0, 0.25, 0]}><sphereGeometry args={[0.035, 14, 10]} /><meshStandardMaterial color="#111" roughness={0.4} /></mesh>
      </group>
      <Box p={diPanel(-0.2, TUAS_Z, 0.0)} s={[0.18, 0.03, 0.08]} rot={[0, 0, PANEL.miring]} c="#1b1f24" />
      <group position={diPanel(-0.18, REM_Z, 0.02)} rotation={[0, 0, PANEL.miring + 0.4]}>
        <Box p={[0, 0.1, 0]} s={[0.025, 0.2, 0.025]} c="#9aa2a9" m={0.6} />
        <Box p={[0, 0.2, 0]} s={[0.05, 0.04, 0.09]} c="#c0392b" />
      </group>
      {/* the driver's chair */}
      <Box p={[KURSI[0], KURSI[1] + 0.4, KURSI[2]]} s={[0.46, 0.08, 0.46]} c="#30343a" r={0.8} />
      <Box p={[KURSI[0] - 0.25, KURSI[1] + 0.75, KURSI[2]]} s={[0.08, 0.66, 0.46]} c="#30343a" r={0.8} />
      <Box p={[KURSI[0], KURSI[1] + 0.2, KURSI[2]]} s={[0.12, 0.38, 0.12]} c="#555" />
      <pointLight position={[5.0, 3.3, 0]} intensity={3} distance={5} color="#fff2dc" />
    </group>
  );
};

export const kabin_tanpa_setir = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, frame = Math.round(tl * 30);
  const f = 24 + mix(5, 3.6, u) * tl;
  // where the locomotive stands (as KeretaIndonesia places its first unit)
  const a = cabang(f - 2.96), b = cabang(f - 14.13 + 2.96), yaw = Math.atan2(a.x - b.x, b.z - a.z), ry = Math.PI / 2 - yaw;
  const pos: V3 = [(a.x + b.x) / 2, YR, (a.z + b.z) / 2], W = (l: V3): V3 => dariLokal(pos, ry, l);
  const tuas = 0.32 * sm((u - 0.15) / 0.4), v = 38 - 9 * sm((u - 0.25) / 0.75);
  // his right hand on the handle's knob as it comes back
  const pivot = diPanel(-0.2, TUAS_Z, 0.02), ang = PANEL.miring - tuas;
  const knob: V3 = [pivot[0] - 0.25 * Math.sin(ang), pivot[1] + 0.25 * Math.cos(ang), pivot[2]];
  const pM = raih(pose('duduk', tl, {yaw: 0.05, pitch: 0.05}), -1, keLokal(KURSI, Math.PI / 2, [knob[0], knob[1] + 0.03, knob[2] + 0.07]));
  return {cam: W([4.6 + 0.12 * u, 3.08, -0.02]), at: W([9.5, 2.3 - 0.1 * u, -0.32]), fov: 56, palang: 1, dalam: true,
    benda: (
      <group>
        <Panggung set={1} frame={frame} />
        <Ekonomi f={f} frame={frame} />
        <group position={pos} rotation={[0, ry, 0]}>
          <Kabin v={v} tuas={tuas} />
          <Sosok hero={MASINIS} p={pM} expr="fokus" at={KURSI} ry={Math.PI / 2} tl={tl} />
        </group>
      </group>
    )};
};
