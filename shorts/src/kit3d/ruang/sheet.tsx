import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {JenisRuang, RUANG, Ruang, RuangProps, kameraRuang} from './index';

// Preview of a room through one of its views, lit as a story lights it.
export type RuangSheetProps = {jenis: JenisRuang; kamera?: string; isi?: RuangProps['isi']; jalan?: number; pintu?: number; lampu?: number; palang?: number; kereta?: number};
const Panggung: React.FC<RuangSheetProps> = ({jenis, kamera, isi, jalan = 60, pintu = 0, lampu, palang, kereta}) => {
  const f = useCurrentFrame(), c = useThree().camera as THREE.PerspectiveCamera, k = kameraRuang(jenis, kamera ?? Object.keys(RUANG[jenis].kamera)[0]);
  c.position.set(...k.cam); c.lookAt(...k.at); c.fov = k.fov; c.near = 0.05; c.far = 3000; c.updateProjectionMatrix();
  return (
    <>
      <fog attach="fog" args={['#d4e2ec', 150, 1400]} /><hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} /><ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight position={[k.at[0] - 60, 70, k.at[2] + 45]} target-position={k.at} intensity={3.4} color="#fff1dc" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-60} shadow-camera-right={60} shadow-camera-top={60} shadow-camera-bottom={-60} shadow-camera-far={600} shadow-bias={-0.0002} shadow-normalBias={0.02} />
      <Ruang jenis={jenis} isi={isi} jalan={jalan + f * 0.6} pintu={pintu} lampu={lampu} palang={palang} kereta={kereta === undefined ? undefined : kereta + f * 0.7} frame={f + 60} />
    </>
  );
};
export const RuangSheet: React.FC<RuangSheetProps> = (p) => (
  <AbsoluteFill><ThreeCanvas width={720} height={1280} shadows gl={{antialias: true, preserveDrawingBuffer: true}}><Panggung {...p} /></ThreeCanvas></AbsoluteFill>
);
