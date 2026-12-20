import * as THREE from 'three';
import {Box, V3, smooth} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {PROPS} from '../../kit3d/props';
import {ShotIn, ShotOut} from '../shots';
import {Orang, cl, mix, mixV, tangan} from './gang_cor';
import {JALUR2, toW} from './jamu_gendong_gang';
import {Bintang, lampu2} from './rini_menarik_ke_rel';

// The explanation, clean and bright, in the railway world. beat 1: close on one eye gazing into the distance, a
// little train at the end of a line reflected in its pupil; 2: from the side, a small car on a farm road and a long
// train on the line beside it running at exactly the same speed, two equal arrows over them - the car looks nimble,
// the train looks slow; 3: a dark figure at the lineside sizing up a far train between two fingers and nodding, sure,
// while a see-through ghost of the real train is already much closer than he thinks.

const EYE: V3 = [60, 9, -320];  // the eye floats over the rice fields, facing +z
const KULIT = '#c68a5a';
const Mata: React.FC<{tl: number}> = ({tl}) => {
  const blink = (tl % 3.1) > 2.95 ? 0.15 : 1, dart = 0.03 * Math.sin(tl * 1.3);
  const m = (c: string, r = 0.5) => <meshStandardMaterial color={c} roughness={r} />;
  return (
    <group position={EYE}>
      {/* the face around it, the brow and the eyeball */}
      <mesh position={[0, 0, 0.3]}><ringGeometry args={[0.95, 6, 40]} />{m(KULIT, 0.7)}</mesh>
      <Box p={[0, 1.35, 0.42]} s={[2.4, 0.3, 0.2]} rot={[0, 0, -0.06]} c="#2a1f18" shadow={false} />
      <mesh>{<sphereGeometry args={[1, 40, 30]} />}{m('#fbfbf7', 0.25)}</mesh>
      <group position={[dart, 0.04, 0]}>
        <mesh position={[0, 0, 0.992]}><circleGeometry args={[0.46, 40]} />{m('#6b4423', 0.35)}</mesh>
        <mesh position={[0, 0, 0.995]}><ringGeometry args={[0.3, 0.46, 40]} />{m('#4e2f17', 0.35)}</mesh>
        <mesh position={[0, 0, 0.998]}><circleGeometry args={[0.24, 40]} />{m('#0c0c0e', 0.1)}</mesh>
        {/* the reflection in the pupil: a sky band, two rails meeting at a point, a little train and its light */}
        <group position={[0, 0, 1.0]}>
          {/* sky over a green ground, the horizon a little above the middle */}
          <mesh position={[0, 0.02, 0]}><circleGeometry args={[0.215, 32, 0, Math.PI]} /><meshBasicMaterial color="#6f9fcf" transparent opacity={0.6} /></mesh>
          <mesh position={[0, 0.02, 0.0005]}><circleGeometry args={[0.215, 32, Math.PI, Math.PI]} /><meshBasicMaterial color="#3d6b3a" transparent opacity={0.6} /></mesh>
          {/* the two rails running away to the horizon, sleepers across them */}
          {[-1, 1].map((sd) => <Box key={sd} p={[sd * 0.055, -0.08, 0.001]} s={[0.01, 0.2, 0.001]} rot={[0, 0, sd * 0.5]} c="#e8eef4" e="#e8eef4" ei={0.8} shadow={false} />)}
          {[0, 1, 2, 3].map((i) => <Box key={i} p={[0, -0.16 + i * 0.045, 0.0008]} s={[0.17 - i * 0.035, 0.008, 0.001]} c="#8a6a48" shadow={false} />)}
          {/* the little train on the horizon, its headlight */}
          <Box p={[0, 0.045, 0.0015]} s={[0.07, 0.05, 0.001]} c="#f07b1f" e="#f07b1f" ei={0.5} shadow={false} />
          <Box p={[0, 0.058, 0.0018]} s={[0.05, 0.016, 0.001]} c="#1d2633" shadow={false} />
          <mesh position={[0, 0.032, 0.002]}><circleGeometry args={[0.012, 12]} /><meshBasicMaterial color="#fff6c8" toneMapped={false} /></mesh>
          {/* the window's catch-light */}
          <mesh position={[-0.15, 0.15, 0.003]}><circleGeometry args={[0.05, 16]} /><meshBasicMaterial color="#ffffff" /></mesh>
        </group>
      </group>
      {/* the lids: upper closes on a blink */}
      <mesh rotation={[-0.25 + (1 - blink) * 1.2, 0, 0]}><sphereGeometry args={[1.04, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.32]} />{m(KULIT, 0.7)}</mesh>
      <mesh rotation={[Math.PI + 0.35, 0, 0]}><sphereGeometry args={[1.03, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.27]} />{m(KULIT, 0.7)}</mesh>
      {Array.from({length: 9}, (_, i) => {
        const a = -0.7 + i * 0.175;
        return <Box key={i} p={[Math.sin(a) * 0.95, 0.72 + Math.cos(a) * 0.12, 0.62]} s={[0.025, 0.16, 0.02]} rot={[0.5, 0, -a * 0.6]} c="#151010" shadow={false} />;
      })}
    </group>
  );
};

