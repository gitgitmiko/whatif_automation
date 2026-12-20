import {Box, V3, smooth} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {WZ, cl, mix, mixV} from './gang_cor';
import {IBU, Kampung, SumiO, Wanita, exOf, hadap, narti} from './jamu_gendong_gang';

// Bu Narti's warung on the gang (jamu_gendong_gang's kampung, unit 6): the glass case of gorengan on its terrace, a
// long wooden bench out front in the gang, the line behind the bamboo fence. beat 1: Bu Narti in front of the warung,
// pointing up the gang and shouting, laughing (medium, from beside the glass case); 2: round to the bench, four
// neighbours rocking with laughter; 3: from the bench, Bu Sumi passing in front, a glance and a small smile, then on
// south down the gang, her back getting smaller.

export const BANGKU_X = 5.85;
export const BANGKU: number[] = [63.4, 64.2, 65.0, 65.8];  // the four seats along z
export const Bangku: React.FC = () => (
  <group>
    <Box p={[BANGKU_X, 0.45, 64.6]} s={[0.38, 0.05, 3.3]} c="#8a5a32" r={0.8} />
    <Box p={[BANGKU_X, 0.38, 64.6]} s={[0.06, 0.08, 3.2]} c="#6b4a2c" r={0.8} />
    {[63.1, 66.1].map((z) => <Box key={z} p={[BANGKU_X, 0.22, z]} s={[0.34, 0.42, 0.06]} c="#6b4a2c" />)}
  </group>
);
// the four on the bench, facing the gang; tawa: how hard they are laughing (0-1)
export const IbuBangku: React.FC<{tl: number; expr: string; tawa: number}> = ({tl, expr, tawa}) => (
  <group>
    {BANGKU.map((z, i) => {
      const b = Math.abs(Math.sin(tl * 8.5 + i * 1.3));
      return (
        <group key={i} position={[0, 0.03 + 0.03 * b * tawa, 0]}>
          <Wanita hero={IBU[i]} pose="duduk" expr={expr} p={[BANGKU_X + 0.05, 0.03, z]} ry={-Math.PI / 2 + (i - 1.5) * 0.12}
            tl={tl + i * 0.4} tilt={-(0.06 + 0.16 * b) * tawa} />
        </group>
      );
    })}
  </group>
);

export const warung_ibu_ibu = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1, N = narti(s);
  const NP: V3 = [5.05, 0.03, WZ - 2.0];
  if (beat === 2) {
    // swinging round from the warung to the bench: the four laughing, rocking back, slapping knees
    const a = mix(-1.0, -0.7, smooth(u)), R = 4.4, C: V3 = [BANGKU_X, 0, 64.6];
    return {
      cam: [C[0] - R * Math.cos(a), 1.15, C[2] + R * Math.sin(a)], at: [BANGKU_X, 0.62, 64.6], fov: 44,
      benda: (
        <group>
          <Kampung tl={tl} />
          <Bangku />
          <IbuBangku tl={tl} expr={o.expr ?? 'senang'} tawa={1} />
          <Wanita hero={N} pose="berdiri" expr="senang" p={NP} ry={0.6} tl={tl} rok={N.seragam} />
        </group>
      ),
    };
  }
  if (beat === 3) {
    // past the bench going south: a glance at the warung with a small smile, then on, smaller and smaller
    const z = 64.4 - 1.25 * tl, look = 1 - smooth(cl((u - 0.25) / 0.2));
    return {
      cam: mixV([5.15, 1.3, 66.7], [5.1, 1.32, 67.0], u), at: mixV([4.4, 0.85, 60.5], [4.4, 0.8, 56.0], smooth(u)), fov: 42,
      benda: (
        <group>
          <Kampung tl={tl} />
          <Bangku />
          <IbuBangku tl={tl} expr="senang" tawa={0.6} />
          <SumiO s={s} pose="berjalan" expr={exOf(s, /sumi/i, 'senang')} p={[4.55, 0.03, z]} ry={Math.PI - 1.2 * look} />
          <Wanita hero={N} pose="menunjuk" expr="senang" p={[5.95, 0.03, WZ - 2.3]} ry={hadap([5.95, 0, WZ - 2.3], [4.55, 0, z])} tl={tl} rok={N.seragam} />
        </group>
      ),
    };
  }
  // beat 1: Bu Narti pointing up the gang (north, where Bu Sumi comes from), laughing as she shouts
  const b = Math.abs(Math.sin(tl * 7));
  return {
    cam: mixV([3.85, 1.5, WZ + 0.55], [4.05, 1.5, WZ + 0.15], u), at: [5.3, 0.95, WZ - 2.1], fov: 42,
    benda: (
      <group>
        <Kampung tl={tl} />
        <Bangku />
        <IbuBangku tl={tl} expr="senang" tawa={0.4} />
        <group position={[0, 0.02 * b, 0]}>
          <Wanita hero={N} pose="menunjuk" expr={exOf(s, /narti/i, 'senang')} p={NP} ry={-0.15 + 0.06 * Math.sin(tl * 5)} tl={tl} rok={N.seragam} tilt={-0.05 * b} />
        </group>
      </group>
    ),
  };
};
