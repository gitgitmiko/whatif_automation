import {V3} from '../core';
import {Bahan, Rakit} from './rakit';

// Houses as they stand in the kampung and the housing estates, from photographs (README.md). `dinding` pieces take
// the copy's own wall colour (white here).
const PUTIH = '#ffffff', KAYU = '#7a4a28', TUA = '#4f3120', GENTENG = '#c4623c', TUA_G = '#a04a30', KACA = '#46606f', SEMEN = '#a9a296', DAUN = ['#3f7a35', '#5a9440', '#2f6330'];
const tembok = (r: Rakit, p: V3, s: V3, b: Bahan = 'dinding', c = PUTIH) => r.kotak(p, s, c, {b});
// a door and a window on a wall that looks towards +z, z being the wall's face
const pintu = (r: Rakit, x: number, y: number, z: number, c = KAYU, w = 0.9, h = 2.05, kusen = TUA) => { r.kotak([x, y + h / 2, z + 0.02], [w + 0.16, h + 0.12, 0.08], kusen); r.kotak([x, y + h / 2 - 0.02, z + 0.06], [w, h, 0.05], c); for (const k of [0.27, 0.72]) r.kotak([x, y + h * k, z + 0.09], [w * 0.68, h * 0.34, 0.02], c === '#ffffff' ? '#e4e4e0' : TUA); r.bola([x + w * 0.38, y + h * 0.48, z + 0.11], [0.035, 0.035, 0.035], '#d8b23a'); r.kotak([x, y + h + 0.22, z + 0.03], [w, 0.24, 0.06], KACA, {b: 'kaca'}); };
const jendela = (r: Rakit, x: number, y: number, z: number, w = 1.1, h = 1.15, kusen = TUA, o: {nako?: boolean; daun?: string; teralis?: boolean} = {}) => {
  r.kotak([x, y, z + 0.02], [w + 0.16, h + 0.16, 0.08], kusen); r.kotak([x, y, z + 0.055], [w, h, 0.03], KACA, {b: 'kaca'}); r.kotak([x, y - h / 2 - 0.12, z + 0.08], [w + 0.3, 0.07, 0.2], SEMEN);
  if (o.nako) for (let i = 1; i < 7; i++) r.kotak([x, y - h / 2 + (i * h) / 7, z + 0.09], [w, 0.012, 0.07], '#c9d6da', {rot: [0.6, 0, 0]}); else r.kotak([x, y, z + 0.08], [0.05, h, 0.03], kusen);
  if (o.teralis) for (let i = 1; i < 6; i++) r.kotak([x - w / 2 + (i * w) / 6, y, z + 0.12], [0.018, h, 0.018], '#e8e8e4');
  if (o.daun) for (const s of [-1, 1]) r.kotak([x + s * (w * 0.78), y, z + 0.09], [w * 0.5, h, 0.04], o.daun);
};
const tiang = (r: Rakit, X: number[], y0: number, y1: number, z: number, t: number, c: string) => X.forEach((x) => r.kotak([x, (y0 + y1) / 2, z], [t, y1 - y0, t], c));
const pot = (r: Rakit, x: number, y: number, z: number, i = 0, s = 1) => { r.silinder([x, y + 0.14 * s, z], 0.11 * s, 0.28 * s, ['#b5553a', '#e8e4d8', '#3f76b5'][i % 3], {r2: 0.16 * s, n: 10}); r.bola([x, y + 0.45 * s, z], [0.24 * s, 0.26 * s, 0.24 * s], DAUN[i % 3]); r.bola([x + 0.09 * s, y + 0.62 * s, z + 0.05], [0.13 * s, 0.14 * s, 0.13 * s], DAUN[(i + 1) % 3]); if (i % 2) r.bola([x - 0.1 * s, y + 0.6 * s, z + 0.12 * s], [0.06, 0.06, 0.06], '#e0457a'); };
const toren = (r: Rakit, p: V3, c = '#e8702a') => { const [x, y, z] = p; for (const a of [-1, 1]) for (const b of [-1, 1]) r.kotak([x + a * 0.4, y + 0.5, z + b * 0.4], [0.07, 1, 0.07], '#7d8388'); r.kotak([x, y + 1, z], [1.05, 0.07, 1.05], '#7d8388'); r.silinder([x, y + 1.62, z], 0.48, 1.15, c, {n: 18}); r.silinder([x, y + 2.28, z], 0.48, 0.18, c, {r2: 0.16, n: 18}); for (const k of [1.3, 1.62, 1.94]) r.silinder([x, y + k, z], 0.5, 0.04, c, {n: 18}); };
const antena = (r: Rakit, p: V3) => { const [x, y, z] = p; r.silinder([x, y + 0.9, z], 0.02, 1.8, '#9aa0a4', {n: 6}); r.kotak([x, y + 1.7, z], [0.02, 0.02, 1.0], '#9aa0a4'); for (let i = 0; i < 6; i++) r.kotak([x, y + 1.7, z - 0.45 + i * 0.18], [0.6 - i * 0.06, 0.012, 0.012], '#9aa0a4'); };
const jemuran = (r: Rakit, x: number, y: number, z: number, w: number) => { for (const s of [-1, 1]) r.kotak([x + (s * w) / 2, y + 0.8, z], [0.04, 1.6, 0.04], '#8a8f92'); r.kotak([x, y + 1.55, z], [w, 0.015, 0.015], '#e8e4d8'); ['#c8433a', '#f1ede2', '#3f76b5', '#e8c34a', '#4a9a5d'].slice(0, Math.floor(w / 0.42)).forEach((c, i) => r.kotak([x - w / 2 + 0.28 + i * 0.42, y + 1.22 - (i % 2) * 0.08, z], [0.34, 0.64 + (i % 2) * 0.16, 0.02], c)); };
const pagar = (r: Rakit, x0: number, x1: number, z: number, c: string, h = 1.1) => { r.kotak([(x0 + x1) / 2, h - 0.04, z], [x1 - x0, 0.05, 0.05], c); r.kotak([(x0 + x1) / 2, 0.2, z], [x1 - x0, 0.05, 0.05], c); const n = Math.round((x1 - x0) / 0.16); for (let i = 0; i <= n; i++) r.kotak([x0 + ((x1 - x0) * i) / n, h / 2 + 0.04, z], [0.025, h, 0.025], c); };
const kursi = (r: Rakit, x: number, y: number, z: number, c = '#8a5a32') => { r.kotak([x, y + 0.42, z], [0.5, 0.05, 0.46], c); r.kotak([x, y + 0.7, z - 0.22], [0.5, 0.5, 0.04], c); for (const a of [-1, 1]) for (const b of [-1, 1]) r.kotak([x + a * 0.22, y + 0.21, z + b * 0.2], [0.05, 0.42, 0.05], c); };

