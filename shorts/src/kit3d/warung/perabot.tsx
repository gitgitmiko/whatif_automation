import {useMemo} from 'react';
import * as THREE from 'three';
import {Box, Many, Mat, V3, rand} from '../core';
import {Bola, Pipa, Silinder} from '../kendaraan/bodi';

// What an Indonesian warung is furnished with: painted signs and shelves, corrugated and tarpaulin roofs, benches, jars,
// sachets, water gallons, dishes. Metres, y = 0 the ground, the front looks towards +z. Textures and shapes are cached by
// name, so a street of warung shares them.

type G2 = CanvasRenderingContext2D;
const TEX = new Map<string, THREE.Texture>(), GEO = new Map<string, THREE.BufferGeometry>();
const gambar = (k: string, w: number, h: number, px: number, f: (g: G2, W: number, H: number) => void) => {
  let t = TEX.get(k);
  if (!t) {
    const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px);
    f(c.getContext('2d')!, c.width, c.height);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; TEX.set(k, t);
  }
  return t;
};
const bentuk = (k: string, f: () => THREE.BufferGeometry) => { let g = GEO.get(k); if (!g) GEO.set(k, g = f()); return g; };

// a painted sheet, readable from +z. id names the painting in the cache. e: how much it glows (a lit interior)
export const Lembar: React.FC<{id: string; w: number; h: number; p: V3; rot?: V3; px?: number; e?: number; tembus?: boolean; lukis: (g: G2, W: number, H: number) => void}> = ({id, w, h, p, rot, px = 220, e = 0, tembus, lukis}) => {
  const map = gambar(id, w, h, px, lukis);
  return (
    <mesh position={p} rotation={rot} castShadow={!tembus} receiveShadow>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={map} alphaTest={tembus ? 0.5 : 0} side={THREE.DoubleSide} roughness={0.75} emissive={e ? '#ffffff' : '#000'} emissiveMap={e ? map : null} emissiveIntensity={e} />
    </mesh>
  );
};
export const tulis = (g: G2, s: string, x: number, y: number, size: number, c: string, o: {tepi?: string; font?: string; maks?: number; rata?: CanvasTextAlign} = {}) => {
  g.font = `${o.font ?? 'bold'} ${size}px sans-serif`; g.textAlign = o.rata ?? 'center'; g.textBaseline = 'middle';
  if (o.tepi) { g.strokeStyle = o.tepi; g.lineWidth = size * 0.16; g.lineJoin = 'round'; g.strokeText(s, x, y, o.maks); }
  g.fillStyle = c; g.fillText(s, x, y, o.maks);
};
// a printed banner on two eyelets a side, a little slack. baris: text, height (of the banner's), colour
export type Baris = [teks: string, tinggi: number, warna: string, tepi?: string];
export const Spanduk: React.FC<{id: string; w: number; h: number; p: V3; rot?: V3; dasar: string; dasar2?: string; lit?: boolean; baris: Baris[]; hias?: (g: G2, W: number, H: number) => void}> = ({id, w, h, p, rot, dasar, dasar2, lit, baris, hias}) => {
  const map = gambar(`${id}|${baris.map((b) => b[0]).join('|')}`, w, h, Math.min(260, 1400 / w), (g, W, H) => {
    const l = g.createLinearGradient(0, 0, W, H); l.addColorStop(0, dasar); l.addColorStop(1, dasar2 ?? dasar); g.fillStyle = l; g.fillRect(0, 0, W, H);
    hias?.(g, W, H);
    let y = H * (1 - baris.reduce((s, b) => s + b[1], 0)) / 2;
    for (const [t, k, c, tepi] of baris) { tulis(g, t, W / 2, y + (k * H) / 2, k * H * 0.82, c, {tepi, maks: W * 0.9}); y += k * H; }
  });
  return (
  <group position={p} rotation={rot}>
    <mesh geometry={bentuk(`spanduk${w}x${h}`, () => {
      const g = new THREE.PlaneGeometry(w, h, 24, 6), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) { const x = q.getX(i) / w, y = q.getY(i) / h; q.setZ(i, 0.018 * Math.sin(x * 21 + y * 4) + 0.03 * Math.sin(x * 7)); q.setY(i, q.getY(i) - 0.03 * (1 - 4 * x * x)); }
      g.computeVertexNormals(); return g;
    })} castShadow>
      <meshStandardMaterial side={THREE.DoubleSide} roughness={0.55} map={map} emissive={lit ? '#ffffff' : '#000'} emissiveMap={lit ? map : null} emissiveIntensity={lit ? 0.45 : 0} />
    </mesh>
    {[-1, 1].map((s) => <Pipa key={s} a={[s * w / 2, h / 2 - 0.04, 0]} b={[s * (w / 2 + 0.12), h / 2 + 0.1, -0.05]} r={0.006} c="#e8e4d8" m={0} />)}
  </group>
  );
};

