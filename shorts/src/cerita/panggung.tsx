import {useMemo} from 'react';
import * as THREE from 'three';
import {Box, V3, rand} from '../kit3d/core';
import {KABIN, RODA} from './shots';

// ------------------------------------------------------------------ the wheel on a wet rail, close up (at RODA)
// The rail runs along z (the train moves towards -z). berputar: the wheel spins fast while the rail barely moves,
// water flicked off the tread; terkunci: the wheel does not turn but the rail streams past under it (the train
// slides), a sheet of spray out of the contact; pasir: the wheel rolls slowly and a jet of sand from the nozzle
// ahead of it goes into the nip.
const R = 0.46, TOP = 0.5;
const wheelGeo = (() => {
  const p: [number, number][] = [[0, -0.07], [0.12, -0.07], [0.14, -0.03], [R - 0.06, -0.03], [R - 0.02, -0.07], [R, -0.07],
    [R, 0.05], [R + 0.05, 0.07], [R + 0.05, 0.09], [R - 0.06, 0.09], [0.14, 0.04], [0.12, 0.08], [0, 0.08]];
  return new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 64);
})();

export const Roda: React.FC<{mode: string; frame: number}> = ({mode, frame}) => {
  const t = frame / 30;
  const spin = mode === 'berputar' ? t * 28 : mode === 'pasir' ? t * 3 : 0;
  const slide = mode === 'terkunci' ? t * 9 : mode === 'pasir' ? t * 1.3 : t * 0.3;  // how far the rail has moved under the wheel
  const sleepers = useMemo(() => Array.from({length: 30}, (_, i) => i), []);
  const drops = useMemo(() => Array.from({length: 120}, (_, i) => [rand(i), rand(i + 0.4), rand(i + 0.8)] as V3), []);
  return (
    <group position={RODA}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#20262c" roughness={0.95} /></mesh>
      {/* ballast-dark ground, sleepers streaming past, the rail with a wet shine */}
      {sleepers.map((i) => {
        const z = ((i * 0.65 + slide) % 19.5) - 9.75;
        return <Box key={i} p={[0, 0.08, z]} s={[2.6, 0.16, 0.26]} c="#4a3a2c" r={0.8} />;
      })}
      <Box p={[0, TOP - 0.2, 0]} s={[0.16, 0.36, 20]} c="#5a5f66" m={0.7} r={0.4} />
      <Box p={[0, TOP - 0.035, 0]} s={[0.075, 0.07, 20]} c="#c9d1d9" m={0.95} r={0.12} />
      <mesh position={[0, TOP + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.09, 20]} />
        <meshStandardMaterial color="#6fb6ff" transparent opacity={0.45} roughness={0.05} metalness={0.3} /></mesh>
      {/* the wheel (flange on the inside, x > 0) on its axle, the bogie frame and spring above */}
      <group position={[-0.02, TOP + R, 0]} rotation={[spin, 0, 0]}>
        <mesh geometry={wheelGeo} rotation={[0, 0, -Math.PI / 2]} castShadow><meshStandardMaterial color="#3d4248" metalness={0.85} roughness={0.35} /></mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => <Box key={k} p={[-0.08, Math.cos(k) * 0.26, Math.sin(k) * 0.26]} s={[0.02, 0.05, 0.05]} c="#999" shadow={false} />)}
      </group>
      <Box p={[0.7, TOP + R, 0]} s={[1.4, 0.12, 0.12]} c="#2b2f35" m={0.8} r={0.3} />
      <Box p={[-0.15, TOP + R + 0.55, 0]} s={[0.22, 0.32, 2.4]} c="#7a2b24" m={0.4} r={0.5} />
      {/* the sandbox and its pipe down to a nozzle ahead of the wheel, aimed at the nip */}
      <Box p={[-0.1, TOP + R + 0.95, -1.05]} s={[0.5, 0.5, 0.5]} c="#c9a23a" m={0.2} r={0.6} />
      <Box p={[-0.05, TOP + 0.55, -0.92]} s={[0.06, 0.8, 0.06]} c="#2a2a2a" m={0.6} r={0.4} rot={[0.5, 0, 0]} />
      {drops.map(([a, b, c], i) => {
        if (mode === 'pasir') {
          // sand grains: from the nozzle (z -0.75) along a line into the nip (z -0.05 at rail top)
          const k = ((b + t * 1.6) % 1);
          return <mesh key={i} position={[(a - 0.5) * 0.06, TOP + 0.24 * (1 - k) + 0.01, -0.75 + 0.7 * k]}>
            <sphereGeometry args={[0.012, 4, 3]} /><meshStandardMaterial color="#d8b46a" roughness={1} /></mesh>;
        }
        // water: thrown back (+z) and up out of the contact, faster and higher when the wheel slides
        const k = ((b + t * (mode === 'terkunci' ? 2.4 : 1.8)) % 1), sp = mode === 'terkunci' ? 1.6 : 0.9;
        return <mesh key={i} position={[(a - 0.5) * 0.3, TOP + sp * 0.5 * k * (1.2 - k) + 0.02, 0.1 + k * sp * (0.6 + c)]}>
          <sphereGeometry args={[0.014, 4, 3]} /><meshBasicMaterial color="#cfe6ff" transparent opacity={0.7 * (1 - k)} /></mesh>;
      })}
      <pointLight position={[1.5, 2.2, 1.5]} intensity={18} distance={8} color="#dfe9ff" />
    </group>
  );
};

