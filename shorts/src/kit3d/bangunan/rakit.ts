import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {V3, rand} from '../core';

// How the houses and towers are put together: every piece goes into one merged geometry per material, its colour in the
// vertices, so a whole house is a handful of meshes and a kampung of a hundred is no more (instanced, index.tsx).
// Metres, y = 0 the ground, the front looks towards +z.
export type Bahan = 'dinding' | 'cat' | 'genteng' | 'seng' | 'papan' | 'kaca' | 'f_kaca' | 'f_beton' | 'f_strip' | 'f_apartemen' | 'f_gelap' | `t_${string}` | `p_${string}` | 'lampu';
// dinding: what each copy may paint its own colour; cat: any plain colour; f_*: facades, painted a few floors at a time;
// t_*: one painted sign (tulisan), p_*: a painted pattern that repeats (pola); lampu: shines
type G2 = CanvasRenderingContext2D;

export class Rakit {
  g = new Map<Bahan, THREE.BufferGeometry[]>();
  private M: THREE.Matrix4 | null = null;
  // everything f adds is placed at p, turned ry: furniture is written once, facing +z
  di(p: V3, ry: number, f: () => void) { const dulu = this.M, m = new THREE.Matrix4().makeRotationY(ry).setPosition(...p); this.M = dulu ? dulu.clone().multiply(m) : m; f(); this.M = dulu; return this; }
  tambah(b: Bahan, geo: THREE.BufferGeometry, c: string, m?: THREE.Matrix4) {
    const q = geo.index ? geo.toNonIndexed() : geo, n = q.attributes.position.count, w = new THREE.Color(c), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) col.set([w.r, w.g, w.b], i * 3);
    q.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (m) q.applyMatrix4(m);
    if (this.M) q.applyMatrix4(this.M);
    this.g.set(b, [...(this.g.get(b) ?? []), q]);
    return this;
  }
  // ubin: the size in metres of the material's painted tile (its picture follows the piece's own size)
  kotak(p: V3, s: V3, c: string, o: {b?: Bahan; rot?: V3; ubin?: [number, number]} = {}) {
    const g = new THREE.BoxGeometry(...s), uv = g.attributes.uv, [a, b] = o.ubin ?? [1, 1], d: [number, number][] = [[s[2], s[1]], [s[2], s[1]], [s[0], s[2]], [s[0], s[2]], [s[0], s[1]], [s[0], s[1]]];
    for (let i = 0; i < uv.count; i++) { const [x, y] = d[Math.floor(i / 4)]; uv.setXY(i, (uv.getX(i) * x) / a, (uv.getY(i) * y) / b); }
    return this.tambah(o.b ?? 'cat', g, c, new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]))), new THREE.Vector3(1, 1, 1)));
  }
  silinder(p: V3, r: number, l: number, c: string, o: {r2?: number; n?: number; rot?: V3; b?: Bahan} = {}) {
    return this.tambah(o.b ?? 'cat', new THREE.CylinderGeometry(o.r2 ?? r, r, l, o.n ?? 12), c, new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]))), new THREE.Vector3(1, 1, 1)));
  }
  bola(p: V3, s: V3, c: string) { return this.tambah('cat', new THREE.IcosahedronGeometry(1, 1), c, new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion(), new THREE.Vector3(...s))); }
  // a flat polygon (fan), facing away from `dalam`; its picture runs along the first edge
  bidang(P: V3[], c: string, dalam: V3, b: Bahan = 'cat', ubin: [number, number] = [1, 1], asal?: [number, number]) {
    const v = P.map((q) => new THREE.Vector3(...q)), u = v[1].clone().sub(v[0]).normalize();
    const n = new THREE.Vector3(); for (let i = 1; i + 1 < v.length && n.length() < 1e-6; i++) n.copy(v[i]).sub(v[0]).cross(v[i + 1].clone().sub(v[0]));
    n.normalize();
    const tengah = v.reduce((s, q) => s.add(q), new THREE.Vector3()).divideScalar(v.length), balik = n.dot(tengah.sub(new THREE.Vector3(...dalam))) < 0;
    const t = n.clone().cross(u), naik = Math.abs(t.y) > 0.01 && t.y < 0 ? -1 : 1, pos: number[] = [], uv: number[] = [], nor: number[] = [];
    const pasang = (q: THREE.Vector3) => { const d = q.clone().sub(v[0]); pos.push(q.x, q.y, q.z); uv.push((d.dot(u) + (asal?.[0] ?? 0)) / ubin[0], (d.dot(t) * naik + (asal?.[1] ?? 0)) / ubin[1]); const k = balik ? -1 : 1; nor.push(n.x * k, n.y * k, n.z * k); };
    for (let i = 1; i + 1 < v.length; i++) for (const q of balik ? [v[0], v[i + 1], v[i]] : [v[0], v[i], v[i + 1]]) pasang(q);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return this.tambah(b, g, c);
  }
  // walls round a floor plan (x, z), up to y1 or to a height that changes along the plan, and its top
  prisma(denah: [number, number][], y0: number, y1: number | ((x: number, z: number) => number), c: string, b: Bahan = 'cat', ubin: [number, number] = [1, 1], tutup = '#8f959a') {
    const Y = (q: [number, number]) => (typeof y1 === 'number' ? y1 : y1(...q)), cx = denah.reduce((s, q) => s + q[0], 0) / denah.length, cz = denah.reduce((s, q) => s + q[1], 0) / denah.length;
    let s = 0;
    denah.forEach((p, i) => { const q = denah[(i + 1) % denah.length]; this.bidang([[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], Y(q), q[1]], [p[0], Y(p), p[1]]], c, [cx, (y0 + Y(p)) / 2, cz], b, ubin, [s, y0]); s += Math.hypot(q[0] - p[0], q[1] - p[1]); });
    const ty = denah.reduce((a, q) => a + Y(q), 0) / denah.length;
    denah.forEach((p, i) => { const q = denah[(i + 1) % denah.length]; this.bidang([[cx, ty, cz], [p[0], Y(p), p[1]], [q[0], Y(q), q[1]]], tutup, [cx, y0 - 1000, cz]); if (y0 > 7) this.bidang([[cx, y0, cz], [p[0], y0, p[1]], [q[0], y0, q[1]]], tutup, [cx, y0 + 1000, cz]); });  // high up its underside shows
    return this;
  }
  // a roof slope all round between two rectangles: a hip (top d = 0), a step of a joglo, a pyramid
  limas(p: V3, [w, d]: [number, number], [w2, d2]: [number, number], h: number, c: string, b: Bahan = 'genteng') {
    const [x, y, z] = p, A: V3[] = [[x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2]], B: V3[] = [[x - w2 / 2, y + h, z + d2 / 2], [x + w2 / 2, y + h, z + d2 / 2], [x + w2 / 2, y + h, z - d2 / 2], [x - w2 / 2, y + h, z - d2 / 2]];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.bidang([A[i], A[j], B[j], B[i]], c, [x, y - 50, z], b); }
    return this;
  }
  // a gable roof, its ridge along z (the gable to the street) or along x; the gable walls, bargeboards and a ridge cap
  pelana(p: V3, w: number, d: number, h: number, c: string, o: {b?: Bahan; muka?: 'x' | 'z'; tebeng?: string; lis?: string; bt?: Bahan; teras?: number; bubung?: string} = {}) {
    const [x, y, z] = p, z1 = z + d / 2, z0 = z - d / 2, q = (a: number, yy: number, bb: number): V3 => (o.muka === 'x' ? [x + bb - z, yy, z - a] : [x + a, yy, bb]), t = o.teras ?? 0.45;
    for (const s of [-1, 1]) this.bidang([q((s * w) / 2, y, z1), q((s * w) / 2, y, z0), q(0, y + h, z0), q(0, y + h, z1)], c, [x, y - 50, z], o.b ?? 'genteng');
    const w1 = w - 2 * t, y1 = y + (h * 2 * t) / w;
    for (const [zz, s] of [[z1 - t, 1], [z0 + t, -1]]) this.bidang([q(-w1 / 2, y - 0.1, zz), q(w1 / 2, y - 0.1, zz), q(w1 / 2, y1 - 0.02, zz), q(0, y + h - 0.02, zz), q(-w1 / 2, y1 - 0.02, zz)], o.tebeng ?? '#e9e2d2', q(0, y + h / 3, zz - s), o.bt ?? 'cat');
    const L = Math.hypot(w / 2, h), a = Math.atan2(h, w / 2);
    for (const zz of [z1, z0]) for (const s of [-1, 1]) { const m = q((s * w) / 4, y + h / 2 - 0.05, zz); this.kotak(m, o.muka === 'x' ? [0.04, 0.16, L] : [L, 0.16, 0.04], o.lis ?? '#6b4a2c', {rot: o.muka === 'x' ? [-s * a, 0, 0] : [0, 0, -s * a]}); }
    return this.kotak(q(0, y + h + 0.02, z), o.muka === 'x' ? [d + 0.04, 0.12, 0.2] : [0.2, 0.12, d + 0.04], o.bubung ?? '#8a3d26');
  }
  // a soft block: cushions, mattresses, bags
  bantal(p: V3, s: V3, c: string, o: {b?: Bahan; rot?: V3; r?: number} = {}) { return this.tambah(o.b ?? 'cat', new RoundedBoxGeometry(...s, 2, o.r ?? Math.min(...s) * 0.35), c, new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(o.rot ?? [0, 0, 0]))), new THREE.Vector3(1, 1, 1))); }
  // names a repeating pattern, to be used as b: `p_<id>` with ubin its size in metres
  pola(id: string, lukis: (g: G2, W: number, H: number) => void, px = 256): Bahan { TULISAN.set(id, () => tekstur(px, px, (g) => lukis(g, px, px))); return `p_${id}`; }
  // a painted board looking towards +z before `rot`; id names it, the same id is the same painting
  tulisan(id: string, p: V3, w: number, h: number, lukis: (g: G2, W: number, H: number) => void, rot: V3 = [0, 0, 0]) {
    TULISAN.set(id, () => { const W = Math.round(Math.min(1024, w * 220)), H = Math.round((W * h) / w); return tekstur(W, H, (g) => lukis(g, W, H)); });
    return this.tambah(`t_${id}`, new THREE.PlaneGeometry(w, h), '#ffffff', new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));
  }
  hasil() { return [...this.g].map(([bahan, g]) => ({bahan, geo: mergeGeometries(g)!})); }
}

