import {useMemo} from 'react';
import {Box, Mat, Many, V3, rand} from '../../kit3d/core';
import {PlacedProps, PropSpec} from '../../kit3d/props';
import {RAIL_Z} from './trains';

// The places a train can be: each is scenery around the same straight track (z = 0, along X) with its feature at
// x = 0 (the crossing, the platform, the tunnel mouth, the bridge). `stop` is where a stopping train's nose ends up.

export type Lokasi = {
  ground: string; sky: string; fog?: number;  // ground colour, daytime sky colour, fog distance
  Scenery: React.FC<{frame: number; night: boolean; gate: number; props: PropSpec[]}>;
  stop: number;   // nose position of a train that stops here
  bed?: number;   // y of the land around the track (the city sits below a viaduct, the valley below a bridge)
  pass?: number;  // share of a scene at which a cruising nose reaches the feature (default half way)
};

// Track: ballast, sleepers, two rails; overhead line poles and wire for electric trains.
export const Track: React.FC<{electric: boolean; from?: number; to?: number}> = ({electric, from = -900, to = 900}) => {
  const len = to - from, mid = (from + to) / 2;
  const sleepers = useMemo(() => Array.from({length: Math.floor(len / 0.65)}, (_, i) => ({p: [from + i * 0.65, 0.28, 0] as V3})), [from, len]);
  const poles = useMemo(() => Array.from({length: Math.floor(len / 45)}, (_, i) => ({p: [from + i * 45, 3.6, -3.4] as V3})), [from, len]);
  const arms = useMemo(() => poles.map((x) => ({p: [x.p[0], 6.9, -1.9] as V3})), [poles]);
  return (
    <group>
      <Box p={[mid, 0.12, 0]} s={[len, 0.24, 4.4]} c="#8a8178" r={1} shadow={false} />
      <Many at={sleepers}><boxGeometry args={[0.25, 0.14, 2.5]} /><Mat c="#6b6f75" r={0.9} /></Many>
      {[-RAIL_Z, RAIL_Z].map((z) => <Box key={z} p={[mid, 0.38, z]} s={[len, 0.14, 0.09]} c="#c9ccd2" m={0.9} r={0.3} shadow={false} />)}
      {electric && <>
        <Many at={poles}><boxGeometry args={[0.3, 7.2, 0.3]} /><Mat c="#9aa0a6" m={0.5} /></Many>
        <Many at={arms}><boxGeometry args={[0.15, 0.15, 3.3]} /><Mat c="#9aa0a6" m={0.5} /></Many>
        <Box p={[mid, 6.2, 0]} s={[len, 0.04, 0.04]} c="#333" shadow={false} />
      </>}
    </group>
  );
};

const Trees: React.FC<{n: number; seed: number; color: string; minZ?: number; spread?: number; snow?: boolean; skip?: (x: number, z: number) => boolean}> =
  ({n, seed, color, minZ = 14, spread = 80, snow, skip}) => {
    const at = useMemo(() => Array.from({length: n}, (_, i) => {
      const side = i % 2 ? 1 : -1, x = -700 + rand(i + seed) * 1400, z = side * (minZ + rand(i + seed + 9) * spread), h = 5 + rand(i + seed + 3) * 7;
      return {p: [x, h / 2, z] as V3, s: [h / 7, h / 7, h / 7] as V3};
    }).filter((t) => !skip?.(t.p[0], t.p[2])), [n, seed, minZ, spread, skip]);
    const tops = useMemo(() => at.map((t) => ({p: [t.p[0], t.p[1] * 1.55, t.p[2]] as V3, s: t.s.map((v) => v * 0.5) as V3})), [at]);
    return (
      <>
        <Many at={at} shadow><coneGeometry args={[2.2, 7, 7]} /><Mat c={color} r={0.9} /></Many>
        {snow && <Many at={tops}><coneGeometry args={[2.2, 3, 7]} /><Mat c="#f4f8fb" r={0.8} /></Many>}
      </>
    );
  };

