import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {EKOR, KeretaBarang, LAMPU_X, LAMPU_Y, Latar, PERON, depanUntuk} from './kamar_kontrakan_jendela_rel';
import {Petugas} from './petugas_senter_gerbong';

// Night, what the tail lamps are for. 1: slowly in on one small red lamp burning on the corner of a wagon's end, all
// dark round it. 2: low in the middle of the track: a passenger train draws away through the small station, its two
// red lamps lit left and right. 3: beside the officer on the platform: arm straight out, he points at the two red lamps
// as they pass, calling out.
export const lampu_buntut_menyala = (s: ShotIn): ShotOut => {
  const frame = Math.round(s.tl * 30), beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    const ekor = -97 - 9 * s.tl;
    return {cam: [0.02, 0.78 + 0.1 * s.u, -82 - 1.5 * s.tl], at: [0.1, 6.5, -150], fov: 38, benda: (
      <group><Latar frame={frame} /><KeretaBarang jenis="lokal" n={4} front={depanUntuk(ekor, 'lokal', 4)} frame={frame} buntut="nyala" besar={1.8} /></group>)};
  }
  if (beat === 3) {
    // beside him, a little behind: he points down the line at the two lamps going away and turns his head, calling out
    // over his left (pointing) shoulder at chest height: the outstretched arm leads the eye to the two lamps further down the line,
    // and he turns his head back towards us (profile, mouth open) as he calls out
    // reworked: he stands side-on to the line, three-quarters to the camera (which is in front of him, up the
    // platform), his right arm straight out sideways at the two lamps; he looks along the arm, then turns his face
    // to us, mouth open, calling out. The lamps sit in the left of the frame, he on the right, whole.
    const ekor = -149 - 2.8 * s.tl, p: V3 = [3.0, PERON.y, -140.0];
    const lamp = Math.atan2(-p[0], ekor - p[2]), ry = lamp + Math.PI / 2 - 0.05;  // the lamps just off his right side
    const teriak = s.u > 0.3 ? 0.03 + 0.025 * Math.abs(Math.sin(frame * 0.45)) : 0.008;
    const k = Math.min(Math.max((s.u - 0.25) / 0.25, 0), 1), toleh = k * k * (3 - 2 * k);
    // aimed above him so his head sits under the caption band (~60% down), lamps low-left, feet still in frame
    const at: V3 = [1.7, PERON.y + 2.7, -143.5];
    return {cam: [2.3 - 0.05 * s.u, PERON.y + 1.45, -135.2 - 0.15 * s.u], at, fov: 62, benda: (
      <group>
        <Latar frame={frame} />
        <KeretaBarang jenis="lokal" n={4} front={depanUntuk(ekor, 'lokal', 4)} frame={frame} buntut="nyala" besar={2.4} />
        <Petugas s={s} pose="berdiri" expr="fokus" frame={frame} p={p} ry={ry}
          sendi={{sh: [[0.05, 0.12], [-1.57, 1.36]], el: [-0.15, -0.05], pitch: -0.04, yaw: -1.0 + 1.35 * toleh}} ucap={[0.045, teriak]} />
        <pointLight position={[3.6, PERON.y + 2.3, -138.4]} intensity={2.5} distance={4.5} decay={1.5} color="#ffe6c4" />
      </group>)};
  }
  const z = EKOR;
  // from beside the wagon, so the lamp stands against the dark behind the train
  const cam: V3 = [LAMPU_X + 2.6 - 1.2 * s.u, LAMPU_Y + 0.3 - 0.08 * s.u, z - 0.32 + 0.1 * s.u];
  return {cam, at: [LAMPU_X, LAMPU_Y + 0.22, z + 0.16], fov: 30, benda: (
    <group><Latar frame={frame} /><KeretaBarang front={depanUntuk(EKOR)} frame={frame} buntut="nyala" kanan="nyala" /></group>)};
};
