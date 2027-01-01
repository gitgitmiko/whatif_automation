import * as THREE from 'three';
import {V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Api, Bara, Hangus, Inst, JEJAK_API, Kepul, Lidah, M, P, Panggung, WARNA_DAUN, adegan, apiTumpukan, daunGeo, gito, gumpalan, kolom} from './ember_padamkan_sampah';
import {Badan, Diri} from './kardus_keripik_gembung';
import {cl, mix, pose, raih, sm} from './tikungan_rel_kampung';

// A small fire gets away; nobody is near it.
// beat 1: low and close, a flame no higher than an ankle; 2: down in the cogon grass as the wind throws it over towards
// the track; 3: from over the rails, the low line of fire eating the dry grass from the heap under the wire up to the track,
// Pak Gito behind it with his hands on his head; 4: from high over the track, white smoke rolling across it until the rails are gone.

// dry leaves blown across the picture, towards the track
const DaunTerbang: React.FC<{tl: number; x: [number, number]; z: [number, number]; y?: [number, number]; n?: number; kuat?: number}> = ({tl, x, z, y = [0.2, 1.7], n = 72, kuat = 1}) => (
  <>{WARNA_DAUN.map((c, j) => <Inst key={c} shadow m={Array.from({length: Math.round(n / 4)}, (_, i) => {
    const q = i * 4 + j, k = (tl * (0.75 + rand(q) * 0.6) + rand(q + 90)) % 1, g = (0.06 + rand(q + 5) * 0.06) * kuat;
    return M([mix(x[0], x[1], rand(q + 30)) + 0.5 * k, mix(y[0], y[1], rand(q + 60)) + 0.2 * Math.sin(k * 9 + q), mix(z[0], z[1], k)], [k * 14 + q, k * 9 + q * 2, k * 7], [g, g * 1.4, g]);
  })}><primitive object={daunGeo()} attach="geometry" /><meshStandardMaterial color={c} side={THREE.DoubleSide} roughness={0.9} /></Inst>)}</>
);
// the trail the fire takes, from the heap (t = 0) to the edge of the track (t = 1)
const jejak = (t: number): V3 => [P[0] + 0.9 * t + 0.25 * Math.sin(t * 7), 0, P[2] + 0.55 + 6.0 * t];
const garisApi = (f: number): Lidah[] => Array.from({length: 120}, (_, i) => {
  const t = (i + rand(i)) / 120, [x, , z] = jejak(t), e = f - t, lebar = 0.28 + 0.75 * t;
  return {p: [x + (rand(i + 9) - 0.5) * 2 * lebar, 0, z + (rand(i + 19) - 0.5) * 0.3] as V3, w: 0.15 + 0.13 * rand(i + 3), h: e < 0 ? 0 : (0.2 + 0.3 * rand(i + 6)) * Math.min(e * 14, 1) * (0.5 + 1.1 * Math.exp(-e * 4))};
});
// low dry grass between the heap and the fence, thick along the trail: [x, z, size]
const RUMPUT: V3[] = Array.from({length: 620}, (_, i): V3 => { const z = 6.2 + rand(i + 11) * 3.8, q = rand(i + 1700) * 2 - 1; return [jejak((z - P[2] - 0.55) / 6)[0] + 3.4 * q * Math.abs(q) ** 0.4, z, 0.42 + 0.26 * rand(i + 3100)]; }).filter(([x, z]) => Math.hypot(x - P[0], z - P[2]) > 1);
// how much of the grass at p still stands when the front has come to f
const tegak = ([x, , z]: V3, f: number) => {
  const t = (z - P[2] - 0.55) / 6, tepi = Math.abs(x - jejak(t)[0]) / (0.4 + 0.85 * Math.max(t, 0));
  return t > 1.15 ? 1 : 1 - sm((f - t - 0.12 * Math.max(tepi - 0.5, 0)) / 0.06) * (1 - sm((tepi - 0.9) / 0.3));
};

