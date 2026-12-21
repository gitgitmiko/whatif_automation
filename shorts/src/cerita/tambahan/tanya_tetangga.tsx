import {Box, V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {hadap, IBU, Wanita} from './jamu_gendong_gang';
import {HF, JAHIT, Langit, MEJA_Y, PAPAN, Ratna, Teks, Tempat, WZ, cl, mix, mixV} from './papan_s35_belakang_rumah';

// The strip of a gang between the houses and the line (papan_s35_belakang_rumah's place), in the afternoon.
// beat 1: from behind a low bamboo fence by the track: Ratna asks two neighbours sweeping in front of the next house;
// they stop, throw up their hands and shake their heads; 2: behind Ratna's shoulder at the sewing machine: her
// phone propped on the table, its screen a wall of baffling code, she rubs her forehead, little stars circling.

const PAGAR_X = 2.95;
const Pagar: React.FC = () => (
  <group>
    {Array.from({length: 22}, (_, i) => -93 + i * 1.0).map((z, i) => (
      <mesh key={z} position={[PAGAR_X, 0.45, z]} castShadow><cylinderGeometry args={[0.04, 0.045, 0.9, 7]} /><meshStandardMaterial color={['#c9a55a', '#b8934a', '#d4b46a'][i % 3]} roughness={0.8} /></mesh>
    ))}
    {[0.35, 0.72].map((y) => (
      <mesh key={y} position={[PAGAR_X + 0.03, y, -82.5]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.025, 0.025, 21, 6]} /><meshStandardMaterial color="#c2a058" roughness={0.8} /></mesh>
    ))}
  </group>
);
// a palm-rib broom (sapu lidi): the bundle's tie at the origin, the ribs fanning down to the ground
const Sapu: React.FC<{rot?: V3}> = ({rot = [0, 0, 0]}) => (
  <group rotation={rot}>
    <mesh position={[0, -0.45, 0]}><coneGeometry args={[0.16, 0.9, 10, 1, true]} /><meshStandardMaterial color="#c8a868" roughness={0.9} side={2} /></mesh>
    <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.03, 0.03, 0.14, 8]} /><meshStandardMaterial color="#c0392b" roughness={0.7} /></mesh>
  </group>
);
// a phone propped up on the table, its screen full of code lines
const KODE = ['#7ee787', '#79c0ff', '#ff7b72', '#d2a8ff', '#f2f2f2', '#ffa657'];
const Hp: React.FC<{tl: number}> = ({tl}) => {
  const scroll = (tl * 0.03) % 0.012;
  return (
    <group>
      <Box p={[0, 0, 0]} s={[0.012, 0.19, 0.095]} c="#1b1b1b" m={0.3} r={0.3} />
      <Box p={[0.007, 0, 0]} s={[0.002, 0.175, 0.085]} c="#0d1117" e="#0d1117" ei={0.4} shadow={false} />
      {Array.from({length: 15}, (_, r) => {
        let z = -0.038;
        return Array.from({length: 3 + (r % 3)}, (_, k) => {
          const w = 0.008 + ((r * 7 + k * 13) % 5) * 0.004, c = KODE[(r * 3 + k * 5) % KODE.length], x0 = z;
          z += w + 0.003;
          if (z > 0.04) return null;
          return <Box key={`${r}${k}`} p={[0.0085, 0.08 - r * 0.011 + scroll, x0 + w / 2 + (r % 4) * 0.004]} s={[0.001, 0.005, w]} c={c} e={c} ei={1.4} shadow={false} />;
        });
      })}
      {/* a little stand behind it */}
      <Box p={[-0.04, -0.07, 0]} s={[0.07, 0.01, 0.05]} rot={[0, 0, 0.6]} c="#333" />
    </group>
  );
};

