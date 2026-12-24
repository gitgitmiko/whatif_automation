import {useMemo} from 'react';
import * as THREE from 'three';
import {Box, V3} from '../core';
import {poseAt} from '../person';

// The train driver: the first character of the family-cartoon cast (about 4.5 heads tall, rounded shapes, a face that
// reads at phone size). The uniform follows a photograph of an Indonesian driver at work (Commons, File:Masinis PT
// Kereta Api Indonesia yang sedang melakukan tunjuk sebut..jpg), without the operator's logo.
// Feet at the origin, facing +Z, 1.72 m tall; takes the poses and expressions of person.tsx.

// ------------------------------------------------------------------ surfaces
// A smooth body of elliptical sections along y: [y, half width, half depth, z offset], splined between the rows.
type Baris = [number, number, number, number?];
const ambil = (rows: Baris[], t: number): [number, number, number, number] => {
  const f = Math.min(Math.max(t, 0), 1) * (rows.length - 1), i = Math.min(Math.floor(f), rows.length - 2), u = f - i;
  return [0, 1, 2, 3].map((k) => {
    const v = (j: number) => rows[Math.min(Math.max(j, 0), rows.length - 1)][k] ?? 0;
    const [a, b, c, d] = [v(i - 1), v(i), v(i + 1), v(i + 2)];
    const r = b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
    return k === 0 || k === 3 ? r : Math.max(r, 0.0005);
  }) as [number, number, number, number];
};
const kotakin = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
// where the front of such a body is at (x, y): eyes, mouth, badges and pockets are laid on it
const muka = (rows: Baris[], e = 1) => (x: number, y: number) => {
  let a = 0, b = 1;
  for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (ambil(rows, m)[0] < y) a = m; else b = m; }
  const [, rx, rz, cz] = ambil(rows, a), c = Math.min(Math.abs(x / rx), 1) ** (1 / e);
  return cz + rz * Math.sqrt(1 - c * c) ** e;
};

type P = (u: number, v: number) => V3;
// a grid over any P(u, v) with normals from its own slopes, so pieces that share an edge shade as one
const lembar = (p: P, nu: number, nv: number, uv?: (q: V3) => [number, number]) => {
  const pos: number[] = [], nor: number[] = [], tex: number[] = [], idx: number[] = [], d = 1e-3;
  const vec = (a: V3, b: V3) => new THREE.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, q = p(u, v), vv = Math.min(Math.max(v, 2e-3), 1 - 2e-3);
    const n = vec(p(u + d, vv), p(u - d, vv)).cross(vec(p(u, vv + d), p(u, vv - d))).normalize();
    pos.push(...q); nor.push(n.x, n.y, n.z); tex.push(...(uv ? uv(q) : [u, v] as [number, number]));
    if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(idx);
  return g;
};
const TAU = Math.PI * 2;
// the whole body, or an arc of it: a0/a1 in radians, the front is at PI/2 (a function: the arc may change with height)
const lonjong = (rows: Baris[], o: {e?: number; a?: (y: number) => [number, number]; tebal?: number; nu?: number; nv?: number; uv?: (q: V3) => [number, number]} = {}) =>
  lembar((u, v) => {
    const [y, rx, rz, cz] = ambil(rows, v), [a0, a1] = o.a ? o.a(y) : [0, TAU], a = a1 - (a1 - a0) * u, e = o.e ?? 1, k = o.tebal ?? 0;
    return [kotakin(Math.cos(a), e) * (rx + k), y, cz + kotakin(Math.sin(a), e) * (rz + k)];
  }, o.nu ?? 36, o.nv ?? 36, o.uv);
// a ribbon lying on a surface: between a lower and an upper line for s from -1 to 1
const pita = (x: (s: number) => number, bawah: (s: number) => number, atas: (s: number) => number, z: (x: number, y: number) => number, angkat: number) =>
  lembar((u, v) => { const s = u * 2 - 1, y = bawah(s) + (atas(s) - bawah(s)) * v; return [x(s), y, z(x(s), y) + angkat]; }, 24, 4);

// ------------------------------------------------------------------ paint
const W = {kulit: '#bb845d', kulitTua: '#9c623f', bibir: '#9a5342', kemeja: '#a9c8e8', navy: '#1c2742', navyTua: '#131b30', emas: '#e0ad3a', hitam: '#17181b', rambut: '#1c1715'};
const bahan = (c: string, r = 0.8, m = 0, sisi: THREE.Side = THREE.FrontSide) => new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: m, side: sisi});

