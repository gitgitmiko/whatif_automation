import {useMemo} from 'react';
import * as THREE from 'three';
import {Box, Many, V3, rand} from '../../kit3d/core';
import {BANGUNAN, BanyakBangunan, JenisBangunan} from '../../kit3d/bangunan';
import {Hero3D, Pose} from '../../kit3d/person';
import {PANGGUNG, Ruang, diRuang} from '../../kit3d/ruang';
import {NamaPemeran, PEMERAN} from '../../kit3d/tokoh/pemeran';
import {Warga} from '../../kit3d/tokoh/warga';
import {Sky} from '../../mekanisme/dunia';
import {ShotIn, ShotOut} from '../shots';
import {tempatEko} from './kereta_belok_cabang';
import {dariLokal, kepalaP, mix, pose, raih, sm, tanganP, tokohDari} from './tikungan_rel_kampung';

// Bayu's crisps: a cardboard box of plain bags that swell by themselves as the train climbs to a mountain station. This
// file holds what the story's ten shots share: the bag, the box, a crisp, people whose hands reach a given point, and
// the land seen from the economy coach (hills, rice plain, the sea).
// beat 1: from the aisle at seat height, the bags swelling and lifting the box's flaps, Bayu at the window startled;
// 2: that morning, from above: the same bags flat and limp, golden light, the plain and the sea in the window;
// 3: noon again, close on one tight bag, Bayu's finger pressing it and the bag springing back.

export const bayu = (s: ShotIn): Hero3D => tokohDari(s, /bayu/i, 0);
export const wati = (s: ShotIn): Hero3D => tokohDari(s, /wati/i, 1);
export const R = (l: V3): V3 => diRuang(l);
export const fr = (s: ShotIn) => Math.round(s.tl * 30);

// ------------------------------------------------------------------ a person whose hands go where the shot needs them
// at, and the points the hands reach for, are in the same frame; the character's own height is taken into account.
// cermin: drawn mirrored (the pointing hand of 'menunjuk' becomes the right one)
export type Diri = {hero: Hero3D; at: V3; ry: number; cermin?: boolean};
const tinggiDari = (h: Hero3D) => (PEMERAN as Record<string, {tinggi?: number}>)[h.pemeran ?? 'pemuda']?.tinggi ?? 1;
export const keLokal = (d: Diri, w: V3): V3 => {
  const t = tinggiDari(d.hero), x = w[0] - d.at[0], z = w[2] - d.at[2], c = Math.cos(d.ry), n = Math.sin(d.ry), lx = (x * c - z * n) / t;
  return [d.cermin ? -lx : lx, (w[1] - d.at[1]) / t, (x * n + z * c) / t];
};
export const keDunia = (d: Diri, l: V3): V3 => { const t = tinggiDari(d.hero); return dariLokal(d.at, d.ry, [(d.cermin ? -1 : 1) * l[0] * t, l[1] * t, l[2] * t]); };
// side 1 = the left hand (+x of the person; the right one when mirrored)
export const capai = (d: Diri, p: Pose, side: 1 | -1, w: V3): Pose => raih(p, side, keLokal(d, w));
export const tanganDi = (d: Diri, p: Pose, side: 1 | -1): V3 => keDunia(d, tanganP(p, side));
export const kepalaDi = (d: Diri, p: Pose): V3 => keDunia(d, kepalaP(p));
export const Badan: React.FC<{d: Diri; p: Pose; expr?: string; tl: number; nama?: string}> = ({d, p, expr = 'biasa', tl, nama = 'berdiri'}) => (
  <group position={d.at} rotation={[0, d.ry, 0]} scale={[d.cermin ? -1 : 1, 1, 1]}>
    <Warga hero={d.hero} pose={nama} sendi={p} expr={expr} frame={Math.round(tl * 30)} bawa={false} />
  </group>
);

