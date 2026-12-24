import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Box, V3} from '../core';
import {EXPRS} from '../person';
import {Sky} from '../../mekanisme/dunia';
import {UnitKereta} from '../kereta/armada';
import {Masinis, TokohProps} from './masinis';

// Preview of the driver: turned round, his expressions, his poses, and beside a commuter train for scale.
export type SudutTokoh = {lembar: 'badan' | 'wajah' | 'pose' | 'krl'};
const POSE_CONTOH = ['menunjuk', 'berjalan', 'melambai', 'menelepon', 'duduk', 'panik'];
const LEMBAR: Record<SudutTokoh['lembar'], {cam: V3; at: V3; fov: number; isi: (Omit<TokohProps, 'frame'> & {position: V3})[]}> = {
  badan: {cam: [0, 1.15, 7], at: [0, 0.88, 0], fov: 18, isi: [[-1.35, 0, 'biasa'], [-0.45, 0.65, 'senang'], [0.45, 1.57, 'biasa'], [1.35, Math.PI, 'biasa']].map(([x, ry, expr]) => ({position: [x, 0, 0] as V3, rotationY: ry as number, expr: expr as string}))},
  wajah: {cam: [0, 1.0, 6], at: [0, 1.0, 0], fov: 13.5, isi: EXPRS.map((expr, i) => ({position: [((i % 4) - 1.5) * 0.56, i < 4 ? -0.13 : -0.84, i < 4 ? 0 : 0.3] as V3, expr, topi: i % 4 !== 3}))},
  pose: {cam: [0, 1.5, 7.5], at: [0, 0.88, 0], fov: 25, isi: POSE_CONTOH.map((pose, i) => ({position: [(i - 2.5) * 0.86, pose === 'duduk' ? 0.0 : 0, 0] as V3, pose, rotationY: [0.7, 1.0, 0, -0.2, 0.7, 0][i], expr: ['fokus', 'biasa', 'senang', 'biasa', 'lega', 'panik'][i] === 'panik' ? 'kaget' : ['fokus', 'biasa', 'senang', 'biasa', 'lega'][i]}))},
  krl: {cam: [3.2, 1.5, 7.2], at: [-0.5, 1.3, 0], fov: 36, isi: [{position: [0.9, 0, 2.7], rotationY: 0.45, expr: 'senang'}]},
};
const Panggung: React.FC<SudutTokoh> = ({lembar}) => {
  const frame = useCurrentFrame(), l = LEMBAR[lembar], c = useThree().camera as THREE.PerspectiveCamera;
  c.position.set(...l.cam); c.lookAt(...l.at); c.fov = l.fov; c.near = 0.1; c.far = 3000; c.updateProjectionMatrix();
  return (
    <>
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} /><ambientLight intensity={0.8} color="#fff8ee" />
      <directionalLight position={[3, 6, 6]} intensity={2.8} color="#fff1dc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-5} shadow-bias={-0.0004} shadow-normalBias={0.01} />
      {lembar === 'krl' ? (
        <><Sky /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2.6]} receiveShadow><planeGeometry args={[60, 1.9]} /><meshStandardMaterial color="#b9b4aa" roughness={1} /></mesh>
          <Box p={[0, 0.003, 1.95]} s={[60, 0.006, 0.12]} c="#e8c22e" /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.0, 0]}><planeGeometry args={[200, 200]} /><meshStandardMaterial color="#8a8377" /></mesh>
          <group position={[-9.6, -1.0, 0]}><UnitKereta nama="cli125" /></group></>
      ) : lembar !== 'wajah' && <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#c9d3da" roughness={1} /></mesh>}
      {l.isi.map((x, i) => x.pose === 'duduk' && <Box key={`k${i}`} p={[x.position[0] - 0.05, 0.19, -0.03]} s={[0.4, 0.38, 0.4]} c="#b98b5a" />)}
      {l.isi.map((x, i) => <Masinis key={i} {...x} frame={frame + 20} />)}
    </>
  );
};
export const MasinisSheet: React.FC<SudutTokoh> = (p) => (
  <AbsoluteFill style={{background: '#c9d9e4'}}><ThreeCanvas width={1600} height={1000} shadows gl={{antialias: true, preserveDrawingBuffer: true}}><Panggung {...p} /></ThreeCanvas></AbsoluteFill>
);
