import {V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {mix, mixV} from './gang_cor';
import {Bakul, FZ, JALUR2, Kampung, SumiO, Tas, Wanita, exOf, rini} from './jamu_gendong_gang';
import {RINI_P, SUMI_P} from './kereta_menderu_setapak';

// Just after the train (jamu_gendong_gang's kampung): dust and dry leaves still flying over the footpath, the train's
// tail small far up the line. beat 1: facing the two women, the last of its wind throwing dust and leaves at them,
// their clothes flapping, Rini screwing up her eyes; 2: Rini sitting limp on the ground holding her chest, her bag
// dropped, Bu Sumi crouched beside her patting her shoulder (low, from in front). Nobody hurt.

// dust puffs and leaves blown east off the line; n of them, strength k (0-1)
export const Debu: React.FC<{tl: number; k: number; n?: number}> = ({tl, k, n = 60}) => (
  <group>
    {Array.from({length: n}, (_, i) => {
      const ph = (tl * (0.5 + 0.5 * k) + rand(i + 11)) % 1, daun = i % 3 === 0;
      const p: V3 = [0.6 + ph * 4.5 + rand(i) * 0.8, 0.25 + rand(i + 2) * 1.6 + Math.sin(tl * 3 + i) * 0.2 + ph * 0.4, FZ - 1.8 + rand(i + 4) * 3.6];
      return daun ? (
        <mesh key={i} position={p} rotation={[tl * 6 + i, tl * 4 + i * 2, i]}><planeGeometry args={[0.16, 0.09]} />
          <meshStandardMaterial color={['#a07a3a', '#c9a24a', '#7a8a3a'][i % 3]} side={2} roughness={0.9} /></mesh>
      ) : (
        <mesh key={i} position={p} scale={0.1 + ph * 0.4}><sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#cdb48a" transparent opacity={0.55 * (1 - ph) * k} depthWrite={false} /></mesh>
      );
    })}
  </group>
);

export const debu_dan_lega = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1, R = rini(s);
  // the train's tail far up the line, still going north
  const tail = 260 + 30 * tl;
  if (beat === 2) {
    // Rini down on the earth, legs out, hands at her chest; Bu Sumi crouched at her side patting her shoulder
    const RP: V3 = [3.0, -0.2, FZ + 0.1], pat = Math.max(Math.sin(tl * 7), 0);
    return {
      cam: mixV([1.0, 0.75, FZ - 0.9], [1.15, 0.72, FZ - 0.6], u), at: [3.2, 0.55, FZ + 0.4], fov: 50, palang: 0,
      kereta: [{jalur: 2, front: tail}],
      benda: (
        <group>
          <Kampung tl={tl} />
          <Debu tl={tl} k={0.3} n={24} />
          <Wanita hero={R} pose="duduk" expr={exOf(s, /rini/i, 'lega')} p={RP} ry={-Math.PI / 2 + 0.3} tl={tl} tilt={-0.12} />
          {/* her bag dropped on its side */}
          <group position={[2.45, 0.05, FZ - 0.65]} rotation={[0, 0.6, Math.PI / 2]}><Tas /></group>
          <group position={[0, 0.02 * pat, 0]}>
            <SumiO s={s} pose="jongkok" expr="lega" p={[3.35, 0.036, FZ + 0.95]} ry={Math.PI + 0.35} bakul={false} />
          </group>
          <group position={[4.2, 0.036, FZ + 1.4]}><Bakul lepas /></group>
        </group>
      ),
    };
  }
  // beat 1: the wind off the train hitting them, dust and leaves flying past, Rini's eyes shut tight, Bu Sumi bracing
  const sway = 0.06 * Math.sin(tl * 9);
  return {
    cam: mixV([0.4, 1.45, FZ - 1.0], [0.75, 1.42, FZ - 0.7], u), at: [3.15, 1.2, FZ], fov: 44, palang: 0, shake: 0.006,
    kereta: [{jalur: 2, front: tail}],
    benda: (
      <group>
        <Kampung tl={tl} />
        <Debu tl={tl} k={mix(1, 0.7, u)} />
        <Wanita hero={R} pose="menelepon" expr={exOf(s, /rini/i, 'takut')} p={RINI_P} ry={-Math.PI / 2 + 0.25} tl={tl} tilt={-0.08 + sway}>
          <group position={[-0.34, 0.42, 0.05]}><Tas /></group>
        </Wanita>
        <SumiO s={s} pose="berdiri" expr="datar" p={SUMI_P} ry={-Math.PI / 2 - 0.2} />
      </group>
    ),
  };
};
