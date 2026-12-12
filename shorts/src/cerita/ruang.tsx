import {Box, Mat, V3, rand} from '../kit3d/core';
import {Person} from '../kit3d/person';

// Indoor places for story shots, each on its own stage far from the railway world: a KRL car rolling through the
// suburbs (GERBONG) and a room (RUANG) dressed as a home, an office or a doctor's room. Characters are placed by the
// shots (shots.tsx); these only build the place and its own extras (passengers, the land outside the windows).

export const GERBONG: V3 = [7000, 0, 0];
export const RUANG: V3 = [9000, 0, 0];

// ------------------------------------------------------------------ the KRL car: along x, floor at y = 1.2
// Long bench seats along both walls, poles and grab rails, ceiling lights; outside the windows the suburbs slide by
// (fields, houses, poles) so the car is visibly moving. padat: how many stand in the aisle.
const PADAT: Record<string, number> = {sepi: 1, sedang: 6, penuh: 16};
const BAJU = ['#7b2d26', '#2d6a4f', '#e2711d', '#1d3557', '#6c757d', '#b5179e', '#f2c14e', '#3a7bd5'];
const L = 20;
export const Gerbong: React.FC<{frame: number; padat?: string}> = ({frame, padat = 'sedang'}) => {
  const slide = (frame * 0.55) % 60;  // the land outside moves past at ~16 m/s
  const n = PADAT[padat] ?? 6;
  return (
    <group position={GERBONG}>
      {/* outside: a field band, houses and poles going past on both sides */}
      {[1, -1].map((side) => (
        <group key={side}>
          <Box p={[0, 0, side * 14]} s={[200, 0.2, 20]} c="#6f9a4a" shadow={false} />
          {Array.from({length: 10}, (_, i) => {
            const x = ((i * 12 - slide + 600) % 120) - 60;
            return (
              <group key={i}>
                <Box p={[x, 2.2, side * (9 + (i % 3) * 3)]} s={[5, 4.4, 4]} c={['#e9dcc3', '#d9e4d0', '#f0e0c8', '#cfdbe6'][i % 4]} shadow={false} />
                <Box p={[x, 4.8, side * (9 + (i % 3) * 3)]} s={[5.6, 0.5, 4.6]} c="#a03a26" shadow={false} />
                <Box p={[x + 6, 3.5, side * 4.2]} s={[0.2, 7, 0.2]} c="#777" shadow={false} />
              </group>
            );
          })}
        </group>
      ))}
      <Box p={[0, 1.2, 0]} s={[L, 0.1, 2.9]} c="#8d9096" r={0.8} />
      <Box p={[0, 3.65, 0]} s={[L, 0.1, 2.9]} c="#e6e8ea" />
      {[1.45, -1.45].map((z) => (
        <group key={z}>
          <Box p={[0, 1.75, z]} s={[L, 1.0, 0.08]} c="#e6e8ea" />
          <Box p={[0, 3.4, z]} s={[L, 0.5, 0.08]} c="#e6e8ea" />
          {Array.from({length: Math.floor(L / 2.25)}, (_, i) => <Box key={i} p={[-L / 2 + 1.1 + i * 2.25, 2.78, z]} s={[0.35, 0.8, 0.08]} c="#e6e8ea" />)}
          <Box p={[0, 1.65, z * 0.83]} s={[L - 2, 0.12, 0.5]} c="#c0392b" r={0.5} />
          <Box p={[0, 1.95, z * 0.94]} s={[L - 2, 0.5, 0.1]} c="#c0392b" r={0.5} />
          <Box p={[0, 3.25, z * 0.62]} s={[L, 0.04, 0.04]} c="#c0c4c8" m={0.8} />
        </group>
      ))}
      {[-6, -2, 2, 6].map((px) => <mesh key={px} position={[px, 2.42, 0]}><cylinderGeometry args={[0.025, 0.025, 2.4, 8]} /><Mat c="#c0c4c8" m={0.8} r={0.3} /></mesh>)}
      {[-6, 0, 6].map((lx) => <Box key={`c${lx}`} p={[lx, 3.58, 0]} s={[3.5, 0.04, 0.3]} c="#fff" e="#ffffff" ei={1.2} shadow={false} />)}
      <pointLight position={[-3, 3.3, 0]} intensity={14} distance={12} color="#fffaf0" />
      <pointLight position={[5, 3.3, 0]} intensity={14} distance={12} color="#fffaf0" />
      {/* seated passengers on both benches, standing ones in the aisle (a slight sway with the car) */}
      {Array.from({length: 12 + n}, (_, i) => {
        const seated = i < 12, side = i % 2 ? 1 : -1;
        const px = seated ? -8 + (i >> 1) * 3 + rand(i) : -7 + rand(i + 3) * 13, pz = seated ? side * 1.05 : (rand(i + 5) - 0.5) * 1.2;
        const sway = Math.sin(frame * 0.05 + i) * 0.03;
        return <Person key={i} frame={frame + i * 13} pose={seated ? (i % 3 ? 'duduk' : 'menelepon') : 'memegang'} expr={i % 4 ? 'biasa' : 'datar'}
          hero={{seragam: BAJU[i % BAJU.length], topi: 'none'}} position={[px, 1.25, pz + sway]} rotationY={seated ? (side > 0 ? Math.PI : 0) : rand(i + 7) * 6} />;
      })}
    </group>
  );
};

