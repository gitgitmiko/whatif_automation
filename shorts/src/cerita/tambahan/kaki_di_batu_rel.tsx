import {Box, V3, rand, smooth} from '../../kit3d/core';
import {poseAt} from '../../kit3d/person';
import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {cl, mix, mixV, tangan} from './gang_cor';
import {FZ, Kampung, SumiO, Tas, Wanita, exOf, hadap, rini, sumi, toW} from './jamu_gendong_gang';
import {JamTangan} from './rini_menarik_ke_rel';

// The stone bank of track 1 beside the footpath (jamu_gendong_gang's kampung), grey gravel, the rail heads shining
// in the morning sun. beat 1: Rini pointing down the line at the far light and grinning back at Bu Sumi, "it's still
// far" (medium, from the rails); 2: low and close: Rini's flip-flop coming down on the gravel, one more step to the
// rail; 3: close on Bu Sumi's old hand clamping Rini's forearm and hauling her back, the plastic bangle sliding.

const RZ = FZ - 0.95;  // Rini steps off the path's south edge onto the stones
// loose stones of the bank round where she steps
const KERIKIL = Array.from({length: 260}, (_, i) => ({
  p: [0.85 + rand(i + 1) * 1.6, 0.1 + rand(i + 2) * 0.02, RZ - 1.4 + rand(i + 3) * 1.9] as V3, r: 0.02 + rand(i + 4) * 0.022,
  rot: [rand(i + 5) * 6, rand(i + 6) * 6, 0] as V3, c: ['#8b8984', '#9c9890', '#77756f', '#a8a49b', '#6c6b67'][i % 5],
}));
export const Kerikil: React.FC = () => (
  <group>
    {KERIKIL.map((k, i) => (
      <mesh key={i} position={k.p} rotation={k.rot} scale={[k.r, k.r * 0.75, k.r * 1.1]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} /><meshStandardMaterial color={k.c} roughness={0.95} flatShading />
      </mesh>
    ))}
    {/* the rail head catching the sun */}
    <Box p={[0.75, 0.507, RZ]} s={[0.07, 0.006, 8]} c="#e8ecef" m={0.9} r={0.12} shadow={false} />
  </group>
);
// blue flip-flops on the feet of a pose (in the person's frame), following the legs
export const SandalKaki: React.FC<{pose: string; f: number}> = ({pose, f}) => {
  const p = poseAt(pose, f);
  return (
    <group position={[0, p.y ?? 0, 0]}>
      {[0, 1].map((k) => {
        const th = p.hip[k], tk = th + p.knee[k], x = k === 0 ? 0.11 : -0.11;
        const y = 0.74 - 0.36 * Math.cos(th) - 0.34 * Math.cos(tk) - 0.06 * Math.sin(tk);
        const z = -0.36 * Math.sin(th) - 0.34 * Math.sin(tk) + 0.06 * Math.cos(tk);
        return (
          <group key={k} position={[x, y - 0.05, z + 0.01]} rotation={[tk, 0, 0]}>
            <Box p={[0, 0, 0]} s={[0.17, 0.025, 0.31]} c="#2e6fd6" r={0.6} />
            <Box p={[0, 0.05, 0.05]} s={[0.172, 0.03, 0.04]} rot={[0, 0.5, 0]} c="#1d4fa6" shadow={false} />
            <Box p={[0, 0.05, 0.05]} s={[0.172, 0.03, 0.04]} rot={[0, -0.5, 0]} c="#1d4fa6" shadow={false} />
          </group>
        );
      })}
    </group>
  );
};

