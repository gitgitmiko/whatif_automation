import * as THREE from 'three';
import {Box, V3} from '../../kit3d/core';
import {PANGGUNG} from '../../kit3d/ruang';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Bungkus, Diri, Kardus, R, WARNA, bayu, capai, wati} from './kardus_keripik_gembung';
import {RuangGunung} from './ruang_tunggu_pemesan_curiga';
import {mix, pose, sm} from './tikungan_rel_kampung';

// The mountain station's waiting hall, its glass doors to the platform open.
// beat 1: out through the doors: the passenger train standing lit at the platform, the horn speaker on the wall shaking
// with the bell, Bayu in front turning his head to it; 2: low along a wooden bench: Bu Wati's two hands shove the box
// at the lens, a swollen bag rolls off to the bench's edge.

// a grey horn speaker on the wall, its mouth towards +z, sound rings leaving it
const Pengeras: React.FC<{tl: number}> = ({tl}) => {
  const g = 0.012 * Math.sin(tl * 70);
  return (
    <group position={[1.62 + g, 2.32 + g * 0.7, -3.15]} rotation={[0.12, 0.25, 0]}>
      <Box p={[-g, 0, -0.24]} s={[0.12, 0.2, 0.06]} c="#5b6167" />
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.2, 0.05, 0.3, 26, 1, true]} /><meshStandardMaterial color="#e4e6e2" roughness={0.5} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0, 0.15]}><torusGeometry args={[0.2, 0.014, 8, 30]} /><meshStandardMaterial color="#c2c6c4" roughness={0.5} /></mesh>
      <mesh position={[0, 0, 0.0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.055, 0.07, 0.12, 16]} /><meshStandardMaterial color="#8f979c" roughness={0.5} /></mesh>
      {[0, 1, 2].map((k) => { const q = (tl * 1.6 + k / 3) % 1; return <mesh key={k} position={[0, 0, 0.18 + q * 0.4]}><torusGeometry args={[0.2 + q * 0.26, 0.012, 6, 34]} /><meshBasicMaterial color="#ffd21f" transparent opacity={0.9 * (1 - q)} /></mesh>; })}
    </group>
  );
};
// two glass leaves slid aside in the doorway to the platform
const PintuKaca: React.FC = () => (
  <group>{[1.5, 4.5].map((x) => (
    <group key={x} position={[x, 1.28, -3.56]}>
      <mesh><planeGeometry args={[0.72, 2.5]} /><meshStandardMaterial color="#bfe0ec" transparent opacity={0.28} roughness={0.05} metalness={0.3} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      {[-0.36, 0.36].map((k) => <Box key={k} p={[k, 0, 0]} s={[0.05, 2.5, 0.05]} c="#c9ced1" m={0.4} />)}{[-1.24, 1.24].map((k) => <Box key={k} p={[0, k, 0]} s={[0.72, 0.05, 0.05]} c="#c9ced1" m={0.4} />)}
      <Box p={[x < 3 ? 0.27 : -0.27, -0.1, 0.05]} s={[0.03, 0.4, 0.04]} c="#5b6167" m={0.5} />
    </group>))}
  </group>
);
// the long bench: slats along x, its top at 0.45
const TOP = 0.45;
export const Bangku: React.FC<{L?: number}> = ({L = 2.2}) => (
  <group>
    {[-0.16, 0, 0.16].map((z) => <Box key={z} p={[0, TOP - 0.02, z]} s={[L, 0.04, 0.145]} c="#a86d3c" r={0.8} />)}
    {[-1, 1].map((k) => <group key={k}><Box p={[k * (L / 2 - 0.22), TOP - 0.06, 0]} s={[0.07, 0.05, 0.46]} c="#4a5056" m={0.4} />{[-1, 1].map((q) => <Box key={q} p={[k * (L / 2 - 0.22), (TOP - 0.06) / 2, q * 0.19]} s={[0.06, TOP - 0.06, 0.05]} c="#4a5056" m={0.4} />)}</group>)}
  </group>
);

