import {useMemo} from 'react';
import * as THREE from 'three';
import {Box, V3} from '../../kit3d/core';
import {KeretaIndonesia, UnitKereta} from '../../kit3d/kereta/armada';
import {RUANG, Ruang} from '../../kit3d/ruang';
import {NamaPemeran} from '../../kit3d/tokoh/pemeran';
import {G, Path, Rail, TOP} from '../../mekanisme/dunia';
import {JALUR2, path1} from '../../mekanisme/duniaKereta';
import {ShotIn, ShotOut} from '../shots';
import {dariLokal, mix, sm} from './tikungan_rel_kampung';

// Pak Udin's story at the south throat of the shared world's station. A crossover leads from track 1 (x = 0) over to
// track 2 (x = -4.6) between z = Z0 and Z1: its toe (the switch blades, the point machine beside it) at Z0. The economy
// train comes up track 1 from the south (towards +z, its right is -x) and takes the crossover, the "branch to the
// right"; a container train stands on track 1 at platform 1, its locomotive's nose at z = 134 facing south, so until the
// switch the economy train is running straight at it. Exported for the other shots of the story: the paths, the
// switch, the two trains, and car 1 of the economy train (just behind the locomotive) as a gerbong_ekonomi room.
// beat 1: a high drone over the switch, the locomotive taking the branch gently, away from the straight;
// 2: low between the two tracks, the economy train sliding past the standing container train.

export const Z0 = 70, LC = 50, Z1 = Z0 + LC;
export const YR = TOP + 0.146;           // the rail head (a unit's origin)
export const FB = -134;                  // the container train's front on path1 (its nose at z = 134)
const S = (k: number) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const dS = (k: number) => (k <= 0 || k >= 1 ? 0 : 6 * k * (1 - k));
export const xCabang = (z: number) => JALUR2 * S((z - Z0) / LC);
const miring = (z: number) => (JALUR2 * dS((z - Z0) / LC)) / LC;
// the branch: up track 1, over the crossover, on up track 2 (s = z); lurus: straight on along track 1 (s = z)
export const cabang: Path = (s) => ({x: xCabang(s), z: s, yaw: Math.atan2(miring(s), -1)});
export const lurus: Path = (s) => ({x: 0, z: s, yaw: Math.PI});
export const titik = (path: Path, s: number, o: number, y: number): V3 => { const p = path(s); return [p.x + o * Math.cos(p.yaw), y, p.z + o * Math.sin(p.yaw)]; };

// ------------------------------------------------------------------ the switch
export const BL = 6, GAP = 0.13;  // blade length (toe to heel), an open blade's stand-off at the toe
// set: 0 = straight, 1 = to the branch. Both blades move together towards +x as it is set for the branch: the curved one
// closes against the east stock rail, the straight one opens off the west stock rail.
export const Wesel: React.FC<{set: number; glow?: number}> = ({set, glow = 0}) => {
  const tidur = useMemo(() => {
    const out: {p: V3; ry: number; w: number}[] = [];
    for (let z = Z0 + 1; z < Z1 - 1; z += 0.65) {
      const x = xCabang(z), lebar = z < Z0 + 14 || z > Z1 - 14 ? 2.6 + Math.abs(x) * 0 : 2.6;
      if (Math.abs(x) > 1.0 && Math.abs(x - JALUR2) > 1.0) out.push({p: [x, TOP - 0.08, z], ry: Math.atan(miring(z)), w: lebar});
    }
    return out;
  }, []);
  const k = (s: number) => Math.min(Math.max((s - Z0) / BL, 0), 1);
  // the blades' offsets (path lurus: x = -o)
  const timur = (s: number) => -(xCabang(s) + G / 2 - 0.072 * (1 - k(s)) - GAP * (1 - set) * (1 - k(s)));
  const barat = (s: number) => -(-G / 2 + 0.072 * (1 - k(s)) + GAP * set * (1 - k(s)));
  const rod = GAP * set;
  return (
    <group>
      {tidur.map((t, i) => <Box key={i} p={t.p} s={[t.w, 0.16, 0.26]} rot={[0, t.ry, 0]} c="#6d5a48" r={0.9} />)}
      {/* the crossover's own rails, the curved blade's run before them */}
      <Rail path={cabang} o={() => -G / 2} s1={Z0 + BL} s2={Z1} step={0.6} dense={() => true} />
      <Rail path={cabang} o={() => G / 2} s1={Z0 + 2} s2={Z1} step={0.6} dense={() => true} />
      <Rail path={lurus} o={timur} s1={Z0 + 0.05} s2={Z0 + BL} step={0.3} glow={glow} />
      <Rail path={lurus} o={barat} s1={Z0 + 0.05} s2={Z0 + BL} step={0.3} glow={glow} />
      {/* the drive rod from the point machine to both blades' toes, the machine's grey housing east of the track */}
      <Box p={[0.75 + rod - GAP, TOP + 0.04, Z0 + 0.45]} s={[3.4, 0.05, 0.08]} c="#4a4f55" m={0.6} r={0.4} />
      <Box p={[2.25, TOP + 0.18, Z0 + 0.5]} s={[0.7, 0.42, 0.9]} c="#8c949b" m={0.4} r={0.5} />
      <Box p={[2.25, TOP + 0.41, Z0 + 0.5]} s={[0.76, 0.05, 0.96]} c="#5f666d" m={0.4} r={0.5} />
      <Box p={[2.25, TOP + 0.2, Z0 + 0.04]} s={[0.4, 0.14, 0.02]} c="#f2c21f" shadow={false} />
    </group>
  );
};

