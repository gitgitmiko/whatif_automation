import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {FZ, Gerobak, Langit, Tempat, Yanto, cl, lewat, mix, mixV} from './papan_s35_belakang_rumah';

// The earthen footpath to the line past the bamboo (papan_s35_belakang_rumah's place), late afternoon.
// beat 1: low in front: Mas Yanto pushing his blue cilok cart with its little umbrella west towards the rails;
// 2: close on his head: big headphones on, nodding and swaying to the music, eyes half shut; 3: from where he is,
// looking up the line to the bend: the bamboo hides the rails, a train's light glimmering faintly between the leaves.

const HANDLE = 1.57;  // from his feet to the cart's centre (his hands on its push bar)
export const YantoGerobak: React.FC<{s: ShotIn; x: number; z?: number; expr: string; pose?: string; goyang?: number; leher?: number; lompat?: number; roda?: number; u?: number; tilt?: number}> =
  ({s, x, z = FZ, expr, pose = 'memegang', goyang = 0, leher = 0, lompat = 0, roda = 0, u = 0, tilt = 0}) => (
    <group>
      <group position={[x - HANDLE, 0, z]}><Gerobak tl={s.tl} roda={roda} /></group>
      <Yanto s={s} pose={pose} expr={expr} p={[x, 0, z]} ry={-Math.PI / 2} goyang={goyang} leher={leher} lompat={lompat} u={u} tilt={tilt} />
    </group>
  );

export const gerobak_cilok_headset = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    // close on his head from the front and a little to the side, the music moving him
    const x = 9.4 - 0.25 * tl, head: V3 = [x, 1.55, FZ];
    return {
      cam: mixV([x - 1.3, 1.72, FZ - 0.66], [x - 1.12, 1.7, FZ - 0.6], u), at: [head[0], head[1] - 0.42, head[2]], fov: mix(50, 45, u),
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} />
          <YantoGerobak s={s} x={x} expr="senang" goyang={1} lompat={0.015 * Math.abs(Math.sin(tl * 9.5))} roda={tl * 0.9} />
          <pointLight position={[x - 1.0, 1.9, FZ - 0.6]} intensity={2} distance={3} color="#ffd8a8" />
          {/* little music notes drifting off the headphones */}
          {[0, 1, 2].map((i) => {
            const ph = (tl * 0.8 + i / 3) % 1;
            return (
              <group key={i} position={[x - 0.1, 1.75 + ph * 0.5, FZ + (i % 2 ? 0.35 : -0.35) + (i % 2 ? 1 : -1) * ph * 0.2]} rotation={[0, -Math.PI / 2, 0.2]} scale={0.9 * (1 - ph * 0.5)}>
                <mesh position={[0, 0, 0]}><sphereGeometry args={[0.035, 10, 8]} /><meshStandardMaterial color="#ffd21f" emissive="#ffd21f" emissiveIntensity={0.7} /></mesh>
                <mesh position={[0.03, 0.08, 0]}><boxGeometry args={[0.012, 0.16, 0.012]} /><meshStandardMaterial color="#ffd21f" emissive="#ffd21f" emissiveIntensity={0.7} /></mesh>
              </group>
            );
          })}
        </group>
      ),
    };
  }
  if (beat === 3) {
    // his point of view up the line: bamboo over the rails, a light flickering through it
    const f = 96 + 6 * tl, glow = 0.35 + 0.25 * Math.sin(tl * 23) * Math.sin(tl * 7);
    return {
      cam: mixV([6.4, 1.68, FZ - 0.15], [6.2, 1.66, FZ + 0.4], u), at: mixV([0.6, 2.4, -122], [0.4, 2.3, -124], u), fov: mix(42, 36, u), ...lewat(f),
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} />
          <YantoGerobak s={s} x={7.4} expr="senang" goyang={1} />
          <mesh position={[0, 2.5, -f - 0.5]}><sphereGeometry args={[2.4, 14, 10]} /><meshBasicMaterial color="#fff2c0" transparent opacity={cl(glow + 0.3)} depthWrite={false} toneMapped={false} /></mesh>
          {/* low leafy undergrowth at the clumps' feet, closing the view of the rails (this shot only) */}
          {[[2.2, 1.3, -127], [2.9, 1.5, -133], [3.6, 1.2, -139], [1.9, 1.7, -122.5], [2.6, 2.5, -125], [3.3, 2.4, -131]].map(([x, y, z], i) => (
            <mesh key={i} position={[x, y, z]} scale={[1.1, 1.0, 1.6]}><icosahedronGeometry args={[1.25, 0]} /><meshStandardMaterial color={['#4f8a2c', '#6aa33a', '#3f7a26'][i % 3]} roughness={0.9} flatShading /></mesh>
          ))}
          {/* glints of the light between the leaves */}
          {[0, 1, 2, 3].map((i) => (
            <mesh key={`g${i}`} position={[1.0 + (i % 2) * 0.5, 1.5 + i * 0.45, -121.2 - i * 0.6]}><sphereGeometry args={[0.22, 8, 6]} />
              <meshBasicMaterial color="#fff4c8" transparent opacity={cl(0.45 + 0.5 * Math.sin(tl * 17 + i * 2))} depthWrite={false} toneMapped={false} /></mesh>
          ))}
        </group>
      ),
    };
  }
  // beat 1: low in front of him as he comes on, pushing the cart towards the rails
  const x = 10.4 - 0.45 * tl;
  return {
    cam: mixV([4.6, 0.8, FZ - 3.0], [4.9, 0.82, FZ - 2.8], u), at: [x - 0.7, 0.8, FZ], fov: 48,
    benda: (
      <group>
        <Langit />
        <Tempat tl={tl} />
        <YantoGerobak s={s} x={x} expr="senang" goyang={0.6} lompat={0.02 * Math.abs(Math.sin(tl * 7))} roda={tl * 1.6} />
      </group>
    ),
  };
};
