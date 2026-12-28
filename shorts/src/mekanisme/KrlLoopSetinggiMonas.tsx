import {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Bangunan} from '../kit3d/bangunan';
import {UnitKereta} from '../kit3d/kereta/armada';
import {Naskah, Sky, View, captionLines, viewsOf} from './dunia';
import {DuniaKereta, Kereta, palangFor} from './duniaKereta';

// "Andai KRL masuk loop setinggi Monas": one empty KRL car coasts into a vertical circular loop, 132 m high (R = 66 m),
// built on the open grass at LAPANGAN, 300 m past the city (its skyline is the backdrop), a full-size Monas beside it.
// The motion is the real one (v^2 = v0^2 - 2 g h, integrated once), only its clock is sped up to fit each line:
// 1 hook: 100 km/h, the car charges at the low camera and up the wall, stops at 39 m (66 degrees) and slides back; red trace.
// 2 183 km/h: past the red mark; at 110 m (132 degrees) the picture freezes, close on the bogie: the wheels are off the
//   rail, a red gap; then rewound like a tape. Yellow trace.
// 3 205 km/h: over the top upside down, wheels pressed on (green contacts); just past the top the camera flies back, the
//   whole loop is green and the answer lands. The last 0.7 s are the hook's run-up, so the video loops.

