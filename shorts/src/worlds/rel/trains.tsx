import {Box, Mat, V3, rand} from '../../kit3d/core';

// The trains of the railway world, all running along +X on the track at z = 0 with their nose at x = front.
// Each type is data (SPEC) plus a lead unit drawn by its nose kind; coaches share one parametric body.

export const RAIL_Z = 0.75, RAIL_Y = 0.42, WHEEL_R = 0.46, GAP = 0.8;

export type Nose = 'flat' | 'bullet' | 'loco' | 'steam';
export type Spec = {
  label: string; cars: number; carL: number; body: string; band: string; band2?: string; roof: string;
  electric: boolean; nose: Nose; speed: number;  // speed: metres per second when cruising
  loco?: {body: string; band: string; len: number};
  wagons?: boolean;  // freight: boxcars, tankers and container flats instead of coaches
};

export const SPEC: Record<string, Spec> = {
  krl: {label: 'KRL commuter', cars: 6, carL: 20, body: '#f2f2ef', band: '#d4202a', roof: '#b8bcc2', electric: true, nose: 'flat', speed: 22},
  mrt: {label: 'MRT/LRT', cars: 6, carL: 20, body: '#d5dbe2', band: '#1d4e89', band2: '#4fb3e8', roof: '#9aa3ad', electric: true, nose: 'flat', speed: 24},
  jarak_jauh: {label: 'kereta jarak jauh', cars: 6, carL: 22, body: '#dde1e6', band: '#1f4e9c', band2: '#f08a24', roof: '#9aa3ad',
    electric: false, nose: 'loco', speed: 26, loco: {body: '#e86a1c', band: '#1f4e9c', len: 17}},
  cepat: {label: 'kereta cepat', cars: 8, carL: 25, body: '#f4f6f8', band: '#c1121f', band2: '#9aa3ad', roof: '#dfe3e8', electric: true, nose: 'bullet', speed: 70},
  barang: {label: 'kereta barang', cars: 10, carL: 15, body: '#8b5a3c', band: '#5a3a26', roof: '#6d4c3a', electric: false, nose: 'loco', speed: 16,
    loco: {body: '#f2c214', band: '#1f4e9c', len: 17}, wagons: true},
  uap: {label: 'kereta uap', cars: 4, carL: 15, body: '#7a4a2a', band: '#c9a227', roof: '#3b2a1e', electric: false, nose: 'steam', speed: 12},
};
export const spec = (type?: string) => SPEC[type ?? ''] ?? SPEC.krl;

// Length of the lead unit and where coach i sits (centre x), so shots can frame any car of any train.
export const leadLen = (s: Spec) => (s.nose === 'steam' ? 18 : s.loco ? s.loco.len : s.nose === 'bullet' ? s.carL + 4 : s.carL);
export const carX = (s: Spec, front: number, i: number) =>
  i === 0 ? front - leadLen(s) / 2 : front - leadLen(s) - GAP - s.carL / 2 - (i - 1) * (s.carL + GAP);
export const tailX = (s: Spec, front: number) => carX(s, front, s.cars) - s.carL / 2;

const Wheelset: React.FC<{x: number; spin: number}> = ({x, spin}) => (
  <>
    {[-1.1, 1.1].map((a) => [-RAIL_Z, RAIL_Z].map((z) => (
      <group key={`${a}${z}`} position={[x + a, RAIL_Y + WHEEL_R - 0.05, z]} rotation={[0, 0, -spin]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[WHEEL_R, WHEEL_R, 0.16, 18]} /><Mat c="#8d929a" m={0.8} r={0.35} /></mesh>
        <Box p={[0, WHEEL_R * 0.55, z > 0 ? 0.09 : -0.09]} s={[0.12, 0.3, 0.02]} c="#d8d8d8" shadow={false} />
      </group>
    )))}
    <Box p={[x, 1.25, 0]} s={[3.2, 0.22, 2.0]} c="#2a2c30" m={0.4} />
  </>
);

