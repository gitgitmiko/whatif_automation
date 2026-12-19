import {V3, smooth} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Ember, Gang, Orang, Papan, Rod, TF, WZ, cl, mix, mixV, tangan, udin} from './gang_cor';
import {AIR} from './gang_banjir';

// On the warung's terrace as the rain stops (gang_cor's set). beat 1: Udin with the empty bucket in his hand, staring a
// long while across the gang at the stone by the line, flat, sinking in (medium, from the side); 2: close on his hands
// slowly setting the empty bucket down on the terrace floor; 3: he looks at the gang still under water, then at the
// line with no water on it, and laughs sheepishly, scratching the back of his neck.

const P: V3 = [6.95, TF, WZ - 0.2];
const BOARD: V3 = [6.1, AIR - 0.05, 51.5];

export const ember_ditaruh = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1, hero = udin(s);
  const gang = (
    <group>
      <Gang tl={tl} cor={1} papan={null} basah air={AIR - 0.04} />
      <group position={BOARD} rotation={[0, 0.8, 0]}><Papan adukan={0.1} basah /></group>
    </group>
  );
  if (beat === 2) {
    // his forearms coming down into the frame, the bucket lowered by its handle until it stands on the tiles
    const k = smooth(cl(u / 0.8)), B: V3 = [P[0] - 0.45, mix(TF + 0.55, TF, k), P[2] + 0.1];
    const kulit = hero.kulit ?? '#c68a5e', baju = hero.seragam ?? '#2b4c8c';
    const hand: V3 = [B[0], B[1] + 0.42, B[2]];
    return {
      cam: mixV([P[0] - 1.6, 0.95, P[2] + 0.95], [P[0] - 1.45, 0.85, P[2] + 0.8], u), at: [B[0], TF + 0.32, B[2]], fov: 40,
      benda: (
        <group>
          {gang}
          <group position={B}><Ember /></group>
          {[0.07, -0.07].map((d) => (
            <group key={d}>
              <Rod a={[hand[0] + 0.3, hand[1] + 0.55, hand[2] + d * 3]} b={[hand[0] + 0.05, hand[1] + 0.05, hand[2] + d]} r={0.055} c={kulit} />
              <Rod a={[hand[0] + 0.55, hand[1] + 1.1, hand[2] + d * 4]} b={[hand[0] + 0.3, hand[1] + 0.55, hand[2] + d * 3]} r={0.075} c={baju} />
              <mesh position={[hand[0], hand[1], hand[2] + d * 1.1]}><sphereGeometry args={[0.055, 10, 8]} /><meshStandardMaterial color={kulit} roughness={0.65} /></mesh>
            </group>
          ))}
        </group>
      ),
    };
  }
  if (beat === 3) {
    // looking south down the flooded gang, then round to the line, laughing, a hand at the back of his neck
    const k = smooth(cl((u - 0.15) / 0.4));
    return {
      cam: mixV([P[0] - 2.9, 1.72, P[2] + 0.55], [P[0] - 2.65, 1.7, P[2] + 0.3], u), at: [P[0], 1.2, P[2]], fov: 36,
      benda: (
        <group>
          {gang}
          <group position={[P[0] - 0.4, TF, P[2] + 0.75]}><Ember /></group>
          <Orang hero={hero} pose={k > 0.6 ? 'menelepon' : 'berdiri'} expr={k > 0.6 ? o.expr ?? 'senang' : 'datar'} p={P}
            ry={mix(-Math.PI + 0.35, -Math.PI / 2 - 0.15, k) + (k > 0.6 ? 0.06 * Math.sin(tl * 10) : 0)} tl={tl} />
        </group>
      ),
    };
  }
  // beat 1: holding the bucket, staring across at the stone (west)
  const h = tangan('memegang', 0, 1);
  return {
    cam: mixV([P[0] - 1.75, 1.66, P[2] + 2.35], [P[0] - 1.6, 1.64, P[2] + 2.05], u), at: [P[0] - 0.15, 1.1, P[2]], fov: 40,
    benda: (
      <group>
        {gang}
        <Orang hero={hero} pose="memegang" expr={o.expr ?? 'datar'} p={P} ry={-Math.PI / 2} tl={tl}>
          <group position={[0, h[1] - 0.45, h[2] + 0.05]}><Ember /></group>
        </Orang>
      </group>
    ),
  };
};