const LAPANGAN: V3 = [180, 0, 560];
const R = 66, H0 = 1.0, G9 = 9.81, KELILING = 2 * Math.PI * R;
const POROS = 6.9;                       // half the bogie distance of the KRL car (13.8 m)
const Z1 = 4, Z2 = -4;                   // the way in and the way out, side by side
const MONAS: V3 = [-20, 0, -60];
const MONAS_K = (2 * R + H0) / 67;       // the model stands at half height: scaled to the loop's top
const S_LEPAS = Math.acos(-2 / 3) * R;   // with v0^2 = 4 g R the rail stops pressing where cos = -2/3: 110 m up
const S_MEROSOT = Math.acos(1 - (100 / 3.6) ** 2 / (2 * G9 * R)) * R;  // 100 km/h: 39 m up
const TAIL = 0.7;
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / Math.max(d, 1e-3), 0), 1));
const clamp = (x: number, a: number, b: number) => Math.min(Math.max(x, a), Math.max(a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ------------------------------------------------------------------ the track: s metres along it (0 at the loop's foot)
const sudut = (s: number) => Math.min(Math.max(s / R, 0), 2 * Math.PI);
const rel = (s: number): V3 => {         // the rail tops' middle
  const a = sudut(s), x = s < 0 ? s : s > KELILING ? s - KELILING : R * Math.sin(a);
  return [x, H0 + R * (1 - Math.cos(a)), lerp(Z1, Z2, smooth(a / (2 * Math.PI)))];
};
const atas = (s: number): V3 => [-Math.sin(sudut(s)), Math.cos(sudut(s)), 0];  // towards the loop's centre
const tinggi = (s: number) => rel(s)[1] - H0;
const titik = (s: number, up: number, z: number): V3 => { const p = rel(s), u = atas(s); return [p[0] + u[0] * up, p[1] + u[1] * up, p[2] + z]; };

// the coasting run for one entry speed: a table of s over real time, from 160 m before the loop
const DT = 1 / 240;
const luncur = (v0: number) => {
  const tab: number[] = [];
  let s = -160, v = v0;
  for (let i = 0; i < 240 * 40 && s > -400 && s < KELILING + 400; i++) { tab.push(s); v -= G9 * Math.sin(sudut(s)) * DT; s += v * DT; }
  const at = (tau: number) => { const x = clamp(tau / DT, 0, tab.length - 1.001), i = Math.floor(x); return lerp(tab[i], tab[i + 1], x - i); };
  const kapan = (q: number) => Math.max(tab.findIndex((x) => x >= q), 0) * DT;  // first time at q
  return {at, kapan, puncak: tab.indexOf(tab.reduce((a, b) => Math.max(a, b), -1e9)) * DT};
};

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length, a1 = at(1), a2 = at(2), E = L - TAIL;
  const r1 = luncur(100 / 3.6), r2 = luncur(Math.sqrt(4 * G9 * R)), r3 = luncur(Math.sqrt(5 * G9 * R) * 1.002);
  // 1: at the top of the first try around the key word, always with time left to slide back
  const P0 = clamp(key(0), 0.5 * a1, 0.62 * a1), t10 = r1.kapan(3), k1 = (r1.puncak - t10) / P0;
  const satu = (t: number) => r1.at(t10 + k1 * t);
  // 2: the freeze on the key word, the close-up, the rewind
  const D2 = a2 - a1, F = clamp(key(1), a1 + 0.36 * D2, a1 + 0.58 * D2), RW = a2 - clamp(0.2 * D2, 0.9, 1.7);
  const t20 = r2.kapan(-50), t21 = r2.kapan(S_LEPAS), dua = (t: number) => t < F ? r2.at(lerp(t20, t21, (t - a1) / (F - a1)))
    : t < RW ? S_LEPAS : lerp(S_LEPAS, -8, Math.min((t - RW) / (a2 - RW), 1) ** 1.6);
  // 3: over the top on the key word, down and out before the loop tail
  const T = clamp(key(2) - 0.1, a2 + 1.5, E - 1.2), A = Math.max(key(2), T + 0.05);
  const t30 = r3.kapan(-40), t31 = r3.kapan(Math.PI * R), k3 = (t31 - t30) / (T - a2), k4 = Math.max(k3, (r3.kapan(KELILING + 58) - t31) / (E - T));
  const tiga = (t: number) => r3.at(t < T ? t30 + k3 * (t - a2) : t31 + k4 * (t - T));
  const s = (t: number) => t >= E ? satu(t - L) : t < a1 ? satu(t) : t < a2 ? dua(t) : tiga(t);
  const lepas = (t: number) => (t >= F && t < RW + 0.15 ? 0.46 * ramp(t, F, 0.7) * (1 - ramp(t, RW - 0.1, 0.25)) : 0);  // the gap (m)
  const masuk = (t: number) => t >= E ? lerp(205, 100, ramp(t, E, 0.35)) : t < a1 ? 100 : t < a2 ? lerp(100, 183, ramp(t, a1, Math.min(1.2, (F - a1) * 0.45)))
    : lerp(183, 205, ramp(t, a2 + 0.1, T - a2 - 0.5));
  return {at, key, length: L, E, P0, F, RW, T, A, s, lepas, masuk};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ geometry along the track
type Sapuan = {geo: THREE.BufferGeometry; n: number; sisi: number; s1: number; ds: number};
const sapu = (s1: number, s2: number, r: number, up: number, z: number, sisi = 10, ds = 1.5, warna?: (s: number) => string): Sapuan => {
  const n = Math.round((s2 - s1) / ds), pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = [], c = new THREE.Color();
  for (let i = 0; i <= n; i++) {
    const s = s1 + i * ds, p = titik(s, up, z), u = atas(s);
    if (warna) c.set(warna(s));
    for (let j = 0; j < sisi; j++) {
      const a = (j / sisi) * 2 * Math.PI, q = Math.cos(a), w = Math.sin(a);
      nor.push(u[0] * q, u[1] * q, w); pos.push(p[0] + u[0] * q * r, p[1] + u[1] * q * r, p[2] + w * r);
      if (warna) col.push(c.r, c.g, c.b);
      if (i < n) { const a0 = i * sisi + j, b0 = i * sisi + (j + 1) % sisi; idx.push(a0, b0, a0 + sisi, b0, b0 + sisi, a0 + sisi); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (warna) geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  return {geo, n, sisi, s1, ds};
};
const Instans: React.FC<{m: THREE.Matrix4[]; children: React.ReactNode}> = ({m, children}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => { m.forEach((x, i) => ref.current!.setMatrixAt(i, x)); ref.current!.instanceMatrix.needsUpdate = true; }, [m]);
  return <instancedMesh ref={ref} args={[undefined, undefined, m.length]} castShadow receiveShadow frustumCulled={false}>{children}</instancedMesh>;
};
// a unit cylinder stretched from a to b
const batang = (a: V3, b: V3, r: number) => {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length();
  return new THREE.Matrix4().compose(A.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(r, l, r));
};
const MASUK = -165, KELUAR = KELILING + 130, TULANG = -2.1;

// a glowing sleeve round the loop's backbone from s = a to b: how high a try came
const Jejak: React.FC<{a: number; b: number; c: string; o?: number}> = ({a, b, c, o = 1}) => {
  const g = useMemo(() => sapu(0, KELILING, 1.05, TULANG, 0, 10), []);
  const i = clamp(Math.round((a - g.s1) / g.ds), 0, g.n), j = clamp(Math.round((b - g.s1) / g.ds), 0, g.n);
  if (j <= i || o <= 0.01) return null;
  g.geo.setDrawRange(i * g.sisi * 6, (j - i) * g.sisi * 6);
  return <mesh geometry={g.geo} frustumCulled={false}><meshBasicMaterial color={c} toneMapped={false} transparent opacity={o} /></mesh>;
};

const Lintasan: React.FC = () => {
  const g = useMemo(() => ({
    rel: [-0.75, 0.75].map((z) => sapu(MASUK, KELUAR, 0.15, -0.15, z, 10).geo),
    tulang: sapu(6, KELILING - 6, 0.8, TULANG, 0, 12, 1.5, (s) => (Math.floor(s / 12) % 2 ? '#f6f4ee' : '#d8242c')).geo,
  }), []);
  const m = useMemo(() => {
    const bantalan: THREE.Matrix4[] = [], siku: THREE.Matrix4[] = [], merah: THREE.Matrix4[] = [], putih: THREE.Matrix4[] = [], kaki: V3[] = [];
    for (let s = MASUK + 1; s < KELUAR; s += 2.4) {
      const u = atas(s), p = titik(s, -0.42, 0);
      bantalan.push(new THREE.Matrix4().makeBasis(new THREE.Vector3(u[1], -u[0], 0), new THREE.Vector3(...u), new THREE.Vector3(0, 0, 1)).setPosition(...p));
      if (s > 8 && s < KELILING - 8) for (const z of [-1, 1]) siku.push(batang(titik(s, TULANG, 0), titik(s, -0.5, z), 0.13));
    }
    // legs: from the backbone outwards, back (away from the camera's side) and down to the grass, in red and white bands
    for (const d of [38, 62, 90, 124]) for (const s of [(d * Math.PI / 180) * R, KELILING - (d * Math.PI / 180) * R]) {
      const a = titik(s, TULANG - 0.6, -0.4), sisi = Math.sign(a[0]), b: V3 = [sisi * (Math.abs(a[0]) + (d > 100 ? 34 : 10)), 0, a[2] - (d > 100 ? 20 : 13)], n = Math.max(2, Math.round(a[1] / 9));
      kaki.push(b);
      for (let i = 0; i < n; i++) (i % 2 ? putih : merah).push(batang(mix(a, b, i / n), mix(a, b, (i + 1) / n), d > 80 ? 0.95 : 0.7));
    }
    return {bantalan, siku, merah, putih, kaki};
  }, []);
  return (
    <>
      {g.rel.map((x, i) => <mesh key={i} geometry={x} castShadow receiveShadow frustumCulled={false}><meshStandardMaterial color="#f3f6f8" metalness={0.35} roughness={0.3} /></mesh>)}
      <mesh geometry={g.tulang} castShadow receiveShadow frustumCulled={false}><meshStandardMaterial vertexColors roughness={0.45} /></mesh>
      <Instans m={m.bantalan}><boxGeometry args={[0.34, 0.24, 2.5]} /><meshStandardMaterial color="#5a6572" metalness={0.4} roughness={0.5} /></Instans>
      <Instans m={m.siku}><cylinderGeometry args={[1, 1, 1, 8]} /><meshStandardMaterial color="#8793a0" metalness={0.4} roughness={0.5} /></Instans>
      <Instans m={m.merah}><cylinderGeometry args={[1, 1, 1, 14]} /><meshStandardMaterial color="#d8242c" roughness={0.45} /></Instans>
      <Instans m={m.putih}><cylinderGeometry args={[1, 1, 1, 14]} /><meshStandardMaterial color="#f6f4ee" roughness={0.45} /></Instans>
      {m.kaki.map((p, i) => <Box key={i} p={[p[0], 0.5, p[2]]} s={[4, 1.2, 4]} c="#b9b6ae" r={0.9} />)}
      {/* the stone beds of the way in and the way out */}
      {[[(MASUK + 6) / 2, 6 - MASUK, Z1], [62, 136, Z2]].map(([x, l, z]) => (
        <group key={z} position={[x, 0, z]}><Box p={[0, 0.18, 0]} s={[l, 0.4, 4.6]} c="#8b857b" r={1} /><Box p={[0, 0.36, 0]} s={[l, 0.3, 3.4]} c="#9a948a" r={1} /></group>
      ))}
    </>
  );
};

// ------------------------------------------------------------------ the car: on its two bogies, each turned to the rail under it
const Mobil: React.FC<{s: number; lepas: number; frame: number; hijau: number; angin: number; putar: number}> = ({s, lepas, frame, hijau, angin, putar}) => {
  const ref = useRef<THREE.Group>(null);
  const pose = useMemo(() => {
    const h = R * Math.asin(POROS / R), a = new THREE.Vector3(...rel(s + h)), b = new THREE.Vector3(...rel(s - h));
    const X = a.clone().sub(b).normalize(), u = new THREE.Vector3(...atas(s)), Y = u.addScaledVector(X, -u.dot(X)).normalize(), Z = X.clone().cross(Y);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)), p = a.add(b).multiplyScalar(0.5).addScaledVector(Y, lepas);
    const badan = Math.atan2(X.y, X.x), belok = (x: number) => { const d = sudut(x) - badan; return Math.atan2(Math.sin(d), Math.cos(d)); };
    return {q, p, depan: belok(s + h), belakang: belok(s - h)};
  }, [s, lepas]);
  useLayoutEffect(() => {
    // the model's bogies are fixed to its body: turn each about its rail point so all wheels lie on the curve, and take
    // off the plough blades under the cab, which the rail bending up in front would cut through
    ref.current!.traverse((o) => {
      if (Math.abs(Math.abs(o.position.x) - POROS) < 0.01 && o.position.y === 0 && o.position.z === 0) o.rotation.z = o.position.x > 0 ? pose.depan : pose.belakang;
      if ((o as THREE.Mesh).isMesh && o.position.x > 9.5 && Math.abs(o.position.y - 0.32) < 0.01) o.visible = false;
    });
  });
  const denyut = 0.75 + 0.25 * Math.sin(frame * 0.35);
  return (
    <group position={pose.p} quaternion={pose.q}>
      <group ref={ref}><UnitKereta nama="jr205" spin={s / 0.46 + putar} frame={frame} /></group>
      {/* the wheels' contacts: a red gap when they are off the rail, green light while they press on it */}
      {(lepas > 0.02 || hijau > 0.02) && [1, -1].map((d) => (
        <group key={d} position={[d * POROS, 0, 0]} rotation={[0, 0, d > 0 ? pose.depan : pose.belakang]}>
          {[-1.1, 1.1].flatMap((x) => [-0.75, 0.75].map((z) => lepas > 0.02
            ? <mesh key={`${x}${z}`} position={[x, -lepas / 2, z]}><boxGeometry args={[0.95, lepas * 0.94, 0.2]} /><meshBasicMaterial color="#ff2418" transparent opacity={0.85 * denyut} toneMapped={false} /></mesh>
            : <group key={`${x}${z}`} position={[x, 0.02, z]}>
                <mesh scale={[0.5, 0.1, 0.17]}><sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color="#35ff6b" transparent opacity={hijau} toneMapped={false} /></mesh>
                <mesh scale={[0.85, 0.22, 0.24]}><sphereGeometry args={[1, 16, 10]} /><meshBasicMaterial color="#35ff6b" transparent opacity={hijau * 0.35 * denyut} depthWrite={false} toneMapped={false} /></mesh>
              </group>))}
        </group>
      ))}
      {angin > 0.02 && Array.from({length: 16}, (_, i) => {
        const u = (frame * 0.075 + rand(i * 3)) % 1, sisi = i % 2 ? 1 : -1;
        return <mesh key={i} position={[12 - u * 30, 0.9 + rand(i * 5) * 3.4, sisi * (1.75 + rand(i * 7) * 1.2)]}><boxGeometry args={[3 + rand(i) * 3, 0.05, 0.05]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.65 * angin * Math.sin(u * Math.PI)} depthWrite={false} /></mesh>;
      })}
    </group>
  );
};

// ------------------------------------------------------------------ cameras (positions relative to LAPANGAN)
type Shot = View & {fov: number; shadow: number};
const hookShot = (tl: TL, t: number): Shot => {  // t < 0: the run-up, at the video's end
  const p = rel(tl.s(t < 0 ? tl.length + t : t)), k = ramp(t, 0.25, tl.P0 - 0.35);
  const d = ramp(t, tl.P0 + 0.1, tl.at(1) - tl.P0);  // after the stop: slowly in on the car sliding back
  const c = mix([31, 2.2, 16], mix([14, 40, 165], [20, 30, 100], d), k), jauh = mix(p, mix([27, 58, 0], [p[0] * 0.8, p[1] * 0.7 + 4, 0], d), k);
  return {cam: c, at: mix([5, 3.4, -3], jauh, ramp(t, 0, 0.8)), fov: lerp(66, 56, k), shadow: lerp(45, 130, k)};
};
const ikut = (p: V3, d: number): Shot => ({cam: [p[0] * 0.72 - 3, p[1] * 0.8 + 5, d], at: [p[0] * 0.92, p[1] * 0.95 + 1, 0], fov: 52, shadow: 60});
const campur = (a: Shot, b: Shot, k: number): Shot => ({cam: mix(a.cam, b.cam, k), at: mix(a.at, b.at, k), fov: lerp(a.fov, b.fov, k), shadow: lerp(a.shadow, b.shadow, k)});
// beside the front bogie, square on to the wheels and the rail they run on
const bogi = (s: number, d: number, geser: number): Shot => ({cam: add(titik(s + POROS, 0.15, d), [geser, -0.3, 0]), at: titik(s + POROS, 0.25, 0), fov: 40, shadow: 14});
const shotAt = (tl: TL, t: number): Shot => {
  const s = tl.s(t), p = rel(s);
  if (t >= tl.E) return hookShot(tl, t - tl.length);
  if (t < tl.at(1)) return hookShot(tl, t);
  if (t < tl.at(2)) {
    // 2 beside the climbing car, drawing back to show the red mark, then in to the bogie, then back for the rewind
    const jauh = ikut(p, lerp(48, 84, ramp(t, tl.at(1), (tl.F - tl.at(1)) * 0.8)));
    const u = clamp((t - tl.F) / (tl.RW - tl.F), 0, 1), k = ramp(t, tl.F + 0.1, 0.65) * (1 - ramp(t, tl.RW - 0.1, 0.45));
    return campur(jauh, bogi(S_LEPAS, 10.5 - 2.2 * u, 1.6 - 3 * u), k);
  }
  // 3 beside the car, closing on the bogie as it turns over at the top, then far back for the whole green loop
  const dekat = campur(ikut(p, 46), bogi(s, 11, -0.8), ramp(t, lerp(tl.at(2), tl.T, 0.45), (tl.T - tl.at(2)) * 0.35));
  const v = clamp((t - tl.T) / (tl.E - tl.T), 0, 1);
  return campur(dekat, {cam: [16 - 22 * v, 62 - 14 * v, 262 - 14 * v], at: [0, 70 - 2 * v, 0], fov: 56, shadow: 150}, ramp(t, tl.T + 0.12, 1.1));
};

// ------------------------------------------------------------------ the scene
const TANPA: Kereta[] = [], palang = (u: number) => palangFor([], u);
// an open field: sight lines that clear the woods off the loop's ground, and one that takes the city's small Monas away
const BERSIH: View[] = [...[-100, -70, -40, -10, 20, 50, 80, 110].map((x) => ({cam: add(LAPANGAN, [x, 1, 75]), at: add(LAPANGAN, [x, 1, -110])})),
  {cam: add(LAPANGAN, [MASUK, 1, Z1]), at: add(LAPANGAN, [130, 1, Z1])}, {cam: [152, 1, 33], at: [152, 1, 34]}];
const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const shot = shotAt(tl, t), cam_ = add(LAPANGAN, shot.cam), f = add(LAPANGAN, shot.at), S = shot.shadow;
  const views = useMemo(() => [...viewsOf((u) => { const q = shotAt(tl, u); return {cam: add(LAPANGAN, q.cam), at: add(LAPANGAN, q.at)}; }, tl.length), ...BERSIH], [tl]);
  const {camera} = useThree(), cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...cam_); cam.lookAt(...f); cam.fov = shot.fov; cam.near = 0.3; cam.far = 3000; cam.updateProjectionMatrix();
  const sasaran = useMemo(() => new THREE.Object3D(), []);
  sasaran.position.set(...f); sasaran.updateMatrixWorld();
  const garis = useMemo(() => { const a: V3 = [MONAS[0], 2 * R + H0, MONAS[2]], b = rel(Math.PI * R); return Array.from({length: 11}, (_, i) => batang(mix(a, b, i / 11 + 0.02), mix(a, b, i / 11 + 0.065), 0.42)); }, []);
  const a1 = tl.at(1), a2 = tl.at(2), s = tl.s(t), ekor = t >= tl.E, pudar = 1 - ramp(t, tl.E - 0.5, 0.45);
  const puncak1 = t < a1 ? clamp(t < tl.P0 ? s : S_MEROSOT, 0, S_MEROSOT) : S_MEROSOT, puncak2 = t < a1 ? 0 : t < tl.F ? s : S_LEPAS;
  return (
    <>
      <group position={cam_}><Sky /></group>
      <fog attach="fog" args={['#d4e2ec', 300, 1500]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} />
      <ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - 200, f[1] + 230, f[2] + 190]} target={sasaran} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={900} shadow-bias={-0.0002} shadow-normalBias={0.03} />
      <DuniaKereta frame={frame} t={t} palangAt={palang} kereta={TANPA} views={views}>
        <group position={LAPANGAN}>
          <Lintasan />
          <group position={MONAS} scale={MONAS_K}><Bangunan jenis="monas" /></group>
          <Instans m={garis}><cylinderGeometry args={[1, 1, 1, 8]} /><meshBasicMaterial color="#ffffff" toneMapped={false} /></Instans>
          {!ekor && t < tl.T && <Jejak a={9} b={puncak1} c="#ff2f22" />}
          {t >= a1 && t < tl.T && <Jejak a={S_MEROSOT} b={puncak2} c="#ffc814" />}
          {t >= a2 && !ekor && <Jejak a={t < tl.T ? S_LEPAS : 9} b={t < tl.T ? s : KELILING - 9} c="#22e05c" o={pudar} />}
          <Mobil s={s} lepas={tl.lepas(t)} frame={frame} putar={t >= tl.F && t < tl.RW ? (t - tl.F) * 7 : 0}
            hijau={t >= a2 && !ekor ? ramp(t, a2 + 0.4, 0.5) : 0} angin={t >= a2 && !ekor ? 1 : t >= a1 && t < tl.F ? 0.6 : 0} />
        </group>
      </DuniaKereta>
    </>
  );
};