// ------------------------------------------------------------------ the bag
export const WARNA = ['#e2483d', '#f2b632', '#3f9b57', '#2f7fc4', '#e9772b', '#8a56b8'];
export const BW = 0.15, BH = 0.2;
const cache = new Map<string, unknown>();
const sekali = <T,>(k: string, f: () => T): T => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k) as T; };
export const lukis = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
};
// g: how far it is blown up, 0 (limp) to 1 (tight as a balloon); buka: its top torn open, 0-1. One sheet each side.
const lembarBungkus = (g: number, buka: number, sisi: 1 | -1) => {
  const nu = 26, nv = 34, pos: number[] = [], uv: number[] = [], idx: number[] = [], T = 0.006 + 0.044 * g;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = (i / nu) * 2 - 1, v = (j / nv) * 2 - 1, w = Math.min(Math.abs(v) / 0.87, 1);
    const isi = (1 - Math.abs(u) ** 2.4) ** 0.62 * (1 - w ** 2.8) ** 0.62;
    const keriput = 0.0032 * Math.sin(u * 17 + Math.sign(v) * 2) * w ** 5 * (1 - w ** 14) * (1 - Math.abs(u) ** 4) + 0.0052 * (1 - g) * Math.sin(u * 5.2 + v * 6.4 + 1) * Math.sin(v * 8.1 - u * 3.3) * (1 - Math.abs(u) ** 6) * (1 - w ** 6);
    const mulut = buka * 0.03 * sm((v - 0.35) / 0.65) * (1 - u * u);
    pos.push(((u * BW) / 2) * (1 - 0.13 * g * (1 - w * w)), ((v * BH) / 2) * (1 - 0.05 * g) - buka * 0.012 * sm((v - 0.8) / 0.2) * (0.5 + 0.5 * Math.sin(u * 9 + sisi)), sisi * (T * isi + mulut + 0.0008) + (g > 0.5 ? sisi : 1) * keriput);
    uv.push(sisi > 0 ? i / nu : 1 - i / nu, j / nv);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(...(sisi > 0 ? [a, b, d, a, d, c] : [a, d, b, a, c, d])); }
  const q = new THREE.BufferGeometry();
  q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals();
  return q;
};
const keripikGambar = (g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number, c = '#f3c25a') => {
  g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, r, r * 0.72, 0, 0, 7); g.fill();
  g.strokeStyle = 'rgba(150,85,20,0.55)'; g.lineWidth = r * 0.09; for (const k of [-0.36, 0, 0.36]) { g.beginPath(); g.ellipse(0, r * k, r * 0.72, r * 0.16, 0, 0.2, 2.9); g.stroke(); } g.restore();
};
const segel = (g: CanvasRenderingContext2D) => { for (const y of [0, 478]) for (let i = 0; i < 48; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.14)'; g.fillRect(i * 8, y, 8, 34); } };
const depan = (c: string) => sekali(`depan${c}`, () => lukis(384, 512, (g) => {
  g.fillStyle = c; g.fillRect(0, 0, 384, 512); g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(0, 390); g.quadraticCurveTo(190, 320, 384, 410); g.lineTo(384, 512); g.lineTo(0, 512); g.fill();
  g.fillStyle = '#fff6df'; g.beginPath(); g.ellipse(192, 235, 138, 118, 0, 0, 7); g.fill();
  keripikGambar(g, 140, 220, 62, -0.5); keripikGambar(g, 245, 215, 60, 0.4, '#efb648'); keripikGambar(g, 192, 285, 64, 0.05, '#f7cc6c'); segel(g);
}));
// the back: a pale panel, and the date's box, left plain
const belakang = (c: string) => sekali(`belakang${c}`, () => lukis(384, 512, (g) => {
  g.fillStyle = c; g.fillRect(0, 0, 384, 512); g.fillStyle = '#fbf6e8'; g.fillRect(48, 70, 288, 190);
  g.fillStyle = '#b9b2a2'; for (let i = 0; i < 7; i++) g.fillRect(68, 92 + i * 22, 150 + rand(i + 3) * 96, 8);
  g.fillStyle = '#ffffff'; g.fillRect(48, 296, 288, 120); g.strokeStyle = '#23272d'; g.lineWidth = 9; g.strokeRect(52, 300, 280, 112); segel(g);
}));
// what a lamp behind it shows: the crisps' shadows in a glowing bag
const sinar = (c: string) => sekali(`sinar${c}`, () => lukis(384, 512, (g) => {
  const l = g.createRadialGradient(192, 250, 30, 192, 256, 300); l.addColorStop(0, '#fff3c4'); l.addColorStop(0.55, c); l.addColorStop(1, '#5a2010'); g.fillStyle = l; g.fillRect(0, 0, 384, 512);
  for (let i = 0; i < 13; i++) { g.save(); g.translate(90 + rand(i) * 205, 215 + rand(i + 20) * 215); g.rotate(rand(i + 40) * 6); g.fillStyle = 'rgba(80,38,8,0.55)'; g.beginPath(); g.ellipse(0, 0, 46, 24 + rand(i + 60) * 16, 0, 0, 7); g.fill(); g.restore(); } segel(g);
}));
export type BungkusProps = {g: number; c?: string; buka?: number; tembus?: number; terang?: boolean};
// centre at the origin, 15 x 20 cm, its front towards +z. tembus: see-through that much; terang: lit from behind
export const Bungkus: React.FC<BungkusProps> = ({g, c = WARNA[0], buka = 0, tembus = 0, terang = false}) => {
  const G = Math.round(Math.min(Math.max(g, 0), 1) * 40) / 40, B = Math.round(buka * 20) / 20;
  const bahan = (sisi: 1 | -1) => sekali(`bahan${c}${sisi}${tembus}${terang}`, () => { const map = sisi > 0 ? depan(c) : belakang(c);
    return new THREE.MeshStandardMaterial({map, roughness: 0.36, metalness: 0.12, side: THREE.DoubleSide, ...(tembus ? {transparent: true, opacity: 1 - tembus, side: THREE.FrontSide, depthWrite: false} : {}), ...(terang ? {map: sinar(c), emissiveMap: sinar(c), emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.75} : {})}); });
  return <group>{([1, -1] as const).map((k) => <mesh key={k} geometry={sekali(`geo${G}_${B}_${k}`, () => lembarBungkus(G, B, k))} material={bahan(k)} castShadow={!tembus} receiveShadow={!tembus} />)}</group>;
};
// one crisp, 6 cm, curled
export const Keripik: React.FC<{s?: number}> = ({s = 1}) => (
  <mesh scale={s} castShadow geometry={sekali('keripik', () => { const q = new THREE.CircleGeometry(0.032, 28, 0, 6.2832); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * 1.15, y * 0.9, 7 * (x * x - y * y) + 0.0012 * Math.sin(y * 500)); } q.computeVertexNormals(); return q; })}
    material={sekali('bahan-keripik', () => new THREE.MeshStandardMaterial({color: '#f0b94a', roughness: 0.7, side: THREE.DoubleSide}))} />
);

