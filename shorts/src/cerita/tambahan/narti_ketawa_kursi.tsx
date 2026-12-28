import {V3} from '../../kit3d/core';
import {Hero3D, Pose} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {ISI_EKO} from './kereta_belok_cabang';
import {keLokal} from './udin_berdiri_panik';
import {Bekal, Gerbong, KURSI_N, KURSI_U, Pantulan, R, SEDEKAP, narti, udin} from './udin_jendela_ekonomi';
import {Sosok, dariLokal, kepalaP, pose, raih, sm} from './tikungan_rel_kampung';

// Back in the economy coach, running calmly on along the side track.
// beat 1: Narti's wide smile, holding back a laugh, from the facing seat; 2: the two of them, she pats his shoulder as
// she talks (her face to the lens, mouth clear); 3: from the aisle, Udin back in his seat scratching his head, sheepish,
// the passengers across the aisle smiling too; 4: his forehead on the window, looking back at the switch falling
// behind, the lens outside the glass facing him.

const GADIS: Hero3D = {pemeran: 'gadis', seragam: '#5aa7a0', celana: '#2f3e57'};
const BAPAK: Hero3D = {pemeran: 'bapak_kampung'};
const tanpa = (keys: string[]) => Object.fromEntries(Object.entries(ISI_EKO).filter(([k]) => !keys.includes(k)));

export const narti_ketawa_kursi = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, hU = udin(s), hN = narti(s), expr = s.opsi.expr ?? 'senang';
  const exU = s.opsi.tokoh === 'Udin' ? expr : 'lega', exN = s.opsi.tokoh === 'Narti' ? expr : 'senang';
  if (beat === 4) {
    // turned to the glass and back along the train, forehead against it; the lens outside, facing him
    const ubah: Partial<Pose> = {lean: 0.3, yaw: 1.1, pitch: 0.05};
    const at: V3 = [-0.2, 0, -0.95], ry = Math.PI / 2 + 0.45, h = dariLokal(at, ry, kepalaP(pose('duduk', tl, ubah)));
    return {cam: R([h[0] - 0.85 + 0.08 * u, h[1] + 0.05, -2.6 + 0.08 * u]), at: R([h[0] + 0.05, h[1] - 0.42, h[2]]), fov: 36, dalam: true,
      benda: (
        <Gerbong tl={tl} kulit kaca={0.2} jalan={900}>
          <Sosok hero={hU} p={pose('duduk', tl, ubah)} expr={exU} at={R(at)} ry={ry} tl={tl} />
          <Sosok hero={hN} p={pose('duduk', tl, {yaw: 0.7})} expr="senang" at={R(KURSI_N.p)} ry={KURSI_N.ry} tl={tl}><Bekal /></Sosok>
          <Pantulan tl={tl} v={0.5} />
        </Gerbong>
      )};
  }
  if (beat === 3) {
    // from the aisle: back in his seat, his right hand scratching his head; across the aisle they smile
    const p0 = pose('duduk', tl, {yaw: -0.2, pitch: 0.12}), h = kepalaP(p0);
    const gar: V3 = [h[0] - 0.09, h[1] + 0.13, h[2] - 0.02 + 0.03 * Math.sin(tl * 11)];
    const pU = raih(p0, -1, gar);
    // from the aisle a row ahead, over the seat backs: the two across the aisle from him (5C, 5D) smile too
    const t5C = {p: [-0.57, 0, 0.56] as V3, ry: Math.PI / 2}, t5D = {p: [-0.57, 0, 1.08] as V3, ry: Math.PI / 2};
    return {cam: R([2.05 - 0.15 * u, 1.7, -0.3]), at: R([-0.57, 0.5, -0.42]), fov: 60, dalam: true,
      benda: (
        <Gerbong tl={tl} jalan={760} isi={tanpa(['6D', '7A', '7C'])}>
          <Sosok hero={hU} p={pU} expr={exU} at={R(KURSI_U.p)} ry={KURSI_U.ry} tl={tl} />
          <Sosok hero={hN} p={pose('duduk', tl, {yaw: 0.55})} expr="senang" at={R(KURSI_N.p)} ry={KURSI_N.ry} tl={tl}><Bekal /></Sosok>
          <Sosok hero={GADIS} p={pose('duduk', tl, {yaw: 0.65})} expr="senang" at={R(t5C.p)} ry={t5C.ry} tl={tl} />
          <Sosok hero={BAPAK} p={pose('duduk', tl, {yaw: 0.5})} expr="senang" at={R(t5D.p)} ry={t5D.ry} tl={tl} />
        </Gerbong>
      )};
  }
  if (beat === 2) {
    // she pats his shoulder as she says it: her left hand at his right shoulder, tapping
    const pUdin = pose('duduk', tl, {yaw: 0.35});
    const bahu = dariLokal(KURSI_U.p, KURSI_U.ry, [-0.17, 1.222 + (pUdin.y ?? 0) - 0.02, 0.02]);
    const tepuk: V3 = [bahu[0], bahu[1] + 0.035 * Math.max(Math.sin(tl * 7), 0), bahu[2]];
    const pN = raih(pose('duduk', tl, {yaw: -0.2}), 1, keLokal(KURSI_N.p, KURSI_N.ry, tepuk));
    return {cam: R([1.0 - 0.08 * sm(u), 1.24, -0.7]), at: R([-0.55, 0.98, -0.84]), fov: 52, dalam: true,
      benda: (
        <Gerbong tl={tl} jalan={700}>
          <Sosok hero={hU} p={pUdin} expr="lega" at={R(KURSI_U.p)} ry={KURSI_U.ry} tl={tl} />
          <Sosok hero={hN} p={pN} expr={exN} at={R(KURSI_N.p)} ry={KURSI_N.ry} tl={tl} />
        </Gerbong>
      )};
  }
  // beat 1: from the facing seat, close on her wide smile, Udin beside her at the edge
  return {cam: R([1.0 - 0.1 * sm(u), 1.2, -0.5]), at: R([-0.5, 0.82, -0.62]), fov: 40, dalam: true,
    benda: (
      <Gerbong tl={tl} jalan={640}>
        <Sosok hero={hU} p={pose('duduk', tl, SEDEKAP)} expr="datar" at={R(KURSI_U.p)} ry={KURSI_U.ry} tl={tl} />
        <Sosok hero={hN} p={pose('duduk', tl, {yaw: -0.15, pitch: 0.05})} expr={exN} at={R(KURSI_N.p)} ry={KURSI_N.ry} tl={tl}><Bekal /></Sosok>
      </Gerbong>
    )};
};
