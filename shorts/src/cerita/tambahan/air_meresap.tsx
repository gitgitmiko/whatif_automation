import {V3, rand, smooth} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {GW, Gang, Orang, Papan, UZ, WZ, batuY, cl, mix, mixV, udin} from './gang_cor';
import {AIR} from './gang_banjir';

// The flooded gang against the line that does not flood (gang_cor's set, in the downpour). beat 1: Udin on the
// warung's terrace slowly turning his head to the line, his eyes going wide (close, his profile); 2: raindrops falling
// onto the stones and the water running straight down between them and vanishing, no puddle anywhere (macro);
// 3: from high above, brown water over the gang on the left, the wet shining line with no water standing on it on the
// right, one sharp edge between them.

// rain falling on the stone at (x, z) and trickling down into the gaps, t seconds in
export const Tetes: React.FC<{tl: number; x1: number; x2: number; z1: number; z2: number; n?: number}> = ({tl, x1, x2, z1, z2, n = 26}) => (
  <group>
    {Array.from({length: n}, (_, i) => {
      const per = 0.7 + rand(i + 5) * 0.3, ph = tl / per + rand(i + 2), cyc = Math.floor(ph), k = ph - cyc;
      const x = x1 + rand(i * 7 + cyc * 3) * (x2 - x1), z = z1 + rand(i * 11 + cyc * 5) * (z2 - z1), y0 = batuY(x) + 0.07;
      // falling until k 0.35, then a bead running down the stone and sinking out of sight
      const fall = k < 0.35, kk = (k - 0.35) / 0.65;
      const y = fall ? y0 + (0.35 - k) * 4.5 : y0 - 0.12 * kk;
      return (
        <group key={i}>
          {!fall && (
            // the wet trail it leaves running down between the stones
            <mesh position={[x + 0.01 * kk, y0 - 0.06 * kk, z]} scale={[0.008, 0.06 * kk + 0.005, 0.008]}>
              <sphereGeometry args={[1, 6, 4]} /><meshBasicMaterial color="#cfe4ff" transparent opacity={0.6 * (1 - kk)} depthWrite={false} />
            </mesh>
          )}
          <mesh position={[x + (fall ? 0 : 0.02 * kk), y, z]} scale={fall ? [0.009, 0.07, 0.009] : [0.017 * (1 - kk * 0.6), 0.023 * (1 - kk * 0.5), 0.017 * (1 - kk * 0.6)]}>
            <sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#e8f2ff" roughness={0.02} metalness={0.3} emissive="#9fb6cc" emissiveIntensity={0.5} transparent opacity={fall ? 0.7 : 0.9 * (1 - kk)} />
          </mesh>
          {/* the splash where it lands */}
          {!fall && kk < 0.3 && (
            <mesh position={[x, y0 + 0.005, z]} rotation={[-Math.PI / 2, 0, 0]} scale={0.01 + kk * 0.08}>
              <ringGeometry args={[0.7, 1, 14]} /><meshBasicMaterial color="#e8f2ff" transparent opacity={0.7 * (1 - kk / 0.3)} depthWrite={false} side={2} />
            </mesh>
          )}
        </group>
      );
    })}
  </group>
);

export const air_meresap = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1, hero = udin(s);
  const board: V3 = [6.1, AIR - 0.02, UZ + 2.1];
  if (beat === 2) {
    const C: V3 = [1.75, 0.3, UZ + 0.3];
    return {
      cam: mixV([C[0] + 0.8, 0.85, C[2] - 0.75], [C[0] + 0.65, 0.78, C[2] - 0.6], u), at: [C[0] - 0.05, 0.3, C[2] + 0.15], fov: 40,
      benda: (
        <group>
          <Gang tl={tl} cor={1} papan={null} basah air={AIR} />
          <Tetes tl={tl} x1={C[0] - 0.4} x2={C[0] + 0.35} z1={C[2] - 0.3} z2={C[2] + 0.6} n={34} />
        </group>
      ),
    };
  }
  if (beat === 3) {
    return {
      cam: mixV([GW - 0.15, 9.5, UZ - 7.5], [GW - 0.15, 10.5, UZ - 7.2], smooth(u)), at: [GW - 0.15, 0, UZ + 3], fov: 48,
      benda: (
        <group>
          <Gang tl={tl} cor={1} papan={null} basah air={AIR} />
          <group position={board} rotation={[0, 0.8, 0]}><Papan adukan={0.1} basah /></group>
        </group>
      ),
    };
  }
  // beat 1: on the warung's terrace, turning from the flooded gang (south) to the line (west)
  const turn = smooth(cl((u - 0.1) / 0.55));
  return {
    cam: mixV([5.25, 1.78, WZ + 1.8], [5.4, 1.75, WZ + 1.6], u), at: [6.95, 1.4, WZ - 0.05], fov: 32,
    benda: (
      <group>
        <Gang tl={tl} cor={1} papan={null} basah air={AIR} />
        <group position={board} rotation={[0, 0.8, 0]}><Papan adukan={0.1} basah /></group>
        <Orang hero={hero} pose="berdiri" expr={turn > 0.55 ? o.expr ?? 'kaget' : 'datar'} p={[6.95, 0.25, WZ - 0.05]} ry={mix(-Math.PI + 0.4, -Math.PI / 2 + 0.35, turn)} tl={tl} />
      </group>
    ),
  };
};
