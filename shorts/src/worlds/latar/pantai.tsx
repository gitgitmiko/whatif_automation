import {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Box, Mat, V3, rand} from '../../kit3d/core';
import type {Latar} from './types';

// A beach at dusk (lifeguard, lighthouse keeper, diver, coast guard, fisherman): sand sloping into rolling waves in
// front of you (+Z), a wooden lifeguard tower with red-yellow flags beside you, an orange rescue buoy in your hands,
// palm trees and a lighthouse on the headland behind you, sweeping its beam.

const BUOY: V3 = [0.32, 1.05, 0.38];  // the rescue buoy you hold

const Waves: React.FC<{frame: number}> = ({frame}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => Array.from({length: 260}, (_, i) => [(rand(i) - 0.5) * 160, 6 + rand(i + 1) * 90] as [number, number]), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    spots.forEach(([x, z], i) => {
      const y = -0.05 + Math.sin(frame * 0.06 + x * 0.12 + z * 0.09) * 0.18;
      q.setFromEuler(new THREE.Euler(0, rand(i + 2) * 0.4, 0));
      m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(3 + rand(i + 3) * 4, 0.1, 0.6));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [frame, spots]);
  return <instancedMesh ref={ref} args={[undefined, undefined, spots.length]}><boxGeometry args={[1, 1, 1]} /><Mat c="#e8f6ff" r={0.4} /></instancedMesh>;
};

const Palm: React.FC<{p: V3; lean: number}> = ({p, lean}) => (
  <group position={p} rotation={[0, 0, lean]}>
    <mesh position={[0, 2.2, 0]} castShadow><cylinderGeometry args={[0.12, 0.18, 4.4, 8]} /><Mat c="#8b6b45" r={0.9} /></mesh>
    {[0, 1, 2, 3, 4].map((i) => (
      <Box key={i} p={[Math.cos(i * 1.26) * 0.9, 4.35, Math.sin(i * 1.26) * 0.9]} s={[1.9, 0.05, 0.45]} c="#2d8a3e" rot={[0, -i * 1.26, -0.35]} />
    ))}
  </group>
);

const Scenery: React.FC<{frame: number; night: boolean}> = ({frame, night}) => {
  const beam = frame * 0.035;
  return (
    <group>
      {/* sand, wet sand, the sea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -40]} receiveShadow><planeGeometry args={[300, 92]} /><Mat c="#e6cf9c" r={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 4.5]} receiveShadow><planeGeometry args={[300, 6]} /><Mat c="#b89f6e" r={0.5} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.08, 80]}><planeGeometry args={[400, 150]} /><Mat c="#1f78a8" m={0.3} r={0.25} /></mesh>
      <Waves frame={frame} />
      {/* lifeguard tower on your left */}
      <group position={[-2.6, 0, -0.8]}>
        {[[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]].map(([x, z], i) => <Box key={i} p={[x, 1.1, z]} s={[0.12, 2.2, 0.12]} c="#c9a36b" />)}
        <Box p={[0, 2.25, 0]} s={[1.8, 0.1, 1.8]} c="#d8b47a" />
        <Box p={[0, 3.0, -0.85]} s={[1.8, 1.4, 0.08]} c="#f2f2ef" />
        <Box p={[0, 3.75, 0]} s={[2.1, 0.08, 2.1]} c="#d62828" />
        <Box p={[0.9, 4.4, 0.9]} s={[0.04, 1.4, 0.04]} c="#888" />
        <Box p={[1.15, 4.85, 0.9]} s={[0.5, 0.25, 0.02]} c="#d62828" rot={[0, 0, 0.05 * Math.sin(frame * 0.2)]} />
        <Box p={[1.15, 4.6, 0.9]} s={[0.5, 0.25, 0.02]} c="#ffd60a" rot={[0, 0, 0.05 * Math.sin(frame * 0.2 + 1)]} />
      </group>
      {/* the rescue buoy you hold */}
      <mesh position={BUOY} rotation={[Math.PI / 2.4, 0, 0]} castShadow><torusGeometry args={[0.2, 0.07, 10, 20]} /><Mat c="#ff6a00" r={0.5} /></mesh>
      {/* palms behind you */}
      <Palm p={[3.2, 0, -3.5]} lean={-0.12} />
      <Palm p={[-5.5, 0, -6]} lean={0.1} />
      <Palm p={[6.5, 0, -8]} lean={-0.05} />
      {/* the headland and lighthouse far behind you, in view of the wide shot */}
      <mesh position={[-30, -2, -48]}><sphereGeometry args={[14, 16, 10]} /><Mat c="#4f6b3a" r={1} /></mesh>
      <group position={[-28, 9, -44]}>
        <mesh><cylinderGeometry args={[0.9, 1.3, 9, 14]} /><Mat c="#f2f2ef" r={0.6} /></mesh>
        {[-2, 1].map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[1.05, 1.15, 1.2, 14]} /><Mat c="#d62828" /></mesh>)}
        <mesh position={[0, 5.2, 0]}><sphereGeometry args={[0.7, 12, 8]} /><Mat c="#fff" e="#fff3b0" ei={night ? 6 : 2} /></mesh>
        <mesh position={[Math.sin(beam) * 9, 5.2, Math.cos(beam) * 9]} rotation={[0, beam, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 2.2, 18, 10, 1, true]} /><meshBasicMaterial color="#fff6c0" transparent opacity={night ? 0.35 : 0.12} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
};

export const pantai: Latar = {
  Scenery,
  hero: {p: [0, 0, 0], ry: 0, pose: 'memegang'},
  work: BUOY,
  wide: {cam: [3.6, 2.3, -4.6], at: [-0.3, 1.0, 1.8]},  // from behind you: watching the sea, the tower on the left
  anchors: {
    pasir_kiri: {p: [-1.6, 0, 1.8], ry: 0.6},
    pasir_kanan: {p: [2.0, 0, 1.4], ry: -0.6},
  },
  efek: 'air',
  signature: 'ember',
};
