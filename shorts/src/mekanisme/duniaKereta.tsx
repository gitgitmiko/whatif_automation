import {useLayoutEffect, useMemo, useRef} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, Many, V3, rand} from '../kit3d/core';
import {PROPS} from '../kit3d/props';
import {Baju} from '../kit3d/personReal';
import {Hero3D} from '../kit3d/person';
import {Warga as Orang3D, helmDari} from '../kit3d/tokoh/warga';
import {JenisKendaraan, KENDARAAN, Kendaraan} from '../kit3d/kendaraan';
import {JenisWarung, WARUNG, Warung} from '../kit3d/warung';
import {NamaPemeran} from '../kit3d/tokoh/pemeran';
import {Bentuk, LEBAR, TINGGI, Trotoar} from './trotoar';
import {Burung, G, Gubuk, Path, Rail, TOP, TRAIN, Trees, View, bedShape, clearOf, makeTextures, off, sawahTex} from './dunia';

// One whole railway world for the mechanism sets: a double track running north-south (z) through a station, a level
// crossing on a busy road (trucks, SUVs, taxis, angkot, buses, motorbikes that queue when the gates come down), rice
// fields, a kampung with its mosque, an office district, a beach and the sea to the west, a volcano to the south.
// Deterministic (frame -> picture) so parallel renders agree. Track 1 (x = 0) runs towards -z, track 2 (x = -4.6) towards +z.

export const JALUR2 = -4.6;
export const path1: Path = (s) => ({x: 0, z: -s, yaw: 0});            // s grows southwards
export const path2: Path = (s) => ({x: JALUR2, z: s, yaw: Math.PI});  // s grows northwards
export const STASIUN = {z1: 140, z2: 300};    // platforms along z
export const PERLINTASAN = {x: 0, z: 0};      // the road crosses here
export const LAUT_X = -178;                    // the shoreline
export const trainLen = (cars: number) => TRAIN.loco!.len + cars * (TRAIN.carL + 0.8);

// ------------------------------------------------------------------ textures
const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
// office facade: glass bands and mullions, some windows lit
const facade = (glass: string, frame: string, seed: number) => tex(128, 128, (g) => {
  g.fillStyle = frame; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const v = rand(seed + x * 7 + y * 13);
    g.fillStyle = v > 0.82 ? '#f4e9c4' : glass;
    g.fillRect(x * 32 + 3, y * 32 + 5, 26, 22);
    g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x * 32 + 3, y * 32 + 5, 26, 5);
  }
});
const signTex = (text: string, bg: string, fg: string) => tex(1024, 192, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 192);
  g.fillStyle = fg; g.font = 'bold 120px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 512, 100);
});
const waterTex = () => tex(256, 256, (g) => {
  g.fillStyle = '#2a78ad'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    g.strokeStyle = `rgba(${200 + rand(i) * 55},${230 + rand(i + 1) * 25},255,${0.08 + rand(i + 2) * 0.18})`;
    g.lineWidth = 1 + rand(i + 3) * 1.5;
    const x = rand(i + 4) * 256, y = rand(i + 5) * 256, w = 8 + rand(i + 6) * 22;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 3, x + w, y); g.stroke();
  }
}, [60, 60]);
const sandTex = () => tex(256, 256, (g) => {
  g.fillStyle = '#e3cf9f'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) { const v = 180 + rand(i) * 60; g.fillStyle = `rgba(${v},${v - 20},${v - 60},0.5)`; g.fillRect(rand(i + 1) * 256, rand(i + 2) * 256, 1.5, 1.5); }
}, [40, 400]);
const asphaltTex = () => tex(256, 256, (g) => {
  g.fillStyle = '#4a4d52'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) { const v = 55 + rand(i) * 40; g.fillStyle = `rgba(${v},${v},${v + 4},0.6)`; g.fillRect(rand(i + 1) * 256, rand(i + 2) * 256, 1.5, 1.5); }
});

// ------------------------------------------------------------------ the road: a polyline, s -> point and heading
// From the north along the coast, round the corner, east across the tracks and into the city.
const ROAD: [number, number][] = [[-122, 900], [-122, 26], [-96, 0], [800, 0]];
const SEG = ROAD.slice(1).map((b, i) => { const a = ROAD[i]; return {a, b, L: Math.hypot(b[0] - a[0], b[1] - a[1])}; });
// The pavements: along the whole road, and along the office district's streets. At the level crossing they slope down to
// the road's own height (people and carts of the shots stand there at y = 0) and stop short of the tracks.
const datar = (x: number, a: number, b: number) => Math.min(Math.max(Math.max(a - x, x - b) / 4, 0), 1);
const JALAN: Bentuk = {titik: ROAD, tepi: 4, tinggi: (x, z) => (Math.abs(z) < 9 && x > -60 && x < 60 ? 0.01 + (TINGGI - 0.01) * datar(x, JALUR2 - 13, 13) : TINGGI), putus: (x, z) => Math.abs(z) < 9 && x > JALUR2 - 4.2 && x < 4.2};
const JALAN_KOTA: Bentuk[] = [60, 140, 220].flatMap((z) => [z, -z]).map((z) => ({titik: [[85, z], [305, z]], tepi: 4.5}));
// how high the pavement is under (x, z), 0 off it: whoever stands there is lifted onto it
export const tinggiTrotoar = (x: number, z: number) => {
  const di = (j: Bentuk, d: number) => d > j.tepi && d < j.tepi + LEBAR;
  if (x > -96 && di(JALAN, Math.abs(z)) && !JALAN.putus!(x, z)) return 0.045 + JALAN.tinggi!(x, z);
  if (z > 26 && di(JALAN, Math.abs(x + 122))) return 0.045 + TINGGI;
  return x > 85 && x < 305 && JALAN_KOTA.some((j) => di(j, Math.abs(z - j.titik[0][1]))) ? 0.045 + TINGGI : 0;
};
export const ROAD_LEN = SEG.reduce((n, s) => n + s.L, 0);
export const road: Path = (s) => {
  let u = ((s % ROAD_LEN) + ROAD_LEN) % ROAD_LEN;
  for (const g of SEG) {
    if (u <= g.L) {
      const k = u / g.L, dx = g.b[0] - g.a[0], dz = g.b[1] - g.a[1];
      return {x: g.a[0] + dx * k, z: g.a[1] + dz * k, yaw: Math.atan2(dx, -dz)};
    }
    u -= g.L;
  }
  return {x: 800, z: 0, yaw: Math.PI / 2};
};
const roadS = (x: number) => SEG[0].L + SEG[1].L + (x - SEG[2].a[0]);  // s of a point on the east-west stretch
const LANE = 1.9;  // keep left: lane centre this far left of the road's centre line

// ------------------------------------------------------------------ traffic: car-following, stopping at the gates
type Kind = 'sedan' | 'taxi' | 'suv' | 'pickup' | 'angkot' | 'bus' | 'trailer' | 'truk' | 'motor';
const LEN: Record<Kind, number> = {sedan: 3.8, taxi: 4.2, suv: 4.2, pickup: 4.2, angkot: 4, bus: 12, trailer: 6.5, truk: 6.2, motor: 2};
const VMAX: Record<Kind, number> = {sedan: 13, taxi: 12.5, suv: 13, pickup: 12, angkot: 10, bus: 10, trailer: 9, truk: 9.5, motor: 13.5};
const MIX: Kind[] = ['sedan', 'motor', 'suv', 'taxi', 'trailer', 'motor', 'angkot', 'sedan', 'bus', 'motor', 'pickup', 'suv', 'truk', 'taxi', 'motor', 'sedan'];
const CARC = ['#c2272d', '#e8e8ea', '#20242b', '#7c858f', '#1f4e9c', '#b8b2a6', '#0f5c4a'];
export type Car = {kind: Kind; dir: 1 | -1; c: string; u: number};
// gate stop lines, in each lane's own distance (dir 1 drives east: stop west of track 2; dir -1 west: stop east of track 1)
const STOP = {1: roadS(JALUR2 - 9.5), [-1]: ROAD_LEN - roadS(5.5)} as Record<1 | -1, number>;
const WARM = 40;  // the traffic has been running this long before frame 0: queues already at closed gates
export const traffic = (t: number, closed: (t: number) => boolean, n = 28): Car[] => {
  const cars = ([1, -1] as const).flatMap((dir) => Array.from({length: n}, (_, i) => {
    const kind = MIX[(i + (dir > 0 ? 0 : 5)) % MIX.length];
    return {kind, dir, c: CARC[Math.floor(rand(i * 3 + dir * 50) * CARC.length)], u: (i + rand(i + dir * 9) * 0.4) * ROAD_LEN / n, v: VMAX[kind] * 0.8};
  }));
  const dt = 1 / 10;
  for (let k = -Math.round(WARM / dt), T = Math.round(t / dt); k < T; k++) {
    const shut = closed(k * dt);
    for (const c of cars) {
      let gap = Infinity;
      for (const o of cars) if (o !== c && o.dir === c.dir) {
        const d = (o.u - c.u + ROAD_LEN) % ROAD_LEN - (LEN[o.kind] + LEN[c.kind]) / 2;
        if (d > -1 && d < gap) gap = d;
      }
      let want = Math.min(VMAX[c.kind], Math.max(0, (gap - 2.2) / 1.1));
      const toStop = (STOP[c.dir] - c.u + ROAD_LEN) % ROAD_LEN - LEN[c.kind] / 2;
      if (shut && toStop > -0.3 && toStop < 90) want = Math.min(want, Math.max(0, (toStop - 0.3) / 1.4));
      c.v += Math.max(-7 * dt, Math.min(want - c.v, 2.6 * dt));
      c.u = (c.u + c.v * dt) % ROAD_LEN;
    }
  }
  return cars;
};
const carPose = (c: Car): {p: V3; ry: number} => {
  const s = c.dir > 0 ? c.u : ROAD_LEN - c.u, q = road(s), yaw = c.dir > 0 ? q.yaw : q.yaw + Math.PI;
  const [x, z] = off({x: q.x, z: q.z, yaw}, -LANE);
  return {p: [x, 0.02, z], ry: Math.PI / 2 - yaw};
};

