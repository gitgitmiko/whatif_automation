import {V3} from '../../kit3d/core';
import {Hero3D, Pose} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {ISI2, Ember, TALI1, TALI2, Tali, Tergeletak} from './jemuran_bubar';
import {Badan, Diri, capai, tanganDi} from './kardus_keripik_gembung';
import {BagianBelakang, BagianDepan, DI_CAPING, IBU, Jepitan, JepitCaping, L, O, Panggung, XB, XF, lilis, mKepala, tarno, titik} from './sawah_gerbong_copot';
import {PEMUDA, mix, mixV, pose, sm} from './tikungan_rel_kampung';

// The same yard once all is well, in warm morning light.
// beat 1: from above, washing all over the grass, the neighbours laughing with relief, Bu Lilis with her hands on her
// hips; 2: chest high, Pak Tarno grinning sheepishly takes a red peg from Bu Lilis and clips it on the rim of his hat.

const BERSERAK: [V3, number, number][] = [[[-60.9, 0.05, 32.6], 0.5, 0], [[-59.7, 0.06, 31.9], -0.7, 2], [[-57.6, 0.05, 32.4], 0.9, 3], [[-58.9, 0.05, 35.6], 2.4, 5], [[-61.2, 0.05, 35.2], -1.2, 8], [[-57.0, 0.05, 34.7], 0.2, 1], [[-60.1, 0.05, 36.9], 1.3, 4], [[-57.5, 0.05, 36.8], -0.5, 2]];
// hands on the hips: the elbows out and back, the palms at the waist
const pinggang = (tl: number, ubah: Partial<Pose> = {}): Pose => pose('berdiri', tl, {sh: [[0.62, 0.62], [0.62, 0.62]], el: [-1.75, -1.75], ...ubah});

export const jemuran_berantakan = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  const halaman = <><Panggung /><BagianBelakang hidung={XB} frame={0} /><BagianDepan ekor={XF} frame={0} /><Tali a={TALI2[0]} b={TALI2[1]} isi={ISI2} tl={tl} /><Tali a={TALI1[0]} b={TALI1[1]} isi={[[0.1, 2], [0.92, 1]]} kendur={1} tl={tl} />{BERSERAK.map(([p, ry, i], k) => <Tergeletak key={k} p={p} ry={ry} i={i} />)}</>;
  if (beat === 2) {
    const dT: Diri = {hero: tarno(s), at: [-59.62, 0, 33.6], ry: 0.75}, dL: Diri = {hero: lilis(s), at: [-58.42, 0, 33.62], ry: -0.8}, M: V3 = [-59.0, 1.17, 34.12], SISI = -0.35;
    const serah = sm(u / 0.25), naik = sm((u - 0.42) / 0.26), lepas = sm((u - 0.8) / 0.15), pT0 = pose('berdiri', tl, {pitch: mix(0.08, -0.02, naik), yaw: 0.12 * (1 - naik), lean: 0.03});
    const rim = titik(mKepala(dT, pT0), DI_CAPING(SISI)), rehat: V3 = [-59.4, 0.98, 34.1], tuju: V3 = naik < 1 ? mixV(mixV(rehat, M, sm((u - 0.08) / 0.2)), [rim[0] + 0.02, rim[1] - 0.05, rim[2] + 0.05], naik) : mixV([rim[0] + 0.02, rim[1] - 0.05, rim[2] + 0.05], [rim[0] - 0.05, rim[1] - 0.5, rim[2] + 0.1], lepas);
    const pT = capai(dT, pT0, -1, tuju), beri = 1 - sm((u - 0.4) / 0.15), pL0 = pinggang(tl, {yaw: 0.05, pitch: 0.03 * Math.sin(tl * 7)}), pL = beri > 0.02 ? capai(dL, {...pL0, sh: [[-0.3, 0.2], pL0.sh[1]], el: [-0.8, pL0.el[1]]}, 1, mixV([-58.7, 0.95, 34.0], [M[0] + 0.05, M[1], M[2]], serah * beri)) : pL0;
    const h = u < 0.36 ? tanganDi(dL, pL, 1) : tanganDi(dT, pT, -1), terpasang = u > 0.68;
    return {cam: L([-59.0 + 0.12 - 0.3 * u, 1.5, 37.25 - 0.55 * u]), at: L([mix(-58.98, -59.15, sm(u)), 0.86, 33.6]), fov: 46, dalam: true,
      benda: <group position={O}>{halaman}<Badan d={dT} p={pT} expr={u > 0.7 ? 'senang' : 'lega'} tl={tl} /><Badan d={dL} p={pL} expr="senang" tl={tl + 1.3} />
        {terpasang ? <JepitCaping d={dT} p={pT} sisi={SISI} s={2} /> : <group position={[h[0], h[1] + 0.05, h[2] + 0.035]} rotation={[0, 0, 0.2]}><Jepitan s={1.9} nyala={0.3} /></group>}</group>};
  }
  const tawa = (i: number): Partial<Pose> => ({pitch: -0.12 + 0.07 * Math.sin(tl * 13 + i), lean: -0.05 + 0.03 * Math.sin(tl * 13 + i)});
  const W: [Hero3D, V3, number, Pose][] = [
    [lilis(s), [-59.1, 0, 34.0], 0.05, pinggang(tl, {yaw: 0.2 * Math.sin(tl * 1.5), pitch: -0.1})], [tarno(s), [-60.75, 0, 33.7], 0.45, pose('berdiri', tl, {...tawa(1), sh: [[0, 0.12], [-2.2, 0.75]], el: [-0.2, -1.9]})],
    [IBU[0], [-57.7, 0, 33.6], -0.5, pose('berdiri', tl, {...tawa(2), sh: [[-0.75, 0.05], [-0.75, 0.05]], el: [-1.5, -1.5]})], [IBU[1], [-58.3, 0, 31.6], -0.15, pose('melambai', tl, tawa(3))], [{pemeran: 'bapak_kampung'}, [-60.2, 0, 30.4], 0.2, pose('berdiri', tl, tawa(4))], [PEMUDA, [-56.6, 0, 31.4], -0.6, pose('berdiri', tl, tawa(5))],
  ];
  return {cam: L([-58.4 - 1.0 * u, 5.7 - 0.7 * u, 41.2 - 0.6 * u]), at: L([-59.1, 0, 33.4]), fov: 42, dalam: true,
    benda: <group position={O}>{halaman}<Ember p={[-59.9, 0, 35.3]} rebah={1} />{W.map(([hero, at, ry, p], i) => <Badan key={i} d={{hero, at, ry}} p={p} expr={i % 3 === 1 ? 'lega' : 'senang'} tl={tl + i * 0.6} />)}</group>};
};
