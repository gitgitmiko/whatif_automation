import {useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Box, Many, V3, rand} from '../../kit3d/core';
import {Bangunan, BanyakBangunan, JenisBangunan, Letak} from '../../kit3d/bangunan';
import {UnitKereta} from '../../kit3d/kereta/armada';
import {Hero3D, Pose} from '../../kit3d/person';
import {Warung} from '../../kit3d/warung';
import {Trees, makeTextures} from '../../mekanisme/dunia';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Diri, lukis, tanganDi} from './kardus_keripik_gembung';
import {cl, mix, pose, raih, sm, tokohDari} from './tikungan_rel_kampung';

// Pak Wiryo, the school's caretaker, and his bucket. This file holds what the story's ten shots share, in metres:
// the primary school (its back wall at z = -1, facing +z; its gate at z = -21.7 on a street along z = -26.5, a warung
// across it), the lot behind it (z 0-10) with Pak Gito's rubbish heap at P, a low wire fence at z = 10, dry cogon grass
// and a single track along z = ZR on which the tank train runs towards +x; fire, smoke, steam, water and the bucket.
// beat 1: low at the heap, the water arching in from the right; 2: Pak Wiryo, blank faced, two sour neighbours behind;
// 3: over the school's roof, him trotting to another thread of smoke.

// Far out along the story's sunlight (it always shines towards the world's origin), low: a late afternoon sun.
export const O: V3 = [-3600, 2100, 2700];
export const L = ([x, y, z]: V3): V3 => [O[0] + x, O[1] + y, O[2] + z];
export const wiryo = (s: ShotIn): Hero3D => tokohDari(s, /wiryo/i, 0);
export const gito = (s: ShotIn): Hero3D => tokohDari(s, /gito/i, 1);
export const masinis = (s: ShotIn): Hero3D => tokohDari(s, /masinis/i, 2);
export const fr = (s: ShotIn) => Math.round(s.tl * 30);
export const P: V3 = [2.2, 0, 6.6], P2: V3 = [-7.4, 0, 7.4];
export const ZF = 10, ZR = 15.7, YR = 0.7;  // the fence, the track's centre, the rail's top
const cache = new Map<string, unknown>();
export const sekali = <T,>(k: string, f: () => T): T => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k) as T; };
export const Inst: React.FC<{m: THREE.Matrix4[]; children: React.ReactNode; shadow?: boolean; urut?: number}> = ({m, children, shadow = false, urut}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => { if (!ref.current) return; m.forEach((x, i) => ref.current!.setMatrixAt(i, x)); ref.current.instanceMatrix.needsUpdate = true; }, [m]);
  return m.length ? <instancedMesh key={m.length} ref={ref} args={[undefined, undefined, m.length]} castShadow={shadow} receiveShadow={shadow} frustumCulled={false} renderOrder={urut}>{children}</instancedMesh> : null;
};
export const M = (p: V3, r: V3 = [0, 0, 0], s: V3 = [1, 1, 1]) => new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s));