// ------------------------------------------------------------------ a room: open towards +z, floor at y = 0
// Back wall at z = -3 with a window (day sky or night), side walls at x = +-5; the furniture says which room it is.
export const Ruang: React.FC<{jenis: string; malam?: boolean}> = ({jenis, malam}) => {
  const wall = {rumah: '#efe3cf', kantor_biasa: '#dfe6ec', klinik: '#eef3f5'}[jenis] ?? '#eee';
  const floor = {rumah: '#a77b52', kantor_biasa: '#8e959c', klinik: '#c9d3d8'}[jenis] ?? '#999';
  return (
    <group position={RUANG}>
      <Box p={[0, -0.05, 0]} s={[10, 0.1, 8]} c={floor} r={0.8} />
      <Box p={[0, 1.6, -3]} s={[10, 3.2, 0.1]} c={wall} r={0.9} />
      {[5, -5].map((x) => <Box key={x} p={[x, 1.6, 0.5]} s={[0.1, 3.2, 7]} c={wall} r={0.9} />)}
      {/* the window: sky by day, dark blue with a few lit windows by night */}
      <Box p={[1.8, 1.9, -2.94]} s={[2.4, 1.4, 0.02]} c={malam ? '#1b2a44' : '#9cc9ee'} e={malam ? '#0b1a34' : '#9cc9ee'} ei={malam ? 0.2 : 0.6} shadow={false} />
      <Box p={[1.8, 1.9, -2.92]} s={[0.06, 1.4, 0.04]} c="#fff" shadow={false} />
      <Box p={[1.8, 1.9, -2.92]} s={[2.4, 0.06, 0.04]} c="#fff" shadow={false} />
      {jenis === 'rumah' && (
        <group>
          <Box p={[-2.6, 0.45, -2.2]} s={[2.6, 0.9, 1.0]} c="#4a6fa5" r={0.9} />
          <Box p={[-2.6, 0.95, -2.65]} s={[2.6, 0.7, 0.2]} c="#4a6fa5" r={0.9} />
          <Box p={[-0.2, 0.25, -1.2]} s={[1.2, 0.5, 0.7]} c="#8a5a2b" />
          <Box p={[4.2, 1.1, -2.6]} s={[1.2, 2.2, 0.6]} c="#7b5232" />
          <Box p={[1.8, 0.02, 0.2]} s={[2.6, 0.02, 1.8]} c="#c9a227" shadow={false} />
        </group>
      )}
      {jenis === 'kantor_biasa' && (
        <group>
          {[-2.6, 0.4, 3.2].map((x, i) => (
            <group key={x}>
              <Box p={[x, 0.75, -1.8]} s={[2.0, 0.06, 0.9]} c="#d9d4cc" />
              <Box p={[x, 0.37, -1.8]} s={[1.9, 0.74, 0.8]} c="#b8b2a8" />
              <Box p={[x, 1.15, -2.05]} s={[0.7, 0.45, 0.04]} c="#1b1f24" e="#5aa7e0" ei={0.35} />
              <Box p={[x, 0.85, -2.05]} s={[0.08, 0.2, 0.08]} c="#333" />
              {i !== 1 && <Box p={[x, 0.45, -1.0]} s={[0.5, 0.08, 0.5]} c="#2b2f35" />}
            </group>
          ))}
          <Box p={[-4.6, 1.0, 0.5]} s={[0.6, 2.0, 1.6]} c="#9aa3ab" />
        </group>
      )}
      {jenis === 'klinik' && (
        <group>
          <Box p={[-1.6, 0.75, -1.6]} s={[2.0, 0.06, 1.0]} c="#f4f4f4" />
          <Box p={[-1.6, 0.37, -1.6]} s={[1.9, 0.74, 0.9]} c="#c9d3d8" />
          <Box p={[-1.9, 1.05, -1.9]} s={[0.55, 0.4, 0.04]} c="#1b1f24" e="#9fe7ff" ei={0.3} />
          <Box p={[3.0, 0.65, -1.6]} s={[2.2, 0.15, 0.9]} c="#e8eef1" />
          <Box p={[3.0, 0.3, -1.6]} s={[2.0, 0.6, 0.8]} c="#9fb3bf" />
          <Box p={[3.0, 0.8, -1.6]} s={[0.6, 0.15, 0.8]} c="#fff" />
          <Box p={[1.6, 1.4, -0.6]} s={[0.04, 2.6, 2.4]} c="#b7e0d8" shadow={false} />
          <mesh position={[-3.8, 1.9, -2.9]}><circleGeometry args={[0.35, 24]} /><Mat c="#ffffff" /></mesh>
          <Box p={[-3.8, 1.9, -2.88]} s={[0.4, 0.1, 0.02]} c="#d0202a" shadow={false} />
          <Box p={[-3.8, 1.9, -2.87]} s={[0.1, 0.4, 0.02]} c="#d0202a" shadow={false} />
        </group>
      )}
      <pointLight position={[0, 2.9, 0.5]} intensity={malam ? 9 : 6} distance={12} color="#fff4e0" />
    </group>
  );
};

// an umbrella held over a walker's head (local: the handle at the origin, the canopy ~0.9 m above)
export const Payung: React.FC<{c?: string}> = ({c = '#1f6fb5'}) => (
  <group>
    <mesh position={[0, 0.45, 0]}><cylinderGeometry args={[0.015, 0.015, 0.9, 6]} /><Mat c="#333" /></mesh>
    <mesh position={[0, 0.95, 0]}><coneGeometry args={[0.75, 0.3, 12, 1, true]} /><meshStandardMaterial color={c} side={2} roughness={0.6} /></mesh>
  </group>
);
