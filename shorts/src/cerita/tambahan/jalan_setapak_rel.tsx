import {Box, V3, smooth} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {Orang, Rod, cl, mix, mixV} from './gang_cor';
import {FZ, IBU, JALUR2, Kampung, SumiO, Tas, Wanita, exOf} from './jamu_gendong_gang';

// The footpath over the tracks at FZ (jamu_gendong_gang's kampung): no gates, no keeper, worn planks between the rails.
// beat 1: at waist height beside track 1, neighbours crossing as if it were nothing - a man wheeling his bicycle, a
// woman with her shopping bag, a man strolling; 2: behind Bu Sumi as she stops at the end of the path before the stone
// bank, then turns round and walks off the other way, south down the gang.

// the height of the footpath under a walker at x
export const tinggiSetapak = (x: number) => (Math.abs(x) < 1.42 || Math.abs(x - JALUR2) < 1.42 ? 0.43 : x < 2.9 && x > -7.4 ? 0.125 : 0.036);

// a bicycle, front towards +z, on the ground at the origin
export const Sepeda: React.FC<{c?: string}> = ({c = '#2a6fb0'}) => {
  const RA: V3 = [0, 0.34, -0.52], FA: V3 = [0, 0.34, 0.54], BB: V3 = [0, 0.32, -0.02], SEAT: V3 = [0, 0.86, -0.22], HEAD: V3 = [0, 0.88, 0.36];
  return (
    <group>
      {[RA, FA].map((p, i) => (
        <group key={i} position={p} rotation={[0, Math.PI / 2, 0]}>
          <mesh castShadow><torusGeometry args={[0.33, 0.028, 6, 24]} /><meshStandardMaterial color="#151515" roughness={0.8} /></mesh>
          {[0, 1, 2].map((k) => <Box key={k} p={[0, 0, 0]} s={[0.62, 0.008, 0.008]} rot={[0, 0, k * 1.05]} c="#9aa0a6" shadow={false} />)}
        </group>
      ))}
      <Rod a={RA} b={SEAT} r={0.018} c={c} m={0.3} />
      <Rod a={RA} b={BB} r={0.018} c={c} m={0.3} />
      <Rod a={BB} b={SEAT} r={0.022} c={c} m={0.3} />
      <Rod a={BB} b={HEAD} r={0.022} c={c} m={0.3} />
      <Rod a={SEAT} b={HEAD} r={0.02} c={c} m={0.3} />
      <Rod a={HEAD} b={FA} r={0.018} c="#888" m={0.6} />
      <Box p={[0, 0.92, -0.24]} s={[0.12, 0.05, 0.24]} c="#1b1b1b" />
      <Box p={[0, 1.02, 0.34]} s={[0.56, 0.03, 0.03]} c="#333" m={0.5} />
      {/* a basket on the front with a sack of rice */}
      <Box p={[0, 0.78, 0.62]} s={[0.34, 0.24, 0.28]} c="#8a6232" r={1} />
      <Box p={[0, 0.9, 0.62]} s={[0.28, 0.14, 0.22]} c="#efe8d6" r={1} />
    </group>
  );
};

const BAPAK: Hero3D = {seragam: '#e8e2d0', celana: '#3b3b3b', kulit: '#9a6a44', rambut: '#222', topi: 'pet'};
const BAPAK2: Hero3D = {seragam: '#3f6fa8', celana: '#2a2f38', kulit: '#b07a50', rambut: '#151515', topi: 'none'};

export const jalan_setapak_rel = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1;
  if (beat === 2) {
    // up to the path's end, a stop, a look at the rails, then round and away south down the gang
    const k1 = smooth(cl(u / 0.3)), turn = smooth(cl((u - 0.45) / 0.2)), go = cl((u - 0.6) / 0.4);
    const x = mix(5.0, 3.05, k1) + 0.45 * go, z = FZ - 0.05 - 2.3 * go * go;
    const ry = mix(-Math.PI / 2, -Math.PI * 1.08, turn) - 0.15 * go;
    const walking = u < 0.3 || u > 0.58;
    return {
      cam: mixV([7.4, 1.25, FZ + 0.75], [7.1, 1.3, FZ + 0.35], u), at: mixV([-2, 1.15, FZ - 0.5], [1.5, 1.05, FZ - 2.2], smooth(cl((u - 0.5) / 0.5))), fov: 44,
      benda: (
        <group>
          <Kampung tl={tl} />
          <SumiO s={s} pose={walking ? 'berjalan' : 'berdiri'} expr={exOf(s, /sumi/i, 'datar')} p={[x, 0.036, z]} ry={ry} />
        </group>
      ),
    };
  }
  // the crossers: each walks along the path at its own pace, up onto the planks and down again
  const walker = (x0: number, v: number) => { const x = x0 + v * tl; return [x, tinggiSetapak(x)] as const; };
  const [xb, yb] = walker(-5.4, 1.05), [xi, yi] = walker(0.2, -0.95), [xs, ys] = walker(-10.5, 1.2);
  return {
    cam: mixV([1.9, 0.95, FZ - 2.6], [1.75, 0.98, FZ - 2.2], u), at: mixV([-9, 1.25, FZ + 0.6], [-9, 1.2, FZ + 0.2], u), fov: 50,
    benda: (
      <group>
        <Kampung tl={tl} />
        {/* the man wheeling his bike east, one hand on the bars */}
        <Orang hero={BAPAK} pose="berjalan" expr="biasa" p={[xb, yb, FZ - 0.25]} ry={Math.PI / 2} tl={tl} />
        <group position={[xb + 0.25, yb, FZ + 0.3]} rotation={[0, Math.PI / 2, 0]}><Sepeda /></group>
        {/* the woman with her shopping going west */}
        <Wanita hero={IBU[3]} pose="berjalan" expr="senang" p={[xi, yi, FZ + 0.2]} ry={-Math.PI / 2} tl={tl + 0.4} rok={IBU[3].celana}>
          <group position={[0.36, 0.42, 0.05]}><Tas /></group>
        </Wanita>
        <Orang hero={BAPAK2} pose="berjalan" expr="senang" p={[xs, ys, FZ - 0.1]} ry={Math.PI / 2} tl={tl} />
      </group>
    ),
  };
};
