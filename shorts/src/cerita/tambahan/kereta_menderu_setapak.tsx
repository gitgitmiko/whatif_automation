import {V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {mix, mixV} from './gang_cor';
import {FZ, JALUR2, Kampung, SumiO, Tas, Wanita, exOf, rini} from './jamu_gendong_gang';
import {Bintang, lampu2} from './rini_menarik_ke_rel';

// The same footpath (jamu_gendong_gang's kampung), the two women standing back, safe, about three metres from the
// line. beat 1: over their shoulders down the rails: the small light suddenly swelling, the locomotive's face growing
// fast; 2: close on the locomotive's front bearing down, its light blazing as the horn blares, the camera shaking;
// 3: low beside the planks on the far side: the train roaring across the very planks, the coaches a blur, the two
// women glimpsed between the coaches, safe behind.

export const RINI_P: V3 = [2.75, 0.036, FZ + 0.15];
export const SUMI_P: V3 = [3.55, 0.036, FZ - 0.15];

export const kereta_menderu_setapak = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1, R = rini(s);
  if (beat === 2) {
    // the front coming at us from 50 m to 12 m, the light blazing, the horn shaking everything
    const f = 18 + 17 * tl, cam: V3 = [JALUR2 + 2.6, 1.45, FZ - 3.5];
    return {
      // (aimed below the nose so it fills the top of the frame, clear of the captions)
      cam, at: [JALUR2 + 0.2, 2.4 - 0.13 * (cam[2] - f), f], fov: mix(34, 40, u), palang: 1, shake: 0.03 + 0.02 * u,
      kereta: [{jalur: 2, front: f}], lampu: lampu2(f),
      benda: (
        <group>
          <Kampung tl={tl} />
          <Bintang p={[JALUR2, 2.45, f + 0.4]} d={18} k={1 + 0.4 * Math.abs(Math.sin(tl * 9))} tl={tl} />
        </group>
      ),
    };
  }
  if (beat === 3) {
    // the coaches thundering over the planks between us and the women, a blur; the women behind, safe
    const f = FZ + 22 + 34 * tl, cam: V3 = [JALUR2 - 3.4, 0.62, FZ - 1.9 + 0.3 * u];
    const women = mix(-0.2, 0.2, u);
    return {
      cam, at: [3.0, 1.85 + women * 0.2, FZ + 0.1], fov: 46, palang: 1, shake: 0.018, kereta: [{jalur: 2, front: f}],
      benda: (
        <group>
          <Kampung tl={tl} />
          <Wanita hero={R} pose="panik" expr={exOf(s, /rini/i, 'kaget')} p={RINI_P} ry={-Math.PI / 2 + 0.2} tl={tl}>
            <group position={[-0.34, 0.42, 0.05]}><Tas /></group>
          </Wanita>
          <SumiO s={s} pose="memegang" expr="takut" p={SUMI_P} ry={-Math.PI / 2 - 0.3} />
          {/* dust whipped up off the bed by the coaches */}
          {Array.from({length: 26}, (_, i) => {
            const ph = (tl * 1.6 + rand(i + 3)) % 1;
            return (
              <mesh key={i} position={[JALUR2 + 1.6 + ph * 3.5, 0.25 + rand(i + 5) * 0.9 + ph * 0.4, FZ - 2 + rand(i + 7) * 4]} scale={0.12 + ph * 0.35}>
                <sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#cdb894" transparent opacity={0.35 * (1 - ph)} depthWrite={false} />
              </mesh>
            );
          })}
        </group>
      ),
    };
  }
  // beat 1: behind their shoulders, the light growing fast as the lens creeps in
  const f = -230 + 30 * tl;
  return {
    cam: mixV([3.75, 2.25, FZ + 2.6], [3.6, 2.2, FZ + 2.2], u), at: [JALUR2 + 0.6, -12, f + 60], fov: mix(24, 13, u), palang: 1,
    kereta: [{jalur: 2, front: f}], lampu: lampu2(f),
    benda: (
      <group>
        <Kampung tl={tl} />
        <Bintang p={lampu2(f)} d={FZ - f} k={1.2 + 0.8 * u} tl={tl} />
        <Wanita hero={R} pose="berdiri" expr="kaget" p={RINI_P} ry={Math.PI + 0.1} tl={tl}>
          <group position={[-0.34, 0.42, 0.05]}><Tas /></group>
        </Wanita>
        <SumiO s={s} pose="berdiri" expr="takut" p={SUMI_P} ry={Math.PI} />
      </group>
    ),
  };
};