const Pantograph: React.FC<{x: number; top: number; frame: number}> = ({x, top, frame}) => {
  const arc = rand(Math.floor(frame / 3)) > 0.93;
  return (
    <group position={[x, top, 0]}>
      <Box p={[0, 0.08, 0]} s={[1.6, 0.12, 1.4]} c="#3a3d42" />
      <Box p={[-0.35, 0.75, 0]} s={[0.08, 1.4, 0.08]} c="#555" rot={[0, 0, 0.5]} />
      <Box p={[0.35, 0.75, 0]} s={[0.08, 1.4, 0.08]} c="#555" rot={[0, 0, -0.5]} />
      <Box p={[0, 1.38, 0]} s={[0.12, 0.06, 1.7]} c="#222" />
      {arc && <mesh position={[0, 1.45, 0]}><sphereGeometry args={[0.12, 8, 6]} /><meshBasicMaterial color="#bfe8ff" toneMapped={false} /></mesh>}
    </group>
  );
};

// A passenger coach body (also the KRL/MRT/bullet trailing cars): body, bands, window strip, doors, roof, bogies.
export const Coach: React.FC<{s: Spec; x: number; spin: number; lit: boolean; pan: boolean; frame: number; roll: number}> = ({s, x, spin, lit, pan, frame, roll}) => {
  const L = s.carL, H = s.nose === 'bullet' ? 3.2 : 3.4, top = 1.3 + H;
  return (
    <group position={[x, 0, 0]}>
      <group rotation={[roll, 0, 0]} position={[0, 0, 0]}>
        <Box p={[0, 1.3 + H / 2, 0]} s={[L, H, 3.0]} c={s.body} m={0.2} r={0.35} />
        <Box p={[0, top + 0.1, 0]} s={[L - 0.4, 0.2, 2.6]} c={s.roof} m={0.5} />
        <Box p={[0, 2.15, 0]} s={[L + 0.02, 0.34, 3.04]} c={s.band} r={0.4} />
        {s.band2 && <Box p={[0, 1.9, 0]} s={[L + 0.02, 0.14, 3.04]} c={s.band2} r={0.4} />}
        <Box p={[0, 3.55, 0]} s={[L - 1.2, 0.95, 3.04]} c="#152030" e="#ffd88a" ei={lit ? 0.6 : 0.05} r={0.1} />
        {s.nose !== 'bullet' && s.nose !== 'steam' && [-L * 0.3, 0, L * 0.3].map((d) => <Box key={d} p={[d, 2.95, 0]} s={[1.3, 2.4, 3.06]} c="#9aa2ad" m={0.4} r={0.3} />)}
        {pan && s.electric && <Pantograph x={0} top={top + 0.2} frame={frame} />}
      </group>
      <Box p={[0, 1.15, 0]} s={[L - 2, 0.5, 2.4]} c="#3a3d42" />
      <Wheelset x={L / 2 - 3.2} spin={spin} />
      <Wheelset x={-(L / 2 - 3.2)} spin={spin} />
    </group>
  );
};

