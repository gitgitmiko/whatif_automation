import * as THREE from 'three';
import {V3, rand} from '../core';
import {Rakit, teks} from '../bangunan/rakit';
import {Lubang, POLA, lantai, tembok} from './alat';

// The inside of three Indonesian coaches, from photographs (README.md). x runs along the coach, its front at +x; the
// windows and doors are open holes, the world passes behind them (luar.tsx). No brands, no operator's name.
const tabung = (r: Rakit, a: V3, b: V3, R: number, c: string, n = 10) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), new THREE.Vector3(1, 1, 1)); r.tambah('cat', new THREE.CylinderGeometry(R, R, d.length(), n), c, m); };
// an arched ceiling strip: heights across the coach, repeated along it
const lengkungAtap = (r: Rakit, L: number, P: [number, number][], c: string[]) => { for (let i = 0; i + 1 < P.length; i++) r.bidang([[-L / 2, P[i][1], P[i][0]], [L / 2, P[i][1], P[i][0]], [L / 2, P[i + 1][1], P[i + 1][0]], [-L / 2, P[i + 1][1], P[i + 1][0]]], c[i % c.length], [0, 30, 0]); };
const ujung = (r: Rakit, x: number, P: [number, number][], c: string) => { const s = Math.sign(x), Q: V3[] = [[x, 0, P[0][0]], ...P.map(([z, y]) => [x, y, z] as V3), [x, 0, P[P.length - 1][0]]]; r.bidang(Q, c, [x + s * 20, 1, 0]); r.kotak([x - s * 0.03, 1.0, 0], [0.05, 2.0, 0.86], '#b9bfc3'); r.kotak([x - s * 0.06, 1.42, 0], [0.02, 0.75, 0.34], '#3a4a56', {b: 'kaca'}); r.kotak([x - s * 0.08, 1.0, 0.34], [0.03, 0.26, 0.03], '#eef0f0'); };
const tasRak = (r: Rakit, x: number, y: number, z: number, i: number) => { const w = 0.36 + rand(i) * 0.24, h = 0.2 + rand(i + 5) * 0.12, c = ['#23272d', '#b5382c', '#2f5f9c', '#4f7a4a', '#8a5a32', '#c9a24a', '#5a3a6a'][i % 7]; r.bantal([x, y + h / 2, z], [w, h, 0.3], c); r.kotak([x, y + h / 2, z], [w * 0.12, h + 0.01, 0.31], '#1b1d20'); if (i % 3 === 0) r.kotak([x, y + h + 0.02, z], [0.16, 0.03, 0.03], '#1b1d20'); };

