import {ShotIn, ShotOut} from '../shots';
import {EKOR, KeretaBarang, Latar, PERON, depanUntuk} from './kamar_kontrakan_jendela_rel';
import {Petugas} from './petugas_senter_gerbong';

// Night. Low in the middle of the track behind the small station: the container train moves off again and draws away
// whole, the two red lamps on its end growing smaller into the dark; the officer stands at the platform's edge.
export const kereta_berangkat_utuh = (s: ShotIn): ShotOut => {
  const frame = Math.round(s.tl * 30), ekor = EKOR - (1.6 * s.tl + 1.1 * s.tl * s.tl);
  return {cam: [0.05, 0.85 + 0.12 * s.u, EKOR + 12 + 1.6 * s.tl], at: [0.35, 6.2, EKOR - 45], fov: 40, benda: (
    <group>
      <Latar frame={frame} />
      <KeretaBarang front={depanUntuk(ekor)} frame={frame} buntut="nyala" besar={1.5} />
      <Petugas s={s} pose="berdiri" expr="lega" frame={frame} p={[2.6, PERON.y, EKOR - 3.5]} ry={-Math.PI / 2 - 0.5} sendi={{yaw: -0.3}} />
    </group>)};
};