const Mountains: React.FC<{color: string; snowcap?: boolean; z?: number}> = ({color, snowcap, z = -260}) => (
  <>
    {[-420, -160, 90, 330, 600].map((x, i) => {
      const h = 90 + rand(i + 40) * 80, r = 110 + rand(i + 41) * 60;
      return (
        <group key={x} position={[x, 0, z - rand(i) * 80]}>
          <mesh position={[0, h / 2, 0]}><coneGeometry args={[r, h, 8]} /><Mat c={color} r={1} /></mesh>
          {snowcap && <mesh position={[0, h * 0.82, 0]}><coneGeometry args={[r * 0.36, h * 0.36, 8]} /><Mat c="#f4f6f8" r={0.8} /></mesh>}
        </group>
      );
    })}
  </>
);

// Falling particles for rain and snow, around the camera's focus x.
export const Weather: React.FC<{kind: 'hujan' | 'salju'; x: number; frame: number}> = ({kind, x, frame}) => {
  const drops = useMemo(() => Array.from({length: 260}, (_, i) => [rand(i) * 80 - 40, rand(i + 1) * 30, rand(i + 2) * 60 - 30] as V3), []);
  const fall = kind === 'hujan' ? 1.4 : 0.12;
  return (
    <group position={[x, 0, 0]}>
      {drops.map(([dx, y0, dz], i) => {
        const y = 30 - ((30 - y0 + frame * fall) % 30);
        return kind === 'hujan'
          ? <mesh key={i} position={[dx, y, dz]}><boxGeometry args={[0.03, 0.9, 0.03]} /><meshBasicMaterial color="#c8d8ea" transparent opacity={0.55} /></mesh>
          : <mesh key={i} position={[dx + Math.sin(frame * 0.05 + i) * 0.8, y, dz]}><sphereGeometry args={[0.09, 5, 4]} /><meshBasicMaterial color="#ffffff" /></mesh>;
      })}
    </group>
  );
};

// ---------------------------------------------------------------- level crossing
const Barrier: React.FC<{x: number; z: number; dir: number; down: number; blink: boolean}> = ({x, z, dir, down, blink}) => (
  <group position={[x, 0, z]}>
    <Box p={[0, 0.9, 0]} s={[0.3, 1.8, 0.3]} c="#eeeeee" />
    <Box p={[0, 2.4, 0]} s={[0.25, 0.9, 0.9]} c="#222" />
    <mesh position={[0.16, 2.6, -0.22]}><sphereGeometry args={[0.16, 16, 16]} /><Mat c="#300" e="#ff2010" ei={blink ? 6 : 0.2} /></mesh>
    <mesh position={[0.16, 2.6, 0.22]}><sphereGeometry args={[0.16, 16, 16]} /><Mat c="#300" e="#ff2010" ei={blink ? 0.2 : 6} /></mesh>
    <group position={[0, 1.4, 0]} rotation={[dir * (1 - down) * (Math.PI / 2 - 0.05), 0, 0]}>
      {Array.from({length: 8}, (_, i) => <Box key={i} p={[0, 0, dir * -(0.4 + i * 0.75)]} s={[0.14, 0.18, 0.75]} c={i % 2 ? '#fff' : '#d62020'} />)}
    </group>
  </group>
);
const Houses: React.FC<{seed: number; minZ?: number}> = ({seed, minZ = 18}) => (
  <>
    {Array.from({length: 18}, (_, i) => {
      const side = i % 2 ? 1 : -1, x = -260 + i * 30 + rand(i + seed) * 10, z = side * (minZ + rand(i + seed + 1) * 25);
      const roof = ['#a33b20', '#7a3b1e', '#455a64'][i % 3];
      return (
        <group key={i} position={[x, 0, z]}>
          <Box p={[0, 1.6, 0]} s={[7, 3.2, 6]} c={['#f2e8cf', '#e9c46a', '#d8e2dc', '#ffcdb2'][i % 4]} r={0.9} />
          <mesh position={[0, 3.9, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[5.2, 1.8, 4]} /><Mat c={roof} r={0.9} /></mesh>
        </group>
      );
    })}
  </>
);

const perlintasan: Lokasi = {
  ground: '#6d8f3f', sky: '#9fd0f5', stop: -6,
  Scenery: ({frame, gate, props}) => {
    const blink = Math.floor(frame / 9) % 2 === 0;
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]} receiveShadow><planeGeometry args={[8, 400]} /><Mat c="#3b3b3f" r={0.95} /></mesh>
        <Box p={[0, 0.3, 0]} s={[8, 0.12, 3.2]} c="#4a4a4f" shadow={false} />
        <Barrier x={-5.5} z={-5.5} dir={-1} down={gate} blink={blink} />
        <Barrier x={5.5} z={5.5} dir={1} down={gate} blink={!blink} />
        <Houses seed={3} />
        <Trees n={260} seed={1} color="#2f5d2a" skip={(x) => Math.abs(x) < 14} />
      </group>
    );
  },
};

