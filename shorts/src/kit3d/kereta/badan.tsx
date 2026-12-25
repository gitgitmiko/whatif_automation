import {useMemo} from 'react';
import * as THREE from 'three';
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Box, Mat, V3} from '../core';

// The tools the Indonesian trains (armada.tsx) are made of. A body is lofted through cross-sections along x and its
// livery is painted in metres on canvases projected from the side and from the front, so doors, windows and stripes
// sit where they do on the photographs. y = 0 is the rail top, the nose looks towards +x.

export type Sec = {x: number; hw: number; y0: number; y1: number; rz?: number; ry?: number; b?: number; t?: number};
// hw half width, y0/y1 floor and roof, rz/ry the shoulder's radius across and up, b tuck-in at the floor, t at the shoulder

const ARC = 7;
const ring = ({x, hw, y0, y1, rz = 0.3, ry = 0.3, b = 0, t = 0}: Sec): V3[] => {
  const half: [number, number][] = [[hw - b, y0], [hw, y0 + Math.min((y1 - y0) * 0.3, 0.6)]];
  for (let i = 0; i <= ARC; i++) {
    const a = (i / ARC) * Math.PI / 2;
    half.push([hw - t - rz + Math.cos(a) * rz, y1 - ry + Math.sin(a) * ry]);
  }
  return [...half.map(([z, y]) => [x, y, z] as V3), ...half.reverse().map(([z, y]) => [x, y, -z] as V3)];
};

type Sisi = 'kanan' | 'kiri' | 'depan' | 'belakang';
const SISI: Sisi[] = ['kanan', 'kiri', 'depan', 'belakang'];
const Y0 = 0.2, YH = 4.2, FW = 3.6;  // what a canvas covers: heights Y0..Y0+YH, a front FW wide

const loft = (secs: Sec[], muka: number) => {
  const rs = secs.map(ring), n = rs[0].length, xs = secs.map((s) => s.x), x0 = Math.min(...xs), L = Math.max(...xs) - x0;
  const mid = new THREE.Vector3(x0 + L / 2, (secs[0].y0 + Math.max(...secs.map((s) => s.y1))) / 2, 0);
  const tris: [V3, V3, V3][] = [];
  for (let i = 0; i + 1 < rs.length; i++) for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    tris.push([rs[i][j], rs[i][k], rs[i + 1][j]], [rs[i][k], rs[i + 1][k], rs[i + 1][j]]);
  }
  for (const r of [rs[0], rs[rs.length - 1]]) for (let j = 1; j + 1 < n; j++) tris.push([r[0], r[j], r[j + 1]]);
  const bin: Record<Sisi, V3[][]> = {kanan: [], kiri: [], depan: [], belakang: []};
  const v = (p: V3) => new THREE.Vector3(...p);
  for (const [a, b, c] of tris) {
    const nn = v(b).sub(v(a)).cross(v(c).sub(v(a)));
    if (nn.length() < 1e-9) continue;
    nn.normalize();
    const g = v(a).add(v(b)).add(v(c)).divideScalar(3);
    const out = nn.dot(g.clone().sub(mid)) >= 0;
    const nx = out ? nn.x : -nn.x;
    bin[nx > muka ? 'depan' : nx < -muka ? 'belakang' : g.z >= 0 ? 'kanan' : 'kiri'].push(out ? [a, b, c] : [a, c, b]);
  }
  const geo = new THREE.BufferGeometry(), pos: number[] = [], uv: number[] = [];
  SISI.forEach((s, i) => {
    const start = pos.length / 3;
    for (const t of bin[s]) for (const p of t) {
      pos.push(...p);
      uv.push(s === 'depan' ? 0.5 - p[2] / FW : s === 'belakang' ? 0.5 + p[2] / FW : (p[0] - x0) / L, (p[1] - Y0) / YH);
    }
    geo.addGroup(start, pos.length / 3 - start, i);
  });
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return {geo: toCreasedNormals(geo, 0.55), x0, L};
};