// ------------------------------------------------------------------ the box: base's middle at the origin, 50 x 38 x 30 cm
export const KW = 0.5, KD = 0.38, KH = 0.3;
const KARTON = '#bd8c56', DALAM = '#9d7142';
// tutup: how far the four flaps stand open (0 shut, 1.6 upright, 2.5 hanging out); bags in three layers, higher as they swell
// muka: the flap on the +z side on its own
export const Kardus: React.FC<{g: number; tutup: number; muka?: number; kosong?: boolean; kecuali?: number[]; goyang?: number}> = ({g, tutup, muka, kosong, kecuali = [], goyang = 0}) => {
  const t = 0.009, tt = tutup + goyang;
  return (
    <group>
      <Box p={[0, t / 2, 0]} s={[KW, t, KD]} c={DALAM} r={0.95} />
      {[1, -1].map((k) => <group key={k}><Box p={[0, KH / 2, (k * (KD - t)) / 2]} s={[KW, KH, t]} c={KARTON} r={0.95} /><Box p={[(k * (KW - t)) / 2, KH / 2, 0]} s={[t, KH, KD]} c={KARTON} r={0.95} />
        <Box p={[0, KH * 0.93, (k * (KD + 0.002)) / 2]} s={[0.06, KH * 0.16, 0.003]} c="#d9b98a" r={0.5} shadow={false} />
        <group position={[0, KH, (k * KD) / 2]} rotation={[k * (k > 0 && muka !== undefined ? muka : tt), 0, 0]}><Box p={[0, 0, -k * KD * 0.24]} s={[KW, 0.007, KD * 0.48]} c="#c79762" r={0.95} /></group>
        <group position={[(k * KW) / 2, KH - 0.008, 0]} rotation={[0, 0, -k * (tt * 0.94 + 0.02)]}><Box p={[-k * KD * 0.23, 0, 0]} s={[KD * 0.46, 0.007, KD - 0.02]} c="#b5854f" r={0.95} /></group></group>)}
      {!kosong && <TumpukanBungkus g={g} kecuali={kecuali} />}
    </group>
  );
};
const ISI = Array.from({length: 18}, (_, i) => { const l = Math.floor(i / 6), a = i % 3, b = Math.floor((i % 6) / 3); return {l, x: (a - 1) * 0.15 + (rand(i) - 0.5) * 0.015, z: (b - 0.5) * 0.155 + (rand(i + 9) - 0.5) * 0.015, yaw: (rand(i + 20) - 0.5) * 0.36 + (b ? 0 : Math.PI), tx: (rand(i + 31) - 0.5) * 0.5, tz: (rand(i + 47) - 0.5) * 0.5, c: WARNA[(i * 5 + l) % 6]}; });
const TumpukanBungkus: React.FC<{g: number; kecuali: number[]}> = ({g, kecuali}) => (
  <group>
    <Box p={[0, 0.05 + 0.02 * g, 0]} s={[KW - 0.03, 0.1, KD - 0.03]} c="#7a5632" shadow={false} />
    {ISI.map((b, i) => kecuali.includes(i) ? null : (
      <group key={i} position={[b.x * (1 - 0.04 * g), mix(0.115 + b.l * 0.03, 0.16 + b.l * 0.1, g) + rand(i + 60) * 0.02, b.z]} rotation={[0, b.yaw, 0]}>
        <group rotation={[-Math.PI / 2 + b.tx * (0.5 + 0.6 * g), b.tz * (0.4 + 0.6 * g), 0]} scale={0.94}><Bungkus g={g} c={b.c} /></group>
      </group>
    ))}
  </group>
);