// the back of a house (z its wall's face, looking towards -z): a kitchen door, two small windows, a drain pipe
const belakang = (r: Rakit, z: number, w: number, y = 0.2) => { r.kotak([w * 0.12, y + 1.0, z - 0.03], [0.85, 2.0, 0.07], '#6b4a34'); for (const x of [-0.28, 0.36]) { r.kotak([x * w, y + 1.55, z - 0.02], [0.95, 0.85, 0.07], '#e8e4d8'); r.kotak([x * w, y + 1.55, z - 0.05], [0.8, 0.7, 0.05], KACA, {b: 'kaca'}); } r.silinder([-w * 0.45, y + 1.3, z - 0.06], 0.045, 2.6, '#c9ccce', {n: 6}); };

// joglo: the tall middle roof on four pillars, a wide skirt round it, an open terrace with a balustrade
const joglo = (r: Rakit) => {
  r.kotak([0, 0.2, 0], [7.4, 0.4, 6.4], SEMEN); tembok(r, [0, 1.6, -0.9], [6.6, 2.5, 4.0]);
  for (const s of [-1, 1]) { tembok(r, [s * 2.15, 0.78, 2.9], [2.5, 0.76, 0.14]); tembok(r, [s * 3.42, 0.78, 2.0], [0.14, 0.76, 1.8]); r.kotak([s * 2.15, 1.18, 2.9], [2.6, 0.08, 0.22], '#f3efe2'); }
  tiang(r, [-3.42, -0.92, 0.92, 3.42], 0.4, 2.75, 2.9, 0.18, '#f3e3a8'); r.kotak([0, 2.72, 2.9], [7.1, 0.16, 0.16], KAYU);
  pintu(r, 0, 0.4, 1.1, KAYU, 1.3, 2.1); jendela(r, -2.1, 1.65, 1.1, 1.2, 1.3, KAYU, {daun: '#8a5a32'}); jendela(r, 2.1, 1.65, 1.1, 1.2, 1.3, KAYU, {daun: '#8a5a32'});
  r.limas([0, 2.72, 0], [8.4, 7.4], [3.7, 2.9], 1.15, GENTENG); r.limas([0, 3.85, 0], [3.7, 2.9], [1.7, 0.06], 1.75, TUA_G); r.kotak([0, 5.62, 0], [1.9, 0.14, 0.2], '#7a3524'); for (const s of [-1, 1]) r.kotak([s * 0.95, 5.74, 0], [0.12, 0.34, 0.12], '#7a3524', {rot: [0, 0, -s * 0.4]});
  belakang(r, -2.9, 6.6, 0.4); r.kotak([0, 2.66, 3.72], [8.4, 0.12, 0.05], '#e8e8e4'); kursi(r, -2.4, 0.4, 1.9); kursi(r, -1.6, 0.4, 1.9); [-3.2, -1.4, 1.5, 2.5, 3.3].forEach((x, i) => pot(r, x, 0, 3.6, i));
};
// the Javanese village house: a steep plank gable to the street over a tiled porch on thin posts
const kampung = (r: Rakit) => {
  r.kotak([0, 0.12, 0.2], [6.2, 0.24, 6.4], SEMEN); tembok(r, [0, 1.42, -0.5], [5.6, 2.4, 4.6], 'dinding'); r.kotak([0, 1.42, 1.81], [5.6, 2.4, 0.03], '#dfeaf0', {b: 'papan', ubin: [1.6, 2.4]});
  tiang(r, [-2.8, -0.95, 0.95, 2.8], 0.24, 2.35, 3.0, 0.12, KAYU);
  pintu(r, 0, 0.24, 1.83, '#2f5f86', 1.2, 2.0, '#1f3f5a'); jendela(r, -1.85, 1.5, 1.83, 0.9, 1.0, '#2f5f86', {teralis: true}); jendela(r, 1.85, 1.5, 1.83, 0.9, 1.0, '#2f5f86', {teralis: true});
  r.pelana([0, 2.62, -0.5], 6.4, 5.2, 2.7, GENTENG, {tebeng: '#a59c8c', bt: 'papan', lis: TUA, teras: 0.4});
  r.bidang([[-3.2, 2.22, 3.5], [3.2, 2.22, 3.5], [3.0, 2.95, 1.6], [-3.0, 2.95, 1.6]], TUA_G, [0, -50, 2], 'genteng'); r.kotak([0, 2.2, 3.5], [6.4, 0.1, 0.05], TUA);
  belakang(r, -2.8, 5.6); r.kotak([1.9, 0.62, 2.35], [1.5, 0.05, 0.36], KAYU); for (const x of [1.3, 2.5]) r.kotak([x, 0.42, 2.35], [0.06, 0.36, 0.3], KAYU); [-3.3, -2.6, 3.3].forEach((x, i) => pot(r, x, 0, 3.6, i + 1)); jemuran(r, 4.0, 0, -0.8, 1.7);
};
// the Betawi house: timber, a gable to the front with toothed bargeboards, a railed terrace with a bench
const betawi = (r: Rakit) => {
  r.kotak([0, 0.3, 0], [6.4, 0.6, 6.2], '#8d8578'); for (let i = 0; i < 3; i++) r.kotak([0, 0.1 + i * 0.2, 3.7 - i * 0.28], [1.6, 0.2, 0.3], SEMEN);
  r.kotak([0, 1.95, -0.8], [6.0, 2.7, 4.2], '#b8774a', {b: 'papan', ubin: [1.6, 2.7]}); r.kotak([-2.2, 1.95, 2.1], [1.6, 2.7, 1.7], '#b06f43', {b: 'papan', ubin: [1.6, 2.7]});
  tiang(r, [-1.3, 0.8, 2.9], 0.6, 3.3, 2.9, 0.16, '#8a4f2c'); r.kotak([0, 3.28, 2.9], [6.1, 0.18, 0.16], '#8a4f2c');
  pintu(r, 0.1, 0.6, 1.3, '#8a4f2c', 1.1, 2.05); jendela(r, 2.0, 1.85, 1.3, 1.1, 1.4, '#6b3d22', {daun: '#8a4f2c'}); jendela(r, -2.2, 1.95, 2.95, 0.9, 1.2, '#6b3d22', {nako: true});
  for (const [a, b] of [[1.0, 2.8]]) { r.kotak([(a + b) / 2, 1.35, 2.9], [b - a, 0.07, 0.09], '#f1ead8'); for (let x = a; x <= b; x += 0.15) r.kotak([x, 0.98, 2.9], [0.05, 0.72, 0.05], '#f1ead8'); }
  r.pelana([0, 3.35, 0.1], 7.4, 6.8, 2.3, '#cf6a3e', {tebeng: '#a9683d', bt: 'papan', lis: '#f1ead8', teras: 0.5});
  const a = Math.atan2(2.3, 3.7); for (const s of [-1, 1]) for (let i = 1; i < 18; i++) { const k = i / 18; r.kotak([s * 3.7 * (1 - k), 3.35 + 2.3 * k - 0.2, 3.52], [0.13, 0.13, 0.03], '#f1ead8', {rot: [0, 0, Math.PI / 4 - s * a]}); }
  belakang(r, -2.9, 6, 0.6); r.kotak([2.0, 0.98, 1.75], [1.5, 0.05, 0.4], '#6b3d22'); for (const x of [1.4, 2.6]) r.kotak([x, 0.8, 1.75], [0.06, 0.36, 0.34], '#6b3d22'); [-3.3, -2.5, 1.7, 2.6, 3.4].forEach((x, i) => pot(r, x, 0, 3.7, i, 1.1));
};
// the plain rendered house with vent blocks, louvred windows and a zinc roof, washing beside it
const tembokan = (r: Rakit) => {
  r.kotak([0, 0.1, 0.3], [6.2, 0.2, 6.2], SEMEN); tembok(r, [0, 1.6, -0.4], [5.8, 2.9, 4.8]); tembok(r, [0, 0.55, 2.02], [5.82, 0.7, 0.04], 'cat', '#8d8a86');
  pintu(r, 0.4, 0.2, 2.02, '#6b3a24', 0.9, 2.0, '#e8e4d8'); jendela(r, -1.6, 1.55, 2.02, 1.3, 1.15, '#e8e4d8', {nako: true, daun: '#e8e4d8'}); jendela(r, 1.95, 1.55, 2.02, 1.3, 1.25, '#e8e4d8', {nako: true});
  for (const x of [-1.6, 0.4, 1.95]) for (let i = 0; i < 6; i++) for (const y of [2.55, 2.73]) r.kotak([x - 0.5 + i * 0.2, y, 2.035], [0.13, 0.12, 0.03], '#3a3d40');
  r.pelana([0, 2.95, -0.1], 7.0, 6.2, 1.7, '#b9bdbb', {b: 'seng', tebeng: '#dfe4e0', lis: '#5a5048', teras: 0.6, bubung: '#9aa09e'}); r.kotak([0, 4.68, -0.1], [0.3, 0.06, 6.2], '#9aa09e');
  r.bidang([[-1.0, 2.45, 3.3], [1.9, 2.45, 3.3], [1.9, 2.8, 2.05], [-1.0, 2.8, 2.05]], '#9fb3a5', [0, -50, 2.6], 'seng'); for (const x of [-0.95, 1.85]) r.kotak([x, 1.3, 3.25], [0.07, 2.3, 0.07], '#5a5048');
  belakang(r, -2.8, 5.8); kursi(r, 1.35, 0.2, 2.6, '#f1f1ee'); jemuran(r, -4.0, 0, 0.8, 2.0); antena(r, [1.6, 3.9, -1.2]); toren(r, [3.7, 0, -1.8], '#2f6fb5'); [-2.9, -2.2, 2.9].forEach((x, i) => pot(r, x, 0.1, 2.9, i + 2));
};
// the estate house (type 36): a white box with a stone strip, a steep tiled gable, a car port behind a low fence
const perumahan = (r: Rakit) => {
  r.kotak([0, 0.08, 0.6], [6.0, 0.16, 7.4], '#b9b4aa'); tembok(r, [0, 1.6, -0.6], [5.8, 3.0, 4.6]); tembok(r, [-1.45, 1.6, 1.95], [2.9, 3.0, 0.6]);
  for (let y = 0; y < 9; y++) for (let x = 0; x < 2; x++) r.kotak([-2.62 + x * 0.44 + (y % 2) * 0.06, 0.32 + y * 0.32, 2.27], [0.4, 0.28, 0.06], ['#6d6a66', '#87837d', '#5a5754'][(x + y * 2) % 3]);
  jendela(r, -1.05, 1.6, 2.25, 1.35, 1.5, '#2b2f33'); pintu(r, 1.0, 0.16, 1.7, '#5a3a26', 0.95, 2.1, '#2b2f33'); jendela(r, 2.2, 1.7, 1.7, 0.7, 1.4, '#2b2f33');
  r.pelana([0, 3.05, -0.55], 6.9, 5.9, 2.0, '#5b5f66', {tebeng: '#f4f4f0', lis: '#2b2f33', teras: 0.5, bubung: '#3a3d42'}); r.silinder([0, 4.1, 1.98], 0.32, 0.05, '#2b2f33', {rot: [Math.PI / 2, 0, 0], n: 20});
  belakang(r, -2.9, 5.8); r.kotak([1.45, 2.72, 2.95], [2.9, 0.12, 2.6], '#2b2f33'); tiang(r, [0.15, 2.8], 0.16, 2.7, 4.1, 0.12, '#2b2f33'); for (let i = 0; i < 5; i++) r.kotak([1.45, 2.62, 1.95 + i * 0.5], [2.8, 0.06, 0.06], '#8a5a32');
  r.kotak([-1.45, 0.45, 4.2], [2.9, 0.6, 0.16], '#8d8a86'); pagar(r, -2.9, -0.05, 4.2, '#2b2f33', 1.25); pagar(r, 0.1, 2.9, 4.24, '#2b2f33', 1.25); r.kotak([0.02, 0.75, 4.2], [0.26, 1.5, 0.26], '#6d6a66');
  r.kotak([-1.5, 0.12, 3.3], [2.7, 0.1, 1.5], '#5f9a45'); r.silinder([-2.2, 1.1, 3.3], 0.06, 2.0, '#6b5138', {n: 7}); for (const [x, y, z, s] of [[-2.2, 2.3, 3.3, 0.7], [-1.85, 2.0, 3.5, 0.48], [-2.5, 2.05, 3.1, 0.48]]) r.bola([x, y, z], [s, s * 0.85, s], DAUN[1]); pot(r, -0.8, 0.12, 3.4, 1); r.kotak([2.96, 2.2, -0.4], [0.34, 0.6, 0.85], '#f1f1ee'); r.silinder([3.14, 2.2, -0.4], 0.22, 0.02, '#3a3d40', {rot: [0, 0, Math.PI / 2], n: 14});
};
// the two-storey kampung house: a balcony with a railing, a hip roof, a water tank on the flat part
const tingkat = (r: Rakit) => {
  r.kotak([0, 0.1, 0.3], [6.2, 0.2, 6.8], '#b9b4aa'); tembok(r, [0, 1.65, -0.3], [5.9, 3.1, 5.0]); r.kotak([0, 3.28, 0.25], [6.3, 0.2, 6.2], '#efece2'); tembok(r, [0, 4.75, -0.7], [5.9, 2.8, 4.2]);
  for (let i = 0; i < 9; i++) r.kotak([-2.6 + i * 0.65, 0.6, 2.215], [0.6, 0.76, 0.04], i % 2 ? '#b98a5a' : '#a97a4c');
  pintu(r, 0, 0.2, 2.2, '#7a4a28', 1.5, 2.15, '#efece2'); jendela(r, -2.0, 1.75, 2.2, 1.3, 1.3, '#efece2', {teralis: true}); jendela(r, 2.0, 1.75, 2.2, 1.3, 1.3, '#efece2', {teralis: true});
  tiang(r, [-2.85, 2.85], 0.2, 3.2, 3.1, 0.3, '#efece2'); for (const x of [-2.85, 2.85]) { r.kotak([x, 0.35, 3.1], [0.44, 0.3, 0.44], '#c9c3b4'); r.kotak([x, 3.08, 3.1], [0.44, 0.14, 0.44], '#c9c3b4'); }
  r.kotak([0, 4.25, 3.2], [6.1, 0.08, 0.12], '#f4f1e6'); for (let i = 0; i <= 24; i++) r.silinder([-3.0 + i * 0.25, 3.8, 3.2], 0.05, 0.84, '#f4f1e6', {r2: 0.075, n: 6}); for (const s of [-1, 1]) r.kotak([s * 3.02, 3.8, 2.4], [0.08, 0.9, 1.6], '#f4f1e6');
  pintu(r, 0.9, 3.38, 1.4, '#7a4a28', 0.9, 2.0, '#efece2'); jendela(r, -1.5, 4.8, 1.4, 1.6, 1.3, '#efece2'); jemuran(r, -1.6, 3.38, 2.5, 1.7);
  r.limas([0, 6.12, -0.55], [7.0, 5.6], [2.4, 0.06], 1.6, GENTENG); r.kotak([0, 7.74, -0.55], [2.6, 0.14, 0.2], '#8a3d26'); r.kotak([0, 6.06, 2.24], [7.0, 0.14, 0.06], '#efece2'); toren(r, [3.8, 0, -2.0]); antena(r, [-2.0, 6.6, -1.4]);
  belakang(r, -2.8, 5.9); belakang(r, -2.8, 4.6, 3.3); pagar(r, -3.0, 3.0, 4.0, '#2f6fb5', 1.3); r.kotak([-3.05, 0.8, 4.0], [0.3, 1.6, 0.3], '#efece2'); r.kotak([3.05, 0.8, 4.0], [0.3, 1.6, 0.3], '#efece2'); [-2.4, 2.4].forEach((x, i) => pot(r, x, 0.1, 3.5, i));
};
// rented rooms in a row: one roof, four doors, a narrow shared terrace, washing and sandals in front
const kontrakan = (r: Rakit) => {
  r.kotak([0, 0.12, 0.2], [10.2, 0.24, 5.0], SEMEN); tembok(r, [0, 1.6, -0.5], [10, 2.8, 3.4]); r.kotak([0, 0.62, 1.215], [10.02, 0.8, 0.04], '#6fae9a');
  for (let i = 0; i < 4; i++) { const x = -3.75 + i * 2.5; pintu(r, x - 0.55, 0.24, 1.2, ['#2f6fb5', '#2f7d5a', '#7a4a28', '#b5382c'][i], 0.8, 1.95, '#efece2'); jendela(r, x + 0.55, 1.55, 1.2, 0.85, 1.0, '#efece2', {nako: true}); r.kotak([x + 1.25, 1.5, 1.7], [0.1, 2.5, 1.0], '#efece2'); r.kotak([x + 0.05, 2.5, 1.24], [0.2, 0.26, 0.08], '#f4f4f0'); for (const k of [0, 0.14]) r.kotak([x - 0.6 + k, 0.26, 1.75], [0.09, 0.03, 0.24], ['#c8433a', '#3f76b5', '#2b2f33', '#e8c34a'][i]); if (i % 2) r.silinder([x + 0.7, 0.42, 1.6], 0.16, 0.34, '#d5478a', {r2: 0.2}); }
  tiang(r, [-4.95, -2.5, 0, 2.5, 4.95], 0.24, 2.5, 2.55, 0.1, '#7d8388'); r.bidang([[-5.4, 2.42, 3.0], [5.4, 2.42, 3.0], [5.4, 3.75, -0.9], [-5.4, 3.75, -0.9]], '#b07a5a', [0, -50, 1], 'seng'); r.bidang([[-5.4, 2.95, -2.6], [5.4, 2.95, -2.6], [5.4, 3.75, -0.9], [-5.4, 3.75, -0.9]], '#a56f50', [0, -50, -1.6], 'seng');
  for (const s of [-1, 1]) r.bidang([[s * 5.0, 2.95, 1.2], [s * 5.0, 2.95, -2.2], [s * 5.0, 3.68, -0.9]], '#efece2', [0, 3, -0.5]); r.kotak([0, 2.4, 3.0], [10.8, 0.1, 0.05], '#5a5048'); jemuran(r, -3.4, 0, 3.6, 2.2); jemuran(r, 3.0, 0, 3.6, 2.2); toren(r, [5.7, 0, -1.6], '#e8702a'); [-1.2, 0.4].forEach((x, i) => pot(r, x, 0, 3.3, i));
};
export const RAKIT_RUMAH = {joglo, kampung, betawi, tembokan, perumahan, tingkat, kontrakan};
