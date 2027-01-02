import {useContext, useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Box, Many, V3, rand} from '../../kit3d/core';
import {BANGUNAN, BanyakBangunan, JenisBangunan, Letak} from '../../kit3d/bangunan';
import {Bola, Pipa, RodaJari, Silinder} from '../../kit3d/kendaraan/bodi';
import {Papan} from '../../kit3d/kendaraan/jalanan';
import {UnitKereta, panjangKereta} from '../../kit3d/kereta/armada';
import {RODA} from '../../kit3d/kereta/badan';
import {Hero3D} from '../../kit3d/person';
import {NamaPemeran} from '../../kit3d/tokoh/pemeran';
import {Warung} from '../../kit3d/warung';
import {Path, Rail, TOP, Trees, bedShape} from '../../mekanisme/dunia';
import {Bentuk, Trotoar} from '../../mekanisme/trotoar';
import {JenisCerita} from '../kereta';
import {ShotIn, ShotOut} from '../shots';
import {Inst, L as KE, Langit, M, O, TEKS, sekali} from './ember_padamkan_sampah';
import {Badan, Diri, capai, lukis} from './kardus_keripik_gembung';
import {cl, mix, pose, sm, tokohDari} from './tikungan_rel_kampung';

// Pak Salim, the knife grinder, and the contact wire that zigzags over the electric line. This file holds what the
// story's ten shots share, in metres, on their own stage far from the shared world (whose wire hangs straight): a double
// track along z (track 1 at x 0, its trains run towards -z; track 2 at x -4.6), a mast every 12 m pulling the single wire
// to one side and the next to the other (zz), a high-railed footbridge across it at z 0 with stairs down to a pavement
// at x 7.6-12, a road, a coffee stall, kampung houses; the train with a pantograph that follows the wire; the grinding
// cart, its whetstone, the carbon strip and the knife.
// beat 1: over Pak Salim's shoulder, he stops and gapes at the wire running off left and right; 2: gliding along over
// the wire; 3: straight down, ruler-straight rails and the wire crossing between them; 4: his face, scratching his head.

export const salim = (s: ShotIn): Hero3D => tokohDari(s, /salim/i, 0);
export const dodi = (s: ShotIn): Hero3D => tokohDari(s, /dodi/i, 1);
export const rina = (s: ShotIn): Hero3D => tokohDari(s, /rina/i, 2);

// ------------------------------------------------------------------ the wire
export const X2 = -4.6, WY = 5.5, D = 12, Z0 = 6, A = 0.55;  // track 2, the wire's height, mast spacing, first mast after the bridge, how far it is pulled
export const DEK = 6.6, ZP = 1.2;                             // the bridge deck's top, its fence on the +z side
export const TR = 0.175;                                      // the pavement's top
// the wire's distance from the track's centre at z: +A at z 6, -A at z 18, +A at z 30...
export const zz = (z: number) => { const t = (z - Z0) / D, k = Math.floor(t); return A * (Math.abs(k) % 2 ? -1 : 1) * (1 - 2 * (t - k)); };
const jalur: Path = (s) => ({x: 0, z: -s, yaw: 0}), jalur2: Path = (s) => ({x: X2, z: -s, yaw: 0});
const S1 = -400, S2 = 150, TIANG = Array.from({length: 45}, (_, i) => Z0 + (i - 11) * D);
// a straight bar from a to b, w x h across
export const batang = (a: V3, b: V3, w: number, h = w) => {
  const o = new THREE.Object3D(); o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.lookAt(...b);
  o.scale.set(w, h, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + 0.005); o.updateMatrix(); return o.matrix.clone();
};
const kotak = <boxGeometry args={[1, 1, 1]} />;
const Kabel: React.FC<{lurus?: boolean}> = ({lurus}) => {
  const L = useMemo(() => {
    const geser = (z: number) => (lurus ? 0 : zz(z)), kawat: THREE.Matrix4[] = [], tiang: THREE.Matrix4[] = [], pipa: THREE.Matrix4[] = [], isolator: THREE.Matrix4[] = [], jepit: THREE.Matrix4[] = [];
    for (const [x, sisi] of [[0, 1], [X2, -1]] as const) TIANG.forEach((z, i) => {
      const w = x + geser(z), m = x + sisi * 2.95;
      if (i + 1 < TIANG.length) kawat.push(batang([w, WY, z], [x + geser(z + D), WY, z + D], 0.052));
      tiang.push(M([m, 3.65, z], [0, 0, 0], [0.24, 7.3, 0.24]), M([m, 0.25, z], [0, 0, 0], [0.7, 0.5, 0.7]));
      pipa.push(batang([m, 6.75, z], [w - sisi * 0.1, 6.45, z], 0.07), batang([m, 5.75, z], [w + sisi * 0.35, 6.48, z], 0.06));
      jepit.push(batang([w, 6.47, z], [w, WY + 0.02, z], 0.05), M([w, WY + 0.05, z], [0, 0, 0], [0.09, 0.1, 0.22]));
      for (const [a, y0, y1] of [[0.45, 6.75, 6.45], [0.45, 5.75, 6.48]] as const) for (let k = 0; k < 4; k++) { const q = a + k * 0.085, t = q / (2.95 - Math.abs(w - x) * 0.5); isolator.push(M([m - sisi * q, mix(y0, y1, t), z], [0, 0, Math.PI / 2], [1, 1, 1])); }
    });
    return {kawat, tiang, pipa, isolator, jepit};
  }, [lurus]);
  return (
    <group>
      <Inst m={L.kawat}>{kotak}<meshStandardMaterial color="#c9592a" emissive="#8a2f0c" emissiveIntensity={0.35} metalness={0.3} roughness={0.4} /></Inst>
      <Inst m={L.tiang} shadow>{kotak}<meshStandardMaterial color="#8d969e" metalness={0.45} roughness={0.5} /></Inst>
      <Inst m={L.pipa} shadow>{kotak}<meshStandardMaterial color="#aeb6bc" metalness={0.45} roughness={0.4} /></Inst>
      <Inst m={L.jepit}>{kotak}<meshStandardMaterial color="#5a6168" metalness={0.4} roughness={0.45} /></Inst>
      <Inst m={L.isolator}><cylinderGeometry args={[0.09, 0.09, 0.045, 14]} /><meshStandardMaterial color="#7d3a28" roughness={0.35} /></Inst>
    </group>
  );
};
// the wire of track 1 lit yellow from z1 to z2
export const KabelNyala: React.FC<{z1: number; z2: number; c?: string; r?: number}> = ({z1, z2, c = '#ffd21f', r = 0.06}) => {
  const t = [z1, ...TIANG.filter((z) => z > z1 && z < z2), z2];
  return <>{t.slice(1).map((b, i) => (
    <group key={i}>{[[r, 1], [r * 2.6, 0.25]].map(([w, o]) => <mesh key={w} matrixAutoUpdate={false} matrix={batang([zz(t[i]), WY, t[i]], [zz(b), WY, b], w)}>{kotak}<meshBasicMaterial color={c} toneMapped={false} transparent={o < 1} opacity={o} depthWrite={o === 1} /></mesh>)}</group>
  ))}</>;
};

