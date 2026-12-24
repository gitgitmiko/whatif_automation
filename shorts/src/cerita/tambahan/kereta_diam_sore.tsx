import {Box, V3, brake} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {F_STOP, JAM_P, Lokal, PY, Stasiun, W, mixV, sm, sore} from './pangkalan_ojek_stasiun';

// The small station's platform in the low afternoon sun (pangkalan_ojek_stasiun's place). beat 1: low by the line
// just past the platform's north end, the local train's CC201 rolling slowly in towards the camera and stopping;
// 2: along the platform past its coaches: every door slides open at once, nobody gets off, the benches empty, one dry
// leaf skittering over the concrete; 3: under the double-faced platform clock, its hands racing from 16.00 to 16.10
// while the train beyond it does not move.

// one dry leaf tumbling over the platform (local coordinates)
export const DaunKering: React.FC<{p: V3; tl: number}> = ({p, tl}) => (
  <mesh position={p} rotation={[tl * 5.5, tl * 3.1, tl * 4.2]} castShadow>
    <planeGeometry args={[0.17, 0.1]} /><meshStandardMaterial color="#a8743a" side={2} roughness={0.9} />
  </mesh>
);

export const kereta_diam_sore = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  if (beat === 2) {
    const pintu = sm((u - 0.05) / 0.3);
    const cam = W(mixV([3.0, 2.0, -4.5], [2.9, 1.95, 6.5], u)), at = W(mixV([0.9, 2.0, 7.5], [1.1, 1.9, 18.5], u));
    const leaf: V3 = [3.4 - 1.0 * u, PY + 0.06 + Math.abs(Math.sin(tl * 5)) * 0.12, 6.5 + 4.5 * u];
    return {
      cam, at, fov: 48,
      benda: (
        <group>
          <Stasiun tl={tl} />
          <Lokal front={F_STOP} frame={frame} pintu={pintu} />
          <group position={W([0, 0, 0])}>
            <DaunKering p={leaf} tl={tl} />
            {/* an empty bench near the edge, in the line of the doors */}
            <group position={[4.4, PY, 15]}>
              <Box p={[0, 0.45, 0]} s={[0.45, 0.06, 1.8]} c="#8a5a2b" />
              <Box p={[0.2, 0.75, 0]} s={[0.06, 0.4, 1.8]} c="#8a5a2b" />
              {[-0.75, 0.75].map((z) => <Box key={z} p={[0, 0.22, z]} s={[0.4, 0.44, 0.06]} c="#333" />)}
            </group>
          </group>
          {sore(cam)}
        </group>
      ),
    };
  }
  if (beat === 3) {
    // under the clock, looking up past it at the waiting train; ten minutes in one line
    const menit = 10 * sm(u / 0.92);
    const cam = W(mixV([7.6, 1.55, -4.4], [7.3, 1.5, -3.6], u)), at = W(mixV([3.7, 2.95, 5.2], [3.6, 3.05, 5.6], u));
    return {
      cam, at, fov: 50,
      benda: (
        <group>
          <Stasiun tl={tl} jam={menit} />
          <Lokal front={F_STOP} frame={frame} pintu={1} />
          {sore(cam)}
        </group>
      ),
    };
  }
  // beat 1: low beside the siding beyond the platform's end; the CC201 rolls in and stops a few metres away
  const front = brake(F_STOP - 16, 16, tl, s.T * 0.85);
  const cam = W(mixV([2.05, 0.95, 54.5], [2.15, 1.05, 53.2], sm(u))), at = W(mixV([0.2, 2.0, 22], [0.1, 2.2, 26], u));
  return {
    cam, at, fov: 44, shake: u < 0.85 ? 0.006 : 0,
    benda: (
      <group>
        <Stasiun tl={tl} />
        <Lokal front={front} frame={frame} lit />
        {sore(cam)}
      </group>
    ),
  };
};
// where the clock hangs, for other shots
export const JAM = JAM_P;
