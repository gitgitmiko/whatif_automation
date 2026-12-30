import {V3} from '../../kit3d/core';
import {Pose} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Bungkus, Diri, Kardus, R, WARNA, bayu, capai, keLokal, kepalaDi} from './kardus_keripik_gembung';
import {RuangGunung} from './ruang_tunggu_pemesan_curiga';
import {lerpPose, mix, pose, sm} from './tikungan_rel_kampung';

// Bayu squats on the floor of the mountain station's waiting hall (between the seats and the ticket machines), his fifty
// swollen bags laid out round him, the empty box beside him.
// beat 1: from above, all the bags in neat rows; 2: over his hands: a bag turned round, his finger on the date's plain
// box; 3: from the side, both hands tugging the top seal, which holds; 4: from the floor, a bag held up against the
// light, the crisps' shadows in it.

const C: V3 = [2.6, 0, 0.4];
const di = (l: V3): V3 => [C[0] + l[0], C[1] + l[1], C[2] + l[2]];
// seven columns by eight rows less the six places in the middle where he and the box are: fifty
const BARISAN = Array.from({length: 56}, (_, i) => ({a: (i % 7) - 3, b: Math.floor(i / 7) - 3, i})).filter(({a, b}) => !(Math.abs(a) <= 1 && (b === 0 || b === 1)));
const Barisan: React.FC<{jumlah?: number}> = ({jumlah = 50}) => (
  <group>
    {BARISAN.slice(0, jumlah).map(({a, b, i}) => <group key={i} position={R(di([a * 0.29, 0.053, (b - 0.5) * 0.34]))} rotation={[-Math.PI / 2, 0, 0]}><Bungkus g={1} c={WARNA[(((a + b * 2) % 6) + 6) % 6]} /></group>)}
    <group position={R(di([0.31, 0, 0.0]))} rotation={[0, Math.PI / 2, 0]}><Kardus g={0} tutup={2.3} kosong /></group>
  </group>
);

// the left arm with the tip of its stretched forefinger (hand of 'menunjuk') at w, coming down on it from the side; the
// person stands without a lean
const UJUNG = 0.392, GESER = 0.026;
const tunjukKe = (d: Diri, p: Pose, w: V3): Pose => {
  const ke = keLokal(d, w); let best = {n: 1e9, a: 0, b: 0, e: 0};
  const coba = (a: number, b: number, e: number) => {
    const t = b + 0.06, titik = (y: number, z: number): V3 => { const q = y * Math.cos(t); return [0.18 - y * Math.sin(t), 1.222 + (p.y ?? 0) + q * Math.cos(a) - z * Math.sin(a), -0.004 + q * Math.sin(a) + z * Math.cos(a)]; };
    const h = titik(-0.255 - UJUNG * Math.cos(e) - GESER * Math.sin(e), -UJUNG * Math.sin(e) + GESER * Math.cos(e)), siku = titik(-0.255, 0);
    const n = (h[0] - ke[0]) ** 2 + (h[1] - ke[1]) ** 2 + (h[2] - ke[2]) ** 2 + 0.02 * Math.max(ke[1] + 0.14 - siku[1], 0) ** 2;
    if (n < best.n) best = {n, a, b, e};
  };
  for (let a = -3.1; a <= 0.6; a += 0.1) for (let b = -0.7; b <= 1.7; b += 0.1) for (let e = -2.6; e <= 0; e += 0.1) coba(a, b, e);
  for (const l of [0.05, 0.02, 0.008]) { const c = {...best}; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) coba(c.a + i * l, c.b + j * l, Math.min(c.e + k * l, 0)); }
  return {...p, sh: [[best.a, best.b], p.sh[1]], el: [best.e, p.el[1]]};
};

