import {ShotIn, ShotOut} from '../shots';
import {ANTRE, CAT, MOTOR_YATI, Motoris, Panggung, W, yati} from './perlintasan_serong_atas';

// Bu Yati on her underbone bike with a tower of egg trays tied behind her, riding slowly towards the skewed crossing on
// a bright morning. The camera is low in front of her and backs away; the trays sway a little, and right behind her
// three riders lean on their horns with angry faces. The bamboo warung goes by on her left.
export const motor_telur_diklakson = (s: ShotIn): ShotOut => {
  const {tl, u} = s, frame = Math.round(tl * 30), x = -12.4 + 1.15 * tl, z = -1.7;
  const belakang: [number, number, number][] = [[-2.5, -0.78, 3], [-2.9, 0.95, 1], [-4.7, 0.05, 0]];
  return {
    cam: W([x + 3.3 + 0.25 * u, 0.85, z + 0.8 - 0.2 * u]), at: W([x - 0.6, 0.93, z - 0.02]), fov: 50,
    benda: (
      <Panggung frame={frame}>
        <Motoris at={{x, z, yaw: Math.sin(tl * 2.1) * 0.02}} jarak={x} hero={yati(s)} expr={s.opsi.expr ?? 'biasa'} c={MOTOR_YATI} telur={14} goyang={Math.sin(tl * 6.5) * 0.02} frame={frame} />
        {belakang.map(([dx, dz, k], i) => <Motoris key={i} at={{x: x + dx + Math.sin(tl * 1.7 + i) * 0.12, z: z + dz, yaw: 0}} jarak={x} hero={ANTRE[k]} expr="marah" c={CAT[(i + 3) % 6]} jenis={i === 1 ? 'motor_bebek' : 'motor_matic'} frame={frame + i * 19} bel={(Math.floor(frame / 9) + i) % 3 !== 0} />)}
      </Panggung>
    ),
  };
};
