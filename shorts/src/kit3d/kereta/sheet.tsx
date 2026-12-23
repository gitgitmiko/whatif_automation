import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Box, V3} from '../core';
import {Sky} from '../../mekanisme/dunia';
import {DuniaKereta, path1} from '../../mekanisme/duniaKereta';
import {JenisKereta, KERETA_ID, KeretaIndonesia, UnitKereta, panjangKereta} from './armada';

// Preview stills of the Indonesian trains, to check them by eye against the photographs in README.md.
const Cahaya: React.FC<{cam: V3; at: V3; fov: number}> = ({cam, at, fov}) => {
  const c = useThree().camera as THREE.PerspectiveCamera;
  c.position.set(...cam); c.lookAt(...at); c.fov = fov; c.near = 0.1; c.far = 3000; c.updateProjectionMatrix();
  return (
    <>
      <Sky /><hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} /><ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight position={[at[0] + 40, 60, at[2] + 45]} target-position={at} intensity={3.4} color="#fff1dc" castShadow shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-far={300} shadow-bias={-0.0002} shadow-normalBias={0.02} />
    </>
  );
};

// one unit on a piece of track: sudut "depan" (three-quarter), "samping" or "muka"
export type UnitProps = {nama: string; sudut: 'depan' | 'samping' | 'muka'; lit?: boolean};
export const KeretaUnitSheet: React.FC<UnitProps> = ({nama, sudut, lit}) => {
  const frame = useCurrentFrame();
  const j = nama === 'whoosh' ? 1.4 : 1;  // the high-speed end car is 27 m long
  const v = {depan: {cam: [21 * j, 3.4, 10.5 * j], at: [2.2 * j, 1.7, 0], fov: 27}, samping: {cam: [0, 2.6, 40], at: [0, 1.9, 0], fov: 21}, muka: {cam: [30, 2.6, 2.4], at: [0, 2.0, 0], fov: 13}}[sudut] as {cam: V3; at: V3; fov: number};
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1280} height={720} shadows gl={{antialias: true, preserveDrawingBuffer: true}}>
        <Cahaya {...v} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.35, 0]} receiveShadow><planeGeometry args={[400, 400]} /><meshStandardMaterial color="#8a8377" roughness={1} /></mesh>
        {[-0.75, 0.75].map((z) => <Box key={z} p={[0, -0.08, z]} s={[90, 0.16, 0.08]} c="#8b7d72" m={0.4} />)}
        {Array.from({length: 120}, (_, i) => <Box key={i} p={[(i - 60) * 0.65, -0.25, 0]} s={[0.24, 0.18, 2.5]} c="#9d978c" r={0.95} />)}
        <UnitKereta nama={nama} frame={frame} spin={0.4} lit={lit} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

// a whole train running through the shared railway world
export const KeretaRangkaianSheet: React.FC<{jenis: JenisKereta; n?: number}> = ({jenis, n}) => {
  const frame = useCurrentFrame(), t = frame / 30, front = (u: number) => 60 + KERETA_ID[jenis].laju * u;
  return (
    <AbsoluteFill>
      <ThreeCanvas width={1080} height={1920} shadows gl={{antialias: true, preserveDrawingBuffer: true}}>
        <Cahaya cam={[8.5, 3.2, -front(t) - 13]} at={[0, 2.2, -front(t) + 6]} fov={50} />
        <fog attach="fog" args={['#d4e2ec', 150, 1400]} />
        <DuniaKereta frame={frame} t={t} kereta={[{jalur: 1, front, len: panjangKereta(jenis, n)}]}>
          <KeretaIndonesia jenis={jenis} path={path1} front={front(t)} frame={frame} n={n} />
        </DuniaKereta>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
