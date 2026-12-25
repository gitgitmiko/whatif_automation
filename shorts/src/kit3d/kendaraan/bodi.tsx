import {useMemo} from 'react';
import * as THREE from 'three';
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Mat, V3} from '../core';
import {Kuas} from '../kereta/badan';

// What the road vehicles are made of. Metres; the front looks towards +x, y = 0 is the road, x = 0 the middle, so the
// left side (the kerb side in Indonesia) is -z and the driver sits on +z.

const TAU = Math.PI * 2;
export type Potong = [x: number, y0: number, yb: number, y1: number, hw: number, ht: number];
// a car's cross-section: x, floor, belt line, top (bonnet or roof), half width at the belt, half width at the top

// monotone cubic through the rows, so a panel never bulges past the numbers given
const halus = (rows: Potong[], per: number): Potong[] => {
  const n = rows.length, out: Potong[] = [], m: number[][] = rows.map(() => []);
  for (let c = 1; c < 6; c++) {
    const d = rows.slice(1).map((r, i) => (r[c] - rows[i][c]) / (r[0] - rows[i][0]));
    for (let i = 0; i < n; i++) m[i][c] = i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]);
  }
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < per; k++) {
    const t = k / per, h = rows[i + 1][0] - rows[i][0], a = 2 * t ** 3 - 3 * t * t + 1, b = t ** 3 - 2 * t * t + t, e = -2 * t ** 3 + 3 * t * t, f = t ** 3 - t * t;
    out.push([rows[i][0] + h * t, ...[1, 2, 3, 4, 5].map((c) => a * rows[i][c] + b * h * m[i][c] + e * rows[i + 1][c] + f * h * m[i + 1][c])] as Potong);
  }
  return [...out, rows[n - 1]];
};
const cincin = ([x, y0, yb, y1, hw, ht]: Potong, r: number): V3[] => {
  const h = y1 - yb, q = Math.min(r, h * 0.75, ht * 0.6), s: [number, number][] = [[hw * 0.86, y0], [hw * 0.965, y0 + 0.07], [hw, y0 + (yb - y0) * 0.6], [hw * 0.985, yb]];
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI / 2; s.push([ht - q + Math.cos(a) * q, y1 - q + Math.sin(a) * q]); }
  return [...s.map(([z, y]) => [x, y, z] as V3), ...s.reverse().map(([z, y]) => [x, y, -z] as V3)];
};

export type Cat = {
  sisi: (k: Kuas, kiri: boolean) => void; depan: (k: Kuas) => void; belakang: (k: Kuas) => void;
};
const SISI = ['kanan', 'kiri', 'depan', 'belakang'] as const;
const cache = new Map<string, {geo: THREE.BufferGeometry; tex: {map: THREE.Texture; nyala: THREE.Texture}[]}>();

