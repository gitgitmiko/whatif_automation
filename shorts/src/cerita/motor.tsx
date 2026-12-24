import {KENDARAAN, Kendaraan} from '../kit3d/kendaraan';
import {Warga, helmDari} from '../kit3d/tokoh/warga';
import type {Motor} from './shots';

// A motorcycle of a story with its rider in the saddle, helmet on. Which model and colour follow from its place in the
// shot, so a queue is mixed; the wheels turn with the distance it moves along its own heading.
const RUPA: [('motor_matic' | 'motor_bebek'), string][] = [['motor_matic', '#cf2027'], ['motor_bebek', '#1d1f23'], ['motor_matic', '#2a5fa8'], ['motor_matic', '#e9ebec'], ['motor_bebek', '#2a5fa8']];
export const MotorCerita: React.FC<{m: Motor; i: number; frame: number}> = ({m, i, frame}) => {
  const [jenis, c] = RUPA[i % RUPA.length], n = KENDARAAN[jenis].naik, r = m.rider;
  // a rider placed away from the bike is not riding it: drawn where the shot says
  const duduk = r && Math.hypot(r.p[0] - m.p[0], r.p[2] - m.p[2]) < 0.6, {hip, knee, y} = n.sendi;
  return (
    <>
      <group position={m.p} rotation={[m.rusak ? Math.PI / 2 : 0, m.ry, 0]}>
        <Kendaraan jenis={jenis} c={c} jarak={m.p[0] * Math.cos(m.ry) - m.p[2] * Math.sin(m.ry)} />
        {r && duduk && <Warga hero={r.hero} helm={helmDari(r.hero)} pose={r.pose} expr={r.expr} frame={frame + i * 11} bawa={false} position={[n.x, n.y, 0]} rotationY={Math.PI / 2 + (r.ry - m.ry - Math.PI / 2)}
          sendi={r.pose === 'menyetir' ? n.sendi : {hip, knee, y}} />}
      </group>
      {r && !duduk && <Warga hero={r.hero} helm={helmDari(r.hero)} pose={r.pose} expr={r.expr} frame={frame + i * 11} position={r.p} rotationY={r.ry} scale={r.scale} />}
    </>
  );
};
