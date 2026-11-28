import {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Box, Mat, V3, rand} from '../../kit3d/core';
import {PROPS} from '../../kit3d/props';
import type {Latar} from './types';

// A service counter (minimarket cashier, hotel reception, toll booth, petrol station till, ticket window): you stand
// behind the counter facing the customers (+Z), a till screen and card reader in front of you, shelves of brightly
// packed goods behind, fluorescent ceiling light, an open shop front.

const TILL: V3 = [0.35, 1.18, 0.45];  // the till screen you work on

// shelves full of goods: instanced little boxes in shop colours
const Goods: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => Array.from({length: 180}, (_, i) => i), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
    const hues = ['#e63946', '#f4a261', '#2a9d8f', '#e9c46a', '#457b9d', '#ffffff', '#8338ec', '#06d6a0'];
    spots.forEach((i) => {
      const shelf = Math.floor(i / 36), k = i % 36;
      m.compose(new THREE.Vector3(-2.6 + k * 0.15, 0.62 + shelf * 0.42, -1.55 + rand(i) * 0.05), q,
        new THREE.Vector3(0.12, 0.2 + rand(i + 1) * 0.12, 0.14));
      ref.current!.setMatrixAt(i, m);
      ref.current!.setColorAt(i, col.set(hues[Math.floor(rand(i + 2) * hues.length)]));
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [spots]);
  return <instancedMesh ref={ref} args={[undefined, undefined, spots.length]} castShadow><boxGeometry args={[1, 1, 1]} /><Mat c="#ffffff" r={0.5} /></instancedMesh>;
};

const Scenery: React.FC<{frame: number; night: boolean}> = ({frame, night}) => {
  const Person = PROPS.orang;
  const blink = Math.floor(frame / 40) % 2;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[200, 200]} /><Mat c="#3a3f45" r={1} /></mesh>
      <Box p={[0, 0.005, 0.5]} s={[6.5, 0.01, 6]} c="#e9ecef" r={0.4} shadow={false} />
      {/* walls and ceiling light */}
      <Box p={[0, 1.6, -1.8]} s={[6.5, 3.2, 0.12]} c="#f1f3f5" r={0.9} />
      {[-3.25, 3.25].map((x) => <Box key={x} p={[x, 1.6, 0.6]} s={[0.12, 3.2, 4.8]} c="#e9ecef" r={0.9} />)}
      <Box p={[0, 3.15, 0.3]} s={[3.2, 0.05, 0.25]} c="#fff" e="#f4fbff" ei={night ? 3 : 1.6} shadow={false} />
      <pointLight position={[0, 2.9, 0.6]} intensity={night ? 9 : 7} distance={9} color="#f4fbff" />
      {/* shelves of goods behind you */}
      {[0, 1, 2, 3, 4].map((s) => <Box key={s} p={[0, 0.5 + s * 0.42, -1.55]} s={[5.6, 0.04, 0.4]} c="#c9ced4" m={0.4} />)}
      <Goods />
      {/* the counter, till screen, card reader, goods on the belt */}
      <Box p={[0, 0.5, 0.55]} s={[2.6, 1.0, 0.6]} c="#d62828" r={0.5} />
      <Box p={[0, 1.02, 0.55]} s={[2.7, 0.04, 0.7]} c="#f8f9fa" r={0.3} />
      <group position={TILL} rotation={[0.3, 0, 0]}>
        <Box p={[0, 0, 0]} s={[0.42, 0.3, 0.04]} c="#1c1f24" />
        <Box p={[0, 0, -0.022]} s={[0.38, 0.26, 0.005]} c="#06101c" e="#3aa0ff" ei={0.7 + 0.2 * Math.sin(frame * 0.1)} shadow={false} />
      </group>
      <Box p={[0.35, 1.07, 0.52]} s={[0.04, 0.12, 0.04]} c="#555" />
      <Box p={[-0.35, 1.08, 0.6]} s={[0.1, 0.06, 0.16]} c="#222" e="#20c060" ei={blink ? 1.5 : 0.2} />
      {[-0.9, -0.7, -0.55].map((x, i) => <Box key={x} p={[x, 1.1, 0.62]} s={[0.12, 0.12 + i * 0.04, 0.1]} c={['#e9c46a', '#2a9d8f', '#e63946'][i]} />)}
      {/* shop sign over the open front (no glass wall: the wide camera stands out there) */}
      <Box p={[0, 3.0, 3.05]} s={[6.5, 0.3, 0.1]} c="#1d3557" e="#ffd166" ei={0.4} />
      {/* customers waiting at the counter, on the side away from the wide camera */}
      <group position={[-0.8, 0, 1.3]} rotation={[0, Math.PI + 0.2, 0]}><Person frame={frame} /></group>
      <group position={[-1.8, 0, 2.2]} rotation={[0, Math.PI + 0.4, 0]}><Person frame={frame + 47} /></group>
    </group>
  );
};

export const konter: Latar = {
  Scenery,
  hero: {p: [0, 0, -0.15], ry: 0, pose: 'berdiri'},
  work: TILL,
  wide: {cam: [2.4, 2.1, 4.2], at: [0, 1.15, -0.2]},
  anchors: {
    meja: {p: [-0.7, 1.04, 0.45], s: 0.45},
    depan_kiri: {p: [-1.8, 0, 1.6], ry: 2.6},
    depan_kanan: {p: [1.6, 0, 1.8], ry: -2.6},
  },
  efek: 'alarm',
  signature: 'kotak',
};
