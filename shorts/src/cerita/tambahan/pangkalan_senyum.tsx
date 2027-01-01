import {Box, V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {KENDARAAN} from '../../kit3d/kendaraan';
import {Orang, tangan} from './gang_cor';
import {keDunia} from './catatan_nota';
import {Cepat, DARTO_SEAT, Darto, F_STOP, Lokal, MOTOR_X, MOTOR_Z, SEAT_Y, Stasiun, W, exprOf, mixV, sm, sore, yoga} from './pangkalan_ojek_stasiun';

// The ojek stand across from the station on another afternoon (pangkalan_ojek_stasiun's place). beat 1: face-high in
// front of Pak Darto sitting easy on his bike, smiling, the folded receipt in his shirt pocket, the station behind
// him; 2: over his shoulder: he glances at his watch, then points at the line just as the long train flashes through
// far off; 3: from the side, the two of them: he pats the shoulder of grumbling young Mas Yoga (helmet, on his bike)
// and talks, smiling; 4: wide from the stand to the station: the local train stopped on the siding again, doors open,
// nobody on the platform, Pak Darto small in the foreground.

// the folded receipt in his shirt pocket (left chest), in his own frame
const Saku: React.FC = () => (
  <group position={[0.12, 1.12, 0.135]}>
    <Box p={[0, 0, 0]} s={[0.12, 0.12, 0.012]} c="#2f4a2e" shadow={false} />
    <Box p={[0, 0.07, -0.002]} s={[0.07, 0.09, 0.006]} c="#f3eedf" shadow={false} />
  </group>
);

export const pangkalan_senyum = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), o = s.opsi;
  const ex = exprOf(s, 'senang');
  if (beat === 2) {
    // he faces the line; first the watch, then the arm out at the long train going by beyond the station
    const d = {x: -0.84, z: 0.54}, ry = Math.atan2(d.x, d.z), pose = u < 0.42 ? 'menghitung' : 'menunjuk';
    const seat: V3 = [32.2, 0, 14.2], hand = keDunia(seat, ry, tangan(pose, frame, 1));
    const front = -mix2(135, -40, tl / s.T);
    // high over his shoulder, tilted down: he and his watch fill the lower half, the far line runs above the caption
    const cam = W(mixV(keDunia(seat, ry, [0.75, 1.95, -2.9]), keDunia(seat, ry, [0.7, 1.95, -2.6]), sm(u)));
    const at = W(mixV(keDunia(seat, ry, [0.0, 0.75, 3.0]), keDunia(seat, ry, [0.0, 0.8, 3.2]), sm(u)));
    return {
      cam, at, fov: 55,
      benda: (
        <group>
          <Stasiun tl={tl} sinyalUtama={2} />
          <Cepat front={front} frame={frame} lit />
          <group position={W([0, 0, 0])}>
            <Darto s={s} pose={pose} expr={ex} p={seat} ry={ry} tl={tl}><Saku /></Darto>
            <Box p={[hand[0], hand[1] + 0.07, hand[2]]} s={[0.07, 0.035, 0.07]} c="#1a1a1a" m={0.5} shadow={false} />
          </group>
          {sore(cam)}
        </group>
      ),
    };
  }
  if (beat === 3) {
    // Yoga on the west bike, scowling; Pak Darto standing beside him, a hand on his shoulder, patting
    const yP: V3 = [MOTOR_X[0], KENDARAAN.motor_matic.naik.y + 0.02, MOTOR_Z - 0.3], dP: V3 = [MOTOR_X[0] + 0.89, 0, MOTOR_Z - 0.55];
    const pat = Math.max(Math.sin(tl * 9), 0) * 0.035;
    const kiriEx = o.expr_kiri ?? ex, kananEx = o.expr_kanan ?? (u < 0.65 ? 'marah' : 'datar');
    const cam = W(mixV([30.0, 1.75, 18.9], [30.3, 1.7, 18.6], sm(u))), at = W(mixV([31.85, 0.98, 15.4], [31.9, 1.0, 15.4], u));
    const darto = o.kiri && !/yoga/i.test(o.kiri) ? o.kiri : 'Pak Darto';
    return {
      cam, at, fov: 40,
      benda: (
        <group>
          <Stasiun tl={tl} dinaiki={0} />
          <group position={W([0, 0, 0])}>
            <Orang hero={yoga(s)} pose="menyetir" sendi={KENDARAAN.motor_matic.naik.sendi} expr={kananEx} p={yP} ry={0} tl={tl} />
            <Darto s={{...s, opsi: {...o, tokoh: darto}}} pose="menunjuk" expr={kiriEx} p={dP} ry={-Math.PI / 2 - 0.35} tl={tl} tilt={pat}><Saku /></Darto>
          </group>
          {sore(cam)}
        </group>
      ),
    };
  }
  if (beat === 4) {
    // wide from behind the stand: the local waiting again, doors open, the platform empty
    const cam = W(mixV([38.4, 2.4, 12.4], [37.6, 2.25, 13.4], sm(u))), at = W(mixV([3, 2.0, 30], [3, 2.1, 29], u));
    return {
      cam, at, fov: 44,
      benda: (
        <group>
          <Stasiun tl={tl} />
          <Lokal front={F_STOP} frame={frame} pintu={1} />
          <group position={W([0, 0, 0])}>
            <Darto s={s} pose="duduk" expr={ex} p={DARTO_SEAT} ry={Math.atan2(-0.9, 0.44)} tl={tl}><Saku /></Darto>
          </group>
          {sore(cam)}
        </group>
      ),
    };
  }
  // beat 1: face-high in front of him on the east bike, the road and the station behind him
  const seat: V3 = [MOTOR_X[2], SEAT_Y, MOTOR_Z - 0.3], ry = Math.PI / 2 - 0.15;
  const cam = W(mixV([38.5, 1.62, 16.5], [37.8, 1.62, 16.2], sm(u))), at = W(mixV([34.6, 1.98, 15.5], [34.6, 2.0, 15.55], u));
  return {
    cam, at, fov: 38,
    benda: (
      <group>
        <Stasiun tl={tl} />
        <Lokal front={F_STOP} frame={frame} />
        <group position={W([0, 0, 0])}>
          <Darto s={s} pose="duduk" expr={ex} p={seat} ry={ry} tl={tl}><Saku /></Darto>
        </group>
        {sore(cam)}
      </group>
    ),
  };
};
const mix2 = (a: number, b: number, k: number) => a + (b - a) * Math.min(Math.max(k, 0), 1);
