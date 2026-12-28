import {V3} from '../../kit3d/core';
import {Hero3D, Pose} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {ISI_EKO, tempatEko} from './kereta_belok_cabang';
import {Gerbong, KURSI_N, KURSI_U, R, narti, udin} from './udin_jendela_ekonomi';
import {Sosok, dariLokal, kepalaP, lerpPose, mix, mixV, pose, raih, sm, tanganP} from './tikungan_rel_kampung';

// The same economy coach, midday: Udin leaps up from his seat.
// beat 1: low in the aisle looking up as he jumps to his feet; 2: close and from the front, pointing ahead and
// shouting, the window behind him; 3: from the coach's front end down the aisle, the other passengers (a woman with a
// basket, a lad with headphones, a man in a peci) turning round, puzzled; 4: close on Narti's hand tugging his green
// sleeve to make him sit down.

export const BERDIRI: V3 = [0.05, 0, -0.85];  // where he stands, between rows 5 and 6 by the window
// a room point into a person's own frame (feet at, turned ry)
export const keLokal = (at: V3, ry: number, q: V3): V3 => { const dx = q[0] - at[0], dz = q[2] - at[2]; return [dx * Math.cos(ry) - dz * Math.sin(ry), q[1] - at[1], dx * Math.sin(ry) + dz * Math.cos(ry)]; };
const Bakul: React.FC = () => (
  <group position={[0, 0.7, 0.27]}>
    <mesh castShadow><cylinderGeometry args={[0.17, 0.13, 0.16, 18, 1, true]} /><meshStandardMaterial color="#b08a4a" roughness={0.9} side={2} /></mesh>
    <mesh position={[0, -0.075, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.13, 18]} /><meshStandardMaterial color="#8a6a36" /></mesh>
    {[0.03, 0.06].map((y) => <mesh key={y} position={[0, 0.04 + y, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.12, 14]} /><meshStandardMaterial color={y > 0.04 ? '#e9c46a' : '#6a994e'} /></mesh>)}
  </group>
);
// headphones over a head turned by yaw (person frame, at the head's centre)
const Headset: React.FC<{p: Pose}> = ({p}) => {
  const h = kepalaP(p);
  return (
    <group position={h} rotation={[0, p.yaw ?? 0, 0]}>
      <mesh position={[0, 0.03, 0]}><torusGeometry args={[0.175, 0.016, 8, 24, Math.PI]} /><meshStandardMaterial color="#1b1d20" /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.175, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.06, 0.06, 0.05, 16]} /><meshStandardMaterial color="#d23a3a" /></mesh>)}
    </group>
  );
};
const IBU_BAKUL: Hero3D = {pemeran: 'ibu_pedagang'};
const PEMUDA_HS: Hero3D = {pemeran: 'pemuda', seragam: '#2f6fb5', celana: '#2b2f3a'};
const BAPAK_PECI: Hero3D = {pemeran: 'bapak_kampung'};
const tanpa = (keys: string[]) => Object.fromEntries(Object.entries(ISI_EKO).filter(([k]) => !keys.includes(k)));

