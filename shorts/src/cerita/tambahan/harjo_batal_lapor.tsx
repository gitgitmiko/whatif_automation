import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {HARJO_P, Panggung, Q, RY_BIDIK, SP, Sosok, TasPerkakas, W, WARUNG, Waterpass, dariLokal, diWarung, hadap, harjo, kepalaP, mix, pose, raih, sm, tanganP} from './tikungan_rel_kampung';
import {Bangku3} from './warung_tikungan_gosip';

// After the train, the gate up again (tikungan_rel_kampung's stage). beat 1: close on Pak Harjo's hands as he squats
// and slides the level back into his open tool bag; 2: half-length from in front, a sheepish smile, scratching his
// head, glancing back at the bend behind him; 3: low over the empty road at the bend, the outer rail still the higher
// one, his long morning shadow across the road; 4: from where he stands, over to the warung: Bu Ijah and the others
// laughing softly as they sit back down.

const keHarjo = (ry: number) => (l: V3) => W(dariLokal(HARJO_P, ry, l));

export const harjo_batal_lapor = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, hero = harjo(s);
  if (beat === 2) {
    // facing away from the bend (it is behind him), the right hand scratching his head
    const ry = RY_BIDIK + Math.PI - 0.35, ke = keHarjo(ry);
    const glance = sm((u - 0.15) / 0.25) * (1 - sm((u - 0.7) / 0.25));
    let p = pose('berdiri', tl, {yaw: mix(0.1, 0.9, glance), pitch: 0.06, sh: [[0, 0.12], [0, 0.12]], el: [-0.2, -0.2]});
    const h = kepalaP(p), garuk = 0.025 * Math.sin(tl * 13);
    p = raih(p, -1, [h[0] - 0.13, h[1] + 0.1 + garuk, h[2] - 0.02]);
    return {
      cam: ke([mix(-0.25, -0.1, u), 1.5, mix(1.75, 1.55, u)]), at: ke([-0.05, 1.32, 0]), fov: 38,
      benda: (
        <Panggung tl={tl}>
          <Sosok hero={hero} p={p} expr="senang" at={HARJO_P} ry={ry} tl={tl} />
        </Panggung>
      ),
    };
  }
  if (beat === 3) {
    // low over the road at the bend, his shadow lying across it (the sun low behind him); he is just out of frame
    const sc = SP - 7, c = Q(sc - 4.2 - 0.6 * u, 9.6, 1.85), t = Q(sc + 9, 0, 0.5);
    const me = Q(sc - 1.6, 7.6), ry = hadap(t[0] - me[0], t[2] - me[2]);
    return {
      cam: W(c), at: W(t), fov: 48,
      benda: (
        <Panggung tl={tl}>
          <Sosok hero={hero} p={pose('berdiri', tl, {sh: [[0.1, 0.25], [0.1, 0.25]], el: [-1.6, -1.6]})} expr="senang" at={me} ry={ry} tl={tl} />
        </Panggung>
      ),
    };
  }
  if (beat === 4) {
    // from his place over to the warung: they laugh softly and sit back down
    const ke = keHarjo(hadap(WARUNG[0] - HARJO_P[0], WARUNG[2] - HARJO_P[2]));
    return {
      cam: ke([mix(0.1, -0.1, u), 1.62, mix(0.15, 0.6, u)]), at: W(diWarung([0.0, 0.55, 1.6])), fov: 32,
      benda: (
        <Panggung tl={tl}>
          <Bangku3 s={s} tl={tl} keluar berdiri={1 - sm(u / 0.7)} tawa={0.8} expr="senang" />
        </Panggung>
      ),
    };
  }
  // beat 1: squatting at the open bag, the level going in end first
  const ry = RY_BIDIK + 1.2, ke = keHarjo(ry);
  const TAS: V3 = [-0.2, 0, 0.5];
  const k = sm(u / 0.85), top: V3 = [TAS[0], mix(0.9, 0.62, k), TAS[2]];
  let p = pose('jongkok', tl, {pitch: 0.45});
  p = raih(p, -1, top);
  p = raih(p, 1, [TAS[0] + 0.2, 0.36, TAS[2] - 0.05]);
  const hR = tanganP(p, -1);
  return {
    cam: ke([0.55 - 0.1 * u, 0.72, 1.05 - 0.1 * u]), at: ke([TAS[0], 0.38, TAS[2]]), fov: 40,
    benda: (
      <Panggung tl={tl}>
        <Sosok hero={hero} nama="jongkok" p={p} expr="datar" at={HARJO_P} ry={ry} tl={tl}>
          <group position={[TAS[0], 0.3, TAS[2]]} rotation={[0, 0.3, 0]}><TasPerkakas buka /></group>
          <group position={[hR[0], Math.max(hR[1] - 0.25, 0.36), hR[2]]} rotation={[0, 0.3, Math.PI / 2]}><Waterpass /></group>
        </Sosok>
      </Panggung>
    ),
  };
};