// ------------------------------------------------------------------ roofs and walls
// a corrugated sheet, lying in x-z with its waves along x; lengkung: how high its middle arches
export const Seng: React.FC<{w: number; d: number; p: V3; rot?: V3; c?: string; lengkung?: number; m?: number}> = ({w, d, p, rot, c = '#a9adad', lengkung = 0, m = 0.45}) => (
  <mesh position={p} rotation={rot} castShadow receiveShadow geometry={bentuk(`seng${w}x${d}x${lengkung}`, () => {
    const g = new THREE.PlaneGeometry(w, d, Math.round(w / 0.022), 2); g.rotateX(-Math.PI / 2);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i); q.setY(i, 0.016 * Math.sin((x * Math.PI * 2) / 0.13) + lengkung * (1 - (2 * x / w) ** 2)); }
    g.computeVertexNormals(); return g;
  })}><meshStandardMaterial color={c} metalness={m} roughness={0.5} side={THREE.DoubleSide} /></mesh>
);
// a tarpaulin over a ridge pole along x: striped, sagging between its poles
export const Terpal: React.FC<{w: number; d: number; naik: number; p: V3; warna: [string, string]}> = ({w, d, naik, p, warna}) => (
  <mesh position={p} castShadow receiveShadow geometry={bentuk(`terpal${w}x${d}x${naik}`, () => {
    const g = new THREE.PlaneGeometry(w, d, 28, 20); g.rotateX(-Math.PI / 2);
    const q = g.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = (2 * q.getX(i)) / w, z = (2 * q.getZ(i)) / d, a = Math.abs(z); q.setY(i, naik * (1 - a) - 0.09 * Math.sin(Math.PI * a) * (1 - x * x) + 0.012 * Math.sin(x * 19 + z * 5)); }
    g.computeVertexNormals(); return g;
  })}>
    <meshStandardMaterial side={THREE.DoubleSide} roughness={0.5} map={gambar(`terpal${warna}`, 1, 1, 256, (g, W, H) => { for (let i = 0; i < 8; i++) { g.fillStyle = warna[i % 2]; g.fillRect((i * W) / 8, 0, W / 8 + 1, H); } })} />
  </mesh>
);
// the Minangkabau roof: a ridge that sweeps up into horns at both ends, concave slopes, a filled gable
export const Gonjong: React.FC<{L: number; D: number; h: number; tanduk: number; p: V3; rot?: V3; c?: string}> = ({L, D, h, tanduk, p, rot, c = '#8f3b22'}) => {
  const N = 40, M = 9, pn = (u: number) => tanduk * Math.abs(u) ** 2.8;
  const titik = (u: number, v: number): V3 => {  // u -1..1 along the ridge, v -1..1 across
    const a = Math.abs(v), bawah = tanduk * 0.12 * u * u, atas = h + pn(u), melebar = 1 + 0.1 * (1 - a) * u * u;
    return [u * (L / 2) * melebar, bawah + (atas - bawah) * (1 - a) ** 1.55, v * (D / 2) * (1 - 0.42 * Math.abs(u) ** 5)];
  };
  const atap = bentuk(`gonjong${L}x${D}x${h}x${tanduk}`, () => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= 2 * M; j++) { const u = (2 * i) / N - 1, v = j / M - 1; pos.push(...titik(u, v)); uv.push((u + 1) * L * 0.6, Math.abs(v) * D * 0.6); }
    const k = 2 * M + 1;
    for (let i = 0; i < N; i++) for (let j = 0; j < 2 * M; j++) { const a = i * k + j; idx.push(a, a + 1, a + k, a + 1, a + k + 1, a + k); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  });
  const muka = bentuk(`tebeng${L}x${D}x${h}x${tanduk}`, () => {
    const s = new THREE.Shape(), T = Array.from({length: 2 * M + 1}, (_, j) => titik(0.8, j / M - 1));
    T.forEach(([, y, z], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); s.closePath(); return new THREE.ShapeGeometry(s);
  });
  const genteng = gambar(`genteng${c}`, 1, 1, 128, (g, W, H) => { g.fillStyle = c; g.fillRect(0, 0, W, H); for (let y = 0; y < 8; y++) for (let x = 0; x < 9; x++) { g.fillStyle = `rgba(0,0,0,${0.05 + 0.16 * rand(x * 7 + y * 3)})`; g.fillRect((x + (y % 2) / 2) * W / 8 - W / 16, y * H / 8, W / 8 - 1, H / 8 - 2); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y * H / 8 - 2, W, 2); } });
  genteng.wrapS = genteng.wrapT = THREE.RepeatWrapping;
  const ukir = gambar('ukiran', 1, 1, 256, (g, W, H) => { g.fillStyle = '#7a1f1a'; g.fillRect(0, 0, W, H); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = (x + 0.5) * W / 8, Y = (y + 0.5) * H / 8, r = W / 18; g.fillStyle = (x + y) % 2 ? '#e0a92e' : '#2f7a4a'; g.beginPath(); g.moveTo(X, Y - r); g.lineTo(X + r, Y); g.lineTo(X, Y + r); g.lineTo(X - r, Y); g.fill(); g.fillStyle = '#f4e3b0'; g.beginPath(); g.arc(X, Y, r * 0.3, 0, 7); g.fill(); } });
  ukir.wrapS = ukir.wrapT = THREE.RepeatWrapping;
  return (
    <group position={p} rotation={rot}>
      <mesh geometry={atap} castShadow receiveShadow><meshStandardMaterial map={genteng} side={THREE.DoubleSide} roughness={0.8} /></mesh>
      {[1, -1].map((s) => <mesh key={s} geometry={muka} position={[s * 0.8 * L / 2, 0, 0]} rotation={[0, s * Math.PI / 2, 0]} scale={[s, 1, 1]}><meshStandardMaterial map={ukir} side={THREE.DoubleSide} roughness={0.7} /></mesh>)}
      {[1, -1].map((s) => { const [x, y] = titik(s, 0); return <group key={s} position={[x, y, 0]}><Silinder p={[0, 0.16, 0]} r={0.035} r2={0.006} l={0.4} c="#d8b23a" m={0.7} kasar={0.3} /><Bola p={[0, 0.06, 0]} s={0.055} c="#d8b23a" m={0.7} kasar={0.3} /></group>; })}
    </group>
  );
};
export const anyaman = (g: G2, W: number, H: number) => {  // gedek: woven split bamboo
  g.fillStyle = '#b08d52'; g.fillRect(0, 0, W, H); const n = 13;
  for (let y = 0; y * n < H; y++) for (let x = 0; x * n < W; x++) {
    const datar = (x + y) % 4 < 2, v = rand(x * 13 + y * 7);
    g.fillStyle = `rgb(${188 + v * 38},${154 + v * 34},${96 + v * 30})`; g.fillRect(x * n + 1, y * n + 1, n - 2, n - 2);
    g.fillStyle = 'rgba(70,45,15,0.28)'; if (datar) { g.fillRect(x * n, y * n + n - 2, n, 2); g.fillRect(x * n, y * n + n / 2, n, 1); } else { g.fillRect(x * n + n - 2, y * n, 2, n); g.fillRect(x * n + n / 2, y * n, 1, n); }
  }
};

