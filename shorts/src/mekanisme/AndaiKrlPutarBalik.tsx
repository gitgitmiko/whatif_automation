import {useEffect, useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, Many, V3, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {UnitKereta} from '../kit3d/kereta/armada';
import {Kendaraan} from '../kit3d/kendaraan';
import {Pemeran} from '../kit3d/tokoh/pemeran';
import {G, Naskah, P, Path, Sky, TOP, View, captionLines, makeTextures, off, viewsOf} from './dunia';
import {DuniaKereta, palangFor} from './duniaKereta';
import {Bentuk, Trotoar} from './trotoar';

// "Andai KRL putar balik": how wide a U a 12-car KRL needs. On the meadow north of the city.
// 1 hook: a motorcycle makes its U-turn on the road, the KRL beside it noses into a tiny U and jams after one car.
// 2 the U across a football pitch's width, then its length: both times the corners of the first two cars close up and touch.
// 3 the U widens past a second pitch, the corners stay apart, all 12 cars sweep round; the head comes out: ± 200 METER.
//   The cabs at both ends light in turn, the camera dives, and the hook's own approach (its time run from below zero)
//   leads into frame 0.
// Every car is a rigid body on two bogies that sit on the rail curve; the bend between cars, and where the train jams,
// are computed from that.

const LAP: V3 = [165, 0, 430];              // the centre of the big U's arc; its legs run towards +z, the train enters on the left one
const HK: V3 = [150, 0, 600];               // the hook's own track: where its tight arc starts; the train comes towards +z
const KL = 20, POROS = 3.1, SELA = 0.5, HW = 1.4, N = 12;  // car, bogie pivot from its end, gap, half width, cars
const R1 = 34, R2 = 52.5, R3 = 100, RH = 14;  // half a pitch's width, half its length, the answer; the hook's
const XJ = 6.2, RM = 1.9, ZM = 13, LM = 15;   // the road beside the hook's track; the motorcycle's turn, where, its straights
const REL = TOP + 0.146;
const clamp = (x: number, a: number, b: number) => Math.min(Math.max(x, a), Math.max(a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ramp = (t: number, a: number, d: number) => smooth(clamp((t - a) / Math.max(d, 1e-3), 0, 1));
const wordAt = (n: Naskah, i: number, re: RegExp, after = -1) => n.lines[i].words.find((x) => x.s >= after && re.test(x.w.toLowerCase().replace(/[^a-z0-9]/g, '')))?.s;

// ------------------------------------------------------------------ the roads: straight, half circle to the right, straight
const jalurU = (R: number): Path => (s) => {
  if (s <= 0) return {x: -R, z: -s, yaw: 0};
  if (s >= Math.PI * R) return {x: R, z: s - Math.PI * R, yaw: Math.PI};
  const a = s / R;
  return {x: -R * Math.cos(a), z: -R * Math.sin(a), yaw: a};
};
const uHook = jalurU(RH);
const jalurHook: Path = (s) => { const p = uHook(s); return {x: -p.x - RH, z: -p.z, yaw: p.yaw + Math.PI}; };

type Badan = {x: number; z: number; yaw: number};
const gerbong = (path: Path, muka: number, i: number): Badan => {
  const f = muka - i * (KL + SELA), a = path(f - POROS), b = path(f - KL + POROS);
  return {x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, yaw: Math.atan2(a.x - b.x, b.z - a.z)};
};
// a point of a car: metres ahead of its middle, metres to its right
const titik = (b: Badan, maju: number, kanan: number): [number, number] => [b.x + Math.sin(b.yaw) * maju + Math.cos(b.yaw) * kanan, b.z - Math.cos(b.yaw) * maju + Math.sin(b.yaw) * kanan];
// the joint behind car i: its middle, its heading and how far apart the two inner corners are (0: they touch)
const sambungan = (path: Path, muka: number, i: number) => {
  const a = gerbong(path, muka, i), b = gerbong(path, muka, i + 1);
  const p = titik(a, -KL / 2, HW), q = titik(b, KL / 2, HW), c = titik(a, -KL / 2, 0), d = titik(b, KL / 2, 0);
  const yaw = Math.atan2(Math.sin(a.yaw) + Math.sin(b.yaw), Math.cos(a.yaw) + Math.cos(b.yaw));
  return {a, b, yaw, x: (c[0] + d[0]) / 2, z: (c[1] + d[1]) / 2, dalam: [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
    celah: (p[0] - q[0]) * Math.sin(yaw) - (p[1] - q[1]) * Math.cos(yaw)};
};
// how far the nose gets before the first pair of cars touches
const mentok = (path: Path) => { let s = 0; while (s < 200 && sambungan(path, s, 0).celah > 0.035) s += 0.02; return s; };
const S1 = mentok(jalurU(R1)), S2 = mentok(jalurU(R2)), SH = mentok(jalurHook);

// ------------------------------------------------------------------ the script's times
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length, a1 = at(1), a2 = at(2);
  const HENTI = 2.2;                                                       // the hook's train jams
  const M1 = clamp(key(1), a1 + 2.2, a1 + 0.48 * (a2 - a1)), C1 = M1 - 0.95;   // the corners touch; the close-up before it
  const W2 = clamp((wordAt(n, 1, /^(pakai|panjangnya)$/, M1 + 0.5) ?? 0) - 0.1, M1 + 0.95, Math.min(a1 + 0.6 * (a2 - a1), a2 - 3.2));
  const C2 = clamp((wordAt(n, 1, /^masih$/, W2 + 0.5) ?? W2 + 1.8) - 0.55, W2 + 1.35, a2 - 1.7), M2 = C2 + 0.75;
  const A = Math.min(Math.max(key(2), a2 + 2.6), L - 4);
  const C3 = a2 + 0.42 * (A - a2), W4 = a2 + 0.72 * (A - a2);              // the corners in the clear; the whole curve
  const E = clamp((wordAt(n, 2, /^(kalau|motor)$/, A + 2.4) ?? L - 1.4) - 0.1, L - 1.8, L - 1.2);
  const K = clamp((wordAt(n, 2, /^(kabin|masinis)$/, A + 1) ?? 0) - 0.2, A + 1.5, E - 1.7);
  const V = 45, T = 1.4, S3 = Math.PI * R3 + 14;
  return {at, key, length: L, HENTI, M1, C1, W2, C2, M2, A, C3, W4, E, K,
    hook: (t: number) => t < a1 - 0.1 || t >= E,
    tau: (t: number) => (t >= E ? t - L : t),                              // the hook's own clock: below 0 just before the loop
    // the hook's train: at speed until 0, brakes into the jam, then pushes again and again
    mukaHook: (u: number) => {
      const D = 12, v = 2 * D / HENTI;
      if (u < 0) return SH - D + v * u;
      if (u < HENTI) return SH - D * (1 - u / HENTI) ** 2;
      const d = (u - HENTI) % 1.7;
      return SH - 1.1 * ramp(d, 0.25, 0.75) * (1 - ramp(d, 1.25, 0.4));
    },
    R: (t: number) => (t < W2 ? R1 : t < a2 - 0.1 ? lerp(R1, R2, ramp(t, W2 + 0.1, 0.8)) : lerp(R2, R3, ramp(t, a2 + 0.05, (C3 - a2) * 0.85))),
    putar: (t: number) => 1 - ramp(t, W2 + 0.1, 0.8),                      // 1: the pitch's length runs along the legs
    dua: (t: number) => ramp(t, a2 + 0.05, (C3 - a2) * 0.85),              // the second pitch slides in
    muka: (t: number) => {
      if (t < W2) return S1 - 46 *clamp((M1 - t) / (M1 - a1), 0, 1) ** 1.6;
      if (t < a2 - 0.1) return S2 - 48 *clamp((M2 - t) / (M2 - W2), 0, 1) ** 1.6;
      if (t < C3) return S2;
      if (t < W4) return 150 + 20 * (t - C3);
      if (t < A) return S3 + V * (t - A);
      const u = Math.min((t - A) / T, 1);
      return S3 + V * T / 2 * (1 - (1 - u) ** 2);
    },
    // which cab is lit: 0 the head's, 1 the tail's
    kabin: (t: number) => (t < K || t >= E ? -1 : Math.floor((t - K) / 0.45) % 2),
    dekat: (t: number) => (t >= C1 && t < W2) || (t >= C2 && t < a2 - 0.1) || (t >= C3 && t < W4)};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ track along any path: ballast, sleepers, rails
const sapu = (path: Path, prof: [number, number][], ss: number[]) => {
  const pos: number[] = [], uv: number[] = [], ps: P[] = ss.map(path);
  for (let i = 0; i + 1 < ps.length; i++) for (let j = 0; j + 1 < prof.length; j++) {
    const v = (p: P, [o, y]: [number, number]) => { const [x, z] = off(p, o); return [x, y, z]; };
    const a = v(ps[i], prof[j]), b = v(ps[i], prof[j + 1]), c = v(ps[i + 1], prof[j + 1]), d = v(ps[i + 1], prof[j]);
    for (const q of [a, b, c, a, c, d]) { pos.push(...q); uv.push(q[0], q[2]); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
};
type Tekstur = ReturnType<typeof makeTextures>;
const Rel: React.FC<{path: Path; busur: number; s1: number; s2: number; k: number; T: Tekstur}> = ({path, busur, s1, s2, k, T}) => {
  const g = useMemo(() => {
    const ss = [s1, 0], n = Math.max(24, Math.ceil(busur / 1.2));
    for (let i = 1; i <= n; i++) ss.push((busur * i) / n);
    if (s2 > busur) ss.push(s2);
    const w = 0.5 * (1 + k), rel = (o: number): [number, number][] => [[o - 0.075, TOP], [o - 0.02, TOP + 0.03], [o - 0.036 * w, TOP + 0.11], [o - 0.036 * w, REL], [o + 0.036 * w, REL], [o + 0.036 * w, TOP + 0.11], [o + 0.02, TOP + 0.03], [o + 0.075, TOP]];
    const kepala = (o: number): [number, number][] => [[o - 0.03 * k, REL + 0.004], [o + 0.03 * k, REL + 0.004]];
    const o = (G / 2) * k;
    return {balas: sapu(path, [[-2.5 * k, 0], [-1.75 * k, 0.27], [1.75 * k, 0.27], [2.5 * k, 0]], ss), kiri: sapu(path, rel(-o), ss), kanan: sapu(path, rel(o), ss), ka: sapu(path, kepala(-o), ss), kb: sapu(path, kepala(o), ss)};
  }, [path, busur, s1, s2, k]);
  useEffect(() => () => Object.values(g).forEach((x) => x.dispose()), [g]);
  const bantalan = useMemo(() => Array.from({length: Math.floor((s2 - s1) / 0.65)}, (_, i) => { const p = path(s1 + i * 0.65); return {p: [p.x, TOP - 0.08, p.z] as V3, s: [2.6 * k, 1, 1] as V3, ry: -p.yaw}; }), [path, s1, s2, k]);
  return (
    <>
      <mesh geometry={g.balas} receiveShadow frustumCulled={false}><meshStandardMaterial map={T.ballast} roughness={1} side={THREE.DoubleSide} /></mesh>
      <Many key={bantalan.length} at={bantalan}><boxGeometry args={[1, 0.16, 0.27]} /><meshStandardMaterial color="#8c8475" roughness={0.9} /></Many>
      {[g.kiri, g.kanan].map((x, i) => <mesh key={i} geometry={x} castShadow frustumCulled={false}><meshStandardMaterial color="#7a5a46" metalness={0.4} roughness={0.6} side={THREE.DoubleSide} /></mesh>)}
      {[g.ka, g.kb].map((x, i) => <mesh key={i} geometry={x} frustumCulled={false}><meshStandardMaterial color="#f2f6fa" emissive="#cfe4ff" emissiveIntensity={0.3} metalness={0.6} roughness={0.25} side={THREE.DoubleSide} /></mesh>)}
    </>
  );
};

// ------------------------------------------------------------------ the KRL: 12 rigid cars, a bellows at each joint
const Krl: React.FC<{path: Path; muka: number; k: number; frame: number; kabin?: number}> = ({path, muka, k, frame, kabin = -1}) => (
  <>
    {Array.from({length: N}, (_, i) => {
      const b = gerbong(path, muka, i), ujung = i === 0 || i === N - 1, balik = i === N - 1, f = muka - i * (KL + SELA);
      return (
        <group key={i}>
          <group position={[b.x, REL, b.z]} rotation={[0, Math.PI / 2 - b.yaw + (balik ? Math.PI : 0), 0]} scale={[1, k, k]}>
            <UnitKereta nama={ujung ? 'jr205' : 'jr205_tengah'} spin={((balik ? -1 : 1) * f) / 0.46} frame={frame} lit={kabin === (balik ? 1 : 0) && ujung} />
          </group>
          {i + 1 < N && (() => {
            const j = sambungan(path, muka, i);
            return (
              <group position={[j.x, REL, j.z]} rotation={[0, Math.PI / 2 - j.yaw, 0]} scale={[1, k, k]}>
                <Box p={[0, 0.78, 0]} s={[0.9, 0.22, 0.26]} c="#33363b" m={0.4} />
                {[-0.15, -0.05, 0.05, 0.15].map((x, q) => <Box key={x} p={[x, 2.1, 0]} s={[0.06, q % 2 ? 2.1 : 2.2, q % 2 ? 0.92 : 1.02]} c={q % 2 ? '#1d1f22' : '#2e3136'} r={0.95} />)}
              </group>
            );
          })()}
        </group>
      );
    })}
  </>
);
const warnaCelah = (c: number) => (c < 0.07 ? '#ff2418' : c < 0.16 ? '#ffb400' : '#18f07a');
// two glowing lines along the facing ends of two cars, run on past the roof so the angle between them reads from above
const Penanda: React.FC<{path: Path; muka: number; i: number; t: number}> = ({path, muka, i, t}) => {
  const j = sambungan(path, muka, i), c = warnaCelah(j.celah), kena = j.celah < 0.07;
  const bahan = <meshBasicMaterial color={c} toneMapped={false} />;
  return (
    <>
      {[{b: j.a, m: -KL / 2 + 0.05}, {b: j.b, m: KL / 2 - 0.05}].map(({b, m}, q) => {
        const [x, z] = titik(b, m, -1.0), [cx, cz] = titik(b, m, HW + 0.05);
        return (
          <group key={q}>
            <mesh position={[x, REL + 3.86, z]} rotation={[0, Math.PI / 2 - b.yaw, 0]}><boxGeometry args={[0.07, 0.07, 4.9]} />{bahan}</mesh>
            <mesh position={[cx, REL + 2.45, cz]} rotation={[0, Math.PI / 2 - b.yaw, 0]}><boxGeometry args={[0.09, 2.85, 0.09]} />{bahan}</mesh>
          </group>
        );
      })}
      {kena && [0, 0.5].map((d) => { const u = (t * 1.6 + d) % 1; return (
        <mesh key={d} position={[j.dalam[0], REL + 3.95, j.dalam[1]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.25 + u * 1.1, 0.36 + u * 1.2, 40]} /><meshBasicMaterial color="#ff2418" transparent opacity={1 - u} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} /></mesh>
      ); })}
    </>
  );
};

// ------------------------------------------------------------------ a football pitch, 105 x 68 m, its length along x
const garisLap = (() => {
  const W = 0.55, out: {p: V3; s: V3}[] = [], b = (x: number, z: number, w: number, d: number) => out.push({p: [x, 0.05, z], s: [w, 0.03, d]});
  for (const s of [1, -1]) {
    b(0, s * 33.7, 105, W); b(s * 52.2, 0, W, 68);
    b(s * 36, 0, W, 40.3); b(s * 44.2, 20.1, 16.5, W); b(s * 44.2, -20.1, 16.5, W); b(s * 47, 0, W, 18.3); b(s * 49.7, 9.2, 5.5, W); b(s * 49.7, -9.2, 5.5, W);
  }
  b(0, 0, W, 68);
  return out;
})();
const strip = [0, 1].map((k) => Array.from({length: 5}, (_, i) => ({p: [-47.25 + (i * 2 + k) * 10.5, 0.015, 0] as V3, s: [10.5, 0.03, 68] as V3})));
const Lapangan: React.FC<{nyala: number}> = ({nyala}) => (
  <group>
    {strip.map((at, k) => <Many key={k} at={at}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color={k ? '#3f9f3a' : '#5cbf4b'} emissive="#9dff7a" emissiveIntensity={0.35 * nyala} roughness={1} /></Many>)}
    <Many at={garisLap}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.35} /></Many>
    <mesh position={[0, 0.05, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.15]}><torusGeometry args={[9.15, 0.28, 8, 64]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.35} /></mesh>
    {/* the goals stand a little inside their lines: the rails run along these in two of the tries */}
    {[1, -1].map((s) => (
      <group key={s} position={[s * 47.6, 0, 0]} scale={[s, 1, 1]}>
        {[-3.66, 3.66].map((z) => <mesh key={z} position={[0, 1.22, z]} castShadow><cylinderGeometry args={[0.13, 0.13, 2.44, 10]} /><meshStandardMaterial color="#ffffff" /></mesh>)}
        <mesh position={[0, 2.44, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.13, 0.13, 7.5, 10]} /><meshStandardMaterial color="#ffffff" /></mesh>
        <mesh position={[0.9, 1.22, 0]} rotation={[0, 0, 0.62]}><boxGeometry args={[0.03, 2.95, 7.3]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.4} depthWrite={false} /></mesh>
      </group>
    ))}
  </group>
);
// a measuring line across the U at z, from its middle outwards; r: its thickness
const Ukur: React.FC<{R: number; z: number; r: number; c: string; k: number}> = ({R, z, r, c, k}) => k > 0.01 && (
  <group position={[0, 5.5, z]}>
    <mesh><boxGeometry args={[Math.max(2 * R * k - 5 * r, 0.1), r, r]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
    {[1, -1].map((s) => (
      <group key={s}>
        <mesh position={[s * (R * k - 2.2 * r), 0, 0]} rotation={[0, 0, -s * Math.PI / 2]}><coneGeometry args={[1.9 * r, 4.4 * r, 20]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
        {k > 0.95 && <mesh position={[s * R, 0, 0]}><boxGeometry args={[r * 0.7, r, 9 * r]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>}
      </group>
    ))}
  </group>
);

// ------------------------------------------------------------------ the hook's road and its motorcycle
const JALAN: Bentuk = {titik: [[XJ, -190], [XJ, 95]], tepi: 3, putus: (x) => x < XJ};   // paved on the far side only: the track is on the other
const garisJalan = Array.from({length: 56}, (_, i) => ({p: [XJ, 0.05, -186 + i * 5] as V3, s: [0.14, 0.02, 2.4] as V3}));
// s metres round its lap: down the left lane towards the camera, the U-turn, back up the other lane, a U-turn out of sight
const VM = 5.6, S0 = LM - 1.6;                       // 1.6 m before the turn at frame 0
const motorDi = (u: number) => {
  const putaran = 2 * LM + 2 * Math.PI * RM, s = (((S0 + VM * u) % putaran) + putaran) % putaran, b = Math.PI * RM;
  if (s < LM) return {x: XJ + RM, z: ZM - LM + s, yaw: Math.PI, miring: 0};
  if (s < LM + b) { const a = (s - LM) / RM; return {x: XJ + RM * Math.cos(a), z: ZM + RM * Math.sin(a), yaw: Math.PI + a, miring: 0.42 * Math.sin(a) ** 0.6}; }
  if (s < 2 * LM + b) return {x: XJ - RM, z: ZM - (s - LM - b), yaw: 2 * Math.PI, miring: 0};
  const a = (s - 2 * LM - b) / RM;
  return {x: XJ - RM * Math.cos(a), z: ZM - LM - RM * Math.sin(a), yaw: a, miring: 0.42 * Math.sin(a) ** 0.6};
};
const Hook: React.FC<{u: number; frame: number; tl: TL; T: Tekstur}> = ({u, frame, tl, T}) => {
  const m = motorDi(u), muka = tl.mukaHook(u);
  return (
    <group position={HK}>
      <Rel path={jalurHook} busur={Math.PI * RH} s1={-250} s2={Math.PI * RH + 230} k={1} T={T} />
      <Krl path={jalurHook} muka={muka} k={1} frame={frame} />
      {u > tl.HENTI - 0.5 && <Penanda path={jalurHook} muka={muka} i={0} t={u} />}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[XJ, 0.03, -47.5]} receiveShadow><planeGeometry args={[6, 285]} /><meshStandardMaterial color="#4c4f54" roughness={0.95} /></mesh>
      <Many at={garisJalan}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#f4f4f0" /></Many>
      <Trotoar jalan={JALAN} />
      <group position={[m.x, 0.04, m.z]} rotation={[0, Math.PI / 2 - m.yaw, 0]}>
        <group rotation={[m.miring, 0, 0]}><Kendaraan jenis="motor_matic" c="#1f7fd0" siapa="ojol" expr="senang" frame={frame} jarak={VM * u} /></group>
      </group>
      <Pemeran siapa="anak_sd" pose="menunjuk" expr="kaget" frame={frame} position={[10.7, 0.175, 3.5]} rotationY={-0.8} />
      <Pemeran siapa="bapak" pose="berdiri" expr="kaget" frame={frame + 11} position={[11.5, 0.175, 2.3]} rotationY={-0.8} />
    </group>
  );
};

// ------------------------------------------------------------------ the big U on the pitches
const Kabin: React.FC<{path: Path; muka: number; aktif: number; r: number; t: number}> = ({path, muka, aktif, r, t}) => aktif >= 0 && (() => {
  const b = gerbong(path, muka, aktif ? N - 1 : 0), [x, z] = titik(b, (aktif ? -1 : 1) * (KL / 2 + 0.6), 0), d = 0.85 + 0.15 * Math.sin(t * 20);
  return (
    <group position={[x, REL + 2.2 + r * 0.3, z]}>
      {[0.35, 0.65, 1].map((q, i) => <mesh key={q} scale={r * q * d}><sphereGeometry args={[1, 24, 16]} /><meshBasicMaterial color={i ? '#ffd23a' : '#fffbe0'} transparent opacity={[0.95, 0.45, 0.25][i]} depthWrite={false} toneMapped={false} /></mesh>)}
    </group>
  );
})();
const Lengkung: React.FC<{t: number; frame: number; tl: TL; T: Tekstur; jauh: number}> = ({t, frame, tl, T, jauh}) => {
  const R = tl.R(t), path = useMemo(() => jalurU(R), [R]), muka = tl.muka(t), p = tl.putar(t), d = tl.dua(t);
  const k = tl.dekat(t) || t >= tl.K ? 1 : t < tl.at(2) - 0.1 ? 1.35 : 2;
  const kk = t >= tl.K ? lerp(2,1, ramp(t, tl.K, tl.E - tl.K)) : k, nyala = Math.max(0, Math.sin(clamp((t - tl.A - 0.8) / 1.2, 0, 1) * Math.PI * 2)) * 1.2;
  const i = t >= tl.C3 ? 3 : 0, tali = t < tl.at(2) - 0.1 ? ramp(t, t < tl.W2 ? tl.at(1) + 0.15 : tl.W2 + 0.35, 0.4) : 0;
  return (
    <group position={LAP}>
      <Rel path={path} busur={Math.PI * R} s1={-300} s2={Math.PI * R + 300} k={kk} T={T} />
      <Krl path={path} muka={muka} k={kk} frame={frame} kabin={tl.kabin(t)} />
      <group position={[lerp(0, -52.5, d), 0, lerp(lerp(10, 18.5, p), -50, d)]} rotation={[0, (p * Math.PI) / 2, 0]}><Lapangan nyala={nyala} /></group>
      {d > 0 && <group position={[lerp(230, 52.5, d), 0, -50]}><Lapangan nyala={nyala} /></group>}
      {tl.dekat(t) && <Penanda path={path} muka={muka} i={i} t={t} />}
      {!tl.dekat(t) && t < tl.at(2) - 0.1 && <Ukur R={R} z={t < tl.W2 ? 30 : 22} r={1.0} c="#ffd400" k={tali} />}
      {/* it leaves by thinning out, always the full width */}
      {t >= tl.A && t < tl.K + 0.9 && <Ukur R={R3} z={4} r={2.6 * (1 - 0.98 * ramp(t, tl.K + 0.5, 0.4))} c="#ffffff" k={ramp(t, tl.A, 0.6)} />}
      {/* from close by the lit cab itself is enough */}
      {jauh > 70 && <Kabin path={path} muka={muka} aktif={tl.kabin(t)} r={clamp((jauh - 60) * 0.034, 0.3, 11)} t={t} />}
    </group>
  );
};

// ------------------------------------------------------------------ cameras
type Shot = {cam: V3; at: V3; fov: number; shadow: number};
const tambah = (o: V3, v: V3): V3 => [o[0] + v[0], o[1] + v[1], o[2] + v[2]];
const campur = (p: Shot, q: Shot, k: number): Shot => ({cam: p.cam.map((v, i) => lerp(v, q.cam[i], k)) as V3, at: p.at.map((v, i) => lerp(v, q.at[i], k)) as V3, fov: lerp(p.fov, q.fov, k), shadow: k < 0.75 ? p.shadow : q.shadow});
// low in front of the jam; before 0 it is still coming down
const kamHook = (tl: TL, u: number): Shot => {
  const a: Shot = {cam: [5.2, 1.7, 28], at: [4.7, 2.5, 0], fov: 54, shadow: 45}, b: Shot = {cam: [6.5, 3.4, 33], at: [0, 2, 4], fov: 54, shadow: 45}, c: Shot = {cam: [11.5, 10, 33], at: [-1.8, 0.8, 4], fov: 54, shadow: 45};
  const s = u < 0 ? {...a, cam: tambah(a.cam, [-0.4 * u, -1.8 * u, -3 * u])} : u < tl.HENTI ? campur(a, b, smooth(u / tl.HENTI)) : campur(b, c, smooth(clamp((u - tl.HENTI) / (tl.at(1) - tl.HENTI), 0, 1)));
  return {...s, shadow: 45, cam: tambah(HK, s.cam), at: tambah(HK, s.at)};
};
// from above a joint, the train running up the picture; the inner corner to the right
const kamCelah = (tl: TL, t: number, i: number, u: number): Shot => {
  const j = sambungan(jalurU(tl.R(t)), tl.muka(t), i), d = [Math.sin(j.yaw), -Math.cos(j.yaw)], r = [Math.cos(j.yaw), Math.sin(j.yaw)];
  const di = (maju: number, kanan: number, y: number): V3 => tambah(LAP, [j.x + d[0] * maju + r[0] * kanan, y, j.z + d[1] * maju + r[1] * kanan]);
  return {cam: di(-5 + 0.8 * u, 2 - 1.2 * u,20 - 2.2 * u), at: di(-0.3, 0.3, 3.4), fov: 42, shadow: 18};
};
const lebar = (y: number, z: number, atZ: number, fov: number, shadow: number, x = 0): Shot => ({cam: tambah(LAP, [x, y, z]), at: tambah(LAP, [x * 0.4, 0, atZ]), fov, shadow});
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const W2S = lebar(172, 182, 2, 50, 150), W4A = lebar(268, 272, -8, 56, 250, -10), W4B = lebar(292, 288, -12, 56, 250, 6);
  return [
    {from: 0, look: (_u, t) => kamHook(tl, t)},
    {from: tl.at(1) - 0.1, look: (u) => campur(lebar(130, 172, 8, 50, 120, -26), lebar(134, 164, 4, 50, 120, -4), u)},
    {from: tl.C1, look: (u, t) => kamCelah(tl, t, 0, u)},
    {from: tl.W2, look: (_u, t) => campur(lebar(130, 150, 8, 50, 150), W2S, ramp(t, tl.W2, 1.1))},
    {from: tl.C2, look: (u, t) => kamCelah(tl, t, 0, u)},
    {from: tl.at(2) - 0.1, look: (u) => campur(W2S, W4A, smooth(u))},
    {from: tl.C3, look: (u, t) => kamCelah(tl, t, 3, u * 0.5)},
    {from: tl.W4, look: (_u, t) => {
      const luas = campur(W4A, W4B, clamp((t - tl.W4) / (tl.K - tl.W4), 0, 1)), z = tl.muka(tl.E - 0.01) - Math.PI * R3;
      const muka: Shot = {cam: tambah(LAP, [R3 + 6, 4.5, z + 27]), at: tambah(LAP, [R3 + 0.5, 2.6, z - 4]), fov: 50, shadow: 70};
      const tahan = Math.min(1, 0.4 * (tl.E - tl.K));   // both cabs flash while the whole curve is still in the picture
      return campur(luas, muka, 1 - (1 - ramp(t, tl.K + tahan, tl.E - tl.K - tahan)) ** 1.3);
    }},
    {from: tl.E, look: (_u, t) => kamHook(tl, t - tl.length)},
  ];
};
const shotAt = (tl: TL, t: number) => {
  const shots = shotsOf(tl);
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].from) i++;
  const end = shots[i + 1]?.from ?? tl.length;
  return shots[i].look((t - shots[i].from) / (end - shots[i].from), t);
};
// sight lines over the whole meadow, so the world's woods leave it open for the rails and the pitches
const PADANG: View[] = Array.from({length: 60}, (_, i) => ({cam: [32 + i * 5, 0.5, 302], at: [32 + i * 5, 0.5, 760]}));

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const shot = shotAt(tl, t);
  const views = useMemo(() => [...viewsOf((u) => shotAt(tl, Math.min(u, tl.length - 0.01)), tl.length), ...PADANG], [tl]);
  const T = useMemo(makeTextures, []), palang = useMemo(() => (u: number) => palangFor([], u), []), kereta = useMemo(() => [], []);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera, f = shot.at, S = shot.shadow, tinggi = shot.cam[1];
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = clamp(tinggi * 0.08, 0.1, 20); cam.far = 3000;   // a far near plane from high up: thin layers on the ground stay apart
  cam.updateProjectionMatrix();
  const jauh = Math.hypot(shot.cam[0] - f[0], tinggi - f[1], shot.cam[2] - f[2]), q = Math.max(1, S / 50);
  return (
    <>
      <Sky />
      <fog attach="fog" args={['#d4e2ec', Math.max(150, tinggi * 2.2), Math.max(1400, tinggi * 7)]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} />
      <ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight key={S} position={[f[0] - 60 * q, 70 * q, f[2] + 45 * q]} target-position={f} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600 * q} shadow-camera-bias={-0.0002} shadow-normalBias={0.02 * q} />
      <DuniaKereta frame={frame} t={t} palangAt={palang} kereta={kereta} views={views}>
        {tl.hook(t) ? <Hook u={tl.tau(t)} frame={frame} tl={tl} T={T} /> : <Lengkung t={t} frame={frame} tl={tl} T={T} jauh={jauh} />}
      </DuniaKereta>
    </>
  );
};

// ------------------------------------------------------------------ text on screen
const garis = (w: number) => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill' as const, fontFamily: 'Anton'});
const Overlay: React.FC<{tl: TL; fps: number}> = ({tl, fps}) => {
  const frame = useCurrentFrame(), t = frame / fps, a1 = tl.at(1), a2 = tl.at(2);
  const pop = (from: number) => (t < from ? 0 : spring({frame: frame - Math.round(from * fps), fps, config: {damping: 10, stiffness: 190}}));
  const akhir = tl.length - 0.5, besar = t < a1 || t >= akhir, jawab = t < akhir ? pop(tl.A) * (1 - ramp(t, akhir - 0.25, 0.25)) : 0;
  const kata = (isi: string, dari: number, sampai: number, size: number, warna: string, top = 1345) => t >= dari && t < sampai && (
    <div style={{position: 'absolute', top, width: '100%', textAlign: 'center', fontSize: size, lineHeight: 1.05, color: warna, letterSpacing: 2, transform: `scale(${pop(dari)})`, ...garis(12)}}>{isi}</div>
  );
  // the gap between the cars' corners, as a bar that runs out
  const ukur = t >= a1 && t < tl.W4, celah = ukur ? Math.max(0, sambungan(jalurU(tl.R(t)), tl.muka(t), t >= tl.C3 ? 3 : 0).celah - 0.035) : 0, isi = clamp(celah / (SELA - 0.035), 0, 1);
  const melar = t >= a2 - 0.1 && t < tl.C3;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {besar && <div style={{position: 'absolute', top: 110, width: '100%', boxSizing: 'border-box', textAlign: 'center', fontSize: 164, lineHeight: 1.06, color: '#fff', letterSpacing: 1, padding: '0 50px', ...garis(13)}}>BUTUH<br /><span style={{color: '#FFD400'}}>SELEBAR APA?</span></div>}
      {!besar && t < tl.A && <div style={{position: 'absolute', top: 70, left: 50, fontSize: 58, color: '#fff', letterSpacing: 1, ...garis(8)}}>BUTUH SELEBAR APA?</div>}
      {ukur && !melar && (
        <div style={{position: 'absolute', top: 178, left: 50, right: 50}}>
          <div style={{fontSize: 46, color: '#fff', letterSpacing: 1, marginBottom: 6, ...garis(7)}}>SISA CELAH GERBONG</div>
          <div style={{height: 44, borderRadius: 22, background: 'rgba(10,14,20,.7)', border: '5px solid #fff', overflow: 'hidden'}}><div style={{height: '100%', width: `${isi * 100}%`, background: warnaCelah(celah + 0.035)}} /></div>
        </div>
      )}
      {kata('LEBAR LAPANGAN', a1 + 0.15, tl.C1, 124, '#FFD400')}
      {kata('BERADU!', tl.M1, tl.W2, 190, '#ff4a3a')}
      {kata('PANJANG LAPANGAN', tl.W2 + 0.3, tl.C2, 118, '#FFD400')}
      {kata('MASIH BERADU!', tl.M2, a2 - 0.1, 132, '#ff4a3a')}
      {kata('LEBARKAN LAGI...', a2, tl.C3, 126, '#FFD400')}
      {kata('LOLOS!', tl.C3 + 0.1, Math.max(tl.A, tl.C3 + 0.9), 190, '#6dff9e')}
      {tl.dekat(t) && <div style={{position: 'absolute', top: 1560, width: '100%', textAlign: 'center'}}><span style={{fontFamily: 'sans-serif', fontWeight: 600, fontSize: 32, color: '#fff', background: 'rgba(12,16,22,0.55)', borderRadius: 14, padding: '6px 18px'}}>ilustrasi</span></div>}
      {jawab > 0.01 && (
        <div style={{position: 'absolute', top: 85, width: '100%', textAlign: 'center', opacity: Math.min(jawab * 1.5, 1), transform: `scale(${jawab})`}}>
          <div style={{fontSize: 300, lineHeight: 1.08, color: '#FFD400', letterSpacing: 4, ...garis(18)}}>± 200</div>
          <div style={{fontSize: 150, lineHeight: 1.05, color: '#fff', letterSpacing: 6, ...garis(13)}}>METER</div>
        </div>
      )}
      {kata('HAMPIR 2 LAPANGAN BOLA', tl.A + 0.8, tl.K, 96, '#6dff9e')}
      {kata('KABIN DI DUA UJUNG', tl.K, tl.E, 102, '#FFD400')}
    </AbsoluteFill>
  );
};