// ------------------------------------------------------------------ smoke and steam: soft puffs that face the lens
export type Kepulan = {p: V3; s: number; o: number; r?: number};
const TEKS_ASAP = () => sekali('asap', () => [0, 1, 2, 3].map((k) => lukis(256, 256, (g) => {
  for (let i = 0; i < 30; i++) {
    const a = rand(i + k * 50) * 6.28, d = 62 * Math.sqrt(rand(i + k * 50 + 9)), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, r = 30 + rand(i + k * 50 + 20) * 34, q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, 'rgba(255,255,255,0.34)'); q.addColorStop(0.6, 'rgba(255,255,255,0.15)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
  }
  g.globalCompositeOperation = 'source-atop'; const q = g.createLinearGradient(60, 50, 190, 215);
  q.addColorStop(0, 'rgba(255,250,238,0.9)'); q.addColorStop(0.55, 'rgba(238,233,228,0.75)'); q.addColorStop(1, 'rgba(186,186,196,0.9)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256);
})));
export const Kepul: React.FC<{b: Kepulan[]; c?: string}> = ({b, c = '#ffffff'}) => (
  <>{b.map((q, i) => <sprite key={i} position={q.p} scale={[q.s, q.s, 1]} visible={q.o > 0.01}><spriteMaterial map={TEKS_ASAP()[i % 4]} color={c} opacity={Math.min(q.o, 1)} transparent depthWrite={false} rotation={(q.r ?? 0) + i * 1.3} toneMapped={false} /></sprite>)}</>
);
// a thread or a plume of smoke rising from p; c: how far it leans per metre of height
type Kolom = {n?: number; h?: number; r?: number; o?: number; c?: [number, number]; umur?: number};
export const kolom = (p: V3, tl: number, {n = 18, h = 6, r = 0.5, o = 0.6, c = [0.25, 0], umur = 3.4}: Kolom = {}): Kepulan[] => Array.from({length: n}, (_, i) => {
  const k = (tl / umur + i / n + rand(i) * 0.03) % 1, g = 0.12 * r + k * r * 0.9;
  return {p: [p[0] + c[0] * h * k ** 1.3 + Math.sin(i * 2.1 + tl * 0.8) * g, p[1] + h * k, p[2] + c[1] * h * k ** 1.3 + Math.cos(i * 1.7 + tl * 0.7) * g], s: r * (0.7 + 3.1 * k), o: o * Math.min(k * 9, 1) * (1 - k) ** 0.75, r: tl * 0.25 * (i % 2 ? 1 : -1)};
});
// a bank of smoke filling a box, rolling along arus
type Gumpalan = {n?: number; s?: number; o?: number; arus?: V3; seed?: number};
export const gumpalan = (a: V3, b: V3, tl: number, {n = 60, s = 4.5, o = 0.85, arus = [0.6, 0.25, 0.3], seed = 0}: Gumpalan = {}): Kepulan[] => Array.from({length: n}, (_, i) => {
  const umur = 5 + rand(i + seed) * 3, k = (rand(i + seed + 200) + tl / umur) % 1, q = (k - 0.5) * umur;
  const g = s * (0.7 + 0.6 * rand(i + seed + 900)) * (0.75 + 0.45 * k);  // kept high enough for the ground not to cut a puff off in a straight line
  return {p: [mix(a[0], b[0], rand(i + seed + 400)) + arus[0] * q, Math.max(mix(a[1], b[1], rand(i + seed + 600) ** 1.5) + arus[1] * q, 0.36 * g), mix(a[2], b[2], rand(i + seed + 800)) + arus[2] * q], s: g, o: o * Math.min(Math.sin(Math.PI * k) * 2.2, 1), r: tl * 0.12 * (i % 2 ? 1 : -1)};
});

// ------------------------------------------------------------------ fire: tongues in three colours, one inside the other
export type Lidah = {p: V3; w: number; h: number};
const lidahGeo = () => sekali('lidah', () => new THREE.LatheGeometry(Array.from({length: 17}, (_, i) => { const y = i / 16; return new THREE.Vector2(0.5 * Math.sin(Math.PI * Math.min(y * 0.88 + 0.12, 1) ** 0.72) * (1 - y * 0.35) + 0.0005, y); }), 14));
const WARNA_API: [string, number, number, number, number][] = [['#ff4d10', 1, 1, 0, 0.88], ['#ff9a1a', 0.7, 0.76, 0.02, 0.95], ['#ffe67a', 0.4, 0.5, 0.045, 1]];
export const Api: React.FC<{di: Lidah[]; tl: number; cahaya?: V3; kuat?: number; condong?: [number, number]}> = ({di, tl, cahaya, kuat = 1, condong = [0, 0]}) => {
  const buat = (kw: number, kh: number, maju: number) => di.filter((x) => x.h > 0.015).map((x, i) => {
    const g = 0.78 + 0.24 * Math.sin(tl * 13 + i * 2.4) + 0.14 * Math.sin(tl * 23 + i * 5.1), h = x.h * kh * g, m = new THREE.Matrix4();
    m.set(x.w * kw, (condong[0] + 0.2 * Math.sin(tl * 8 + i * 1.9)) * h, 0, x.p[0], 0, h, 0, x.p[1], 0, (condong[1] + 0.16 * Math.cos(tl * 9 + i * 2.7)) * h, x.w * kw, x.p[2] + maju, 0, 0, 0, 1);
    return m;
  });
  return (
    <group>
      {WARNA_API.map(([c, kw, kh, z, o], j) => <Inst key={c} m={buat(kw, kh, z)} urut={j + 1}><primitive object={lidahGeo()} attach="geometry" /><meshBasicMaterial color={c} toneMapped={false} transparent opacity={o} depthWrite={j === 2} /></Inst>)}
      {cahaya && kuat > 0.02 && <pointLight position={cahaya} color="#ff8a30" intensity={(3.4 + 0.9 * Math.sin(tl * 17) + 0.6 * Math.sin(tl * 29)) * kuat} distance={7} />}
    </group>
  );
};
// the heap's own fire: k how big (1 = ankle to shin high)
export const apiTumpukan = (p: V3, k: number, n = 9): Lidah[] => Array.from({length: n}, (_, i) => { const a = i * 2.4, d = 0.1 + 0.34 * rand(i + 3); return {p: [p[0] + Math.cos(a) * d, p[1] + 0.33 - d * 0.28, p[2] + Math.sin(a) * d] as V3, w: (0.19 + 0.1 * rand(i)) * Math.min(k * 1.6, 1.2), h: (0.42 + 0.34 * rand(i + 40)) * (1.25 - d) * k}; });
export const Bara: React.FC<{p: V3; tl: number; n?: number; r?: number; h?: number}> = ({p, tl, n = 16, r = 0.4, h = 1.3}) => {
  const at = Array.from({length: n}, (_, i) => { const k = (tl * (0.5 + rand(i) * 0.5) + rand(i + 20)) % 1, s = 0.011 * (1 - k); return {p: [p[0] + (rand(i + 7) - 0.5) * r * 2 + Math.sin(tl * 4 + i) * 0.08, p[1] + 0.3 + k * h, p[2] + (rand(i + 8) - 0.5) * r * 2] as V3, s: [s, s, s] as V3}; });
  return <Many at={at}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#ffb13a" toneMapped={false} /></Many>;
};

// ------------------------------------------------------------------ the heap of leaves and cardboard
export const daunGeo = () => sekali('daun', () => {
  const s = new THREE.Shape(); s.moveTo(0, -0.5); s.quadraticCurveTo(0.34, -0.1, 0, 0.5); s.quadraticCurveTo(-0.34, -0.1, 0, -0.5);
  const g = new THREE.ShapeGeometry(s, 6), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, 1.5 * q.getX(i) ** 2 - 0.14 * q.getY(i) ** 2);
  g.computeVertexNormals(); return g;
});
export const WARNA_DAUN = ['#b8722c', '#d79a3a', '#8a5426', '#9a8a3a'];
export const Tumpukan: React.FC<{p: V3; basah?: boolean; s?: number; kardus?: boolean}> = ({p, basah, s = 1, kardus = true}) => {
  const m = useMemo(() => WARNA_DAUN.map((_, c) => Array.from({length: 105}, (__, i) => {
    const j = i * 4 + c, a = rand(j) * 6.28, d = Math.sqrt(rand(j + 500)) * 0.88, k = 0.11 + rand(j + 900) * 0.07, y = 0.37 * Math.sqrt(Math.max(1 - (d / 0.8) ** 2, 0)) + 0.02;
    return M([Math.cos(a) * d, y + rand(j + 60) * 0.03, Math.sin(a) * d], [-Math.PI / 2 + (rand(j + 1) - 0.5) * 1.3, (rand(j + 2) - 0.5) * 1.1, rand(j + 3) * 6.28], [k, k * 1.35, k]);
  })), []);
  const g = (c: string) => (basah ? `#${new THREE.Color(c).lerp(new THREE.Color('#1d1915'), 0.62).getHexString()}` : c);
  return (
    <group position={p} scale={s}>
      <mesh scale={[0.8, 0.35, 0.8]} castShadow receiveShadow><sphereGeometry args={[1, 24, 14, 0, 6.3, 0, 1.6]} /><meshStandardMaterial color={g('#7a4d26')} roughness={1} /></mesh>
      {m.map((x, c) => <Inst key={c} m={x} shadow><primitive object={daunGeo()} attach="geometry" /><meshStandardMaterial color={g(WARNA_DAUN[c])} roughness={basah ? 0.35 : 0.9} side={THREE.DoubleSide} /></Inst>)}
      {kardus && (
        <>
          <Box p={[-0.42, 0.24, 0.26]} s={[0.46, 0.3, 0.32]} c={g('#c99a5c')} r={0.95} rot={[0.25, 0.5, -0.3]} /><Box p={[-0.42, 0.245, 0.262]} s={[0.465, 0.05, 0.33]} c={g('#e6d3a8')} r={0.8} rot={[0.25, 0.5, -0.3]} />
          <Box p={[0.47, 0.2, 0.12]} s={[0.36, 0.26, 0.3]} c={g('#b9884c')} r={0.95} rot={[-0.1, -0.5, 0.42]} /><Box p={[0.1, 0.1, 0.72]} s={[0.5, 0.014, 0.36]} c={g('#d3a768')} r={0.95} rot={[0.12, 0.3, 0.06]} />
        </>
      )}
      {basah && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.021, 0.1]}><circleGeometry args={[1.25, 30]} /><meshStandardMaterial color="#4a3a28" roughness={0.12} transparent opacity={0.75} /></mesh>}
    </group>
  );
};
// scorched ground: [x, z, radius] patches
const hangusTeks = () => sekali('hangus', () => lukis(512, 512, (g) => {
  for (let i = 0; i < 130; i++) {
    const a = rand(i) * 6.28, d = 185 * Math.sqrt(rand(i + 200)), x = 256 + Math.cos(a) * d, y = 256 + Math.sin(a) * d, r = 26 + rand(i + 400) * 44, q = g.createRadialGradient(x, y, 0, x, y, r);
    q.addColorStop(0, 'rgba(44,36,30,0.75)'); q.addColorStop(0.6, 'rgba(44,36,30,0.5)'); q.addColorStop(1, 'rgba(44,36,30,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512);
  }
  // ash and charred stubble
  g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 26; i++) { const x = rand(i + 7) * 512, y = rand(i + 70) * 512, r = 16 + rand(i + 700) * 40, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(150,140,130,0.4)'); q.addColorStop(1, 'rgba(150,140,130,0)'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = i % 3 ? 'rgba(18,14,11,0.7)' : 'rgba(176,164,150,0.5)'; g.fillRect(rand(i + 30) * 512, rand(i + 3000) * 512, 1.5, 2 + rand(i + 60) * 6); }
}));
export const Hangus: React.FC<{di: [number, number, number][]}> = ({di}) => <>{di.map(([x, z, r], i) => <mesh key={i} rotation={[-Math.PI / 2, 0, i * 1.9]} position={[x, 0.016 + i * 0.0015, z]} scale={r * 1.15} receiveShadow renderOrder={-1}><planeGeometry args={[2, 2]} /><meshStandardMaterial map={hangusTeks()} transparent depthWrite={false} roughness={1} /></mesh>)}</>;
export const JEJAK_API: [number, number, number][] = [[2.2, 6.6, 1.5], [2.4, 8.3, 1.3], [2.7, 9.9, 1.6], [3, 11.5, 1.9], [1.4, 12.2, 1.5], [4.4, 12.4, 1.5], [0.2, 12.6, 1.2], [5.6, 12.5, 1.1]];

// ------------------------------------------------------------------ cogon grass, dry, its white plumes
const helai = (v: number) => {
  const pos: number[] = [], col: number[] = [], A = new THREE.Color('#8f7f3a'), B = new THREE.Color('#dcbf68'), C = new THREE.Color('#fff6e2');
  const tambah = (q: V3, c: THREE.Color) => { pos.push(...q); col.push(c.r, c.g, c.b); };
  for (let i = 0; i < 15; i++) {
    const j = i + v * 20, a = rand(j) * 6.28, h = 0.55 + rand(j + 300) * 0.5, d = 0.08 + rand(j + 600) * 0.3, w = 0.012, cx = Math.cos(a), cz = Math.sin(a), bulu = i % 5 === 0, ox = (rand(j + 50) - 0.5) * 0.22, oz = (rand(j + 70) - 0.5) * 0.22;
    const q = (k: number, s: number): V3 => [ox + cx * d * k * k - cz * s, h * k * (bulu ? 1.22 : 1), oz + cz * d * k * k + cx * s];
    for (let n = 0; n < 4; n++) {
      const k0 = n / 4, k1 = (n + 1) / 4, w0 = w * (1 - k0 * 0.85), w1 = w * (1 - k1 * 0.85), c0 = A.clone().lerp(B, k0), c1 = A.clone().lerp(B, k1);
      tambah(q(k0, -w0), c0); tambah(q(k0, w0), c0); tambah(q(k1, w1), c1); tambah(q(k0, -w0), c0); tambah(q(k1, w1), c1); tambah(q(k1, -w1), c1);
    }
    if (bulu) for (const e of [0, 1]) {
      const ex = e ? cx : -cz, ez = e ? cz : cx, r = (k: number, s: number): V3 => { const b = q(k, 0); return [b[0] + ex * s, b[1], b[2] + ez * s]; };
      for (const [k, s] of [[0.82, 0.008], [0.92, 0.03], [0.92, -0.03], [0.92, 0.03], [1.08, 0.004], [0.92, -0.03]]) tambah(r(k, s), C);
    }
  }
  return {pos, col};
};
const RUMPUN = () => sekali('rumpun', () => Array.from({length: 6}, (_, v) => helai(v)));
const TITIK_ILALANG = () => sekali('titik', () => {
  const o: V3[] = [];
  for (let x = -46; x < 46; x += 0.36) for (let z = 10.15; z < 13.3; z += 0.36) { const i = Math.round(x * 97 + z * 331); o.push([x + (rand(i) - 0.5) * 0.3, 0, z + (rand(i + 1) - 0.5) * 0.3]); }
  for (let i = 0; i < 620; i++) o.push([-46 + rand(i) * 92, 0, 18.6 + rand(i + 800) * 4.2]);
  for (let i = 0; i < 260; i++) o.push([-46 + rand(i + 40) * 92, 0, 9.9 - rand(i + 90) ** 2 * 1.5]);
  for (let i = 0; i < 90; i++) o.push([14.5 + rand(i + 3) * 18, 0, 1 + rand(i + 71) * 8], [-14.5 - rand(i + 5) * 18, 0, 1 + rand(i + 77) * 8]);
  return o;
});
export type Kotak = [x1: number, x2: number, z1: number, z2: number];
// rebah 0-1.3: how far the wind lays it over, towards the track; kosong: where none grows
// sisa: how much of the tuft at p still stands (0 = burnt away); tambah: more tufts, [x, z, size]
const Ilalang: React.FC<{tl: number; rebah: number; kosong: Kotak[]; sisa?: (p: V3) => number; tambah?: V3[]}> = ({tl, rebah, kosong, sisa, tambah}) => {
  const kunci = JSON.stringify(kosong);
  const m = useMemo(() => {
    const T = TITIK_ILALANG().filter(([x, , z]) => !kosong.some(([a, b, c, d]) => x > a && x < b && z > c && z < d)), ada = (p: V3) => Math.max(sisa ? sisa(p) : 1, 0.001);
    return Array.from({length: 6}, (_, v) => [
      ...T.filter((__, i) => i % 6 === v).map((p, i) => { const k = (0.8 + rand(i * 7 + v) * 0.45) * ada(p); return M(p, [0, 0, 0], [k, k, k]); }),
      ...(tambah ?? []).filter((__, i) => i % 6 === v).map(([x, z, g]) => { const p: V3 = [x, 0, z], k = ada(p); return M(p, [0, x * 9 + z * 5, 0], [1.1 * g * k, g * k, 1.1 * g * k]); }),
    ]);
  }, [kunci, sisa, tambah]);  // eslint-disable-line react-hooks/exhaustive-deps
  const geo = useMemo(() => RUMPUN().map(({pos, col}, v) => {
    const q = new Float32Array(pos.length), n = new Float32Array(pos.length), b = rebah * (1 + 0.16 * Math.sin(tl * 9 + v * 1.7)) + 0.05 * Math.sin(tl * 2 + v);
    for (let i = 0; i < pos.length; i += 3) { const y = pos[i + 1], k = y ** 1.5 * b; q[i] = pos[i] + k * 0.12 * Math.sin(v); q[i + 1] = y * (1 - 0.36 * Math.min(b, 1.3) * Math.min(y, 1)); q[i + 2] = pos[i + 2] + k * 0.95; n[i + 1] = 0.9; n[i + 2] = 0.4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  }), [tl, rebah]);
  useEffect(() => () => geo.forEach((g) => g.dispose()), [geo]);
  return <>{m.map((x, v) => <Inst key={v} m={x} shadow><primitive object={geo[v]} attach="geometry" /><meshStandardMaterial vertexColors roughness={0.9} side={THREE.DoubleSide} /></Inst>)}</>;
};

// ------------------------------------------------------------------ the place
export const TEKS = () => sekali('teks', () => {
  const t = makeTextures(); t.ballast.repeat.set(1, 1); t.grass.repeat.set(1, 1);
  const tanah = lukis(1024, 512, (g) => {
    g.fillStyle = '#a98a5a'; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 90; i++) { const x = rand(i) * 1024, y = rand(i + 100) * 512, r = 30 + rand(i + 200) * 80, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 3 ? 'rgba(128,138,62,0.55)' : 'rgba(196,164,108,0.6)'); q.addColorStop(1, 'rgba(128,138,62,0)'); g.fillStyle = q; g.fillRect(0, 0, 1024, 512); }
    for (let i = 0; i < 9000; i++) { const v = rand(i + 9); g.fillStyle = v > 0.55 ? 'rgba(108,128,46,0.6)' : v > 0.3 ? 'rgba(205,178,110,0.5)' : 'rgba(84,62,34,0.4)'; g.fillRect(rand(i) * 1024, rand(i + 5000) * 512, 1.3, 2 + rand(i + 70) * 4); }
  });
  // the fence's wire netting: one tile of 1 x 1 m
  const kawat = lukis(256, 256, (g) => {
    g.strokeStyle = 'rgba(190,196,200,0.95)'; g.lineWidth = 3;
    for (let i = -8; i <= 16; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 256, 256); g.stroke(); g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 - 256, 256); g.stroke(); }
  });
  kawat.wrapS = kawat.wrapT = THREE.RepeatWrapping; kawat.repeat.set(120, 1);
  return {...t, tanah, kawat};
});
const KERIKIL = () => sekali('kerikil', () => {
  const s = new THREE.Shape(); ([[-2.6, 0], [-1.75, YR - 0.26], [1.75, YR - 0.26], [2.6, 0]] as const).forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, {depth: 840, bevelEnabled: false}); g.translate(0, 0, -420); g.rotateY(Math.PI / 2); return g;
});
const BANTALAN = Array.from({length: 700}, (_, i) => ({p: [-227 + i * 0.65, YR - 0.24, ZR] as V3}));
export const Rel: React.FC = () => (
  <group>
    <mesh geometry={KERIKIL()} position={[0, 0, ZR]} receiveShadow><meshStandardMaterial map={TEKS().ballast} color="#d8cfc2" roughness={1} /></mesh>
    <Many at={BANTALAN}><boxGeometry args={[0.24, 0.16, 2.4]} /><meshStandardMaterial color="#a39a8c" roughness={1} /></Many>
    {[-0.75, 0.75].map((z) => <group key={z} position={[0, 0, ZR + z]}><Box p={[0, YR - 0.15, 0]} s={[840, 0.03, 0.14]} c="#7d5a44" m={0.3} /><Box p={[0, YR - 0.09, 0]} s={[840, 0.1, 0.03]} c="#7d5a44" m={0.3} /><Box p={[0, YR - 0.02, 0]} s={[840, 0.04, 0.072]} c="#e9e6e0" m={0.55} r={0.28} /></group>)}
  </group>
);
const TIANG = Array.from({length: 61}, (_, i) => ({p: [-60 + i * 2, 0.6, ZF] as V3}));
export const Pagar: React.FC = () => (
  <group>
    <Many at={TIANG} shadow><boxGeometry args={[0.09, 1.2, 0.09]} /><meshStandardMaterial color="#d8d2c4" roughness={0.9} /></Many>
    <mesh position={[0, 0.58, ZF]}><planeGeometry args={[120, 1]} /><meshStandardMaterial map={TEKS().kawat} transparent alphaTest={0.12} side={THREE.DoubleSide} metalness={0.3} roughness={0.5} /></mesh>
    {[0.1, 0.58, 1.09].map((y) => <Box key={y} p={[0, y, ZF + 0.05]} s={[120, 0.014, 0.014]} c="#c5cacd" m={0.4} shadow={false} />)}
  </group>
);
const RUMAH: [JenisBangunan, Letak[]][] = [
  ['tembokan', [{p: [-27, 0, -10], ry: 2.9, c: '#f4ddc0'}, {p: [29, 0, -33.5], ry: 0.05, c: '#cfe3d6'}, {p: [-34, 0, 38], ry: 2.6, c: '#f0d4cf'}, {p: [-17, 0, -35], ry: 0, c: '#f3e59a'}, {p: [52, 0, 40], ry: 3.4, c: '#cfdeea'}]],
  ['kampung', [{p: [27, 0, -9], ry: 3.3, c: '#a9c8dc'}, {p: [3, 0, 43], ry: 3.05, c: '#d9cfb8'}, {p: [-28, 0, -36], ry: 0.1, c: '#b9d4b4'}, {p: [-64, 0, 34], ry: 2.9, c: '#a9c8dc'}, {p: [-62, 0, -5], ry: 2, c: '#d9cfb8'}]],
  ['joglo', [{p: [38, 0, -12], ry: 3.2, c: '#f2d34a'}, {p: [24, 0, 40], ry: 2.9, c: '#efe2c0'}, {p: [-40, 0, -14], ry: 3, c: '#9fc9a8'}]],
];
// behind the track, across the street, and along the line beyond the kampung
const POHON = Array.from({length: 190}, (_, i) => {
  const h = 5 + rand(i) * 6, j = i % 5, x = -240 + rand(i + 300) * 480, jauh = j === 4;
  return {p: [jauh ? Math.sign(x) * (46 + Math.abs(x) * 0.8) : x, h * 0.62, jauh ? -2 - rand(i + 9) * 18 : j < 2 ? 50 + rand(i + 600) * 45 : -44 - rand(i + 600) * 50] as V3, s: [h * 0.42, h * 0.38, h * 0.42] as V3};
});
const BUKIT = [0, 1, 2].map((j) => Array.from({length: 15}, (_, i) => { const a = (i / 15) * 6.283 + j * 0.2 + rand(i + j * 20) * 0.15, r = [260, 350, 480][j], h = [24, 52, 95][j] * (0.7 + rand(i * 3 + j) * 0.6); return {p: [Math.cos(a) * r, -h * 0.15, Math.sin(a) * r] as V3, s: [[62, 88, 130][j], h, [62, 88, 130][j]] as V3}; }));
const MARKA = Array.from({length: 40}, (_, i) => ({p: [-98 + i * 5, 0.03, -26.6] as V3}));
export const Langit: React.FC = () => {
  const geo = sekali('langit', () => {
    const g = new THREE.SphereGeometry(1000, 40, 24), q = g.attributes.position, col: number[] = [], A = new THREE.Color('#4f93d6'), C = new THREE.Color('#a9d3ee'), B = new THREE.Color('#ffe0ae'), E = new THREE.Color('#ffcf86'), c = new THREE.Color(), d = new THREE.Vector3(...O).normalize(), v = new THREE.Vector3();
    for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i).normalize(); c.copy(B).lerp(C, Math.min(Math.max(v.y, 0) / 0.24, 1)).lerp(A, Math.min(Math.max(v.y - 0.14, 0) / 0.6, 1)).lerp(E, 0.6 * Math.max(v.dot(d), 0) ** 5); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
  });
  return <mesh geometry={geo}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} toneMapped={false} /></mesh>;
};
const DATAR: V3 = [-Math.PI / 2, 0, 0];
export type Tempat = {tl: number; rebah?: number; kosong?: Kotak[]; hangus?: boolean; tumpukan?: 'kering' | 'basah' | false; warung?: boolean; sisa?: (p: V3) => number; tambah?: V3[]};
export const Panggung: React.FC<Tempat> = ({tl, rebah = 0.1, kosong = [], hangus, tumpukan = 'kering', warung = true, sisa, tambah}) => {
  const t = TEKS();
  return (
    <group>
      <Langit />
      <mesh rotation={DATAR} position={[0, -0.04, 0]} receiveShadow><planeGeometry args={[1500, 1500]} /><meshStandardMaterial color="#9aa64e" roughness={1} /></mesh>
      {[-34, 0, 34].map((x) => <mesh key={x} rotation={DATAR} position={[x, 0, 5.2]} receiveShadow><planeGeometry args={[34, 17]} /><meshStandardMaterial map={t.tanah} roughness={1} /></mesh>)}
      {[-34, 0, 34].map((x) => <mesh key={x} rotation={DATAR} position={[x, -0.01, 21.2]} receiveShadow><planeGeometry args={[34, 15.2]} /><meshStandardMaterial map={t.tanah} color="#e4e6b4" roughness={1} /></mesh>)}
      {BUKIT.map((b, j) => <Many key={j} at={b}><sphereGeometry args={[1, 30, 16]} /><meshStandardMaterial color={['#8aa356', '#9aae86', '#b0b9b0'][j]} roughness={1} /></Many>)}
      {/* the street in front of the school */}
      <mesh rotation={DATAR} position={[0, 0, -27]} receiveShadow><planeGeometry args={[240, 13]} /><meshStandardMaterial color="#b9a071" roughness={1} /></mesh>
      <mesh rotation={DATAR} position={[0, 0.02, -26.6]} receiveShadow><planeGeometry args={[240, 5.6]} /><meshStandardMaterial color="#6b6a6a" roughness={0.95} /></mesh>
      <Many at={MARKA}><boxGeometry args={[2, 0.01, 0.12]} /><meshStandardMaterial color="#e9e4d4" roughness={0.9} /></Many>
      <Bangunan jenis="sekolah" position={[0, 0, -11]} rotationY={Math.PI} c="#f7dfae" />
      {RUMAH.map(([jenis, di]) => <BanyakBangunan key={jenis} jenis={jenis} di={di} />)}
      {warung && <Warung jenis="warung_kampung" nama="WARUNG BU SRI" penjual="nenek" position={[14, 0, -33.3]} frame={Math.round(tl * 30)} />}
      <Trees layout={POHON} />
      <Rel /><Pagar />
      <Ilalang tl={tl} rebah={rebah} kosong={hangus ? [...kosong, [-0.9, 6.4, 7.6, 13.6]] : kosong} sisa={sisa} tambah={tambah} />
      {hangus && <Hangus di={JEJAK_API} />}
      {tumpukan && <Tumpukan p={P} basah={tumpukan === 'basah'} />}
    </group>
  );
};
// the tank train, its nose at x = hidung, running towards +x; n wagons; goyang: how much they rock
export const LOK = 14.13, TANGKI = 12.6, SELA = 0.7;
export const KeretaTangki: React.FC<{hidung: number; n?: number; frame: number; goyang?: number; lit?: boolean}> = ({hidung, n = 8, frame, goyang = 0, lit}) => (
  <group position={[0, YR, ZR]}>
    <group position={[hidung - LOK / 2, 0, 0]}><UnitKereta nama="cc201" spin={hidung / 0.46} frame={frame} lit={lit} /></group>
    {Array.from({length: n}, (_, i) => <group key={i} position={[hidung - LOK - SELA - TANGKI / 2 - i * (TANGKI + SELA), 0, 0]} rotation={[goyang * Math.sin(frame * 0.16 + i * 1.3), 0, 0]}><UnitKereta nama="ketel" spin={hidung / 0.46} frame={frame} i={i} /></group>)}
  </group>
);
// a warm sheet before the lens: the afternoon's gold
const Hangat: React.FC<{cam: V3; at: V3}> = ({cam, at}) => {
  const a = new THREE.Vector3(...cam), n = new THREE.Vector3(...at).sub(a).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(a, new THREE.Vector3(...at), new THREE.Vector3(0, 1, 0)));
  return <mesh position={a.addScaledVector(n, 0.07)} quaternion={q} renderOrder={99}><planeGeometry args={[0.5, 0.5]} /><meshBasicMaterial color="#fff0d2" transparent premultipliedAlpha blending={THREE.MultiplyBlending} depthTest={false} depthWrite={false} toneMapped={false} fog={false} /></mesh>;
};
// one picture of this place: camera and aim in its own metres
export const adegan = (cam: V3, at: V3, fov: number, isi: React.ReactNode, x: Partial<ShotOut> = {}): ShotOut => ({cam: L(cam), at: L(at), fov, dalam: true, ...x, benda: <group position={O}>{isi}<Hangat cam={cam} at={at} /></group>});