// ------------------------------------------------------------------ vehicles (front +x, real size in metres)
const GLASS = '#1b2430';
const Wheel: React.FC<{x: number; z: number; r: number; w?: number}> = ({x, z, r, w = 0.25}) => (
  <mesh position={[x, r, z]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[r, r, w, 14]} /><meshStandardMaterial color="#141414" roughness={0.9} /></mesh>
);
const Lights: React.FC<{x: number; y: number; w: number}> = ({x, y, w}) => (
  <>
    {[w, -w].map((z) => <Box key={z} p={[x, y, z]} s={[0.05, 0.16, 0.34]} c="#fff" e="#fff6d0" ei={1.5} shadow={false} />)}
    {[w, -w].map((z) => <Box key={`r${z}`} p={[-x, y, z]} s={[0.05, 0.16, 0.3]} c="#7a0d0d" e="#ff2a1a" ei={0.8} shadow={false} />)}
  </>
);
const Car4: React.FC<{c: string; L: number; W: number; H: number; cab: number; roof?: React.ReactNode}> = ({c, L, W, H, cab, roof}) => (
  <group>
    <Box p={[0, 0.55 + H * 0.22, 0]} s={[L, H * 0.45, W]} c={c} m={0.35} r={0.3} />
    <Box p={[-L * 0.06, 0.55 + H * 0.66, 0]} s={[cab, H * 0.44, W - 0.12]} c={c} m={0.35} r={0.3} />
    <Box p={[-L * 0.06, 0.55 + H * 0.66, 0]} s={[cab + 0.04, H * 0.34, W - 0.08]} c={GLASS} m={0.4} r={0.1} />
    {roof}
    {[L * 0.32, -L * 0.32].flatMap((x) => [W / 2 - 0.1, -W / 2 + 0.1].map((z) => <Wheel key={`${x}${z}`} x={x} z={z} r={0.36} />))}
    <Lights x={L / 2 + 0.01} y={0.55 + H * 0.3} w={W / 2 - 0.3} />
  </group>
);
const Rider: React.FC<{c: string}> = ({c}) => (
  <group position={[-0.15, 0, 0]}>
    <Box p={[0, 1.35, 0]} s={[0.32, 0.6, 0.42]} c={c} />
    <mesh position={[0.05, 1.82, 0]} castShadow><sphereGeometry args={[0.17, 12, 10]} /><meshStandardMaterial color="#f1f1f1" roughness={0.4} /></mesh>
    <Box p={[0.3, 1.25, 0]} s={[0.45, 0.1, 0.36]} c={c} />
  </group>
);
const VEHICLE: Record<Kind, React.FC<{c: string; frame: number}>> = {
  sedan: ({c}) => <Car4 c={c} L={4.5} W={1.8} H={1.15} cab={2.2} />,
  taxi: () => <Car4 c="#1d73c4" L={4.5} W={1.8} H={1.15} cab={2.2}
    roof={<Box p={[-0.2, 1.62, 0]} s={[0.35, 0.2, 0.8]} c="#f3f3f3" e="#ffffff" ei={0.6} />} />,
  suv: ({c}) => <Car4 c={c} L={4.8} W={1.95} H={1.6} cab={3.2}
    roof={<>{[0.75, -0.75].map((z) => <Box key={z} p={[-0.3, 1.98, z]} s={[2.6, 0.06, 0.06]} c="#222" m={0.6} />)}</>} />,
  pickup: ({c}) => (
    <group>
      <Box p={[0, 0.85, 0]} s={[5.2, 0.6, 1.85]} c={c} m={0.3} r={0.35} />
      <Box p={[0.9, 1.5, 0]} s={[1.7, 0.75, 1.75]} c={c} m={0.3} r={0.35} />
      <Box p={[0.95, 1.55, 0]} s={[1.74, 0.5, 1.79]} c={GLASS} r={0.1} />
      <Box p={[-1.3, 1.25, 0]} s={[2.4, 0.25, 1.8]} c="#2b2b2b" />
      <Box p={[-1.4, 1.55, 0]} s={[1.2, 0.5, 1.2]} c="#c79a5a" r={0.9} />
      {[1.6, -1.6].flatMap((x) => [0.82, -0.82].map((z) => <Wheel key={`${x}${z}`} x={x} z={z} r={0.4} />))}
      <Lights x={2.61} y={1.0} w={0.62} />
    </group>
  ),
  angkot: ({c}) => (
    <group>
      <Box p={[0, 1.25, 0]} s={[4.3, 1.5, 1.7]} c={c === '#20242b' ? '#3aa3d8' : '#2fa36b'} r={0.4} />
      <Box p={[0.2, 1.55, 0]} s={[3.2, 0.55, 1.74]} c={GLASS} r={0.1} />
      <Box p={[2.0, 1.55, 0]} s={[0.35, 0.55, 1.6]} c={GLASS} r={0.1} />
      <Box p={[0, 0.95, 0]} s={[4.32, 0.14, 1.72]} c="#f4d03f" />
      {[1.4, -1.4].flatMap((x) => [0.78, -0.78].map((z) => <Wheel key={`${x}${z}`} x={x} z={z} r={0.33} />))}
      <Lights x={2.16} y={0.95} w={0.55} />
    </group>
  ),
  bus: ({c}) => (
    <group>
      <Box p={[0, 1.95, 0]} s={[12, 2.9, 2.5]} c={c === '#20242b' || c === '#7c858f' ? '#e1462c' : '#f2f2f2'} r={0.35} />
      <Box p={[0, 2.35, 0]} s={[11.2, 1.0, 2.54]} c={GLASS} r={0.1} />
      <Box p={[6.0, 2.1, 0]} s={[0.05, 1.6, 2.2]} c={GLASS} r={0.1} />
      <Box p={[0, 1.15, 0]} s={[12.02, 0.35, 2.52]} c="#1f4e9c" />
      {[4.2, -3.3, -4.6].flatMap((x) => [1.1, -1.1].map((z) => <Wheel key={`${x}${z}`} x={x} z={z} r={0.5} w={0.3} />))}
      <Lights x={6.02} y={1.0} w={0.9} />
    </group>
  ),
  trailer: ({c}) => (
    <group>
      <Box p={[6.0, 1.75, 0]} s={[2.6, 2.6, 2.45]} c={c === '#e8e8ea' ? '#c2272d' : '#e8e8ea'} r={0.35} />
      <Box p={[7.31, 2.25, 0]} s={[0.04, 1.0, 2.1]} c={GLASS} r={0.1} />
      <Box p={[6.2, 3.25, 0]} s={[1.8, 0.4, 2.3]} c="#9aa3ab" />
      <Box p={[-1.2, 2.35, 0]} s={[12.0, 2.9, 2.5]} c={['#1f6fb5', '#d35400', '#6b7d34'][Math.floor(rand(c.length) * 3)]} r={0.6} />
      <Box p={[0, 0.75, 0]} s={[14.6, 0.35, 1.8]} c="#2a2a2a" />
      {[6.4, 4.3, 3.2, -4.4, -5.6, -6.8].flatMap((x) => [1.05, -1.05].map((z) => <Wheel key={`${x}${z}`} x={x} z={z} r={0.52} w={0.4} />))}
      <Lights x={7.32} y={1.0} w={0.95} />
    </group>
  ),
  truk: ({frame}) => <group position={[-0.3, 0, 0]}><PROPS.truk frame={frame} /></group>,
  motor: ({c, frame}) => <group><PROPS.motor frame={frame} /><Rider c={c} /></group>,
};

// Near the camera the traffic is drawn with the real Indonesian vehicles (kit3d/kendaraan), further off with the light
// boxes above in the same colours. Which model each one is follows from its place in the queue.
const DEKAT = 95, PENGENDARA: Hero3D[] = [{pemeran: 'ojol'}, {pemeran: 'pemuda', seragam: '#d64545'}, {pemeran: 'gadis', seragam: '#5aa7a0'}, {pemeran: 'bapak', seragam: '#7a86a8'}, {pemeran: 'ibu', seragam: '#c98a4a', hijab: '#6d4a7a'}, {pemeran: 'pemuda', seragam: '#3d3f46'}];
const model = (k: Kind, i: number): JenisKendaraan => k === 'sedan' ? 'mobil_kota' : k === 'taxi' ? 'taksi' : k === 'suv' ? 'mpv' : k === 'pickup' ? (i % 2 ? 'pikap' : 'pikap_gas') : k === 'angkot' ? 'angkot'
  : k === 'bus' ? (i % 2 ? 'bus_antarkota' : 'bus_kota') : k === 'trailer' ? (['truk_tangki', 'truk_boks', 'truk_sampah'] as const)[i % 3] : k === 'truk' ? 'truk_bak' : i % 3 ? 'motor_matic' : 'motor_bebek';
