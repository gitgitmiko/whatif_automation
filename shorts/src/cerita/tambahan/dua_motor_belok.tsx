import {ShotIn, ShotOut} from '../shots';
import {ANTRE, CAT, MOTOR_FAJAR, MOTOR_YATI, Motoris, Panggung, S_TENGAH, W, fajar, jalurYati, yati} from './perlintasan_serong_atas';
import {mix, mixV, sm} from './tikungan_rel_kampung';

// The next morning, the last of the rain drying on the road, the gate up and the line empty.
// beat 1: a drone above, Bu Yati turns and cuts the rails square; 2: from the roadside, Fajar comes after her and makes
// the very same turn, dead serious; 3: close on the trays, every egg whole, the sun on them; 4: as in the first shot,
// low in front and backing away, but now two of them, smiling, and the riders behind on their horns.
export const dua_motor_belok = (s: ShotIn): ShotOut => {
  const {tl, u} = s, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), expr = s.opsi.expr ?? 'senang', P = {frame, basah: 0.45};
  if (beat === 2) {
    // from the far side of the road they come one behind the other, she leaves past us, he is still turning
    const p = S_TENGAH - 4.4 + 4.6 * u, f = jalurYati(p), y = jalurYati(p + 2.9);
    return {cam: W([1.6 + 0.3 * u, 2.1 - 0.3 * u, 3.4 - 0.2 * u]), at: W(mixV([-0.9, 0.3, -2.2], [1.0, 0.3, -2.6], sm(u))), fov: 43, benda: (
      <Panggung {...P}>
        <Motoris at={f} jarak={p} hero={fajar(s)} expr={expr} c={MOTOR_FAJAR} frame={frame} roll={f.yaw * 0.08} />
        <Motoris at={y} jarak={p} hero={yati(s)} expr="senang" c={MOTOR_YATI} telur={12} frame={frame} />
      </Panggung>)};
  }
  if (beat === 3) {
    const x = -9 + 0.5 * tl, z = -1.8;
    return {cam: W([x - 0.1 + 0.25 * u, 1.98 - 0.12 * u, z + 1.42 - 0.12 * u]), at: W([x - 0.62, 1.42, z + 0.05]), fov: 40, benda: (
      <Panggung {...P}><Motoris at={{x, z, yaw: 0}} jarak={x} hero={yati(s)} expr={expr} c={MOTOR_YATI} telur={9} goyang={Math.sin(tl * 5) * 0.008} frame={frame} /></Panggung>)};
  }
  if (beat === 4) {
    const x = -10.6 + 1.1 * tl, z = -1.75;
    return {cam: W([x + 2.75 + 0.3 * u, 0.86, z + 0.95 - 0.25 * u]), at: W([x - 0.9, 0.84, z + 0.1]), fov: 54, benda: (
      <Panggung {...P}>
        <Motoris at={{x, z: z - 0.25, yaw: 0}} jarak={x} hero={yati(s)} expr="senang" c={MOTOR_YATI} telur={12} goyang={Math.sin(tl * 6.5) * 0.02} frame={frame} />
        <Motoris at={{x: x - 1.75, z: z + 0.75, yaw: 0}} jarak={x} hero={fajar(s)} expr={expr} c={MOTOR_FAJAR} frame={frame} />
        {([[-4.0, 1.2, 1], [-4.1, -0.35, 0], [-5.9, 0.5, 3]] as const).map(([dx, dz, k], i) => <Motoris key={i} at={{x: x + dx, z: z + dz, yaw: 0}} jarak={x} hero={ANTRE[k]} expr="marah" c={CAT[(i + 3) % 6]} jenis="motor_matic" frame={frame + i * 19} bel={(Math.floor(frame / 9) + i) % 3 !== 0} />)}
      </Panggung>)};
  }
  const p = mix(S_TENGAH - 5.2, S_TENGAH + 0.9, sm(u) * 0.6 + u * 0.4), at = jalurYati(p);
  return {cam: W([2.6, 11.5 - 1.6 * u, 3.0]), at: W([0.75, 0, -0.35]), fov: 40, benda: (
    <Panggung {...P}><Motoris at={at} jarak={p} hero={yati(s)} expr={expr} c={MOTOR_YATI} telur={12} frame={frame} roll={at.yaw * 0.06} /></Panggung>)};
};