// ------------------------------------------------------------------ the footbridge, its high fence and the stairs
export const BX1 = -12.6, BX2 = 9.8, TX = 8.0;  // the deck's ends; the stairs are x TX..BX2
const NT = 35, LT = 0.29, TT = (DEK - TR) / (NT + 1);
export const anakTangga = (k: number): V3 => [(TX + BX2) / 2, DEK - TT * (k + 1), ZP + LT * (k + 0.5)];  // the top of step k
const BIRU = '#2c6aa6';
const Jembatan: React.FC = () => {
  const L = useMemo(() => {
    const jeruji: THREE.Matrix4[] = [], pipa: THREE.Matrix4[] = [], anak: THREE.Matrix4[] = [], bibir: THREE.Matrix4[] = [];
    for (const [z, x2] of [[ZP, TX], [-2.2, BX2]] as const) {
      const n = Math.round((x2 - BX1) / 0.15);
      for (let i = 0; i <= n; i++) jeruji.push(M([BX1 + ((x2 - BX1) * i) / n, DEK + 0.62, z], [0, 0, 0], [0.022, 1.24, 0.022]));
      for (let i = 0; i <= 9; i++) pipa.push(M([BX1 + ((x2 - BX1) * i) / 9, DEK + 1.13, z + 0.02 * Math.sign(z)], [0, 0, 0], [0.07, 2.26, 0.07]));
      for (const [y, w] of [[0.08, 0.04], [1.25, 0.06], [2.0, 0.022], [2.26, 0.04]]) pipa.push(batang([BX1, DEK + y, z], [x2, DEK + y, z], w));
    }
    for (const x of [BX1, BX2]) for (let i = 0; i < 22; i++) jeruji.push(M([x, DEK + 0.62, -2.2 + i * 0.16], [0, 0, 0], [0.022, 1.24, 0.022]));
    for (let k = 0; k < NT; k++) { const q = anakTangga(k); anak.push(M([q[0], q[1] - 0.04, q[2]], [0, 0, 0], [BX2 - TX, 0.08, LT + 0.03])); bibir.push(M([q[0], q[1] + 0.003, q[2] + LT / 2 - 0.02], [0, 0, 0], [BX2 - TX, 0.012, 0.05])); }
    const a = anakTangga(-1), b = anakTangga(NT);
    for (const x of [TX, BX2]) {
      pipa.push(batang([x, a[1] - 0.16, a[2]], [x, b[1] - 0.12, b[2]], 0.07, 0.34));
      for (const y of [0.55, 1.0]) pipa.push(batang([x, a[1] + y, a[2]], [x, b[1] + y, b[2]], 0.05));
      for (let k = 0; k <= NT; k += 3) { const q = anakTangga(k); pipa.push(M([x, q[1] + 0.5, q[2]], [0, 0, 0], [0.04, 1.0, 0.04])); }
    }
    return {jeruji, pipa, anak, bibir};
  }, []);
  return (
    <group>
      <Box p={[(BX1 + BX2) / 2, DEK - 0.06, -0.5]} s={[BX2 - BX1, 0.12, 3.44]} c="#c9c4b8" r={0.95} />
      {[ZP + 0.02, -2.22].map((z) => <group key={z}><Box p={[(BX1 + BX2) / 2, DEK - 0.22, z]} s={[BX2 - BX1, 0.34, 0.1]} c={BIRU} m={0.2} /><Box p={[(BX1 + BX2) / 2, DEK - 0.05, z + 0.055 * Math.sign(z)]} s={[BX2 - BX1, 0.05, 0.01]} c="#f2c61f" shadow={false} /></group>)}
      {[-11.8, 6.05].map((x) => <group key={x}>{[-1.9, 0.9].map((z) => <Box key={z} p={[x, DEK / 2 - 0.1, z]} s={[0.45, DEK - 0.2, 0.45]} c="#cfcabd" r={0.9} />)}<Box p={[x, DEK - 0.3, -0.5]} s={[0.5, 0.36, 3.4]} c="#cfcabd" r={0.9} /></group>)}
      <Inst m={L.jeruji} shadow>{kotak}<meshStandardMaterial color="#3d80bd" metalness={0.25} roughness={0.45} /></Inst>
      <Inst m={L.pipa} shadow>{kotak}<meshStandardMaterial color={BIRU} metalness={0.25} roughness={0.45} /></Inst>
      <Inst m={L.anak} shadow>{kotak}<meshStandardMaterial color="#bdb7aa" roughness={0.95} /></Inst>
      <Inst m={L.bibir}>{kotak}<meshStandardMaterial color="#f2c61f" roughness={0.8} /></Inst>
    </group>
  );
};