// ------------------------------------------------------------------ the bucket and its water
export const MERAH = '#e2352b';
// base at the origin, its rim at y = 0.34, the handle up; isi 0-1: water in it
export const Ember: React.FC<{isi?: number; c?: string; gagang?: number}> = ({isi = 0, c = MERAH, gagang = 0}) => (
  <group>
    <mesh position={[0, 0.17, 0]} castShadow><cylinderGeometry args={[0.18, 0.135, 0.34, 32, 1, true]} /><meshStandardMaterial color={c} side={THREE.DoubleSide} roughness={0.35} /></mesh>
    <mesh position={[0, 0.006, 0]} rotation={DATAR}><circleGeometry args={[0.136, 32]} /><meshStandardMaterial color={c} side={THREE.DoubleSide} roughness={0.5} /></mesh>
    {[0.34, 0.27].map((y, i) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.181 - i * 0.008, i ? 0.006 : 0.012, 8, 36]} /><meshStandardMaterial color={c} roughness={0.35} /></mesh>)}
    <group position={[0, 0.32, 0]} rotation={[gagang, 0, 0]}>
      <mesh><torusGeometry args={[0.185, 0.0055, 8, 28, Math.PI]} /><meshStandardMaterial color="#c9ced2" metalness={0.5} roughness={0.35} /></mesh>
      <mesh position={[0, 0.185, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.014, 0.014, 0.09, 12]} /><meshStandardMaterial color="#f4f1e6" roughness={0.5} /></mesh>
    </group>
    {isi > 0 && <mesh position={[0, 0.02 + 0.3 * isi, 0]} rotation={DATAR}><circleGeometry args={[0.135 + 0.042 * isi, 32]} /><meshStandardMaterial color="#8fd0f2" roughness={0.05} metalness={0.1} /></mesh>}
  </group>
);
// carried by its handle in one hand
export const Jinjing: React.FC<{d: Diri; p: Pose; side?: 1 | -1; isi?: number; ayun?: number}> = ({d, p, side = -1, isi = 0, ayun = 0}) => {
  const h = tanganDi(d, p, side);
  return <group position={[h[0], h[1] - 0.035, h[2]]} rotation={[0, d.ry, 0]}><group rotation={[ayun, 0, 0]}><group position={[0, -0.505 * 0.92, 0]} scale={0.92}><Ember isi={isi} /></group></group></group>;
};
// held in both hands before the body: c its middle, miring how far it tips forward (person's frame)
export const peganganDua = (p: Pose, c: V3, miring: number): Pose => { const y = c[1] - 0.05 * Math.cos(miring), z = c[2] - 0.05 * Math.sin(miring); return raih(raih(p, 1, [0.185, y, z]), -1, [-0.185, y, z]); };
export const EmberDua: React.FC<{d: Diri; c: V3; miring: number; isi?: number}> = ({d, c, miring, isi = 0}) => <group position={d.at} rotation={[0, d.ry, 0]}><group position={c} rotation={[miring, 0, 0]}><group position={[0, -0.17, 0]}><Ember isi={isi} gagang={-1.9} /></group></group></group>;
// water thrown from a to b in `terbang` seconds, leaving from time 0 for `lama` seconds
export const Byur: React.FC<{a: V3; b: V3; tl: number; lama?: number; terbang?: number; lebar?: number; n?: number}> = ({a, b, tl, lama = 0.55, terbang = 0.42, lebar = 0.2, n = 300}) => {
  const g = 9.8, v: V3 = [(b[0] - a[0]) / terbang, (b[1] - a[1]) / terbang + (g * terbang) / 2, (b[2] - a[2]) / terbang], up = new THREE.Vector3(0, 1, 0);
  const butir = (jml: number, r0: number, r1: number, sebar: number, seed: number) => {
    const o: THREE.Matrix4[] = [];
    for (let i = 0; i < jml; i++) {
      const lahir = (i / jml) * lama, t = tl - lahir, q = (k: number) => rand(i * 3 + k + seed) - 0.5;
      if (t < 0) continue;
      const kena = t > terbang, e = t - terbang, r = mix(r0, r1, rand(i + seed + 77));
      if (kena && (e > 0.45 || i % 3)) continue;
      const x = kena ? b[0] + q(1) * 5.5 * e : a[0] + v[0] * t + q(1) * (0.1 + sebar * t * 3), z = kena ? b[2] + q(2) * 5.5 * e : a[2] + v[2] * t + q(2) * (0.1 + sebar * t * 3);
      const y = kena ? b[1] + 2.6 * (0.5 + rand(i + 5)) * e - g * 0.5 * e * e : a[1] + v[1] * t - (g / 2) * t * t + q(3) * (0.1 + sebar * t * 2);
      if (y < 0.01) continue;
      const arah = new THREE.Vector3(kena ? q(1) : v[0], kena ? 1 : v[1] - g * t, kena ? q(2) : v[2]).normalize(), k = kena ? 0.5 : 1;
      o.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromUnitVectors(up, arah), new THREE.Vector3(r * k, r * (kena ? 0.7 : 3), r * k)));
    }
    return o;
  };
  return (
    <>
      <Inst m={butir(170, 0.03, 0.06, lebar * 0.55, 400)} urut={4}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#4fb0ea" emissive="#2a86cc" emissiveIntensity={0.3} roughness={0.05} transparent opacity={0.62} depthWrite={false} /></Inst>
      <Inst m={butir(n * 2, 0.006, 0.017, lebar, 0)} urut={5}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#e4f6ff" emissive="#9fd8f5" emissiveIntensity={0.45} roughness={0.05} /></Inst>
    </>
  );
};
// drops spilled from a bucket carried at p
export const Tumpah: React.FC<{p: V3; tl: number; n?: number; mundur?: V3}> = ({p, tl, n = 26, mundur = [0, 0, 0]}) => {
  const at = Array.from({length: n}, (_, i) => {
    const t = ((tl * 1.9 + rand(i)) % 1) * 0.42, y = p[1] + 1.1 * t - 4.9 * t * t, r = y < 0.02 ? 0.0001 : 0.014 + rand(i + 9) * 0.018;
    return {p: [p[0] + (rand(i + 1) - 0.5) * (0.3 + t) + mundur[0] * t, y, p[2] + (rand(i + 2) - 0.5) * (0.3 + t) + mundur[2] * t] as V3, s: [r, r * 1.5, r] as V3};
  });
  return <Many at={at}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#d8f1ff" emissive="#8fd0f2" emissiveIntensity={0.4} roughness={0.05} /></Many>;
};

