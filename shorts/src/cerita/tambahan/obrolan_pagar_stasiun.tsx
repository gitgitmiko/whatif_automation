import {V3} from '../../kit3d/core';
import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {EKOR, KeretaBarang, Latar, PERON, depanUntuk, tanganKanan} from './kamar_kontrakan_jendela_rel';
import {Petugas, SIAPA, Senter, pegangSenter, pemudaDari} from './petugas_senter_gerbong';

// Night, at the iron fence behind the small station's platform, by the dark last wagon. The young man stands outside
// the fence on the path, the officer on the platform above him. 1: from the officer's side, the young man leaning on
// the fence asks, pointing at the train (his face large, from the front). 2: from behind the young man across the
// fence: the officer turns to him, serious, his torch pointed at the ground, the dark wagon behind him.
export const BAYU: V3 = [7.75, 0, -110.5];
export const JOKO: V3 = [6.25, PERON.y, -110.3];
export const obrolan_pagar_stasiun = (s: ShotIn): ShotOut => {
  const frame = Math.round(s.tl * 30), beat = s.opsi.beat ?? 1;
  const kereta = <KeretaBarang front={depanUntuk(EKOR)} frame={frame} buntut="kosong" />;
  const bayu = pemudaDari(s);
  if (beat === 2) {
    const k = Math.min(s.u / 0.3, 1), toleh = k * k * (3 - 2 * k);
    const ry = 1.2, sendi = {...pegangSenter('berdiri', frame, [-0.4, 0.18], -0.3), yaw: -1.0 * (1 - toleh)};
    const tangan = tanganKanan(SIAPA, 'berdiri', frame, sendi, JOKO, ry);
    return {cam: [8.45 - 0.15 * s.u, 1.86, -110.85 + 0.1 * s.u], at: [JOKO[0], 1.78, JOKO[2]], fov: 30 - 2 * s.u, benda: (
      <group>
        <Latar frame={frame} />{kereta}
        <Petugas s={s} pose="berdiri" expr={s.opsi.expr ?? 'datar'} frame={frame} p={JOKO} ry={ry} sendi={sendi} />
        <Senter tangan={tangan} ke={[JOKO[0] + 0.9, PERON.y, JOKO[2] - 0.3]} nyala />
        <Warga hero={bayu} pose="berdiri" expr="takut" frame={frame} position={BAYU} rotationY={-Math.PI / 2 + 0.15} />
        <pointLight position={[7.6, 2.4, -110.0]} intensity={2.2} distance={4} decay={1.5} color="#ffd9a8" />
      </group>)};
  }
  const hero = s.tokoh[s.opsi.tokoh ?? 'Bayu'] ?? bayu;
  return {cam: [6.4 + 0.12 * s.u, 1.98 - 0.04 * s.u, -111.55 + 0.1 * s.u], at: [BAYU[0], 1.25, BAYU[2]], fov: 36 - 2 * s.u, benda: (
    <group>
      <Latar frame={frame} />{kereta}
      <Warga hero={hero} pose="menunjuk" expr={s.opsi.expr ?? 'takut'} frame={frame} position={BAYU} rotationY={-2.0} sendi={{pitch: -0.12}} />
      <Petugas s={s} pose="berdiri" expr="datar" frame={frame} p={JOKO} ry={Math.PI / 2} />
      <pointLight position={[6.7, 2.3, -111.3]} intensity={2.2} distance={4} decay={1.5} color="#ffe0b8" />
    </group>)};
};
