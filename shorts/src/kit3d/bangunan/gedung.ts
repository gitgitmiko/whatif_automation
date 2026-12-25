import {V3, rand} from '../core';
import {Rakit} from './rakit';

// Taller buildings of an Indonesian city, their shapes from photographs (README.md), without names or logos. Heights
// are about half the real ones, so that the skyline sits in the world. `dinding` takes the copy's own colour.
const PUTIH = '#ffffff', LANTAI = 14.4;   // a facade tile: 4 bays by 4 floors, 14.4 m
const U: [number, number] = [LANTAI, LANTAI];
type D = [number, number][];
const persegi = (w: number, d: number, t = 0): D => (t ? [[-w / 2 + t, d / 2], [w / 2 - t, d / 2], [w / 2, d / 2 - t], [w / 2, -d / 2 + t], [w / 2 - t, -d / 2], [-w / 2 + t, -d / 2], [-w / 2, -d / 2 + t], [-w / 2, d / 2 - t]] : [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]]);
const geser = (q: D, x: number, z: number): D => q.map(([a, b]) => [a + x, b + z]);
const pohon = (r: Rakit, x: number, z: number, i = 0) => { r.silinder([x, 1.1, z], 0.12, 2.2, '#6b5138', {n: 6}); r.bola([x, 3.0, z], [1.3, 1.2, 1.3], ['#3f7a35', '#4f8a3c'][i % 2]); r.bola([x + 0.6, 2.6, z + 0.4], [0.8, 0.7, 0.8], '#5a9440'); };
// the lobby: a glass ground floor, a canopy on two columns, a few trees and a flight of steps
const lobi = (r: Rakit, w: number, d: number, h = 6, c = '#d9d6cf') => {
  r.kotak([0, 0.15, 0], [w + 4, 0.3, d + 4], '#b9b6ae'); r.kotak([0, h / 2 + 0.2, 0], [w + 1.2, h, d + 1.2], '#4f6b7c', {b: 'kaca'}); r.kotak([0, h + 0.4, 0], [w + 2, 0.7, d + 2], c);
  const n = Math.round(w / 3.6); for (let i = 0; i <= n; i++) for (const s of [-1, 1]) r.kotak([-w / 2 + (i * w) / n, h / 2, s * (d / 2 + 0.75)], [0.5, h, 0.5], c);
  r.kotak([0, 4.2, d / 2 + 3.2], [8, 0.35, 5], '#eef0f0'); for (const s of [-1, 1]) r.silinder([s * 3.4, 2.1, d / 2 + 5], 0.2, 4.1, '#c9ced2'); for (const s of [-1, 1]) { pohon(r, s * (w / 2 + 0.6), d / 2 + 1.6 + 1.2, 0); }
};
const atap = (r: Rakit, y: number, w: number, d: number, i = 0) => { r.kotak([0, y + 0.6, 0], [w + 0.1, 1.2, d + 0.1], '#c4c8ca'); r.kotak([0, y + 0.75, 0], [w - 0.6, 1.0, d - 0.6], '#6f757a'); r.kotak([-w * 0.18, y + 2.6, 0], [w * 0.34, 3.4, d * 0.5], '#d5d8d8'); for (let k = 0; k < 4; k++) r.kotak([w * 0.22, y + 1.8, -d * 0.3 + k * d * 0.2], [w * 0.2, 1.4, d * 0.13], '#aab0b3'); r.silinder([-w * 0.18, y + 7, 0], 0.12, 6, '#d8dcde', {n: 6}); if (i) r.silinder([w * 0.2, y + 3, d * 0.32], 0.9, 2.2, '#e8702a'); };