// ------------------------------------------------------------------ bodies
export const sedekap = (tl: number, ubah: Partial<Pose> = {}): Pose => raih(raih(pose('berdiri', tl, ubah), 1, [-0.13, 1.09, 0.235]), -1, [0.14, 1.03, 0.25]);
export const TETANGGA: Hero3D[] = [{pemeran: 'ibu', seragam: '#c65a7a', celana: '#4a3550', hijab: '#f2d9b0', kulit: '#b98058'}, {pemeran: 'pemuda', seragam: '#3f8f5c', celana: '#33384a', kulit: '#a9744d', rambut: '#1a1512'}, {pemeran: 'bapak', seragam: '#d08a35', celana: '#3a3a44', kulit: '#a06a45', rambut: '#2a2320'}];
// the opening picture, used again at the story's end so that it loops: the water, the fire going out, a man behind it
export const siraman = (tl: number, u: number, pelempar: Hero3D, belakang: Hero3D, expr: string, lompat: boolean): ShotOut => {
  const d: Diri = {hero: pelempar, at: [P[0] + 1.26, 0, P[2] + 0.14], ry: -Math.PI / 2 - 0.1}, ayun = sm(tl / 0.22 + 0.35), turun = sm((tl - 0.75) / 0.5);
  const c: V3 = [0, mix(mix(0.92, 1.24, ayun), 1.02, turun), mix(0.36, 0.5, ayun)], miring = mix(mix(0.7, 1.75, ayun), 1.35, turun);
  const p = peganganDua(pose('berdiri', tl, {lean: mix(0.05, 0.24, ayun) - 0.1 * turun, hip: [-0.35, 0.2], knee: [0.3, 0.12], y: -0.04}), c, miring);
  const padam = sm((tl - 0.34) / 0.42), j = lompat ? cl((tl - 0.3) / 0.5) : 1, naik = 4 * j * (1 - j), e = Math.max(tl - 0.34, 0);
  const dg: Diri = {hero: belakang, at: [P[0] - 0.52 - 0.1 * j, 0.34 * naik, P[2] - 1.35 - 0.6 * j], ry: 0.18};
  const pg = lompat ? pose('berdiri', tl, {sh: [[-0.75, mix(0.3, 1.25, j)], [-0.75, mix(0.3, 1.25, j)]], el: [-1.15, -1.15], hip: [-0.55 * naik - 0.05, 0.1], knee: [0.8 * naik + 0.05, 0.25], lean: -0.14 * j, pitch: 0.1}) : pose('berdiri', tl, {pitch: 0.12 + 0.05 * Math.sin(tl * 6)});
  const uap: Kepulan[] = Array.from({length: 22}, (_, i) => { const t = e - rand(i) * 0.5, k = cl(t / 1.9); return {p: [P[0] + 0.12 + (rand(i + 1) - 0.5) * (0.5 + 1.0 * k) + 0.42 * k, 0.25 + 1.75 * k ** 0.7 * (0.6 + 0.5 * rand(i + 3)), P[2] + (rand(i + 2) - 0.5) * 0.6] as V3, s: 0.35 + 1.25 * k ** 0.6, o: t > 0 ? 0.5 * (1 - k) ** 1.1 : 0, r: tl * 0.4}; });
  return adegan([P[0] + 0.16 - 0.1 * u, 0.62 + 0.05 * u, P[2] + 3.2 - 0.3 * u], [P[0] - 0.02, 0.76, P[2]], 52, (
    <>
      <Panggung tl={tl} kosong={[[-1.5, 6, 8, 10]]} tumpukan={padam > 0.6 ? 'basah' : 'kering'} />
      <Api di={apiTumpukan(P, 1.05 * (1 - padam))} tl={tl} cahaya={[P[0], 0.7, P[2] + 0.3]} kuat={1 - padam} />
      <Badan d={d} p={p} expr="fokus" tl={tl} /><EmberDua d={d} c={c} miring={miring} />
      <Byur a={[P[0] + 0.72, 1.28, P[2] + 0.1]} b={[P[0], 0.34, P[2]]} tl={tl + 0.22} />
      <Badan d={dg} p={pg} expr={expr} tl={tl} /><Kepul b={uap} />
    </>
  ));
};

