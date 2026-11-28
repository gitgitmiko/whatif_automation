import {Box, Mat, V3, rand} from '../../kit3d/core';
import type {Latar} from './types';

// A burning shophouse block at night-ish dusk (firefighter, rescue team, building security, PLN emergency crew):
// a three-storey facade with windows glowing and flickering orange, smoke pouring out, a red fire truck with its
// ladder raised and lights flashing, a hose line on the ground. You face the building (-Z) holding the nozzle.

const FIRE: V3 = [1.4, 4.4, -5.9];  // the burning first-floor window you aim at

const Scenery: React.FC<{frame: number; night: boolean}> = ({frame}) => {
  const flick = (i: number) => 1.2 + 1.6 * rand(Math.floor(frame / 3) + i * 7);
  const flash = Math.floor(frame / 8) % 2;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[300, 300]} /><Mat c="#3c3f44" r={0.9} /></mesh>
      <Box p={[0, 0.06, -4.6]} s={[16, 0.12, 2]} c="#7a7d80" r={1} />
      {/* the shophouse facade, its windows burning */}
      <Box p={[0, 4.5, -6.6]} s={[14, 9, 1.2]} c="#c9b79c" r={0.9} />
      {[0, 1, 2].map((floor) => [-4.2, -1.4, 1.4, 4.2].map((x, k) => {
        const i = floor * 4 + k, burning = (i * 7) % 5 !== 0;
        return (
          <Box key={i} p={[x, 1.8 + floor * 2.6, -5.98]} s={[1.6, 1.4, 0.05]} c="#1a0d06"
            e={burning ? '#ff6a10' : '#2a3440'} ei={burning ? flick(i) : 0.1} shadow={false} />
        );
      }))}
      {[2, 3].map((i) => <pointLight key={i} position={[i === 2 ? -1.4 : 1.4, 4.2, -5.2]} intensity={flick(i) * 10} distance={12} color="#ff7a20" />)}
      {/* smoke columns from the upper windows */}
      {Array.from({length: 10}, (_, i) => {
        const t = ((frame * 0.02 + i * 0.1) % 1);
        return (
          <mesh key={i} position={[(i % 3 - 1) * 2 + Math.sin(i + frame * 0.01), 7 + t * 9, -6 + t * 1.5]}>
            <sphereGeometry args={[1 + t * 2.2, 10, 8]} /><meshStandardMaterial color="#2b2b2b" transparent opacity={0.65 * (1 - t)} depthWrite={false} />
          </mesh>
        );
      })}
      {/* fire truck on your left, ladder raised, lights flashing */}
      <group position={[-5.5, 0, -1.5]} rotation={[0, 0.25, 0]}>
        <Box p={[0, 1.3, 0]} s={[2.5, 2.2, 7]} c="#c1121f" r={0.5} />
        <Box p={[0, 1.6, 3.9]} s={[2.4, 2.6, 1.6]} c="#c1121f" r={0.5} />
        <Box p={[0, 2.0, 4.71]} s={[2.0, 0.9, 0.02]} c="#1c2a3a" m={0.4} />
        <Box p={[0.3, 4.6, -2.2]} s={[0.5, 0.25, 7]} c="#d9d9d9" m={0.6} rot={[0.55, 0, 0]} />
        {[-0.7, 0.7].map((x, i) => (
          <mesh key={x} position={[x, 3.05, 3.9]}><boxGeometry args={[0.4, 0.15, 0.25]} /><Mat c="#300" e={i ? '#2050ff' : '#ff2020'} ei={(flash ^ i) ? 6 : 0.3} /></mesh>
        ))}
        {[[-1.1, -2.4], [1.1, -2.4], [-1.1, 2.6], [1.1, 2.6]].map(([x, z], k) => (
          <mesh key={k} position={[x, 0.45, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.45, 0.45, 0.3, 14]} /><Mat c="#1b1b1b" /></mesh>
        ))}
      </group>
      {/* hose from the truck to your nozzle */}
      <Box p={[-2.6, 0.05, -0.4]} s={[5, 0.1, 0.1]} c="#f2e8c9" rot={[0, 0.25, 0]} />
      <mesh position={[0.2, 1.2, -0.45]} rotation={[Math.PI / 2 - 0.2, 0, 0]}><cylinderGeometry args={[0.05, 0.07, 0.5, 10]} /><Mat c="#b0b0b0" m={0.7} /></mesh>
      <pointLight position={[-4, 3.5, 2]} intensity={flash ? 5 : 1} distance={10} color={flash ? '#ff3030' : '#3050ff'} />
    </group>
  );
};

export const kebakaran: Latar = {
  Scenery,
  hero: {p: [0, 0, 0], ry: Math.PI, pose: 'memegang'},
  work: FIRE,
  wide: {cam: [2.6, 1.9, 5.6], at: [0.2, 2.2, -2.6]},
  anchors: {
    jalan_kiri: {p: [-2.2, 0, 1.4], ry: Math.PI - 0.3},
    jalan_kanan: {p: [2.6, 0, 1.2], ry: Math.PI + 0.3},
  },
  efek: 'api',
  signature: 'apar',
};
