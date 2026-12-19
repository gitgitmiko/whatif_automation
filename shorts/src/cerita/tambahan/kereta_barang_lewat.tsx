import {Box, V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {GW, Gang, Percik, RAIL_TOP, UZ, Z0, mixV} from './gang_cor';
import {AIR} from './gang_banjir';

// A long heavy freight train crawling south on track 1 past the gang in the downpour (gang_cor's set). beat 1: its
// headlight boring through the curtain of rain far up the line (from the gang's south end, along the rails); 2: the
// heavy wagons grinding past very close (in the gang at chest height), water flung off the wheels; 3: right down at the
// stone's edge under the passing wheels: the sleepers and the stones round them do not move at all.

const LOCO = 15.5, WAG = 13, GAP = 0.8, R = 0.46, AXLE = RAIL_TOP + R;
export const panjangBarang = (n: number) => LOCO + n * (WAG + GAP);

const Roda: React.FC<{z: number; spin: number}> = ({z, spin}) => (
  <group position={[0, AXLE, z]} rotation={[spin, 0, 0]}>
    <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.07, 0.07, 1.75, 8]} /><meshStandardMaterial color="#4a4d52" metalness={0.6} roughness={0.5} /></mesh>
    {[0.75, -0.75].map((x) => (
      <group key={x} position={[x, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[R, R, 0.13, 22]} /><meshStandardMaterial color="#8a8f96" metalness={0.5} roughness={0.35} /></mesh>
        {/* spokes so the turning shows */}
        <Box p={[Math.sign(x) * 0.07, 0, 0]} s={[0.02, 0.7, 0.1]} c="#2d3035" shadow={false} />
      </group>
    ))}
  </group>
);
// two-axle bogies at local z a and b of a unit
const Bogies: React.FC<{zs: number[]; spin: number}> = ({zs, spin}) => (
  <>
    {zs.map((z) => (
      <group key={z}>
        <Roda z={z - 0.95} spin={spin} /><Roda z={z + 0.95} spin={spin} />
        {[0.95, -0.95].map((x) => <Box key={x} p={[x, AXLE, z]} s={[0.14, 0.34, 2.9]} c="#24262a" m={0.4} />)}
        <Box p={[0, AXLE + 0.28, z]} s={[2.2, 0.2, 0.6]} c="#24262a" m={0.4} />
      </group>
    ))}
  </>
);