// ------------------------------------------------------------------ the land outside the coach (the room's frame, the line along x)
// bukit: green hills close to the line this high (0 none); laut: metres from the line to the shore on the -z side (none
// when undefined); lintas: one trip instead of a land that repeats, first hills, then the rice plain, then the sea
const P = 240, Y = -1.3;
const ULANG = [-1, 0, 1];
const BUKIT = Array.from({length: 14}, (_, i) => ({x: (i + 0.5) * (P / 14) + (rand(i) - 0.5) * 9, z: (i % 2 ? -1 : 1) * (62 + rand(i + 3) * 40), r: 19 + rand(i + 7) * 13, h: 5 + rand(i + 5) * 8}));
const JAUH = Array.from({length: 16}, (_, i) => ({x: (i - 8) * 75 + rand(i) * 30, z: (i % 2 ? -1 : 1) * (190 + rand(i + 1) * 70), r: 65 + rand(i + 2) * 30, h: 38 + rand(i + 3) * 40}));
const POHON = Array.from({length: 40}, (_, i) => { const s = 1.3 + rand(i) * 1.4; return {x: rand(i + 90) * P, z: (i % 2 ? 1 : -1) * (9 + rand(i + 40) * 22), s}; });
const PETAK = Array.from({length: 24}, (_, i) => ({x: (i % 6) * 40 + 20, z: (i < 12 ? -1 : 1) * (13 + (Math.floor(i / 6) % 2) * 23), c: i % 3}));
const DESA = (['tembokan', 'kampung'] as JenisBangunan[]).map((jenis, j) => ({jenis, di: ULANG.flatMap((r) => [0, 1, 2].map((k) => ({p: [r * P + 26 + k * 78 + j * 36, 0, (k % 2 ? 1 : -1) * 27] as V3, ry: k % 2 ? Math.PI : 0, c: BANGUNAN[jenis].warna[k % BANGUNAN[jenis].warna.length]})))}));
const bola = (di: {p: V3; s: V3}[], c: string) => <Many at={di}><sphereGeometry args={[1, 18, 10]} /><meshStandardMaterial color={c} roughness={1} flatShading /></Many>;
export const Laut: React.FC<{x?: number; z: number; w?: number; y?: number}> = ({x = 0, z, w = 1800, y = 0.03}) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, y, z - 450]}><planeGeometry args={[w, 900]} /><meshStandardMaterial color="#2f8cc4" roughness={0.35} metalness={0.1} emissive="#1b6ba0" emissiveIntensity={0.35} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, y - 0.01, z + 5]}><planeGeometry args={[w, 11]} /><meshStandardMaterial color="#ecd9a6" roughness={1} /></mesh>
    {[0, 1, 2, 3, 4].map((k) => <mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[x, y + 0.02, z - 1 - k * k * 5]}><planeGeometry args={[w, 0.5 + k * 0.25]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.75 - k * 0.12} /></mesh>)}
  </group>
);
export const LuarKereta: React.FC<{jalan: number; bukit?: number; laut?: number; lintas?: boolean}> = ({jalan, bukit = 0, laut, lintas = false}) => {
  const d = useMemo(() => {
    const ul = lintas ? [-1, 0, 1, 2, 3] : ULANG, boleh = (z: number) => laut === undefined || z > -laut + 8;
    const gunung = ul.flatMap((r) => BUKIT.map((b) => ({...b, x: b.x + r * P}))).filter((b) => (lintas ? b.x < 60 : true) && boleh(b.z - b.r)), dekat = gunung.map((b) => ({p: [b.x, -1, b.z] as V3, s: [b.r, b.h * (lintas ? 2 : bukit), b.r * 0.8] as V3}));
    const pohon = ul.flatMap((r) => POHON.map((q) => ({...q, x: q.x + r * P}))).filter((q) => boleh(q.z) && !lintas);
    return {a: dekat.filter((_, i) => i % 2), b: dekat.filter((_, i) => !(i % 2)), jauh: JAUH.filter((q) => boleh(q.z) && !lintas).map((q) => ({p: [q.x, -4, q.z] as V3, s: [q.r, q.h * (0.35 + 0.65 * bukit), q.r * 0.6] as V3})),
      tajuk: pohon.map((q) => ({p: [q.x, 1.6 + q.s * 0.8, q.z] as V3, s: [q.s * 1.1, q.s, q.s * 1.1] as V3})), batang: pohon.map((q) => ({p: [q.x, 1, q.z] as V3})),
      petak: [0, 1, 2].map((c) => ul.flatMap((r) => PETAK.filter((q) => q.c === c && (lintas || bukit < 0.5) && boleh(q.z)).map((q) => ({p: [q.x + r * P, 0.02, q.z] as V3})).filter(({p}) => !(lintas && p[0] > 205 && p[2] < -20))))};
  }, [bukit, laut, lintas]);
  return (
    <group position={[...PANGGUNG]}><group position={[0, Y, 0]}>
      <Sky />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}><planeGeometry args={[1900, 1900]} /><meshStandardMaterial color="#6f9f48" roughness={1} /></mesh>
      {d.jauh.length > 0 && bola(d.jauh, '#7fa98c')}
      {laut !== undefined && !lintas && <Laut z={-laut} />}
      <group position={[-(lintas ? jalan : jalan % P), 0, 0]}>
        {lintas && <Laut x={1130} z={-34} w={1800} />}
        {(lintas || bukit > 0) && <>{bola(d.a, '#5b9440')}{bola(d.b, '#6fa84a')}</>}
        {d.petak.map((q, i) => q.length > 0 && <Many key={i} at={q}><boxGeometry args={[38, 0.04, 21]} /><meshStandardMaterial color={['#9cc653', '#b9cf5a', '#83b552'][i]} roughness={0.9} /></Many>)}
        {d.tajuk.length > 0 && <><Many at={d.tajuk}><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#4a7a35" roughness={1} flatShading /></Many><Many at={d.batang}><cylinderGeometry args={[0.12, 0.18, 2, 6]} /><meshStandardMaterial color="#5f4630" roughness={1} /></Many></>}
        {!lintas && bukit < 0.5 && laut === undefined && DESA.map((q) => <BanyakBangunan key={q.jenis} {...q} />)}
      </group>
    </group></group>
  );
};
// the economy coach with that land outside; isi: extras on named seats
export const GerbongEko: React.FC<{tl: number; jalan: number; isi?: Record<string, NamaPemeran>; bukit?: number; laut?: number; lintas?: boolean; tanpaLuar?: boolean; children?: React.ReactNode}> = ({tl, jalan, isi = {}, tanpaLuar, children, ...luar}) => (
  <group>
    <Ruang jenis="gerbong_ekonomi" jalan={jalan} luar={false} frame={Math.round(tl * 30)} isi={isi} />
    {!tanpaLuar && <LuarKereta jalan={jalan} {...luar} />}
    {children}
  </group>
);
// a tinted sheet right before the lens (a flashback's golden light)
export const Saringan: React.FC<{cam: V3; at: V3; c: string; o: number}> = ({cam, at, c, o}) => {
  const a = new THREE.Vector3(...cam), n = new THREE.Vector3(...at).sub(a).normalize(), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(a, new THREE.Vector3(...at), new THREE.Vector3(0, 1, 0)));
  return <mesh position={a.addScaledVector(n, 0.08)} quaternion={q} renderOrder={99}><planeGeometry args={[0.4, 0.4]} /><meshBasicMaterial color={c} transparent opacity={o} depthTest={false} depthWrite={false} toneMapped={false} /></mesh>;
};
export const KURSI = tempatEko('5A');             // Bayu's seat at the window, facing +x
export const KARDUS_EKO: V3 = [-0.46, 0.49, -0.55];  // the box on the free seat beside him
export const MEJA: V3 = [0.225, 0.776, -1.2];        // the small table's top under the window

