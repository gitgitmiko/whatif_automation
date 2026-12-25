import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill} from 'remotion';
import * as THREE from 'three';
import {V3} from '../core';
import {Sky} from '../../mekanisme/dunia';
import {BANGUNAN, Bangunan, JenisBangunan} from './index';

// Preview of one house or tower: from the right corner, the front, or behind.
export type BangunanSheetProps = {jenis: JenisBangunan; sudut?: 'miring' | 'depan' | 'belakang'; c?: string};
const Panggung: React.FC<BangunanSheetProps> = ({jenis, sudut = 'miring', c}) => {
  const cam = useThree().camera as THREE.PerspectiveCamera, {L, D, H} = BANGUNAN[jenis], k = Math.max(L * (L > 18 && H < 14 ? 0.72 : 1.05), H * 1.12), t = H > 30;
  const v: {p: V3; at: V3} = {miring: {p: [k * 0.95, t ? H * 0.42 : 2.6 + H * 0.3, D / 2 + k * 1.35] as V3, at: [0, H * 0.46, 0] as V3}, depan: {p: [0, t ? H * 0.4 : 2.2, D / 2 + k * 1.65] as V3, at: [0, H * 0.46, 0] as V3}, belakang: {p: [-k * 0.95, t ? H * 0.6 : 3 + H * 0.4, -D / 2 - k * 1.3] as V3, at: [0, H * 0.45, 0] as V3}}[sudut];
  cam.position.set(...v.p); cam.lookAt(...v.at); cam.fov = 38; cam.near = 0.1; cam.far = 4000; cam.updateProjectionMatrix();
  return (
    <>
      <Sky /><hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} /><ambientLight intensity={0.8} color="#fff8ee" />
      <directionalLight position={[k * 0.9, k * 1.7, k * (sudut === 'belakang' ? -1.5 : 1.5)]} intensity={3} color="#fff1dc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-k} shadow-camera-right={k} shadow-camera-top={k} shadow-camera-bottom={-k} shadow-camera-far={k * 5} shadow-bias={-0.0004} shadow-normalBias={t ? 0.15 : 0.03} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[2000, 2000]} /><meshStandardMaterial color={t ? '#a3a6a6' : '#8fa06a'} roughness={1} /></mesh>
      <Bangunan jenis={jenis} c={c} />
    </>
  );
};
export const BangunanSheet: React.FC<BangunanSheetProps> = (p) => (
  <AbsoluteFill><ThreeCanvas width={1000} height={1000} shadows gl={{antialias: true, preserveDrawingBuffer: true}}><Panggung {...p} /></ThreeCanvas></AbsoluteFill>
);
