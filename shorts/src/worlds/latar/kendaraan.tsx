import {Box, Mat, V3} from '../../kit3d/core';
import {PROPS} from '../../kit3d/props';
import type {Latar} from './types';

// Inside a moving vehicle seen from its open passenger side (ambulance, bus, truck or taxi driver, paramedic in the
// back): you sit at the wheel on the right (Indonesian right-hand drive), dashboard and road ahead (+Z) through the
// windscreen, a stretcher and a bench in the back compartment behind you, a light bar on the roof. The road, its
// lane marks, the roadside buildings and the traffic ahead all move, so every shot reads as driving.

const WHEEL: V3 = [-0.45, 1.05, 0.62];  // the steering wheel you hold
const SPEED = 0.35;                     // metres per frame the world slides past

const wrap = (z: number, span: number) => ((z % span) + span) % span;

const Scenery: React.FC<{frame: number; night: boolean}> = ({frame, night}) => {
  const Car = PROPS.mobil;
  const flash = Math.floor(frame / 7) % 2;
  const go = frame * SPEED;
  return (
    <group>
      {/* the road with lane marks rushing past, roadside blocks on both sides */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[300, 300]} /><Mat c="#4a4d52" r={0.9} /></mesh>
      {Array.from({length: 14}, (_, k) => <Box key={`d${k}`} p={[1.9, 0.01, wrap(k * 6 - go, 84) - 24]} s={[0.15, 0.01, 2.6]} c="#f2f2ef" shadow={false} />)}
      {Array.from({length: 16}, (_, k) => (
        <Box key={`b${k}`} p={[k % 2 ? 9 : -8, 2 + (k % 3), wrap(k * 7 - go, 112) - 30]} s={[4, 4 + (k % 3) * 2, 5]}
          c={['#b5835a', '#8fa3b0', '#c9b79c', '#7a8f6d'][k % 4]} e={night ? '#ffd8a0' : undefined} ei={night ? 0.15 : 0} />
      ))}
      {/* traffic ahead, slowly pulling away */}
      <group position={[1.9, 0, 9 + wrap(frame * 0.02, 6)]} rotation={[0, Math.PI / 2, 0]}><Car frame={frame} /></group>
      <group position={[-1.6, 0, 15 + wrap(frame * 0.04, 8)]} rotation={[0, Math.PI / 2, 0]}><Car frame={frame} /></group>
      {/* the vehicle body: floor, roof, the driver's-side wall (the passenger side stays open for the camera) */}
      <group position={[0, 0.35, 0]}>
        <Box p={[0, 0, -1.0]} s={[2.0, 0.12, 4.6]} c="#f2f2ef" />
        <Box p={[0, 2.05, -1.0]} s={[2.0, 0.1, 4.6]} c="#f2f2ef" />
        <Box p={[-1.0, 1.0, -1.0]} s={[0.08, 2.0, 4.6]} c="#f2f2ef" />
        <Box p={[-1.03, 1.35, 0.2]} s={[0.02, 0.6, 1.1]} c="#1c2a3a" m={0.3} r={0.2} />
        {/* orange stripe and the roof light bar */}
        <Box p={[-1.05, 0.7, -1.0]} s={[0.02, 0.2, 4.6]} c="#ff6a00" shadow={false} />
        {[-0.45, 0.45].map((x, i) => (
          <mesh key={x} position={[x, 2.18, 1.0]}><boxGeometry args={[0.6, 0.14, 0.25]} /><Mat c="#300" e={i ? '#2050ff' : '#ff2020'} ei={(flash ^ i) ? 5 : 0.3} /></mesh>
        ))}
        {/* windscreen pillars, dashboard with glowing gauges, the wheel */}
        {[-0.98, 0.98].map((x) => <Box key={x} p={[x, 1.45, 1.25]} s={[0.08, 1.2, 0.08]} c="#e2e6ea" rot={[-0.35, 0, 0]} />)}
        <Box p={[0, 0.55, 1.0]} s={[2.0, 0.7, 0.5]} c="#2b2d31" />
        {[-0.6, -0.3].map((x, i) => (
          <mesh key={x} position={[x, 0.82, 0.76]} rotation={[Math.PI / 2 - 0.5, 0, 0]}><cylinderGeometry args={[0.09, 0.09, 0.02, 16]} /><Mat c="#06101c" e={i ? '#20c060' : '#ffb020'} ei={1.2} /></mesh>
        ))}
        <mesh position={[WHEEL[0], WHEEL[1] - 0.35, WHEEL[2]]} rotation={[Math.PI / 2 - 0.45, 0, frame * 0.004]}><torusGeometry args={[0.2, 0.03, 8, 24]} /><Mat c="#1b1b1b" /></mesh>
        {/* driver's seat */}
        <Box p={[-0.45, 0.2, -0.05]} s={[0.55, 0.25, 0.55]} c="#33363b" />
        <Box p={[-0.45, 0.65, -0.33]} s={[0.55, 0.75, 0.12]} c="#33363b" />
        {/* partition to the back compartment, the stretcher and the bench */}
        <Box p={[0.35, 0.25, -0.6]} s={[1.3, 0.5, 0.06]} c="#e9ecef" />
        <Box p={[0.3, 0.25, -2.0]} s={[0.65, 0.12, 1.9]} c="#c9ced4" m={0.4} />
        <Box p={[0.3, 0.33, -2.0]} s={[0.6, 0.06, 1.85]} c="#1d6fb8" />
        <Box p={[-0.65, 0.12, -2.0]} s={[0.4, 0.4, 1.8]} c="#d9534f" />
        <Box p={[-0.95, 1.4, -2.2]} s={[0.05, 0.4, 0.7]} c="#06101c" e="#20c060" ei={0.8} />
        <pointLight position={[0, 1.8, -1.6]} intensity={night ? 6 : 3} distance={5} color="#eef6ff" />
      </group>
    </group>
  );
};

export const kendaraan: Latar = {
  Scenery,
  hero: {p: [-0.45, 0.24, 0.05], ry: 0, pose: 'menyetir', eye: 1.22},
  work: WHEEL,
  wide: {cam: [2.4, 1.85, 3.2], at: [-0.3, 1.1, -0.9]},  // from the front corner: you behind the wheel and the back
  // a driver looks at the road, not at the wheel in his hands; over the shoulder sees the road through the windscreen
  cams: {
    pov: {cam: [-0.45, 1.5, 0.35], at: [-0.3, 1.2, 9]},
    bahu: {cam: [0.15, 1.85, -0.7], at: [-0.4, 1.05, 3]},
    detail: {cam: [0.35, 1.4, 0.0], at: [-0.45, 1.0, 0.75]},  // the wheel and gauges from the passenger seat
  },
  anchors: {
    tandu: {p: [0.3, 0.72, -2.0]},
    bangku: {p: [-0.6, 0.55, -2.0], ry: Math.PI / 2},
    jalan_depan: {p: [-1.6, 0, 7.5], ry: Math.PI / 2},
  },
  efek: 'alarm',
  signature: 'kotak',
};
