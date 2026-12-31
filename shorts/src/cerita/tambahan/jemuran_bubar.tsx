import * as THREE from 'three';
import {Box, V3, rand} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {PROPS} from '../../kit3d/props';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Diri, lukis} from './kardus_keripik_gembung';
import {Angin, BagianBelakang, BagianDepan, IBU, Jepitan, L, O, Panggung, SelangGantung, XB, XF, fr, lilis, sekali, ujungSelang} from './sawah_gerbong_copot';
import {PEMUDA, cl, mix, pose, sm} from './tikungan_rel_kampung';

// The yard of a Javanese kampung house with its washing lines, the climb far behind it.
// beat 1: from the front, Bu Lilis and two other women startled, dropping everything and running, one line going slack
// and its clothes falling; 2: from behind the washing up to the climb: air still hissing out of the front part's torn
// hose; 3: past the neighbours crouching in a row behind a low wall, silent, wide-eyed.
// Exported: the washing, the lines and the wall for jemuran_berantakan.

// ------------------------------------------------------------------ the washing: each piece hangs from its top edge (the origin)
const bentukBaju = () => sekali('baju', () => {
  const s = new THREE.Shape(); ([[-0.13, 0], [-0.24, -0.03], [-0.4, -0.23], [-0.29, -0.31], [-0.235, -0.24], [-0.25, -0.72], [0.25, -0.72], [0.235, -0.24], [0.29, -0.31], [0.4, -0.23], [0.24, -0.03], [0.13, 0], [0.07, -0.06], [0, -0.08], [-0.07, -0.06]] as [number, number][]).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
  return new THREE.ExtrudeGeometry(s, {depth: 0.018, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2});
});
const kainGeo = () => sekali('kain', () => { const g = new THREE.PlaneGeometry(0.95, 1.05, 30, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.035 * Math.sin(p.getX(i) * 17) * (0.6 - p.getY(i) * 0.6)); g.translate(0, -0.525, 0); g.computeVertexNormals(); return g; });
const kotakSarung = (i: number) => sekali(`sarung${i}`, () => lukis(256, 256, (g) => {
  const [a, b, c] = [['#7a2f3a', '#e8c98a', '#2f2430'], ['#2f5f8a', '#f0e6d0', '#1d3350'], ['#2f7a55', '#f2d36a', '#1d4a35']][i % 3]; g.fillStyle = a; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 5; k++) { g.globalAlpha = 0.55; g.fillStyle = c; g.fillRect(k * 52, 0, 22, 256); g.fillRect(0, k * 52, 256, 22); g.globalAlpha = 0.9; g.fillStyle = b; g.fillRect(k * 52 + 34, 0, 4, 256); g.fillRect(0, k * 52 + 34, 256, 4); }
}));
export const WARNA_BAJU = ['#e0453a', '#f6f2e6', '#2f7fc4', '#f2c230', '#3f9b57', '#d9578a', '#f0812a'];
export const Cucian: React.FC<{i: number}> = ({i}) => i % 3 === 2 ? <mesh geometry={kainGeo()} castShadow receiveShadow><meshStandardMaterial map={kotakSarung(Math.floor(i / 3))} roughness={0.9} side={THREE.DoubleSide} /></mesh>
  : <mesh geometry={bentukBaju()} castShadow receiveShadow><meshStandardMaterial color={WARNA_BAJU[i % 7]} roughness={0.9} side={THREE.DoubleSide} /></mesh>;