// the locomotive: nose at local z 0, its body running back to +LOCO
const Lok: React.FC<{spin: number}> = ({spin}) => (
  <group>
    <Bogies zs={[3.2, LOCO - 3.2]} spin={spin} />
    <Box p={[0, 1.45, LOCO / 2]} s={[2.9, 0.32, LOCO - 0.2]} c="#1e2024" m={0.3} />
    {/* short nose, the cab, the long hood */}
    <Box p={[0, 2.25, 0.55]} s={[2.5, 1.3, 1.1]} c="#1d4f91" r={0.5} m={0.2} />
    <Box p={[0, 2.75, 2.1]} s={[2.9, 2.3, 2.0]} c="#1d4f91" r={0.5} m={0.2} />
    <Box p={[0, 3.98, 2.1]} s={[3.0, 0.16, 2.2]} c="#e8e8e8" r={0.5} />
    <Box p={[0, 2.85, 9.1]} s={[2.3, 2.5, 12.0]} c="#1d4f91" r={0.5} m={0.2} />
    {/* the orange band and yellow chevrons on the nose, windows */}
    <Box p={[0, 2.1, LOCO / 2 + 0.5]} s={[2.94, 0.28, LOCO - 1.4]} c="#f07b1f" r={0.5} shadow={false} />
    {[-0.6, 0, 0.6].map((x) => <Box key={x} p={[x, 2.25, -0.02]} s={[0.5, 0.18, 0.03]} rot={[0, 0, 0.5]} c="#f2c214" shadow={false} />)}
    {[-0.65, 0.65].map((x) => <Box key={x} p={[x, 3.3, 1.08]} s={[0.95, 0.75, 0.03]} c="#16202b" m={0.4} r={0.1} shadow={false} />)}
    {[1.46, -1.46].map((x) => <Box key={x} p={[x, 3.3, 2.2]} s={[0.03, 0.7, 1.2]} c="#16202b" m={0.4} r={0.1} shadow={false} />)}
    {/* head and ditch lights, lit */}
    {[-0.45, 0.45].map((x) => <Box key={x} p={[x, 3.75, 1.07]} s={[0.26, 0.18, 0.04]} c="#fff" e="#fff6d0" ei={6} shadow={false} />)}
    {[-1.0, 1.0].map((x) => <Box key={x} p={[x, 1.75, -0.02]} s={[0.2, 0.15, 0.04]} c="#fff" e="#fff6d0" ei={5} shadow={false} />)}
    {/* a radiator grille, a horn on the cab roof */}
    {Array.from({length: 8}, (_, k) => <Box key={k} p={[1.16, 3.4, 12.5 + k * 0.3]} s={[0.02, 0.6, 0.12]} c="#14385f" shadow={false} />)}
    <Box p={[0.4, 4.15, 2.0]} s={[0.12, 0.12, 0.5]} c="#888" m={0.7} />
  </group>
);
// a covered goods van (k even) or an open hopper heaped with something (k odd), local z 0-WAG
const Gerbong: React.FC<{k: number; spin: number}> = ({k, spin}) => {
  const c = ['#b0582f', '#9a7a40', '#4f7f6a', '#a8452f'][k % 4];
  return (
    <group>
      <Bogies zs={[2.2, WAG - 2.2]} spin={spin} />
      <Box p={[0, 1.45, WAG / 2]} s={[2.8, 0.3, WAG]} c="#1e2024" m={0.3} />
      {k % 2 === 0 ? (
        <>
          <Box p={[0, 2.85, WAG / 2]} s={[2.9, 2.5, WAG - 0.2]} c={c} r={0.7} m={0.15} />
          <Box p={[0, 4.15, WAG / 2]} s={[2.6, 0.14, WAG - 0.3]} c="#4a4d52" r={0.6} />
          {Array.from({length: 12}, (_, j) => [1.47, -1.47].map((x) => <Box key={`${j}${x}`} p={[x, 2.85, 0.6 + j * 1.07]} s={[0.04, 2.45, 0.08]} c="#3a2a22" shadow={false} />))}
          {[1.5, -1.5].map((x) => <Box key={x} p={[x, 2.7, WAG / 2]} s={[0.04, 2.1, 2.4]} c="#4a2a1e" r={0.8} shadow={false} />)}
          <Box p={[1.51, 3.4, WAG / 2 - 3]} s={[0.02, 0.35, 1.6]} c="#e8e8e8" shadow={false} />
        </>
      ) : (
        <>
          <Box p={[0, 2.5, WAG / 2]} s={[2.9, 1.8, WAG - 0.4]} c="#585d63" m={0.3} r={0.6} />
          <mesh position={[0, 3.35, WAG / 2]} scale={[1.35, 0.4, WAG / 2 - 0.4]}><sphereGeometry args={[1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#262422" roughness={1} /></mesh>
          {Array.from({length: 7}, (_, j) => [1.47, -1.47].map((x) => <Box key={`${j}${x}`} p={[x, 2.5, 0.9 + j * 1.9]} s={[0.05, 1.8, 0.1]} c="#3e4247" shadow={false} />))}
        </>
      )}
    </group>
  );
};

// the whole train on track 1, its nose at world z `nose` heading south (-z); n wagons
export const KeretaBarang: React.FC<{nose: number; n?: number; jarak?: [number, number]}> = ({nose, n = 14, jarak}) => {
  const spin = -nose / R;
  const units = [{z: 0, lok: true}, ...Array.from({length: n}, (_, k) => ({z: LOCO + GAP + k * (WAG + GAP), lok: false}))];
  return (
    <group position={[0, 0, nose]}>
      {units.map((u, k) => {
        const z = nose + u.z;
        if (jarak && (z + WAG < jarak[0] || z > jarak[1])) return null;
        return <group key={k} position={[0, 0, u.z]}>{u.lok ? <Lok spin={spin} /> : <Gerbong k={k} spin={spin} />}</group>;
      })}
    </group>
  );
};

// water flung off the east wheels of the units near z1-z2 (world), the train's nose at `nose`
const Cipratan: React.FC<{nose: number; z1: number; z2: number; tl: number; n?: number}> = ({nose, z1, z2, tl, n = 14}) => {
  const wheels: number[] = [];
  for (let k = 0; k < n; k++) {
    const b = nose + LOCO + GAP + k * (WAG + GAP);
    for (const zb of [2.2, WAG - 2.2]) for (const a of [-0.95, 0.95]) if (b + zb + a > z1 && b + zb + a < z2) wheels.push(b + zb + a);
  }
  return (
    <group>
      {wheels.flatMap((wz, w) => Array.from({length: 6}, (_, i) => {
        const ph = (tl * 2.2 + rand(i + w * 7)) % 1, sp = 0.6 + rand(i + 3) * 0.6;
        const p: V3 = [0.85 + ph * 0.9 * sp, AXLE - 0.35 + ph * 1.2 * sp - 2.4 * ph * ph, wz - 0.2 - ph * 0.4];
        return (
          <mesh key={`${w}${i}`} position={p} scale={[0.018, 0.028, 0.018]}><sphereGeometry args={[1, 6, 4]} />
            <meshBasicMaterial color="#dfe8f0" transparent opacity={0.75 * (1 - ph)} depthWrite={false} /></mesh>
        );
      }))}
    </group>
  );
};

export const kereta_barang_lewat = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1;
  const gang = <Gang tl={tl} cor={1} papan={null} basah air={AIR} />;
  if (beat === 2) {
    // the wagons crawling past, 2.5 m/s, a metre and a half from the gang's edge
    const nose = UZ - 34 - 2.5 * tl;
    return {
      cam: mixV([GW + 0.9, 1.4, UZ - 2.2], [GW + 0.85, 1.38, UZ - 1.8], u), at: [0.7, 1.6, UZ + 3.2], fov: 50, palang: 1, shake: 0.006,
      benda: (
        <group>
          {gang}
          <pointLight position={[GW + 0.6, 2.2, UZ]} intensity={8} distance={8} color="#dfe8f2" />
          <KeretaBarang nose={nose} jarak={[UZ - 25, UZ + 80]} />
          <Cipratan nose={nose} z1={UZ - 6} z2={UZ + 12} tl={tl} />
          <Percik tl={tl} x1={1.6} x2={3.3} z1={UZ - 3} z2={UZ + 6} y={() => 0.3} n={60} />
        </group>
      ),
    };
  }
  if (beat === 3) {
    // low at the stone's edge, under the wheels going by; the sleepers and stones stay put
    const nose = UZ - 40 - 2.5 * tl;
    return {
      cam: mixV([2.5, 0.6, UZ - 1.3], [2.45, 0.58, UZ - 1.0], u), at: [0.7, 0.62, UZ + 0.5], fov: 42, palang: 1, shake: 0.003,
      benda: (
        <group>
          {gang}
          <pointLight position={[2.2, 1.0, UZ - 0.6]} intensity={5} distance={6} color="#dfe8f2" />
          <KeretaBarang nose={nose} jarak={[UZ - 15, UZ + 30]} />
          <Cipratan nose={nose} z1={UZ - 3} z2={UZ + 5} tl={tl} />
        </group>
      ),
    };
  }
  // beat 1: the headlight far up the line through the rain, the train coming on slowly
  const nose = 82 - 4 * tl;
  return {
    cam: mixV([3.0, 1.3, Z0 + 2], [2.95, 1.3, Z0 + 3.2], u), at: [0.3, 2.3, 100], fov: 32, palang: 1,
    lampu: [0, 3.75, nose - 0.4],
    benda: (
      <group>
        {gang}
        <KeretaBarang nose={nose} n={6} />
        {/* the headlights' glare in the rain, facing the camera */}
        {[-0.45, 0.45].map((x) => (
          <mesh key={x} position={[x, 3.75, nose + 1.0]}>
            <circleGeometry args={[0.9 + 0.08 * Math.sin(tl * 20 + x), 20]} /><meshBasicMaterial color="#fff4cc" transparent opacity={0.55} depthWrite={false} fog={false} toneMapped={false} side={2} />
          </mesh>
        ))}
        <mesh position={[0, 3.75, nose + 1.05]}><circleGeometry args={[2.6, 24]} /><meshBasicMaterial color="#fff0c0" transparent opacity={0.18} depthWrite={false} fog={false} side={2} /></mesh>
        <mesh position={[0, 3.2, nose - 12]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[3, 24, 20, 1, true]} /><meshBasicMaterial color="#fff2c8" transparent opacity={0.1} depthWrite={false} side={2} fog={false} />
        </mesh>
      </group>
    ),
  };
};