const Lalu: React.FC<{k: Kind; c: string; i: number; jarak: number; frame: number}> = ({k, c, i, jarak, frame}) => {
  const j = model(k, i), cat = k === 'sedan' || k === 'suv' || k === 'motor' ? c : undefined;
  if (k !== 'motor') return <Kendaraan jenis={j} c={cat} jarak={jarak} />;
  const n = KENDARAAN[j as 'motor_matic'].naik, h = PENGENDARA[i % PENGENDARA.length];
  return <><Kendaraan jenis={j} c={cat} jarak={jarak} /><Orang3D hero={h} helm={helmDari(h)} pose="menyetir" frame={frame + i * 17} bawa={false} position={[n.x, n.y, 0]} rotationY={Math.PI / 2} sendi={n.sendi} /></>;
};

// ------------------------------------------------------------------ the crossing: barrier arms, lights, crossbucks
const Palang: React.FC<{x: number; z: number; way: 1 | -1; down: number; blink: boolean}> = ({x, z, way, down, blink}) => (
  <group position={[x, 0, z]}>
    <Box p={[0, 0.6, 0]} s={[0.5, 1.2, 0.5]} c="#f1f1f1" />
    <Box p={[0, 1.9, 0]} s={[0.16, 3.8, 0.16]} c="#e9e9e9" m={0.4} />
    {[0.42, -0.42].map((dx) => (
      <mesh key={dx} position={[dx, 3.0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.2, 0.12, 16]} />
        <meshStandardMaterial color="#300" emissive="#ff2a1a" emissiveIntensity={blink === (dx > 0) ? 4 : 0} toneMapped={false} /></mesh>
    ))}
    {[Math.PI / 4, -Math.PI / 4].map((r) => <Box key={r} p={[0.05, 3.7, 0]} s={[0.04, 0.22, 1.5]} rot={[r, 0, 0]} c="#f6f6f6" shadow={false} />)}
    <group position={[0, 1.05, 0]} rotation={[way * (1 - down) * 1.45, 0, 0]}>
      {Array.from({length: 7}, (_, k) => <Box key={k} p={[0, 0, -way * (0.55 + k * 0.6 + 0.3)]} s={[0.14, 0.14, 0.6]} c={k % 2 ? '#f6f6f6' : '#d0202a'} />)}
    </group>
  </group>
);

// ------------------------------------------------------------------ overhead line: masts with cantilevers every 50 m
const WIRE_Y = 5.5, MESSENGER_Y = 6.8;
const MASTS = [0, JALUR2].flatMap((x) => Array.from({length: 28}, (_, k) => ({x, mx: x > -1 ? x + 2.6 : x - 2.6, z: -675 + k * 50})));
const Catenary: React.FC = () => {
  const posts = useMemo(() => MASTS.map((m) => ({p: [m.mx, 3.8, m.z] as V3, s: [0.32, 7.6, 0.32] as V3})), []);
  const arms = useMemo(() => MASTS.map((m) => ({p: [(m.mx + m.x) / 2, MESSENGER_Y + 0.15, m.z] as V3, s: [Math.abs(m.mx - m.x) + 0.6, 0.12, 0.12] as V3})), []);
  const braces = useMemo(() => MASTS.map((m) => ({p: [(m.mx + m.x) / 2, WIRE_Y + 0.05, m.z] as V3, s: [Math.abs(m.mx - m.x), 0.07, 0.07] as V3})), []);
  const droppers = useMemo(() => [0, JALUR2].flatMap((x) => Array.from({length: 140}, (_, k) => ({p: [x, (WIRE_Y + MESSENGER_Y) / 2, -695 + k * 10] as V3, s: [0.02, MESSENGER_Y - WIRE_Y, 0.02] as V3}))), []);
  return (
    <>
      <Many at={posts} shadow><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#8d949b" metalness={0.6} roughness={0.45} /></Many>
      <Many at={arms}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#a9afb5" metalness={0.6} roughness={0.4} /></Many>
      <Many at={braces}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#a9afb5" metalness={0.6} roughness={0.4} /></Many>
      <Many at={droppers}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#3a3a3a" /></Many>
      {[0, JALUR2].flatMap((x) => [WIRE_Y, MESSENGER_Y].map((y) => (
        <mesh key={`${x}${y}`} position={[x, y, 0]}><boxGeometry args={[0.035, 0.035, 1400]} /><meshStandardMaterial color="#5a4a3a" metalness={0.7} roughness={0.4} /></mesh>
      )))}
      {/* porcelain insulators where each cantilever meets its mast */}
      {MASTS.map((m, i) => <mesh key={i} position={[m.mx + (m.x > m.mx ? -0.35 : 0.35) * -1, MESSENGER_Y + 0.15, m.z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.09, 0.09, 0.4, 10]} /><meshStandardMaterial color="#7a3b2a" roughness={0.4} /></mesh>)}
    </>
  );
};

// ------------------------------------------------------------------ colour-light signals, each protecting the block to the next
// s along its track (path1 / path2); a train in the block ahead -> red, in the block after that -> yellow, else green.
export type Kereta = {jalur: 1 | 2; front: (t: number) => number; len: number};
export const SINYAL: {jalur: 1 | 2; s: number}[] = [
  {jalur: 1, s: -420}, {jalur: 1, s: -135}, {jalur: 1, s: 300}, {jalur: 2, s: -420}, {jalur: 2, s: 110}, {jalur: 2, s: 310},
];
export const aspek = (sig: {jalur: 1 | 2; s: number}, kereta: Kereta[], t: number): 0 | 1 | 2 => {
  const line = SINYAL.filter((x) => x.jalur === sig.jalur).map((x) => x.s).sort((a, b) => a - b), i = line.indexOf(sig.s);
  const occ = (a?: number, b?: number) => a !== undefined && kereta.some((k) => k.jalur === sig.jalur && k.front(t) > a && k.front(t) - k.len < (b ?? 1e9));
  return occ(line[i], line[i + 1]) ? 0 : occ(line[i + 1], line[i + 2]) ? 1 : 2;  // 0 red, 1 yellow, 2 green
};
const LAMP = ['#ff2a1a', '#ffb000', '#19e07a'];
export const Sinyal: React.FC<{x: number; z: number; face: 1 | -1; a: 0 | 1 | 2}> = ({x, z, face, a}) => (
  <group position={[x, 0, z]} rotation={[0, face > 0 ? 0 : Math.PI, 0]}>
    <Box p={[0, 0.25, 0]} s={[0.7, 0.5, 0.7]} c="#9a958c" />
    <mesh position={[0, 2.8, 0]} castShadow><cylinderGeometry args={[0.1, 0.12, 5.2, 10]} /><meshStandardMaterial color="#d9d9d4" metalness={0.4} roughness={0.5} /></mesh>
    {[0.9, 1.5, 2.1].map((y, k) => <Box key={y} p={[0, y, 0.12]} s={[0.14, 0.14, 0.02]} c={k % 2 ? '#111' : '#f2f2f2'} shadow={false} />)}
    <Box p={[0, 4.6, 0.12]} s={[0.62, 1.7, 0.3]} c="#141414" r={0.5} />
    <Box p={[0, 4.6, 0.11]} s={[0.9, 1.95, 0.05]} c="#141414" r={0.5} />
    {/* green, yellow, red from the top, a visor over each */}
    {[2, 1, 0].map((k, i) => (
      <group key={k} position={[0, 5.15 - i * 0.55, 0.28]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.15, 0.15, 0.04, 18]} />
          <meshStandardMaterial color={a === k ? LAMP[k] : '#1d1d1d'} emissive={LAMP[k]} emissiveIntensity={a === k ? 5 : 0} toneMapped={a !== k} /></mesh>
        <mesh position={[0, 0.12, 0.1]} rotation={[0.3, 0, 0]}><boxGeometry args={[0.36, 0.03, 0.22]} /><meshStandardMaterial color="#111" /></mesh>
      </group>
    ))}
    {/* the glow the lit lamp throws at the camera */}
    <mesh position={[0, 5.15 - (2 - a) * 0.55, 0.34]}><circleGeometry args={[0.32, 20]} /><meshBasicMaterial color={LAMP[a]} transparent opacity={0.35} toneMapped={false} /></mesh>
  </group>
);

