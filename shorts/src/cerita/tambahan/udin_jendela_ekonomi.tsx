import {Box, V3} from '../../kit3d/core';
import {Hero3D, Pose} from '../../kit3d/person';
import {PANGGUNG, Ruang, diRuang} from '../../kit3d/ruang';
import {NamaPemeran} from '../../kit3d/tokoh/pemeran';
import {ShotIn, ShotOut} from '../shots';
import {ISI_EKO, Kulit, tempatEko} from './kereta_belok_cabang';
import {Sosok, dariLokal, kepalaP, mix, pose, sm, tokohDari} from './tikungan_rel_kampung';

// Inside the economy coach under way at midday (the gerbong_ekonomi room on its own stage, the rice fields and poles
// passing its windows). Pak Udin has the window seat 5A (east side, -z in the room), Bu Narti 5B beside him; row 6
// faces them. Exported for the story's other coach shots.
// beat 1: Udin at the window, arms folded, a sure smile, from eye height in the aisle a little ahead of him;
// 2: from the facing seats, the two of them, Narti with the food bag on her lap;
// 3: close on Udin's eyes from outside the glass, the fields and the poles sliding over its reflection.

export const udin = (s: ShotIn): Hero3D => tokohDari(s, /udin/i, 0);
export const narti = (s: ShotIn): Hero3D => tokohDari(s, /narti/i, 1);
export const KURSI_U = tempatEko('5A'), KURSI_N = tempatEko('5B');
export const LAJU = 14;  // m/s, the coach's speed through the fields
// arms folded over the chest, for a seated person
export const SEDEKAP: Partial<Pose> = {sh: [[-0.3, -0.38], [-0.3, -0.38]], el: [-1.65, -1.65]};
// room point -> world (the room standing on its own stage)
export const R = (l: V3): V3 => diRuang(l);
// the coach with its seated passengers; kulit: its east side's outer skin (for a camera outside the glass)
export const Gerbong: React.FC<{tl: number; isi?: Record<string, NamaPemeran>; kulit?: boolean; kaca?: number; jalan?: number; children?: React.ReactNode}> =
  ({tl, isi = ISI_EKO, kulit, kaca, jalan = 0, children}) => (
    <group>
      <Ruang jenis="gerbong_ekonomi" jalan={jalan + LAJU * tl} frame={Math.round(tl * 30)} isi={isi} />
      {kulit && <group position={PANGGUNG}><Kulit kaca={kaca} /></group>}
      {children}
    </group>
  );
// a seated person of the story at a seat (room frame), with the pose's own changes
export const Duduk: React.FC<{hero: Hero3D; expr: string; tl: number; at: V3; ry: number; ubah?: Partial<Pose>; nama?: string; children?: React.ReactNode}> =
  ({hero, expr, tl, at, ry, ubah = {}, nama = 'duduk', children}) =>
    <Sosok hero={hero} p={pose(nama, tl, ubah)} expr={expr} at={R(at)} ry={ry} tl={tl}>{children}</Sosok>;
// the food bag on a seated lap (person frame)
export const Bekal: React.FC = () => (
  <group position={[0, 0.62, 0.26]}>
    <Box p={[0, 0, 0]} s={[0.24, 0.12, 0.15]} c="#d9822b" r={0.9} />
    <Box p={[0, 0.005, 0]} s={[0.245, 0.03, 0.155]} c="#7a3b1c" r={0.9} shadow={false} />
    <Box p={[0, 0.09, 0]} s={[0.14, 0.06, 0.02]} c="#7a3b1c" r={0.9} />
  </group>
);
// what the window glass at x = 0.2 (east side) mirrors: poles and trees sliding back, a strip of green field
export const Pantulan: React.FC<{tl: number; v?: number; arah?: 1 | -1}> = ({tl, v = 1.6, arah = -1}) => {
  const z = -1.42 - 0.06, x0 = -0.45, W = 1.3;
  const garis = [{c: 0.1, k: 1, w: 0.05, o: 0.4}, {c: 0.75, k: 1, w: 0.04, o: 0.32}, {c: 0.4, k: 0.55, w: 0.18, o: 0.18}];
  return (
    <group position={PANGGUNG}>
      {garis.map((g, i) => {
        const x = x0 + ((((g.c + arah * v * g.k * tl) % W) + W) % W);
        return <mesh key={i} position={[x, 1.24, z]} rotation={[0, Math.PI, 0]}><planeGeometry args={[g.w, 0.76]} /><meshBasicMaterial color={i === 2 ? '#3d5a2c' : '#30343a'} transparent opacity={g.o} depthWrite={false} /></mesh>;
      })}
      <mesh position={[0.2, 0.97, z]} rotation={[0, Math.PI, 0]}><planeGeometry args={[W, 0.2]} /><meshBasicMaterial color="#8fbf4f" transparent opacity={0.16} depthWrite={false} /></mesh>
      <mesh position={[0.2, 1.5, z]} rotation={[0, Math.PI, 0]}><planeGeometry args={[W, 0.22]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.12} depthWrite={false} /></mesh>
    </group>
  );
};
// the head of someone seated at a seat with pose p (room frame)
export const kepalaDi = (seat: {p: V3; ry: number}, p: Pose): V3 => dariLokal(seat.p, seat.ry, kepalaP(p));

