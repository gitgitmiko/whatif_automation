import {ShotIn, ShotOut} from '../shots';
import {F_STOP, Lokal, Stasiun, W, Wash, mixV, sm} from './pangkalan_ojek_stasiun';

// The small station at dusk (pangkalan_ojek_stasiun's place), the platform lamps coming on: one wide line from under
// the canopy along the platform: the name board, the local train waiting quietly on the siding with its cab lit, and
// the signal at the end of the yard showing red, then green; the camera sliding slowly sideways.

export const stasiun_kecil_senja = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, frame = Math.round(tl * 30);
  const cam = W(mixV([9.3, 2.5, 11.0], [8.2, 2.45, 13.6], sm(u))), at = W(mixV([1.0, 3.0, 44], [0.6, 3.0, 46], u));
  return {
    cam, at, fov: 46,
    benda: (
      <group>
        <Stasiun tl={tl} senja sinyalSamping={u < 0.5 ? 0 : 2} />
        <Lokal front={F_STOP} frame={frame} lit />
        <Wash cam={cam} c="#1c2550" o={0.28} />
      </group>
    ),
  };
};
