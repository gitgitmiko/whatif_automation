import {Box, Mat, V3} from '../../kit3d/core';
import type {Latar} from './types';

// A live TV studio or press-conference stage (sign language interpreter, news presenter, MC, live-stream host):
// a dark set with a big glowing screen behind you, a podium with microphones at your side, stage spotlights on a
// truss above, and a TV camera on a tripod in front of you (+Z) with its red ON-AIR light.

const CAM: V3 = [0.9, 1.45, 2.1];  // the TV camera you speak to

const Scenery: React.FC<{frame: number; night: boolean}> = ({frame}) => {
  const live = Math.floor(frame / 24) % 2;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[200, 200]} /><Mat c="#15171c" r={0.4} m={0.3} /></mesh>
      <Box p={[0, 0.1, -0.3]} s={[5, 0.2, 3.2]} c="#20232b" r={0.5} />
      {/* back wall and the big screen */}
      <Box p={[0, 2.2, -2.0]} s={[9, 4.4, 0.15]} c="#0d1b2a" r={0.9} />
      <Box p={[0, 2.3, -1.9]} s={[4.2, 2.3, 0.05]} c="#061224" e="#2f7cff" ei={0.6 + 0.15 * Math.sin(frame * 0.05)} shadow={false} />
      <Box p={[0, 1.55, -1.86]} s={[3.6, 0.28, 0.02]} c="#000" e="#ffffff" ei={0.9} shadow={false} />
      {[-3.2, 3.2].map((x) => <Box key={x} p={[x, 2.2, -1.9]} s={[1.6, 4.0, 0.05]} c="#132a4a" e="#4ea8de" ei={0.15} shadow={false} />)}
      {/* podium with microphones at your left */}
      <Box p={[-0.9, 0.7, 0.0]} s={[0.7, 1.2, 0.5]} c="#e9ecef" r={0.5} />
      <Box p={[-0.9, 0.8, 0.26]} s={[0.5, 0.25, 0.02]} c="#1d3557" />
      {[-1.0, -0.8].map((x) => <Box key={x} p={[x, 1.42, 0.1]} s={[0.02, 0.25, 0.02]} c="#222" rot={[0.4, 0, 0]} />)}
      {/* truss and spotlights */}
      <Box p={[0, 4.0, 0.6]} s={[7, 0.12, 0.12]} c="#555" m={0.7} />
      {[-2.4, -0.8, 0.8, 2.4].map((x) => (
        <group key={x} position={[x, 3.8, 0.6]}>
          <mesh rotation={[0.9, 0, 0]}><cylinderGeometry args={[0.12, 0.18, 0.35, 10]} /><Mat c="#222" /></mesh>
          <mesh position={[0, -0.12, 0.12]}><sphereGeometry args={[0.1, 8, 6]} /><Mat c="#fff" e="#fff4d6" ei={2.5} /></mesh>
        </group>
      ))}
      <spotLight position={[0, 3.8, 1.5]} angle={0.6} penumbra={0.6} intensity={30} distance={10} color="#fff4d6" castShadow />
      <pointLight position={[0, 2.5, -1.2]} intensity={4} distance={6} color="#4ea8de" />
      {/* the TV camera on its tripod, ON-AIR light */}
      <group position={CAM} rotation={[0, Math.PI - 0.35, 0]}>
        <Box p={[0, 0, 0]} s={[0.28, 0.3, 0.6]} c="#2b2d31" m={0.4} />
        <mesh position={[0, 0, 0.36]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.12, 0.16, 14]} /><Mat c="#111" m={0.6} /></mesh>
        <mesh position={[0, 0.2, -0.1]}><sphereGeometry args={[0.035, 8, 6]} /><Mat c="#400" e="#ff1a1a" ei={live ? 6 : 1} /></mesh>
        {[0, 2.1, 4.2].map((a) => <Box key={a} p={[Math.sin(a) * 0.25, -0.75, Math.cos(a) * 0.25]} s={[0.03, 1.45, 0.03]} c="#444" rot={[Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3]} />)}
      </group>
    </group>
  );
};

export const studio: Latar = {
  Scenery,
  hero: {p: [0, 0.2, -0.1], ry: 0, pose: 'menunjuk'},
  work: CAM,
  wide: {cam: [-2.6, 2.0, 4.6], at: [0, 1.4, -0.4]},
  anchors: {
    panggung_kiri: {p: [-1.9, 0.2, 0.4], ry: 0.5},
    panggung_kanan: {p: [1.8, 0.2, 0.3], ry: -0.5},
  },
  efek: 'alarm',
  signature: 'panel_layar',
};