export const kaki_di_batu_rel = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1, R = rini(s);
  if (beat === 2) {
    // one stride, slowly: the left foot lifting and coming down on the stones, the rail just beyond
    const k = smooth(cl(u / 0.85)), fs = 6.3 * k, x = 2.1 - 0.3 * k;
    const P: V3 = [x, 0.11, RZ];
    // low at her heel, looking west: her foot coming down on the stones, the rail right in front of it
    return {
      cam: mixV([2.65, 0.48, RZ - 0.95], [2.55, 0.45, RZ - 0.85], u), at: [1.58, 0.15, RZ + 0.0], fov: 52, palang: 1,
      benda: (
        <group>
          <Kampung tl={tl} />
          <Kerikil />
          <group position={P} rotation={[0, -Math.PI / 2, 0]}>
            <Warga hero={R} pose="berjalan" expr="senang" frame={Math.round(fs)} />
            <SandalKaki pose="berjalan" f={Math.round(fs)} />
          </group>
          <SumiO s={s} pose="memegang" expr="takut" p={[3.5, 0.036, FZ - 0.2]} ry={-Math.PI / 2 - 0.4} />
        </group>
      ),
    };
  }
  if (beat === 3) {
    // Rini (facing the rail) yanked back east; Bu Sumi behind her, both hands clamped on Rini's right forearm
    const k = smooth(cl((u - 0.1) / 0.6)), Rx = 1.75 + 0.35 * k, ry = -Math.PI / 2;
    const RP: V3 = [Rx, 0.11, RZ], f = Math.round(tl * 30);
    const lengan = toW(RP, ry, tangan('berdiri', f, -1));   // her right wrist
    const grip = toW(RP, ry, [-0.29, 0.93, 0.02]);            // just above her right elbow
    const ts = tangan('memegang', f, 1);
    // Bu Sumi placed so that her left hand is on the grip
    const SPp: V3 = [grip[0] + ts[2], 0.036, grip[2] - ts[0]];
    const kulit = sumi(s).kulit ?? '#b07a50';
    return {
      cam: mixV([Rx - 1.35, 1.3, RZ - 1.75], [Rx - 1.2, 1.28, RZ - 1.6], u), at: [grip[0] + 0.25, 1.3, grip[2] + 0.15], fov: 46, palang: 1, shake: 0.006,
      benda: (
        <group>
          <Kampung tl={tl} />
          <Kerikil />
          <Wanita hero={R} pose="berdiri" expr={u < 0.15 ? 'senang' : 'kaget'} p={RP} ry={ry} tl={tl} tilt={-0.12 * k} />
          <SumiO s={s} pose="memegang" expr={exOf(s, /sumi/i, 'marah')} p={SPp} ry={ry} />
          {/* her hand round Rini's arm: a palm and four knuckly fingers, veins */}
          <group position={grip}>
            <mesh scale={[0.09, 0.075, 0.1]}><sphereGeometry args={[1, 12, 10]} /><meshStandardMaterial color={kulit} roughness={0.85} /></mesh>
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i} position={[-0.05, -0.045 + i * 0.03, -0.06]} rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.017, 0.07, 4, 8]} />
                <meshStandardMaterial color={kulit} roughness={0.9} /></mesh>
            ))}
            {[0, 1].map((i) => <Box key={i} p={[0.02, -0.02 + i * 0.03, 0.098]} s={[0.1, 0.006, 0.004]} rot={[0, 0, 0.3 - i * 0.5]} c="#7a4e30" shadow={false} />)}
          </group>
          {/* Rini's pink plastic bangle, pushed down her wrist by the grip */}
          <mesh position={[lengan[0], lengan[1] + 0.05 - 0.06 * k, lengan[2]]} rotation={[Math.PI / 2, 0, 0.3 * k]}>
            <torusGeometry args={[0.07, 0.014, 6, 18]} /><meshStandardMaterial color="#ff5fa2" roughness={0.3} />
          </mesh>
        </group>
      ),
    };
  }
  // beat 1: her arm out down the line at the light, her head turned back to Bu Sumi, grinning
  const P: V3 = [2.15, 0.125, FZ - 0.15];
  const SPp: V3 = [3.55, 0.036, FZ + 0.35];
  return {
    cam: mixV([0.15, 1.4, FZ - 3.2], [0.45, 1.38, FZ - 2.8], u), at: [2.75, 0.95, FZ - 0.05], fov: 44, palang: 1,
    benda: (
      <group>
        <Kampung tl={tl} />
        <Wanita hero={R} pose="menunjuk" expr={exOf(s, /rini/i, 'senang')} p={P} ry={Math.PI + 0.35 + 0.05 * Math.sin(tl * 4)} tl={tl}>
          <JamTangan pose="menunjuk" f={Math.round(tl * 30)} />
          <group position={[-0.34, 0.42, 0.05]}><Tas /></group>
        </Wanita>
        <SumiO s={s} pose="berdiri" expr="takut" p={SPp} ry={hadap(SPp, P)} />
      </group>
    ),
  };
};
