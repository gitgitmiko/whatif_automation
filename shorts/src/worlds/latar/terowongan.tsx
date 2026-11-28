import {Box, Mat, V3, rand} from '../../kit3d/core';
import type {Latar} from './types';

// An underground tunnel (coal miner, MRT tunnel crew, sewer worker, lift-shaft or cave technician): rough rock walls
// held by timber frames every two metres, a small rail line with an ore cart behind you, flickering caged lamps, and
// a drill control box on a stand at your front right. The tunnel runs along Z; you face its open end (+Z).

const W = 2.1, H = 3.0;  // half width and height of the tunnel
const PANEL: V3 = [1.1, 1.22, 0.72];  // face of the drill control box you work on, on a stand at your front right

const Scenery: React.FC<{frame: number; night: boolean}> = ({frame}) => {
  const flick = (i: number) => (rand(Math.floor(frame / 4) + i * 13) > 0.12 ? 2.4 : 0.3);
  return (
    <group>
      {/* floor, rock walls and ceiling */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -10]} receiveShadow><planeGeometry args={[W * 2, 44]} /><Mat c="#3b332b" r={1} /></mesh>
      {[-1, 1].map((s) => <Box key={s} p={[s * (W + 0.2), H / 2, -10]} s={[0.4, H, 44]} c="#4a4038" r={1} />)}
      <Box p={[0, H + 0.2, -10]} s={[W * 2 + 0.8, 0.4, 44]} c="#40372f" r={1} />
      {/* boulders bulging from the walls */}
      {Array.from({length: 24}, (_, i) => (
        <mesh key={i} position={[(i % 2 ? 1 : -1) * (W - 0.05), 0.4 + rand(i) * 2.2, 6 - i * 1.6]}>
          <dodecahedronGeometry args={[0.3 + rand(i + 3) * 0.3]} /><Mat c="#564a40" r={1} />
        </mesh>
      ))}
      {/* timber frames and caged lamps */}
      {Array.from({length: 18}, (_, i) => {
        const z = 6 - i * 2;
        return (
          <group key={i}>
            {[-1, 1].map((s) => <Box key={s} p={[s * (W - 0.15), H / 2, z]} s={[0.22, H, 0.22]} c="#7a5230" r={0.9} />)}
            <Box p={[0, H - 0.12, z]} s={[W * 2, 0.24, 0.24]} c="#7a5230" r={0.9} />
            {i % 2 === 0 && <mesh position={[0, H - 0.35, z]}><sphereGeometry args={[0.08, 8, 6]} /><Mat c="#fff" e="#ffcf70" ei={flick(i)} /></mesh>}
          </group>
        );
      })}
      {[6, 2, -2, -6].map((z, i) => <pointLight key={z} position={[0, H - 0.5, z]} intensity={flick(i * 2) * 2.2} distance={6} color="#ffcf70" />)}
      {/* rails and the ore cart behind you */}
      {[-0.45, 0.45].map((x) => <Box key={x} p={[x - 0.6, 0.05, -10]} s={[0.06, 0.06, 44]} c="#8a8f94" m={0.7} />)}
      {Array.from({length: 30}, (_, i) => <Box key={`s${i}`} p={[-0.6, 0.02, 6 - i * 1.4]} s={[1.3, 0.04, 0.16]} c="#5a4632" shadow={false} />)}
      <group position={[-0.6, 0, -3.2]}>
        <Box p={[0, 0.65, 0]} s={[1.1, 0.7, 1.6]} c="#6d5f50" m={0.4} />
        <Box p={[0, 1.05, 0]} s={[0.95, 0.2, 1.45]} c="#1e1e1e" r={1} />
        {[[-0.45, -0.55], [0.45, -0.55], [-0.45, 0.55], [0.45, 0.55]].map(([x, z], i) => (
          <mesh key={i} position={[x, 0.2, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.16, 0.16, 0.08, 12]} /><Mat c="#333" m={0.6} /></mesh>
        ))}
      </group>
      {/* drill control box on a stand, its cable running to the wall */}
      <Box p={[1.1, 0.5, 0.82]} s={[0.07, 1.0, 0.07]} c="#555" m={0.5} />
      <Box p={[1.1, 1.22, 0.82]} s={[0.5, 0.42, 0.18]} c="#f2c214" />
      <Box p={PANEL} s={[0.3, 0.18, 0.02]} c="#111" e="#ff3030" ei={Math.floor(frame / 18) % 2 ? 2 : 0.3} shadow={false} />
      <Box p={[1.6, 0.04, 0.82]} s={[1.0, 0.04, 0.04]} c="#111" />
      <Box p={[W - 0.12, 2.2, -10]} s={[0.05, 0.05, 44]} c="#111" />
    </group>
  );
};

export const terowongan: Latar = {
  Scenery,
  hero: {p: [0.5, 0, 0.2], ry: 0, pose: 'memegang'},
  work: PANEL,
  wide: {cam: [-1.2, 1.9, 5.2], at: [0.4, 1.2, -0.4]},
  anchors: {
    lorong_depan: {p: [0.8, 0, 3.0], ry: Math.PI},
    lorong_belakang: {p: [0.9, 0, -2.2]},
  },
  efek: 'asap',
  signature: 'kotak',
};