const buat = (rows: Potong[], cat: Cat, r: number, muka: number, per: number) => {
  const S = halus(rows, per), R = S.map((s) => cincin(s, r)), n = R[0].length, xs = rows.map((q) => q[0]), x0 = Math.min(...xs) - 0.01, x1 = Math.max(...xs) + 0.01;
  const Y1 = Math.max(...rows.map((q) => q[3])) + 0.04, Y0 = 0.08, W = Math.max(...rows.map((q) => q[4])) + 0.03;
  const mid = new THREE.Vector3((x0 + x1) / 2, Y1 * 0.45, 0), bin: Record<string, V3[][]> = {kanan: [], kiri: [], depan: [], belakang: []}, v = (p: V3) => new THREE.Vector3(...p);
  const tri = (a: V3, b: V3, c: V3, batas = muka) => {
    const N = v(b).sub(v(a)).cross(v(c).sub(v(a))); if (N.length() < 1e-10) return; N.normalize();
    const g = v(a).add(v(b)).add(v(c)).divideScalar(3), out = N.dot(g.clone().sub(mid)) >= 0, nx = out ? N.x : -N.x;
    bin[nx > batas ? 'depan' : nx < -batas ? 'belakang' : g.z >= 0 ? 'kanan' : 'kiri'].push(out ? [a, b, c] : [a, c, b]);
  };
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < n; j++) {
    // the pillars beside a windscreen belong to the side view as whole strips, so the glass ends in a clean line
    const k = (j + 1) % n, s = Math.min(j, n - 2 - j), kaca = Math.max(S[i][3] - S[i][2], S[i + 1][3] - S[i + 1][2]) > 0.13, q = kaca && s >= 3 && s <= 8 ? 0.86 : muka; tri(R[i][j], R[i][k], R[i + 1][j], q); tri(R[i][k], R[i + 1][k], R[i + 1][j], q);
  }
  for (const q of [R[0], R[R.length - 1]]) for (let j = 1; j + 1 < n; j++) tri(q[0], q[j], q[j + 1]);
  const geo = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [];
  SISI.forEach((s, i) => {
    const st = pos.length / 3;
    for (const t of bin[s]) for (const p of t) { pos.push(...p); uv.push(s === 'depan' ? 0.5 - p[2] / (2 * W) : s === 'belakang' ? 0.5 + p[2] / (2 * W) : (p[0] - x0) / (x1 - x0), (p[1] - Y0) / (Y1 - Y0)); }
    geo.addGroup(st, pos.length / 3 - st, i);
  });
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const kain = (a: number, b: number, f: (k: Kuas) => void, balik: boolean) => {
    const w = b - a, px = w > 3 ? 1024 : 512, py = 512;
    const satu = (g0: (g: CanvasRenderingContext2D) => void, bagi = 1) => { const c = document.createElement('canvas'), qx = px / bagi, qy = py / bagi; c.width = qx; c.height = qy; const g = c.getContext('2d')!; g.setTransform(qx / w, 0, 0, -qy / (Y1 - Y0), (-a * qx) / w, (Y1 * qy) / (Y1 - Y0)); g0(g); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
    let k!: Kuas; const map = satu((g) => { k = new Kuas(g, a, b, balik); f(k); });
    const nyala = satu((g) => { g.fillStyle = '#000'; g.fillRect(a - 1, 0, w + 2, 9); g.fillStyle = '#fff2cc'; k.kaca_.filter((q) => q[4] < 0).forEach(([x, y, l, t]) => { g.beginPath(); g.roundRect(x, y, l, t, Math.min(l, t) * 0.3); g.fill(); }); }, 4);  // the glow is soft: a quarter of the size, a sixteenth of the memory
    return {map, nyala};
  };
  return {geo: toCreasedNormals(geo, 0.5), tex: [kain(x0, x1, (k) => cat.sisi(k, false), false), kain(x0, x1, (k) => cat.sisi(k, true), true), kain(-W, W, cat.depan, false), kain(-W, W, cat.belakang, false)]};
};
// a painted, lofted body. id names it in the cache: the same id must always be the same shape and paint.
export const Bodi: React.FC<{id: string; rows: Potong[]; cat: Cat; r?: number; muka?: number; per?: number; lit?: boolean; m?: number; kasar?: number}> = ({id, rows, cat, r = 0.16, muka = 0.42, per = 4, lit = false, m = 0.12, kasar = 0.3}) => {
  const {geo, tex} = useMemo(() => { if (!cache.has(id)) cache.set(id, buat(rows, cat, r, muka, per)); return cache.get(id)!; }, [id]);  // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={geo} castShadow receiveShadow>{tex.map((t, i) => <meshStandardMaterial key={i} attach={`material-${i}`} map={t.map} emissiveMap={t.nyala} emissive="#fff" emissiveIntensity={lit ? 2.2 : 0.12} metalness={m} roughness={kasar} />)}</mesh>;
};
// a head lamp painted on a body, remembered so that it can shine
export const lampu = (k: Kuas, x: number, y: number, w: number, h: number, c = '#f4f7f8') => { k.kotak(x, y, w, h, c, Math.min(w, h) * 0.3); k.kotak(x + w * 0.2, y + h * 0.25, w * 0.35, h * 0.5, '#cfd8dd', Math.min(w, h) * 0.2); k.kaca_.push([x, y, w, h, -1]); };
export const pelat = (k: Kuas, s: string, x: number, y: number, umum = false, w = 0.4) => { k.kotak(x - w / 2, y - w * 0.16, w, w * 0.32, umum ? '#f2c61f' : '#f5f5f2', 0.012); k.garis(x - w / 2, y - w * 0.16, w, w * 0.32, '#111', 0.008, 0.012); k.teks(s, x, y, w * 0.128, '#111'); };