// ------------------------------------------------------------------ text on screen
const garisTepi = (w: number) => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill' as const});
const Spido: React.FC<{v: number; kabur: number; c: string; skala: number; o: number}> = ({v, kabur, c, skala, o}) => {
  const sud = (x: number) => Math.PI * (1.12 - (1.24 * x) / 240), pt = (x: number, r: number) => [200 + Math.cos(sud(x)) * r, 200 - Math.sin(sud(x)) * r];
  const busur = (a: number, b: number, r: number) => { const p = pt(a, r), q = pt(b, r); return `M${p[0]},${p[1]} A${r},${r} 0 ${b - a > 193 ? 1 : 0} 1 ${q[0]},${q[1]}`; };
  const j = pt(v, 142), n = pt(v, -28);
  return (
    <div style={{position: 'absolute', top: 1340, left: 0, width: '100%', display: 'flex', justifyContent: 'center', opacity: o, transform: `scale(${skala})`}}>
      <svg width={400} height={354} viewBox="0 -38 400 354">
        <circle cx={200} cy={200} r={194} fill="rgba(12,16,22,0.82)" />
        <path d={busur(0, 240, 172)} fill="none" stroke="#46505c" strokeWidth={18} /><path d={busur(0, v, 172)} fill="none" stroke={c} strokeWidth={18} />
        {Array.from({length: 13}, (_, i) => { const a = pt(i * 20, 158), b = pt(i * 20, i % 2 ? 146 : 136); return <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#fff" strokeWidth={i % 2 ? 3 : 6} />; })}
        <text x={200} y={-6} textAnchor="middle" fontFamily="Anton" fontSize={34} fill="#fff" letterSpacing={2} stroke="#000" strokeWidth={7} style={{paintOrder: 'stroke fill'}}>LAJU MASUK</text>
        <line x1={n[0]} y1={n[1]} x2={j[0]} y2={j[1]} stroke="#ff3b2e" strokeWidth={10} strokeLinecap="round" /><circle cx={200} cy={200} r={17} fill="#f4f4f4" />
        <g style={{filter: kabur > 0.02 ? `blur(${11 * kabur}px)` : undefined}}><text x={200} y={284} textAnchor="middle" fontFamily="Anton" fontSize={76} fill={c} stroke="#000" strokeWidth={8} style={{paintOrder: 'stroke fill'}}>{kabur > 0.5 ? '888' : Math.round(v)}</text></g>
        <text x={200} y={312} textAnchor="middle" fontFamily="Anton" fontSize={25} fill="#fff" stroke="#000" strokeWidth={5} style={{paintOrder: 'stroke fill'}}>KM/JAM</text>
      </svg>
    </div>
  );
};
const Overlay: React.FC<{tl: TL; tanya: string; angka: string}> = ({tl, tanya, angka}) => {
  const frame = useCurrentFrame(), {fps, width, height} = useVideoConfig(), t = frame / fps;
  const pop = (from: number) => spring({frame: frame - Math.round(from * fps), fps, config: {damping: 10, stiffness: 190}});
  const a1 = tl.at(1), a2 = tl.at(2), ekor = t >= tl.E, besar = t < a1 || ekor, jawab = t >= tl.A && !ekor;
  // a label at a point of the field
  const shot = shotAt(tl, t), kamera = new THREE.PerspectiveCamera(shot.fov, width / height, 0.3, 3000);
  kamera.position.set(...shot.cam); kamera.lookAt(...shot.at); kamera.updateMatrixWorld();
  const label = (p: V3, c: string, teks: string, o: number, size: number, dx = 0, dy = 0) => {
    const v = new THREE.Vector3(...p).project(kamera), x = (v.x + 1) * width / 2 + dx, y = (1 - v.y) * height / 2 + dy;
    if (o < 0.01 || v.z > 1 || x < 60 || x > width - 60 || y < 60 || y > height - 200) return null;
    const tepi = teks.length * size * 0.26 + 44;  // half the text's width and a margin: never cut off by the screen's edge
    return <div style={{position: 'absolute', left: clamp(x, tepi, width - tepi), top: y, transform: 'translate(-50%, -50%)', fontFamily: 'Anton', fontSize: size, color: c, opacity: o, whiteSpace: 'nowrap', ...garisTepi(8)}}>{teks}</div>;
  };
  const v = tl.masuk(t), kabur = t >= a2 && t < tl.A ? ramp(t, a2, 0.3) : 0;
  const c = ekor || t < a1 ? '#ff5a4a' : t < a2 ? '#ffc814' : t < tl.A ? '#ffffff' : '#3ee06a';
  const lepas = t >= tl.F && t < tl.RW ? pop(tl.F + 0.55) : 0, mundur = t >= tl.RW && t < a2, out = 1 - ramp(t, tl.E - 0.25, 0.2);
  const lebar = t < a1 ? ramp(t, tl.P0 * 0.65, 0.5) : t >= tl.T && !ekor ? ramp(t, tl.T + 0.8, 0.4) * out : 0;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {besar && <div style={{position: 'absolute', top: 100, width: '100%', boxSizing: 'border-box', textAlign: 'center', fontFamily: 'Anton', fontSize: 146, lineHeight: 1.04, color: '#fff', letterSpacing: 2, padding: '0 50px', ...garisTepi(12)}}>{tanya}</div>}
      {!besar && !jawab && <div style={{position: 'absolute', top: 70, left: 50, fontFamily: 'Anton', fontSize: 50, color: '#fff', letterSpacing: 1, ...garisTepi(7)}}>{tanya}</div>}
      {/* the height creeping towards the top of the loop */}
      {t >= a1 && t < tl.A && (
        <div style={{position: 'absolute', top: 160, left: 50, background: 'rgba(12,16,22,0.8)', borderRadius: 22, padding: '4px 26px 8px', display: 'flex', alignItems: 'baseline', gap: 16, fontFamily: 'Anton'}}>
          <span style={{fontSize: 40, color: '#e8e2d0', letterSpacing: 2}}>TINGGI</span>
          <span style={{fontSize: 92, minWidth: 150, textAlign: 'right', color: t < a2 ? '#ffc814' : '#fff'}}>{Math.round(tinggi(tl.s(t)))}</span>
          <span style={{fontSize: 46, color: '#fff'}}>/ 132 m</span>
        </div>
      )}
      {t < a1 ? label([MONAS[0], 78, MONAS[2]], '#fff', 'MONAS 132 m', lebar * (1 - ramp(t, tl.P0 + 0.35 * (a1 - tl.P0), 0.25)), 58, 40)
        : label(mix([MONAS[0], 2 * R + H0, MONAS[2]], rel(Math.PI * R), 0.4), '#fff', '132 m', lebar, 64, -110, 30)}
      {t >= tl.P0 && t < a1 && label(titik(S_MEROSOT + 8, 13, 0), '#ff5a4a', '39 m', Math.min(pop(tl.P0), 1), 84)}
      {lepas > 0.01 && <div style={{position: 'absolute', top: 300, width: '100%', textAlign: 'center', transform: `scale(${lepas})`, fontFamily: 'Anton', fontSize: 160, color: '#ff3326', letterSpacing: 2, ...garisTepi(14)}}>RODA LEPAS</div>}
      {mundur && <div style={{position: 'absolute', top: 420, width: '100%', textAlign: 'center', fontFamily: 'Anton', fontSize: 110, color: '#fff', opacity: Math.floor(frame / 5) % 3 ? 1 : 0.35, ...garisTepi(10)}}>◀◀</div>}
      {mundur && <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(255,255,255,0.10) 0 4px, rgba(0,0,0,0.10) 4px 10px)', backgroundPositionY: frame * 13}} />}
      {jawab && (
        <div style={{position: 'absolute', top: 110, width: '100%', textAlign: 'center', transform: `scale(${Math.min(pop(tl.A), 1.05)})`, opacity: out, fontFamily: 'Anton'}}>
          <div style={{fontSize: 180, lineHeight: 1.05, color: '#FFD400', letterSpacing: 2, whiteSpace: 'nowrap', ...garisTepi(16)}}>{angka}</div>
          <div style={{fontSize: 66, color: '#fff', letterSpacing: 1, transform: `scale(${t >= tl.A + 0.9 ? pop(tl.A + 0.9) : 0})`, ...garisTepi(9)}}>2x kecepatan maksimal KRL</div>
        </div>
      )}
      {/* the dial leaves once the answer has landed: the car runs out of the loop's foot right there */}
      <Spido o={ekor ? ramp(t, tl.E, 0.2) : 1 - ramp(t, tl.A + 0.7, 0.4)} v={v} kabur={kabur} c={c} skala={jawab ? 1 + 0.12 * Math.max(0, 1 - (t - tl.A) * 3) : 1} />
      <div style={{position: 'absolute', top: 1700, width: '100%', textAlign: 'center', fontFamily: 'sans-serif', fontWeight: 700, fontSize: 27, color: '#fff', textShadow: '0 2px 6px #000, 0 0 3px #000'}}>
        ILUSTRASI: kereta kosong, meluncur tanpa motor, gesekan diabaikan
      </div>
    </AbsoluteFill>
  );
};

export const KrlLoopSetinggiMonas: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const at = (s: number) => Math.max(0, Math.round(s * fps));
  const bunyi = (nama: string, dari: number, volume: number, sampai?: number) => (
    <Sequence key={`${nama}${dari}`} from={at(dari)} durationInFrames={sampai === undefined ? undefined : Math.max(1, at(sampai) - at(dari))}><Audio src={staticFile(`sfx/${nama}.wav`)} volume={volume} /></Sequence>
  );
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={frame / fps} tl={tl} />
      </ThreeCanvas>
      <Overlay tl={tl} tanya="SEKENCANG APA BIAR LOLOS?" angka="205 KM/JAM" />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.4} /></Sequence>
      {/* 1 the run up, the key word, the slide back */}
      {bunyi('kereta', 0, 0.22, tl.P0)}
      {bunyi('question', tl.key(0), 0.3)}
      {bunyi('huu', tl.P0 + 0.25, 0.25, tl.at(1))}
      {/* 2 faster, the wheels leave the rail, a heartbeat in the freeze, the tape rewound */}
      {bunyi('riser', tl.at(1) + 0.1, 0.22, tl.F)}
      {bunyi('metal', tl.F, 0.4)}
      {bunyi('wrong', tl.F + 0.5, 0.3)}
      {bunyi('heartbeat', tl.F + 0.8, 0.35, tl.RW)}
      {bunyi('weird', tl.RW, 0.25, tl.at(2))}
      {/* 3 the last run, over the top, the answer */}
      {bunyi('kereta', tl.at(2), 0.25, tl.T)}
      {bunyi('correct', tl.A, 0.4)}
      {bunyi('sorak', tl.A + 0.15, 0.25, tl.E)}
      {[tl.at(1), tl.at(2), tl.E].map((s) => bunyi('whoosh', s, 0.15))}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