const WARNA_JEPIT = ['#e02b26', '#f2c21f', '#2f7fd4', '#3fae57', '#ef7a22'];
// lying on the grass
export const Tergeletak: React.FC<{p: V3; ry: number; i: number}> = ({p, ry, i}) => <group position={p} rotation={[0, ry, 0]}><group rotation={[-Math.PI / 2 + 0.03, 0, 0]}><Cucian i={i} /></group></group>;
// a line between two bamboo posts; kendur 0-1: how slack; isi: [place 0-1, piece, how far it has fallen 0-1]
export const Tali: React.FC<{a: V3; b: V3; isi: [number, number, number?][]; kendur?: number; tl: number}> = ({a, b, isi, kendur = 0, tl}) => {
  const ry = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), y = (k: number) => mix(a[1], b[1], k) - (0.07 + kendur * 0.75) * 4 * k * (1 - k) - kendur * 0.25 * k, di = (k: number): V3 => [mix(a[0], b[0], k), y(k), mix(a[2], b[2], k)], n = 16;
  return (
    <group>
      {[a, b].map((q, i) => <group key={i} position={[q[0], 0, q[2]]} rotation={[0, ry, i ? -kendur * 0.16 : 0]}><mesh position={[0, q[1] / 2 + 0.08, 0]} castShadow><cylinderGeometry args={[0.035, 0.045, q[1] + 0.16, 10]} /><meshStandardMaterial color="#c9a75a" roughness={0.8} /></mesh>{[0.5, 1.0, 1.5].map((h) => <mesh key={h} position={[0, h, 0]}><cylinderGeometry args={[0.046, 0.046, 0.02, 10]} /><meshStandardMaterial color="#a8863f" roughness={0.9} /></mesh>)}</group>)}
      {Array.from({length: n}, (_, i) => { const p = di(i / n), q = di((i + 1) / n), l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), h = Math.hypot(q[0] - p[0], q[2] - p[2]); return <Box key={i} p={[(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]} s={[l + 0.01, 0.012, 0.012]} c="#f4f1e6" rot={[0, ry, Math.atan2(q[1] - p[1], h)]} shadow={false} />; })}
      {isi.map(([k, i, j = 0], n_) => {
        const p = di(k), g = j * j, w = i % 3 === 2 ? 0.36 : 0.17;
        return (
          <group key={n_}>
            <group position={[p[0] + 0.25 * j * (rand(i) - 0.5), mix(p[1], 0.05 + n_ * 0.004, g), p[2] + 0.45 * j * (0.4 + rand(i + 3))]} rotation={[0, ry + j * (rand(i + 5) - 0.5) * 1.6, 0]}><group rotation={[j > 0 ? -(Math.PI / 2) * sm(j) : 0.05 + 0.07 * Math.sin(tl * 2.3 + n_ * 1.3), 0, j > 0 && j < 1 ? 0.3 * Math.sin(j * 9 + i) : 0]}><Cucian i={i} /></group></group>
            {[-w, w].map((x) => <group key={x} position={[p[0] + x * Math.cos(ry), p[1] + 0.02, p[2] - x * Math.sin(ry)]} rotation={[Math.PI, ry, 0]}><Jepitan c={WARNA_JEPIT[(n_ * 2 + (x > 0 ? 1 : 0)) % 5]} s={1.7} /></group>)}
          </group>
        );
      })}
    </group>
  );
};
export const TALI1: [V3, V3] = [[-62.3, 1.92, 31], [-56.1, 1.92, 31]], TALI2: [V3, V3] = [[-60.6, 1.95, 28.8], [-54.6, 1.95, 28.8]];
export const ISI2: [number, number][] = [[0.09, 5], [0.26, 3], [0.43, 1], [0.6, 8], [0.78, 0], [0.92, 4]];
export const Ember: React.FC<{p: V3; rebah?: number}> = ({p, rebah = 0}) => <group position={[p[0], p[1] + 0.15 * sm(rebah), p[2]]} rotation={[0, 0.4, -1.45 * sm(rebah)]}><PROPS.ember frame={0} /></group>;

// ------------------------------------------------------------------ the low wall and who hides behind it (they face +x)
const TX = -46.5;
const Tembok: React.FC = () => <group><Box p={[TX, 0.33, 26]} s={[0.2, 0.66, 11]} c="#e9dcc0" r={0.95} /><Box p={[TX, 0.68, 26]} s={[0.3, 0.07, 11.1]} c="#b5654a" r={0.9} />{Array.from({length: 13}, (_, i) => <Box key={i} p={[TX + 0.104, 0.1 + rand(i) * 0.42, 20.8 + i * 0.85]} s={[0.02, 0.09, 0.24]} c="#b5654a" r={1} shadow={false} />)}</group>;

