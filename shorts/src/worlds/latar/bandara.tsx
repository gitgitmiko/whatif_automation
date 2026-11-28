import {Box, Mat, V3} from '../../kit3d/core';
import type {Latar} from './types';

// An airport apron at dusk (ground handler, marshaller, baggage handler, refueller, apron security): concrete with
// yellow guide lines, a passenger jet parked nose-in, a baggage cart train, a fuel truck, the terminal glowing
// behind the jet. You face the jet's nose (-Z) holding orange marshalling wands; the open side is +Z.

const NOSE: V3 = [0, 2.6, -7.2];  // the jet's nose, what you guide

const Jet: React.FC<{frame: number}> = ({frame}) => (
  <group position={[0, 0, -16]}>
    {/* fuselage along Z, nose towards you */}
    <mesh position={[0, 2.6, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[1.9, 1.9, 17, 20]} /><Mat c="#f4f6f8" r={0.4} /></mesh>
    <mesh position={[0, 2.6, 8.8]} rotation={[Math.PI / 2, 0, 0]}><sphereGeometry args={[1.9, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2]} /><Mat c="#f4f6f8" r={0.4} /></mesh>
    <Box p={[0, 3.3, 9.6]} s={[1.6, 0.5, 0.6]} c="#1c2a3a" m={0.4} r={0.2} />
    <Box p={[0, 1.5, 0]} s={[3.9, 0.2, 17]} c="#1d4e89" shadow={false} />
    {/* wings, engines, tail */}
    <Box p={[0, 2.0, -1]} s={[26, 0.25, 3.2]} c="#e2e6ea" />
    {[-5.5, 5.5].map((x) => (
      <mesh key={x} position={[x, 1.1, 0.5]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.9, 0.9, 3, 16]} /><Mat c="#cfd4da" m={0.4} /></mesh>
    ))}
    <Box p={[0, 6.2, -7.4]} s={[0.3, 5, 2.6]} c="#1d4e89" />
    {/* nose gear and the blinking beacon */}
    <Box p={[0, 0.5, 7]} s={[0.15, 1.0, 0.15]} c="#555" />
    <mesh position={[0, 0.3, 7]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.3, 0.3, 0.25, 12]} /><Mat c="#222" /></mesh>
    <mesh position={[0, 4.6, 2]}><sphereGeometry args={[0.15, 8, 6]} /><Mat c="#400" e="#ff2020" ei={Math.floor(frame / 15) % 2 ? 6 : 0.3} /></mesh>
  </group>
);

const Scenery: React.FC<{frame: number; night: boolean}> = ({frame, night}) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[400, 400]} /><Mat c="#8d9399" r={0.9} /></mesh>
    {/* guide line to the stand and stop bar */}
    <Box p={[0, 0.01, -12]} s={[0.25, 0.01, 30]} c="#ffd60a" shadow={false} />
    <Box p={[0, 0.01, -6.6]} s={[4, 0.01, 0.25]} c="#ffd60a" shadow={false} />
    <Jet frame={frame} />
    {/* terminal behind the jet */}
    <Box p={[0, 4, -34]} s={[70, 8, 6]} c="#3d4a56" r={0.6} />
    <Box p={[0, 4.5, -30.9]} s={[66, 4, 0.1]} c="#7fb3d5" e="#ffd8a0" ei={night ? 1.2 : 0.25} shadow={false} />
    {/* baggage carts on your left */}
    {[0, 1, 2].map((i) => (
      <group key={i} position={[-5.2, 0, -2 - i * 2.2]}>
        <Box p={[0, 0.45, 0]} s={[1.4, 0.15, 1.8]} c="#5c6b78" />
        <Box p={[0, 0.85, 0]} s={[1.1, 0.6, 1.4]} c={['#c1121f', '#2a9d8f', '#e9c46a'][i]} />
        {[[-0.6, -0.8], [0.6, -0.8], [-0.6, 0.8], [0.6, 0.8]].map(([x, z], k) => (
          <mesh key={k} position={[x, 0.2, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.18, 0.18, 0.1, 10]} /><Mat c="#222" /></mesh>
        ))}
      </group>
    ))}
    {/* fuel truck on your right */}
    <group position={[8.5, 0, -6]} rotation={[0, -0.4, 0]}>
      <Box p={[0, 1.0, 1.6]} s={[2.2, 1.8, 1.6]} c="#f2f2ef" />
      <mesh position={[0, 1.4, -1.0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[1.1, 1.1, 3.8, 16]} /><Mat c="#e9e9e9" m={0.5} /></mesh>
    </group>
    {/* the marshalling wands in your hands */}
    {[-0.38, 0.38].map((x, i) => (
      <mesh key={x} position={[x, 1.55 + 0.12 * Math.sin(frame * 0.15 + i * Math.PI), -0.25]} rotation={[0.3, 0, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.45, 8]} /><Mat c="#ff6a00" e="#ff6a00" ei={1.5} />
      </mesh>
    ))}
    <pointLight position={[0, 6, 2]} intensity={night ? 10 : 4} distance={25} color="#ffe2b0" />
  </group>
);

export const bandara: Latar = {
  Scenery,
  hero: {p: [0, 0, 0], ry: Math.PI, pose: 'memegang'},
  work: NOSE,
  wide: {cam: [3.0, 2.2, 5.2], at: [0, 1.7, -1.8]},  // portrait frame is narrow: aim near you, the jet fills the back
  anchors: {
    apron_kiri: {p: [-2.5, 0, 1.2], ry: Math.PI - 0.4},
    apron_kanan: {p: [2.8, 0, 1.0], ry: Math.PI + 0.4},
  },
  efek: 'asap',
  signature: 'koper',
};