// ------------------------------------------------------------------ the trains
export const PetiKemas: React.FC<{frame: number}> = ({frame}) => <KeretaIndonesia jenis="peti_kemas" path={path1} front={FB} frame={frame} n={7} />;
export const L_LOKO = 14.13, L_K3 = 20.7, SELA = 0.7;
// the economy train (CC203 and K3 coaches) on the branch
export const Ekonomi: React.FC<{f: number; frame: number; path?: Path}> = ({f, frame, path = cabang}) => <KeretaIndonesia jenis="ekonomi" path={path} front={f} frame={frame} n={5} />;
// car k (1 = behind the locomotive) of the economy train with its front at f: centre (its floor, room height) and turn
export const LANTAI = 1.24;  // the room's floor over the rail head: its windows sit in the K3's window band
export const gerbong = (f: number, k = 1, path: Path = cabang) => {
  const f1 = f - L_LOKO - SELA - (k - 1) * (L_K3 + SELA), a = path(f1 - 3.35), b = path(f1 - L_K3 + 3.35);
  const yaw = Math.atan2(a.x - b.x, b.z - a.z);
  return {p: [(a.x + b.x) / 2, YR + LANTAI, (a.z + b.z) / 2] as V3, ry: Math.PI / 2 - yaw};
};
export type Gerbong = ReturnType<typeof gerbong>;
export const diGerbong = (g: Gerbong, l: V3): V3 => dariLokal(g.p, g.ry, l);
// the room's own data: seats (feet, turn) in its frame
export const tempatEko = (n: string) => (RUANG.gerbong_ekonomi.tempat as Record<string, {p: V3; ry: number; pose: string}>)[n];
export const ISI_EKO: Record<string, NamaPemeran> = {'3C': 'pekerja_kantoran', '4D': 'nenek', '6D': 'bapak_kampung', '7A': 'pemuda', '7C': 'gadis', '8B': 'ibu', '9D': 'petani', '2A': 'bapak'};
// The outside of a coach's east (-z) side seen from beside it: the white body with its grey window band and stripes,
// holes where the room's five windows are, faint glass in them. Rooms show their walls only from inside.
const JENDELA = [-6.4, -3.1, 0.2, 3.5, 6.8], JW = 1.3, JY0 = 0.86, JY1 = 1.62, HW = 1.42;
export const Kulit: React.FC<{kaca?: number}> = ({kaca = 0.12}) => {
  const z = -HW - 0.035, ujung = [-8.8, ...JENDELA.flatMap((x) => [x - JW / 2, x + JW / 2]), 8.8];
  return (
    <group>
      {/* heights as on the K3 (rail head + LANTAI = the room's floor): body from 1.0 to 3.6 m, the grey band 1.98-2.98 */}
      <Box p={[0, (-0.24 + 0.74) / 2, z]} s={[17.6, 0.98, 0.03]} c="#e6e8e8" shadow={false} />
      <Box p={[0, (JY1 + 1.74) / 2, z]} s={[17.6, 1.74 - JY1, 0.03]} c="#8b9196" shadow={false} />
      <Box p={[0, (0.74 + JY0) / 2, z]} s={[17.6, JY0 - 0.74, 0.03]} c="#8b9196" shadow={false} />
      <Box p={[0, (1.74 + 2.36) / 2, z]} s={[17.6, 0.62, 0.03]} c="#e6e8e8" shadow={false} />
      <Box p={[0, 0.62, z - 0.005]} s={[17.6, 0.12, 0.03]} c="#ea7a2c" shadow={false} />
      <Box p={[0, 0.42, z - 0.005]} s={[17.6, 0.08, 0.03]} c="#2b3f86" shadow={false} />
      {Array.from({length: ujung.length / 2}, (_, i) => { const a = ujung[i * 2], b = ujung[i * 2 + 1]; return <Box key={i} p={[(a + b) / 2, (JY0 + JY1) / 2, z]} s={[b - a, JY1 - JY0, 0.03]} c="#8b9196" shadow={false} />; })}
      {JENDELA.map((x) => (
        <mesh key={x} position={[x, (JY0 + JY1) / 2, -HW - 0.02]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[JW, JY1 - JY0]} /><meshStandardMaterial color="#cfe3ef" transparent opacity={kaca} metalness={0.6} roughness={0.05} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
};
// the economy train in the world with car 1 drawn as the room (seen from inside it) and its outer skin on the east side
// geser: the locomotive drawn this far east of its track (a window shot's licence: from a side window a straight
// train hides its own locomotive, so it is nudged out just enough to show past the coach's side)
export const EkonomiBerkamar: React.FC<{f: number; frame: number; isi?: Record<string, NamaPemeran>; kulit?: boolean; geser?: number; children?: React.ReactNode}> = ({f, frame, isi = ISI_EKO, kulit = true, geser = 0, children}) => {
  const g = gerbong(f), jalur: Path = geser ? (s) => { const p = cabang(s); return {...p, x: p.x + geser}; } : cabang;
  return (
    <group>
      <KeretaIndonesia jenis="ekonomi" path={jalur} front={f} frame={frame} n={0} />
      {[2, 3].map((k) => { const q = gerbong(f, k); return <group key={k} position={[q.p[0], YR, q.p[2]]} rotation={[0, q.ry, 0]}><UnitKereta nama="k3" spin={f / 0.46} frame={frame} i={k} /></group>; })}
      <group position={g.p} rotation={[0, g.ry, 0]}>
        <Ruang jenis="gerbong_ekonomi" luar={false} position={[0, 0, 0]} jalan={f} frame={frame} isi={isi} />
        {kulit && <Kulit />}
        {/* the car's underframe and bogies under the room */}
        <Box p={[0, -0.3, 0]} s={[19.8, 0.36, 2.7]} c="#2b2e33" />
        {children}
      </group>
    </group>
  );
};

// the station's name board at the south end of platform 1, facing the trains from the south
export const PapanStasiun: React.FC = () => {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 300;
    const g = c.getContext('2d')!;
    g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, 1024, 300); g.strokeStyle = '#1f3f6b'; g.lineWidth = 18; g.strokeRect(9, 9, 1006, 282);
    g.fillStyle = '#1f3f6b'; g.font = 'bold 170px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ANDAI', 512, 128);
    g.font = 'bold 54px sans-serif'; g.fillText('+ 12 m', 512, 250);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }, []);
  return (
    <group position={[5.2, 1, 143.5]}>
      {[-1.25, 1.25].map((x) => <Box key={x} p={[x, 1.6, 0.05]} s={[0.1, 3.2, 0.1]} c="#1f3f6b" />)}
      <mesh position={[0, 2.75, 0]} rotation={[0, Math.PI, 0]}><planeGeometry args={[2.9, 0.85]} /><meshStandardMaterial map={tex} roughness={0.6} /></mesh>
      <Box p={[0, 2.75, 0.03]} s={[2.95, 0.9, 0.04]} c="#1f3f6b" />
    </group>
  );
};

// everything of the story's stage that stands still
export const Panggung: React.FC<{set: number; frame: number; glow?: number}> = ({set, frame, glow}) => (
  <group><Wesel set={set} glow={glow} /><PetiKemas frame={frame} /><PapanStasiun /></group>
);

export const kereta_belok_cabang = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  if (beat === 2) {
    // low between track 1 and track 2 inside the station: the economy train glides up track 2 towards the lens,
    // the container wagons standing still on the right, a metre of air between them
    const f = 158 + 6.5 * tl;
    return {cam: [-2.3, 0.7 + 0.1 * u, 186 - 1.0 * u], at: [-3.1, 1.2, 150], fov: 50, palang: 1,
      benda: <group><Panggung set={1} frame={frame} /><Ekonomi f={f} frame={frame} /></group>};
  }
  // beat 1: the drone high over the switch, sliding north with the train; the train takes the branch to the right
  const f = 84 + 6 * tl;
  const ikut = mix(78, 92, sm(u));
  return {cam: [16 - 3 * u, 40 - 2 * u, ikut - 52], at: [-2.2, 0, ikut + 8], fov: 40, palang: 1,
    benda: <group><Panggung set={1} frame={frame} /><Ekonomi f={f} frame={frame} /></group>};
};
