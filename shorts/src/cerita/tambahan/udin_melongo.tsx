import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {EkonomiBerkamar, Panggung, diGerbong, gerbong} from './kereta_belok_cabang';
import {KURSI_N, narti, udin} from './udin_jendela_ekonomi';
import {Sosok, dariLokal, kepalaP, lerpPose, pose} from './tikungan_rel_kampung';

// Inside car 1, now crawling up track 2 beside the standing container train (kereta_belok_cabang's stage): Udin
// still half up out of his seat, mouth open; in the window behind him the containers slide slowly backwards.
// From eye height at the seat across from him.

export const udin_melongo = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, frame = Math.round(tl * 30), expr = s.opsi.expr ?? 'kaget';
  const f = 196 + 3 * tl, g = gerbong(f);
  const at: V3 = [0.2, 0, -0.8], ry = 0.54;
  const pU = lerpPose(pose('duduk', tl), pose('berdiri', tl, {sh: [[-0.25, 0.2], [-0.25, 0.2]], el: [-0.5, -0.5]}), 0.5);
  const h = dariLokal(at, ry, kepalaP(pU));
  const cam = diGerbong(g, [h[0] + 0.78 + 0.05 * u, h[1] - 0.02, h[2] + 1.36 - 0.1 * u]), lihat = diGerbong(g, [h[0] - 0.1, h[1] - 0.42, h[2] - 0.05]);
  return {cam, at: lihat, fov: 50, dalam: true, palang: 1,
    benda: (
      <group>
        <Panggung set={1} frame={frame} />
        <EkonomiBerkamar f={f} frame={frame}>
          <Sosok hero={udin(s)} p={pU} expr={expr} at={at} ry={ry} tl={tl} />
          <Sosok hero={narti(s)} p={pose('duduk', tl, {yaw: 0.55, pitch: -0.2})} expr="senang" at={KURSI_N.p} ry={KURSI_N.ry} tl={tl} />
        </EkonomiBerkamar>
      </group>
    )};
};
