import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {EKOR, KeretaBarang, Latar, depanUntuk} from './kamar_kontrakan_jendela_rel';

// Night, the kampung beside the small station. 1: a high drone: the container train standing at the station, the
// platform lamps lit, the line behind it dark. 2: following behind the hero as he hurries down the narrow alley
// beside the track towards the station's iron fence.
export const gang_ke_stasiun_malam = (s: ShotIn): ShotOut => {
  const frame = Math.round(s.tl * 30), beat = s.opsi.beat ?? 1;
  const front = depanUntuk(EKOR);
  if (beat === 2) {
    const hero = s.tokoh[s.opsi.tokoh ?? 'Bayu'] ?? Object.values(s.tokoh)[0];
    const z = -63 - 1.9 * s.tl;
    return {cam: [5.95, 1.7, z + 2.6], at: [5.6, 1.15, z - 6], fov: 48, benda: (
      <group>
        <Latar frame={frame} />
        <KeretaBarang front={front} frame={frame} buntut="kosong" />
        <Warga hero={hero} pose="berjalan" expr="fokus" frame={Math.round(frame * 1.35)} position={[5.55, 0.03, z]} rotationY={Math.PI} />
        <pointLight position={[6.4, 2.6, z + 1.4]} intensity={1.8} distance={5} decay={1.5} color="#ffd3a0" />
      </group>)};
  }
  return {cam: [38 - 4 * s.u, 58 - 3 * s.u, -62 - 6 * s.u], at: [1.5, 0, -125 - 4 * s.u], fov: 44, benda: (
    <group>
      <Latar frame={frame} terang={2.2} />
      <KeretaBarang front={front} frame={frame} buntut="kosong" lampu besar={4} />
    </group>)};
};