// ------------------------------------------------------------------ flat panels bent out of a side view: motorcycles, canopies, animals
export const Panel: React.FC<{p: [number, number][]; w: number; c?: string; m?: number; kasar?: number; tumpul?: number; lurus?: boolean; z?: number; e?: string; mat?: React.ReactNode}> = ({p, w, c = '#222', m = 0.1, kasar = 0.4, tumpul = 0.02, lurus = false, z = 0, mat}) => {
  const id = JSON.stringify(p) + w + tumpul + lurus;
  const geo = useMemo(() => {
    const v = p.map(([x, y]) => new THREE.Vector2(x, y)), s = new THREE.Shape(lurus ? v : new THREE.SplineCurve([...v, v[0]]).getPoints(p.length * 7).slice(0, -1));
    const g = new THREE.ExtrudeGeometry(s, {depth: Math.max(w - 2 * tumpul, 0.002), bevelEnabled: tumpul > 0, bevelSize: tumpul * 0.8, bevelOffset: -tumpul * 0.8, bevelThickness: tumpul, bevelSegments: 4, curveSegments: 8});
    g.translate(0, 0, -Math.max(w - 2 * tumpul, 0.002) / 2); return toCreasedNormals(g, 0.7);
  }, [id]);  // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={geo} position={[0, 0, z]} castShadow receiveShadow>{mat ?? <Mat c={c} m={m} r={kasar} />}</mesh>;
};
// a straight tube between two points, a bent one through several
export const Pipa: React.FC<{a: V3; b: V3; r?: number; c?: string; m?: number}> = ({a, b, r = 0.014, c = '#222', m = 0.4}) => {
  const {q, p, l} = useMemo(() => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); return {l: d.length(), p: A.add(B).multiplyScalar(0.5), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())}; }, [...a, ...b]);  // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh position={p} quaternion={q} castShadow><cylinderGeometry args={[r, r, l, 12]} /><Mat c={c} m={m} r={0.4} /></mesh>;
};
export const Selang: React.FC<{p: V3[]; r?: number; c?: string; m?: number}> = ({p, r = 0.014, c = '#222', m = 0.4}) => {
  const id = JSON.stringify(p), geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), p.length * 8, r, 10), [id, r]);  // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={geo} castShadow><Mat c={c} m={m} r={0.4} /></mesh>;
};
export const Silinder: React.FC<{p: V3; r: number; l: number; r2?: number; sumbu?: 'x' | 'y' | 'z'; c: string; m?: number; kasar?: number; n?: number}> = ({p, r, l, r2 = r, sumbu = 'y', c, m = 0.2, kasar = 0.5, n = 24}) => (
  <mesh position={p} rotation={sumbu === 'z' ? [Math.PI / 2, 0, 0] : sumbu === 'x' ? [0, 0, -Math.PI / 2] : [0, 0, 0]} castShadow><cylinderGeometry args={[r2, r, l, n]} /><Mat c={c} m={m} r={kasar} /></mesh>
);
export const Bola: React.FC<{p: V3; s: V3 | number; c: string; m?: number; kasar?: number}> = ({p, s, c, m = 0, kasar = 0.6}) => <mesh position={p} scale={s} castShadow><sphereGeometry args={[1, 18, 14]} /><Mat c={c} m={m} r={kasar} /></mesh>;