// ------------------------------------------------------------------ the place
const JALAN: Bentuk = {titik: [[15, -150], [15, 260]], tepi: 3, lebar: 4.4};
const RUMAH: [JenisBangunan, Letak[]][] = (() => {
  const jenis: JenisBangunan[] = ['tembokan', 'kampung', 'tingkat', 'tembokan', 'joglo'], o = new Map<JenisBangunan, Letak[]>(jenis.map((j) => [j, []]));
  let n = 0;
  const taruh = (x: number, z: number, ry: number) => { const j = jenis[n % jenis.length], w = BANGUNAN[j].warna; o.get(j)!.push({p: [x, 0, z], ry, c: w[n % w.length]}); n++; };
  for (let z = -95; z < 190; z += 10.6) { if (z < 9 || z > 22) taruh(27.2, z, -Math.PI / 2); if (z < -12 || z > 42) taruh(-20, z, Math.PI / 2); if (n % 3 === 0) taruh(40, z, -Math.PI / 2); if (n % 2) taruh(-34, z + 3, Math.PI / 2); }
  return [...o];
})();
const POHON = Array.from({length: 170}, (_, i) => { const h = 5 + rand(i) * 6, k = i % 2, x = k ? 36 + rand(i + 300) * 70 : -28 - rand(i + 300) * 80; return {p: [x, h * 0.62, -140 + rand(i + 600) * 480] as V3, s: [h * 0.42, h * 0.38, h * 0.42] as V3}; });
const PERDU = Array.from({length: 90}, (_, i) => { const r = 0.25 + rand(i) * 0.35; return {p: [i % 2 ? 6.9 : -10.9 - rand(i + 4) * 1.5, r * 0.6, -100 + rand(i + 50) * 330] as V3, s: [r, r * 0.9, r] as V3}; }).filter((b) => b.p[0] < 0 || b.p[2] > 34 || b.p[2] < -4);
const BUKIT = Array.from({length: 22}, (_, i) => { const a = (i / 22) * 6.283 + rand(i) * 0.2, r = 430 + (i % 2) * 120, h = 40 + rand(i * 3) * 55; return {p: [Math.cos(a) * r, -h * 0.15, Math.sin(a) * r] as V3, s: [110, h, 110] as V3}; });
const PAGAR_REL = [6.6, -10.4].map((x) => Array.from({length: 130}, (_, i) => ({p: [x, 0.85, -100 + i * 2.4] as V3})));
const BANTALAN = [0, X2].flatMap((x) => Array.from({length: 846}, (_, i) => ({p: [x, TOP - 0.08, -149 + i * 0.65] as V3})));
const DATAR: V3 = [-Math.PI / 2, 0, 0];
const Statis: React.FC<{lurus?: boolean}> = ({lurus}) => {
  const T = TEKS(), t = sekali('zigzag-teks', () => {
    const kerikil = T.ballast.clone(); kerikil.repeat.set(0.45, 0.45); kerikil.needsUpdate = true;
    const rumput = T.grass.clone(); rumput.repeat.set(70, 70); rumput.needsUpdate = true;
    const tanah = T.tanah.clone(); tanah.wrapS = tanah.wrapT = THREE.RepeatWrapping; tanah.repeat.set(1, 34); tanah.needsUpdate = true;
    return {kerikil, rumput, tanah, alas: [jalur, jalur2].map((p) => bedShape(p, S1, S2, 1.9))};
  });
  return (
    <group>
      <Langit />
      <mesh rotation={DATAR} position={[0, -0.06, 0]}><planeGeometry args={[1900, 1900]} /><meshStandardMaterial color="#7f9b4a" roughness={1} /></mesh>
      <mesh rotation={DATAR} position={[0, -0.03, 60]} receiveShadow><planeGeometry args={[420, 420]} /><meshStandardMaterial map={t.rumput} color="#dfe8b8" roughness={1} /></mesh>
      <mesh rotation={DATAR} position={[-1.9, -0.01, 125]} receiveShadow><planeGeometry args={[17, 550]} /><meshStandardMaterial map={t.tanah} color="#e6dcc6" roughness={1} /></mesh>
      <Many at={BUKIT}><sphereGeometry args={[1, 26, 14]} /><meshStandardMaterial color="#9ab0a0" roughness={1} /></Many>
      {t.alas.map((g, i) => <mesh key={i} geometry={g} rotation={DATAR} position={[0, 0.16 + i * 0.002, 0]} receiveShadow><meshStandardMaterial map={t.kerikil} color="#e4dfd6" roughness={1} /></mesh>)}
      <Many at={BANTALAN} shadow><boxGeometry args={[2.4, 0.16, 0.24]} /><meshStandardMaterial color="#8d877c" roughness={0.95} /></Many>
      {[jalur, jalur2].flatMap((p, i) => [-0.75, 0.75].map((o) => <Rail key={`${i}${o}`} path={p} o={() => o} s1={S1} s2={S2} step={1000} />))}
      <Kabel lurus={lurus} /><Jembatan />
      {PAGAR_REL.map((at, i) => <group key={i}><Many at={at} shadow><boxGeometry args={[0.12, 1.7, 0.12]} /><meshStandardMaterial color="#dcd8cc" roughness={0.9} /></Many>{[0.45, 0.95, 1.5].map((y) => <Box key={y} p={[at[0].p[0], y, 55]} s={[0.035, 0.05, 311]} c="#8fa2ae" m={0.3} shadow={false} />)}</group>)}
      <mesh rotation={DATAR} position={[15, 0.03, 55]} receiveShadow><planeGeometry args={[6.4, 410]} /><meshStandardMaterial color="#5d6064" roughness={0.95} /></mesh>
      <Many at={sekali('marka', () => Array.from({length: 66}, (_, i) => ({p: [15, 0.04, -148 + i * 6] as V3})))}><boxGeometry args={[0.13, 0.01, 2.4]} /><meshStandardMaterial color="#f1efe6" /></Many>
      <Trotoar jalan={JALAN} />
      {RUMAH.map(([j, di]) => <BanyakBangunan key={j} jenis={j} di={di} />)}
      <Trees layout={POHON} />
      <Many at={PERDU} shadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#54803a" roughness={1} flatShading /></Many>
    </group>
  );
};
export const WARKOP: V3 = [24.9, 0.1, 15.6];
export const Tempat: React.FC<{tl: number; lurus?: boolean; pembeli?: NamaPemeran[]}> = ({tl, lurus, pembeli = ['ojol', 'bapak']}) => {
  const diam = useMemo(() => <Statis lurus={lurus} />, [lurus]);
  return <group>{diam}<Warung jenis="warkop" nama="WARKOP PAK JO" pembeli={pembeli} position={WARKOP} rotationY={-Math.PI / 2} frame={Math.round(tl * 30)} /></group>;
};
// the morning sun with its shadows: the story's own light only grazes this stage, from the same side
const Matahari: React.FC<{at: V3; S: number}> = ({at, S}) => {
  const ref = useRef<THREE.DirectionalLight>(null), sasaran = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => { const c = ref.current!.shadow.camera; c.left = c.bottom = -S; c.right = c.top = S; c.near = 1; c.far = 220; c.updateProjectionMatrix(); }, [S]);
  return <><primitive object={sasaran} position={at} /><directionalLight ref={ref} target={sasaran} position={[at[0] - 52, at[1] + 66, at[2] + 36]} intensity={2.3} color="#fff0d6" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0003} shadow-normalBias={S > 20 ? 0.04 : 0.012} /></>;
};
// one picture of this place: camera and aim in its own metres; S: how far round the aim shadows are drawn
export const adegan = (cam: V3, at: V3, fov: number, isi: React.ReactNode, S = 14, x: Partial<ShotOut> = {}): ShotOut =>
  ({cam: KE(cam), at: KE(at), fov, dalam: true, ...x, benda: <group position={O}>{isi}<Matahari at={at} S={S} /></group>});

