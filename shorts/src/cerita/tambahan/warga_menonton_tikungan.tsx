import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {LayarKamera, pegangHp} from './foto_lalu_bel';
import {HARJO_P, KeretaTikungan, MEJA_Y, MEJA_Z, PEMUDA, Panggung, Q, Sosok, W, dariLokal, diWarung, hadap, harjo, kepalaP, lampuDepan, mix, pose, rangka} from './tikungan_rel_kampung';
import {Bangku3} from './warung_tikungan_gosip';

// The train coming, watched from the warung and the roadside (tikungan_rel_kampung's stage). beat 1: at table height
// past the coffee glasses, the people on the bench all getting up at once; 2: a young man at the warung's front lifts
// his phone to film, the lens behind the phone, the train coming up the straight beyond; 3: close beside Pak Harjo's
// face, holding his breath, the train behind him just reaching the bend.

const PEMUDA_P: V3 = diWarung([2.6, 0.08, 3.0]);

export const warga_menonton_tikungan = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  if (beat === 2) {
    // the phone up and filming: behind it, over his shoulder, the train up the straight
    const f = -95 + 24 * tl, target = Q(f, 0, 2.2);
    const ry = hadap(target[0] - PEMUDA_P[0], target[2] - PEMUDA_P[2]);
    const angkat = Math.min(u / 0.35, 1);
    const {p, mid} = pegangHp(tl, -0.28, mix(1.0, 1.36, angkat), mix(0.25, 0.4, angkat));
    const h = kepalaP(p);
    const ke = (l: V3) => W(dariLokal(PEMUDA_P, ry, l));
    return {
      cam: ke([mid[0] - 0.03, h[1] + 0.05, -0.42]), at: W([target[0], target[1] - 9, target[2]]), fov: 32, lampu: W(lampuDepan(f)),
      benda: (
        <Panggung tl={tl} turun={1}>
          <KeretaTikungan front={f} frame={frame} lit />
          <Sosok hero={PEMUDA} p={{...p, pitch: 0.06}} expr="senang" at={PEMUDA_P} ry={ry} tl={tl}>
            <group position={mid} rotation={[0.03, Math.PI, 0]}><LayarKamera rekam={tl} /></group>
          </Sosok>
          <Bangku3 s={s} tl={tl} keluar berdiri={1} expr="kaget" lihat={0.6} />
        </Panggung>
      ),
    };
  }
  if (beat === 3) {
    // his face in profile, cheeks held, the train behind him at the start of the bend
    const f = -24 + 20 * tl, ry = Math.PI / 2 - 0.15;
    const p = pose('berdiri', tl, {yaw: -0.3, pitch: -0.02, sh: [[0, 0.1], [0, 0.1]], el: [-0.25, -0.25], lean: 0.03});
    const h = kepalaP(p);
    const ke = (l: V3) => W(dariLokal(HARJO_P, ry, l));
    const breath = 0.006 * Math.sin(tl * 1.5);
    return {
      cam: ke([-1.15 + 0.12 * u, h[1] - 0.12 + breath, mix(0.75, 0.62, u)]), at: ke([0.55, h[1] - 0.35, 0.1]), fov: 34,
      benda: (
        <Panggung tl={tl} turun={1}>
          <KeretaTikungan front={f} frame={frame} lit />
          <Sosok hero={harjo(s)} p={p} expr="takut" at={HARJO_P} ry={ry} tl={tl} />
        </Panggung>
      ),
    };
  }
  // beat 1: at table height, glasses in front, the three get up together
  return {
    cam: W(diWarung([mix(-0.1, 0.1, u), MEJA_Y + 0.16, MEJA_Z - 1.12])), at: W(diWarung([0.0, 1.2, 1.8])), fov: 64,
    benda: (
      <Panggung tl={tl} turun={1} atap={false}>
        <Bangku3 s={s} tl={tl} berdiri={Math.min(Math.max((u - 0.15) / 0.5, 0), 1)} expr="kaget" lihat={mix(0, 1, u)} />
      </Panggung>
    ),
  };
};
export const _r = rangka;
