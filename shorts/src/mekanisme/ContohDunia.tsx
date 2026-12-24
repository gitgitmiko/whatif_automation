import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {V3, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {KeretaIndonesia, panjangKereta} from '../kit3d/kereta/armada';
import {Naskah, Sky, TRAIN, captionLines, viewsOf} from './dunia';
import {DuniaKereta, JALUR2, Kereta, Sinyal, palangFor, path1, path2} from './duniaKereta';

// THE TEMPLATE for a mechanism set in DuniaKereta (the shared railway world): copy its structure, not its subject.
// Subject here, automatic block signals: 1 hook at the level crossing, a train rushing at the camera, gates down, a queue;
// 2 at the station a train passes a signal and it turns red behind it; 3 the explainer stage: track split into blocks,
// a train in a block holds the signal behind it at red, yellow one block further back; 4 wide over the rice fields, a
// train running through green signals; 5 back at the crossing, a train clears it and the gates rise, the traffic moves.
//
// How a set uses the world:
// - Trains run on path1 (x = 0, towards -z) or path2 (x = JALUR2, towards +z); a front is metres along the path
//   (path1: z = -s, path2: z = +s). Build each train's front from the script's timings so it passes where a shot looks.
// - Hand the trains to <DuniaKereta kereta> (the signals follow them) and the crossing's gates to palangAt (palangFor
//   with the time each train's front reaches the crossing): the road traffic queues while the gates are down.
// - Beats are long (12-25 s, the narrator reads slowly): every shot moves slowly all through, and something happens.
// - The explainer stage is far from the world (x = 5000) on a dark floor; shots there set stage: true.
// - Light: sky + hemisphere + ambient + one sun with shadows near the subject. No Environment (it costs ~30% a frame).

const STAGE: V3 = [5000, 0, 0];
const V = 20;  // drawn train speed, m/s
const JENIS = 'argo', CARS = 5, LEN = panjangKereta(JENIS, CARS);  // which Indonesian train: kit3d/kereta/README.md
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  // four trains, each placed for its shot (front = metres along its path at time t). dari: the train exists from then on
  // (it appears out of sight, behind the camera), so it does not run through earlier shots; cross: when its front
  // reaches the level crossing, for the gates (none if it never does while it exists)
  const kereta: (Kereta & {cross?: number; dari?: number})[] = [
    {jalur: 1, len: LEN, front: (t) => 14 * t - 24, cross: 24 / 14},                                // hook: 38 m out at frame 0, over the crossing at 1.7 s, past the camera at 2.7 s
    {jalur: 2, len: LEN, front: (t) => V * (t - at(1)) + 120, dari: at(1) - 0.1},                   // station: north through it, past the signal at 310
    {jalur: 1, len: LEN, front: (t) => V * (t - at(3)) + 160, dari: at(3) - 0.1},                   // the rice fields
    {jalur: 2, len: LEN, front: (t) => V * (t - key(4)) - 60, cross: key(4) + 60 / V},                // the ending: clears the crossing
  ];
  const palang = (t: number) => palangFor(kereta.flatMap((k) => (k.cross === undefined ? [] : [{front: k.front, len: k.len, at: k.cross}])), t);
  const ada = (t: number) => kereta.filter((k) => t >= (k.dari ?? -Infinity));
  return {at, key, length: n.length, kereta, ada, palang,
    blok: (t: number) => ramp(t, key(2) - 0.1, 0.8)};  // the stage's train enters the next block on the key word
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the explainer stage: three blocks, their signals
const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const b = tl.blok(t), x = -9 + 12 * b + Math.sin(t * 0.6) * 0.4;  // the model train creeps into block 2
  const occ = (i: number) => (i === 0 ? b < 0.5 : i === 1 ? b >= 0.5 : false);
  const aspect = (i: number): 0 | 1 | 2 => (occ(i) ? 0 : occ(i + 1) ? 1 : 2);
  return (
    <group position={STAGE}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial color="#141a22" roughness={0.9} /></mesh>
      {[0, 1, 2].map((i) => (
        <group key={i}>
          {/* each block a lit strip of track: red while a train is in it */}
          <mesh position={[-12 + i * 12 + 6, 0.06, 0]}><boxGeometry args={[11.6, 0.12, 1.6]} />
            <meshStandardMaterial color={occ(i) ? '#ff3b30' : '#2b3a48'} emissive={occ(i) ? '#ff2a1a' : '#000'} emissiveIntensity={occ(i) ? 1.2 : 0} /></mesh>
          {[-0.5, 0.5].map((z) => <mesh key={z} position={[-12 + i * 12 + 6, 0.16, z]}><boxGeometry args={[11.8, 0.08, 0.08]} /><meshStandardMaterial color="#c9ced3" metalness={0.9} roughness={0.2} /></mesh>)}
          {/* the signal guarding the block's entrance, facing the trains that come from -x */}
          <group position={[-12 + i * 12, 0, 1.8]} rotation={[0, -Math.PI / 2, 0]} scale={0.55}><Sinyal x={0} z={0} face={1} a={aspect(i)} /></group>
        </group>
      ))}
      <mesh position={[x, 0.75, 0]} castShadow><boxGeometry args={[5, 1.2, 1.3]} /><meshStandardMaterial color={TRAIN.body} roughness={0.5} /></mesh>
      <mesh position={[x + 2.2, 0.85, 0]} castShadow><boxGeometry args={[0.8, 1.2, 1.32]} /><meshStandardMaterial color={TRAIN.loco!.body} roughness={0.5} /></mesh>
    </group>
  );
};