// ------------------------------------------------------------------ materials
const tekstur = (w: number, h: number, f: (g: G2) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
};
const abu = (v: number) => `rgb(${v},${v},${v})`;
// facades: 4 bays by 4 floors on 512 px. langit: a glass pane with a soft reflection, some with a lamp or a blind behind
const kacaPane = (g: G2, x: number, y: number, w: number, h: number, a: string, b: string, k: number) => {
  const l = g.createLinearGradient(x, y, x + w * 0.4, y + h); l.addColorStop(0, a); l.addColorStop(1, b); g.fillStyle = l; g.fillRect(x, y, w, h);
  const v = rand(k); if (v > 0.9) { g.fillStyle = 'rgba(255,236,190,0.2)'; g.fillRect(x, y, w, h); } else if (v > 0.62) { g.fillStyle = 'rgba(235,240,240,0.28)'; g.fillRect(x, y, w, h * (0.25 + rand(k + 1) * 0.5)); } else if (v < 0.2) { g.fillStyle = 'rgba(255,255,255,0.16)'; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + w * 0.6, y); g.lineTo(x + w, y); g.lineTo(x + w * 0.4, y + h); g.fill(); }
};
const petak = (f: (g: G2, x: number, y: number, k: number) => void) => (g: G2) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) f(g, x * 128, y * 128, x * 13 + y * 37); };
const LUKIS: Partial<Record<Bahan, () => THREE.Texture>> = {
  genteng: () => tekstur(256, 256, (g) => { g.fillStyle = abu(120); g.fillRect(0, 0, 256, 256); for (let y = 0; y < 5; y++) for (let x = -1; x < 6; x++) { const X = x * 51.2 + (y % 2) * 25.6, Y = y * 51.2, v = 205 + rand(((x + 5) % 5) * 7 + y * 11) * 50, l = g.createLinearGradient(X, 0, X + 50, 0); l.addColorStop(0, abu(v * 0.62)); l.addColorStop(0.4, abu(v)); l.addColorStop(1, abu(v * 0.72)); g.fillStyle = l; g.fillRect(X + 1, Y, 49, 45); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(X, Y + 45, 52, 6); } }),
  seng: () => tekstur(256, 64, (g) => { for (let x = 0; x < 256; x++) { g.fillStyle = abu(196 + 50 * Math.sin((x / 32) * Math.PI * 2)); g.fillRect(x, 0, 1, 64); } for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(130,75,40,${rand(i) * 0.22})`; g.fillRect(rand(i + 3) * 256, rand(i + 9) * 64, 6 + rand(i + 5) * 26, 5 + rand(i) * 14); } }),
  papan: () => tekstur(256, 256, (g) => { for (let i = 0; i < 6; i++) { const v = 196 + rand(i) * 50; g.fillStyle = abu(v); g.fillRect(i * 42.7, 0, 42.7, 256); g.strokeStyle = 'rgba(0,0,0,0.1)'; for (let k = 0; k < 4; k++) { const x = i * 42.7 + 6 + rand(i * 5 + k) * 30; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 5, 80, x - 5, 170, x, 256); g.stroke(); } g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(i * 42.7, 0, 2.5, 256); } }),
  f_kaca: () => tekstur(512, 512, petak((g, x, y, k) => { g.fillStyle = abu(150); g.fillRect(x, y, 128, 128); for (const i of [0, 1]) kacaPane(g, x + 3 + i * 64, y + 4, 58, 92, '#ffffff', abu(168), k + i * 5); g.fillStyle = abu(128); g.fillRect(x + 2, y + 98, 124, 27); })),
  f_beton: () => tekstur(512, 512, petak((g, x, y, k) => { g.fillStyle = abu(236); g.fillRect(x, y, 128, 128); g.fillStyle = abu(190); g.fillRect(x, y + 122, 128, 6); g.fillRect(x + 122, y, 6, 128); kacaPane(g, x + 22, y + 24, 82, 74, '#8fb0c4', '#3f5a70', k); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 22, y + 24, 82, 8); })),
  f_strip: () => tekstur(512, 512, petak((g, x, y, k) => { g.fillStyle = abu(232); g.fillRect(x, y, 128, 128); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y + 58, 128, 6); for (const i of [0, 1, 2]) kacaPane(g, x + i * 42.7 + 1, y + 64, 40.7, 60, '#7f98a8', '#2f3f4c', k + i * 3); })),
  f_apartemen: () => tekstur(512, 512, petak((g, x, y, k) => {
    g.fillStyle = abu(238); g.fillRect(x, y, 128, 128); g.fillStyle = abu(198); g.fillRect(x, y + 122, 128, 6);
    kacaPane(g, x + 10, y + 22, 40, 62, '#9db8c8', '#4a6376', k); g.fillStyle = '#2f3b45'; g.fillRect(x + 62, y + 14, 58, 104); kacaPane(g, x + 66, y + 18, 24, 98, '#8fa9b8', '#3d5262', k + 4);
    g.fillStyle = abu(214); g.fillRect(x + 58, y + 78, 66, 42); g.fillStyle = abu(178); for (let i = 0; i < 8; i++) g.fillRect(x + 61 + i * 8, y + 82, 3, 36);  // the balcony, laundry over its rail, the outdoor unit
    if (rand(k + 7) > 0.45) for (let i = 0; i < 3; i++) { g.fillStyle = ['#c8433a', '#3f76b5', '#e8c34a', '#4a9a5d', '#efe9da'][Math.floor(rand(k + i * 3) * 5)]; g.fillRect(x + 64 + i * 19, y + 66, 14, 24 + rand(k + i) * 10); }
    g.fillStyle = abu(246); g.fillRect(x + 14, y + 94, 32, 21); g.strokeStyle = abu(150); g.lineWidth = 2; g.beginPath(); g.arc(x + 26, y + 104, 8, 0, 7); g.stroke();
  })),
  f_gelap: () => tekstur(512, 512, petak((g, x, y, k) => { for (let i = 0; i < 2; i++) { kacaPane(g, x, y + i * 64, 128, 50, '#6d7f8c', '#29343d', k + i * 9); g.fillStyle = '#aab3b8'; g.fillRect(x, y + i * 64 + 50, 128, 6); g.fillStyle = '#1a2026'; g.fillRect(x, y + i * 64 + 56, 128, 8); } g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 126, y, 2, 128); })),
};
const TULISAN = new Map<string, () => THREE.Texture>();
export const teks = (g: G2, s: string, x: number, y: number, tinggi: number, c: string, maks?: number) => { g.font = `bold ${tinggi}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y, maks); };
const BAHAN: Partial<Record<Bahan, THREE.Material>> = {};
export const bahan = (b: Bahan): THREE.Material => (BAHAN[b] ??= (() => {
  if (b === 'lampu') return new THREE.MeshBasicMaterial({vertexColors: true, toneMapped: false});
  if (b.startsWith('p_')) return new THREE.MeshStandardMaterial({vertexColors: true, map: TULISAN.get(b.slice(2))!(), roughness: 0.85});
  if (b.startsWith('t_')) return new THREE.MeshStandardMaterial({map: TULISAN.get(b.slice(2))!(), roughness: 0.6});
  const map = LUKIS[b]?.();
  if (b === 'kaca') return new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.15, metalness: 0.35});
  if (b[0] === 'f') return new THREE.MeshStandardMaterial({vertexColors: true, map, roughness: b === 'f_beton' || b === 'f_apartemen' ? 0.7 : 0.3, metalness: b === 'f_kaca' || b === 'f_gelap' ? 0.25 : 0.05});
  return new THREE.MeshStandardMaterial({vertexColors: true, map, roughness: b === 'seng' ? 0.55 : 0.88, metalness: b === 'seng' ? 0.35 : 0, side: b === 'genteng' || b === 'seng' ? THREE.DoubleSide : THREE.FrontSide});
})());