export const AndaiKrlPutarBalik: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const bunyi = (s: number, nama: string, volume: number, lama?: number, laju = 1) => (
    <Sequence key={`${nama}${s}`} from={Math.max(0, Math.round(s * fps))} durationInFrames={lama === undefined ? undefined : Math.max(1, Math.round(lama * fps))}><Audio src={staticFile(`sfx/${nama}.wav`)} volume={volume} playbackRate={laju} /></Sequence>
  );
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={frame / fps} tl={tl} />
      </ThreeCanvas>
      <Overlay tl={tl} fps={fps} />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.4} /></Sequence>
      {/* line 1: brakes, the jam, another push */}
      {bunyi(tl.HENTI - 1.2, 'rem-decit', 0.2, 1.2)}{bunyi(tl.HENTI, 'metal', 0.4)}{bunyi(tl.key(0), 'question', 0.2)}{tl.HENTI + 1.7 < tl.at(1) - 0.3 && bunyi(tl.HENTI + 1.65, 'metal', 0.2)}
      {/* line 2: twice the train rolls in and the corners touch */}
      {bunyi(tl.at(1), 'kereta', 0.22, tl.M1 - tl.at(1))}{bunyi(tl.M1, 'hit', 0.45)}{bunyi(tl.M1 + 0.08, 'wrong', 0.25)}
      {bunyi(tl.W2 + 0.2, 'kereta', 0.22, tl.M2 - tl.W2 - 0.2)}{bunyi(tl.M2, 'hit', 0.45)}{bunyi(tl.M2 + 0.08, 'wrong', 0.25)}{bunyi(tl.M2 + 0.5, 'heartbeat', 0.25, tl.at(2) - tl.M2 - 0.5)}
      {/* line 3: wider, clear, the number, the two cabs */}
      {bunyi(tl.at(2), 'riser', 0.22, tl.C3 - tl.at(2))}{bunyi(tl.C3 + 0.1, 'sparkle', 0.3)}{bunyi(tl.C3, 'kereta', 0.22, tl.K - tl.C3)}{bunyi(tl.A, 'correct', 0.4)}
      {[0, 0.45, 0.9].map((d) => bunyi(tl.K + d, 'pop', 0.25))}
      {[tl.at(1) - 0.1, tl.C1, tl.W2, tl.C2, tl.at(2) - 0.1, tl.C3, tl.W4, tl.E].map((s) => bunyi(s, 'whoosh', 0.15))}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