// ------------------------------------------------------------------ the commuter coach: long benches facing each other
export const KRL = {L: 19, hw: 1.36, pintu: [-7.35, -2.45, 2.45, 7.35], pw: 1.3, pt: 1.9};
const BANGKU: [number, number, boolean][] = [[-9.2, -8.2, true], [-6.5, -3.3, false], [-1.6, 1.6, false], [3.3, 6.5, false], [8.2, 9.2, true]];
const PROFIL_KRL: [number, number][] = [[1.36, 1.98], [1.22, 2.14], [0.8, 2.25], [0, 2.28], [-0.8, 2.25], [-1.22, 2.14], [-1.36, 1.98]];
export const krl = (r: Rakit) => {
  const {L, hw, pintu, pw, pt} = KRL, X = L / 2, jok = POLA.jok(r);
  lantai(r, L, hw * 2, '#a8704f'); for (const x of pintu) for (const s of [-1, 1]) { r.kotak([x, 0.006, s * (hw - 0.12)], [pw, 0.012, 0.2], '#f2c21f'); r.kotak([x, 0.004, s * (hw - 0.02)], [pw + 0.1, 0.012, 0.06], '#b9bfc3'); } for (const x of [-4.9, 0, 4.9]) r.kotak([x, 0.004, 0], [0.7, 0.006, 0.5], '#9a6647');
  const jd = BANGKU.map(([a, b]) => [a + 0.12, b - 0.12]);
  for (const s of [-1, 1]) {
    const U = (x: number) => (s > 0 ? X - x : x + X), q = (a: number, b: number, v0: number, v1: number): Lubang => { const [p, k] = [U(a), U(b)]; return [Math.min(p, k), Math.max(p, k), v0, v1]; };
    tembok(r, s > 0 ? [X, hw] : [-X, -hw], s > 0 ? [-X, hw] : [X, -hw], 1.98, '#efece2', [...pintu.map((x) => q(x - pw / 2, x + pw / 2, 0, pt)), ...jd.map(([a, b]) => q(a, b, 0.92, 1.72))]);
    for (const [a, b] of jd) { const m = (a + b) / 2, w = b - a; for (const y of [0.92, 1.72]) r.kotak([m, y, s * (hw - 0.01)], [w + 0.06, 0.05, 0.06], '#aab0b4'); for (const x of [a, b, ...(w > 2 ? [m] : [])]) r.kotak([x, 1.32, s * (hw - 0.01)], [0.05, 0.82, 0.06], '#aab0b4'); }
    for (const x of pintu) { for (const k of [-1, 1]) r.kotak([x + k * (pw / 2 + 0.03), 0.95, s * (hw - 0.03)], [0.07, 1.9, 0.09], '#c9ced1'); r.kotak([x, 2.0, s * (hw - 0.1)], [pw + 0.2, 0.22, 0.16], '#e4e6e6', {rot: [s * 0.35, 0, 0]}); r.tulisan('layar', [x, 1.995, s * (hw - 0.19)], 0.62, 0.15, (g, W, H) => { g.fillStyle = '#10202e'; g.fillRect(0, 0, W, H); g.fillStyle = '#4fd08a'; g.fillRect(W * 0.04, H * 0.62, W * 0.92, H * 0.07); for (let i = 0; i < 9; i++) { g.fillStyle = i === 4 ? '#ffd23a' : '#ffffff'; g.beginPath(); g.arc(W * (0.06 + i * 0.11), H * 0.655, H * 0.09, 0, 7); g.fill(); } teks(g, 'BERIKUTNYA: STASIUN ANDAI', W / 2, H * 0.3, H * 0.27, '#ffffff', W * 0.94); }, [s * 0.35, s > 0 ? Math.PI : 0, 0]); }
    // benches: moquette seats and backs, cream end boards, steel legs, poles; the grey ones at the ends are for priority
    BANGKU.forEach(([a, b, prioritas]) => { const m = (a + b) / 2, w = b - a, c = prioritas ? '#c98a2f' : '#2f74c4', n = Math.round(w / 0.46);
      r.kotak([m, 0.2, s * (hw - 0.26)], [w, 0.3, 0.4], '#8f979c'); for (let i = 0; i < n; i++) { const x = a + ((i + 0.5) * w) / n; r.bantal([x, 0.42, s * (hw - 0.27)], [w / n - 0.012, 0.13, 0.5], c, {b: jok, r: 0.05}); r.bantal([x, 0.72, s * (hw - 0.07)], [w / n - 0.012, 0.46, 0.12], c, {b: jok, r: 0.045, rot: [s * 0.1, 0, 0]}); }
      for (const x of [a - 0.03, b + 0.03]) { if (Math.abs(x) > X - 0.1) continue; r.bantal([x, 0.62, s * (hw - 0.27)], [0.05, 0.62, 0.52], '#d9b98a', {r: 0.02}); tabung(r, [x, 0.05, s * (hw - 0.54)], [x, 2.02, s * (hw - 0.54)], 0.017, '#d9dee0'); tabung(r, [x, 1.0, s * (hw - 0.54)], [x, 1.0, s * (hw - 0.02)], 0.014, '#d9dee0', 8); }
      // the rack: three pipes on brackets, with a few bags
      for (const k of [0.1, 0.22, 0.34]) tabung(r, [a, 1.84, s * (hw - k)], [b, 1.84, s * (hw - k)], 0.011, '#c9ced1', 7); for (const x of [a, m, b]) r.kotak([x, 1.83, s * (hw - 0.2)], [0.03, 0.03, 0.4], '#aab0b4'); if (!prioritas) for (let i = 0; i < 3; i++) if (rand(m * 7 + i + s) > 0.35) tasRak(r, a + 0.4 + (i * (w - 0.8)) / 2, 1.86, s * (hw - 0.2), Math.abs(Math.round(m * 3 + i * 5 + s)));
      if (prioritas) r.tulisan('prioritas', [m, 1.82, s * (hw - 0.012)], 0.5, 0.2, (g, W, H) => { g.fillStyle = '#c3202a'; g.fillRect(0, 0, W, H); teks(g, 'KURSI PRIORITAS', W / 2, H * 0.34, H * 0.27, '#fff', W * 0.92); teks(g, 'LANSIA • HAMIL • DISABILITAS', W / 2, H * 0.72, H * 0.16, '#ffe9b0', W * 0.92); }, [0, s > 0 ? Math.PI : 0, 0]);
      tabung(r, [a - 0.2, 1.93, s * (hw - 0.54)], [b + 0.2, 1.93, s * (hw - 0.54)], 0.014, '#d9dee0', 8); });
  }
  lengkungAtap(r, L, PROFIL_KRL, ['#f1efe7', '#e9e6dc', '#f6f4ee', '#f6f4ee', '#e9e6dc', '#f1efe7']); for (const x of [-X, X]) ujung(r, x, PROFIL_KRL, '#e9e6dc');
  for (const z of [-0.62, 0.62]) for (let x = -8.4; x < 9; x += 2.4) { r.kotak([x, 2.245, z], [2.2, 0.03, 0.16], '#ffffff', {b: 'lampu'}); } for (let x = -7.2; x < 8; x += 4.8) { r.kotak([x, 2.26, 0], [1.6, 0.03, 0.42], '#c4c8ca'); for (let i = 0; i < 9; i++) r.kotak([x - 0.7 + i * 0.175, 2.243, 0], [0.06, 0.012, 0.38], '#6f757a'); }
  for (let x = -6; x < 8; x += 4) for (const k of [-1, 1]) r.tulisan(`gantung${(x + 6) / 4}`, [x + k * 0.006, 2.02, 0], 0.62, 0.34, (g, W, H) => { const [a, b, t, u] = ([['#f2b91f', '#c3202a', 'JAGA JARAK', 'DARI TEPI PERON'], ['#1f8a5a', '#ffffff', 'JANGAN LUPA', 'BARANG BAWAAN'], ['#2f6fb5', '#ffe07a', 'DAHULUKAN', 'YANG TURUN'], ['#c8332c', '#ffffff', 'ANDAI KERETA', 'BISA BICARA?']])[((x + 6) / 4) % 4]; g.fillStyle = a; g.fillRect(0, 0, W, H); teks(g, t, W / 2, H * 0.36, H * 0.26, b, W * 0.9); teks(g, u, W / 2, H * 0.7, H * 0.18, b, W * 0.9); }, [0, (k * Math.PI) / 2, 0]);
};

