import {V3} from '../../kit3d/core';
import {Pose} from '../../kit3d/person';
import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {JENDELA, KeretaBarang, Latar, LAMPU_X, LAMPU_Y, Meja, Sorot, depanUntuk, diKamar} from './kamar_kontrakan_jendela_rel';

// Two at night: a long container train crawls along the line behind the rented rooms under one street lamp.
// 1: low beside the rail, the locomotive comes on slowly, its headlight sweeping the rooms' back walls.
// 2: from outside the window: the hero's finger tapping the glass as he counts, wagons sliding across the glass.
// 3: from the middle of the track behind the train: the last wagon draws away, its end black, no light at all.
// 4: close on the last wagon's rear corner: the lamp bracket, empty and dark.
export const kereta_barang_malam_pelan = (s: ShotIn): ShotOut => {
  const frame = Math.round(s.tl * 30), beat = s.opsi.beat ?? 1;
  const hero = s.tokoh[s.opsi.tokoh ?? 'Bayu'] ?? Object.values(s.tokoh)[0];
  if (beat === 2) {
    const geser = 4.5 * s.tl, ketuk = Math.max(Math.sin(frame * 0.55), 0);
    const sendi: Partial<Pose> = {sh: [[-1.05 - 0.08 * ketuk, 0.1], [-0.2, 0.12]], el: [-0.3 + 0.25 * ketuk, -0.2], lean: 0.22, pitch: -0.1, yaw: 0.1};
    return {cam: [5.3 + 0.3 * s.u, 1.62, JENDELA.z + 0.1 - 0.15 * s.u], at: [JENDELA.x, 1.2, JENDELA.z - 0.05], fov: 40, benda: (
      <group>
        <Latar frame={frame} pantul={1} pantulGeser={geser} lampuKamar={0.1} />
        <Meja n={18 + Math.floor(s.u * 3)} />
        <Warga hero={hero} pose="menunjuk" expr={s.opsi.expr ?? 'fokus'} frame={frame} position={diKamar(-1.15, 0, -0.52)} rotationY={-Math.PI / 2 + 0.12} sendi={sendi} />
        <pointLight position={[6.2, 2.0, JENDELA.z + 0.4]} intensity={2.5} distance={3.5} decay={1.6} color="#ffd3a0" />
        <KeretaBarang front={60 + 4.5 * s.tl} frame={frame} buntut="kosong" />
      </group>)};
  }
  if (beat === 3) {
    const ekor = -51 - 3.2 * s.tl;
    return {cam: [0.05, 1.45 + 0.1 * s.u, -38.5 - 1.2 * s.u], at: [0.1, 1.6, -95], fov: 42, benda: (
      <group><Latar frame={frame} lampuJalan={0.25} /><KeretaBarang front={depanUntuk(ekor)} frame={frame} buntut="kosong" /></group>)};
  }
  if (beat === 4) {
    const ekor = -52 - 0.5 * s.tl, z = ekor;
    return {cam: [LAMPU_X + 0.55 - 0.1 * s.u, LAMPU_Y + 0.25 - 0.05 * s.u, z + 1.15 - 0.3 * s.u], at: [LAMPU_X - 0.05, LAMPU_Y + 0.2, z], fov: 40, benda: (
      <group>
        <Latar frame={frame} lampuJalan={0.12} />
        <KeretaBarang front={depanUntuk(ekor)} frame={frame} buntut="kosong" />
        <pointLight position={[LAMPU_X + 0.55, LAMPU_Y + 0.25, z + 0.55]} intensity={1.4} distance={1.6} decay={1.5} color="#b4c6f4" />
      </group>)};
  }
  // 1: the locomotive rolls towards the low camera, headlight on
  const front = 36 + 4.5 * s.tl, z = -front;
  return {cam: [2.55, 0.75 + 0.1 * s.u, -63.5 + 0.8 * s.u], at: [1.6, 2.2, z + 6], fov: 46, benda: (
    <group>
      <Latar frame={frame} />
      <KeretaBarang front={front} frame={frame} buntut="kosong" lampu />
      <Sorot p={[0.8, 3.0, z - 0.3]} ke={[7.1, 1.6, z - 9 - 4 * s.u] as V3} i={180} sudut={0.3} jarak={30} />
    </group>)};
};
