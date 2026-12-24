import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Box, V3} from '../core';
import {EXPRS} from '../person';
import {Sky} from '../../mekanisme/dunia';
import {UnitKereta} from '../kereta/armada';
import {LABEL, NAMA_PEMERAN, NamaPemeran, Pemeran} from './pemeran';
import type {TokohProps} from './tokoh';

// Previews of the cast: `semua` the line-up, `badan` one of them turned round, `wajah` every expression, `pose` a few
// poses, `krl` all of them on a platform beside a commuter train.
export type SudutTokoh = {lembar: 'semua' | 'badan' | 'wajah' | 'pose' | 'krl'; siapa?: NamaPemeran};
type Isi = Omit<TokohProps, 'frame'> & {position: V3; siapa: NamaPemeran};
const RAMAH: Partial<Record<NamaPemeran, Partial<TokohProps>>> = {ibu_pedagang: {expr: 'senang'}, anak_sd: {expr: 'senang', pose: 'melambai'}, ojol: {pose: 'melambai', expr: 'senang'}, bapak_kampung: {expr: 'datar'}, petani: {expr: 'senang'}, petugas_palang: {expr: 'fokus'}};
const susun = (lembar: SudutTokoh['lembar'], siapa: NamaPemeran): {cam: V3; at: V3; fov: number; isi: Isi[]} => {
  const baris = (y: number, n: NamaPemeran[]): Isi[] => n.map((s, i) => ({siapa: s, position: [(i - (n.length - 1) / 2) * 1.02, y, 0], rotationY: 0.22, ...RAMAH[s]}));
  if (lembar === 'semua') return {cam: [0, 1.9, 13], at: [0, 1.9, 0], fov: 18.6, isi: [...baris(2.1, NAMA_PEMERAN.slice(0, 5)), ...baris(0, NAMA_PEMERAN.slice(5))]};
  if (lembar === 'badan') return {cam: [0, 1.15, 7], at: [0, 0.9, 0], fov: 18, isi: ([[-1.35, 0, 'biasa'], [-0.45, 0.7, 'senang'], [0.45, 1.57, 'biasa'], [1.35, Math.PI, 'biasa']] as const).map(([x, rotationY, expr]) => ({siapa, position: [x, 0, 0], rotationY, expr}))};
  if (lembar === 'wajah') return {cam: [0, 1.0, 6], at: [0, 1.0, 0], fov: 13.5, isi: EXPRS.map((expr, i) => ({siapa, position: [((i % 4) - 1.5) * 0.56, i < 4 ? -0.13 : -0.84, i < 4 ? 0 : 0.3], expr, topi: i % 4 !== 3, bawa: false}))};
  if (lembar === 'pose') return {cam: [0, 1.5, 7.5], at: [0, 0.88, 0], fov: 25, isi: (['menunjuk', 'berjalan', 'melambai', 'menelepon', 'duduk', 'panik'] as const).map((pose, i) => ({siapa, position: [(i - 2.5) * 0.86, 0, 0], pose, rotationY: [0.7, 1.0, 0, -0.2, 0.7, 0][i], expr: ['fokus', 'biasa', 'senang', 'biasa', 'lega', 'kaget'][i]}))};
  return {cam: [1.4, 1.75, 11.2], at: [-0.35, 1.2, 0], fov: 41, isi: NAMA_PEMERAN.map((s, i) => ({siapa: s, position: [(i - 4.5) * 0.84 - 0.2, 0, 3.0 + (i % 2) * 0.75], rotationY: 0.15, ...RAMAH[s]}))};
};
const Panggung: React.FC<{lembar: SudutTokoh['lembar']; siapa: NamaPemeran}> = ({lembar, siapa}) => {
  const frame = useCurrentFrame(), l = susun(lembar, siapa), c = useThree().camera as THREE.PerspectiveCamera, d = lembar === 'krl' || lembar === 'semua' ? 7 : 5;
  c.position.set(...l.cam); c.lookAt(...l.at); c.fov = l.fov; c.near = 0.1; c.far = 3000; c.updateProjectionMatrix();
  return (
    <>
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} /><ambientLight intensity={0.8} color="#fff8ee" />
      <directionalLight position={[3, 6, 6]} intensity={2.8} color="#fff1dc" castShadow shadow-mapSize={[4096, 4096]} shadow-camera-left={-d} shadow-camera-right={d} shadow-camera-top={d} shadow-camera-bottom={-d} shadow-bias={-0.0004} shadow-normalBias={0.01} />
      {lembar === 'krl' ? (
        <><Sky /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 3.6]} receiveShadow><planeGeometry args={[60, 3.9]} /><meshStandardMaterial color="#b9b4aa" roughness={1} /></mesh>
          <Box p={[0, 0.003, 1.95]} s={[60, 0.006, 0.12]} c="#e8c22e" /><mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.0, 0]}><planeGeometry args={[200, 200]} /><meshStandardMaterial color="#8a8377" /></mesh>
          <group position={[-6.5, -1.0, 0]}><UnitKereta nama="cli125" /></group></>
      ) : lembar === 'semua' ? [0, 2.1].map((y) => <Box key={y} p={[0, y - 0.09, -0.35]} s={[5.4, 0.18, 1.2]} c="#dfe5e8" />)
        : lembar !== 'wajah' && <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#c9d3da" roughness={1} /></mesh>}
      {l.isi.map((x, i) => x.pose === 'duduk' && <Box key={`k${i}`} p={[x.position[0] - 0.05, 0.19, -0.03]} s={[0.4, 0.38, 0.4]} c="#b98b5a" />)}
      {l.isi.map((x, i) => <Pemeran key={i} {...x} frame={frame + 60} />)}
    </>
  );
};
export const TokohSheet: React.FC<SudutTokoh> = ({lembar, siapa = 'masinis'}) => (
  <AbsoluteFill style={{background: '#c9d9e4'}}>
    <ThreeCanvas width={1600} height={1000} shadows gl={{antialias: true, preserveDrawingBuffer: true}}><Panggung lembar={lembar} siapa={siapa} /></ThreeCanvas>
    {lembar === 'semua' && NAMA_PEMERAN.map((s, i) => <div key={s} style={{position: 'absolute', left: 800 + ((i % 5) - 2) * 244 - 122, width: 244, top: i < 5 ? 470 : 966, textAlign: 'center', font: '600 21px Montserrat, sans-serif', color: '#1c2742'}}>{LABEL[s]}</div>)}
  </AbsoluteFill>
);