export const kardus_didorong_balik = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, o = s.opsi, exB = o.expr_kiri ?? 'takut', exW = o.expr_kanan ?? 'fokus';
  if (beat === 2) {
    const k = sm(u / 0.6), z = 1.4, X = mix(1.72, 2.3, k), guling = sm((u - 0.22) / 0.6);
    const dW: Diri = {hero: wati(s), at: R([X - 0.72, 0, z]), ry: Math.PI / 2}, dB: Diri = {hero: bayu(s), at: R([1.75, 0, z + 0.62]), ry: Math.PI / 2 + 0.75};
    const p0 = pose('berdiri', tl, {lean: 0.42, pitch: -0.18, hip: [-0.35, 0.35], knee: [0.35, 0.15], y: -0.05});
    const p = capai(dW, capai(dW, p0, 1, R([X - 0.13, TOP + 0.34, z - 0.25])), -1, R([X - 0.13, TOP + 0.34, z + 0.25]));
    // the bag that fell off the pile: along the bench and over to its edge
    const G: V3 = [mix(X + 0.2, 2.78, guling), TOP + mix(0.36, 0.062, sm(guling * 2.5)), mix(z - 0.02, z - 0.19, guling)];
    return {cam: R([3.72 - 0.06 * u, 1.08, z - 0.1]), at: R([1.6, 0.74, z + 0.03]), fov: 50, dalam: true,
      benda: (
        <RuangGunung tl={tl} isi={{kursi13: 'pekerja_kantoran', kursi8: 'bapak_kampung', kursi6: 'nenek'}}>
          <group position={R([2.1, 0, z])}><Bangku L={2.0} /></group>
          <Badan d={dW} p={p} expr={exW} tl={tl} />
          <Badan d={dB} p={pose('berdiri', tl, {lean: -0.1, sh: [[-0.75, 0.05], [-0.75, 0.05]], el: [-1.3, -1.3], pitch: 0.15})} expr={exB} tl={tl} />
          <group position={R([X, TOP, z])} rotation={[0, Math.PI / 2, 0]}><Kardus g={1} tutup={1.95} muka={2.8} kecuali={[14]} /></group>
          <group position={R(G)} rotation={[0, Math.PI / 2, 0]}><group rotation={[-Math.PI / 2 + guling * Math.PI * 2, 0, 0.3]}><Bungkus g={1} c={WARNA[1]} /></group></group>
        </RuangGunung>
      )};
  }
  // beat 1: he stands with his side to the lens, then his head goes round to the train
  const k = sm((u - 0.35) / 0.45), d: Diri = {hero: bayu(s), at: R([2.86, 0, -0.75]), ry: -Math.PI / 2 + 0.3};
  const p = pose('berdiri', tl, {yaw: mix(0.6, -0.42, k), sh: [[-0.2, 0.15], [-0.45, 0.1]], el: [-0.5, -1.0], pitch: -0.04});
  return {cam: R([mix(2.5, 2.35, u), 1.5, mix(1.75, 1.45, u)]), at: R([2.38, 0.86, -3.5]), fov: 52, dalam: true,
    benda: (
      <RuangGunung tl={tl}>
        <group position={PANGGUNG}><Pengeras tl={tl} /><PintuKaca />
          {/* the coach's lamps burn: a warm row behind its windows and the light it throws on the platform */}
          <mesh position={[3, 1.55, -10.7]}><planeGeometry args={[20, 0.72]} /><meshBasicMaterial color="#ffc95a" transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
          <pointLight position={[3, 1.6, -9.6]} intensity={9} distance={9} decay={1.4} color="#ffdf9a" /><pointLight position={[7, 1.6, -9.6]} intensity={9} distance={9} decay={1.4} color="#ffdf9a" />
        </group>
        <Badan d={d} p={p} expr={exB} tl={tl} />
      </RuangGunung>
    )};
};
