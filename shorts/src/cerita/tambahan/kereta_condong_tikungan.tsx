import {Kendaraan} from '../../kit3d/kendaraan';
import {ShotIn, ShotOut} from '../shots';
import {G, KeretaTikungan, Panggung, Q, SP, W, cant, lampuDepan, mix, rangka, ujung} from './tikungan_rel_kampung';

// The long-distance economy train through the bend (tikungan_rel_kampung's stage). The lens is low on the shoulder
// outside the bend, on the tangent ahead of P (the bend's middle), looking back at P: the train comes at it end-on.
// beat 1: it comes through, its body leaning in to the inside of the bend with the rails, the coaches following;
// 2: the same lens, a helmeted rider on the kampung road in front, laying his bike over into the bend just as far
// as the train leans behind him.

export const kereta_condong_tikungan = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  const cam = ujung(SP, 3.9, 1, 1.05), P = Q(SP, 0, 2.0);
  if (beat === 2) {
    const f = SP - 32 + 12 * tl;
    // the rider on the road's inner lane, coming round towards the lens, leaning as far as the coaches
    const k = rangka(SP + 14), q = mix3([cam[0], 0.03, cam[2]], Q(SP - 7, 7.0, 0.03), 0.32 - 0.06 * u);
    const ry = Math.atan2(-k.tz, k.tx), zx = Math.sin(ry), zz = Math.cos(ry);
    const lean = Math.min(Math.max(Math.atan2(cant(SP), G) * 4, 0.36), 0.45), sg = Math.sign(zx * -k.nx + zz * -k.nz) || 1;
    return {
      cam: W([cam[0], cam[1] + 0.5, cam[2]]), at: W(mix3([q[0], 0.9, q[2]], Q(SP - 7, 0, 2.4), 0.45)), fov: 50, lampu: W(lampuDepan(f)),
      benda: (
        <Panggung tl={tl} turun={1}>
          <KeretaTikungan front={f} frame={frame} lit />
          <group position={q} rotation={[0, ry, 0]}>
            <group rotation={[sg * lean, 0, 0]}>
              <Kendaraan jenis="motor_matic" c="#c0392b" siapa="ojol" expr="fokus" frame={frame} jarak={2.5 * u} />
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