// ------------------------------------------------------------------ people: who stands, sits, works and walks where
type Orang = {p: V3; ry: number; pose: string; baju: Baju; ke?: V3; v?: number};
const BAJU = ['#f2f2f2', '#2f5d8a', '#c2272d', '#e8c547', '#3f7f4f', '#6b4c9a', '#e07a3f', '#1f2f4f', '#d98aa8', '#7c858f'];
const CELANA = ['#262b33', '#2f3e57', '#4a3b2c', '#6d6a63', '#1b1b1b'];
const KULIT = ['#b98563', '#a8754f', '#c9967a', '#8d5f3f', '#d3a487'];
const HIJAB = ['#f4f1ea', '#1f2f4f', '#8e3b5b', '#2f6d5a', '#d8b4a0', '#3b3b3b'];
const warga = (i: number, extra: Partial<Baju> = {}): Baju => {
  const r = (k: number) => rand(i * 13 + k * 101 + 77);
  const hijab = r(1) < 0.3 ? HIJAB[Math.floor(r(2) * HIJAB.length)] : undefined, b = BAJU[Math.floor(r(3) * BAJU.length)];
  return {baju: b, celana: hijab ? (r(4) > 0.5 ? b : CELANA[1]) : CELANA[Math.floor(r(5) * CELANA.length)], kulit: KULIT[Math.floor(r(6) * KULIT.length)],
    rambut: r(7) > 0.85 ? '#5a4030' : '#1b1714', hijab, ...extra};
};
const PETUGAS: Baju = {kerja: true, baju: '#1f2f4f'};
const orangLayout = () => {
  const r = (i: number) => rand(i * 19 + 9191);
  const out: Orang[] = [];
  let n = 0;
  const add = (o: Omit<Orang, 'baju'> & {baju?: Baju}) => out.push({...o, baju: o.baju ?? warga(n++)});
  const POSE = ['berdiri', 'berdiri', 'menelepon', 'menoleh', 'berdiri', 'melambai'];
  // platforms: waiting passengers facing the track, some walking, staff at the edge
  for (const [x1, x2, face, cnt] of [[3.3, 8.4, -Math.PI / 2, 32], [JALUR2 - 2.6, JALUR2 - 7.6, Math.PI / 2, 18]] as const)
    for (let i = 0; i < cnt; i++) {
      const x = x1 + r(i + cnt * 7 + x1 * 3) * (x2 - x1), z = STASIUN.z1 + 8 + r(i + 50 + x1) * (STASIUN.z2 - STASIUN.z1 - 16);
      if (i % 5 === 4) add({p: [x, 1, z], ke: [x, 1, Math.min(z + 25, STASIUN.z2 - 4)], ry: 0, pose: 'berjalan', v: 1.2 + r(i) * 0.3});
      else add({p: [x, 1, z], ry: face + (r(i + 90) - 0.5) * 0.8, pose: POSE[i % POSE.length]});
    }
  add({p: [2.4, 1, 205], ry: -Math.PI / 2 + 0.4, pose: 'menunjuk', baju: PETUGAS});
  add({p: [JALUR2 - 2.4, 1, 230], ry: Math.PI / 2, pose: 'berdiri', baju: PETUGAS});
  for (let i = 0; i < 6; i++) add({p: [27 + r(i + 300) * 4, 0, 200 + r(i + 310) * 40], ry: -Math.PI / 2 + (r(i + 320) - 0.5) * 2, pose: POSE[(i + 2) % POSE.length]});
  // the crossing: people waiting at the gates, the gate keeper, a street food cart with customers, shoppers by the ruko
  for (let i = 0; i < 4; i++) add({p: [JALUR2 - 11 - i * 0.9, 0, i % 2 ? 5.4 : -5.6], ry: Math.PI / 2, pose: i === 1 ? 'menelepon' : 'berdiri'});
  for (let i = 0; i < 3; i++) add({p: [7.5 + i * 0.9, 0, i % 2 ? -5.6 : 5.4], ry: -Math.PI / 2, pose: 'berdiri'});
  add({p: [JALUR2 - 10, 0, -6.6], ry: Math.PI / 2, pose: 'menunjuk', baju: {...PETUGAS, baju: '#2f5d8a'}});
  add({p: [24.2, 0, 6.8], ry: Math.PI, pose: 'memegang', baju: warga(500, {topi: 'peci', hijab: undefined})});
  add({p: [23.4, 0, 5.3], ry: 0.2, pose: 'menoleh'});
  add({p: [25.6, 0, 5.4], ry: -0.4, pose: 'berdiri'});
  for (let i = 0; i < 10; i++) {
    const z = i % 2 ? 6.4 : -6.4, x = 14 + r(i + 400) * 50;
    add({p: [x, 0, z], ke: [x + (i % 3 ? 18 : -18), 0, z], ry: 0, pose: 'berjalan', v: 1.1 + r(i + 410) * 0.4});
  }
  // rice fields: farmers in caping bent over the rice
  const SAWAH: [number, number][] = [[22, -205], [38, -232], [60, -215], [28, -262], [85, -250], [48, -290], [110, -230], [-22, -60], [-40, -95], [-60, -130]];
  SAWAH.forEach(([x, z], i) => add({p: [x, 0.03, z], ry: r(i + 500) * 6, pose: i % 3 ? 'jongkok' : 'memeriksa', baju: warga(600 + i, {topi: 'caping', hijab: undefined, baju: ['#5a6b7d', '#8a6a44', '#3f5f4f'][i % 3]})}));
  // the beach: strollers, children running along the water, people sitting on the sand
  for (let i = 0; i < 10; i++) {
    const x = LAUT_X + 4 + r(i + 700) * 14, z = -60 - r(i + 710) * 170;
    if (i < 4) add({p: [x, 0, z], ke: [x, 0, z - 30], ry: 0, pose: i < 2 ? 'lari' : 'berjalan', v: i < 2 ? 3 : 1.1});
    else if (i < 7) add({p: [x, -0.45, z], ry: -Math.PI / 2 + (r(i) - 0.5), pose: 'duduk'});
    else add({p: [x, 0, z], ry: -Math.PI / 2 + (r(i) - 0.5), pose: i === 9 ? 'melambai' : 'berdiri'});
  }
  // kampung and mosques: neighbours walking the lanes, men in peci by the mosque doors
  for (let i = 0; i < 12; i++) {
    const x = -90 + r(i + 800) * 62, z = 40 + r(i + 810) * 260;
    add({p: [x, 0, z], ke: [x + (r(i + 820) - 0.5) * 30, 0, z + (r(i + 830) - 0.5) * 30], ry: 0, pose: 'berjalan', v: 1 + r(i + 840) * 0.3});
  }
  for (let i = 0; i < 4; i++) add({p: [-50 + i * 1.1, 0, 205 + (i % 2) * 1.2], ry: Math.PI / 2, pose: i === 2 ? 'menoleh' : 'berdiri', baju: warga(900 + i, {topi: 'peci', hijab: undefined, baju: '#f4f1ea'})});
  for (let i = 0; i < 5; i++) add({p: [40 + r(i + 950) * 30, 0, -70 - r(i + 960) * 60], ke: [40 + r(i + 970) * 30, 0, -80 - r(i + 980) * 60], ry: 0, pose: 'berjalan', v: 1.1});
  // the city: office workers on the pavements
  for (let i = 0; i < 14; i++) {
    const z = [60, 140, -60, -140][i % 4] + (i % 2 ? 5.4 : -5.4), x = 100 + r(i + 1000) * 170;
    add({p: [x, 0, z], ke: [x + (i % 3 ? 25 : -25), 0, z], ry: 0, pose: i % 5 === 0 ? 'menelepon' : 'berjalan', v: 1.3, baju: warga(1100 + i, {celana: '#262b33'})});
  }
  return out;
};
// where a person is at time t (walkers go back and forth between p and ke)
const posAt = (o: Orang, t: number, i: number): {p: V3; ry: number} => {
  if (!o.ke) return {p: o.p, ry: o.ry};
  const dx = o.ke[0] - o.p[0], dz = o.ke[2] - o.p[2], d = Math.hypot(dx, dz) || 1;
  const ph = (t * (o.v ?? 1.2) + rand(i) * 2 * d) % (2 * d), out = ph < d, k = out ? ph / d : 2 - ph / d;
  return {p: [o.p[0] + dx * k, o.p[1], o.p[2] + dz * k], ry: Math.atan2(out ? dx : -dx, out ? dz : -dz)};
};
// Far people (and the crowd generally) are a handful of shared meshes with no shadow; only those near the camera get
// the story cast (kit3d/tokoh). Off-screen or very far people are not built at all.
const NEAR = 22, FAR = 160;
const LITE = {
  leg: new THREE.BoxGeometry(0.13, 0.86, 0.15), body: new THREE.CylinderGeometry(0.19, 0.16, 0.56, 8),
  head: new THREE.SphereGeometry(0.11, 10, 8), cap: new THREE.SphereGeometry(0.115, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55),
  caping: new THREE.ConeGeometry(0.3, 0.16, 12), arm: new THREE.BoxGeometry(0.09, 0.56, 0.1),
};
const liteMat = new Map<string, THREE.Material>();
const mat = (c: string) => liteMat.get(c) ?? liteMat.set(c, new THREE.MeshStandardMaterial({color: c, roughness: 0.85})).get(c)!;
const PersonLite: React.FC<{b: Baju; pose: string; frame: number; p: V3; ry: number}> = ({b, pose, frame, p, ry}) => {
  const walk = pose === 'berjalan' || pose === 'lari' ? Math.sin(frame * (pose === 'lari' ? 0.45 : 0.25)) * (pose === 'lari' ? 0.7 : 0.4) : 0;
  const sit = pose === 'duduk' || pose === 'jongkok', worker = b.kerja;
  const top = worker ? '#ff6a00' : b.baju ?? '#1f2f4f', low = b.celana ?? '#262b33', skin = b.kulit ?? '#b98563';
  return (
    <group position={[p[0], p[1] + (sit ? -0.35 : 0), p[2]]} rotation={[0, ry, 0]}>
      {[1, -1].map((s) => (
        <mesh key={s} geometry={LITE.leg} material={mat(low)} position={[s * 0.09, sit ? 0.55 : 0.47, sit ? 0.3 : 0]} rotation={[sit ? -1.5 : s * walk, 0, 0]} />
      ))}
      <mesh geometry={LITE.body} material={mat(top)} position={[0, 1.2, 0]} rotation={[pose === 'jongkok' || pose === 'memeriksa' ? 0.5 : 0, 0, 0]} />
      {[1, -1].map((s) => <mesh key={`a${s}`} geometry={LITE.arm} material={mat(top)} position={[s * 0.23, 1.2, 0]} rotation={[-s * walk, 0, 0]} />)}
      <mesh geometry={LITE.head} material={mat(skin)} position={[0, 1.6, 0]} />
      <mesh geometry={LITE.cap} material={mat(worker ? '#f2f2ee' : b.hijab ?? (b.topi === 'peci' ? '#111' : b.rambut ?? '#1b1714'))} position={[0, 1.63, 0]} scale={b.hijab ? [1.05, 1.3, 1.05] : 1} />
      {b.topi === 'caping' && <mesh geometry={LITE.caping} material={mat('#c9a86a')} position={[0, 1.76, 0]} />}
    </group>
  );
};
// who a passer-by is: the farmers, the staff, women in a hijab, men in a peci, and the rest by their number
const siapa = (b: Baju, i: number): Hero3D => ({seragam: b.baju, celana: b.celana, kulit: b.kulit, rambut: b.rambut, hijab: b.hijab, peci: b.topi === 'peci',
  pemeran: b.kerja ? 'petugas_palang' : b.topi === 'caping' ? 'petani' : b.hijab ? 'ibu' : b.topi === 'peci' ? 'bapak' : ['pemuda', 'gadis', 'pekerja_kantoran', 'bapak', 'pemuda'][i % 5]});