// ------------------------------------------------------------------ a bar whose top is worn: the whetstone, the carbon
// L along x, W along z, H high, its foot at y 0; aus(x): metres worn off the top at x
export const Bilah: React.FC<{L: number; W: number; H: number; aus?: (x: number) => number; children: React.ReactNode}> = ({L, W, H, aus = () => 0, children}) => {
  const N = 72, d = Array.from({length: N + 1}, (_, i) => Math.round(Math.min(aus((i / N - 0.5) * L), H - 0.002) * 1e5) / 1e5), kunci = d.join();
  const geo = useMemo(() => {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    const muka = (f: (i: number) => [V3, V3], balik: boolean, v: number) => {
      const m = pos.length / 3;
      for (let i = 0; i <= N; i++) { const [a, b] = f(i); pos.push(...a, ...b); uv.push((i / N) * (L / v), 0, (i / N) * (L / v), Math.hypot(a[1] - b[1], a[2] - b[2]) / v); }
      for (let i = 0; i < N; i++) { const a = m + i * 2, b = a + 1, c = a + 2, e = a + 3; idx.push(...(balik ? [a, c, b, b, c, e] : [a, b, c, b, e, c])); }
    };
    const x = (i: number) => (i / N - 0.5) * L, y = (i: number) => H - d[i], v = L / 3;
    muka((i) => [[x(i), y(i), W / 2], [x(i), y(i), -W / 2]], true, v);
    muka((i) => [[x(i), 0, W / 2], [x(i), y(i), W / 2]], true, v); muka((i) => [[x(i), 0, -W / 2], [x(i), y(i), -W / 2]], false, v);
    muka((i) => [[x(i), 0, W / 2], [x(i), 0, -W / 2]], false, v);
    for (const i of [0, N]) { const m = pos.length / 3; pos.push(x(i), 0, W / 2, x(i), 0, -W / 2, x(i), y(i), -W / 2, x(i), y(i), W / 2); uv.push(0, 0, W / v, 0, W / v, H / v, 0, H / v); idx.push(...(i ? [m, m + 1, m + 2, m, m + 2, m + 3] : [m, m + 2, m + 1, m, m + 3, m + 2])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }, [kunci, L, W, H]);  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} castShadow receiveShadow>{children}</mesh>;
};
const bintik = (nama: string, dasar: string, warna: string[], n: number, r: number) => sekali(nama, () => {
  const t = lukis(512, 512, (g) => { g.fillStyle = dasar; g.fillRect(0, 0, 512, 512); for (let i = 0; i < n; i++) { g.fillStyle = warna[i % warna.length]; g.beginPath(); g.ellipse(rand(i) * 512, rand(i + 5000) * 512, r * (0.4 + rand(i + 9)), r * (0.3 + rand(i + 19) * 0.7), rand(i + 3) * 3, 0, 7); g.fill(); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
});
// batu 1 = grey whetstone, 0 = black carbon (charcoal grain)
export const BahanBilah: React.FC<{batu: number; nyala?: number}> = ({batu, nyala = 0}) => batu > 0.5
  ? <meshStandardMaterial map={bintik('batu-asah', '#a9adb0', ['rgba(255,255,255,0.28)', 'rgba(70,76,82,0.3)', 'rgba(130,136,140,0.5)'], 5200, 2.6)} color={`#${new THREE.Color('#2a2b2e').lerp(new THREE.Color('#ffffff'), (batu - 0.5) * 2).getHexString()}`} roughness={0.9} />
  : <meshStandardMaterial map={bintik('karbon', '#2b2b2e', ['rgba(0,0,0,0.5)', 'rgba(120,120,128,0.45)', 'rgba(18,18,20,0.7)', 'rgba(70,70,76,0.5)'], 4200, 4)} color={`#${new THREE.Color('#d6d6da').lerp(new THREE.Color('#ffffff'), nyala).getHexString()}`} emissive="#8a7a60" emissiveIntensity={0.25 * nyala} roughness={0.72} metalness={0.05} />;

// ------------------------------------------------------------------ the pantograph, upright on a roof, its travel towards -z
export const LK = 1.5, WK = 0.11, HK = 0.1;  // the carbon strip
const MERAH = '#c8372c', SIAN = '#4fc8ff';
export type PantoProps = {h: number; x?: number; aus?: (x: number) => number; alir?: number; titik?: number; nyala?: number; batu?: number};
// h: roof to wire; x: where the wire touches; alir: how far the current's light has run down (0-1); titik: the yellow mark's size
export const Panto: React.FC<PantoProps> = ({h, x = 0, aus, alir = 0, titik = 0, nyala = 0, batu = 0}) => {
  const ky = h - HK + (aus ? aus(x) : 0), E: V3 = [0, 0.32, 0.42], P: V3 = [0, ky - 0.07, 0], l1 = 0.86, l2 = 0.92;
  const dz = P[2] - E[2], dy = P[1] - E[1], d = Math.min(Math.hypot(dz, dy), l1 + l2 - 0.02), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), t = Math.sqrt(Math.max(l1 * l1 - a * a, 0)), K: V3 = [0, E[1] + (a * dy) / d - (t * dz) / d * -1, E[2] + (a * dz) / d + (t * dy) / d];
  const jalan: [V3, V3][] = [[[x, h + 0.02, 0], [x * 0.3, ky - 0.02, 0]], [P, K], [K, E], [E, [0, 0.06, 0.42]], [[0, 0.06, 0.42], [0, 0.06, 2.6]]];
  return (
    <group>
      {[[-0.42, -0.35], [0.42, -0.35], [-0.42, 0.6], [0.42, 0.6]].map(([px, pz]) => <group key={`${px}${pz}`} position={[px, 0, pz]}>{[0.05, 0.12, 0.19].map((y) => <Silinder key={y} p={[0, y, 0]} r={0.075} l={0.035} c="#e9e3d6" />)}<Silinder p={[0, 0.12, 0]} r={0.035} l={0.24} c="#d3cab8" /></group>)}
      {[-0.42, 0.42].map((px) => <Box key={px} p={[px, 0.27, 0.12]} s={[0.07, 0.06, 1.15]} c="#565c63" m={0.4} />)}{[-0.35, 0.42].map((pz) => <Box key={pz} p={[0, 0.27, pz]} s={[0.9, 0.06, 0.07]} c="#565c63" m={0.4} />)}
      {/* lower arm, its rod, the upper fork */}
      <Pipa a={E} b={K} r={0.045} c={MERAH} /><Pipa a={[0.1, 0.3, 0.2]} b={[0.05, K[1] - 0.06, K[2] - 0.1]} r={0.016} c="#8a9096" /><Silinder p={K} r={0.06} l={0.2} sumbu="x" c="#3a3e44" />
      {[-1, 1].map((s) => <Pipa key={s} a={[s * 0.06, K[1], K[2]]} b={[s * 0.3, P[1], 0]} r={0.027} c={MERAH} />)}<Pipa a={[-0.32, P[1], 0]} b={[0.32, P[1], 0]} r={0.022} c="#565c63" />
      {/* the head: a steel carrier, the carbon on it, the horns bent down at its ends */}
      <Box p={[0, ky - 0.025, 0]} s={[LK + 0.06, 0.05, 0.15]} c="#aab1b7" m={0.4} r={0.4} />{[-0.3, 0.3].map((px) => <Box key={px} p={[px, ky - 0.06, 0]} s={[0.06, 0.05, 0.1]} c="#565c63" m={0.4} />)}
      {[-1, 1].map((s) => <group key={s}><Pipa a={[s * (LK / 2 + 0.01), ky - 0.01, 0]} b={[s * (LK / 2 + 0.16), ky - 0.06, 0]} r={0.022} c="#aab1b7" /><Pipa a={[s * (LK / 2 + 0.16), ky - 0.06, 0]} b={[s * (LK / 2 + 0.25), ky - 0.2, 0]} r={0.022} c="#aab1b7" /></group>)}
      <group position={[0, ky, 0]}><Bilah L={LK} W={WK} H={HK} aus={aus}><BahanBilah batu={batu} nyala={nyala} /></Bilah></group>
      {jalan.map(([p, q], i) => { const k = cl(alir * jalan.length - i); if (k <= 0) return null; const u: V3 = [mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k)]; return <group key={i}>{[[0.075, 0.95], [0.17, 0.3]].map(([w, o]) => <mesh key={w} matrixAutoUpdate={false} matrix={batang(p, u, w)}>{kotak}<meshBasicMaterial color={w < 0.1 ? '#c8f2ff' : SIAN} transparent opacity={o} depthWrite={false} toneMapped={false} /></mesh>)}<Bola p={u} s={0.07} c="#e8fbff" /></group>; })}
      {titik > 0 && <group position={[x, h + 0.01, 0]} scale={titik}>{[[0.045, 1], [0.085, 0.4], [0.14, 0.18]].map(([r, o]) => <mesh key={r} renderOrder={8}><sphereGeometry args={[r, 20, 14]} /><meshBasicMaterial color={r < 0.05 ? '#fff3a0' : '#ffd21f'} transparent opacity={o} depthWrite={false} toneMapped={false} fog={false} /></mesh>)}</group>}
    </group>
  );
};

// ------------------------------------------------------------------ the electric train on track 1, running towards -z
const KRL: Record<string, {u: string; atap: number; px: number}> = {krl_205: {u: 'jr205', atap: 3.66, px: 6}, krl_cli125: {u: 'cli125', atap: 3.72, px: -0.3}, krl_cli225: {u: 'cli225', atap: 3.66, px: 6}, mrt: {u: 'mrt', atap: 3.7, px: 0}};
// p: where its first pantograph (on the second coach) is, along z; nyala: windows and headlights on; lurus: under the straight wire
export const Krl: React.FC<{p: number; tl: number; lit?: boolean; lurus?: boolean; panto?: Omit<PantoProps, 'h'>; n?: number; dekat?: boolean}> = ({p, tl, lit = false, lurus, panto = {}, n = 7, dekat}) => {
  const k0 = useContext(JenisCerita), jenis = (k0 in KRL ? k0 : 'krl_cli125') as 'krl_cli125', {u, atap, px} = KRL[jenis], L = (panjangKereta(jenis, 0) - 0.7) / 2, y = TOP + 0.146, h = WY - 0.021 - (y + atap);
  return (
    <group>
      {Array.from({length: n}, (_, k) => {
        const z = p + px + (k - 1) * (L + 0.7), ujung = k === 0 || k === n - 1, q = z - px;
        if (dekat && k > 3) return null;
        return (
          <group key={k}>
            <group position={[0, y, z]} rotation={[0, k === n - 1 ? -Math.PI / 2 : Math.PI / 2, 0]}><UnitKereta nama={ujung ? u : `${u}_tengah`} spin={((k === n - 1 ? 1 : -1) * p) / RODA} frame={Math.round(tl * 30)} lit={lit} /></group>
            {(k === 1 || k === 4) && <group position={[0, y + atap, q]}><Panto {...(k === 1 ? panto : {})} h={h} x={lurus ? 0 : zz(q)} /></group>}
          </group>
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------------ the grinding cart: length along x, the grinder at z -0.6 looking to +z
export const LB = 0.42, WB = 0.13, HB = 0.07, MEJA = 0.66, BATU: V3 = [0, MEJA + 0.035, 0];  // the whetstone, and where its foot is
export const cekung = (k: number) => (x: number) => 0.045 * k * Math.exp(-((x / 0.088) ** 2));   // worn hollow in the middle
export const GerobakAsah: React.FC<{aus?: (x: number) => number; batu?: boolean}> = ({aus = cekung(1), batu = true}) => {
  const KAYU = '#a86a35', TUA = '#6f4220';
  return (
    <group>
      <Box p={[0, MEJA - 0.02, 0]} s={[1.16, 0.04, 0.56]} c={KAYU} r={0.8} />{[-0.14, 0, 0.14].map((z) => <Box key={z} p={[0, MEJA + 0.0006, z]} s={[1.16, 0.002, 0.006]} c={TUA} shadow={false} />)}
      <Box p={[0, MEJA - 0.14, 0]} s={[1.08, 0.2, 0.48]} c="#2f7d6b" r={0.6} />{[1, -1].map((s) => <Papan key={s} p={[0, MEJA - 0.14, s * 0.243]} rot={[0, s > 0 ? 0 : Math.PI, 0]} w={0.9} h={0.16} baris={[['ASAH PISAU', 0.105, '#ffe9a8']]} />)}
      {[-0.5, 0.5].flatMap((x) => [-0.2, 0.2].map((z) => <Box key={`${x}${z}`} p={[x, 0.24, z]} s={[0.045, 0.48, 0.045]} c={TUA} />))}<Box p={[0, 0.2, 0]} s={[1.0, 0.03, 0.42]} c={TUA} />
      {[1, -1].map((s) => <group key={s}><RodaJari x={0.12} z={s * 0.3} r={0.24} jarak={0} n={20} tebal={0.02} c="#c4c9cd" /><Pipa a={[-0.5, MEJA - 0.05, s * 0.2]} b={[-0.92, MEJA + 0.1, s * 0.2]} r={0.018} c={TUA} m={0} /></group>)}<Pipa a={[-0.92, MEJA + 0.1, -0.22]} b={[-0.92, MEJA + 0.1, 0.22]} r={0.02} c="#3a2a1c" m={0} /><Pipa a={[0.12, 0.24, -0.33]} b={[0.12, 0.24, 0.33]} r={0.014} c="#555b61" />
      {/* the stone on its wooden bed, a shut wooden box, a tin of water, a rag */}
      <Box p={[0, MEJA + 0.0175, 0]} s={[LB + 0.1, 0.035, WB + 0.06]} c="#c08a4e" r={0.85} />{[-1, 1].map((s) => <Box key={s} p={[s * (LB / 2 + 0.022), MEJA + 0.045, 0]} s={[0.03, 0.035, WB + 0.03]} c={TUA} />)}
      {batu && <group position={BATU}><Bilah L={LB} W={WB} H={HB} aus={aus}><BahanBilah batu={1} /></Bilah></group>}
      <group position={[0.43, MEJA, -0.06]}><Box p={[0, 0.065, 0]} s={[0.22, 0.13, 0.28]} c="#8a5429" r={0.7} /><Box p={[0, 0.14, 0]} s={[0.235, 0.022, 0.295]} c="#a96c38" r={0.7} /><Box p={[0, 0.115, 0.145]} s={[0.04, 0.045, 0.012]} c="#d9b252" m={0.5} /></group>
      <Silinder p={[-0.42, MEJA + 0.06, 0.1]} r={0.06} l={0.12} c="#c9ced2" m={0.5} /><mesh rotation={DATAR} position={[-0.42, MEJA + 0.115, 0.1]}><circleGeometry args={[0.056, 24]} /><meshStandardMaterial color="#8fd0f2" roughness={0.05} /></mesh>
      <Box p={[-0.42, MEJA + 0.012, -0.13]} s={[0.17, 0.02, 0.12]} c="#d9534a" r={1} rot={[0, 0.3, 0]} />
    </group>
  );
};
// a kitchen knife: the grip at the origin, its blade along +z, the cutting edge towards -x, lying flat (rebah 0) or tilted
export const Pisau: React.FC<{rebah?: number}> = ({rebah = 0.25}) => {
  const geo = sekali('pisau', () => { const s = new THREE.Shape(); s.moveTo(0.012, 0.055); s.lineTo(0.012, 0.25); s.quadraticCurveTo(0.008, 0.3, -0.04, 0.325); s.quadraticCurveTo(-0.046, 0.2, -0.042, 0.075); s.lineTo(-0.012, 0.055); const g = new THREE.ExtrudeGeometry(s, {depth: 0.003, bevelEnabled: false}); g.rotateX(Math.PI / 2); return g; });
  return (
    <group rotation={[0, 0, rebah]}>
      <mesh geometry={geo} castShadow><meshStandardMaterial color="#e6ebee" metalness={0.55} roughness={0.22} side={THREE.DoubleSide} /></mesh><Box p={[-0.041, -0.0015, 0.19]} s={[0.004, 0.0042, 0.22]} c="#ffffff" e="#ffffff" ei={0.3} shadow={false} />
      <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.75]} castShadow><capsuleGeometry args={[0.017, 0.1, 8, 16]} /><meshStandardMaterial color="#5a3218" roughness={0.6} /></mesh>{[-0.025, 0.025].map((z) => <Silinder key={z} p={[0, 0.0, z]} r={0.0045} l={0.028} c="#d9dde0" m={0.5} />)}
    </group>
  );
};

// ------------------------------------------------------------------ the shot
export const XS = -0.66;  // where Pak Salim stands on the bridge
// the opening picture's camera, zd metres further along the line (a whole number of mast pairs looks the same)
export const pembuka = (u: number, zd = 0): {cam: V3; at: V3} => ({cam: [-0.12, DEK + 2.4, -2.0 + 0.3 * u + zd], at: [0.0, 4.6, 12 + zd]});
export const jembatan_kabel_zigzag = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? (beat === 4 ? 'datar' : 'kaget'), hero = s.tokoh[s.opsi.tokoh] ?? salim(s);
  if (beat === 2) {
    const z = mix(1.9, 15, sm(u) * 0.5 + u * 0.5);
    return adegan([mix(0.5, -0.35, sm(u)), WY + 1.3, z], [0, WY - 0.5, z + 7], 52, <Tempat tl={tl} />, 26);
  }
  if (beat === 3) {
    const z = mix(40, 46, u);
    return adegan([0, 27 - 2 * u, z], [0, 0, z + 0.2], 52, <><Tempat tl={tl} /><KabelNyala z1={10} z2={80} c="#e0622c" r={0.12} /></>, 24);
  }
  if (beat === 4) {
    const d: Diri = {hero, at: [XS, DEK, 0.72], ry: 0.05}, g = Math.sin(tl * 15), p0 = pose('berdiri', tl, {yaw: 0.1 * Math.sin(tl * 1.3), pitch: 0.06 + 0.03 * Math.sin(tl * 3)}), p = capai(d, p0, -1, [XS - 0.13, DEK + 1.7 + 0.012 * g, 0.72 + 0.02 * g]);
    return adegan([XS + 0.32 - 0.24 * u, DEK + 1.52, 3.15 - 0.2 * u], [XS, DEK + 1.36, 0.72], 33, <><Tempat tl={tl} /><Badan d={d} p={p} expr={expr} tl={tl} /></>, 8);
  }
  // walking in from the right, then stopped short, leaning to look over the rail
  const k = sm(u / 0.3), j = sm((u - 0.22) / 0.22), d: Diri = {hero, at: [mix(XS - 0.2, XS, k), DEK, mix(0.42, 0.72, k)], ry: mix(1.35, 0.1, k)}, p0 = pose(k < 0.95 ? 'berjalan' : 'berdiri', tl, {lean: 0.17 * j, pitch: 0.16 * j, yaw: 0.28 * j}), p = k < 0.95 ? p0 : capai(d, capai(d, p0, 1, [XS + 0.24, DEK + 1.06, ZP - 0.07]), -1, [XS - 0.26, DEK + 1.06, ZP - 0.07]);
  const c = pembuka(u);
  return adegan(c.cam, c.at, 56, <><Tempat tl={tl} /><Badan d={d} p={p} expr={expr} tl={tl} /></>, 26);
};
