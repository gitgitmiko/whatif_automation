import {Many, V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {HK, Krl, Tempat, WY, adegan} from './jembatan_kabel_zigzag';
import {mix, sm} from './tikungan_rel_kampung';

// What if the wire were straight: the carbon bar on the arm's end.
// beat 1: round the bar, its charcoal grain in a soft light; 2: from ahead, the straight wire rubbing one spot; 3: close
// from the side, black dust falling, a trench deepening; 4: pulling back, the middle nearly through, both sides thick.
export const parit = (k: number, w = 0.085) => (x: number) => HK * 0.86 * k * Math.exp(-(Math.abs(x / w) ** 2.6));
// black dust from p, blown back along +z
export const Serbuk: React.FC<{p: V3; tl: number; n?: number; lebar?: number; kuat?: number}> = ({p, tl, n = 110, lebar = 0.1, kuat = 1}) => {
  const at = Array.from({length: n}, (_, i) => {
    const t = ((tl * (1.1 + rand(i) * 0.7) + rand(i + 40)) % 1) * 0.62, r = (0.004 + rand(i + 7) * 0.008) * kuat;
    return {p: [(rand(i + 1) - 0.5) * lebar + (rand(i + 2) - 0.5) * 0.5 * t, 0.25 * t - 2.1 * t * t, (rand(i + 3) > 0.5 ? 1 : -1) * 0.06 + (rand(i + 4) - 0.35) * 0.5 * t] as V3, s: [r, r, r] as V3, ry: i};
  });
  // laid out round its own group: the instances' bounds are measured only once and have to travel with the train
  return <group position={p}><Many at={at}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#141416" roughness={1} flatShading /></Many></group>;
};
export const karbon_tergerus_parit = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, p = 80 - 5 * tl, y = WY - 0.02;
  const isi = (k: number, x: {titik?: number; nyala?: number} = {}, serbuk = 0) => <><Tempat tl={tl} lurus /><Krl p={p} tl={tl} lurus dekat panto={{aus: parit(k), ...x}} />{serbuk > 0 && <Serbuk p={[0, y - 0.01, p]} tl={tl} kuat={serbuk} />}</>;
  if (beat === 2) return adegan([0.42 - 0.3 * u, WY + 0.42, p - 2.35 + 0.3 * u], [0, WY - 0.34, p], 42, isi(0.12 + 0.2 * u, {titik: 1.1 + 0.2 * Math.sin(tl * 12), nyala: 0.3}, 0.7), 9, {shake: 0.002});
  if (beat === 3) return adegan([0.2 - 0.12 * u, WY + 0.4, p - 1.2 + 0.12 * u], [0, WY - 0.13, p], 32, isi(mix(0.32, 0.85, u), {nyala: 0.6}, 0.6), 5, {shake: 0.0015});
  if (beat === 4) { const k = sm(u); return adegan([mix(-0.12, -0.4, k), WY + mix(0.18, 0.6, k), p - mix(1.25, 2.6, k)], [0, WY - mix(0.18, 0.5, k), p], 42, isi(mix(0.92, 1, u), {nyala: 0.6}, 0.6), 9); }
  const a = mix(-0.75, 0.55, u);
  return adegan([Math.sin(a) * 1.9, WY + 0.42 + 0.1 * u, p - Math.cos(a) * 1.9], [0, WY - 0.34, p], 42, <>{isi(0)}<KilauArang p={[mix(-0.6, 0.6, sm(u)), WY + 0.22, p - 0.35]} /></>, 7);
};
// a soft lamp sliding along the bar
const KilauArang: React.FC<{p: V3}> = ({p}) => <pointLight position={p} intensity={0.3} distance={2.2} decay={1.6} color="#fff1cf" />;
