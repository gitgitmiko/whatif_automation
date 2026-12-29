import {Pemeran} from '../../kit3d/tokoh/pemeran';
import {ShotIn, ShotOut} from '../shots';
import {ANTRE, Antrean, CAT, MOTOR_FAJAR, MOTOR_YATI, Motoris, Panggung, Titik, W, Y_TROTOAR, fajar, yati} from './perlintasan_serong_atas';
import {mix, mixV, sm} from './tikungan_rel_kampung';

// The road just before the skewed crossing, gate up: Bu Yati in front with her eggs, Fajar stuck behind her, then the
// ojol rider and more and more bikes.
// beat 1: high from the side, sliding back along a queue that keeps growing; 2: Fajar's face, a hand thrown up, calling
// out to the front; 3: by the bamboo warung, its seller and a customer pointing at Bu Yati and grinning as she rolls
// by; 4: Bu Yati's hand on the red raffia round the trays, then up to her quiet smile.
export const antrean_ratu_belok = (s: ShotIn): ShotOut => {
  const {tl, u} = s, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), expr = s.opsi.expr ?? 'marah';
  const maju = 0.35 * tl, depan: Titik = {x: -5.2 + maju, z: -1.7, yaw: 0};
  const Yati = <Motoris at={depan} jarak={maju} hero={yati(s)} expr={beat === 4 ? 'senang' : 'biasa'} c={MOTOR_YATI} telur={12} goyang={Math.sin(tl * 5) * 0.012} frame={frame} />;
  if (beat === 2) {
    const f: Titik = {x: -8.3 + 0.2 * tl, z: -1.55, yaw: 0}, w = Math.sin(tl * 7.5);
    return {cam: W([f.x + 1.75 - 0.15 * u, 1.72, f.z + 0.62 - 0.25 * u]), at: W([f.x - 0.2, 1.4, f.z + 0.05]), fov: 38, benda: (
      <Panggung frame={frame}>
        <Motoris at={f} jarak={f.x} hero={fajar(s)} expr={expr} c={MOTOR_FAJAR} frame={frame} sendi={{sh: [[-0.74, 0.16], [-1.35 + 0.16 * w, 0.75]], el: [-0.5, -1.25 + 0.2 * w], yaw: 0.12 + 0.05 * w, pitch: -0.03}} />
        <Antrean x0={-10.7} n={5} frame={frame} jarak={0.2 * tl} />
      </Panggung>)};
  }
  if (beat === 3) {
    const y: Titik = {x: -17.5 + 0.35 * tl, z: -3.0, yaw: 0}, g = Math.sin(tl * 9) * 0.05;
    return {cam: W([-10.5 - 0.4 * u, 1.6, -3.3 + 0.1 * u]), at: W([-16, 0.85, -4.0]), fov: 42, benda: (
      <Panggung frame={frame} penjual={false} pembeli={[]}>
        <Motoris at={y} jarak={y.x} hero={yati(s)} expr="biasa" c={MOTOR_YATI} telur={12} goyang={Math.sin(tl * 5) * 0.012} frame={frame} />
        <Motoris at={{x: y.x - 2.7, z: -1.5, yaw: 0}} jarak={y.x} hero={fajar(s)} expr="marah" c={MOTOR_FAJAR} frame={frame} />
        {/* the left arm points (menunjuk): turned so that it reaches for her while the face stays towards us */}
        <Pemeran siapa="ibu_pedagang" pose="menunjuk" expr={expr} frame={frame} bawa={false} position={[-15.5, Y_TROTOAR, -4.1]} rotationY={0.15} sendi={{sh: [[-1.35 + g, -0.4], [-0.75, 0.35]], el: [-0.1, -2.0], yaw: 0.95, lean: 0.03 + g * 0.4}} />
        <Pemeran siapa="petani" pose="menunjuk" expr={expr} frame={frame + 31} bawa={false} position={[-15.95, Y_TROTOAR, -4.7]} rotationY={0.2} sendi={{sh: [[-1.4 - g, -0.3], [0, 0.14]], yaw: 0.9}} />
      </Panggung>)};
  }
  if (beat === 4) {
    const k = sm((u - 0.38) / 0.42), a = depan.x, tarik = Math.sin(tl * 6) * (1 - k);
    return {
      cam: W(mixV([a - 0.2, 1.5, 0.15], [a + 1.4, 1.6, -0.15], k)), at: W(mixV([a - 0.44, 1.12, -1.55], [a - 0.14, 1.12, -1.68], k)), fov: mix(46, 40, k),
      benda: (
        <Panggung frame={frame}>
          <Motoris at={depan} jarak={maju} hero={yati(s)} expr={expr} c={MOTOR_YATI} telur={12} frame={frame} sendi={{sh: [[-0.74, 0.16], [1.22 + 0.05 * tarik, 0.24]], el: [-0.5, -0.5 - 0.12 * tarik], yaw: mix(-1.0, -0.42, k), pitch: mix(0.22, 0, k)}} />
          <Antrean x0={-8.4} n={3} frame={frame} expr="marah" />
        </Panggung>
      ),
    };
  }
  // the ones at the tail are still rolling up
  const datang = (i: number) => -Math.max(0, (i - 2) * 1.6 - 5.5 * u * (1 + i * 0.12)) * 1.5;
  return {cam: W([mix(-1.6, -8.6, sm(u)), 4.3 + 0.9 * u, 3.0 + 0.5 * u]), at: W([mix(-7.6, -16.5, sm(u)), 0.5, -1.75]), fov: 50, benda: (
    <Panggung frame={frame}>
      {Yati}
      <Motoris at={{x: -7.9, z: -1.35, yaw: 0}} jarak={0} hero={fajar(s)} expr={expr} c={MOTOR_FAJAR} frame={frame} />
      <Motoris at={{x: -10.0, z: -2.3, yaw: 0}} jarak={0} hero={ANTRE[0]} expr={expr} c={CAT[1]} jenis="motor_matic" frame={frame + 9} bel={Math.floor(frame / 9) % 2 === 0} />
      <Antrean x0={-12.0} n={9} dari={1} frame={frame} expr={expr} geser={datang} bel />
    </Panggung>)};
};