// ------------------------------------------------------------------ the driver's cab (at KABIN, facing -z)
// A simple cab around the seated driver: floor, back wall, side walls with windows onto the rain, the desk with lit
// gauges and the windscreen frame in front. The world outside shows through the windows.
export const Kabin: React.FC<{frame: number}> = ({frame}) => (
  <group position={KABIN}>
    <Box p={[0, 1.62, 0]} s={[2.9, 0.12, 3.2]} c="#3b3f46" r={0.8} />
    <Box p={[0, 2.9, 1.5]} s={[2.9, 2.6, 0.1]} c="#c7ccd2" r={0.7} />
    <Box p={[0, 4.15, 0]} s={[2.9, 0.1, 3.2]} c="#d9dde2" r={0.7} />
    {[1, -1].map((s) => (
      <group key={s}>
        <Box p={[s * 1.45, 2.1, 0]} s={[0.08, 1.0, 3.2]} c="#b5bbc2" r={0.7} />
        <Box p={[s * 1.45, 3.8, 0]} s={[0.08, 0.7, 3.2]} c="#b5bbc2" r={0.7} />
        <Box p={[s * 1.45, 3.0, 1.2]} s={[0.08, 0.9, 0.8]} c="#b5bbc2" r={0.7} />
      </group>
    ))}
    {/* the desk under the windscreen, gauges and a red brake lamp; the windscreen frame */}
    <Box p={[0, 2.35, -1.25]} s={[2.7, 0.55, 0.6]} c="#2b3139" r={0.6} />
    {[-0.9, -0.5, 0.3].map((x, i) => <mesh key={i} position={[x, 2.64, -1.05]} rotation={[-1.1, 0, 0]}>
      <circleGeometry args={[0.09, 20]} /><meshBasicMaterial color={i === 2 && frame % 20 < 10 ? '#ff4a3a' : '#9fe7ff'} /></mesh>)}
    <Box p={[0, 4.0, -1.55]} s={[2.9, 0.12, 0.12]} c="#1b1f24" />
    <Box p={[0, 2.62, -1.55]} s={[2.9, 0.1, 0.12]} c="#1b1f24" />
    <Box p={[0, 3.3, -1.55]} s={[0.08, 1.4, 0.1]} c="#1b1f24" />
    <Box p={[-0.35, 2.05, 0.45]} s={[0.6, 0.12, 0.6]} c="#30343a" r={0.8} />
    <Box p={[-0.35, 2.5, 0.75]} s={[0.6, 0.8, 0.12]} c="#30343a" r={0.8} />
    <pointLight position={[0, 3.6, 0]} intensity={10} distance={6} color="#fff2dc" />
  </group>
);
