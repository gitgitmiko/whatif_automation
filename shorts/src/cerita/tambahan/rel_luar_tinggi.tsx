import {Box, V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {G, Panggung, Q, SP, W, cant, kepalaRel, mix, rangka, sm} from './tikungan_rel_kampung';

// The empty bend, explained (tikungan_rel_kampung's stage). The lens glides slowly and low along the shoulder outside
// the fence, looking ahead along the bend: the outer rail stands higher than the inner one, the sleepers under them
// slope down inwards. Then thin yellow lines draw the difference: a level line out from the inner rail's head across
// to the outer rail, and the short upright between it and the outer rail's head.

// the yellow marks at s (k: how far drawn, 0-1)
export const GarisSelisih: React.FC<{s: number; k: number}> = ({s, k}) => {
  const f = rangka(s), yi = kepalaRel(s, -G / 2), yo = kepalaRel(s, G / 2);
  const a = Q(s, -G / 2), ry = Math.atan2(-f.nz, f.nx);   // x of the group along the outward normal
  const len = (G + 0.35) * sm(k / 0.6), up = (yo - yi) * sm((k - 0.55) / 0.35);
  const Y = '#ffd21f';
  return (
    <group position={[a[0], yi + 0.012, a[2]]} rotation={[0, ry, 0]}>
      {len > 0.01 && <Box p={[len / 2, 0, 0]} s={[len, 0.022, 0.022]} c={Y} e={Y} ei={1.2} shadow={false} />}
      {up > 0.005 && <Box p={[G, up / 2, 0]} s={[0.022, up, 0.022]} c={Y} e={Y} ei={1.2} shadow={false} />}
      {up > 0.005 && [0, up].map((y) => <Box key={y} p={[G, y, 0]} s={[0.09, 0.016, 0.016]} c={Y} e={Y} ei={1.2} shadow={false} />)}
    </group>
  );
};

export const rel_luar_tinggi = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl;
  const sm2 = SP + 4.5;
  const sc = mix(SP - 12, SP - 4, u), c = Q(sc, 3.6, 1.95), t = Q(mix(sc + 6.5, sm2, sm(u)), 0.1, mix(0.2, -0.7, u));
  return {
    cam: W(c), at: W(t), fov: 42,
    benda: (
      <Panggung tl={tl}>
        <GarisSelisih s={sm2} k={(u - 0.4) / 0.5} />
        {cant(sm2) > 0 && null}
      </Panggung>
    ),
  };
};
export type _V = V3;