// Freight wagons, cycling boxcar, tanker, container flat.
const Wagon: React.FC<{s: Spec; x: number; i: number; spin: number}> = ({s, x, i, spin}) => {
  const L = s.carL, kind = i % 3;
  const box = ['#8b5a3c', '#2a6f97', '#c1121f', '#2d6a4f', '#e9c46a'][i % 5];
  return (
    <group position={[x, 0, 0]}>
      <Box p={[0, 1.55, 0]} s={[L, 0.3, 2.8]} c="#2a2c30" m={0.4} />
      {kind === 0 && <Box p={[0, 3.1, 0]} s={[L - 0.3, 2.8, 2.9]} c={s.body} r={0.8} />}
      {kind === 1 && <mesh position={[0, 3.0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[1.3, 1.3, L - 0.6, 18]} /><Mat c="#b8bcc2" m={0.6} r={0.4} /></mesh>}
      {kind === 2 && <Box p={[0, 2.95, 0]} s={[L - 1, 2.6, 2.5]} c={box} r={0.7} />}
      <Box p={[0, 1.15, 0]} s={[L - 2, 0.5, 2.4]} c="#3a3d42" />
      <Wheelset x={L / 2 - 2.6} spin={spin} />
      <Wheelset x={-(L / 2 - 2.6)} spin={spin} />
    </group>
  );
};

const Headlights: React.FC<{x: number; y: number; lit: boolean}> = ({x, y, lit}) => (
  <>
    {[-1.0, 1.0].map((z) => (
      <mesh key={z} position={[x, y, z]}><sphereGeometry args={[0.2, 14, 12]} /><Mat c="#fff" e="#fff6d0" ei={8} /></mesh>
    ))}
    <pointLight position={[x + 3, y, 0]} intensity={lit ? 240 : 60} distance={45} color="#fff2c8" />
  </>
);

// Lead units, nose at local x = 0, body extending to -len.
export const Lead: React.FC<{s: Spec; front: number; spin: number; lit: boolean; frame: number; roll: number}> = ({s, front, spin, lit, frame, roll}) => {
  if (s.nose === 'flat') {
    return (
      <group>
        <Coach s={s} x={front - s.carL / 2} spin={spin} lit={lit} pan={false} frame={frame} roll={roll} />
        <group position={[front, 0, 0]} rotation={[roll, 0, 0]}>
          <Box p={[0.15, 3.0, 0]} s={[0.3, 3.4, 3.0]} c={s.band} r={0.4} />
          <Box p={[0.32, 3.7, 0]} s={[0.05, 1.1, 2.5]} c="#0e1622" r={0.05} m={0.3} />
          <Box p={[0.32, 2.1, 0]} s={[0.05, 0.4, 3.0]} c={s.body} />
          <Headlights x={0.36} y={2.55} lit={lit} />
        </group>
      </group>
    );
  }
  if (s.nose === 'bullet') {
    const L = s.carL;
    return (
      <group>
        <Coach s={s} x={front - L / 2 - 4} spin={spin} lit={lit} pan={false} frame={frame} roll={roll} />
        {/* the long tapering nose: a stretched half-sphere, cockpit glass on top */}
        <group position={[front - 4, 2.9, 0]} rotation={[roll, 0, 0]}>
          <mesh scale={[4.2, 1.6, 1.5]} castShadow><sphereGeometry args={[1, 24, 16, 0, Math.PI]} /><Mat c={s.body} m={0.2} r={0.25} /></mesh>
          <mesh position={[1.2, 0.7, 0]} scale={[1.6, 0.55, 0.9]}><sphereGeometry args={[1, 18, 12, 0, Math.PI]} /><Mat c="#0e1622" m={0.4} r={0.1} /></mesh>
          <Box p={[0.2, -0.75, 0]} s={[7.5, 0.3, 3.04]} c={s.band} rot={[0, 0, -0.08]} />
        </group>
        <Headlights x={front - 0.3} y={2.4} lit={lit} />
      </group>
    );
  }
  if (s.nose === 'steam') {
    // boiler, smokebox and chimney, cab at the back, tender behind; smoke puffs drift back from the chimney
    return (
      <group position={[front, 0, 0]}>
        <mesh position={[-5, 2.6, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[1.25, 1.25, 9, 20]} /><Mat c="#1b1b1b" m={0.5} r={0.4} /></mesh>
        <mesh position={[-1.2, 4.3, 0]}><cylinderGeometry args={[0.35, 0.45, 1.6, 14]} /><Mat c="#111" m={0.4} /></mesh>
        {Array.from({length: 7}, (_, i) => {
          const a = ((frame * 0.03 + i / 7) % 1);
          return <mesh key={i} position={[-1.2 - a * 14, 5 + a * 4, Math.sin(i * 2.1) * a]}><sphereGeometry args={[0.6 + a * 1.8, 10, 8]} />
            <meshStandardMaterial color="#d0d0d0" transparent opacity={0.7 * (1 - a)} depthWrite={false} /></mesh>;
        })}
        <Box p={[-11, 3.0, 0]} s={[3.5, 3.8, 3.0]} c="#2a1d14" />
        <Box p={[-11, 3.5, 0]} s={[3.52, 1.0, 2.2]} c="#0e1622" e="#ffb060" ei={lit ? 0.6 : 0.1} />
        <Box p={[-15.5, 2.5, 0]} s={[5, 2.6, 2.9]} c="#1b1b1b" />
        <Box p={[0.1, 1.2, 0]} s={[0.6, 0.8, 2.6]} c="#c1121f" />
        {[-2.5, -5, -7.5].map((x) => [-RAIL_Z, RAIL_Z].map((z) => (
          <group key={`${x}${z}`} position={[x, 1.0, z]} rotation={[0, 0, -spin]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.95, 0.95, 0.16, 20]} /><Mat c="#c1121f" m={0.4} /></mesh>
          </group>
        )))}
        <Box p={[-5, 1.0, 0.95]} s={[5.5, 0.12, 0.08]} c="#9aa3ab" m={0.8} rot={[0, 0, Math.sin(spin) * 0.08]} />
        <Headlights x={0.2} y={3.6} lit={lit} />
      </group>
    );
  }
  // locomotive: a hooded diesel box with a cab at the front
  const l = s.loco!;
  return (
    <group position={[front, 0, 0]}>
      <group rotation={[roll, 0, 0]}>
        <Box p={[-l.len / 2, 3.0, 0]} s={[l.len, 3.4, 3.0]} c={l.body} r={0.5} />
        <Box p={[-l.len / 2, 2.0, 0]} s={[l.len + 0.02, 0.5, 3.04]} c={l.band} />
        <Box p={[-1.5, 3.8, 0]} s={[2.9, 1.0, 3.04]} c="#0e1622" r={0.1} />
        <Box p={[0.05, 3.8, 0]} s={[0.05, 1.0, 2.6]} c="#0e1622" />
        {[-6, -9, -12].map((x) => <Box key={x} p={[x, 4.8, 0]} s={[1.6, 0.25, 1.6]} c="#3a3d42" />)}
      </group>
      <Box p={[-l.len / 2, 1.15, 0]} s={[l.len - 2, 0.5, 2.4]} c="#3a3d42" />
      <Wheelset x={-3.2} spin={spin} />
      <Wheelset x={-l.len + 3.2} spin={spin} />
      <Headlights x={0.1} y={2.6} lit={lit} />
    </group>
  );
};

export const Train: React.FC<{type?: string; front: number; lit: boolean; frame: number; roll?: number}> = ({type, front, lit, frame, roll = 0}) => {
  const s = spec(type);
  const spin = front / WHEEL_R;
  return (
    <group>
      <Lead s={s} front={front} spin={spin} lit={lit} frame={frame} roll={roll} />
      {Array.from({length: s.cars}, (_, k) => {
        const i = k + 1, x = carX(s, front, i), r = roll * Math.cos(i * 0.9);
        return s.wagons ? <Wagon key={i} s={s} x={x} i={i} spin={spin} />
          : <Coach key={i} s={s} x={x} spin={spin} lit={lit} pan={i % 3 === 1} frame={frame} roll={r} />;
      })}
    </group>
  );
};

// Spark points for the braking shot: the lead unit's wheels.
export const sparkAt = (type: string | undefined, front: number): V3 => {
  const s = spec(type);
  return [front - (s.nose === 'flat' ? 3.2 : s.nose === 'bullet' ? 7 : 3.2), RAIL_Y + 0.05, 0];
};