export const udin_jendela_ekonomi = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  const hU = udin(s), hN = narti(s), expr = s.opsi.expr ?? 'senang';
  const exU = s.opsi.tokoh === 'Narti' ? 'senang' : expr, exN = s.opsi.tokoh === 'Narti' ? expr : 'senang';
  if (beat === 3) {
    // his face turned to the glass; the lens outside it, a little ahead, close on the eyes
    const ubah: Partial<Pose> = {...SEDEKAP, yaw: 0.75, lean: 0.06};
    const at = [KURSI_U.p[0] + 0.34, 0, KURSI_U.p[2] - 0.04] as V3, ry = KURSI_U.ry + 0.3;
    const h = dariLokal(at, ry, kepalaP(pose('duduk', tl, ubah)));
    const mata: V3 = [h[0], h[1] + 0.03, h[2]];
    // the eyes high in the picture, clear of the caption
    return {cam: R([h[0] + 0.72 - 0.06 * u, mata[1] - 0.02, -2.25 + 0.05 * u]), at: R([mata[0], mata[1] - 0.3, mata[2]]), fov: 30, dalam: true,
      benda: (
        <Gerbong tl={tl} kulit kaca={0.22} jalan={300}>
          <Sosok hero={hU} p={pose('duduk', tl, ubah)} expr={exU} at={R(at)} ry={ry} tl={tl} />
          <Duduk hero={hN} expr={exN} tl={tl} at={KURSI_N.p} ry={KURSI_N.ry}><Bekal /></Duduk>
          <Pantulan tl={tl} />
        </Gerbong>
      )};
  }
  if (beat === 2) {
    // from the facing seat (6B's eye height): the two of them, Narti with the bag on her lap
    const k = sm(u);
    return {cam: R([1.02 - 0.12 * k, 1.2, -0.74 + 0.05 * k]), at: R([-0.55, 0.72, -0.8]), fov: 60, dalam: true,
      benda: (
        <Gerbong tl={tl} jalan={140} isi={{...ISI_EKO, '6D': 'bapak_kampung'}}>
          <Duduk hero={hU} expr={exU} tl={tl} at={KURSI_U.p} ry={KURSI_U.ry} ubah={SEDEKAP} />
          <Duduk hero={hN} expr={exN} tl={tl} at={KURSI_N.p} ry={KURSI_N.ry} ubah={{yaw: -0.25}}><Bekal /></Duduk>
        </Gerbong>
      )};
  }
  // beat 1: from the aisle at eye height, a little ahead of him, drifting closer
  return {cam: R([mix(1.75, 1.35, sm(u)), 1.38, 0.12]), at: R([-0.5, 0.8, -0.95]), fov: 44, dalam: true,
    benda: (
      <Gerbong tl={tl}>
        <Duduk hero={hU} expr={exU} tl={tl} at={KURSI_U.p} ry={KURSI_U.ry} ubah={{...SEDEKAP, yaw: -0.15}} />
        <Duduk hero={hN} expr="biasa" tl={tl} at={KURSI_N.p} ry={KURSI_N.ry} ubah={{yaw: 0.5}}><Bekal /></Duduk>
      </Gerbong>
    )};
};
