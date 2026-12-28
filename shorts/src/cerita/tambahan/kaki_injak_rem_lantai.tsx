import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {EkonomiBerkamar, Panggung} from './kereta_belok_cabang';
import {KacaDepan, lensaJendela} from './jendela_percabangan_depan';
import {Gerbong, KURSI_N, KURSI_U, R, narti, udin} from './udin_jendela_ekonomi';
import {Sosok, mix, pose, sm} from './tikungan_rel_kampung';

// beat 1: from the window of car 1 (beside the glass, as in jendela_percabangan_depan), the standing container train
// growing bigger and nearer, the ballast beside the line streaming past below;
// 2: low and close on Udin's sandalled right foot pressing the coach floor with all his strength, like a brake pedal,
// Narti's knees beside it.

export const kaki_injak_rem_lantai = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  if (beat === 2) {
    const tekan = sm(u * 2.5), gemetar = 0.035 * Math.sin(tl * 38) * tekan;
    // the right leg pushed forward and down, the knee opened, trembling; the left one still bent
    const pU = pose('duduk', tl, {hip: [-1.5, -1.33 + gemetar * 0.4], knee: [1.5, mix(1.5, 1.0, tekan) + gemetar], lean: -0.12 * tekan, sh: [[-0.4, 0.25], [-0.4, 0.3]], el: [-0.4, -0.4]});
    const kaki: V3 = [-0.02, 0.06, -0.99];
    // from above the aisle floor: the foot in the lower part of the picture (below the caption), Narti's knees beside it
    return {cam: R([kaki[0] + 0.95 - 0.08 * u, 0.85, kaki[2] + 0.62 - 0.04 * u]), at: R([kaki[0] + 0.02, 0.42, kaki[2] + 0.18]), fov: 54, dalam: true, shake: 0.004 * tekan,
      benda: (
        <Gerbong tl={tl} jalan={640}>
          <Sosok hero={udin(s)} p={pU} expr="takut" at={R(KURSI_U.p)} ry={KURSI_U.ry} tl={tl} />
          <Sosok hero={narti(s)} p={pose('duduk', tl, {yaw: 0.4})} expr="kaget" at={R(KURSI_N.p)} ry={KURSI_N.ry} tl={tl} />
        </Gerbong>
      )};
  }
  // beat 1: still running straight at it, faster than he would like; the lens tightening as it closes in
  const f = 48 + 8 * tl, cam = lensaJendela(f, 2.25, 2.35);
  const at: V3 = [0.5, -7.5, 134], fov = mix(40, 28, sm(u));
  return {cam, at, fov, palang: 1, shake: 0.008,
    benda: <group><Panggung set={0} frame={frame} /><EkonomiBerkamar f={f} frame={frame} /><KacaDepan cam={cam} at={at} fov={fov} tl={tl} /></group>};
};