// ---------------------------------------------------------------- station
const stasiun: Lokasi = {
  ground: '#7d8a5a', sky: '#a8d4f2', stop: 40,
  Scenery: ({frame, props, night}) => {
    const posts = Array.from({length: 11}, (_, i) => ({p: [-45 + i * 9, 3.1, 6.6] as V3}));
    return (
      <group>
        {[1, -1].map((side) => (
          <group key={side} scale={[1, 1, side]}>
            <Box p={[0, 0.6, 4.6]} s={[100, 1.2, 5.6]} c="#b9b4aa" r={0.9} />
            <Box p={[0, 1.21, 2.0]} s={[100, 0.02, 0.35]} c="#f2c214" shadow={false} />
            <Many at={posts}><boxGeometry args={[0.25, 3.8, 0.25]} /><Mat c="#5a6470" m={0.4} /></Many>
            <Box p={[0, 5.05, 4.8]} s={[100, 0.2, 6.4]} c="#d6d9dc" m={0.2} />
            {[-36, -12, 12, 36].map((x) => <Box key={x} p={[x, 1.45, 6.9]} s={[2.4, 0.45, 0.6]} c="#2b6cb0" />)}
            {[-40, -20, 0, 20, 40].map((x) => <Box key={`l${x}`} p={[x, 4.85, 4.2]} s={[1.6, 0.08, 0.3]} c="#fff" e="#fff4d0" ei={night ? 3 : 1.2} shadow={false} />)}
          </group>
        ))}
        {/* station building and name board behind the +Z platform */}
        <Box p={[0, 4, 11]} s={[40, 8, 6]} c="#e9e2d0" r={0.9} />
        <Box p={[0, 6.2, 7.9]} s={[14, 1.4, 0.2]} c="#1d4e89" />
        <Box p={[0, 6.2, 7.79]} s={[12.5, 0.8, 0.02]} c="#fff" e="#ffffff" ei={0.4} shadow={false} />
        <PlacedProps props={props} anchors={{peron_kiri: {p: [6, 1.2, 4.0], ry: -0.6}, peron_kanan: {p: [-4, 1.2, 5.2], ry: 0.6}}} frame={frame} />
        <Houses seed={9} minZ={26} />
        <Trees n={200} seed={4} color="#2f5d2a" minZ={24} />
      </group>
    );
  },
};