export const kardus_keripik_gembung = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'kaget', hero = bayu(s);
  const d: Diri = {hero, at: R(KURSI.p), ry: KURSI.ry};
  const kardus = (g: number, tutup: number, goyang = 0, kecuali?: number[], muka?: number) => <group position={R(KARDUS_EKO)}><Kardus g={g} tutup={tutup} muka={muka} goyang={goyang} kecuali={kecuali} /></group>;
  if (beat === 2) {
    // from above the aisle, sinking towards the open box: limp bags, the morning sun low through the window
    const k = sm(u), p = pose('duduk', tl, {yaw: 0.35, pitch: 0.05});
    const cam = R([mix(-0.12, -0.18, k), mix(1.68, 1.5, k), mix(0.52, 0.42, k)]), at = R([-0.2, 0.88, -0.8]);
    return {cam, at, fov: 62, dalam: true,
      benda: (
        <GerbongEko tl={tl} jalan={40 + 9 * tl} laut={17}><Saringan cam={cam} at={at} c="#ffa63d" o={0.2} />
          <Badan d={d} p={p} expr={expr} tl={tl} nama="duduk" />
          {kardus(0, 2.35)}
          <pointLight position={R([0.5, 1.5, -1.25])} intensity={3.2} distance={5} decay={1.4} color="#ffb14a" /><pointLight position={R([-0.9, 1.7, 0.4])} intensity={2} distance={4} decay={1.4} color="#ffc36a" />
          <mesh position={R([0.2, 1.24, -1.44])}><planeGeometry args={[1.3, 0.76]} /><meshBasicMaterial color="#ffc061" transparent opacity={0.2} depthWrite={false} /></mesh>
        </GerbongEko>
      )};
  }
  if (beat === 3) {
    // close on one tight bag he holds up beside the box; the finger goes in, the bag pushes it back out
    const tekan = Math.max(Math.sin(Math.min(tl * 3.4, 40)), 0) ** 0.7, pantul = Math.max(-Math.sin(tl * 3.4), 0) * 0.05 * Math.sin(tl * 26);
    const B: V3 = [-0.1, 0.93, -0.74], dd: Diri = {...d, cermin: true}, m = 0.062 - 0.035 * tekan + 0.03 * Math.max(-Math.sin(tl * 3.4), 0), ujung: V3 = [B[0] - 0.75 * m, B[1] + 0.02, B[2] + 0.66 * m];
    const p0 = pose('duduk', tl, {lean: 0.08, yaw: 0.5, pitch: 0.14}), p = capai(dd, capai(dd, p0, 1, R([ujung[0] - 0.1, ujung[1] - 0.06, ujung[2] - 0.02])), -1, R([B[0] + 0.0, B[1] - 0.14, B[2] - 0.05]));
    return {cam: R([mix(0.14, 0.08, u), 1.22, mix(0.27, 0.2, u)]), at: R([-0.23, 0.99, -0.85]), fov: 52, dalam: true,
      benda: (
        <GerbongEko tl={tl} jalan={300 + 13 * tl} bukit={1}>
          <Badan d={dd} p={p} expr={expr} tl={tl} nama="menunjuk" />
          {kardus(1, 2.2, 0, [14])}
          <group position={R(B)} rotation={[0, -0.7, 0]} scale={[1.3 + pantul, 1.3 - pantul, 1.3 * (1 - 0.25 * tekan) + pantul]}><Bungkus g={1} c={WARNA[0]} /></group>
        </GerbongEko>
      )};
  }
  // beat 1: seat height, creeping closer while the bags swell and push the flaps up
  const g = mix(0.1, 1, sm(u * 1.5)), k = sm((u - 0.12) / 0.3), dk: Diri = {...d, ry: d.ry - 0.35 * k}, p = pose('duduk', tl, {yaw: mix(0.5, -0.85, k), pitch: mix(0, 0.3, k), lean: -0.05 * k});
  return {cam: R([mix(-0.28, -0.36, sm(u)), mix(1.1, 1.24, u), mix(0.76, 0.62, sm(u))]), at: R([-0.34, 0.94, -0.8]), fov: 50, dalam: true,
    benda: (
      <GerbongEko tl={tl} jalan={13 * tl} bukit={1} isi={{'3A': 'bapak'}}>
        <Badan d={dk} p={p} expr={k > 0.4 ? expr : 'biasa'} tl={tl} nama="duduk" />
        {kardus(g, mix(0.12, 1.75, sm((g - 0.2) / 0.6)), 0.05 * Math.sin(tl * 17) * g * (1 - u), undefined, mix(0.12, 2.75, sm((g - 0.15) / 0.5)))}
      </GerbongEko>
    )};
};
