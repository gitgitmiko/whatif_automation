import {V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {F_STOP, Lokal, RAIL, SIG_UTAMA, Stasiun, W, Wash, XU, mixV, sm, sore} from './pangkalan_ojek_stasiun';

// The north end of the small station and the main line beside the waiting local train (pangkalan_ojek_stasiun's
// place). beat 1: low by the mast of the main line's signal at the end of the yard, its lamp turning from red to green
// against the orange afternoon sky; 2: down at the empty main-line rail beside the waiting coaches: little stones on
// the sleepers trembling, a glint of light running down the rail head towards us.

// trembling stones on the main line's sleepers near z0..z1 (local coordinates); k = how hard
export const Kerikil: React.FC<{tl: number; k: number; z0: number; z1: number}> = ({tl, k, z0, z1}) => (
  <group>
    {Array.from({length: 70}, (_, i) => {
      const x = XU + (rand(i + 5) - 0.5) * 2.2, z = z0 + rand(i + 9) * (z1 - z0), j = Math.sin(tl * 70 + i * 1.7) * 0.012 * k;
      return (
        <mesh key={i} position={[x, 0.37 + 0.02 + Math.max(j, 0), z]} rotation={[i, i * 2, tl * 3 * k + i]} scale={0.025 + rand(i + 3) * 0.03} castShadow>
          <dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color={['#8d877d', '#6f6a62', '#a39a8a'][i % 3]} roughness={1} flatShading />
        </mesh>
      );
    })}
  </group>
);
// a glint of light sliding along a rail head towards -z..: from z0 down to z1, repeating
export const Kilau: React.FC<{x: number; tl: number; z0: number; z1: number; v?: number}> = ({x, tl, z0, z1, v = 26}) => {
  const L = z0 - z1;
  return (
    <group>
      {[0, 0.5].map((o) => {
        const z = z0 - ((tl * v + o * L) % L);
        return (
          <group key={o} position={[x, RAIL + 0.004, z]}>
            <mesh><boxGeometry args={[0.075, 0.012, 2.6]} /><meshBasicMaterial color="#fff2cf" transparent opacity={0.85} toneMapped={false} /></mesh>
            <mesh position={[0, 0.02, 0]}><sphereGeometry args={[0.09, 10, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.7} toneMapped={false} /></mesh>
          </group>
        );
      })}
    </group>
  );
};

export const tanda_datang = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  if (beat === 2) {
    const k = 0.3 + 0.7 * u;
    const cam = W(mixV([XU + 0.95, 0.62, 14.5], [XU + 0.9, 0.58, 16.5], u)), at = W(mixV([XU + 0.6, 0.5, 34], [XU + 0.55, 0.52, 36], u));
    return {
      cam, at, fov: 42, shake: 0.002 + 0.004 * u,
      benda: (
        <group>
          <Stasiun tl={tl} sinyalUtama={2} />
          <Lokal front={F_STOP} frame={frame} pintu={1} />
          <group position={W([0, 0, 0])}>
            <Kerikil tl={tl} k={k} z0={15.5} z1={22} />
            <Kilau x={XU + 0.75} tl={tl} z0={70} z1={16} />
            <Kilau x={XU - 0.75} tl={tl + 0.4} z0={70} z1={16} />
          </group>
          {sore(cam)}
        </group>
      ),
    };
  }
  // beat 1: low by the signal mast, looking up past it at the lamp: red, then green for the main line
  const sig = SIG_UTAMA, aspek = u < 0.45 ? 0 : 2;
  const cam = W(mixV([sig[0] + 1.3, 0.55, sig[2] + 4.6], [sig[0] + 1.0, 0.65, sig[2] + 4.2], sm(u)));
  const at = W(mixV([sig[0] - 0.2, 4.2, sig[2] - 1.5], [sig[0] - 0.3, 4.4, sig[2] - 1.5], u)) as V3;
  return {
    cam, at, fov: 46,
    benda: (
      <group>
        <Stasiun tl={tl} sinyalUtama={aspek} />
        <Lokal front={F_STOP} frame={frame} />
        <Wash cam={cam} c="#ff8a2a" o={0.16} />
      </group>
    ),
  };
};