// ---------------------------------------------------------------- tunnel: the mountain begins at x = 0
const terowongan: Lokasi = {
  ground: '#5f7f3a', sky: '#9cc8ee', stop: -8, pass: 0.9,  // the train is seen approaching the mouth, entering at the end
  Scenery: ({night}) => (
    <group>
      <mesh position={[230, 0, 0]} scale={[230, 70, 120]}><sphereGeometry args={[1, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#4f6b3a" roughness={1} side={2} /></mesh>
      {/* the bore: dark walls and roof (hollow, so a cab camera inside sees them), lamps along the wall */}
      {[-3.3, 3.3].map((z) => <Box key={z} p={[150, 3.3, z]} s={[300, 6.6, 0.4]} c="#16161a" r={1} />)}
      <Box p={[150, 6.8, 0]} s={[300, 0.4, 7]} c="#101013" r={1} />
      {/* stone portal around a 6.2 x 6.8 m opening */}
      {[-4.6, 4.6].map((z) => <Box key={z} p={[0.5, 4.5, z]} s={[1.2, 9, 3]} c="#7d7468" r={1} />)}
      <Box p={[0.5, 7.9, 0]} s={[1.2, 2.2, 6.4]} c="#7d7468" r={1} />

      <mesh position={[0, 7.6, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[3.6, 0.5, 8, 20, Math.PI]} /><Mat c="#8d8478" r={1} /></mesh>
      {Array.from({length: 12}, (_, i) => <mesh key={i} position={[8 + i * 22, 4.6, -2.9]}><sphereGeometry args={[0.15, 8, 6]} /><Mat c="#fff" e="#ffd27a" ei={night ? 4 : 2.5} /></mesh>)}
      <Trees n={240} seed={7} color="#2f5d2a" skip={(x, z) => x > -10 && Math.abs(z) < 120} />
    </group>
  ),
};

// ---------------------------------------------------------------- bridge over a river valley (land at y = 0 away from it)
const jembatan: Lokasi = {
  ground: '#6d8f3f', sky: '#a6d2f2', stop: -70, bed: -28,
  Scenery: ({frame}) => {
    const W = 70;  // half the gap
    return (
      <group>
        {/* valley floor and the river, plateaus on both sides */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -28, 0]}><planeGeometry args={[2000, 1200]} /><Mat c="#5a7a35" r={1} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -27.6, 0]}><planeGeometry args={[60, 1200]} /><Mat c="#2d79a8" m={0.3} r={0.2} /></mesh>
        {Array.from({length: 40}, (_, i) => <Box key={i} p={[-20 + rand(i) * 40, -27.4, ((frame * 0.2 + i * 30) % 1200) - 600]} s={[2, 0.05, 0.3]} c="#e8f6ff" shadow={false} />)}
        {[-1, 1].map((s) => <Box key={s} p={[s * (W + 465), -14, 0]} s={[930, 28, 1200]} c="#6d8f3f" r={1} />)}
        {/* deck, two steel trusses, piers */}
        <Box p={[0, -0.6, 0]} s={[W * 2, 1.2, 5.2]} c="#5a5f66" m={0.4} />
        {[-2.8, 2.8].map((z) => (
          <group key={z}>
            <Box p={[0, 6.6, z]} s={[W * 2, 0.4, 0.4]} c="#b03a2e" m={0.4} />
            <Box p={[0, 0.2, z]} s={[W * 2, 0.4, 0.4]} c="#b03a2e" m={0.4} />
            {Array.from({length: 28}, (_, i) => (
              <Box key={i} p={[-W + 2.5 + i * 5, 3.4, z]} s={[0.3, 7.6, 0.3]} c="#b03a2e" m={0.4} rot={[0, 0, i % 2 ? 0.6 : -0.6]} />
            ))}
          </group>
        ))}
        {[-35, 0, 35].map((x) => <Box key={x} p={[x, -14, 0]} s={[4, 28, 6]} c="#8a8f94" r={0.9} />)}
        <Trees n={200} seed={11} color="#2f5d2a" minZ={20} skip={(x) => Math.abs(x) < W + 10} />
      </group>
    );
  },
};

