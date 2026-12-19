import {V3, smooth} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {GE, Gang, Orang, Papan, Riak, Sandal, UX, UZ, WZ, mix, mixV, udin} from './gang_cor';

// The gang flooding in the downpour (gang_cor's set). beat 1: brown water rising fast over the asphalt, as if sped up
// (from the warung's terrace at eye height, down the gang); 2: Udin's flip-flops at the terrace's edge, the brown
// water rippling round his ankles (right down at the water); 3: from above, the new concrete patch gone under the
// flood and the mixing board floating slowly off.

export const AIR = 0.16;  // the flood's height once it has risen

export const gang_banjir = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1, hero = udin(s);
  if (beat === 2) {
    // he stands in the gang at the terrace's step, facing the line; the camera skims the water at his feet
    const P: V3 = [GE - 0.2, AIR - 0.05, WZ + 0.3];
    return {
      cam: mixV([GE - 2.35, 0.3, WZ + 1.45], [GE - 2.15, 0.28, WZ + 1.25], u), at: [GE - 0.2, 0.3, WZ + 0.3], fov: 25,
      benda: (
        <group>
          <Gang tl={tl} cor={1} papan={null} basah air={AIR + 0.005 * Math.sin(tl * 4)} />
          <Orang hero={hero} pose="berdiri" expr={o.expr ?? 'datar'} p={P} ry={-Math.PI / 2 - 0.4} tl={tl}>
            <Sandal kulit={hero.kulit ?? '#c68a5e'} />
          </Orang>
          <Riak air={AIR} tl={tl} x1={GE - 1.6} x2={GE} z1={WZ - 0.6} z2={WZ + 1.2} n={40} />
          {/* rings round his ankles */}
          {[0.11, -0.11].map((d, i) => {
            const k = (tl * 1.6 + i * 0.5) % 1;
            return (
              <mesh key={d} position={[P[0], AIR + 0.004, P[2] + d]} rotation={[-Math.PI / 2, 0, 0]} scale={0.1 + 0.18 * k}>
                <ringGeometry args={[0.82, 1, 20]} /><meshBasicMaterial color="#e8dccb" transparent opacity={0.6 * (1 - k)} depthWrite={false} />
              </mesh>
            );
          })}
        </group>
      ),
    };
  }
  if (beat === 3) {
    // from above the drowned patch; the board drifts and turns on the water
    const b: V3 = [5.75 + 0.35 * u, AIR - 0.02 + 0.01 * Math.sin(tl * 3), UZ + 1.6 + 0.5 * u];
    return {
      cam: mixV([UX + 0.3, 5.6, UZ - 2.2], [UX + 0.4, 4.9, UZ - 1.7], smooth(u)), at: [UX + 0.4, 0, UZ + 1.0], fov: 48,
      benda: (
        <group>
          <Gang tl={tl} cor={1} papan={null} proyek={false} basah air={AIR} />
          <group position={b} rotation={[0.03 * Math.sin(tl * 2), 0.5 + 0.25 * u, 0.03 * Math.cos(tl * 2.5)]}><Papan adukan={0.15} basah /></group>
        </group>
      ),
    };
  }
  // beat 1: the water climbing, eye height from the warung's terrace looking down the gang
  const air = mix(0.035, AIR, smooth(Math.min(u * 1.25, 1)));
  return {
    cam: mixV([7.35, 1.65, WZ - 0.6], [7.3, 1.62, WZ - 1.3], u), at: [4.6, 0.1, UZ - 3], fov: 46,
    benda: <Gang tl={tl} cor={1} papan={[5.75, 0.03, UZ + 2.15]} basah air={air} />,
  };
};