// three-floor shophouses, two units: roller doors, hooded windows, an awning
const ruko = (r: Rakit) => {
  r.kotak([0, 5.3, 0], [10, 10.6, 5.8], PUTIH, {b: 'dinding'}); r.kotak([0, 0.1, 0.3], [10, 0.2, 6.2], '#b9b6ae');
  for (const s of [-1, 1]) {
    const x = s * 2.5; r.kotak([x, 1.55, 2.92], [4.3, 2.7, 0.1], '#2f3a42'); if (s < 0) { r.kotak([x, 1.5, 2.96], [4.1, 2.6, 0.05], '#aeb6ba', {b: 'seng', ubin: [1, 1]}); } else { r.kotak([x, 1.5, 2.96], [4.1, 2.5, 0.05], '#4f6b7c', {b: 'kaca'}); r.kotak([x, 1.5, 3.0], [0.08, 2.5, 0.05], '#e4e6e6'); }
    r.kotak([x, 3.35, 3.05], [4.7, 0.75, 0.14], ['#f2c21f', '#2f6fb5'][s > 0 ? 1 : 0]); r.kotak([x, 3.0, 3.55], [4.6, 0.06, 1.2], ['#c8332c', '#2f9a5d'][s > 0 ? 1 : 0], {rot: [0.3, 0, 0]});
    for (const y of [5.4, 8.4]) { r.kotak([x, y, 2.93], [3.4, 1.9, 0.1], '#33424d', {b: 'kaca'}); for (const k of [-1.13, 0, 1.13]) r.kotak([x + k, y, 3.0], [0.07, 1.9, 0.08], '#e4e6e6'); r.kotak([x, y - 1.05, 3.05], [3.7, 0.12, 0.35], '#e9e6dc'); r.kotak([x + 1.95, y - 0.5, 3.12], [0.5, 0.5, 0.35], '#f1f1ee'); }
    r.bidang([[x - 2.1, 9.5, 3.5], [x + 2.1, 9.5, 3.5], [x, 10.7, 3.5]], '#e9e6dc', [x, 9.8, 0]); for (const k of [-1, 1]) r.bidang([[x + k * 2.1, 9.5, 3.55], [x + k * 2.1, 9.5, 2.9], [x, 10.7, 2.9], [x, 10.7, 3.55]], '#b5653f', [x, 0, 3], 'genteng');
  }
  for (const s of [-1, 1]) { for (const z of [-1.5, 1.2]) for (const y of [5.4, 8.4]) { r.kotak([s * 5.01, y, z], [0.05, 1.3, 1.0], '#3f5564', {b: 'kaca'}); r.kotak([s * 5.03, y - 0.72, z], [0.1, 0.1, 1.2], '#d9d6cf'); } r.kotak([s * 5.01, 0.6, 0], [0.04, 1.2, 5.8], '#8f8a80'); r.kotak([s * 5.01, 3.6, 0], [0.04, 0.14, 5.8], '#d9d6cf'); }
  for (const x of [-3.6, -1.4, 1.4, 3.6]) for (const y of [1.6, 5.3, 8.3]) { r.kotak([x, y, -2.92], [1.1, y < 2 ? 2.2 : 1.3, 0.08], y < 2 ? '#7a5a42' : '#3f5564', {b: y < 2 ? 'cat' : 'kaca'}); if (y > 2) r.kotak([x, y - 0.75, -2.98], [1.4, 0.1, 0.24], '#d9d6cf'); } for (const x of [-4.6, 4.6]) r.silinder([x, 5.2, -3.0], 0.06, 10.2, '#c9ccce', {n: 6});
  for (const x of [-5, 0, 5]) r.kotak([x * 0.985, 5.3, 2.98], [0.24, 10.6, 0.3], '#e9e6dc'); r.kotak([0, 10.8, 0], [10.2, 0.5, 6], '#e9e6dc'); r.silinder([-3.2, 12, -1], 0.6, 1.5, '#e8702a'); r.silinder([3.0, 12, -1.4], 0.6, 1.5, '#2f6fb5');
};
// low-income flats: five floors of balconies hung with washing, painted bands, a red hip roof
const rusun = (r: Rakit) => {
  const w = 22, d = 10, H = 17.5; r.kotak([0, H / 2, 0], [w, H, d], '#efe2c4'); r.kotak([0, 0.1, 0], [w + 3, 0.2, d + 4], '#b0aca2');
  for (let f = 0; f < 6; f++) { const y = f * 2.9; r.kotak([0, y + 2.85, 0], [w + 0.12, 0.26, d + 0.12], PUTIH, {b: 'dinding'}); }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = -w / 2 + (i + 0.5) * (w / 6); r.kotak([x + w / 12, H / 2, s * (d / 2 + 0.03)], [0.34, H, 0.2], PUTIH, {b: 'dinding'});
    for (let f = 0; f < 6; f++) { const y = f * 2.9, k = i * 7 + f * 13 + (s > 0 ? 0 : 50), z = s * (d / 2);
      if (f === 0) { r.kotak([x, 1.3, z], [2.4, 2.3, 0.1], ['#7d8b92', '#5a7a8c', '#8a6a4a'][k % 3]); continue; }
      r.kotak([x - 0.75, y + 1.35, z], [1.1, 1.3, 0.1], '#3f5564', {b: 'kaca'}); r.kotak([x + 0.75, y + 1.15, z], [0.9, 2.1, 0.1], '#5b4a3a'); r.kotak([x + 0.5, y + 0.1, z + s * 0.6], [2.0, 0.12, 1.2], '#d9d3c4'); r.kotak([x + 0.5, y + 0.6, z + s * 1.18], [2.0, 0.9, 0.07], '#f3ead2');
      for (let q = 0; q < 3; q++) if (rand(k + q) > 0.35) r.kotak([x - 0.2 + q * 0.6, y + 1.35 - rand(k + q * 3) * 0.2, z + s * 1.24], [0.42, 0.8, 0.03], ['#c8433a', '#3f76b5', '#e8c34a', '#4a9a5d', '#f4f1e6', '#8a4f9c'][Math.floor(rand(k + q * 5) * 6)]);
    } }
  r.limas([0, H, 0], [w + 1.8, d + 1.8], [w - 9, 0.06], 3.2, '#b0452f'); r.kotak([0, H + 3.22, 0], [w - 8.8, 0.2, 0.3], '#7a2f20'); for (const x of [-8, 8]) pohon(r, x, d / 2 + 3, 1);
};
// the apartment slab: a white grid of windows and balconies, one bold colour band
const apartemen = (r: Rakit) => { const w = 21.6, d = 14.4, H = 72; lobi(r, w, d, 5, '#e4e2da'); r.kotak([0, 6 + H / 2, 0], [w, H, d], PUTIH, {b: 'f_apartemen', ubin: U}); for (const s of [-1, 1]) { r.kotak([5.4, 6 + H / 2 + 1.5, s * (d / 2 + 0.25)], [3.6, H + 3, 0.5], PUTIH, {b: 'dinding'}); r.kotak([s * (w / 2 + 0.25), 6 + H / 2 + 1.5, 0], [0.5, H + 3, 3.6], PUTIH, {b: 'dinding'}); } atap(r, 6 + H, w, d, 1); };
// the older bank tower: concrete floors as horizontal strips on an eight-sided plan, a taller core
const beton = (r: Rakit) => { const H = 72; lobi(r, 20, 17, 6, '#cfc8ba'); r.prisma(persegi(20, 17, 4.5), 6, 6 + H, '#d9d0be', 'f_strip', U); r.prisma(geser(persegi(8, 9, 1), -3.5, 1.5), 6, 6 + H + 9, '#cbbfa9', 'f_strip', [LANTAI, LANTAI]); r.prisma(geser(persegi(8.4, 9.4, 1), -3.5, 1.5), 6 + H + 5, 6 + H + 11, '#c4b89f'); r.kotak([5, 6 + H + 1.6, -2], [6, 3.2, 7], '#b9b09c'); r.silinder([-3.5, 6 + H + 15, 1.5], 0.12, 8, '#e4e6e6', {n: 6}); };
// the pen: a curved concrete grid wrapped round blue glass that sweeps up to a white nib
const pena = (r: Rakit) => {
  const H = 92; lobi(r, 20, 18, 6, '#e4e0d6'); const busur = (R: number, a0: number, a1: number, n: number): D => Array.from({length: n + 1}, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [Math.cos(a) * R, Math.sin(a) * R * 0.86]; });
  const kaca = busur(9.6, 0, Math.PI * 2 * (23 / 24), 23); r.prisma(kaca, 6, (x) => 6 + H + 12 * (0.5 + x / 19.2) ** 1.6, '#4fa6d8', 'f_kaca', U, '#7fc0e0');
  const kulit = [...busur(11, Math.PI * 0.42, Math.PI * 1.36, 14), ...busur(9.2, Math.PI * 0.42, Math.PI * 1.36, 14).reverse()] as D; r.prisma(kulit, 6, (_x, z) => 6 + H * (0.86 - 0.012 * z), '#efe9dc', 'f_beton', [7.2, 7.2], '#d9d3c4');
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, p: V3 = [Math.cos(a) * 6.6 + 2, 6 + H + 7, Math.sin(a) * 5.6]; const dx = 5.2 - p[0], dy = 25, dz = -p[2], l = Math.hypot(dx, dy, dz); r.silinder([p[0] + dx / 2, p[1] + dy / 2, p[2] + dz / 2], 0.42, l, '#f4f6f6', {r2: 0.14, n: 6, rot: [Math.atan2(dz, Math.hypot(dx, dy)), 0, -Math.atan2(dx, dy)]}); }
  for (const [k, R] of [[0.25, 5.0], [0.5, 3.4], [0.75, 1.8]]) r.silinder([2 + 3.2 * k, 6 + H + 7 + 25 * k, 0], R, 0.5, '#e4e8e8', {n: 20}); r.silinder([5.2, 6 + H + 37, 0], 0.32, 12, '#f4f6f6', {r2: 0.04, n: 8});
};
// the bowed curtain wall with an arched top, dark service floors and a mast
const lengkung = (r: Rakit) => {
  const H = 100, w = 20, d = 15; lobi(r, w, d, 7, '#dfe3e4'); const n = 12, depan: D = Array.from({length: n + 1}, (_, i) => { const u = (2 * i) / n - 1; return [u * w / 2, d / 2 + 2.6 * (1 - u * u)]; }), belakang: D = depan.map(([x, z]) => [-x, -z]);
  const puncak = (x: number) => 7 + H - 15 * (Math.abs(x) / (w / 2)) ** 2.4; r.prisma([...depan, ...belakang], 7, puncak, '#8fb4c4', 'f_kaca', U, '#a9c4ce');
  for (const y of [38, 70]) r.prisma([...depan, ...belakang].map(([x, z]) => [x * 1.008, z * 1.008]), y, y + 2.6, '#3a4a54'); for (const s of [-1, 1]) r.kotak([s * (w / 2 + 0.15), 7 + (H - 16) / 2, 0], [0.5, H - 16, d * 0.42], '#e4e8ea'); r.silinder([0, 7 + H + 7, 0], 0.45, 16, '#e4e8ea', {r2: 0.06, n: 8});
};
// the stepped crown: a tall shaft that narrows in terraces, fins round its top
const mahkota = (r: Rakit) => {
  lobi(r, 21, 21, 7, '#d9d2c6'); let y = 7; for (const [w, h, t] of [[21, 62, 3], [18.4, 26, 3], [15, 14, 2.6], [11, 9, 2]]) { r.prisma(persegi(w, w, t), y, y + h, '#c6cad8', 'f_kaca', U, '#9a9aa6'); r.prisma(persegi(w + 0.5, w + 0.5, t), y + h - 1.2, y + h + 0.6, '#dcd8d4'); for (const a of [-1, 1]) for (const b of [-1, 1]) { r.kotak([a * (w / 2 - t - 0.2), y + h / 2, b * (w / 2 + 0.1)], [0.7, h, 0.5], '#e4e0dc'); r.kotak([a * (w / 2 + 0.1), y + h / 2, b * (w / 2 - t - 0.2)], [0.5, h, 0.7], '#e4e0dc'); } y += h; }
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; r.kotak([Math.cos(a) * 4.4, y + 3, Math.sin(a) * 4.4], [0.35, 6, 0.35], '#e9e6e2'); } r.silinder([0, y + 2.5, 0], 3.6, 5, '#8f93a4', {n: 16}); r.silinder([0, y + 10, 0], 0.25, 11, '#e9e6e2', {r2: 0.05, n: 8});
};
// the dark tower: rounded corners, thin bright fins floor by floor, slightly narrower upwards, a glass crown cut aslant
const gelap = (r: Rakit) => {
  const H = 96, denah = (w: number): D => Array.from({length: 28}, (_, i) => { const a = (i / 28) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** (-1 / 5); return [c * k * w, s * k * w]; });
  lobi(r, 18, 18, 7, '#5a6066'); const N = 6; for (let i = 0; i < N; i++) r.prisma(denah(9.6 - i * 0.28), 7 + (H * i) / N, i === N - 1 ? (x, z) => 7 + H + (x + z) * 0.35 : 7 + (H * (i + 1)) / N, '#c9d2d8', 'f_gelap', U, '#3a4248');
  for (let i = 1; i < N; i++) r.prisma(denah(9.9 - i * 0.28), 7 + (H * i) / N - 0.3, 7 + (H * i) / N + 0.3, '#e4e8ea');
};
// two pale blue towers of different height, notched and stepped, sharing a podium
const kembar = (r: Rakit) => {
  lobi(r, 23, 17, 9, '#dfe3e6'); const menara = (x: number, z: number, H: number, w: number, d: number) => { r.prisma(geser(persegi(w, d), x, z), 9, 9 + H, '#a9c8dc', 'f_kaca', U, '#c4d6e0'); r.prisma(geser(persegi(w * 0.62, d * 0.8), x - w * 0.19, z), 9 + H, 9 + H * 1.1, '#9dbfd6', 'f_kaca', U, '#c4d6e0'); r.kotak([x + w * 0.5 + 0.5, 9 + H * 0.9, z], [1.4, H * 0.16, d * 0.7], '#8fb4cc', {b: 'f_kaca', ubin: U}); r.kotak([x - w / 2 - 0.05, 9 + H / 2, z], [0.4, H, 1.2], '#eef2f4'); r.kotak([x, 9 + H / 2, z + d / 2 + 0.05], [0.9, H, 0.4], '#eef2f4'); };
  menara(-6, 1.5, 98, 10, 12); menara(6.2, -1.5, 80, 9.6, 12); r.silinder([-8, 9 + 98 * 1.1 + 4, 1.5], 0.2, 8, '#eef2f4', {n: 6});
};
export const RAKIT_GEDUNG = {ruko, rusun, apartemen, beton, pena, lengkung, mahkota, gelap, kembar};