// ------------------------------------------------------------------ goods
const KEMASAN = ['#d8322c', '#f2b91f', '#2a6fc2', '#2f9a4d', '#e8702a', '#7a3fa0', '#f3efe4', '#c7206e', '#19a0a8', '#5b3a24'];
// shelves full of packets, tins and bottles, painted
export const rak = (baris: number, seed: number, dasar = '#3a3f45') => (g: G2, W: number, H: number) => {
  g.fillStyle = dasar; g.fillRect(0, 0, W, H); const h = H / baris;
  for (let b = 0; b < baris; b++) {
    let x = 4, i = 0;
    while (x < W - 8) {
      const k = seed + b * 97 + i * 13, w = h * (0.24 + rand(k) * 0.36), t = h * (0.42 + rand(k + 1) * 0.4), c = KEMASAN[Math.floor(rand(k + 2) * 10)], n = 1 + Math.floor(rand(k + 3) * 4), botol = rand(k + 4) > 0.66, kaleng = !botol && rand(k + 5) > 0.6;
      for (let j = 0; j < n && x < W - w - 4; j++, x += w + 1.5) {
        const y = (b + 1) * h - 5 - t; g.fillStyle = c;
        if (botol) { g.beginPath(); g.roundRect(x, y + t * 0.28, w, t * 0.72, w * 0.25); g.fill(); g.fillRect(x + w * 0.32, y, w * 0.36, t * 0.35); } else { g.beginPath(); g.roundRect(x, y, w, t, kaleng ? w * 0.18 : 1.5); g.fill(); if (kaleng) { g.fillStyle = '#d5dadc'; g.fillRect(x + 1, y, w - 2, t * 0.07); g.fillRect(x + 1, y + t * 0.93, w - 2, t * 0.07); } }
        g.fillStyle = 'rgba(255,255,255,0.78)'; g.beginPath(); if (botol || kaleng) g.rect(x, y + t * 0.5, w, t * 0.22); else g.ellipse(x + w / 2, y + t * 0.42, w * 0.33, t * 0.17, -0.25, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x + w - 2, y + (botol ? t * 0.3 : 0), 2, t);
      }
      x += 3; i++;
    }
    g.fillStyle = '#d9d3c4'; g.fillRect(0, (b + 1) * h - 5, W, 5); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, b * h, W, h * 0.1);
  }
};
// strips of sachets (coffee, shampoo, snacks) hanging side by side; the paint is see-through between them
export const saset = (seed: number, jajan = false) => (g: G2, W: number, H: number) => {
  const n = Math.round(W / (jajan ? 40 : 27)), w = W / n;
  for (let i = 0; i < n; i++) {
    const c = KEMASAN[Math.floor(rand(seed + i * 7) * 10)], c2 = KEMASAN[Math.floor(rand(seed + i * 11 + 3) * 10)], h = w * 1.22, pj = H * (0.68 + rand(seed + i) * 0.32);
    for (let y = 0; y + h < pj; y += h) { g.fillStyle = c; g.fillRect(i * w + 1.5, y, w - 3, h - 1.5); g.fillStyle = c2; g.beginPath(); g.ellipse((i + 0.5) * w, y + h * 0.48, w * 0.3, h * 0.2, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(i * w + w * 0.2, y + h * 0.78, w * 0.6, h * 0.07); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(i * w + 3, y, w * 0.12, h); }
  }
};
export const Saset: React.FC<{id: string; w: number; h: number; p: V3; rot?: V3; seed: number; jajan?: boolean}> = ({id, seed, jajan, ...s}) => <Lembar id={`saset${id}`} {...s} tembus lukis={saset(seed, jajan)} />;
export const Kaca: React.FC<{p: V3; s: V3; o?: number}> = ({p, s, o = 0.2}) => <mesh position={p}><boxGeometry args={s} /><meshStandardMaterial color="#d3e6ec" transparent opacity={o} roughness={0.05} metalness={0.1} depthWrite={false} /></mesh>;
// a glass case with an aluminium frame, standing on y
export const Etalase: React.FC<{p: V3; s: V3; rak?: number; c?: string; children?: React.ReactNode}> = ({p, s: [w, h, d], rak: n = 1, c = '#c9ced1', children}) => (
  <group position={p}>
    <Kaca p={[0, h / 2, 0]} s={[w, h, d]} />
    {[-1, 1].flatMap((a) => [-1, 1].map((b) => <Box key={`${a}${b}`} p={[a * w / 2, h / 2, b * d / 2]} s={[0.03, h, 0.03]} c={c} m={0.5} />))}
    {[0, h].flatMap((y) => [-1, 1].map((b) => <Box key={`${y}${b}`} p={[0, y, b * d / 2]} s={[w + 0.03, 0.035, 0.03]} c={c} m={0.5} />))}
    {[0, h].flatMap((y) => [-1, 1].map((a) => <Box key={`s${y}${a}`} p={[a * w / 2, y, 0]} s={[0.03, 0.035, d]} c={c} m={0.5} />))}
    {Array.from({length: n}, (_, i) => <Box key={i} p={[0, (h * i) / n + 0.01, 0]} s={[w - 0.02, 0.014, d - 0.02]} c="#e3e8ea" m={0.2} />)}
    {children}
  </group>
);
export const Galon: React.FC<{p: V3; kosong?: boolean}> = ({p: [x, y, z], kosong}) => <group position={[x, y, z]}><Silinder p={[0, 0.17, 0]} r={0.135} l={0.32} c={kosong ? '#9fc4d8' : '#3f8fc4'} kasar={0.15} />{[0.09, 0.17, 0.25].map((h) => <Silinder key={h} p={[0, h, 0]} r={0.139} l={0.018} c="#2f78ac" kasar={0.2} />)}<Silinder p={[0, 0.37, 0]} r={0.135} r2={0.04} l={0.09} c={kosong ? '#9fc4d8' : '#3f8fc4'} kasar={0.15} /><Silinder p={[0, 0.44, 0]} r={0.036} l={0.06} c="#e8eef2" /></group>;
export const Gas: React.FC<{p: V3}> = ({p}) => <group position={p}><Silinder p={[0, 0.17, 0]} r={0.13} l={0.18} c="#8fc13a" /><Bola p={[0, 0.255, 0]} s={[0.13, 0.075, 0.13]} c="#8fc13a" /><Bola p={[0, 0.085, 0]} s={[0.13, 0.065, 0.13]} c="#8fc13a" /><mesh position={[0, 0.355, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.072, 0.013, 8, 20]} /><Mat c="#7fae30" /></mesh></group>;
// petrol by the litre: glass bottles in a small wooden rack
export const RakBensin: React.FC<{p: V3; ry?: number}> = ({p, ry = 0}) => {
  const b = useMemo(() => [0, 1].flatMap((r) => Array.from({length: 6}, (_, i) => [-0.36 + i * 0.144, 0.34 + r * 0.42, 0] as V3)), []);
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {[-0.47, 0.47].map((x) => <Box key={x} p={[x, 0.6, 0]} s={[0.05, 1.2, 0.24]} c="#b5382c" />)}{[0.3, 0.72, 1.18].map((y) => <Box key={y} p={[0, y, 0]} s={[0.94, 0.04, 0.24]} c="#b5382c" />)}
      <Many at={b.map((q) => ({p: [q[0], q[1] + 0.1, q[2]] as V3}))}><cylinderGeometry args={[0.045, 0.045, 0.2, 14]} /><meshStandardMaterial color="#c9d44a" roughness={0.12} transparent opacity={0.9} /></Many>
      <Many at={b.map((q) => ({p: [q[0], q[1] + 0.25, q[2]] as V3}))}><cylinderGeometry args={[0.016, 0.043, 0.11, 14]} /><meshStandardMaterial color="#dfe9e4" roughness={0.1} transparent opacity={0.7} /></Many>
      <Lembar id="bensin" w={0.8} h={0.22} p={[0, 1.33, 0.02]} lukis={(g, W, H) => { g.fillStyle = '#f7f4ea'; g.fillRect(0, 0, W, H); tulis(g, 'BENSIN', W / 2, H / 2, H * 0.72, '#c3202a'); }} />
    </group>
  );
};
// a soft-drink crate with its bottles
export const Krat: React.FC<{p: V3; c: string; isi?: boolean}> = ({p: [x, y, z], c, isi}) => (
  <group position={[x, y, z]}>
    <Box p={[0, 0.13, 0]} s={[0.42, 0.26, 0.3]} c={c} r={0.5} />{[-0.1, 0.1].map((a) => <Box key={a} p={[a, 0.15, 0.151]} s={[0.15, 0.09, 0.004]} c="#22252a" shadow={false} />)}
    {isi && <Many at={Array.from({length: 12}, (_, i) => ({p: [-0.15 + (i % 4) * 0.1, 0.3, -0.09 + Math.floor(i / 4) * 0.09] as V3}))}><cylinderGeometry args={[0.012, 0.03, 0.13, 10]} /><meshStandardMaterial color="#4a2417" roughness={0.15} /></Many>}
  </group>
);
// the square cracker tin with its glass front, and a screw-top jar
export const Blek: React.FC<{p: V3; ry?: number; c?: string}> = ({p, ry = 0, c = '#c9302b'}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Box p={[0, 0.17, 0]} s={[0.27, 0.34, 0.27]} c={c} m={0.25} r={0.4} /><Silinder p={[0, 0.35, 0]} r={0.09} l={0.03} c="#d8dcde" m={0.5} />
    <Box p={[0, 0.18, 0.136]} s={[0.2, 0.22, 0.004]} c="#f1ddae" r={0.3} />{Array.from({length: 7}, (_, i) => <mesh key={i} position={[-0.06 + (i % 3) * 0.06, 0.11 + Math.floor(i / 3) * 0.06, 0.14]}><torusGeometry args={[0.022, 0.009, 6, 12]} /><Mat c="#fbf0cf" r={0.9} /></mesh>)}
  </group>
);
export const Toples: React.FC<{p: V3; c: string; tutup?: string}> = ({p: [x, y, z], c, tutup = '#c9302b'}) => <group position={[x, y, z]}><Silinder p={[0, 0.075, 0]} r={0.058} l={0.13} c={c} kasar={0.8} /><mesh position={[0, 0.09, 0]}><cylinderGeometry args={[0.07, 0.07, 0.18, 20]} /><meshStandardMaterial color="#e4f0f2" transparent opacity={0.28} roughness={0.05} depthWrite={false} /></mesh><Silinder p={[0, 0.195, 0]} r={0.068} l={0.035} c={tutup} /></group>;
export const Gelas: React.FC<{p: V3; isi?: string}> = ({p: [x, y, z], isi = '#3a1d0f'}) => <group position={[x, y, z]}><Silinder p={[0, 0.04, 0]} r={0.026} r2={0.032} l={0.075} c={isi} kasar={0.3} n={14} /><mesh position={[0, 0.055, 0]}><cylinderGeometry args={[0.038, 0.03, 0.11, 14]} /><meshStandardMaterial color="#eef6f8" transparent opacity={0.3} roughness={0.05} depthWrite={false} /></mesh></group>;
export const Ceret: React.FC<{p: V3; ry?: number; c?: string}> = ({p, ry = 0, c = '#b9bec0'}) => <group position={p} rotation={[0, ry, 0]}><Silinder p={[0, 0.09, 0]} r={0.13} r2={0.11} l={0.17} c={c} m={0.6} kasar={0.3} /><Silinder p={[0, 0.2, 0]} r={0.11} r2={0.03} l={0.05} c={c} m={0.6} kasar={0.3} /><Bola p={[0, 0.235, 0]} s={0.018} c="#1b1d20" /><Pipa a={[0.1, 0.08, 0]} b={[0.22, 0.2, 0]} r={0.016} c={c} m={0.6} /><mesh position={[0, 0.2, 0]}><torusGeometry args={[0.105, 0.009, 8, 20, Math.PI]} /><Mat c="#1b1d20" /></mesh></group>;
export const Termos: React.FC<{p: V3; c?: string}> = ({p: [x, y, z], c = '#d5478a'}) => <group position={[x, y, z]}><Silinder p={[0, 0.17, 0]} r={0.085} l={0.34} c={c} kasar={0.35} /><Silinder p={[0, 0.37, 0]} r={0.06} l={0.07} c="#e9e6dc" /><Silinder p={[0, 0.2, 0]} r={0.087} l={0.04} c="#f4f1e6" /></group>;
// a tray or basin heaped with food: gorengan, rendang, vegetables
export const Baki: React.FC<{p: V3; w?: number; d?: number; c?: string; isi: string[]; n?: number; seed?: number; besar?: number}> = ({p, w = 0.36, d = 0.26, c = '#c9ced0', isi, n = 16, seed = 1, besar = 0.04}) => (
  <group position={p}>
    <Box p={[0, 0.02, 0]} s={[w, 0.04, d]} c={c} r={0.35} />
    {isi.map((warna, k) => <Many key={k} at={Array.from({length: Math.ceil(n / isi.length)}, (_, i) => { const q = seed + k * 31 + i * 7; return {p: [(rand(q) - 0.5) * w * 0.78, 0.05 + rand(q + 1) * 0.045, (rand(q + 2) - 0.5) * d * 0.74] as V3, s: [besar, besar * 0.55, besar * 0.8] as V3, ry: rand(q + 3) * 6}; })}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color={warna} roughness={0.75} /></Many>)}
  </group>
);
// Padang dishes stacked in a pyramid: plates on plates, food on each
export const Menara: React.FC<{p: V3; n?: number; isi: string}> = ({p, n = 4, isi}) => (
  <group position={p}>
    {Array.from({length: n}, (_, i) => { const m = n - i; return Array.from({length: m}, (_x, j) => <group key={`${i}${j}`} position={[(j - (m - 1) / 2) * 0.21, i * 0.085, 0]}><Silinder p={[0, 0.02, 0]} r={0.05} r2={0.105} l={0.04} c="#f6f6f1" kasar={0.25} n={20} /><Bola p={[0, 0.042, 0]} s={[0.078, 0.032, 0.078]} c={isi} kasar={0.7} /></group>); })}
  </group>
);