export const ember_padamkan_sampah = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'datar';
  if (beat === 2) {
    const d: Diri = {hero: wiryo(s), at: [-2, 0, 5.6], ry: 0.04}, p = pose('berdiri', tl, {sh: [[0, 0.12], [0.02, 0.2]], el: [-0.12, -0.2]});
    return adegan([-1.72 - 0.3 * u, 1.3, 8.85 - 0.55 * u], [-2, 1.1, 5.6], 42, (
      <>
        <Panggung tl={tl} tumpukan="basah" kosong={[[-6, 3, 8, 10]]} /><Badan d={d} p={p} expr={expr} tl={tl} /><Jinjing d={d} p={p} ayun={0.05 * Math.sin(tl * 2.4)} />
        <Badan d={{hero: TETANGGA[0], at: [-3.05, 0, 2.5], ry: 0.3}} p={sedekap(tl, {yaw: 0.1 * Math.sin(tl * 1.7), pitch: -0.05})} expr="marah" tl={tl} />
        <Badan d={{hero: TETANGGA[1], at: [-0.85, 0, 2.2], ry: -0.35}} p={sedekap(tl, {yaw: -0.12 * Math.sin(tl * 2 + 1)})} expr="marah" tl={tl + 1} />
      </>
    ));
  }
  if (beat === 3) {
    const x = mix(-1.6, -5.9, u), d: Diri = {hero: wiryo(s), at: [x, 0, 5.6 + 0.9 * u], ry: -Math.PI / 2 + 0.14}, p0 = pose('lari', tl, {lean: 0.16});
    const p: Pose = {...p0, sh: [p0.sh[0], [0.05 + 0.12 * Math.sin(tl * 13), 0.34]], el: [p0.el[0], -0.1]}, h = tanganDi(d, p, -1);
    return adegan([-2.6 - 1.2 * u, 9 - 0.6 * u, -2.9], [-4.9 - 0.3 * u, 0.3, 4.0], 46, (
      <>
        <Panggung tl={tl} tumpukan="basah" kosong={[[-9, -5, 6, 9.9]]} /><Tumpukan p={P2} s={0.85} kardus={false} /><Api di={apiTumpukan([P2[0], -0.03, P2[2]], 0.5, 5)} tl={tl} />
        <Kepul b={kolom([P2[0], 0.35, P2[2]], tl, {h: 5.5, r: 0.34, o: 0.75, n: 24, c: [-0.08, 0.1]})} />
        <Badan d={d} p={p} expr={expr} tl={tl} nama="lari" /><Jinjing d={d} p={p} isi={0.9} ayun={0.22 * Math.sin(tl * 13)} /><Tumpah p={[h[0], h[1] - 0.16, h[2]]} tl={tl} mundur={[1.6, 0, 0]} />
      </>
    ));
  }
  return siraman(tl, u, wiryo(s), gito(s), 'kaget', true);
};