export const jemuran_bubar = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = fr(s), kereta = <><BagianBelakang hidung={XB} frame={frame} /><BagianDepan ekor={XF} frame={frame} /></>;
  const desis = <><SelangGantung x={XF} arah={-1} ayun={0.35 + 0.15 * Math.sin(tl * 23)} r={0.09} /><Angin dari={ujungSelang(XF, -1, 0.35)} arah={[-0.75, -0.1, 0.6]} tl={tl} l={5} r={1.25} n={60} o={0.34} /></>;
  if (beat === 2) return {cam: L([-59.5 + 0.35 * u, 1.62, 35.6]), at: L([32.5, mix(-4.2, -1.6, sm(u)), 0]), fov: mix(33, 25, sm(u)), dalam: true,
    benda: <group position={O}><Panggung />{kereta}{desis}<Tali a={[-55.2, 2.2, 30.6]} b={[-53.0, 2.2, 36.6]} isi={[[0.2, 6], [0.38, 3], [0.69, 2], [0.88, 5]]} tl={tl * 1.4} /></group>};
  if (beat === 3) {
    const O_: [Hero3D, string][] = [[lilis(s), 'takut'], [{pemeran: 'bapak_kampung'}, 'kaget'], [IBU[0], 'takut'], [PEMUDA, 'takut'], [IBU[1], 'kaget'], [{pemeran: 'nenek'}, 'takut'], [{pemeran: 'gadis', seragam: '#f0a23a'}, 'kaget'], [{pemeran: 'bapak'}, 'takut']], z = mix(29.2, 25.7, u);
    return {cam: L([TX + 3.0, 1.32, z]), at: L([TX - 0.8, 0.48, z - 0.25]), fov: 50, dalam: true,
      benda: <group position={O}><Panggung />{kereta}<Tembok /><Tali a={TALI1[0]} b={TALI1[1]} isi={[[0.2, 0], [0.5, 2], [0.8, 3]]} tl={tl} />
        {O_.map(([hero, e], i) => { const d: Diri = {hero, at: [TX - 0.62 - (i % 2) * 0.12, 0, 29.9 - i * 0.78], ry: Math.PI / 2 + (i % 3 - 1) * 0.12}; return <Badan key={i} d={d} p={pose('jongkok', tl, {pitch: -0.12, lean: 0.12, yaw: 0.12 * Math.sin(tl * 1.2 + i * 2), sh: [[-1.0, 0.1], [-1.0, 0.1]], el: [-0.9, -0.9]})} expr={e} tl={tl + i * 0.7} nama="jongkok" />; })}
      </group>};
  }
  // beat 1: startled, then away to the side of the yard, one after the other
  const M = 0.3, orang: [Hero3D, V3, number][] = [[IBU[0], [-60.6, 0, 33.0], 0.12], [lilis(s), [-59.3, 0, 34.2], 0], [IBU[1], [-58.0, 0, 32.7], 0.06]];
  const jatuh = (i: number) => cl((u - 0.36 - i * 0.07) / 0.22), kendur = sm((u - 0.3) / 0.2) * (1 + 0.12 * Math.sin(tl * 14) * (1 - u));
  return {cam: L([-59.6 + 1.9 * sm((u - 0.25) / 0.75), 1.75 + 0.15 * u, 39.6 - 0.5 * u]), at: L([-59.3 + 1.9 * sm((u - 0.25) / 0.75), 2.15, 31]), fov: 52, dalam: true,
    benda: (
      <group position={O}><Panggung />{kereta}<Tembok />
        <Tali a={TALI2[0]} b={TALI2[1]} isi={ISI2} tl={tl} /><Tali a={TALI1[0]} b={TALI1[1]} isi={[[0.1, 2, 0], [0.27, 0, jatuh(1)], [0.43, 3, jatuh(0)], [0.6, 5, jatuh(2)], [0.77, 4, jatuh(3)], [0.92, 1, 0]]} kendur={kendur} tl={tl} />
        <Ember p={[-59.9, 0, 34.9]} rebah={cl((u - 0.24) / 0.1)} /><Ember p={[-57.5, 0, 33.6]} />
        {orang.map(([hero, at, jeda], i) => {
          const t = Math.max(u - M - jeda, 0) * s.T, lari = t > 0, d: Diri = {hero, at: [at[0] + 3.7 * t, 0, at[2] + 0.12 * t], ry: lari ? mix(0, Math.PI / 2 - 0.25, sm(t / 0.2)) : (i - 1) * -0.15};
          return <Badan key={i} d={d} p={lari ? pose('lari', tl + i * 0.13) : pose('panik', tl)} expr={lari ? 'takut' : 'kaget'} tl={tl + i} nama={lari ? 'lari' : 'panik'} />;
        })}
      </group>
    )};
};