export const tanya_tetangga = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    // seated (her legs under the stool); the hand on her temple rubbing, the phone glowing on the table
    const R: V3 = [JAHIT[0], HF + 0.47 - 0.8, JAHIT[2]];
    const hpP: V3 = [6.82, MEJA_Y + 0.15, -98.92];
    return {
      cam: mixV([8.15, 1.82, -98.95], [8.0, 1.76, -98.9], u), at: mixV([6.85, 1.18, -98.75], [6.85, 1.18, -98.8], u), fov: mix(50, 44, u),
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} angin={0.5} meja={{jahit: 0.6}} />
          {/* mirrored, so the hand on her temple is on our side */}
          <group position={R} scale={[-1, 1, 1]}>
            <Ratna s={s} pose="menelepon" expr="takut" p={[0, 0, 0]} ry={Math.PI / 2 - 0.15 * Math.sin(tl * 2.2)} />
          </group>
          <group position={hpP} rotation={[0, 0.25, 0.32]} scale={1.5}><Hp tl={tl} /></group>
          <pointLight position={[7.1, 1.4, -98.9]} intensity={1.5} distance={1.4} color="#79c0ff" />
          {/* dizzy stars circling her head */}
          {[0, 1, 2].map((i) => {
            const a = tl * 3 + i * 2.09;
            return (
              <group key={i} position={[R[0] + Math.cos(a) * 0.32, R[1] + 2.2 + 0.05 * Math.sin(a * 2), R[2] + Math.sin(a) * 0.32]} rotation={[0, a, 0]}>
                <mesh><octahedronGeometry args={[0.05, 0]} /><meshStandardMaterial color="#ffd21f" emissive="#ffd21f" emissiveIntensity={0.8} /></mesh>
              </group>
            );
          })}
        </group>
      ),
    };
  }
  // beat 1: Ratna asks (pointing south at the board), the two women stop sweeping, hands up, heads shaking
  const tanya = u < 0.38, geleng = cl((u - 0.38) / 0.12);
  const P1: V3 = [3.3, 0, -85.2], P2: V3 = [5.3, 0, -84.0], PR: V3 = [3.95, 0, -87.5];
  const shake = (k: number) => geleng * 0.32 * Math.sin(tl * 13 + k);
  const sweep = Math.sin(tl * 7) * 0.35;
  const ibu = (p: V3, i: number, h = IBU[i]) => {
    const ry = hadap(p, PR) + (tanya ? 0.9 * (i ? -1 : 1) : 0) + shake(i);
    return (
      <Wanita key={i} hero={h} pose={tanya ? 'memegang' : 'panik'} expr={tanya ? 'biasa' : 'datar'} p={p} ry={ry} tl={tl + i * 0.4} rok={h.celana}>
        {tanya && <group position={[0, 1.05, 0.62]}><Sapu rot={[0.5, 0, sweep]} /></group>}
      </Wanita>
    );
  };
  return {
    cam: mixV([2.35, 1.55, -92.2], [2.45, 1.5, -91.4], u), at: mixV([4.35, 1.05, -84.8], [4.35, 1.05, -84.6], u), fov: mix(40, 36, u),
    benda: (
      <group>
        <Langit />
        <Tempat tl={tl} angin={0.4} bambu={false} setapak={false} />
        <Pagar />
        {ibu(P1, 0)}
        {ibu(P2, 2)}
        {/* brooms leant on the wall once they stop */}
        {!tanya && [0, 1].map((i) => <group key={i} position={[6.05 - 0.1, 1.0, -82.2 - i * 0.5]}><Sapu rot={[0, 0, -0.25]} /></group>)}
        <Ratna s={s} pose={tanya ? 'menunjuk' : 'berdiri'} expr={tanya ? 'biasa' : 'datar'} p={PR} ry={tanya ? hadap(PR, PAPAN) + 0.5 : hadap(PR, P1)} />
        {!tanya && (
          <group position={[4.3, 2.35, -84.6]} rotation={[0, Math.PI + 0.27, 0]} scale={geleng}>
            <Teks t="?" h={0.5} c="#ffd21f" e={0.6} />
          </group>
        )}
      </group>
    ),
  };
};
