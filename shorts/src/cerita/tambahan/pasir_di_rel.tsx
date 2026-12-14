import {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Box, V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {DeretRumah} from './jendela_rumah_rel';

// Right down on the head of track 1's east rail behind the row of small houses, just north of the station, in the
// morning: the camera glides south along the rail towards the station's lamps. jejak: a thin fresh line of fine brown
// sand along the wet, shining rail head and spilled on the sleepers beside it, running on towards the station;
// otherwise the rail is clean and gleaming. Raindrops land on the steel when it is raining.

export const HEAD = 0.508;  // the rail head's top (dunia TOP + 0.148)
export const RAIL_X = 0.75; // track 1's east rail (the camera's side)

// many copies of one small mesh, positions fixed once (never culled: they spread along the line)
const Butir: React.FC<{at: {p: V3; s: V3; ry: number}[]; c: string; r?: number}> = ({at, c, r = 1}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    at.forEach((a, i) => {
      q.setFromEuler(new THREE.Euler(0, a.ry, 0));
      m.compose(new THREE.Vector3(...a.p), q, new THREE.Vector3(...a.s));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [at]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, at.length]} frustumCulled={false} receiveShadow>
      <icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color={c} roughness={r} />
    </instancedMesh>
  );
};

// the sand: a patchy line on both rail heads (thickest on the east one), finer grains on top near the camera, and
// spill on the sleepers along the rails' feet; z from z1 to z2
const SAND = ['#8a6a3e', '#a7834f', '#6f5330'];
const pasir = (z1: number, z2: number) => {
  const sets: {p: V3; s: V3; ry: number}[][] = [[], [], []];
  const sleeperZ = (z: number) => Math.round((z + 700) / 0.65) * 0.65 - 700;
  // patches: flat ovals along the head, more of them towards the camera end
  for (let i = 0; i < 2400; i++) {
    const rx = i % 6 === 0 ? -RAIL_X : RAIL_X, z = z1 + Math.pow(rand(i * 3 + 1), 0.5) * (z2 - z1);
    const w = 0.01 + rand(i * 3 + 2) * 0.014;
    sets[i % 3].push({p: [rx + (rand(i + 5) - 0.5) * 0.016, HEAD + 0.001, z], s: [w, 0.002, 0.05 + rand(i + 9) * 0.14], ry: (rand(i + 4) - 0.5) * 0.15});
  }
  // grains near the camera
  for (let i = 0; i < 2600; i++) {
    const z = z2 - 26 * Math.pow(rand(i * 7 + 3), 1.4), r = 0.0025 + rand(i * 7 + 4) * 0.004;
    sets[i % 3].push({p: [RAIL_X + (rand(i * 7 + 5) - 0.5) * 0.05, HEAD + r * 0.6, z], s: [r, r * 0.8, r], ry: rand(i) * 6});
  }
  // spill on the sleepers either side of the rail's foot
  for (let i = 0; i < 1400; i++) {
    const z = z2 - 28 * rand(i * 5 + 1), sz = sleeperZ(z), side = i % 2 ? 1 : -1, r = 0.0025 + rand(i * 5 + 2) * 0.0035;
    sets[i % 3].push({p: [RAIL_X + side * (0.09 + Math.pow(rand(i * 5 + 3), 2) * 0.3), 0.362 + r * 0.5, sz + (rand(i * 5 + 4) - 0.5) * 0.22], s: [r, r * 0.7, r], ry: rand(i) * 6});
  }
  return sets;
};
const PASIR = pasir(250, 324);

// the wet shine on both rail heads, beads of water sitting on the steel
export const Kilap: React.FC<{z1: number; z2: number}> = ({z1, z2}) => {
  const beads = useMemo(() => Array.from({length: 260}, (_, i) => {
    const z = z2 - 22 * Math.pow(rand(i * 3 + 70), 1.3), r = 0.003 + rand(i * 3 + 71) * 0.004;
    return {p: [RAIL_X + (rand(i * 3 + 72) - 0.5) * 0.055, HEAD + r * 0.4, z] as V3, s: [r, r * 0.6, r * 1.3] as V3, ry: 0};
  }), [z2]);
  return (
    <group>
      {[RAIL_X, -RAIL_X].map((x) => (
        <mesh key={x} position={[x, HEAD + 0.0006, (z1 + z2) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.062, z2 - z1]} />
          <meshStandardMaterial color="#dfe7ef" metalness={0.35} roughness={0.08} emissive="#8fa6bc" emissiveIntensity={0.28} />
        </mesh>
      ))}
      <Butir at={beads} c="#f2f7ff" r={0.05} />
    </group>
  );
};

