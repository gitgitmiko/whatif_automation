import {Kendaraan} from '../../kit3d/kendaraan';
import {ShotIn, ShotOut} from '../shots';
import {KeretaTikungan, Panggung, Q, SP, W, lampuDepan, mix, rangka, ujung} from './tikungan_rel_kampung';

// The long-distance economy train through the bend (tikungan_rel_kampung's stage). The lens is low on the shoulder
// outside the bend, on the tangent ahead of P (the bend's middle), looking back at P: the train comes at it end-on.
// beat 1: it comes through, its body leaning in to the inside of the bend with the rails, the coaches following;
// 2: from the kampung road further on, a helmeted rider coming round the bend on his lane, laying his bike over just as
// the train leans behind him.

export const kereta_condong_tikungan = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  const cam = ujung(SP, 3.9, 1, 1.05), P = Q(SP, 0, 2.0);
  if (beat === 2) {
    // the rider keeps the road's inner lane (off 6; the fence is at 3), riding round the bend towards a lens that stands
    // on the same road further on, so nothing lies between them; he leans in as the coaches behind him do
    const f = SP - 14 + 7 * tl, m = 4.2 * tl, sm = SP + 1 + m, k = rangka(sm), q = Q(sm, 6.0, 0.03), c = Q(SP + 19, 8.2, 1.35);
    const ry = Math.atan2(-k.tz, k.tx), zx = Math.sin(ry), zz = Math.cos(ry);
    const lean = 0.42, sg = Math.sign(zx * -k.nx + zz * -k.nz) || 1;
    return {
      cam: W(c), at: W(mix3([q[0], 1.7, q[2]], Q(SP - 4, 0, 2.6), 0.42)), fov: 44, lampu: W(lampuDepan(f)),
      benda: (
        <Panggung tl={tl} turun={1}>
          <KeretaTikungan front={f} frame={frame} lit />
          <group position={q} rotation={[0, ry, 0]}>
            <group rotation={[sg * lean, 0, 0]}>
              <Kendaraan jenis="motor_matic" c="#c0392b" siapa="ojol" expr="fokus" frame={frame} jarak={m} />
            </group>
          </group>
        </Panggung>
      ),
    };
  }
  // beat 1: the train comes through the bend at the lens
  const f = SP - 26 + 12 * tl, A = Q(SP - 7, 0, 3.6);
  return {
    cam: W([cam[0], cam[1] + 0.6 + 0.1 * u, cam[2]]), at: W([A[0], A[1] + 0.2 * u, A[2]]), fov: 30, lampu: W(lampuDepan(f)),
    benda: (
      <Panggung tl={tl} turun={1}>
        <KeretaTikungan front={f} frame={frame} lit />
      </Panggung>
    ),
  };
};
const mix3 = (a: [number, number, number], b: [number, number, number], k: number): [number, number, number] => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