const Warga: React.FC<{orang: Orang[]; t: number; frame: number}> = ({orang, t, frame}) => {
  const see = useSight();
  return (
    <>
      {orang.map((o, i) => {
        const {p: q, ry} = posAt(o, t, i), p: V3 = [q[0], Math.max(q[1], tinggiTrotoar(q[0], q[2])), q[2]], d = see([p[0], p[1] + 0.9, p[2]], 1.2, FAR);
        if (d < 4.5) return null;  // off screen, too far, or so close a person would fill the frame
        return d < NEAR
          ? <Orang3D key={i} hero={siapa(o.baju, i)} pose={o.pose} frame={frame + i * 17} position={p} rotationY={ry} bawa={!!o.baju.kerja} />
          : <PersonLite key={i} b={o.baju} pose={o.pose} frame={frame + i * 17} p={p} ry={ry} />;
      })}
    </>
  );
};

// ------------------------------------------------------------------ instanced scenery: one draw for every copy of a part
const ManyM: React.FC<{m: THREE.Matrix4[]; children: React.ReactNode; shadow?: boolean}> = ({m, children, shadow}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => { m.forEach((x, i) => ref.current!.setMatrixAt(i, x)); ref.current!.instanceMatrix.needsUpdate = true; ref.current!.computeBoundingSphere(); }, [m]);
  return <instancedMesh ref={ref} args={[undefined, undefined, m.length]} castShadow={shadow} receiveShadow frustumCulled={false}>{children}</instancedMesh>;
};
const M4 = (p: V3, ry = 0, s: V3 | number = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(...p),
  new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
// kampung houses (the same house as dunia.Rumah): plinth, walls by colour, hip roof, door, two windows
const Rumahs: React.FC<{houses: {p: V3; ry: number; c: string}[]}> = ({houses}) => {
  const parts = useMemo(() => {
    const at = (h: {p: V3; ry: number}, l: V3, s: V3 | number = 1, extra = 0) => {
      const c = Math.cos(h.ry), sn = Math.sin(h.ry);
      return M4([h.p[0] + l[0] * c + l[2] * sn, l[1], h.p[2] - l[0] * sn + l[2] * c], h.ry + extra, s);
    };
    const walls = [...new Set(houses.map((h) => h.c))].map((c) => ({c, m: houses.filter((h) => h.c === c).map((h) => at(h, [0, 1.6, 0], [4.4, 2.6, 4]))}));
    return {walls, plinth: houses.map((h) => at(h, [0, 0.15, 0], [5, 0.3, 4.6])), roof: houses.map((h) => at(h, [0, 3.55, 0], 1, Math.PI / 4)),
      door: houses.map((h) => at(h, [0, 1.2, 2.01], [0.9, 1.8, 0.04])), win: houses.flatMap((h) => [-1.35, 1.35].map((x) => at(h, [x, 1.85, 2.01], [0.8, 0.7, 0.04])))};
  }, [houses]);
  return (
    <>
      <ManyM m={parts.plinth}><boxGeometry /><meshStandardMaterial color="#9a9286" roughness={1} /></ManyM>
      {parts.walls.map((w) => <ManyM key={w.c} m={w.m} shadow><boxGeometry /><meshStandardMaterial color={w.c} roughness={0.95} /></ManyM>)}
      <ManyM m={parts.roof} shadow><coneGeometry args={[3.7, 1.7, 4]} /><meshStandardMaterial color="#a04a2c" roughness={0.85} flatShading /></ManyM>
      <ManyM m={parts.door}><boxGeometry /><meshStandardMaterial color="#5b3a24" roughness={0.8} /></ManyM>
      <ManyM m={parts.win}><boxGeometry /><meshStandardMaterial color="#2c3c4a" roughness={0.2} metalness={0.3} /></ManyM>
    </>
  );
};
// coconut palms (the same palm as dunia.Palma): a trunk and six fronds each
const Palmas: React.FC<{palms: {p: V3; s: number; ry: number}[]}> = ({palms}) => {
  const parts = useMemo(() => {
    const trunk: THREE.Matrix4[] = [], frond: THREE.Matrix4[] = [];
    for (const q of palms) {
      const base = M4(q.p, q.ry, q.s / 8);
      trunk.push(base.clone().multiply(M4([0, 2.6, 0])));
      for (let k = 0; k < 6; k++) {
        const a = k * 1.05;
        frond.push(base.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * 1.35, 5.3, Math.sin(a) * 1.35),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5 * Math.sin(a + 1), a, 0.5 * Math.cos(a + 1))), new THREE.Vector3(1, 1, 1))));
      }
    }
    return {trunk, frond};
  }, [palms]);
  return (
    <>
      <ManyM m={parts.trunk} shadow><cylinderGeometry args={[0.14, 0.22, 5.2, 6]} /><meshStandardMaterial color="#6b5138" roughness={1} /></ManyM>
      <ManyM m={parts.frond} shadow><boxGeometry args={[2.9, 0.08, 0.8]} /><meshStandardMaterial color="#2f6b33" roughness={1} /></ManyM>
    </>
  );
};
// what the camera can see this frame: things off screen or too far are not built at all
const useSight = () => {
  const {camera} = useThree();
  camera.updateMatrixWorld();
  const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  const c = camera.position, sph = new THREE.Sphere();
  return (p: V3, r: number, far: number) => {
    const d = Math.hypot(p[0] - c.x, p[1] - c.y, p[2] - c.z);
    sph.center.set(p[0], p[1], p[2]); sph.radius = r;
    return d < far && fr.intersectsSphere(sph) ? d : -1;
  };
};

