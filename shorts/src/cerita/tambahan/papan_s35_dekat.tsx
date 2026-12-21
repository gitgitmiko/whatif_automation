import {Box, V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Gelombang, Langit, PAPAN, PAPAN_RY, PAPAN_Y, Papan, Tempat, Terompet, cl, lewat, mix, mixV} from './papan_s35_belakang_rumah';

// The whistle board itself (papan_s35_belakang_rumah's). beat 1: the lens creeping up to the black S35 board until
// its white letters fill the frame; 2: behind the board, up high: a train comes on with its light blazing and runs
// past, the twin horn trumpets on the locomotive's roof sounding; 3: other S35 boards along the line: one before a
// tunnel mouth in a hill, then (the camera sliding over) one before the gated level crossing.

const N: [number, number] = [Math.sin(PAPAN_RY), Math.cos(PAPAN_RY)];  // the board's face normal (x, z)
const PUSAT: V3 = [PAPAN[0] + 0.06 * N[0], PAPAN_Y, PAPAN[2] + 0.06 * N[1]];
const TZ = -446;  // the tunnel's portal (on both tracks, south of the rice fields)

// a green hill over the line with a stone portal and its dark arch (both tracks run in)
const Terowongan: React.FC = () => (
  <group>
    <mesh position={[-2.3, -4, TZ - 47]} scale={[60, 30, 44]}><sphereGeometry args={[1, 28, 16]} /><meshStandardMaterial color="#4f7a3a" roughness={1} flatShading /></mesh>
    <Box p={[-2.3, 6.5, TZ - 1]} s={[20, 13, 2]} c="#9a948a" r={1} />
    {/* the arch opening: dark, a rectangle under a half disc, a stone rim */}
    <Box p={[-2.3, 2.9, TZ + 0.02]} s={[10, 5.8, 0.05]} c="#0c0c0e" r={1} shadow={false} />
    <mesh position={[-2.3, 5.8, TZ + 0.02]}><circleGeometry args={[5, 28, 0, Math.PI]} /><meshStandardMaterial color="#0c0c0e" roughness={1} /></mesh>
    <mesh position={[-2.3, 5.8, TZ + 0.06]}><torusGeometry args={[5.25, 0.3, 6, 28, Math.PI]} /><meshStandardMaterial color="#7d776d" roughness={1} /></mesh>
    {[1, -1].map((k) => <Box key={k} p={[-2.3 + k * 5.25, 2.9, TZ + 0.06]} s={[0.6, 5.8, 0.2]} c="#7d776d" r={1} />)}
    <Box p={[-2.3, 12.6, TZ - 0.5]} s={[21, 0.6, 3]} c="#857f75" r={1} />
  </group>
);

export const papan_s35_dekat = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    // high behind the board: the train coming on, lamp on, the horn on its roof, passing the board
    const f = 58 + 30 * tl, near = cl(1 - Math.abs(-f - PAPAN[2]) / 50);
    return {
      cam: mixV([3.6, 4.9, -110.0], [3.5, 4.85, -109.6], u), at: mixV([0.3, 3.0, -88], [0.3, 3.3, -96], u), fov: 50, ...lewat(f),
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} getar={near > 0.5 ? 1 : 0} />
          <Terompet f={f} />
          <Gelombang p={[0.35, 4.6, -f + 1.6]} ry={Math.PI} tl={tl} k={0.9} besar={3} />
        </group>
      ),
    };
  }
  if (beat === 3) {
    if (u < 0.5) {
      // a board before the tunnel mouth
      const k = u / 0.5;
      return {
        cam: mixV([5.6, 1.5, TZ + 26], [5.0, 1.55, TZ + 24], k), at: mixV([1.0, 3.2, TZ], [0.6, 3.0, TZ - 2], k), fov: 50,
        benda: (
          <group>
            <Langit />
            <Terowongan />
            <Papan p={[2.45, 0, TZ + 18]} />
          </group>
        ),
      };
    }
    // the camera slides over to a board before the gated level crossing (the gates down)
    const k = (u - 0.5) / 0.5;
    return {
      cam: mixV([4.6, 1.5, 38.5], [4.1, 1.5, 37.2], k), at: mixV([0.2, 1.2, 8], [-0.2, 1.1, 6], k), fov: 46, palang: 1,
      benda: (
        <group>
          <Langit />
          <Papan p={[2.45, 0, 32]} />
        </group>
      ),
    };
  }
  // beat 1: right up to the board along its face, the letters filling the frame (held above the captions)
  const d = mix(6, 1.9, 1 - (1 - u) ** 2);
  return {
    cam: [PUSAT[0] + N[0] * d, PUSAT[1] + 0.05 * d, PUSAT[2] + N[1] * d], at: [PUSAT[0], PUSAT[1] - 0.15 * d, PUSAT[2]], fov: 40,
    benda: (
      <group>
        <Langit />
        <Tempat tl={tl} />
      </group>
    ),
  };
};