// ------------------------------------------------------------------ to sit and lean on
export const Bangku: React.FC<{p: V3; w: number; ry?: number; c?: string}> = ({p, w, ry = 0, c = '#8a5a32'}) => <group position={p} rotation={[0, ry, 0]}><Box p={[0, 0.44, 0]} s={[w, 0.05, 0.28]} c={c} r={0.7} />{[-1, 1].map((s) => <group key={s}>{[-0.09, 0.09].map((z) => <Box key={z} p={[s * (w / 2 - 0.14), 0.21, z]} s={[0.05, 0.42, 0.05]} c={c} rot={[z * 1.2, 0, 0]} />)}<Box p={[s * (w / 2 - 0.14), 0.16, 0]} s={[0.04, 0.04, 0.22]} c={c} /></group>)}<Box p={[0, 0.38, 0]} s={[w - 0.3, 0.05, 0.04]} c={c} /></group>;
export const Kursi: React.FC<{p: V3; c?: string}> = ({p: [x, y, z], c = '#2a6fc2'}) => <group position={[x, y, z]}><Box p={[0, 0.44, 0]} s={[0.3, 0.035, 0.3]} c={c} r={0.4} />{[-1, 1].flatMap((a) => [-1, 1].map((b) => <Box key={`${a}${b}`} p={[a * 0.14, 0.22, b * 0.14]} s={[0.045, 0.44, 0.045]} c={c} r={0.4} rot={[-b * 0.09, 0, a * 0.09]} />))}</group>;
export const Meja: React.FC<{p: V3; w: number; d: number; c?: string; h?: number; kaki?: string}> = ({p, w, d, c = '#8a5a32', h = 0.75, kaki = '#5b3a24'}) => <group position={p}><Box p={[0, h, 0]} s={[w, 0.04, d]} c={c} r={0.5} />{[-1, 1].flatMap((a) => [-1, 1].map((b) => <Box key={`${a}${b}`} p={[a * (w / 2 - 0.05), h / 2, b * (d / 2 - 0.05)]} s={[0.05, h, 0.05]} c={kaki} />))}</group>;
// a bare bulb on its wire; at night it lights the stall
export const Bohlam: React.FC<{p: V3; lit?: boolean; l?: number}> = ({p, lit, l = 0.25}) => <group position={p}><Pipa a={[0, 0, 0]} b={[0, l, 0]} r={0.005} c="#1b1d20" /><Silinder p={[0, 0.03, 0]} r={0.02} l={0.05} c="#e9e6dc" /><mesh position={[0, -0.035, 0]}><sphereGeometry args={[0.045, 16, 12]} /><Mat c="#fff6da" e="#ffe2a0" ei={lit ? 4 : 0.8} /></mesh>{lit && <pointLight position={[0, -0.15, 0.1]} intensity={9} distance={8} decay={1.8} color="#ffd79a" />}</group>;