// ------------------------------------------------------------------ buildings
const Masjid: React.FC = () => (
  <group>
    <Box p={[0, 3, 0]} s={[12, 6, 12]} c="#f3efe6" />
    <Box p={[0, 6.4, 0]} s={[9, 0.8, 9]} c="#e2dccf" />
    <mesh position={[0, 7.0, 0]} castShadow><sphereGeometry args={[4.2, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#1f8a5b" metalness={0.3} roughness={0.35} /></mesh>
    <mesh position={[0, 11.6, 0]}><coneGeometry args={[0.3, 1.4, 8]} /><meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.3} /></mesh>
    <mesh position={[8, 8, 6]} castShadow><cylinderGeometry args={[0.8, 1, 16, 12]} /><meshStandardMaterial color="#f3efe6" roughness={0.8} /></mesh>
    <mesh position={[8, 17, 6]} castShadow><coneGeometry args={[1.1, 2.6, 12]} /><meshStandardMaterial color="#1f8a5b" roughness={0.4} /></mesh>
    {[-3.5, 0, 3.5].map((x) => <Box key={x} p={[x, 2.4, 6.01]} s={[1.8, 3, 0.05]} c="#5a3b22" shadow={false} />)}
  </group>
);
// a shophouse row unit: two floors, a shop front with an awning, a sign
const Ruko: React.FC<{c: string; awn: string}> = ({c, awn}) => (
  <group>
    <Box p={[0, 4, 0]} s={[6, 8, 10]} c={c} r={0.9} />
    <Box p={[3.01, 1.5, 0]} s={[0.05, 2.6, 7]} c="#2c3a46" m={0.3} r={0.2} />
    <Box p={[3.6, 3.2, 0]} s={[1.3, 0.12, 9]} c={awn} rot={[0, 0, -0.25]} />
    {[-2.5, 2.5].map((z) => <Box key={z} p={[3.01, 5.8, z]} s={[0.05, 1.6, 2.6]} c="#2c3a46" m={0.3} r={0.2} />)}
    <Box p={[3.05, 7.4, 0]} s={[0.1, 0.9, 7]} c="#f5f5f0" />
  </group>
);
const Stasiun: React.FC<{sign: THREE.Texture}> = ({sign}) => {
  const {z1, z2} = STASIUN, L = z2 - z1, zc = (z1 + z2) / 2;
  const plat = (x1: number, x2: number) => {
    const w = x2 - x1, xc = (x1 + x2) / 2, edge = Math.abs(x1) < Math.abs(x2) ? x1 : x2;
    return (
      <group>
        <Box p={[xc, 0.5, zc]} s={[w, 1.0, L]} c="#b9b4aa" r={0.9} />
        <Box p={[edge + Math.sign(xc) * 0.45, 1.005, zc]} s={[0.3, 0.01, L]} c="#f2c214" shadow={false} />
        {Array.from({length: Math.floor(L / 10)}, (_, k) => z1 + 5 + k * 10).map((z) => (
          <group key={z}>
            <Box p={[xc, 3.4, z]} s={[0.3, 4.8, 0.3]} c="#2f5d8a" m={0.5} r={0.4} />
            {k(z) % 3 === 0 && <Box p={[xc + Math.sign(xc) * 1.2, 1.45, z + 3]} s={[0.5, 0.15, 2.2]} c="#8a5a2b" />}
          </group>
        ))}
        <Box p={[xc, 5.9, zc]} s={[w + 1.6, 0.25, L]} c="#e7e3da" r={0.8} />
        <Box p={[xc, 6.15, zc]} s={[w + 1.8, 0.25, L + 0.4]} c="#9b2d20" r={0.7} />
      </group>
    );
  };
  const k = (z: number) => Math.round((z - z1 - 5) / 10);
  return (
    <group>
      {plat(1.75, 9)}
      {plat(JALUR2 - 1.75, JALUR2 - 8)}
      {/* station hall: white walls, arched windows, a red gabled roof, the name board and a clock */}
      <group position={[18, 0, zc]}>
        <Box p={[0, 4, 0]} s={[16, 8, 44]} c="#f4f1ea" r={0.85} />
        {[1, -1].map((s) => <Box key={s} p={[s * 4.1, 10, 0]} s={[9.6, 0.35, 46]} rot={[0, 0, -s * 0.48]} c="#a03a26" r={0.8} />)}
        {Array.from({length: 8}, (_, i) => -17.5 + i * 5).map((z) => (
          <group key={z}>
            <Box p={[-8.02, 2.8, z]} s={[0.05, 3.4, 2.6]} c="#2c3a46" m={0.3} r={0.2} />
            <mesh position={[-8.03, 4.5, z]} rotation={[0, -Math.PI / 2, 0]}><circleGeometry args={[1.3, 16, 0, Math.PI]} /><meshStandardMaterial color="#2c3a46" metalness={0.3} roughness={0.2} /></mesh>
          </group>
        ))}
        <mesh position={[-8.1, 7.0, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[14, 1.8]} /><meshBasicMaterial map={sign} toneMapped={false} /></mesh>
        <mesh position={[-8.12, 7.0, 13]} rotation={[0, -Math.PI / 2, 0]}><circleGeometry args={[0.9, 24]} /><meshStandardMaterial color="#fafafa" /></mesh>
      </group>
      {/* the forecourt and its parked cars */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[34, 0.03, zc]} receiveShadow><planeGeometry args={[18, 120]} /><meshStandardMaterial color="#55585e" roughness={0.95} /></mesh>
      {Array.from({length: 9}, (_, i) => (
        <group key={i} position={[31, 0.02, z1 + 20 + i * 14]} rotation={[0, Math.PI / 2, 0]}>
          <Kendaraan jenis={(['mobil_kota', 'taksi', 'mpv', 'angkot'] as const)[i % 4]} c={i % 4 === 0 || i % 4 === 2 ? CARC[i % CARC.length] : undefined} />
        </group>
      ))}
      {/* a footbridge over both tracks at the south end */}
      <group position={[0, 0, z1 + 12]}>
        {[9.5, JALUR2 - 9.5].map((x) => <Box key={x} p={[x, 4, 0]} s={[2, 8, 3]} c="#d9d6cf" />)}
        <Box p={[(9.5 + JALUR2 - 9.5) / 2, 7.6, 0]} s={[19 - JALUR2 + 2, 0.5, 3]} c="#d9d6cf" />
        <Box p={[(9.5 + JALUR2 - 9.5) / 2, 9.4, 0]} s={[19 - JALUR2 + 2, 0.2, 3.4]} c="#2f5d8a" />
        <Box p={[(9.5 + JALUR2 - 9.5) / 2, 8.5, 1.45]} s={[19 - JALUR2 + 2, 1.6, 0.06]} c="#9fb4c8" m={0.3} r={0.2} />
      </group>
    </group>
  );
};

// the warung (kit3d/warung): along the road west of the crossing, their fronts on the pavement, and a row facing the
// station's forecourt. ry: 0 looks towards +z, PI towards -z, -PI/2 towards -x
export type WarungDunia = {jenis: JenisWarung; p: V3; ry: number; s: V3; pembeli: NamaPemeran[]; nama?: string};
const DEPAN = 4 + LEBAR + 0.5;  // the shop fronts' distance from the road's centre line
const diJalan = (jenis: JenisWarung, x: number, sisi: 1 | -1, pembeli: NamaPemeran[], nama?: string): WarungDunia => {
  const {L, D, H} = WARUNG[jenis];
  return {jenis, p: [x, 0, sisi * (DEPAN + D / 2)], ry: sisi > 0 ? Math.PI : 0, s: [L / 2, H, D / 2], pembeli, nama};
};
const diStasiun = (jenis: JenisWarung, z: number, pembeli: NamaPemeran[], nama?: string): WarungDunia => {
  const {L, D, H} = WARUNG[jenis];
  return {jenis, p: [43.6 + D / 2, 0, z], ry: -Math.PI / 2, s: [D / 2, H, L / 2], pembeli, nama};
};
export const WARUNG_DUNIA: WarungDunia[] = [
  diJalan('kios', -21.5, 1, ['anak_sd']), diJalan('warung_madura', -27, 1, ['ibu', 'ojol']), diJalan('warteg', -33.5, 1, ['pekerja_kantoran', 'gadis']), diJalan('warkop', -41, 1, ['bapak', 'ojol', 'pemuda']), diJalan('warung_kampung', -52, 1, ['ibu', 'petani']),
  diJalan('angkringan', -23, -1, ['pemuda', 'gadis', 'ojol']), diJalan('pecel_lele', -29.5, -1, ['bapak', 'ibu']), diJalan('warung_kampung', -44, -1, ['anak_sd'], 'WARUNG BU TINI'),
  diStasiun('pecel_lele', 188, ['pekerja_kantoran', 'gadis']), diStasiun('warkop', 195, ['ojol', 'bapak'], 'WARKOP STASIUN'), diStasiun('warung_padang', 204, ['pekerja_kantoran', 'ibu', 'pemuda']), diStasiun('angkringan', 212, ['pemuda', 'ojol']), diStasiun('warung_madura', 219, ['gadis'], 'MADURA BERKAH'), diStasiun('kios', 225, ['bapak'], 'KIOS PERON'),
];
const diWarung = (x: number, z: number, pinggir: number) => WARUNG_DUNIA.some((w) => Math.abs(w.p[0] - x) < w.s[0] + pinggir && Math.abs(w.p[2] - z) < w.s[2] + pinggir);
// those that do not stand between a shot's camera and its subject (one that is the subject itself stays) or round the camera
const warungBebas = (views: View[] = []) => {
  const pendek = views.map(({cam: c, at: a}) => { const k = Math.max(1 - 8 / (Math.hypot(a[0] - c[0], a[2] - c[2]) || 1), 0); return {cam: c, at: [c[0] + (a[0] - c[0]) * k, c[1] + (a[1] - c[1]) * k, c[2] + (a[2] - c[2]) * k] as V3}; });
  return clearOf(WARUNG_DUNIA, pendek).filter((w) => views.every(({cam: c}) => c[1] > w.s[1] + 0.5 || Math.abs(c[0] - w.p[0]) > w.s[0] + 0.6 || Math.abs(c[2] - w.p[2]) > w.s[2] + 0.6));
};

const MASJID: [number, number][] = [[-58, 205], [48, -95]];
// ------------------------------------------------------------------ the layout (fixed: tours and sets can aim at it)
const layout = () => {
  const r = (i: number) => rand(i * 17 + 4242);
  const offices: {p: V3; s: V3; v: number}[] = [];
  for (let i = 0; i < 26; i++) {
    const x = 95 + r(i) * 190, z = (i % 3 ? 1 : -1) * (24 + r(i + 50) * 240), h = 28 + r(i + 100) * 100 * (1 - (x - 95) / 400);
    if (offices.some((o) => Math.abs(o.p[0] - x) < 24 && Math.abs(o.p[2] - z) < 24)) continue;
    offices.push({p: [x, h / 2, z], s: [16 + r(i + 150) * 10, h, 16 + r(i + 200) * 10], v: i % 4});
  }
  const ruko = [1, -1].flatMap((side) => Array.from({length: 6}, (_, i) => ({p: [17 + i * 10.2, 0, side * 11] as V3, s: [10, 8, 6] as V3, side, i})));
  const houses: {p: V3; ry: number; c: string}[] = [];
  const WALL = ['#e9dcc3', '#d9e4d0', '#f0e0c8', '#cfdbe6', '#ead7d7', '#f3e3a8'];
  const kampung = (x1: number, x2: number, z1: number, z2: number, seed: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const x = x1 + r(seed + i) * (x2 - x1), z = z1 + r(seed + i + 300) * (z2 - z1);
      if (houses.some((h) => Math.abs(h.p[0] - x) < 7 && Math.abs(h.p[2] - z) < 7) || Math.abs(z) < 9 || MASJID.some(([mx, mz]) => Math.hypot(mx - x, mz - z) < 14)) continue;
      houses.push({p: [x, 0, z], ry: Math.round(r(seed + i + 600) * 4) * Math.PI / 2 + (r(seed + i + 900) - 0.5) * 0.3, c: WALL[i % WALL.length]});
    }
  };
  kampung(-95, -24, 12, 320, 1000, 70);
  kampung(22, 85, -20, -170, 2000, 50);
  const sawah: {p: V3; s: V3}[] = [];
  for (const side of [1, -1]) for (let zi = 0; zi < 18; zi++) for (let xi = 0; xi < 5; xi++) {
    const w = 18 + r(zi * 9 + xi + side * 70) * (side > 0 ? 10 : 6);
    const x = side > 0 ? 14 + xi * 30 : JALUR2 - 12 - xi * 26, z = -190 - zi * 28 + (side > 0 ? 0 : 150);
    if (side < 0 && x < -112) continue;
    sawah.push({p: [x, 0.02, z], s: [w, 1, 24]});
  }
  const huts = Array.from({length: 7}, (_, i) => ({p: [(i % 2 ? 1 : -1) * (30 + r(i + 1300) * 60), 0, -230 - r(i + 1310) * 380] as V3, ry: r(i + 1320) * 3}));
  const palms: {p: V3; s: number; ry: number}[] = [];
  for (let i = 0; i < 60; i++) palms.push({p: [LAUT_X + 6 + r(i + 1400) * 34, 0, -650 + i * 22 + r(i + 1410) * 10], s: 7 + r(i + 1420) * 5, ry: r(i + 1430) * 6});
  for (let i = 0; i < 16; i++) palms.push({p: [(i % 2 ? 1 : -1) * (16 + r(i + 1450) * 70), 0, -200 - r(i + 1460) * 450], s: 7 + r(i + 1470) * 4, ry: r(i + 1480) * 6});
  // trees fill the gaps: not on the tracks, the road, the station, the fields, the beach or the city blocks
  const free = (x: number, z: number) => !(diWarung(x, z, 3) ||
    Math.abs(x - JALUR2 / 2) < 14 || Math.abs(z) < 9 || (x < -112) || (x > 8 && x < 45 && z > 120 && z < 320) ||
    (z < -175 && x > -112 && x < 165) || (z < -25 && x < -10) || (x > 60 && x < 300 && Math.abs(z) < 290) || (x > 12 && x < 72 && Math.abs(z) < 16) ||
    houses.some((h) => Math.abs(h.p[0] - x) < 5 && Math.abs(h.p[2] - z) < 5));
  const trees: {p: V3; s: V3}[] = [];
  for (let i = 0; trees.length < 260 && i < 4000; i++) {
    const x = -112 + r(i + 2000) * 420, z = -700 + r(i + 2500) * 1400, h = 5 + r(i + 3000) * 8;
    if (free(x, z)) trees.push({p: [x, h * 0.62, z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  const boats = Array.from({length: 9}, (_, i) => ({p: [LAUT_X - 20 - r(i + 3100) * 70, 0, -250 + r(i + 3200) * 230] as V3, ry: r(i + 3300) * 6, i}));
  const lamps = Array.from({length: 40}, (_, i) => ({p: [-80 + i * 12, 0, i % 2 ? 4.8 : -4.8] as V3, s: [0.4, 8, 0.4] as V3})).filter((l) => Math.abs(l.p[0] - JALUR2 / 2) > 12);
  const bunds = sawah.map((f) => ({p: [f.p[0], 0.1, f.p[2]] as V3, s: [f.s[0] + 1, 0.25, f.s[2] + 1] as V3}));
  return {offices, ruko, houses: houses.filter((h) => !diWarung(h.p[0], h.p[2], 3.6)), sawah, bunds, huts, palms, trees, boats, lamps};
};

// a mountain: a cone roughened with seeded bumps, green slopes into bare grey rock near the top
const gunung = (r: number, h: number, seed: number) => {
  const g = new THREE.ConeGeometry(r, h, 48, 12), p = g.attributes.position, col: number[] = [];
  const green = new THREE.Color('#4f7a3a'), rock = new THREE.Color('#7b7368'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), k = (y + h / 2) / h, a = Math.atan2(p.getZ(i), p.getX(i));
    if (k < 0.98) {
      const n = 1 + 0.12 * Math.sin(a * 5 + seed) * Math.sin(k * 9 + seed) + 0.06 * Math.sin(a * 13 + seed * 2);
      p.setX(i, p.getX(i) * n); p.setZ(i, p.getZ(i) * n);
    }
    c.copy(green).lerp(rock, Math.min(Math.max((k - 0.55) / 0.3, 0), 1)); col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};
const MOUNTAINS: {p: V3; r: number; h: number}[] = [
  {p: [320, 0, -1000], r: 520, h: 360}, {p: [700, 0, -500], r: 380, h: 220}, {p: [760, 0, 100], r: 420, h: 260},
  {p: [650, 0, 650], r: 320, h: 180}, {p: [-40, 0, -1200], r: 420, h: 200},
];

// ------------------------------------------------------------------ the world
export const DuniaKereta: React.FC<{frame: number; t: number; palangAt?: (t: number) => number; kereta?: Kereta[]; views?: View[]; children?: React.ReactNode}> =
  ({frame, t, palangAt = () => 0, kereta = [], views, children}) => {
    // the gates also follow the trains actually drawn, whatever palangAt says: a set or shot that forgets a train
    // (palangFor([]), one train of two, a story shot) no longer lets cars cross in front of it
    const shut = (u: number) => palangAt(u) > 0.02 || bahaya(kereta, u);
    const palang = Math.max(palangAt(t), lengan(kereta, t));
    const T = useMemo(() => ({...makeTextures(), sawah: sawahTex(), water: waterTex(), sand: sandTex(), asphalt: asphaltTex(),
      sign: signTex('STASIUN ANDAI', '#1f3f6b', '#ffffff'),
      fac: [facade('#3b6c8f', '#c9ced3', 1), facade('#2f4f5f', '#8a939b', 2), facade('#5c8fb0', '#e8e6e0', 3), facade('#24384a', '#3b4651', 4)]}), []);
    const geo = useMemo(() => ({
      beds: [path1, path2].flatMap((p) => [bedShape(p, -700, 700, G / 2 + 1.0), bedShape(p, -700, 700, G / 2 + 2.0)]),
      mountains: MOUNTAINS.map((m, i) => gunung(m.r, m.h, i * 1.7)),
    }), []);
    const L = useMemo(() => {
      const l = layout();
      return {...l, trees: clearOf(l.trees, views), houses: clearOf(l.houses, views), offices: clearOf(l.offices, views), lamps: clearOf(l.lamps, views), ruko: clearOf(l.ruko, views), warung: warungBebas(views)};
    }, [views]);
    const orang = useMemo(orangLayout, []);
    const see = useSight();
    const officeTex = useMemo(() => L.offices.map((o) => {
      const m = T.fac[o.v].clone();
      m.repeat.set(Math.round(o.s[0] / 6), Math.round(o.s[1] / 4.2)); m.needsUpdate = true;
      return m;
    }), [L, T]);
    const sleepers = useMemo(() => [0, JALUR2].flatMap((x) => Array.from({length: 2154}, (_, i) => ({p: [x, TOP - 0.08, -700 + i * 0.65] as V3, s: [2.6, 1, 1] as V3}))), []);
    const cars = useMemo(() => traffic(t, shut), [t, palangAt, kereta]);
    const blink = Math.floor(frame / 12) % 2 === 0 && palang > 0.01;
    T.water.offset.set(frame * 0.0006, frame * 0.0003);
    // everything that never moves is built once: React skips it on every later frame
    const statis = useMemo(() => (
      <>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[590, -0.05, 0]} receiveShadow><planeGeometry args={[1500, 3000]} /><meshStandardMaterial map={T.grass} roughness={1} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[LAUT_X + 9, -0.03, 0]} receiveShadow><planeGeometry args={[26, 3000]} /><meshStandardMaterial map={T.sand} roughness={1} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[LAUT_X - 1500, -0.25, 0]}><planeGeometry args={[3000, 3000]} /><meshStandardMaterial map={T.water} color="#9fd0ee" metalness={0.25} roughness={0.18} /></mesh>
        {/* mountains */}
        {MOUNTAINS.map((m, i) => <mesh key={i} geometry={geo.mountains[i]} position={[m.p[0], m.h / 2 - 2, m.p[2]]}><meshStandardMaterial vertexColors roughness={1} flatShading /></mesh>)}

        {/* the double track */}
        {geo.beds.map((g, i) => (
          <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i % 2 ? -0.02 : 0.1, 0]} receiveShadow>
            <meshStandardMaterial map={T.ballast} bumpMap={T.ballast} bumpScale={2.5} roughness={1} />
          </mesh>
        ))}
        <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={T.wood} roughness={0.9} /></Many>
        {[path1, path2].flatMap((p, i) => [-G / 2, G / 2].map((o) => <Rail key={`${i}${o}`} path={p} o={() => o} s1={-700} s2={700} step={1000} />))}

        {/* the road, its markings, the crossing and the traffic */}
        {SEG.map((g, i) => {
          const dx = g.b[0] - g.a[0], dz = g.b[1] - g.a[1];
          return (
            <group key={i} position={[(g.a[0] + g.b[0]) / 2, 0, (g.a[1] + g.b[1]) / 2]} rotation={[0, Math.atan2(dx, dz), 0]}>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]} receiveShadow><planeGeometry args={[8, g.L + 8]} /><meshStandardMaterial map={T.asphalt} roughness={0.95} /></mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}><planeGeometry args={[0.15, g.L]} /><meshStandardMaterial color="#f4f4f0" /></mesh>
              {[3.7, -3.7].map((x) => <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.05, 0]}><planeGeometry args={[0.12, g.L]} /><meshStandardMaterial color="#f4f4f0" /></mesh>)}
            </group>
          );
        })}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[JALUR2 / 2, 0.47, 0]} receiveShadow><planeGeometry args={[11, 8]} /><meshStandardMaterial color="#3d3f43" roughness={0.95} /></mesh>
        {[JALUR2 - 9.7, 5.7].map((x, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.055, i ? 1.9 : -1.9]}><planeGeometry args={[0.4, 3.6]} /><meshStandardMaterial color="#f4f4f0" /></mesh>)}
        {L.lamps.map((l, i) => (
          <group key={i} position={l.p}>
            <Box p={[0, 4, 0]} s={[0.15, 8, 0.15]} c="#8a9097" m={0.5} />
            <Box p={[0, 7.9, -Math.sign(l.p[2]) * 1]} s={[0.4, 0.15, 2]} c="#8a9097" m={0.5} />
          </group>
        ))}

        <Trotoar jalan={JALAN} />{JALAN_KOTA.map((j, i) => <Trotoar key={i} jalan={j} />)}

        {/* station, shophouses, offices on paved city blocks, kampung, mosque */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[195, -0.01, 0]} receiveShadow><planeGeometry args={[220, 580]} /><meshStandardMaterial color="#9a9ca0" roughness={0.95} /></mesh>
        {[60, 140, 220].map((z) => [z, -z]).flat().map((z) => <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[195, 0.02, z]}><planeGeometry args={[220, 9]} /><meshStandardMaterial map={T.asphalt} roughness={0.95} /></mesh>)}
        <Stasiun sign={T.sign} />
        {L.ruko.map((u) => (
          <group key={`${u.side}${u.i}`} position={u.p} rotation={[0, u.side > 0 ? Math.PI / 2 : -Math.PI / 2, 0]}>
            <Ruko c={['#f2e6d0', '#d8e6ef', '#f4d9c6', '#e3ecd5'][u.i % 4]} awn={['#c2272d', '#1f6fb5', '#2fa36b', '#f2c214'][(u.i + (u.side > 0 ? 0 : 2)) % 4]} />
          </group>
        ))}
        {L.offices.map((o, i) => {
          const m = officeTex[i];
          return (
            <group key={i}>
              <mesh position={o.p} castShadow receiveShadow><boxGeometry args={o.s} /><meshStandardMaterial map={m} metalness={0.35} roughness={0.35} /></mesh>
              <Box p={[o.p[0], o.s[1] + 0.6, o.p[2]]} s={[o.s[0] * 0.5, 1.2, o.s[2] * 0.5]} c="#9aa1a8" />
            </group>
          );
        })}
        <Rumahs houses={L.houses} />
        {MASJID.map(([x, z], i) => <group key={i} position={[x, 0, z]} rotation={[0, i ? 0 : Math.PI / 2, 0]}><Masjid /></group>)}

        {/* rice fields with their bunds, huts and palms; woods everywhere else */}
        <Many at={L.sawah}><boxGeometry args={[1, 0.02, 1]} /><meshStandardMaterial map={T.sawah} color="#b6d29a" roughness={0.6} metalness={0.05} /></Many>
        <Many at={L.bunds}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#6b7a3c" roughness={1} /></Many>
        {L.huts.map((h, i) => <group key={i} position={h.p}><Gubuk ry={h.ry} /></group>)}
        <Palmas palms={L.palms} />
        <Trees layout={L.trees} />
        {/* overhead line, signals, the gate keeper's hut and the food cart */}
        <Catenary />
        <group position={[JALUR2 - 12, 0, -8.5]}>
          <Box p={[0, 1.3, 0]} s={[2.4, 2.6, 2.2]} c="#f2f2ee" />
          <Box p={[0, 2.75, 0]} s={[2.9, 0.25, 2.7]} c="#2f5d8a" />
          <Box p={[1.21, 1.6, 0]} s={[0.04, 0.9, 1.4]} c="#2c3a46" m={0.3} r={0.2} />
        </group>
      </>
    ), [T, geo, L, officeTex, sleepers]);
    return (
      <>
        {statis}
        {[0, 1, 2].map((k) => (
          <mesh key={k} rotation={[-Math.PI / 2, 0, 0]} position={[LAUT_X - 2 - k * 4 + Math.sin(frame * 0.05 + k * 2) * 1.2, -0.2, 0]}>
            <planeGeometry args={[0.8, 3000]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.55 - k * 0.15} />
          </mesh>
        ))}
        {L.boats.map((b) => (
          <group key={b.i} position={[b.p[0], -0.2 + Math.sin(frame * 0.06 + b.i) * 0.15, b.p[2]]} rotation={[Math.sin(frame * 0.05 + b.i) * 0.05, b.ry, 0]}>
            <Box p={[0, 0.3, 0]} s={[7, 0.7, 1.1]} c={['#c2272d', '#1f6fb5', '#f2c214'][b.i % 3]} />
            {[1.8, -1.8].map((z) => <Box key={z} p={[0, 0.25, z]} s={[6, 0.2, 0.2]} c="#e8e2d0" />)}
            {[1.6, -1.6].map((x) => <Box key={`a${x}`} p={[x, 0.6, 0]} s={[0.12, 0.12, 3.8]} c="#7a5a3a" />)}
            {b.i % 2 === 0 && <mesh position={[0.4, 3.0, 0]}><coneGeometry args={[1.4, 4.2, 3]} /><meshStandardMaterial color="#f6f1e4" side={THREE.DoubleSide} /></mesh>}
          </group>
        ))}
        {[[JALUR2 - 8.5, -4.4, -1], [3.9, 4.4, 1]].map(([x, z, w]) => <Palang key={x} x={x} z={z} way={w as 1 | -1} down={palang} blink={blink} />)}
        {cars.map((c, i) => {
          const {p, ry} = carPose(c), V = VEHICLE[c.kind];
          const d = see([p[0], 1.5, p[2]], LEN[c.kind] / 2 + 1, 400);
          if (d < 0) return null;
          return <group key={i} position={p} rotation={[0, ry, 0]}>{d < DEKAT ? <Lalu k={c.kind} c={c.c} i={i} jarak={c.u} frame={frame} /> : <V c={c.c} frame={frame} />}</group>;
        })}
        {Array.from({length: 9}, (_, i) => (
          <group key={i} position={[-60 + frame * 0.2 + i * 2.2, 40 - Math.abs(i - 4) * 1.4 + Math.sin(frame * 0.05 + i) * 0.4, -120 + Math.abs(i - 4) * 2.5]}><Burung frame={frame} i={i} /></group>
        ))}
        {SINYAL.map((s, i) => (
          <Sinyal key={i} x={s.jalur === 1 ? 2.5 : JALUR2 - 2.5} z={s.jalur === 1 ? -s.s : s.s} face={s.jalur === 1 ? 1 : -1} a={aspek(s, kereta, t)} />
        ))}
        <group position={[24.4, tinggiTrotoar(24.4, 5.6), 5.6]} rotation={[0, Math.PI, 0]}><Kendaraan jenis="gerobak_bakso" /></group>
        {L.warung.map((w, i) => {
          const d = see([w.p[0], w.s[1] / 2, w.p[2]], Math.hypot(...w.s), 420);
          return d < 0 ? null : <Warung key={i} jenis={w.jenis} nama={w.nama} position={w.p} rotationY={w.ry} frame={frame + i * 23} jauh={d > 80} penjual={d < 40 ? undefined : false} pembeli={d < 40 ? w.pembeli : []} />;
        })}
        <Warga orang={orang} t={t} frame={frame} />
        {[[70, -232], [-32, -82]].map(([x, z], i) => <group key={i} position={[x, 0.03, z]} rotation={[0, i * 2 + 0.5, 0]}><PROPS.sapi frame={frame} /></group>)}
        {children}
      </>
    );
  };

