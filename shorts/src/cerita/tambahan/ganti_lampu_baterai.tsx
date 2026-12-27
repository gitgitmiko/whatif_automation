import {V3} from '../../kit3d/core';
import {Pose} from '../../kit3d/person';
import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {EKOR, KeretaBarang, LAMPU_X, LAMPU_Y, Latar, Lentera, PERON, depanUntuk, tanganKanan} from './kamar_kontrakan_jendela_rel';
import {BAYU} from './obrolan_pagar_stasiun';
import {Petugas, SIAPA, pemudaDari} from './petugas_senter_gerbong';

// Night, the end of the container train at the small station. 1: close: the officer hangs a new battery lantern on
// the last wagon's bracket; its red light comes on and lights his face. 2: wide, from the middle of the track behind the
// train: he steps back, points at the two red lamps burning and calls out; the young man small at the fence.
export const ganti_lampu_baterai = (s: ShotIn): ShotOut => {
  const frame = Math.round(s.tl * 30), beat = s.opsi.beat ?? 1, front = depanUntuk(EKOR);
  const kait: V3 = [LAMPU_X, LAMPU_Y, EKOR + 0.16];
  if (beat === 2) {
    const k = Math.min(s.u / 0.35, 1), mundur = k * k * (3 - 2 * k), p: V3 = [2.55 + 0.25 * mundur, PERON.y, EKOR + 1.3 + 0.7 * mundur];
    const ry = Math.atan2(-p[0] + 0.2, EKOR - p[2]), teriak = s.u > 0.4 ? 0.03 + 0.025 * Math.abs(Math.sin(frame * 0.45)) : 0.008;
    return {cam: [1.5 + 0.1 * s.u, 2.6, EKOR + 12.5 + 1.0 * s.u], at: [2.4, 3.1, EKOR - 3], fov: 56, benda: (
      <group>
        <Latar frame={frame} />
        <KeretaBarang front={front} frame={frame} buntut="nyala" />
        <Petugas s={s} pose="menunjuk" expr={s.opsi.expr ?? 'lega'} frame={frame} p={p} ry={ry} sendi={{yaw: 0.5, pitch: -0.08}} ucap={[0.045, teriak]} />
        <Warga hero={pemudaDari(s)} pose="berdiri" expr="lega" frame={frame} position={[BAYU[0], BAYU[1], -117.5]} rotationY={-Math.PI / 2 + 0.5} />
      </group>)};
  }
  // 1: standing on the ballast behind the wagon, the lantern carried up in his hand, hooked on at u 0.4, lit at 0.5
  const p: V3 = [1.12, 0.36, EKOR + 0.82], ry = Math.atan2(kait[0] - p[0], kait[2] - p[2]) - 0.3;
  const naik = Math.min(s.u / 0.4, 1), angkat = naik * naik * (3 - 2 * naik);
  const sendi: Partial<Pose> = {sh: [[-1.05 - 0.25 * angkat, 0.15], [-1.05 - 0.3 * angkat, 0.12]], el: [-0.5, -0.45 + 0.2 * angkat], pitch: 0.12, yaw: -0.1};
  const tangan = tanganKanan(SIAPA, 'berdiri', frame, sendi, p, ry);
  const bawa: V3 = [tangan.p[0], tangan.p[1] - 0.17, tangan.p[2]];
  const di: V3 = s.u < 0.4 ? bawa : kait, nyala = s.u < 0.5 ? 0 : Math.min((s.u - 0.5) / 0.08, 1) * (s.u < 0.56 && frame % 3 === 0 ? 0.4 : 1);
  return {cam: [3.7 - 0.25 * s.u, 2.05, EKOR - 0.25 + 0.1 * s.u], at: [1.1, 1.5, EKOR + 0.42], fov: 50, benda: (
    <group>
      <Latar frame={frame} />
      <KeretaBarang front={front} frame={frame} buntut="kosong" />
      <Lentera p={di} nyala={nyala} />
      {nyala > 0 && <pointLight position={[kait[0] + 0.5, kait[1] + 0.25, kait[2] + 0.45]} intensity={3.5 * nyala} distance={3} decay={1.4} color="#ff3020" />}
      <Petugas s={s} pose="berdiri" expr={s.opsi.expr ?? 'fokus'} frame={frame} p={p} ry={ry} sendi={sendi} />
      <pointLight position={[2.6, 2.6, EKOR + 0.4]} intensity={1.2} distance={4} decay={1.5} color="#c8d4ff" />
    </group>)};
};