export const periksa_bungkus_keripik = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'fokus';
  const d: Diri = {hero: bayu(s), at: R(di([-0.12, 0, -0.12])), ry: 0}, L = (l: V3): V3 => R(di([l[0] - 0.12, l[1], l[2] - 0.12]));
  if (beat === 2) {
    // the lens before his face, looking down at what his hands do
    const balik = sm((u - 0.05) / 0.35), tunjuk = sm((u - 0.36) / 0.16), B: V3 = [0, 0.74 + 0.03 * Math.sin(balik * Math.PI), 0.53];
    const p0 = pose('jongkok', tl, {lean: 0, pitch: 0.1});
    const p1 = capai(d, p0, -1, L([B[0] - 0.105, B[1] - 0.03, B[2] - 0.045])), p = lerpPose(capai(d, p1, 1, L([0.27, 0.62, 0.44])), tunjukKe(d, p1, L([0.02, 0.782, 0.468])), tunjuk * (0.975 + 0.025 * Math.sin(tl * 9)));  // small taps on the box
    return {cam: L([0.05 - 0.05 * u, 1.3 - 0.04 * u, 0.36]), at: L([0.0, 0.74, 0.55]), fov: 48, dalam: true,
      benda: (
        <RuangGunung tl={tl}><Barisan />
          <Badan d={d} p={p} expr={expr} tl={tl} nama="menunjuk" />
          <group position={L(B)} rotation={[1.15, 0, 0]}><group rotation={[0, Math.PI * (1 - balik), 0]} scale={1.15}><Bungkus g={1} c={WARNA[0]} /></group></group>
        </RuangGunung>
      )};
  }
  if (beat === 3) {
    // both hands pull the seal outwards, let go a little, pull again; it does not give
    const tarik = 0.5 + 0.5 * Math.sin(tl * 5.5), x = 0.082 + 0.012 * tarik, B: V3 = [0, 0.64, 0.5];
    const p0 = pose('jongkok', tl, {lean: 0.12, pitch: 0.3 + 0.03 * tarik, yaw: 0.12});
    const p = capai(d, capai(d, p0, 1, L([x, B[1] + 0.085, B[2] - 0.02])), -1, L([-x, B[1] + 0.085, B[2] - 0.02]));
    return {cam: L([mix(0.86, 0.74, u), 1.08, mix(1.12, 1.2, u)]), at: L([0.0, 0.83, 0.33]), fov: 44, dalam: true,
      benda: (
        <RuangGunung tl={tl} isi={{kursi8: 'bapak_kampung', kursi6: 'gadis'}}><Barisan jumlah={42} />
          <Badan d={d} p={p} expr={expr} tl={tl} />
          <group position={L(B)} rotation={[-0.12, 0.12, 0.03 * Math.sin(tl * 5.5)]} scale={[1.2 + 0.05 * tarik, 1.2, 1.2]}><Bungkus g={1} c={WARNA[4]} /></group>
        </RuangGunung>
      )};
  }
  if (beat === 4) {
    // from the floor: the bag up in the light, turned a little this way and that
    const B: V3 = [0.27, mix(1.12, 1.27, sm(u * 2.2)), 0.34], p0 = pose('jongkok', tl, {lean: 0.05, pitch: -0.22, yaw: 0.42});
    const p = capai(d, p0, 1, L([B[0] + 0.01, B[1] - 0.17, B[2] - 0.03])), h = kepalaDi(d, p);
    return {cam: L([mix(0.3, 0.2, u), 0.34, mix(1.55, 1.42, u)]), at: [h[0] + 0.11, h[1] - 0.2, h[2]], fov: 48, dalam: true,
      benda: (
        <RuangGunung tl={tl}><Barisan jumlah={35} />
          <Badan d={d} p={p} expr={expr} tl={tl} />
          <group position={L(B)} rotation={[0.25, 0.15 * Math.sin(tl * 2.2), 0]} scale={1.3}><Bungkus g={1} c={WARNA[4]} terang /></group>
          <pointLight position={L([0.05, 1.75, 0.1])} intensity={1.4} distance={2.2} decay={1.5} color="#fff0c4" />
        </RuangGunung>
      )};
  }
  // beat 1: high above, sinking slowly; he looks round at the lot
  const p = pose('jongkok', tl, {pitch: -0.3, yaw: 0.5 * Math.sin(tl * 1.8), sh: [[-0.6, 0.12], [-0.6, 0.12]], el: [-0.9, -0.9]});
  return {cam: R(di([0.1 * u, mix(3.66, 3.5, u), 1.75])), at: R(di([0, 0.1, 0.02])), fov: 55, dalam: true,
    benda: <RuangGunung tl={tl}><Barisan /><Badan d={d} p={p} expr={expr} tl={tl} nama="jongkok" /></RuangGunung>};
};