// a train is a danger to the crossing (s = 0) from when its front is `warn` m out until its tail is 15 m past
export const bahaya = (kereta: Kereta[], u: number, warn = 160) => kereta.some((k) => {
  const f = k.front(u);
  return f > -warn && f - k.len < 15;
});
// the arms for the trains alone: 3 s down once danger starts, 3 s up after it ends (looked up on a 0.1 s grid)
export const lengan = (kereta: Kereta[], t: number) => {
  if (!kereta.length) return 0;
  const now = bahaya(kereta, t);
  let k = 1;
  while (k <= 30 && bahaya(kereta, t - k * 0.1) === now) k++;
  return now ? Math.min(k / 30, 1) : Math.max(1 - k / 30, 0);
};

// the gates' position for trains on the two tracks: down from when a front is `warn` m out until its tail clears, 3 s each way
export const palangFor = (trains: {front: (t: number) => number; len: number; at: number}[], t: number, warn = 160) =>
  Math.max(0, ...trains.map(({front, len, at}) => {
    // first and last moments of danger, searched on a 0.1 s grid around the train's crossing time `at`
    let a = at, b = at;
    while (front(a) > -warn && a > at - 60) a -= 0.1;
    while (front(b) - len < 15 && b < at + 60) b += 0.1;
    return Math.min(Math.max((t - a) / 3, 0), 1) * Math.min(Math.max((b + 3 - t) / 3, 0), 1);
  }));