// ---------------------------------------------------------------- rice fields
const sawah: Lokasi = {
  ground: '#7fb03a', sky: '#9fd3f7', stop: -6,
  Scenery: () => (
    <group>
      {Array.from({length: 60}, (_, i) => <Box key={i} p={[0, 0.05, (i % 2 ? 1 : -1) * (6 + Math.floor(i / 2) * 3)]} s={[2000, 0.08, 0.9]}
        c={i % 4 < 2 ? '#5f9e2a' : '#8cc63f'} shadow={false} />)}
      {Array.from({length: 26}, (_, i) => {
        const x = -600 + i * 48 + rand(i) * 20, z = (i % 2 ? 1 : -1) * (25 + rand(i + 3) * 60);
        return (
          <group key={i} position={[x, 0, z]}>
            <mesh position={[0, 5, 0]}><cylinderGeometry args={[0.2, 0.3, 10, 6]} /><Mat c="#8b6b45" r={0.9} /></mesh>
            {[0, 1, 2, 3, 4].map((k) => <Box key={k} p={[Math.cos(k * 1.26) * 1.6, 9.8, Math.sin(k * 1.26) * 1.6]} s={[3.4, 0.08, 0.7]} c="#2d8a3e" rot={[0, -k * 1.26, -0.35]} />)}
          </group>
        );
      })}
      {[-120, 40, 210].map((x, i) => (
        <group key={x} position={[x, 0, i % 2 ? 30 : -34]}>
          <Box p={[0, 1.3, 0]} s={[4, 2.6, 3.5]} c="#c9a36b" />
          <mesh position={[0, 3.2, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[3.4, 1.6, 4]} /><Mat c="#8b5a2b" /></mesh>
        </group>
      ))}
      <Mountains color="#4f7a4a" />
    </group>
  ),
};

// ---------------------------------------------------------------- city: the track on a viaduct, streets 9 m below
const kota: Lokasi = {
  ground: '#555a60', sky: '#b4cde0', stop: -6, bed: -9,
  Scenery: ({night}) => (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -9, 0]} receiveShadow><planeGeometry args={[2000, 1200]} /><Mat c="#5a5f66" r={1} /></mesh>
      <Box p={[0, -0.7, 0]} s={[1800, 1.2, 6]} c="#a5aab0" r={0.8} />
      {Array.from({length: 60}, (_, i) => <Box key={i} p={[-900 + i * 30, -5, 0]} s={[2.2, 8, 3]} c="#9aa0a6" r={0.9} />)}
      {Array.from({length: 70}, (_, i) => {
        // the camera side (+Z) keeps low buildings so wide shots see over them; the skyline stands behind the line
        const side = i % 2 ? 1 : -1, w = side > 0 ? 8 + rand(i) * 6 : 12 + rand(i) * 14, h = side > 0 ? 4 + rand(i + 1) * 5 : 18 + rand(i + 1) * 60;
        const x = -700 + i * 20 + rand(i + 2) * 8, z = side > 0 ? 14 + rand(i + 3) * 16 : -(22 + rand(i + 3) * 40);
        return (
          <group key={i} position={[x, -9 + h / 2, z]}>
            <Box p={[0, 0, 0]} s={[w, h, w]} c={['#8fa3b0', '#b0b8c1', '#c9b79c', '#6c7a89'][i % 4]} r={0.6} m={0.2} />
            <Box p={[0, 0, side * -(w / 2 + 0.02)]} s={[w * 0.8, h * 0.9, 0.02]} c="#2a3440" e="#ffd8a0" ei={night ? 0.5 : 0.08} shadow={false} />
          </group>
        );
      })}
      {/* street with cars far below */}
      <Box p={[0, -8.95, 14]} s={[1800, 0.05, 8]} c="#3b3b3f" shadow={false} />
    </group>
  ),
};

// ---------------------------------------------------------------- mountains: forest, peaks, mist
const gunung: Lokasi = {
  ground: '#5d7a3a', sky: '#bcd6e8', fog: 380, stop: -6,
  Scenery: ({frame}) => (
    <group>
      {Array.from({length: 18}, (_, i) => (
        <mesh key={i} position={[-700 + i * 80, -10, (i % 2 ? 1 : -1) * (70 + rand(i) * 40)]}><sphereGeometry args={[40 + rand(i + 1) * 25, 14, 10]} /><Mat c="#4f6f35" r={1} /></mesh>
      ))}
      <Trees n={420} seed={5} color="#1f4f30" minZ={10} spread={70} />
      <Mountains color="#5a6b55" snowcap z={-200} />
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[((frame * 0.05 + i * 140) % 700) - 350, 14 + i * 2, -60 - i * 20]}>
          <sphereGeometry args={[18 + i * 3, 10, 8]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      ))}
    </group>
  ),
};

// ---------------------------------------------------------------- snow (world trains)
const salju: Lokasi = {
  ground: '#eef3f7', sky: '#cfdbe6', fog: 300, stop: -6,
  Scenery: () => (
    <group>
      <Trees n={360} seed={13} color="#2c4a3a" snow />
      <Mountains color="#9aa6b0" snowcap z={-220} />
    </group>
  ),
};

export const LOKASI: Record<string, Lokasi> = {perlintasan, stasiun, terowongan, jembatan, sawah, kota, gunung, salju};
export const lokasi = (name?: string) => LOKASI[name ?? ''] ?? LOKASI.sawah;
