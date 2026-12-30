import {Box, V3} from '../../kit3d/core';
import {PANGGUNG} from '../../kit3d/ruang';
import {Palma} from '../../mekanisme/dunia';
import {ShotIn, ShotOut} from '../shots';
import {Botol, TEMPAT_BOTOL} from './botol_kosong_di_kereta';
import {Badan, Diri, GerbongEko, KURSI, R, bayu, capai} from './kardus_keripik_gembung';
import {PANTAI, PapanNama} from './papan_nama_angka_tinggi';
import {lerpPose, mix, pose, sm} from './tikungan_rel_kampung';

// The economy coach standing at the seaside station, its board PESISIR, +4 M outside Bayu's window.
// beat 1: from the window: he is getting up, then freezes, staring at the small table; 2: close on the capped bottle on
// the table, its sides pressed in by themselves, his hand stopped beside it without touching.

const StasiunPantai: React.FC<{papan: V3; ry?: number; w?: number}> = ({papan, ry = 0, w = 2.6}) => (
  <group position={PANGGUNG}>
    <Box p={[0, -0.75, -4.4]} s={[60, 1.0, 5.2]} c="#c9c4b8" r={0.9} /><Box p={[0, -0.245, -2.2]} s={[60, 0.02, 0.3]} c="#f2c21f" shadow={false} />
    {Array.from({length: 24}, (_, i) => <Box key={i} p={[-17 + i * 1.5, 0.15, -6.9]} s={[0.07, 0.8, 0.07]} c="#f1efe6" />)}{[0.1, 0.5].map((y) => <Box key={y} p={[0, y, -6.9]} s={[40, 0.07, 0.05]} c="#f1efe6" />)}
    {[[-11, -11, 1.1], [-6.4, -12.5, 1.25], [0.6, -11, 1], [5, -13, 1.2]].map(([x, z, k], i) => <group key={i} position={[x, -1.3, z]} rotation={[0, i * 1.9, 0.08 * (i % 2 ? 1 : -1)]}><Palma s={k} /></group>)}
    <group position={papan} rotation={[0, ry, 0]}><PapanNama nama={PANTAI[0]} tinggi={PANTAI[1]} w={w} kaki={1.6} /></group>
  </group>
);

export const botol_penyok_sendiri = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'kaget', B = TEMPAT_BOTOL, d: Diri = {hero: bayu(s), at: R(KURSI.p), ry: KURSI.ry};
  if (beat === 2) {
    // the bottle gives way in jerks; the hand comes near and stops
    const penyok = 0.45 + 0.3 * sm((u - 0.12) / 0.08) + 0.25 * sm((u - 0.38) / 0.08), k = sm(u / 0.4), g = 0.004 * Math.sin(tl * 23), kejut = 0.05 * (Math.exp(-(((u - 0.17) / 0.03) ** 2)) + Math.exp(-(((u - 0.43) / 0.03) ** 2)));
    const p = capai(d, pose('duduk', tl, {lean: 0.34, pitch: 0.2, yaw: 0.1}), -1, R([mix(-0.2, B[0] - 0.12, k) + g, mix(0.85, B[1] + 0.13, k) + g, mix(-0.75, B[2] + 0.1, k)]));
    return {cam: R([mix(0.8, 0.7, sm(u)), 1.12, mix(-0.5, -0.57, sm(u))]), at: R([0.12, 0.93, -1.2]), fov: 46, dalam: true,
      benda: (
        <GerbongEko tl={tl} jalan={0} laut={14}><StasiunPantai papan={[-3.75, 1.2, -6.2]} ry={0.72} w={2.7} />
          <Badan d={d} p={p} expr={expr} tl={tl} nama="duduk" />
          <group position={R(B)} rotation={[0, 0.5 + kejut, kejut]} scale={1.35}><Botol penyok={penyok} /></group>
        </GerbongEko>
      )};
  }
  // beat 1: half out of his seat, then dead still, the eyes on the bottle in front
  const k = sm(u / 0.32), duduk = pose('duduk', tl), bangun = pose('duduk', tl, {lean: 0.34, y: -0.22, hip: [-1.25, -1.2], knee: [1.3, 1.25], sh: [[-0.2, 0.35], [-0.2, 0.35]], el: [-0.8, -0.8]});
  const p = {...lerpPose(duduk, bangun, k), yaw: mix(-0.35, 0.32, sm((u - 0.28) / 0.12)), pitch: mix(-0.15, 0.12, sm((u - 0.28) / 0.12))};
  return {cam: R([mix(0.93, 0.86, sm(u)), 1.18, mix(-1.19, -1.16, u)]), at: R([-0.36, 0.95, -0.98]), fov: 52, dalam: true,
    benda: (
      <GerbongEko tl={tl} jalan={0} laut={14} isi={{'5D': 'nenek', '4C': 'bapak_kampung'}}><StasiunPantai papan={[-3.1, 0.95, -6.2]} />
        <Badan d={d} p={p} expr={u > 0.34 ? expr : 'biasa'} tl={tl} nama="duduk" />
        <group position={R(B)} rotation={[0, 0.5, 0]} scale={1.25}><Botol penyok={0.75} /></group>
      </GerbongEko>
    )};
};