// The brush of one canvas, in metres. Side canvases: x as in the body; front canvases: x to the viewer's right.
export class Kuas {
  kaca_: [number, number, number, number, number][] = [];
  constructor(public g: CanvasRenderingContext2D, public x0: number, public x1: number, private balik: boolean) {}
  rata(c: string) { this.g.fillStyle = c; this.g.fillRect(this.x0 - 1, Y0 - 1, this.x1 - this.x0 + 2, YH + 2); }
  // a full-length band between two heights
  pita(y0: number, y1: number, c: string, x0 = this.x0 - 1, x1 = this.x1 + 1) { this.g.fillStyle = c; this.g.fillRect(x0, y0, x1 - x0, y1 - y0); }
  kotak(x: number, y: number, w: number, h: number, c: string, r = 0) { this.g.fillStyle = c; this.g.beginPath(); this.g.roundRect(x, y, w, h, r); this.g.fill(); }
  garis(x: number, y: number, w: number, h: number, c: string, lw = 0.03, r = 0) { this.g.strokeStyle = c; this.g.lineWidth = lw; this.g.beginPath(); this.g.roundRect(x, y, w, h, r); this.g.stroke(); }
  // glass: a dark pane with a sky glint; glows when the train is lit
  kaca(x: number, y: number, w: number, h: number, r = 0.08, c = '#18222d') {
    this.kotak(x, y, w, h, c, r);
    this.g.save(); this.g.beginPath(); this.g.roundRect(x, y, w, h, r); this.g.clip();
    this.bidang([[x + w * 0.1, y], [x + w * 0.4, y], [x + w * 0.75, y + h], [x + w * 0.45, y + h]], 'rgba(190,215,235,0.13)');
    this.g.restore();
    this.kaca_.push([x, y, w, h, r]);
  }
  bidang(p: [number, number][], c: string) { this.g.fillStyle = c; this.g.beginPath(); p.forEach(([x, y], i) => (i ? this.g.lineTo(x, y) : this.g.moveTo(x, y))); this.g.fill(); }
  // a ribbon along a smooth curve through points
  lengkung(p: [number, number][], c: string, lw: number) {
    const g = this.g; g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.beginPath(); g.moveTo(...p[0]);
    for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2);
    g.lineTo(...p[p.length - 1]); g.stroke();
  }
  teks(s: string, x: number, y: number, h: number, c: string, miring = false) {
    const g = this.g; g.save(); g.translate(x, y); g.scale((this.balik ? -h : h) / 100, -h / 100);
    g.fillStyle = c; g.font = `${miring ? 'italic ' : ''}bold 130px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore();
  }
}
type Cat = (k: Kuas) => void;
export type Livery = {samping: Cat; depan?: Cat; belakang?: Cat};

const kanvas = (x0: number, x1: number, cat: Cat, balik: boolean) => {
  const w = x1 - x0, W = w > 6 ? 2048 : 1024, H = 512;
  const buat = (f: (g: CanvasRenderingContext2D) => void, bagi = 1) => {
    const c = document.createElement('canvas'), W1 = W / bagi, H1 = H / bagi; c.width = W1; c.height = H1;
    const g = c.getContext('2d')!; g.setTransform(W1 / w, 0, 0, -H1 / YH, -x0 * W1 / w, (Y0 + YH) * H1 / YH); f(g);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  let k!: Kuas;
  const map = buat((g) => { k = new Kuas(g, x0, x1, balik); cat(k); });
  const nyala = buat((g) => { g.fillStyle = '#000'; g.fillRect(x0, Y0, w, YH); g.fillStyle = '#ffd890'; k.kaca_.forEach((r) => { g.beginPath(); g.roundRect(...r); g.fill(); }); }, 4);  // the glow is soft: a quarter of the size
  return {map, nyala};
};

const cache = new Map<string, {geo: THREE.BufferGeometry; tex: ReturnType<typeof kanvas>[]}>();
// One painted body. id names it in the cache: the same id must always be the same shape and paint.
export const Badan: React.FC<{id: string; secs: Sec[]; cat: Livery; lit?: boolean; m?: number; r?: number; muka?: number}> = ({id, secs, cat, lit = false, m = 0.15, r = 0.38, muka = 0.35}) => {
  const {geo, tex} = useMemo(() => {
    if (!cache.has(id)) {
      const {geo, x0, L} = loft(secs, muka), d = cat.depan ?? cat.samping;
      cache.set(id, {geo, tex: [kanvas(x0, x0 + L, cat.samping, false), kanvas(x0, x0 + L, cat.samping, true),
        kanvas(-FW / 2, FW / 2, d, false), kanvas(-FW / 2, FW / 2, cat.belakang ?? d, false)]});
    }
    return cache.get(id)!;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      {tex.map((t, i) => <meshStandardMaterial key={i} attach={`material-${i}`} map={t.map} emissiveMap={t.nyala} emissive="#ffffff" emissiveIntensity={lit ? 0.9 : 0} metalness={m} roughness={r} />)}
    </mesh>
  );
};
// a loft in one plain colour
export const Polos: React.FC<{secs: Sec[]; c: string; m?: number; r?: number}> = ({secs, c, m, r}) => {
  const id = JSON.stringify(secs);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const geo = useMemo(() => loft(secs, 2).geo, [id]);
  return <mesh geometry={geo} castShadow receiveShadow><Mat c={c} m={m} r={r} /></mesh>;
};

// ------------------------------------------------------------------ parts
export const RODA = 0.46, REL_Z = 0.75;
export const Tabung: React.FC<{p: V3; r: number; l: number; c: string; sumbu?: 'x' | 'y' | 'z'; r2?: number; m?: number; n?: number}> = ({p, r, l, c, sumbu = 'z', r2 = r, m = 0.4, n = 20}) => (
  <mesh position={p} rotation={sumbu === 'z' ? [Math.PI / 2, 0, 0] : sumbu === 'x' ? [0, 0, -Math.PI / 2] : [0, 0, 0]} castShadow>
    <cylinderGeometry args={[r2, r, l, n]} /><Mat c={c} m={m} r={0.45} />
  </mesh>
);
export const Roda: React.FC<{x: number; spin: number; r?: number}> = ({x, spin, r = RODA}) => (
  <group position={[x, r, 0]} rotation={[0, 0, -spin * RODA / r]}>
    <Tabung p={[0, 0, 0]} r={0.08} l={1.7} c="#4a4d52" />
    {[-1, 1].map((s) => (
      <group key={s} position={[0, 0, s * REL_Z]}>
        <Tabung p={[0, 0, 0]} r={r} l={0.13} c="#8d929a" m={0.7} n={28} />
        <Tabung p={[0, 0, -s * 0.085]} r={r + 0.03} l={0.035} c="#6f747b" m={0.7} n={28} />
        <Tabung p={[0, 0, s * 0.03]} r={r * 0.72} l={0.1} c="#3a3d42" n={24} />
        {[0, 1, 2].map((k) => <Tabung key={k} p={[Math.cos(k * 2.09) * r * 0.45, Math.sin(k * 2.09) * r * 0.45, s * 0.07]} r={r * 0.11} l={0.05} c="#15171a" n={10} />)}
      </group>
    ))}
  </group>
);
// a bogie with n axles: side frames, axle boxes, coil springs
export const Bogi: React.FC<{x: number; spin: number; n?: 2 | 3; c?: string}> = ({x, spin, n = 2, c = '#2b2e33'}) => {
  const j = n === 3 ? 1.65 : 2.2, ax = Array.from({length: n}, (_, i) => (i - (n - 1) / 2) * j), pj = j * (n - 1);
  return (
    <group position={[x, 0, 0]}>
      {ax.map((a) => <Roda key={a} x={a} spin={spin} />)}
      {[-1, 1].map((s) => (
        <group key={s} position={[0, 0, s * 1.0]}>
          <Box p={[0, 0.62, 0]} s={[pj + 0.3, 0.2, 0.14]} c={c} m={0.3} />
          <Box p={[0, 0.5, 0]} s={[pj * 0.4, 0.22, 0.16]} c={c} m={0.3} />
          {ax.map((a) => (
            <group key={a}>
              <Box p={[a, 0.46, 0.04]} s={[0.34, 0.3, 0.2]} c="#3d4147" m={0.4} />
              <Tabung p={[a, 0.46, 0.15]} r={0.1} l={0.05} c="#6b7078" n={12} />
            </group>
          ))}
          {ax.slice(1).map((a) => <Tabung key={a} p={[a - j / 2, 0.8, 0.02]} r={0.13} l={0.26} c="#565b63" sumbu="y" n={12} />)}
        </group>
      ))}
      <Box p={[0, 0.72, 0]} s={[0.5, 0.2, 1.9]} c={c} />
    </group>
  );
};
// a lamp on a face, looking +x
export const Lampu: React.FC<{p: V3; r?: number; c?: string; ei?: number; bingkai?: string}> = ({p, r = 0.11, c = '#fff4d0', ei = 2.2, bingkai = '#c9ccd0'}) => (
  <group position={p}>
    <Tabung p={[-0.03, 0, 0]} r={r * 1.25} l={0.08} c={bingkai} sumbu="x" />
    <mesh position={[0.02, 0, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[r, 20]} /><Mat c={c} e={c} ei={ei} /></mesh>
  </group>
);
export const Sorot: React.FC<{x: number; y: number; lit: boolean}> = ({x, y, lit}) => <>{lit && <pointLight position={[x + 7, y, 0]} intensity={200} distance={45} color="#fff2c8" />}</>;
export const Kopler: React.FC<{x: number}> = ({x}) => (
  <group position={[x, 0.78, 0]}>
    <Box p={[-0.1, 0, 0]} s={[0.6, 0.2, 0.24]} c="#25272b" m={0.4} />
    <Box p={[0.24, 0, 0]} s={[0.26, 0.32, 0.34]} c="#33363b" m={0.4} />
  </group>
);
// the red pilot of a KAI locomotive: a panel under the face and a V-shaped plough almost on the rails
export const Sekop: React.FC<{x: number; c?: string; hw?: number; y1?: number}> = ({x, c = '#c8202a', hw = 1.25, y1 = 1.12}) => (
  <>
    <Box p={[x - 0.08, (y1 + 0.45) / 2, 0]} s={[0.14, y1 - 0.45, hw * 2]} c={c} r={0.5} />
    {[-1, 1].map((s) => <Box key={s} p={[x + 0.16, 0.32, s * hw * 0.42]} s={[0.08, 0.42, hw * 0.9]} c={c} r={0.5} rot={[0, s * 0.3, 0.35]} />)}
  </>
);
export const Pagar: React.FC<{x0: number; x1: number; z: number; y?: number; h?: number; c?: string}> = ({x0, x1, z, y = 1.15, h = 0.95, c = '#d9dcdf'}) => (
  <>
    <Tabung p={[(x0 + x1) / 2, y + h, z]} r={0.022} l={Math.abs(x1 - x0)} c={c} sumbu="x" n={8} />
    {Array.from({length: Math.max(2, Math.round(Math.abs(x1 - x0) / 1.7) + 1)}, (_, i, a = Math.max(1, Math.round(Math.abs(x1 - x0) / 1.7))) => (
      <Tabung key={i} p={[x0 + ((x1 - x0) * i) / a, y + h / 2, z]} r={0.022} l={h} c={c} sumbu="y" n={8} />
    ))}
  </>
);
export const Tangga: React.FC<{x: number; z: number}> = ({x, z}) => <>{[0.35, 0.65, 0.95].map((y) => <Box key={y} p={[x, y, z]} s={[0.5, 0.05, 0.22]} c="#8a8e94" m={0.4} />)}</>;
export const Panto: React.FC<{x: number; y: number; c?: string; kabel?: number}> = ({x, y, c = '#8c2a2a', kabel = 5.0}) => {
  const h = kabel - y, a = Math.atan2(h / 2, 0.85), l = Math.hypot(h / 2, 0.85);
  return (
    <group position={[x, y, 0]}>
      {[-0.5, 0.5].map((z) => <Box key={z} p={[0, 0.08, z]} s={[1.7, 0.08, 0.08]} c="#4a4d52" />)}
      {[-0.35, 0.35].map((z) => (
        <group key={z}>
          <Box p={[0.05, 0.1 + h / 4, z]} s={[l, 0.06, 0.06]} c={c} rot={[0, 0, -a]} />
          <Box p={[0.05, 0.05 + (h * 3) / 4, z * 0.8]} s={[l, 0.05, 0.05]} c={c} rot={[0, 0, a]} />
        </group>
      ))}
      <Box p={[0.45, h, 0]} s={[0.3, 0.05, 1.7]} c="#2a2c30" />
    </group>
  );
};
// a roof air conditioner
export const Ac: React.FC<{x: number; y: number; l?: number; w?: number; h?: number; c?: string}> = ({x, y, l = 3.2, w = 1.7, h = 0.32, c = '#a9aeb4'}) => (
  <group position={[x, y, 0]}>
    <Box p={[0, h / 2, 0]} s={[l, h, w]} c={c} m={0.2} />
    {[-0.25, 0.25].map((k) => <Tabung key={k} p={[k * l, h + 0.01, 0]} r={w * 0.3} l={0.03} c="#5d6269" sumbu="y" />)}
  </group>
);
// boxes hung under the floor: [x, length] each
export const Kolong: React.FC<{isi: [number, number][]; w?: number; c?: string}> = ({isi, w = 2.3, c = '#3b3f45'}) => (
  <>{isi.map(([x, l]) => <Box key={x} p={[x, 0.72, 0]} s={[l, 0.56, w]} c={c} m={0.2} />)}</>
);
