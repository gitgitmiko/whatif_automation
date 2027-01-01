import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Box, V3} from '../core';
import {Sky} from '../../mekanisme/dunia';
import {Bentuk, TINGGI, Trotoar} from '../../mekanisme/trotoar';
import {JenisKendaraan, KENDARAAN, Kendaraan, KendaraanProps} from './index';

// Preview of the road vehicles: one of them (sudut depan, samping, belakang), or `jalan`, a street with several,
// keeping left as in Indonesia.
export type KendaraanSheetProps = {jenis: JenisKendaraan | 'jalan'; sudut?: 'depan' | 'samping' | 'belakang'; c?: string; siapa?: KendaraanProps['siapa']; lit?: boolean};
const JALAN: (Omit<KendaraanProps, 'position'> & {x: number; z: number})[] = [
  {jenis: 'mpv', x: 3.4, z: 1.4}, {jenis: 'angkot', x: -1.9, z: 1.4}, {jenis: 'truk_bak', x: -8.6, z: 1.5}, {jenis: 'motor_matic', siapa: 'ojol', expr: 'senang', x: 5.0, z: 3.5}, {jenis: 'motor_bebek', siapa: 'bapak_kampung', x: 2.4, z: 3.9},
  {jenis: 'becak', siapa: 'petani', expr: 'senang', x: -0.9, z: 3.8}, {jenis: 'onthel', siapa: 'nenek', x: -4.0, z: 3.8}, {jenis: 'bus_kota', x: 0, z: -2.1}, {jenis: 'gerobak_bakso', x: 8.6, z: 5.2}, {jenis: 'bajaj', x: 8.2, z: 1.3},
];
const JALAN_CONTOH: Bentuk = {titik: [[-60, 0], [60, 0]], tepi: 4.9};
const Panggung: React.FC<KendaraanSheetProps> = ({jenis, sudut = 'depan', c, siapa, lit}) => {
  const f = useCurrentFrame(), cam = useThree().camera as THREE.PerspectiveCamera, jalan = jenis === 'jalan', L = jalan ? 12 : KENDARAAN[jenis].L + (siapa ? 0.5 : 0), k = Math.max(L, jenis.startsWith('gerobak') || siapa ? 3 : jenis === 'becak' ? 2.7 : 2.2);
  const v: {p: V3; at: V3; fov: number} = jalan ? {p: [-14, 4.4, 14], at: [-1.4, 0.9, 1.2], fov: 38} : {depan: {p: [k * 1.75, k * 0.42 + 0.5, k * 1.3] as V3, at: [0, k * 0.17 + 0.25, 0] as V3, fov: 24}, samping: {p: [0, k * 0.2 + 0.5, k * 2.5] as V3, at: [0, k * 0.17 + 0.25, 0] as V3, fov: 24}, belakang: {p: [-k * 1.75, k * 0.42 + 0.5, -k * 1.3] as V3, at: [0, k * 0.17 + 0.25, 0] as V3, fov: 24}}[sudut];
  cam.position.set(...v.p); cam.lookAt(...v.at); cam.fov = v.fov; cam.near = 0.1; cam.far = 3000; cam.updateProjectionMatrix();
  const d = k * 1.1 + 1;
  return (
    <>
      <Sky /><hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} /><ambientLight intensity={0.8} color="#fff8ee" />
      <directionalLight position={[k * 0.8, k * 1.7, k * (sudut === 'belakang' ? -1.4 : 1.4)]} intensity={3} color="#fff1dc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-d} shadow-camera-right={d} shadow-camera-top={d} shadow-camera-bottom={-d} shadow-camera-far={90} shadow-bias={-0.0004} shadow-normalBias={0.015} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[400, 400]} /><meshStandardMaterial color={jalan ? '#5b5e62' : '#a9aaa6'} roughness={1} /></mesh>
      {jalan && <>{Array.from({length: 14}, (_, i) => <Box key={i} p={[-32 + i * 5, 0.004, 0]} s={[2.4, 0.008, 0.13]} c="#f0f0ec" shadow={false} />)}<Trotoar jalan={JALAN_CONTOH} /></>}
      {jalan ? JALAN.map(({x, z, ...p}, i) => <Kendaraan key={i} {...p} position={[-x, z > 5 ? TINGGI + 0.045 : 0, z > 5 ? 6.4 : z]} rotationY={z < 0 ? 0 : Math.PI} jarak={f * 0.1 + i} frame={f + 60} />) : <Kendaraan jenis={jenis} c={c} siapa={siapa} standar={!siapa} lit={lit} jarak={f * 0.1 + 0.3} frame={f + 60} />}
    </>
  );
};
export const KendaraanSheet: React.FC<KendaraanSheetProps> = (p) => (
  <AbsoluteFill><ThreeCanvas width={1280} height={800} shadows gl={{antialias: true, preserveDrawingBuffer: true}}><Panggung {...p} /></ThreeCanvas></AbsoluteFill>
);
