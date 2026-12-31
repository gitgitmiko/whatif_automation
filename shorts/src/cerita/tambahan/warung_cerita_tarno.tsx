import {V3} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {Warung} from '../../kit3d/warung';
import {Bangku} from '../../kit3d/warung/perabot';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Diri, capai} from './kardus_keripik_gembung';
import {IBU, JepitCaping, KeretaUtuh, L, O, Panggung, fr, tarno} from './sawah_gerbong_copot';
import {PEMUDA, mix, mixV, pose, sm} from './tikungan_rel_kampung';

// Warung Mbok Sri, a bamboo stall at the edge of the rice, another morning. Pak Tarno on the bench, the red peg on his
// hat, two hands playing the wagons that part; three customers lean in. Then the lens goes past his shoulder to the
// climb, where a train comes up: the view of the story's first line.
export const warung_cerita_tarno = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, frame = fr(s), d: Diri = {hero: tarno(s), at: [17.5, 0.08, 46.6], ry: -0.95};
  const pisah = 0.13 + 0.17 * (0.5 - 0.5 * Math.cos(tl * 3.4)), M = [-0.42, 1.04, 0.34], di = (k: number): V3 => [d.at[0] + M[0] + k * 0.6, d.at[1] + M[1] + 0.02 * Math.sin(tl * 7), d.at[2] + M[2] + k * -0.8 * 0];
  const p0 = pose('duduk', tl, {lean: 0.12, pitch: 0.02, yaw: 0.18 * Math.sin(tl * 1.6)}), p = capai(d, capai(d, p0, 1, di(pisah)), -1, di(-pisah));
  const W: [Hero3D, V3, number][] = [[IBU[0], [15.75, 0.08, 45.6], 0.95], [PEMUDA, [15.95, 0.08, 44.7], 0.75], [{pemeran: 'bapak_kampung'}, [16.7, 0.08, 44.9], 0.5]];
  const k = sm((u - 0.48) / 0.5);  // the look dips on the way, so his face stays above the caption
  return {cam: L(mixV([18.6 - 0.2 * u, 1.75, 52.2 - 0.5 * u], [18.45, 2.0, 45.4], k)), at: L(mixV([16.4, -0.1, 45.55], [19.6, 1.0, 24], k).map((q, i) => (i === 1 ? q - 9 * k * (1 - k) ** 2 : q)) as V3), fov: mix(56, 60, k), dalam: true,
    benda: (
      <group position={O}><Panggung /><KeretaUtuh hidung={84 + 4 * tl} frame={frame} />
        <Warung jenis="warung_kampung" nama="WARUNG MBOK SRI" position={[14.6, 0.06, 42.2]} rotationY={0.35} frame={frame} penjual="nenek" />
        <Bangku p={[17.5, 0.08, 46.55]} w={1.5} ry={-0.95} c="#9a7a55" /><Badan d={d} p={p} expr="senang" tl={tl} nama="duduk" /><JepitCaping d={d} p={p} sisi={1.15} s={2.1} />
        {W.map(([hero, at, ry], i) => <Badan key={i} d={{hero, at, ry}} p={pose('berdiri', tl, {lean: 0.3 + 0.05 * Math.sin(tl * 2 + i), pitch: -0.12, sh: [[0.25, 0.15], [0.25, 0.15]], el: [-0.5, -0.5]})} expr={i === 1 ? 'kaget' : i ? 'senang' : 'kaget'} tl={tl + i} />)}
      </group>
    )};
};
