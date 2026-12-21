import {V3, rand, smooth} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Bambu, FZ, Gelombang, Langit, PAPAN, RUMPUN, Tempat, Terompet, cl, lewat, mix, mixV} from './papan_s35_belakang_rumah';
import {YantoGerobak} from './gerobak_cilok_headset';

// The horn at the board (papan_s35_belakang_rumah's place). beat 1: low at the foot of the S35 board looking up the
// line: the locomotive's nose comes out from behind a clump of bamboo and past the board, the horn's rings shaking
// the leaves; 2: close on Yanto at the footpath: startled, jumping, the headphones knocked down round his neck;
// 3: from the side: Yanto hauling his cart back, well away from the rails.

// two more clumps up the line from the board (this shot's own), the nose appearing from behind them
const DEPAN: typeof RUMPUN = [{p: [3.6, 0, -86], n: 12, h: 10, lean: -0.5}, {p: [-7.8, 0, -93], n: 11, h: 10, lean: 0.5}, {p: [3.2, 0, -79], n: 10, h: 9, lean: -0.45}];
// a spray of bamboo leaves hanging into the frame near the lens
const Ranting: React.FC<{p: V3; tl: number; getar: number}> = ({p, tl, getar}) => (
  <group position={p}>
    {Array.from({length: 14}, (_, i) => {
      const sh = getar * 0.08 * Math.sin(tl * 50 + i * 1.7);
      return (
        <mesh key={i} position={[(rand(i) - 0.5) * 0.8 + sh, -rand(i + 3) * 0.6 + sh * 0.5, (rand(i + 6) - 0.5) * 0.8]} rotation={[rand(i + 1) * 3 + sh * 4, rand(i + 2) * 3, 0.9 + sh * 3]}>
          <planeGeometry args={[0.5, 0.07]} /><meshStandardMaterial color={['#5d9a34', '#76b043', '#4a8a2a'][i % 3]} side={2} roughness={0.9} />
        </mesh>
      );
    })}
  </group>
);

export const klakson_tembus = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    // close on Yanto: the jolt, the headphones dropping round his neck
    const x = 5.4, jolt = cl(u / 0.15), hop = Math.sin(Math.PI * cl((u - 0.05) / 0.25)) * 0.12, leher = smooth(cl((u - 0.12) / 0.3));
    return {
      cam: mixV([4.15, 1.62, FZ - 0.68], [4.3, 1.6, FZ - 0.6], u), at: [x, 1.18 + hop * 0.5, FZ], fov: 50, shake: 0.02 * (1 - cl((u - 0.3) / 0.3)),
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} getar={1} />
          <YantoGerobak s={s} x={x} expr={jolt > 0.3 ? 'kaget' : 'senang'} pose={jolt > 0.3 ? 'panik' : 'memegang'} leher={leher} lompat={hop} />
          <Gelombang p={[x - 1.5, 1.6, FZ + 2.5]} ry={2.6} tl={tl} k={0.9} besar={1.6} c="#fff0b0" />
          <pointLight position={[4.4, 1.9, FZ - 0.6]} intensity={2} distance={3} color="#ffd8a8" />
        </group>
      ),
    };
  }
  if (beat === 3) {
    // from the side: pulling the cart back east, away from the line
    const k = smooth(cl(u / 0.85)), x = mix(5.4, 8.4, k);
    return {
      cam: [x - 0.2, 1.5, FZ - 6.4 + 0.3 * u], at: [x - 1.2, 0.95, FZ], fov: 44,
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} getar={0.6} />
          <YantoGerobak s={s} x={x} expr="takut" pose="menarik" leher={1} u={0.4 + 0.3 * Math.sin(tl * 6)} roda={-k * 10} />
        </group>
      ),
    };
  }
  // beat 1: at the board's foot, the nose coming past it, the horn blasting
  const f = 80 + 16 * tl, near = cl(1 - Math.abs(-f - PAPAN[2]) / 30);
  return {
    cam: mixV([3.5, 0.38, -108.4], [3.45, 0.45, -108.7], u), at: mixV([1.2, 2.5, -88], [1.1, 2.4, -90], u), fov: 62, shake: 0.008 * near, ...lewat(f),
    benda: (
      <group>
        <Langit />
        <Tempat tl={tl} getar={1} />
        <Bambu tl={tl} getar={1} rumpun={DEPAN} />
        <Ranting p={[3.6, 3.2, -108.2]} tl={tl} getar={1} />
        <Terompet f={f} />
        <Gelombang p={[0.35, 4.6, -f + 1.6]} ry={Math.PI} tl={tl} k={0.9} besar={3.2} />
      </group>
    ),
  };
};