const BADAN: Baris[] = [[0.8, 0.16, 0.12, 0], [0.86, 0.165, 0.127, 0.006], [0.96, 0.171, 0.134, 0.012], [1.07, 0.18, 0.131, 0.007], [1.17, 0.188, 0.12, 0], [1.24, 0.178, 0.105, -0.005], [1.29, 0.13, 0.088, -0.008], [1.325, 0.075, 0.068, -0.006], [1.34, 0.062, 0.06, -0.004]];
const zBadan = muka(BADAN, 0.88);
// the shirt, painted flat for the front and the back: placket, pockets, name plate, pen, stitching, soft folds
const kainKemeja = (depan: boolean) => {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const g = c.getContext('2d')!, S = 1024 / 0.6;  // 0.6 m across, x -0.3..0.3, y 0.78..1.38
  g.setTransform(S, 0, 0, -S, 512, 1.38 * S);
  const kotak = (x: number, y: number, w: number, h: number, w1: string) => { g.fillStyle = w1; g.fillRect(x, y, w, h); };
  const garis = (p: [number, number][], w1: string, lw: number) => { g.strokeStyle = w1; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const teks = (s: string, x: number, y: number, h: number, w1: string) => { g.save(); g.translate(x, y); g.scale(h / 100, -h / 100); g.fillStyle = w1; g.font = 'bold 130px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); };
  kotak(-0.3, 0.7, 0.6, 0.8, W.kemeja);
  const lipat = 'rgba(70,100,135,0.22)';
  for (const s of [-1, 1]) { garis([[s * 0.15, 0.88], [s * 0.1, 0.93]], lipat, 0.006); garis([[s * 0.16, 0.95], [s * 0.115, 0.97]], lipat, 0.005); garis([[s * 0.165, 1.14], [s * 0.13, 1.12]], lipat, 0.005); }
  if (!depan) { garis([[-0.16, 1.22], [0.16, 1.22]], 'rgba(60,90,125,0.45)', 0.003); garis([[0, 1.22], [0, 0.8]], lipat, 0.004); return c; }
  kotak(-0.017, 0.7, 0.034, 0.7, '#b7d2ee'); garis([[-0.017, 0.8], [-0.017, 1.36]], 'rgba(60,90,125,0.5)', 0.002); garis([[0.017, 0.8], [0.017, 1.36]], 'rgba(60,90,125,0.5)', 0.002);
  for (let y = 0.88; y < 1.27; y += 0.075) { g.fillStyle = '#f7fbff'; g.beginPath(); g.arc(0, y, 0.0068, 0, TAU); g.fill(); g.strokeStyle = 'rgba(60,90,125,0.7)'; g.lineWidth = 0.0015; g.stroke(); }
  for (const s of [-1, 1]) {
    const x = s * 0.088 - 0.043;
    g.strokeStyle = 'rgba(60,90,125,0.65)'; g.lineWidth = 0.0028; g.strokeRect(x, 1.045, 0.086, 0.09);
    g.fillStyle = '#9dbfe2'; g.beginPath(); g.moveTo(x - 0.003, 1.14); g.lineTo(x + 0.089, 1.14); g.lineTo(x + 0.089, 1.118); g.lineTo(x + 0.043, 1.102); g.lineTo(x - 0.003, 1.118); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#f7fbff'; g.beginPath(); g.arc(x + 0.043, 1.113, 0.005, 0, TAU); g.fill();
  }
  kotak(-0.13, 1.15, 0.084, 0.024, W.navy); teks('MASINIS', -0.088, 1.1612, 0.0125, '#fff');  // on his right breast
  return c;
};

// ------------------------------------------------------------------ the head (origin at its middle, chin at -0.19)
const KEPALA: Baris[] = [[-0.19, 0.012, 0.012, 0.055], [-0.183, 0.06, 0.05, 0.047], [-0.155, 0.101, 0.095, 0.032], [-0.1, 0.136, 0.137, 0.016], [-0.035, 0.158, 0.159, 0.003], [0.035, 0.166, 0.168, -0.003], [0.1, 0.156, 0.161, -0.008], [0.15, 0.124, 0.13, -0.01], [0.18, 0.074, 0.08, -0.01], [0.192, 0.012, 0.012, -0.01]];
const zMuka = muka(KEPALA);
// eyelids up/down (radians: larger opens), iris size, gaze; brow height and tilt (+ raises the inner end);
// mouth half width, corner lift, opening
type Raut = {atas: number; bawah: number; iris?: number; alis: [number, number]; mulut: [number, number, number]; lirik?: [number, number]};
const RAUT: Record<string, Raut> = {
  biasa: {atas: 0.55, bawah: 0.68, alis: [0, 0.02], mulut: [0.042, 0.009, 0]},
  senang: {atas: 0.55, bawah: 0.5, alis: [0.012, 0.05], mulut: [0.06, 0.022, 0.044]},
  kaget: {atas: 1.0, bawah: 0.95, iris: 0.8, alis: [0.03, 0.08], mulut: [0.026, -0.004, 0.056]},
  takut: {atas: 0.85, bawah: 0.75, iris: 0.75, alis: [0.018, 0.42], mulut: [0.045, -0.014, 0.018]},
  lega: {atas: 0.1, bawah: 0.55, alis: [0.01, 0.14], mulut: [0.046, 0.016, 0.008]},
  fokus: {atas: 0.28, bawah: 0.55, alis: [-0.012, -0.24], mulut: [0.034, -0.002, 0]},
  marah: {atas: 0.3, bawah: 0.5, alis: [-0.016, -0.46], mulut: [0.046, -0.018, 0.016]},
  datar: {atas: 0.27, bawah: 0.6, alis: [-0.002, 0], mulut: [0.036, 0, 0]},
};
const MATA = {x: 0.064, y: -0.002, r: 0.046};

const Mata: React.FC<{s: 1 | -1; r: Raut; kedip: boolean; m: Bahan}> = ({s, r, kedip, m}) => {
  const [atas, bawah] = kedip ? [-0.32, 0.3] : [r.atas, r.bawah], k = r.iris ?? 1, [lx, ly] = r.lirik ?? [0, 0];
  return (
    <group position={[s * MATA.x, MATA.y, zMuka(MATA.x, MATA.y) - 0.031]} rotation={[0, s * 0.16, 0]} scale={[1, 1.14, 1]}>
      <mesh material={m.putih}><sphereGeometry args={[MATA.r, 28, 20]} /></mesh>
      <group rotation={[Math.PI / 2 + ly, 0, 0]}><group rotation={[0, 0, lx + s * 0.13]}>
        <mesh material={m.iris}><sphereGeometry args={[MATA.r * 1.012, 28, 8, 0, TAU, 0, 0.56 * k]} /></mesh>
        <mesh material={m.pupil}><sphereGeometry args={[MATA.r * 1.022, 24, 6, 0, TAU, 0, 0.31 * k]} /></mesh>
      </group></group>
      <mesh position={[0.011, 0.011, MATA.r * 0.985]} visible={!kedip && r.atas > 0.25} material={m.kilau}><sphereGeometry args={[0.0062, 10, 8]} /></mesh>
      <mesh rotation={[-atas, 0, 0]} material={m.kelopak}><sphereGeometry args={[MATA.r * 1.07, 28, 14, 0, TAU, 0, Math.PI / 2]} /></mesh>
      {/* the lash line, on the edge of the upper lid */}
      <mesh rotation={[-atas + Math.PI / 2, 0, 0]} material={m.rambut}><torusGeometry args={[MATA.r * 1.07, 0.0032, 6, 32]} /></mesh>
      <mesh rotation={[bawah + Math.PI, 0, 0]} material={m.kulit}><sphereGeometry args={[MATA.r * 1.03, 28, 14, 0, TAU, 0, Math.PI / 2]} /></mesh>
    </group>
  );
};

const Mulut: React.FC<{r: Raut; m: Bahan}> = ({r, m}) => {
  const [w, naik, buka] = r.mulut;
  const g = useMemo(() => {
    const y0 = -0.112, x = (s: number) => s * w, tengah = (s: number) => y0 + naik * (s * s - 0.4), l = (s: number) => Math.sqrt(Math.max(1 - s * s, 0));
    const atas = (t: number) => (s: number) => tengah(s) + (buka * 0.3 + t) * l(s), bawah = (t: number) => (s: number) => tengah(s) - (buka * 0.7 + t) * l(s);
    const xb = (s: number) => s * (w + 0.004);
    return {
      bibir: pita(xb, bawah(buka ? 0.0085 : 0.0045), atas(buka ? 0.005 : 0.0035), zMuka, 0.0015),
      dalam: buka ? pita(x, bawah(0), atas(0), zMuka, 0.003) : null,
      gigi: buka > 0.012 ? pita((s) => s * w * 0.9, (s) => atas(0)(s * 0.9) - Math.min(buka * 0.3, 0.012) * l(s), (s) => atas(-0.001)(s * 0.9), zMuka, 0.0042) : null,
      lidah: buka > 0.03 ? pita((s) => s * w * 0.6, (s) => bawah(-0.002)(s * 0.6), (s) => bawah(-0.002)(s * 0.6) + buka * 0.32 * l(s), zMuka, 0.0042) : null,
    };
  }, [w, naik, buka]);
  return (
    <>
      <mesh geometry={g.bibir} material={buka ? m.bibir : m.garis} />
      {g.dalam && <mesh geometry={g.dalam} material={m.mulut} />}{g.gigi && <mesh geometry={g.gigi} material={m.gigi} />}{g.lidah && <mesh geometry={g.lidah} material={m.lidah} />}
    </>
  );
};

const Alis: React.FC<{s: 1 | -1; r: Raut; m: Bahan}> = ({s, r, m}) => {
  const [t, miring] = r.alis;
  const g = useMemo(() => {
    // u runs from the inner to the outer end
    const y = (k: number) => 0.069 + t + 0.009 * (1 - k * k) - miring * 0.034 * k, tebal = (k: number) => 0.0088 * (1 - 0.35 * k) * Math.sqrt(Math.max(1 - k ** 6, 0));
    const x = (k: number) => s * (0.068 + 0.036 * k);
    return pita((q) => x(s * q), (q) => y(s * q) - tebal(s * q), (q) => y(s * q) + tebal(s * q), zMuka, 0.005);
  }, [s, t, miring]);
  return <mesh geometry={g} material={m.rambut} />;
};

const Topi: React.FC<{m: Bahan}> = ({m}) => {
  const g = useMemo(() => ({
    pita: lonjong([[0.078, 0.171, 0.176, -0.006], [0.1, 0.173, 0.178, -0.006], [0.128, 0.173, 0.178, -0.006]], {nv: 6}),
    atas: lonjong([[0.126, 0.172, 0.177, -0.006], [0.15, 0.187, 0.192, -0.004], [0.176, 0.203, 0.21, -0.002], [0.192, 0.2, 0.207, -0.002], [0.204, 0.16, 0.166, -0.004], [0.21, 0.08, 0.085, -0.006], [0.211, 0.001, 0.001, -0.006]], {nu: 48}),
    // the peak: a crescent that dips towards the front
    lidah: lembar((u, v) => { const a = Math.PI * (0.5 + (0.5 - u) * 0.74), l = Math.sin(Math.PI * u) ** 0.6 * 0.085 * v; return [Math.cos(a) * (0.171 + l * 0.55), 0.084 - l * 0.42 - 0.006 * v * v, -0.006 + Math.sin(a) * (0.176 + l)]; }, 32, 8),
    tali: lonjong([[0.081, 0.1755, 0.1805, -0.006], [0.0865, 0.1765, 0.1815, -0.006], [0.092, 0.1755, 0.1805, -0.006]], {a: () => [0.12, Math.PI - 0.12], nv: 4}),
  }), []);
  return (
    <group position={[0, 0.016, 0]} rotation={[-0.09, 0, 0]}>
      <mesh geometry={g.pita} material={m.navyTua} castShadow /><mesh geometry={g.atas} material={m.navy} castShadow />
      <mesh geometry={g.lidah} material={m.kilap} castShadow /><mesh geometry={g.tali} material={m.emas} />
      {/* a winged wheel, the railwayman's emblem */}
      <group position={[0, 0.143, 0.185]} rotation={[0.55, 0, 0]}>
        <mesh material={m.emas}><torusGeometry args={[0.0125, 0.0036, 8, 20]} /></mesh>
        {[0, 1, 2].map((k) => <mesh key={k} rotation={[0, 0, k * 1.05]} material={m.emas}><boxGeometry args={[0.024, 0.0028, 0.003]} /></mesh>)}
        {[-1, 1].map((s) => [0, 1, 2].map((k) => <mesh key={`${s}${k}`} position={[s * (0.029 - k * 0.003), 0.008 - k * 0.0075, 0]} rotation={[0, 0, s * (0.3 - k * 0.12)]} material={m.emas}><boxGeometry args={[0.028 - k * 0.006, 0.005, 0.004]} /></mesh>))}
      </group>
    </group>
  );
};

const Kepala: React.FC<{expr: string; frame: number; topi: boolean; m: Bahan}> = ({expr, frame, topi, m}) => {
  const r = RAUT[expr] ?? RAUT.biasa, kedip = frame % 97 < 4;
  const g = useMemo(() => {
    // a short back and sides: the shell leaves the face open, narrower at the temples, and closes over the crown
    const buka = (y: number) => (y < -0.045 ? 2.0 : y < -0.02 ? 1.62 - (y + 0.02) * 15.2 : y < 0.085 ? 1.62 - (y + 0.02) * 4.6 : Math.max(1.14 - (y - 0.085) * 16, 0));
    const a = (y: number): [number, number] => [Math.PI / 2 + buka(y), Math.PI / 2 + TAU - buka(y)];
    return {kepala: lonjong(KEPALA, {nu: 48, nv: 48}), cepak: lonjong(KEPALA.slice(3), {a, tebal: 0.005, nu: 48, nv: 44}),
      jambul: lonjong([[0.088, 0.152, 0.148, -0.024], [0.115, 0.155, 0.166, -0.012], [0.16, 0.134, 0.15, -0.004], [0.192, 0.095, 0.108, 0.002], [0.206, 0.045, 0.052, 0.002], [0.209, 0.001, 0.001, 0]], {e: 0.96})};
  }, []);
  return (
    <group>
      <mesh geometry={g.kepala} material={m.kulit} castShadow /><mesh geometry={g.cepak} material={m.cepak} />
      {!topi && <mesh geometry={g.jambul} material={m.rambut} castShadow />}
      {([1, -1] as const).map((s) => (
        <group key={s}>
          <Mata s={s} r={r} kedip={kedip} m={m} /><Alis s={s} r={r} m={m} />
          {/* ear: a rim and its hollow */}
          <group position={[s * 0.165, -0.01, -0.008]} rotation={[0, s * 0.35, s * -0.12]}>
            <mesh scale={[0.35, 1, 0.72]} material={m.kulit} castShadow><sphereGeometry args={[0.043, 18, 14]} /></mesh>
            <mesh position={[s * 0.009, 0, 0.006]} scale={[0.25, 0.68, 0.46]} material={m.kelopak}><sphereGeometry args={[0.041, 14, 10]} /></mesh>
          </group>
          {/* the wings of the nose */}
          <mesh position={[s * 0.019, -0.052, zMuka(0.019, -0.052) + 0.004]} scale={[1, 0.82, 0.9]} material={m.kulit}><sphereGeometry args={[0.0145, 14, 10]} /></mesh>
        </group>
      ))}
      <mesh position={[0, -0.047, zMuka(0, -0.047) + 0.011]} scale={[1.05, 0.88, 1]} material={m.kulit}><sphereGeometry args={[0.0215, 20, 14]} /></mesh>
      <mesh position={[0, -0.024, zMuka(0, -0.024) - 0.002]} rotation={[-0.38, 0, 0]} scale={[0.95, 2.1, 0.85]} material={m.kulit}><sphereGeometry args={[0.0165, 16, 12]} /></mesh>
      <Mulut r={r} m={m} />
      {topi && <Topi m={m} />}
    </group>
  );
};

// ------------------------------------------------------------------ limbs
const Jari: React.FC<{p: V3; l: number; r: number; tekuk: number; m: Bahan; rz?: number}> = ({p, l, r, tekuk, m, rz = 0}) => (
  <group position={p} rotation={[-tekuk * 0.75, 0, rz]}>
    <mesh position={[0, -l * 0.28, 0]} material={m.kulit} castShadow><capsuleGeometry args={[r, l * 0.5, 6, 12]} /></mesh>
    <group position={[0, -l * 0.56, 0]} rotation={[-tekuk, 0, 0]}><mesh position={[0, -l * 0.2, 0]} material={m.kulit} castShadow><capsuleGeometry args={[r * 0.94, l * 0.36, 6, 12]} /></mesh></group>
  </group>
);
// the hand hangs down -Y, its palm towards the thigh and the thumb in front; tunjuk: the forefinger out, the others
// folded; hp: a phone in the palm
const Tangan: React.FC<{side: 1 | -1; tunjuk: boolean; hp: boolean; genggam: number; m: Bahan}> = ({side, tunjuk, hp, genggam, m}) => (
  <group rotation={[0, side * (tunjuk ? -1.5 : -1.1), 0]}>
    <mesh position={[0, -0.002, 0]} scale={[1, 1.25, 0.95]} material={m.kulit}><sphereGeometry args={[0.0262, 18, 14]} /></mesh>
    <mesh position={[0, -0.038, 0]} scale={[0.036, 0.045, 0.021]} material={m.kulit} castShadow><sphereGeometry args={[1, 18, 14]} /></mesh>
    {[0, 1, 2, 3].map((i) => <Jari key={i} p={[-side * (i * 0.0172 - 0.0258), -0.068 + Math.abs(i - 1.3) * 0.004, 0]} l={i === 0 && tunjuk ? 0.074 : [0.054, 0.06, 0.056, 0.045][i]} r={0.0098} tekuk={tunjuk ? (i === 0 ? 0 : 1.9) : hp ? 0.75 : genggam} m={m} />)}
    <Jari p={[side * 0.031, -0.024, 0.009]} l={0.046} r={0.0112} tekuk={tunjuk ? 0.9 : 0.35} rz={side * (tunjuk ? -0.2 : 0.6)} m={m} />
    {hp && <mesh position={[0, -0.062, 0.028]} material={m.hitam} castShadow><boxGeometry args={[0.052, 0.122, 0.009]} /></mesh>}
  </group>
);
const LENGAN: Baris[] = [[-0.245, 0.0255, 0.024], [-0.2, 0.0285, 0.027], [-0.1, 0.0375, 0.037], [-0.01, 0.0395, 0.0395], [0.02, 0.036, 0.036]];
const Lengan: React.FC<{side: 1 | -1; sh: [number, number]; el: number; tunjuk: boolean; hp?: boolean; m: Bahan}> = ({side, sh, el, tunjuk, hp = false, m}) => {
  const g = useMemo(() => ({
    atas: lonjong([[-0.262, 0.032, 0.032], [-0.25, 0.0395, 0.0395], [-0.15, 0.042, 0.043], [-0.05, 0.046, 0.046]], {nu: 20, nv: 12}),
    bawah: lonjong(LENGAN, {nu: 20, nv: 14}),
    baju: lonjong([[-0.168, 0.057, 0.06], [-0.166, 0.066, 0.069], [-0.1, 0.0655, 0.068], [-0.03, 0.064, 0.066], [0.022, 0.054, 0.055], [0.047, 0.03, 0.031], [0.053, 0.001, 0.001]], {nu: 26, nv: 26}),
    lipit: lonjong([[-0.17, 0.0665, 0.0695], [-0.146, 0.0672, 0.0702]], {nu: 26, nv: 2}),
  }), []);
  return (
    <group position={[side * 0.18, 1.222, -0.004]} rotation={[sh[0], 0, side * (sh[1] + 0.06)]}>
      <mesh geometry={g.baju} material={m.kain} castShadow /><mesh geometry={g.lipit} material={m.lipit} /><mesh geometry={g.atas} material={m.kulit} castShadow />
      <group position={[0, -0.255, 0]} rotation={[el, 0, 0]}>
        <mesh material={m.kulit} castShadow><sphereGeometry args={[0.0398, 20, 16]} /></mesh><mesh geometry={g.bawah} material={m.kulit} castShadow />
        {side === 1 && ( // the driver's watch, on the left wrist
          <group position={[0, -0.215, 0]}>
            <mesh material={m.hitam}><cylinderGeometry args={[0.031, 0.03, 0.02, 20]} /></mesh>
            <mesh position={[0.03, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.hitam}><cylinderGeometry args={[0.018, 0.018, 0.012, 20]} /></mesh>
            <mesh position={[0.0365, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.putih}><cylinderGeometry args={[0.0135, 0.0135, 0.001, 20]} /></mesh>
          </group>
        )}
        <group position={[0, -0.24, 0]}><Tangan side={side} tunjuk={tunjuk} hp={hp} genggam={0.42 + Math.min(Math.abs(el), 1) * 0.3} m={m} /></group>
      </group>
    </group>
  );
};

const Kaki: React.FC<{side: 1 | -1; hip: number; knee: number; m: Bahan}> = ({side, hip, knee, m}) => {
  const g = useMemo(() => ({
    paha: lonjong([[-0.385, 0.03, 0.03], [-0.365, 0.063, 0.0665], [-0.2, 0.074, 0.084], [-0.06, 0.083, 0.113], [0.02, 0.081, 0.1235], [0.045, 0.05, 0.08], [0.05, 0.001, 0.001]], {nu: 26, nv: 26}),
    betis: lonjong([[-0.345, 0.05, 0.056], [-0.343, 0.06, 0.066], [-0.2, 0.0605, 0.066], [-0.03, 0.063, 0.0665], [0.03, 0.055, 0.058], [0.058, 0.002, 0.002]], {nu: 26, nv: 26}),
    // the shoe, built standing on its heel and laid down: y runs from the heel to the toe
    sepatu: lonjong([[-0.082, 0.012, 0.012], [-0.074, 0.036, 0.036], [-0.02, 0.045, 0.047], [0.05, 0.047, 0.04], [0.12, 0.05, 0.034], [0.165, 0.037, 0.027], [0.182, 0.006, 0.006]], {e: 0.85, nu: 24, nv: 24}),
    sol: lonjong([[-0.087, 0.0005, 0.0005], [-0.086, 0.015, 0.011], [-0.076, 0.042, 0.012], [0.05, 0.051, 0.012], [0.125, 0.054, 0.012], [0.172, 0.04, 0.012], [0.19, 0.012, 0.01], [0.191, 0.0005, 0.0005]], {e: 0.55, nu: 24, nv: 20}),
  }), []);
  return (
    <group position={[side * 0.083, 0.79, 0]} rotation={[hip, 0, 0]}>
      <mesh geometry={g.paha} material={m.celana} castShadow />
      <group position={[0, -0.365, 0]} rotation={[knee, 0, 0]}>
        <mesh geometry={g.betis} material={m.celana} castShadow />
        <group position={[0, -0.372, 0.012]} rotation={[0, side * 0.12, 0]}><group rotation={[Math.PI / 2, 0, 0]}>
          <mesh geometry={g.sepatu} material={m.kilap} castShadow /><mesh geometry={g.sol} position={[0, 0, 0.041]} material={m.hitam} castShadow />
        </group></group>
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ the man
const buatBahan = () => {
  const kain = (depan: boolean) => { const t = new THREE.CanvasTexture(kainKemeja(depan)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return new THREE.MeshStandardMaterial({map: t, roughness: 0.85}); };
  return {
    kulit: bahan(W.kulit, 0.62), kelopak: bahan('#ab744e', 0.65), bibir: bahan(W.bibir, 0.55), garis: bahan('#6d3426', 0.7), mulut: bahan('#4a1518', 0.8), gigi: bahan('#fbf7ee', 0.35), lidah: bahan('#c9625c', 0.6),
    putih: bahan('#fdfcf8', 0.25), iris: bahan('#4a2a17', 0.2), pupil: bahan('#0c0908', 0.12), kilau: new THREE.MeshBasicMaterial({color: '#fff'}),
    rambut: bahan(W.rambut, 0.85), cepak: bahan('#2c211c', 0.95), depan: kain(true), belakang: kain(false), kain: bahan(W.kemeja, 0.85, 0, THREE.DoubleSide), lipit: bahan('#98bbdf', 0.85), kerah: bahan('#b7d2ee', 0.8, 0, THREE.DoubleSide),
    navy: bahan(W.navy, 0.75), navyTua: bahan(W.navyTua, 0.7), celana: bahan('#232c44', 0.85), kilap: bahan('#15161a', 0.22, 0.1, THREE.DoubleSide), hitam: bahan(W.hitam, 0.5), emas: bahan(W.emas, 0.35, 0.35), perak: bahan('#d4d7db', 0.3, 0.5),
  };
};
type Bahan = ReturnType<typeof buatBahan>;

export type TokohProps = {pose?: string; expr?: string; frame: number; u?: number; position?: V3; rotationY?: number; scale?: number; topi?: boolean};
export const Masinis: React.FC<TokohProps> = ({pose = 'berdiri', expr = 'biasa', frame, u = 0, position = [0, 0, 0], rotationY = 0, scale = 1, topi = true}) => {
  const m = useMemo(buatBahan, []), p = {...poseAt(pose, frame, u)};
  if (pose === 'menelepon') { p.sh = [[-1.6, 0.34], p.sh[1]]; p.el = [-2.2, p.el[1]]; }  // these arms are longer: this brings the phone to his ear
  const g = useMemo(() => {
    const uv = (q: V3): [number, number] => [q[0] / 0.6 + 0.5, (q[1] - 0.78) / 0.6];
    return {
      depan: lonjong(BADAN, {e: 0.88, a: () => [0, Math.PI], uv, nu: 32}), belakang: lonjong(BADAN, {e: 0.88, a: () => [Math.PI, TAU], uv, nu: 32}),
      pinggul: lonjong([[0.68, 0.004, 0.02], [0.705, 0.05, 0.07], [0.75, 0.13, 0.107], [0.79, 0.162, 0.1215], [0.835, 0.164, 0.126, 0.003]], {e: 0.88}), sabuk: lonjong([[0.812, 0.169, 0.131, 0.003], [0.845, 0.17, 0.132, 0.005]], {e: 0.88, nv: 2}),
      leher: lonjong([[1.29, 0.066, 0.064, -0.006], [1.33, 0.053, 0.053, -0.004], [1.4, 0.052, 0.052, 0.004]], {nu: 24, nv: 8}),
      // the stand of the collar and its two points, folded down over the chest
      kerah: lonjong([[1.31, 0.081, 0.077, -0.006], [1.362, 0.064, 0.063, -0.008]], {a: () => [Math.PI / 2 + 0.3, Math.PI / 2 + TAU - 0.3], nv: 4}),
      sayap: ([1, -1] as const).map((s) => lembar((a, b) => {
        const k = s > 0 ? a : 1 - a, x = s * (0.012 + 0.07 * k), y = 1.348 + 0.004 * k - b * (0.066 - 0.028 * k);
        return [x + s * b * 0.018, y, Math.max(zBadan(x + s * b * 0.018, Math.min(y, 1.335)), 0.056 - k * 0.055) + 0.009];
      }, 10, 6)),
    };
  }, []);
  const napas = 1 + Math.sin(frame * (p.br ? 0.5 : 0.1)) * (p.br ?? 0.006);
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <group position={[0, p.lie ? 0.14 : p.y ?? 0, p.lie ? 0.8 : 0]} rotation={[p.lie ? -Math.PI / 2 : 0, 0, 0]}>
        <Kaki side={1} hip={p.hip[0]} knee={p.knee[0]} m={m} /><Kaki side={-1} hip={p.hip[1]} knee={p.knee[1]} m={m} />
        <mesh geometry={g.pinggul} material={m.celana} castShadow />
        <group position={[0, 0.82, 0]} rotation={[p.lean ?? 0, 0, 0]}><group position={[0, -0.82, 0]}>
          <mesh geometry={g.sabuk} material={m.hitam} /><Box p={[0, 0.8285, 0.139]} s={[0.046, 0.03, 0.008]} c="#d9b252" m={0.4} r={0.3} />
          <group position={[0, 0.8, 0]} scale={[1, napas, napas]}><group position={[0, -0.8, 0]}>
            <mesh geometry={g.depan} material={m.depan} castShadow receiveShadow /><mesh geometry={g.belakang} material={m.belakang} castShadow receiveShadow />
            <mesh geometry={g.kerah} material={m.kerah} />{g.sayap.map((x, i) => <mesh key={i} geometry={x} material={m.kerah} castShadow />)}
            {/* shoulder boards: navy, three gold bars */}
            {[1, -1].map((s) => (
              <group key={s} position={[s * 0.142, 1.283, -0.006]} rotation={[0, 0, s * -0.56]}>
                <mesh material={m.navy} castShadow><boxGeometry args={[0.092, 0.01, 0.052]} /></mesh>
                {[0.012, 0.024, 0.036].map((x) => <mesh key={x} position={[s * x, 0.0055, 0]} material={m.emas}><boxGeometry args={[0.0062, 0.003, 0.052]} /></mesh>)}
                <mesh position={[s * -0.03, 0.006, 0]} material={m.emas}><cylinderGeometry args={[0.0065, 0.0065, 0.004, 14]} /></mesh>
              </group>
            ))}
            {/* the identity card clipped to his left pocket, and a pen */}
            <group position={[0.088, 1.06, zBadan(0.088, 1.06) + 0.008]} rotation={[0.03, 0.42, 0]}>
              <mesh material={m.gigi} castShadow><boxGeometry args={[0.044, 0.06, 0.003]} /></mesh><mesh position={[0, 0.02, 0.002]} material={m.navy}><boxGeometry args={[0.044, 0.014, 0.001]} /></mesh>
              <mesh position={[-0.009, -0.004, 0.002]} material={m.kelopak}><boxGeometry args={[0.016, 0.02, 0.001]} /></mesh><mesh position={[0, 0.036, 0]} material={m.perak}><boxGeometry args={[0.01, 0.014, 0.004]} /></mesh>
            </group>
            <mesh position={[0.118, 1.134, zBadan(0.118, 1.134) + 0.006]} material={m.navy}><capsuleGeometry args={[0.0034, 0.03, 4, 8]} /></mesh>
          </group></group>
          {/* the handheld radio on his belt */}
          <group position={[-0.172, 0.835, 0.02]} rotation={[0, 0, 0.04]}>
            <mesh material={m.hitam} castShadow><boxGeometry args={[0.03, 0.088, 0.046]} /></mesh><mesh position={[0, 0.075, -0.013]} material={m.hitam}><cylinderGeometry args={[0.004, 0.0055, 0.07, 10]} /></mesh>
          </group>
          <Lengan side={1} sh={p.sh[0]} el={p.el[0]} tunjuk={pose === 'menunjuk'} hp={pose === 'menelepon'} m={m} /><Lengan side={-1} sh={p.sh[1]} el={p.el[1]} tunjuk={false} m={m} />
          <mesh geometry={g.leher} material={m.kulit} castShadow />
          <group position={[0, 1.36, 0]} rotation={[p.pitch ?? 0, p.yaw ?? 0, 0]}><group position={[0, 0.165, 0.004]}><Kepala expr={expr} frame={frame} topi={topi} m={m} /></group></group>
        </group></group>
      </group>
    </group>
  );
};
