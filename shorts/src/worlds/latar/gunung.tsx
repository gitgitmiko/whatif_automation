import {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Box, Mat, V3, rand} from '../../kit3d/core';
import type {Latar} from './types';

// A mountain trail near the summit (mountain guide, SAR team, forest ranger, porter, volcano watcher): a rocky
// ridge path, pine trees, a camp tent, a trail marker, snow-capped peaks behind you, and drifting cloud. You face the
// valley (+Z) holding a handheld radio.

const RADIO: V3 = [0.3, 1.2, 0.35];  // the radio in your hand

const Pines: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => Array.from({length: 70}, (_, i) => {
    const a = rand(i) * Math.PI * 2, d = 6 + rand(i + 1) * 30;
    return [Math.cos(a) * d, Math.sin(a) * d - 6, 0.8 + rand(i + 2) * 0.9] as [number, number, number];
  }).filter(([x, z]) => !(Math.abs(x) < 6 && z > -3)), []);  // keep the trail and the camera side clear
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    spots.forEach(([x, z, s], i) => {
      m.compose(new THREE.Vector3(x, 1.6 * s, z), q, new THREE.Vector3(s, s, s));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [spots]);
  return <instancedMesh ref={ref} args={[undefined, undefined, spots.length]} castShadow><coneGeometry args={[0.9, 3.2, 7]} /><Mat c="#1f5a3a" r={0.9} /></instancedMesh>;
};

const Peak: React.FC<{p: V3; h: number; r: number}> = ({p, h, r}) => (
  <group position={p}>
    <mesh position={[0, h / 2, 0]}><coneGeometry args={[r, h, 7]} /><Mat c="#6b6f73" r={1} /></mesh>
    <mesh position={[0, h * 0.82, 0]}><coneGeometry args={[r * 0.36, h * 0.36, 7]} /><Mat c="#f4f6f8" r={0.8} /></mesh>
  </group>
);

const Scenery: React.FC<{frame: number; night: boolean}> = ({frame}) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[400, 400]} /><Mat c="#6f7a4f" r={1} /></mesh>
    {/* the trail and the rocks along it */}
    <Box p={[0, 0.01, -1]} s={[1.6, 0.02, 14]} c="#8a7a62" r={1} shadow={false} />
    {Array.from({length: 14}, (_, i) => (
      <mesh key={i} position={[(i % 2 ? 1 : -1) * (1.3 + rand(i) * 1.2), 0.2, -6 + i * 0.9]} castShadow>
        <dodecahedronGeometry args={[0.25 + rand(i + 5) * 0.35]} /><Mat c="#7d7f80" r={1} />
      </mesh>
    ))}
    <Pines />
    {/* camp tent and trail marker */}
    <group position={[-2.8, 0, -2.2]} rotation={[0, 0.5, 0]}>
      <mesh position={[0, 0.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[1.2, 1.2, 4]} /><Mat c="#f77f00" r={0.7} /></mesh>
    </group>
    <Box p={[1.4, 0.7, 0.6]} s={[0.1, 1.4, 0.1]} c="#a0522d" />
    <Box p={[1.4, 1.3, 0.62]} s={[0.5, 0.18, 0.04]} c="#f2f2ef" />
    {/* the radio you hold, its light blinking */}
    <Box p={RADIO} s={[0.08, 0.2, 0.05]} c="#222" />
    <Box p={[RADIO[0], RADIO[1] + 0.14, RADIO[2]]} s={[0.012, 0.12, 0.012]} c="#111" />
    <mesh position={[RADIO[0] + 0.02, RADIO[1] + 0.07, RADIO[2] + 0.03]}><sphereGeometry args={[0.012, 6, 6]} /><Mat c="#300" e="#20ff60" ei={Math.floor(frame / 12) % 2 ? 3 : 0} /></mesh>
    {/* peaks behind you */}
    <Peak p={[-14, 0, -42]} h={30} r={16} />
    <Peak p={[8, 0, -55]} h={42} r={20} />
    <Peak p={[30, 0, -38]} h={24} r={13} />
    {/* drifting cloud banks */}
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[((frame * 0.03 + i * 20) % 80) - 40, 6 + i * 1.5, -18 - i * 6]}>
        <sphereGeometry args={[4 + i, 10, 8]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.55} depthWrite={false} />
      </mesh>
    ))}
  </group>
);

export const gunung: Latar = {
  Scenery,
  hero: {p: [0, 0, 0], ry: 0, pose: 'memegang'},
  work: RADIO,
  wide: {cam: [3.4, 2.3, 6.2], at: [-0.4, 1.3, -1.0]},
  anchors: {
    jalur_kiri: {p: [-1.7, 0, 1.6], ry: 0.5},
    jalur_kanan: {p: [2.2, 0, 2.0], ry: -0.5},
  },
  efek: 'asap',
  signature: 'kotak',
};
