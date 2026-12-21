import {Box, V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {hadap} from './jamu_gendong_gang';
import {FZ, KURSI, Langit, PAPAN, Ratna, Tempat, mix, mixV, tangan} from './papan_s35_belakang_rumah';

// Ratna's terrace in the orange afternoon light (papan_s35_belakang_rumah's place). beat 1: from beside the terrace,
// Ratna in a plastic chair with a glass of tea; 2: from the terrace down the line: the board, then the rails vanishing
// behind the thick bamboo; 3: a drone high over the bamboo: past it an earthen footpath cuts across the tracks, no gates.

// a red plastic chair (front towards +z)
export const KursiPlastik: React.FC = () => (
  <group>
    <Box p={[0, 0.44, 0.02]} s={[0.46, 0.04, 0.44]} c="#d63a2f" r={0.4} />
    <Box p={[0, 0.72, -0.21]} s={[0.46, 0.5, 0.04]} rot={[-0.12, 0, 0]} c="#d63a2f" r={0.4} />
    {[[0.2, 0.2], [-0.2, 0.2], [0.2, -0.2], [-0.2, -0.2]].map(([x, z], i) => <Box key={i} p={[x * 1.05, 0.21, z * 1.05]} s={[0.04, 0.44, 0.04]} rot={[z * 0.3, 0, -x * 0.3]} c="#c2332a" r={0.4} />)}
    {[0.23, -0.23].map((x) => <Box key={x} p={[x, 0.62, 0]} s={[0.03, 0.03, 0.4]} c="#c2332a" r={0.4} />)}
  </group>
);
// a glass of hot sweet tea (its base at the origin), a wisp of steam
export const Teh: React.FC<{tl: number; uap?: boolean}> = ({tl, uap = true}) => (
  <group>
    <mesh position={[0, 0.055, 0]}><cylinderGeometry args={[0.035, 0.03, 0.11, 14, 1, true]} /><meshStandardMaterial color="#e8f2f6" transparent opacity={0.4} roughness={0.05} side={2} /></mesh>
    <mesh position={[0, 0.045, 0]}><cylinderGeometry args={[0.032, 0.028, 0.085, 14]} /><meshStandardMaterial color="#9a4a14" transparent opacity={0.85} roughness={0.1} /></mesh>
    {uap && [0, 1, 2].map((i) => {
      const ph = (tl * 0.6 + i / 3) % 1;
      return <mesh key={i} position={[Math.sin(tl * 2 + i) * 0.02, 0.13 + ph * 0.2, 0]} scale={0.015 + ph * 0.03}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.3 * (1 - ph)} depthWrite={false} /></mesh>;
    })}
  </group>
);
// Ratna in the chair, the glass in her hand
export const RY_TERAS = hadap(KURSI, PAPAN);
export const RatnaTeras: React.FC<{s: ShotIn; expr: string}> = ({s, expr}) => {
  const h = tangan('duduk', Math.round(s.tl * 30), 1);
  return (
    <group>
      <group position={KURSI} rotation={[0, RY_TERAS, 0]}><KursiPlastik /></group>
      <Ratna s={s} pose="duduk" expr={expr} p={KURSI} ry={RY_TERAS}>
        <group position={[h[0] - 0.05, h[1] - 0.02, h[2]]}><Teh tl={s.tl} /></group>
      </Ratna>
    </group>
  );
};

export const teras_tikungan_bambu = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    // from the terrace, panning slowly down the line to the bamboo
    return {
      cam: mixV([6.6, 1.5, -101.0], [6.45, 1.48, -101.6], u), at: mixV([2.6, 1.3, -108], [1.8, 1.6, -118], u), fov: 64,
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} angin={0.4} />
          <RatnaTeras s={s} expr="datar" />
        </group>
      ),
    };
  }
  if (beat === 3) {
    // the drone: from over the bamboo out to the footpath across the line beyond it
    return {
      cam: mixV([17, 26, -122], [15, 22, -133], u), at: mixV([1.5, 0, -138], [0.5, 0, FZ], u), fov: 46,
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} angin={0.4} />
          <RatnaTeras s={s} expr="datar" />
        </group>
      ),
    };
  }
  // beat 1: beside the terrace, Ratna with her tea, the light low and orange
  const c: V3 = mixV([6.9, 1.45, -105.6], [7.15, 1.45, -105.3], u);
  return {
    cam: c, at: [8.5, 0.75, -101.6], fov: mix(46, 42, u),
    benda: (
      <group>
        <Langit />
        <Tempat tl={tl} angin={0.4} />
        <RatnaTeras s={s} expr="biasa" />
        <pointLight position={[7.3, 1.8, -103.4]} intensity={2.5} distance={4} color="#ffcf9a" />
      </group>
    ),
  };
};