// ------------------------------------------------------------------ the two long-distance coaches: pairs of seats either side of an aisle
export const JAUH = {L: 17.6, hw: 1.42};
const PROFIL_JAUH: [number, number][] = [[1.42, 2.0], [1.3, 2.2], [0.85, 2.36], [0, 2.42], [-0.85, 2.36], [-1.3, 2.2], [-1.42, 2.0]];
const badanJauh = (r: Rakit, o: {lantai: string; dinding: string; gorden: string; plafon: string; jendela: number[]; lebar: number}) => {
  const {L, hw} = JAUH, X = L / 2; lantai(r, L, hw * 2, o.lantai); r.kotak([0, 0.004, 0], [L, 0.008, 0.42], '#7d8790');
  for (const s of [-1, 1]) { tembok(r, s > 0 ? [X, hw] : [-X, -hw], s > 0 ? [-X, hw] : [X, -hw], 2.0, o.dinding, o.jendela.map((x) => { const m = s > 0 ? X - x : x + X; return [m - o.lebar / 2, m + o.lebar / 2, 0.86, 1.62] as Lubang; }));
    r.kotak([0, 0.8, s * (hw - 0.03)], [L, 0.05, 0.08], '#b9bfc3'); r.kotak([0, 0.14, s * (hw - 0.05)], [L, 0.22, 0.1], '#8f979c');
    for (const x of o.jendela) { for (const y of [0.86, 1.62]) r.kotak([x, y, s * (hw - 0.01)], [o.lebar + 0.08, 0.06, 0.07], '#c4c9cc'); for (const k of [-1, 1]) { r.kotak([x + (k * o.lebar) / 2, 1.24, s * (hw - 0.01)], [0.06, 0.8, 0.07], '#c4c9cc'); for (let i = 0; i < 4; i++) r.silinder([x + k * (o.lebar / 2 - 0.02 - i * 0.05), 1.25, s * (hw - 0.07 - (i % 2) * 0.025)], 0.034, 0.86, o.gorden, {n: 7}); } r.kotak([x, 1.7, s * (hw - 0.08)], [o.lebar + 0.1, 0.09, 0.09], o.gorden); } }
  lengkungAtap(r, L, PROFIL_JAUH, [o.plafon]); for (const x of [-X, X]) ujung(r, x, PROFIL_JAUH, o.dinding);
};
const nomor = (r: Rakit, id: string, t: string, p: V3, ry: number) => r.tulisan(`no${id}`, p, 0.2, 0.09, (g, W, H) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, W, H); teks(g, t, W / 2, H * 0.55, H * 0.7, '#1f3f6b', W * 0.9); }, [0, ry, 0]);
export const BARIS_EKO = [-7.2, -5.55, -3.9, -2.25, -0.6, 1.05, 2.7, 4.35, 6.0, 7.6];
// economy: upright benches back to back, red cushions under blue covers, open racks, a small table under each window
export const ekonomi = (r: Rakit) => {
  const {hw} = JAUH; badanJauh(r, {lantai: '#5f6b78', dinding: '#ecebe4', gorden: '#1f4fa8', plafon: '#f1f0ea', jendela: [-6.4, -3.1, 0.2, 3.5, 6.8], lebar: 1.3});
  BARIS_EKO.forEach((x, i) => { const h = i % 2 ? -1 : 1;  // facing pairs: even rows look forward
    for (const s of [-1, 1]) { const z = s * (hw - 0.6); for (const k of [-1, 1]) r.kotak([x, 0.19, z + k * 0.42], [0.36, 0.38, 0.05], '#4a5056'); r.bantal([x + h * 0.04, 0.43, z], [0.5, 0.13, 1.06], '#c9302b', {r: 0.05}); r.bantal([x - h * 0.24, 0.84, z], [0.13, 0.82, 1.06], '#2558b0', {r: 0.05, rot: [0, 0, h * 0.1]}); r.kotak([x - h * 0.245, 0.98, z], [0.142, 0.05, 1.07], '#f08a24', {rot: [0, 0, h * 0.1]}); r.bantal([x - h * 0.29, 1.27, z], [0.15, 0.13, 1.06], '#c9302b', {r: 0.05}); r.bantal([x, 0.62, z - s * 0.53], [0.4, 0.05, 0.05], '#3a3f45', {r: 0.02}); }
  });
  for (let i = 0; i + 1 < BARIS_EKO.length; i += 2) for (const s of [-1, 1]) { const x = (BARIS_EKO[i] + BARIS_EKO[i + 1]) / 2; r.kotak([x, 0.76, s * (hw - 0.2)], [0.3, 0.03, 0.34], '#d9d3c4'); r.kotak([x, 0.62, s * (hw - 0.05)], [0.04, 0.28, 0.06], '#8f979c'); r.kotak([x + 0.06, 0.65, s * (hw - 0.02)], [0.1, 0.07, 0.02], '#f4f4f0'); }
  for (const s of [-1, 1]) { for (const k of [0.06, 0.18, 0.3, 0.42]) tabung(r, [-8.6, 1.86 - k * 0.12, s * (hw - k)], [8.6, 1.86 - k * 0.12, s * (hw - k)], 0.013, '#c9ced1', 7); for (let x = -8.4; x < 8.6; x += 1.68) r.kotak([x, 1.8, s * (hw - 0.23)], [0.03, 0.04, 0.46], '#aab0b4', {rot: [s * 0.12, 0, 0]}); for (let i = 0; i < 15; i++) if (rand(i + s * 9) > 0.25) tasRak(r, -8 + i * 1.12, 1.86, s * (hw - 0.24), i + (s > 0 ? 20 : 0)); }
  for (let x = -7.6; x < 8; x += 2.2) r.kotak([x, 2.4, 0], [1.3, 0.04, 0.2], '#ffffff', {b: 'lampu'}); BARIS_EKO.forEach((x, i) => { for (const s of [-1, 1]) nomor(r, `${i}${s > 0 ? 'b' : 'a'}`, `${i + 1}${s > 0 ? 'C D' : 'A B'}`, [x, 1.73, s * (hw - 0.012)], s > 0 ? Math.PI : 0); });
};
export const BARIS_EKS = [-7.6, -6.5, -5.4, -4.3, -3.2, -2.1, -1.0, 0.1, 1.2, 2.3, 3.4, 4.5, 5.6, 6.7];
// executive: single reclining seats in twos, all looking forward, blue headcloths, closed lockers, screens, gold curtains
export const eksekutif = (r: Rakit) => {
  const {hw} = JAUH; badanJauh(r, {lantai: '#6a5f58', dinding: '#efe9da', gorden: '#c9a24a', plafon: '#f4f1e8', jendela: [-6.95, -4.75, -2.55, -0.35, 1.85, 4.05, 6.25], lebar: 1.36}); const jok = POLA.jok(r);
  BARIS_EKS.forEach((x) => { for (const s of [-1, 1]) for (const k of [0, 1]) { const z = s * (hw - 0.34 - k * 0.52);
    r.kotak([x, 0.17, z], [0.3, 0.3, 0.34], '#4a5056'); r.bantal([x + 0.04, 0.42, z], [0.5, 0.16, 0.46], '#6b4a52', {b: jok, r: 0.06}); r.bantal([x - 0.24, 0.86, z], [0.16, 0.86, 0.46], '#6b4a52', {b: jok, r: 0.07, rot: [0, 0, 0.2]}); r.bantal([x - 0.325, 1.17, z], [0.175, 0.3, 0.475], '#1f4fb0', {r: 0.06, rot: [0, 0, 0.2]}); r.kotak([x - 0.31, 0.72, z], [0.02, 0.32, 0.34], '#3a3f45', {rot: [0, 0, 0.2]}); r.kotak([x - 0.225, 0.62, z], [0.02, 0.02, 0.4], '#c9ced1', {rot: [0, 0, 0.2]}); }
    for (const s of [-1, 1]) for (const k of [-0.5, 0.5, 1.5]) { const z = s * (hw - 0.34 - k * 0.52); r.bantal([x + 0.0, 0.62, z], [0.44, 0.05, 0.055], '#d9dcdc', {r: 0.02}); r.kotak([x - 0.1, 0.45, z], [0.2, 0.3, 0.03], '#c4c9cc'); } });
  for (const s of [-1, 1]) { r.bidang([[-8.7, 1.8, s * (hw - 0.02)], [8.7, 1.8, s * (hw - 0.02)], [8.7, 1.84, s * (hw - 0.5)], [-8.7, 1.84, s * (hw - 0.5)]], '#e4dfd0', [0, 30, s * hw]); r.bidang([[-8.7, 1.84, s * (hw - 0.5)], [8.7, 1.84, s * (hw - 0.5)], [8.7, 2.2, s * (hw - 0.36)], [-8.7, 2.2, s * (hw - 0.36)]], '#f4f1e8', [0, 2, s * 30]); for (let x = -8.2; x < 8.7; x += 1.1) { r.kotak([x, 2.02, s * (hw - 0.44)], [0.012, 0.36, 0.02], '#b9b2a0', {rot: [s * 0.37, 0, 0]}); r.kotak([x + 0.55, 1.87, s * (hw - 0.505)], [0.16, 0.025, 0.02], '#c9a24a'); r.kotak([x + 0.3, 1.815, s * (hw - 0.3)], [0.12, 0.02, 0.06], '#fff4d0', {b: 'lampu'}); } r.kotak([0, 1.835, s * (hw - 0.52)], [17.2, 0.02, 0.02], '#f08a24'); }
  for (const z of [-0.3, 0.3]) r.kotak([0, 2.4, z], [17, 0.03, 0.12], '#ffffff', {b: 'lampu'}); for (const [x, ry] of [[8.7, -Math.PI / 2], [-1.5, -Math.PI / 2]] as const) { r.kotak([x, 2.14, 0], [0.08, 0.4, 0.68], '#1b1d20'); r.tulisan('tv', [x - 0.045, 2.14, 0], 0.62, 0.34, (g, W, H) => { const l = g.createLinearGradient(0, 0, 0, H); l.addColorStop(0, '#5fa8e0'); l.addColorStop(0.6, '#cfe6ee'); l.addColorStop(0.61, '#4f8a46'); l.addColorStop(1, '#2f6a34'); g.fillStyle = l; g.fillRect(0, 0, W, H); g.fillStyle = 'rgba(15,30,60,0.8)'; g.fillRect(0, H * 0.76, W, H * 0.24); teks(g, 'SELAMAT MENIKMATI PERJALANAN', W / 2, H * 0.885, H * 0.1, '#fff', W * 0.92); }, [0, ry, 0]); }
  BARIS_EKS.forEach((x, i) => { for (const s of [-1, 1]) nomor(r, `e${i}${s > 0 ? 'b' : 'a'}`, `${i + 1} ${s > 0 ? 'C D' : 'A B'}`, [x, 1.72, s * (hw - 0.03)], s > 0 ? Math.PI : 0); });
};