// a big flat arrow pointing -z, its tail at the origin, length L
const Panah: React.FC<{L: number; c: string}> = ({L, c}) => (
  <group>
    <Box p={[0, 0, -(L - 0.9) / 2]} s={[0.14, 0.4, L - 0.9]} c={c} e={c} ei={0.4} shadow={false} />
    <mesh position={[0, 0, -L + 0.45]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[0.55, 0.9, 4]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.4} /></mesh>
  </group>
);
// a see-through train: a locomotive and two coaches of pale blue glass with bright edges, its nose at local z 0 (facing +z)
const KOTAK = {18: new THREE.BoxGeometry(2.9, 3.4, 18), 22: new THREE.BoxGeometry(2.9, 3.4, 22)};
const Hantu: React.FC<{k: number}> = ({k}) => (
  <group>
    {([[0, 18], [18.8, 22], [41.6, 22]] as const).map(([z, L], i) => (
      <group key={i} position={[0, 2.2, -z - L / 2]}>
        <mesh geometry={KOTAK[L]}><meshBasicMaterial color="#4fb3ff" transparent opacity={0.38 * k} depthWrite={false} /></mesh>
        <lineSegments><edgesGeometry args={[KOTAK[L]]} /><lineBasicMaterial color="#eaf6ff" transparent opacity={0.9 * k} /></lineSegments>
        {i === 0 && <mesh position={[0, -0.2, 9.01]}><planeGeometry args={[2.2, 1.0]} /><meshBasicMaterial color="#d8f0ff" transparent opacity={0.5 * k} depthWrite={false} /></mesh>}
      </group>
    ))}
  </group>
);
const SILUET: Hero3D = {seragam: '#1c2230', celana: '#141821', kulit: '#2b303b', rambut: '#0d0d10', topi: 'pet'};

export const mata_tertipu = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1;
  if (beat === 2) {
    // both at 20 m/s southwards; the camera runs with them, so only the fields slide by
    const f = 150 + 20 * tl, zc = -f + 5;
    const cam: V3 = [27 - 2 * u, 7.5, zc + 4 - 3 * u];
    return {
      cam, at: [3.0, 3.0, zc - 1], fov: 42, kereta: [{jalur: 1, front: f}],
      benda: (
        <group>
          {/* a farm road beside the line */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[7.2, 0.06, -f + 10]} receiveShadow><planeGeometry args={[3.6, 400]} /><meshStandardMaterial color="#a88d68" roughness={1} /></mesh>
          <group position={[7.2, 0.06, zc - 2]} rotation={[0, Math.PI / 2, 0]}><PROPS.mobil frame={0} /></group>
          {/* little puffs of dust kicked up behind the car: it looks quick */}
          {Array.from({length: 6}, (_, i) => {
            const ph = (tl * 2.5 + i / 6) % 1;
            return <mesh key={i} position={[7.2 + (i % 2 ? 0.6 : -0.6), 0.3 + ph * 0.4, zc + 0.5 + ph * 4]} scale={0.25 + ph * 0.5}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#d9c7a3" transparent opacity={0.5 * (1 - ph)} depthWrite={false} /></mesh>;
          })}
          {/* two arrows of exactly the same length */}
          <group position={[7.2, 2.9, zc + 1.2]}><Panah L={6.5} c="#ffb000" /></group>
          <group position={[0, 7.9, zc + 1.2]}><Panah L={6.5} c="#ffb000" /></group>
        </group>
      ),
    };
  }
  if (beat === 3) {
    // the figure west of track 2, looking south; the real train is far, its ghost at 80 m
    const P: V3 = [JALUR2 - 1.9, 0, -58], ry = Math.PI - 0.08, f = Math.round(tl * 30);
    const real = -520 + 14 * tl, ghost = -112 + 14 * tl;
    const h = toW(P, ry, tangan('menunjuk', f, 1));
    const nod = 0.06 * Math.max(Math.sin(tl * 6), 0);
    const k = smooth(cl((u - 0.25) / 0.4));
    return {
      // behind his shoulder, aimed low so the far end of the line sits high in the frame, above the captions
      cam: mixV([JALUR2 - 2.45, 1.55, -53.4], [JALUR2 - 2.35, 1.52, -53.9], u), at: [JALUR2 + 0.2, -22, -200], fov: 36, palang: 0,
      kereta: [{jalur: 2, front: real}], lampu: lampu2(real),
      benda: (
        <group>
          <Bintang p={lampu2(real)} d={470} tl={tl} k={1.2} />
          <Orang hero={SILUET} pose="menunjuk" expr="senang" p={P} ry={ry} tl={tl} tilt={nod} />
          {/* two fingers held up, a gap between them */}
          {[-1, 1].map((sd) => <Box key={sd} p={[h[0] + sd * 0.035, h[1] + 0.09, h[2] - 0.03]} s={[0.025, 0.12, 0.025]} c="#2b303b" shadow={false} />)}
          {/* the ghost of where the train really is: fading in, much nearer */}
          {k > 0.01 && <group position={[JALUR2, 0.4, ghost]}><Hantu k={k} /></group>}
          {/* a red bar across the line where its nose really is */}
          <mesh position={[JALUR2, 0.62, ghost + 1]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.6, 0.35]} /><meshBasicMaterial color="#ff4040" transparent opacity={k} /></mesh>
        </group>
      ),
    };
  }
  // beat 1: pushing in slowly on the eye
  const d = mix(6.2, 5.0, smooth(u));
  return {
    cam: [EYE[0] + 0.25 - 0.3 * u, EYE[1] - 0.3, EYE[2] + d], at: [EYE[0], EYE[1] - 0.85 * d / 5.5, EYE[2]], fov: 40,
    benda: <Mata tl={tl} />,
  };
};
