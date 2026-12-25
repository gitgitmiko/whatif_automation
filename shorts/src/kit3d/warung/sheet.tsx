import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {V3} from '../core';
import {Sky} from '../../mekanisme/dunia';
import {JenisWarung, WARUNG, Warung, WarungProps} from './index';

// Preview of one warung: from the front, from the right corner, or close up; malam: lamps on at night.
export type WarungSheetProps = {jenis: JenisWarung; sudut?: 'depan' | 'miring' | 'dekat'; malam?: boolean; nama?: string; pembeli?: WarungProps['pembeli']};
const Panggung: React.FC<WarungSheetProps> = ({jenis, sudut = 'miring', malam = false, nama, pembeli = ['bapak', 'gadis', 'ojol']}) => {
  const f = useCurrentFrame(), cam = useThree().camera as THREE.PerspectiveCamera, {L, D, H} = WARUNG[jenis], k = Math.max(L, H * 1.25);
  const v: {p: V3; at: V3; fov: number} = {depan: {p: [0, 1.7, D / 2 + k * 1.75] as V3, at: [0, H * 0.48, 0] as V3, fov: 34}, miring: {p: [k * 1.05, 2.3, D / 2 + k * 1.35] as V3, at: [0, H * 0.45, 0] as V3, fov: 36}, dekat: {p: [L * 0.12, 1.55, D / 2 + 1.9] as V3, at: [-L * 0.05, 1.2, 0] as V3, fov: 58}}[sudut];
  cam.position.set(...v.p); cam.lookAt(...v.at); cam.fov = v.fov; cam.near = 0.1; cam.far = 3000; cam.updateProjectionMatrix();
  return (
    <>
      {malam ? <color attach="background" args={['#0e1428']} /> : <Sky />}<hemisphereLight args={malam ? ['#32406a', '#15161c', 0.6] : ['#dbe8ff', '#b3a990', 1.0]} /><ambientLight intensity={malam ? 0.15 : 0.8} color="#fff8ee" />
      <directionalLight position={[k * 0.9, k * 1.7, k * 1.5]} intensity={malam ? 0.25 : 3} color={malam ? '#8fa8ff' : '#fff1dc'} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-k} shadow-camera-right={k} shadow-camera-top={k} shadow-camera-bottom={-k} shadow-camera-far={90} shadow-bias={-0.0004} shadow-normalBias={0.02} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[400, 400]} /><meshStandardMaterial color="#a9aaa6" roughness={1} /></mesh>
      <Warung jenis={jenis} nama={nama} pembeli={pembeli} lit={malam} frame={f + 60} />
    </>
  );
};
export const WarungSheet: React.FC<WarungSheetProps> = (p) => (
  <AbsoluteFill><ThreeCanvas width={1000} height={1000} shadows gl={{antialias: true, preserveDrawingBuffer: true}}><Panggung {...p} /></ThreeCanvas></AbsoluteFill>
);