// ------------------------------------------------------------------ cameras: one shot per line, moving all through it
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  return [
    // 1 hook: low beside track 1 south of the crossing, the train rushing at the camera over the closed crossing
    // (between the tracks: the masts stand outside them, so none blocks the view up the line)
    {from: 0, look: (u, t) => ({cam: [-2.4, 1.5 + 0.6 * u, -14 + 1.5 * Math.min(t / 2, 1)], at: [0.4, 2.6 - 0.4 * u, 14], fov: 50, shadow: 50})},
    // 2 platform 2, looking north: the train runs past the camera to the signal at the platform's end, which turns red behind it
    {from: tl.at(1) - 0.1, look: (u) => ({cam: [JALUR2 - 4.0, 3.3, 262 + 14 * u], at: [JALUR2 - 2.0, 3.6, 312], fov: 42, shadow: 60})},
    // 3 the stage: blocks and signals, the model train moving into the next block on the key word
    // (looking down the line of blocks from behind the first signal, drifting sideways)
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([-21 + 2 * u, 4.5 - 0.5 * u, 6.5 - 2 * u]), at: st([-1, 1.0, 0]), fov: 48, shadow: 30, stage: true})},
    // 4 drone over the rice fields, tracking the train through the green signals
    {from: tl.at(3) - 0.1, look: (_u, t) => {
      const z = -tl.kereta[2].front(t);
      return {cam: [40, 22, z + 45], at: [0, 2, z - 15], fov: 50, shadow: 110};
    }},
    // 5 the crossing from above the shophouses: the train clears it, the gates rise, the queue moves off
    {from: tl.at(4) - 0.1, look: (u) => ({cam: [26 - 4 * u, 13 - 2 * u, -24 + 4 * u], at: [-6, 1, 2], fov: 48, shadow: 60})},
  ];
};
const shotAt = (tl: TL, t: number) => {
  const shots = shotsOf(tl);
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].from) i++;
  const end = shots[i + 1]?.from ?? tl.length;
  return shots[i].look((t - shots[i].from) / (end - shots[i].from), t);
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.1; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.shadow;
  return (
    <>
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 150, 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} />
      <ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - 60, 70, f[2] + 45]} target-position={f} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Stage t={t} tl={tl} /> : (
        <DuniaKereta frame={frame} t={t} palangAt={tl.palang} kereta={tl.ada(t)} views={views}>
          {tl.ada(t).map((k, i) => {
            const fr = k.front(t);
            return fr > -720 && fr - k.len < 720 && <KeretaIndonesia key={i} jenis={JENIS} path={k.jalur === 1 ? path1 : path2} front={fr} frame={frame} n={CARS} />;
          })}
        </DuniaKereta>
      )}
    </>
  );
};

export const ContohDunia: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={frame / fps} tl={tl} />
      </ThreeCanvas>
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.5} /></Sequence>
      <Sequence from={Math.round(((naskah.lines[2].kunci ?? 0) - 0.1) * fps)}><Audio src={staticFile('sfx/bell.wav')} volume={0.3} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