export const udin_berdiri_panik = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, hU = udin(s), hN = narti(s), expr = s.opsi.expr ?? 'kaget';
  const duduk = pose('duduk', tl), berdiri = pose('berdiri', tl);
  if (beat === 4) {
    // her left hand closes on his right sleeve and tugs it down; he starts to sit again
    const k = sm(u * 1.3), pU = lerpPose(pose('berdiri', tl, {sh: [[-0.9, 0.1], [-0.25, 0.18]], el: [-0.3, -0.35]}), duduk, 0.18 * k);
    const atU: V3 = [-0.12, 0, -0.95], ryU = Math.PI / 2;
    const bahu: V3 = [-0.2, 1.222 + (pU.y ?? 0), 0], tangan = tanganP(pU, -1), lengan = dariLokal(atU, ryU, mixV(bahu, tangan, 0.28));
    const tarik: V3 = [lengan[0] - 0.02, lengan[1] - 0.05 * k + 0.012 * Math.sin(tl * 9), lengan[2] + 0.03];
    const pN = raih(pose('duduk', tl, {yaw: -0.5, pitch: -0.15, lean: 0.12}), 1, keLokal(KURSI_N.p, KURSI_N.ry, tarik));
    return {cam: R([tarik[0] + 0.7 - 0.06 * u, tarik[1] + 0.02, tarik[2] + 0.5]), at: R([tarik[0] - 0.05, tarik[1] + 0.1, tarik[2] + 0.05]), fov: 40, dalam: true,
      benda: (
        <Gerbong tl={tl} jalan={520}>
          <Sosok hero={hU} p={pU} expr="takut" at={R(atU)} ry={ryU} tl={tl} />
          <Sosok hero={hN} p={pN} expr={s.opsi.tokoh === 'Narti' ? expr : 'kaget'} at={R(KURSI_N.p)} ry={KURSI_N.ry} tl={tl} />
        </Gerbong>
      )};
  }
  if (beat === 3) {
    // from the front end of the coach down the aisle: heads turning back towards him
    const t7B = tempatEko('7B'), t7C = tempatEko('7C'), t9A = tempatEko('9A');
    const look = (yaw: number, d: number) => mix(0, yaw, sm((u - d) / 0.3));
    const pP = pose('duduk', tl, {yaw: look(1.25, 0.05), pitch: -0.05}), pI = pose('duduk', tl, {yaw: look(1.2, 0.2)}), pB = pose('duduk', tl, {yaw: look(-1.2, 0.35)});
    return {cam: R([5.1 - 0.35 * u, 1.92, 0.05]), at: R([0.4, 0.55, -0.35]), fov: 44, dalam: true,
      benda: (
        <Gerbong tl={tl} jalan={420} isi={tanpa(['7A', '7C', '8B', '9D'])}>
          <Sosok hero={hU} p={pose('panik', tl)} expr="takut" at={R(BERDIRI)} ry={Math.PI / 2} tl={tl} />
          <Sosok hero={hN} p={pose('duduk', tl, {yaw: 0.5, pitch: -0.2})} expr="kaget" at={R(KURSI_N.p)} ry={KURSI_N.ry} tl={tl} />
          <Sosok hero={PEMUDA_HS} p={pP} expr="kaget" at={R(t7B.p)} ry={t7B.ry} tl={tl}><Headset p={pP} /></Sosok>
          <Sosok hero={IBU_BAKUL} p={pI} expr="datar" at={R(t7C.p)} ry={t7C.ry} tl={tl}><Bakul /></Sosok>
          <Sosok hero={BAPAK_PECI} p={pB} expr="kaget" at={R(t9A.p)} ry={t9A.ry} tl={tl} />
        </Gerbong>
      )};
  }
  if (beat === 2) {
    // close, from in front and a little to the aisle side: pointing ahead, shouting; the window behind him
    const ry = 1.0, pU = pose('menunjuk', tl, {yaw: -0.5, pitch: -0.05});
    const h = dariLokal(BERDIRI, ry, kepalaP(pU));
    return {cam: R([h[0] + 0.72 + 0.06 * Math.sin(tl * 1.3), h[1] - 0.02, h[2] + 1.55 - 0.12 * u]), at: R([h[0] - 0.02, h[1] - 0.26, h[2]]), fov: 44, dalam: true,
      benda: (
        <Gerbong tl={tl} jalan={260}>
          <Sosok hero={hU} p={pU} expr={expr} at={R(BERDIRI)} ry={ry} tl={tl} />
          <Sosok hero={hN} p={pose('duduk', tl, {yaw: 0.6, pitch: -0.25})} expr="kaget" at={R(KURSI_N.p)} ry={KURSI_N.ry} tl={tl} />
        </Gerbong>
      )};
  }
  // beat 1: low in the aisle looking up; he springs up out of the seat
  const k = sm((u - 0.12) / 0.32), hop = 0.07 * Math.sin(Math.PI * Math.min(Math.max((u - 0.3) / 0.22, 0), 1));
  // he steps forward out of the seat into the legroom as he rises (clear of the armrests beside the cushion)
  const keluar = dariLokal(KURSI_U.p, KURSI_U.ry, [0, 0, 0.36]);
  const pU = lerpPose(duduk, pose('panik', tl), k), at = mixV(KURSI_U.p, keluar, sm((u - 0.08) / 0.22));
  return {cam: R([2.15 - 0.2 * u, 0.64, 0.24]), at: R([0.0, 0.72 + 0.12 * k, -0.78]), fov: 56, dalam: true, shake: 0.006 * k,
    benda: (
      <Gerbong tl={tl} jalan={180}>
        <Sosok hero={hU} p={pU} expr={expr} at={R([at[0], hop, at[2]])} ry={KURSI_U.ry} tl={tl} />
        <Sosok hero={hN} p={pose('duduk', tl, {yaw: 0.45, pitch: -0.1 - 0.3 * k})} expr="kaget" at={R(KURSI_N.p)} ry={KURSI_N.ry} tl={tl} />
      </Gerbong>
    )};
};