// ------------------------------------------------------------------ wheels
export type Velg = 'racing' | 'dop' | 'kaleng' | 'truk' | 'motor';
const velg_ = new Map<string, THREE.Texture>();
const teksVelg = (v: Velg) => {
  if (!velg_.has(v)) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; g.translate(128, 128);
    const bulat = (r: number, w: string) => { g.fillStyle = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); };
    const jari = (n: number, r0: number, r1: number, w0: number, w1: number, w: string) => { g.fillStyle = w; for (let i = 0; i < n; i++) { g.save(); g.rotate((i * TAU) / n); g.beginPath(); g.moveTo(-w0, -r0); g.lineTo(-w1, -r1); g.lineTo(w1, -r1); g.lineTo(w0, -r0); g.fill(); g.restore(); } };
    const lubang = (n: number, d: number, r: number, w: string) => { for (let i = 0; i < n; i++) { const a = (i * TAU) / n; g.fillStyle = w; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, TAU); g.fill(); } };
    if (v === 'racing') { bulat(128, '#c9cdd1'); bulat(114, '#23262a'); jari(10, 20, 118, 9, 13, '#d5d9dc'); bulat(32, '#c3c7cb'); bulat(15, '#8b9096'); }
    else if (v === 'dop') { bulat(128, '#c4c8cc'); bulat(117, '#d9dcdf'); jari(8, 52, 106, 5, 16, '#4a4e54'); bulat(40, '#cdd1d4'); bulat(16, '#9ba0a6'); }
    else if (v === 'kaleng') { bulat(128, '#b9bdc0'); bulat(112, '#8f9499'); bulat(92, '#c6cacc'); lubang(12, 76, 11, '#2a2d31'); bulat(44, '#a3a8ac'); lubang(5, 27, 6, '#4d5157'); bulat(13, '#7a7f85'); }
    else if (v === 'truk') { bulat(128, '#7f848a'); bulat(108, '#9ba0a5'); lubang(6, 78, 17, '#25282c'); bulat(50, '#777c82'); lubang(6, 36, 8, '#3c4045'); bulat(22, '#5c6167'); }
    else { bulat(128, '#1d2024'); bulat(112, '#0d0f11'); jari(5, 14, 118, 11, 9, '#33373d'); jari(5, 18, 116, 3, 3, '#555a61'); bulat(34, '#3a3e44'); bulat(12, '#8b9096'); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; velg_.set(v, t);
  }
  return velg_.get(v)!;
};
// spin: metres rolled. The rim shows on both faces; dalam sinks it into the tyre
export const Roda: React.FC<{x: number; z?: number; r: number; w?: number; jarak: number; velg?: Velg; isi?: number}> = ({x, z = 0, r, w = 0.18, jarak, velg = 'dop', isi = 0.66}) => {
  const ban = useMemo(() => new THREE.LatheGeometry([[r * isi, -w / 2 + 0.012], [r * (isi + 0.05), -w / 2], [r * 0.93, -w / 2], [r, -w * 0.32], [r, w * 0.32], [r * 0.93, w / 2], [r * (isi + 0.05), w / 2], [r * isi, w / 2 - 0.012]].map(([a, b]) => new THREE.Vector2(a, b)), 36), [r, w, isi]);
  return (
    <group position={[x, r, z]} rotation={[0, 0, -jarak / r]}>
      <mesh geometry={ban} rotation={[Math.PI / 2, 0, 0]} castShadow><meshStandardMaterial color="#1b1c1e" roughness={0.9} side={THREE.DoubleSide} /></mesh>
      {[1, -1].map((s) => <mesh key={s} position={[0, 0, s * (w / 2 - 0.018)]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}><circleGeometry args={[r * isi * 1.02, 32]} /><meshStandardMaterial map={teksVelg(velg)} metalness={0.25} roughness={0.4} transparent={velg === 'motor'} /></mesh>)}
    </group>
  );
};
// a spoked wheel: bicycles, handcarts, carriages
export const RodaJari: React.FC<{x: number; z?: number; r: number; jarak: number; c?: string; n?: number; tebal?: number; ban?: string; kayu?: boolean}> = ({x, z = 0, r, jarak, c = '#b9bec3', n = 16, tebal = 0.018, ban = '#1b1c1e', kayu = false}) => (
  <group position={[x, r, z]} rotation={[0, 0, -jarak / r]}>
    <mesh castShadow><torusGeometry args={[r - tebal, tebal, 10, 44]} /><Mat c={ban} r={0.9} /></mesh>
    <mesh><torusGeometry args={[r - tebal * 2.2, tebal * (kayu ? 1.1 : 0.45), 8, 44]} /><Mat c={c} m={kayu ? 0 : 0.5} r={0.5} /></mesh>
    {Array.from({length: n / 2}, (_, i) => <mesh key={i} rotation={[0, 0, (i * TAU) / n]}><boxGeometry args={[(r - tebal * 2) * 2, kayu ? 0.034 : 0.006, kayu ? 0.034 : 0.006]} /><Mat c={c} m={kayu ? 0 : 0.5} r={0.5} /></mesh>)}
    <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[kayu ? 0.075 : 0.022, kayu ? 0.075 : 0.022, kayu ? 0.16 : 0.09, 18]} /><Mat c={c} m={kayu ? 0 : 0.5} r={0.5} /></mesh>
  </group>
);
// the lip of a wheel arch
export const Lengkung: React.FC<{x: number; z: number; r: number; c: string; t?: number}> = ({x, z, r, c, t = 0.02}) => <mesh position={[x, r * 0.88, z]} castShadow><torusGeometry args={[r * 1.17, t, 8, 28, Math.PI]} /><Mat c={c} r={0.45} m={0.1} /></mesh>;
export const Spion: React.FC<{p: V3; c: string; besar?: number}> = ({p: [x, y, z], c, besar = 1}) => <>{[1, -1].map((s) => <group key={s} position={[x, y, s * z]}><Bola p={[0, 0.02, s * 0.075 * besar]} s={[0.055 * besar, 0.062 * besar, 0.09 * besar]} c={c} m={0.1} kasar={0.35} /><mesh position={[-0.045 * besar, 0.02, s * 0.075 * besar]} rotation={[0, -Math.PI / 2, 0]} scale={[1.5, 1, 1]}><circleGeometry args={[0.045 * besar, 18]} /><Mat c="#8fa3b0" m={0.6} r={0.15} /></mesh></group>)}</>;