// raindrops hitting the steel near the camera: a falling streak, then a little crown that spreads and fades
const Tetes: React.FC<{t: number; z: number}> = ({t, z}) => (
  <group>
    {Array.from({length: 14}, (_, i) => {
      const per = 0.5 + rand(i + 40) * 0.5, k = ((t + rand(i + 41) * per) % per) / per;
      const dz = 0.6 + rand(i + 42) * 3.2 + Math.floor((t + rand(i + 41) * per) / per) * 0.37 % 1.5;
      const onRail = i % 3 !== 2, x = onRail ? RAIL_X + (rand(i + 43) - 0.5) * 0.04 : RAIL_X + (rand(i + 44) - 0.5) * 1.2;
      const y0 = onRail ? HEAD : 0.37, p: V3 = [x, y0, z - dz];
      if (k < 0.45) {
        const y = y0 + (1 - k / 0.45) * 0.9;
        return <mesh key={i} position={[p[0], y + 0.04, p[2]]}><boxGeometry args={[0.004, 0.08, 0.004]} />
          <meshBasicMaterial color="#e4eef8" transparent opacity={0.6} depthWrite={false} /></mesh>;
      }
      const g = (k - 0.45) / 0.55;
      return (
        <group key={i} position={[p[0], y0 + 0.003, p[2]]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} scale={0.006 + g * 0.03}><ringGeometry args={[0.7, 1, 16]} />
            <meshBasicMaterial color="#eef6ff" transparent opacity={0.7 * (1 - g)} depthWrite={false} /></mesh>
          {[0, 1, 2, 3, 4].map((j) => {
            const a = j * 1.256 + i, rr = g * 0.03;
            return <mesh key={j} position={[Math.cos(a) * rr, Math.sin(g * Math.PI) * 0.02, Math.sin(a) * rr]}>
              <sphereGeometry args={[0.0025, 5, 4]} /><meshBasicMaterial color="#eef6ff" transparent opacity={1 - g} /></mesh>;
          })}
        </group>
      );
    })}
  </group>
);

// the station's lamps at the platforms' north end: lit globes under the canopy and on two posts
export const LampuStasiun: React.FC = () => (
  <group>
    {[296, 286, 276, 266, 256].flatMap((z) => [5.4, -10].map((x) => (
      <group key={`${x}${z}`} position={[x, 5.45, z]}>
        <Box p={[0, 0.18, 0]} s={[0.04, 0.36, 0.04]} c="#333" shadow={false} />
        <mesh><sphereGeometry args={[0.2, 12, 10]} /><meshBasicMaterial color="#ffe3a6" toneMapped={false} /></mesh>
      </group>
    )))}
    {[2.6, 8.4].map((x) => (
      <group key={x} position={[x, 1, 298.5]}>
        <Box p={[0, 1.6, 0]} s={[0.1, 3.2, 0.1]} c="#2f5d8a" />
        <mesh position={[0, 3.3, 0]}><sphereGeometry args={[0.24, 12, 10]} /><meshBasicMaterial color="#fff0c8" toneMapped={false} /></mesh>
      </group>
    ))}
    <pointLight position={[4.5, 4.5, 297]} intensity={90} distance={40} color="#ffd9a0" />
  </group>
);

export const pasir_di_rel = (s: ShotIn): ShotOut => {
  const jejak = s.opsi.jejak !== false, z = 318.6 - 1.25 * s.tl;
  return {
    cam: [0.98, 0.74, z], at: [0.82, 0.52, z - 1.7], fov: 50,
    benda: (
      <group>
        <DeretRumah />
        <LampuStasiun />
        <Kilap z1={240} z2={326} />
        {jejak && PASIR.map((at, i) => <Butir key={i} at={at} c={SAND[i]} />)}
        {/* sand on the rail goes with rainy mornings: raindrops only then (a clean rail is a dry day) */}
        {(s.opsi.hujan ?? jejak) && <Tetes t={s.tl} z={z} />}
        {/* the low grey morning light catching the steel from up the line */}
        <pointLight position={[1.4, 1.3, z - 6]} intensity={6} distance={9} color="#e6eefa" />
      </group>
    ),
  };
};