export const api_merembet_ilalang = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'takut';
  if (beat === 2) {
    const angin = sm((u - 0.1) / 0.22);
    return adegan([-9 + 0.5 * u, 0.95 + 0.05 * u, 11.3], [-4, 0.5, 12.9], 52, (
      <><Panggung tl={tl} rebah={mix(0.06, 1.2, angin)} kosong={[[-10.5, -7.2, 8, 13.6]]} /><DaunTerbang tl={tl} x={[-7.9, -4]} z={[9.4, 15.4]} kuat={angin} /></>
    ), {shake: 0.012 * angin});
  }
  if (beat === 3) {
    const f = mix(0.18, 1.06, u), d: Diri = {hero: gito(s), at: [3.9 + 0.2 * u, 0, 6.3 - 0.9 * u], ry: -0.3}, p0 = raih(raih(pose('panik', tl, {lean: -0.1}), 1, [0.17, 1.66, 0.06]), -1, [-0.17, 1.66, 0.06]), jalan = pose('berjalan', -tl * 1.3);
    return adegan([-0.9 + 0.5 * u, 4.7, 19.6 - 0.5 * u], [2.5, 0.5, 10.3], 50, (
      <>
        <Panggung tl={tl} rebah={0.7} sisa={(p) => tegak(p, f)} tambah={RUMPUT} />
        <Hangus di={JEJAK_API.slice(0, 4).map(([x, z, r]): V3 => [x, z, r * 0.75 * sm((jejak(f)[2] - z + 0.9) / 1.2)]).filter(([, , r]) => r > 0.02)} />
        <Api di={[...apiTumpukan(P, 1), ...garisApi(f)]} tl={tl} condong={[0, 0.35]} cahaya={[jejak(f)[0], 0.6, jejak(f)[2]]} /><Bara p={[jejak(f)[0], 0, jejak(f)[2]]} tl={tl} n={26} r={0.8} h={1.5} />
        <Kepul b={[0.1, 0.4, 0.7, 1].filter((t) => t < f).flatMap((t, i) => kolom([jejak(t)[0], 0.5, jejak(t)[2]], tl + i, {n: 9, h: 3.4, r: 0.5, o: 0.3, c: [-0.35, 0.1]}))} />
        <Badan d={d} p={{...p0, hip: jalan.hip, knee: jalan.knee, lean: -0.1}} expr={expr} tl={tl} nama="panik" /><DaunTerbang tl={tl} x={[0, 7]} z={[6, 15]} n={28} />
      </>
    ));
  }
  if (beat === 4) {
    const k = sm(u * 1.5);
    return adegan([-22 - 2 * u, 15.5 + 2 * u, 12.2], [0.5, 0, 8.4], 54, (
      <>
        <Panggung tl={tl} rebah={0.8} hangus /><Api di={garisApi(1).map((x) => ({...x, h: x.h * 1.6}))} tl={tl} condong={[0, 0.35]} />
        <Kepul b={[...gumpalan([mix(1, -17, k), 0.6, mix(10.5, 10.5, k)], [mix(5, 46, k), mix(1.5, 4, k), mix(13, 20, k)], tl, {n: 190, s: mix(2.2, 5.6, k), o: 0.3 + 0.65 * k, arus: [-0.5, 0.3, 0.7]}), ...kolom([3, 1, 12.5], tl, {n: 26, h: 9, r: 1.7, o: 0.8, c: [0.1, 0.55]})]} />
      </>
    ));
  }
  return adegan([P[0] - 0.55 + 0.3 * u, 0.95, P[2] - 2.9 + 0.25 * u], [P[0], 0.55, P[2]], 46, (
    <><Panggung tl={tl} kosong={[[-1, 2, 8, 10]]} /><Api di={apiTumpukan([P[0], 0.1, P[2] - 0.12], 0.4 + 0.06 * cl(u), 4)} tl={tl} cahaya={[P[0] - 0.3, 0.7, P[2]]} kuat={0.35} /><Bara p={P} tl={tl} n={6} r={0.25} h={0.7} /><Kepul b={kolom([P[0], 0.5, P[2]], tl, {n: 16, h: 2.4, r: 0.14, o: 0.35, c: [0.1, 0.2]})} /></>
  ));
};
