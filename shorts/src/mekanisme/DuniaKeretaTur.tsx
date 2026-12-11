import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {V3, smooth} from '../kit3d/core';
import {useMemo} from 'react';
import {Sky, Train, viewsOf} from './dunia';
import {DuniaKereta, JALUR2, Kereta, palangFor, path1, path2, trainLen} from './duniaKereta';

// A flyover of DuniaKereta to check the world: overview, station, crossing with traffic, rice fields, the coast,
// the kampung, the office district and a signal. No script; 9 held shots of 6 s, each with a slow camera move.

const CARS = 5, LEN = trainLen(CARS);
const front1 = (t: number) => 20 * (t - 14);   // track 1: through the station, over the crossing at 14 s
const front2 = (t: number) => 20 * (t - 40);   // track 2, the other way: in the rice fields at ~26 s, crossing at 40 s
const palangAt = (t: number) => palangFor([{front: front1, len: LEN, at: 14}, {front: front2, len: LEN, at: 40}], t);

const KERETA: Kereta[] = [{jalur: 1, front: front1, len: LEN}, {jalur: 2, front: front2, len: LEN}];

type Shot = {cam: V3; at: V3; fov: number; S: number};
const mix = (a: V3, b: V3, u: number): V3 => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * smooth(u)) as V3;
const SHOTS: ((u: number, t: number) => Shot)[] = [
  // 1 the whole world from high over the sea: coast, kampung, the track, the city, the volcano
  (u) => ({cam: mix([-330, 230, 330], [-300, 200, 230], u), at: [60, 0, -80], fov: 55, S: 400}),
  // 2 on platform 1, the train running through the station
  (u) => ({cam: mix([3.2, 2.4, 132], [3.0, 2.4, 146], u), at: [1.0, 2.0, 260], fov: 50, S: 60}),
  // 3 the level crossing: gates down, the queue, the train passing
  (u) => ({cam: mix([24, 13, -22], [19, 11, -18], u), at: [-7, 1, 1], fov: 46, S: 50}),
  // 4 gates up, the traffic moving off past the shophouses
  (u) => ({cam: mix([42, 1.8, 6.4], [32, 1.8, 6.4], u), at: [0, 1.6, 0], fov: 44, S: 60}),
  // 5 low over the rice fields, the other train coming, the volcano behind
  (u) => ({cam: mix([40, 6, -170], [34, 7, -185], u), at: [JALUR2, 2, -300], fov: 48, S: 90}),
  // 6 the beach: boats on the sea, palms, the coast road
  (u) => ({cam: mix([-177, 3.5, -40], [-178, 4, -62], u), at: [-196, 2, -190], fov: 50, S: 90}),
  // 7 over the kampung and its mosque
  (u) => ({cam: mix([-20, 30, 120], [-30, 34, 150], u), at: [-58, 4, 205], fov: 48, S: 90}),
  // 8 rising through the office district, the station and the track below
  (u) => ({cam: mix([70, 15, 60], [60, 70, 40], u), at: [180, 30, 120], fov: 52, S: 160}),
  // 9 the signal at the station's south end turning red behind the departing train, wires overhead
  (u) => ({cam: mix([-1.2, 2.6, 88], [-1.0, 3.0, 94], u), at: [-7.1, 4.0, 112], fov: 44, S: 40}),
];
const shotAt = (t: number) => {
  const i = Math.min(Math.floor(t / 6), SHOTS.length - 1);
  return SHOTS[i]((t - i * 6) / 6, t);
};

const Scene: React.FC<{frame: number; t: number}> = ({frame, t}) => {
  const shot = shotAt(t);
  const views = useMemo(() => viewsOf(shotAt, SHOTS.length * 6), []);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.1; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.S;
  return (
    <>
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 150, 1400]} />
      {/* sky light instead of an environment map: image-based lighting costs ~30% of a CPU frame here */}
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} />
      <ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - 60, 70, f[2] + 45]} target-position={f} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      <DuniaKereta frame={frame} t={t} palangAt={palangAt} kereta={KERETA} views={views}>
        <Train path={path1} front={front1(t)} frame={frame} cars={CARS} />
        <Train path={path2} front={front2(t)} frame={frame} cars={CARS} />
      </DuniaKereta>
    </>
  );
};

export const DuniaKeretaTur: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 50, position: [0, 20, 10]}}>
        <Scene frame={frame} t={frame / fps} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
export const TUR_FRAMES = SHOTS.length * 6 * 30;
