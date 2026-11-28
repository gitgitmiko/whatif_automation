import {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Box, Mat, V3, rand} from '../../kit3d/core';
import type {Latar} from './types';

// Inside a space station module (astronaut, mission specialist, space engineer): white padded walls lined with
// panels and handrails, a round window behind you with the blue Earth and the stars, a control console at your
// front right, a tablet and a water pouch floating in the air. You face the open end of the module (+Z).

const CONSOLE: V3 = [0.95, 1.3, 0.75];  // the console screen you work on
const R = 1.8, H = 2.8, Z0 = -2.6;     // half width, height, back wall

const Stars: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => Array.from({length: 300}, (_, i) => {
    const a = rand(i) * Math.PI * 2, b = (rand(i + 1) - 0.3) * 1.4, d = 160;
    return [Math.cos(a) * Math.cos(b) * d, Math.sin(b) * d, -Math.abs(Math.sin(a)) * d - 20] as V3;
  }), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    spots.forEach((p, i) => { m.compose(new THREE.Vector3(...p), q, new THREE.Vector3(1, 1, 1).multiplyScalar(0.25 + rand(i + 4) * 0.4)); ref.current!.setMatrixAt(i, m); });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [spots]);
  return <instancedMesh ref={ref} args={[undefined, undefined, spots.length]}><sphereGeometry args={[1, 6, 4]} /><meshBasicMaterial color="#ffffff" /></instancedMesh>;
};

const Scenery: React.FC<{frame: number; night: boolean}> = ({frame}) => {
  const bob = (i: number) => Math.sin(frame * 0.04 + i) * 0.08;
  return (
    <group>
      <Stars />
      {/* Earth below the window, slowly turning, with its thin atmosphere */}
      <group position={[0, -14, -48]} rotation={[0.3, frame * 0.002, 0]}>
        <mesh><sphereGeometry args={[30, 40, 24]} /><Mat c="#1f6fd1" r={0.6} /></mesh>
        {Array.from({length: 9}, (_, i) => (
          <mesh key={i} position={[Math.cos(i * 0.7) * 22, Math.sin(i * 1.3) * 18, Math.sin(i * 0.7) * 22]}><sphereGeometry args={[7 + rand(i) * 6, 12, 8]} /><Mat c="#3a8f4a" r={1} /></mesh>
        ))}
        <mesh><sphereGeometry args={[31, 40, 24]} /><meshBasicMaterial color="#8fd3ff" transparent opacity={0.18} depthWrite={false} /></mesh>
      </group>
      <directionalLight position={[-20, 10, -30]} intensity={2.5} color="#ffffff" />
      {/* the module: floor, ceiling, side walls with panels */}
      <Box p={[0, -0.05, 2]} s={[R * 2, 0.1, 10]} c="#d9dde2" r={0.8} />
      <Box p={[0, H + 0.05, 2]} s={[R * 2, 0.1, 10]} c="#e9ecef" r={0.8} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box p={[s * R, H / 2, 2]} s={[0.1, H, 10]} c="#eef0f2" r={0.8} />
          {Array.from({length: 6}, (_, i) => (
            <Box key={i} p={[s * (R - 0.06), 1.0 + (i % 2) * 0.9, -1.5 + Math.floor(i / 2) * 1.8]} s={[0.04, 0.6, 1.2]} c="#c9ced4"
              e={['#20c060', '#ffb020', '#30d0ff'][i % 3]} ei={0.25} />
          ))}
          <Box p={[s * (R - 0.12), 2.2, 2]} s={[0.05, 0.05, 9]} c="#ffd166" />
        </group>
      ))}
      {/* back wall with the round window */}
      {[[-1.25, 1.4, 1.1, H], [1.25, 1.4, 1.1, H], [0, 0.35, 1.4, 0.7], [0, 2.5, 1.4, 0.6]].map(([x, y, w, h], i) => (
        <Box key={i} p={[x, y, Z0]} s={[w, h, 0.1]} c="#eef0f2" r={0.8} />
      ))}
      <mesh position={[0, 1.45, Z0 + 0.02]}><torusGeometry args={[0.68, 0.07, 10, 32]} /><Mat c="#9aa3ab" m={0.6} /></mesh>
      {/* console at your front right */}
      <Box p={[0.95, 0.6, 0.9]} s={[0.6, 1.2, 0.3]} c="#cfd4da" />
      <group position={CONSOLE} rotation={[0.3, 0, 0]}>
        <Box p={[0, 0, 0]} s={[0.5, 0.32, 0.04]} c="#1c1f24" />
        <Box p={[0, 0, -0.022]} s={[0.46, 0.28, 0.005]} c="#06101c" e="#3aa0ff" ei={0.8 + 0.2 * Math.sin(frame * 0.08)} shadow={false} />
      </group>
      {/* floating tablet and water pouch */}
      <Box p={[-0.7, 1.7 + bob(1), 0.9]} s={[0.25, 0.02, 0.18]} c="#222" rot={[frame * 0.01, frame * 0.013, 0]} />
      <Box p={[-0.3, 2.05 + bob(2), 1.6]} s={[0.12, 0.18, 0.06]} c="#9fd6ff" rot={[0, frame * 0.02, 0.3]} />
      <pointLight position={[0, H - 0.3, 0.5]} intensity={6} distance={7} color="#eef6ff" />
      <pointLight position={[0, H - 0.3, 3.5]} intensity={5} distance={7} color="#eef6ff" />
    </group>
  );
};

export const luar_angkasa: Latar = {
  Scenery,
  hero: {p: [0, 0, -0.2], ry: 0, pose: 'memegang'},
  work: CONSOLE,
  wide: {cam: [-1.1, 1.9, 5.6], at: [0.1, 1.3, -1.0]},
  anchors: {
    modul_kiri: {p: [-1.1, 0, 1.6], ry: 0.4},
    modul_kanan: {p: [1.2, 0, 2.6], ry: -0.4},
  },
  efek: 'alarm',
  signature: 'panel_layar',
  sky: '#02030a',
};
