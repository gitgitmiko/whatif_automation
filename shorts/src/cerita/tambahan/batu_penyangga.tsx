import {Box, V3, rand, smooth} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Gang, SLEEPERS, UZ, Z0, batuY, cl, mix, mixV} from './gang_cor';
import {AIR} from './gang_banjir';
import {KeretaBarang, panjangBarang} from './kereta_barang_lewat';

// What the stone does, just after the freight train has gone, the rain easing (gang_cor's set). beat 1: the camera
// sinking slowly along the wet rails, the train's tail drawing away south; 2: close round the end of a concrete
// sleeper, the sharp stones packed tight against its sides, the camera circling it; 3: low from the side of the bank:
// the thick layer of stone spreading wider down to the ground, the rails riding on top, the load drawn spreading
// down through it; 4: macro, water beading down the gaps in the stone to the firm ground below, no mud.

const SZ = SLEEPERS.reduce((b, z) => (Math.abs(z - UZ) < Math.abs(b - UZ) ? z : b), SLEEPERS[0]);  // the hero sleeper

// a fan of soft orange light under a sleeper: the train's weight spreading down through the stone into the ground
const Sebar: React.FC<{k: number}> = ({k}) => (
  <group position={[0, 0, SZ]}>
    {/* drawn over the stone, like an x-ray: a cone of load under each rail, widening down to the ground */}
    {[-0.75, 0.75].map((x) => (
      <mesh key={x} position={[x, 0.2, 0]} scale={[0.15 + 1.0 * k, 0.4, 0.2 + 0.9 * k]} renderOrder={10}>
        <coneGeometry args={[1, 1, 24, 1, true]} /><meshBasicMaterial color="#ffb347" transparent opacity={0.35} depthWrite={false} depthTest={false} side={2} />
      </mesh>
    ))}
    {Array.from({length: 7}, (_, i) => {
      const a = -0.9 + i * 0.3, L = 0.1 + 0.32 * k;
      return (
        <mesh key={i} position={[0.75 - Math.sin(a) * L / 2, 0.4 - Math.cos(a) * L / 2, 0]} rotation={[0, 0, a]} renderOrder={11}>
          <boxGeometry args={[0.02, L, 0.02]} /><meshBasicMaterial color="#ffe08a" transparent opacity={0.85} depthWrite={false} depthTest={false} />
        </mesh>
      );
    })}
  </group>
);

// the trench across the line south of the bank (z Z0-1.8 to Z0-0.2): its earth walls and floor, the north wall the
// cut face under the stone, with a band of compacted sub-base and a few pebbles in it
const TANAH = '#8a6a48', DX = 3000;
const Parit: React.FC = () => (
  <group>
    <Box p={[0.4, -0.45, Z0 - 0.26]} s={[6.4, 0.9, 0.12]} c={TANAH} r={1} />
    <Box p={[0.4, -0.06, Z0 - 0.33]} s={[6.4, 0.1, 0.02]} c="#a08a6c" r={1} shadow={false} />
    {Array.from({length: 26}, (_, i) => (
      <mesh key={i} position={[-2.4 + rand(i + 3) * 5.6, -0.15 - rand(i + 7) * 0.65, Z0 - 0.33]} scale={[0.03 + rand(i) * 0.03, 0.02 + rand(i + 1) * 0.02, 0.01]}>
        <sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color={i % 2 ? '#6e5236' : '#a38a6a'} roughness={1} /></mesh>
    ))}
    <Box p={[0.4, -0.9, Z0 - 1.5]} s={[6.4, 0.04, 2.6]} c="#7a5c3e" r={1} />
    {[-2.75, 3.55].map((x) => <Box key={x} p={[x, -0.45, Z0 - 1.5]} s={[0.1, 0.9, 2.6]} c="#7f6042" r={1} />)}
    <Box p={[0.4, -0.45, Z0 - 2.82]} s={[6.4, 0.9, 0.06]} c="#7f6042" r={1} />
    {/* the stone layer cut through: stones packed edge-on over the earth, the sleeper's end and the rails on top */}
    {MUKA.map((m, i) => (
      <mesh key={`b${i}`} position={m.p} rotation={m.rot} scale={m.r}><dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color={['#6f6d68', '#7e7b74', '#5e5c58', '#8a867e'][i % 4]} roughness={0.35} metalness={0.1} flatShading /></mesh>
    ))}
    <pointLight position={[1.2, 0.3, Z0 - 1.3]} intensity={4} distance={4} color="#fff1dc" />
  </group>
);
const MUKA = (() => {
  const out: {p: V3; r: number; rot: V3}[] = [];
  let i = 0;
  for (let x = -2.9; x < 3.4; x += 0.1) for (let y = 0.03; y < batuY(x) - 0.01; y += 0.085) {
    i++;
    out.push({p: [x + (rand(i) - 0.5) * 0.04, y + (rand(i + 0.3) - 0.5) * 0.03, Z0 - 0.27], r: 0.05 + rand(i + 0.6) * 0.02, rot: [rand(i + 1) * 6, rand(i + 2) * 6, rand(i + 3) * 6]});
  }
  return out;
})();
// water beads running down the stone's cut face and soaking into the earth below it (no puddle, no mud)
const Rembes: React.FC<{tl: number}> = ({tl}) => (
  <group>
    {Array.from({length: 22}, (_, i) => {
      const per = 0.9 + rand(i + 4) * 0.5, ph = tl / per + rand(i + 1), cyc = Math.floor(ph), k = ph - cyc;
      const x = 0.0 + rand(i * 5 + cyc * 7) * 2.4, top = batuY(x) - 0.02;
      const y = top - k * (top + 0.06), z = Z0 - 0.345;
      const sink = cl((y + 0.0) / -0.06);
      return (
        <group key={i}>
          <mesh position={[x + 0.02 * Math.sin(k * 9 + i), y, z]} scale={[0.022 * (1 - sink), 0.032 * (1 - sink), 0.015]}>
            <sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#e8f2ff" roughness={0.02} metalness={0.3} emissive="#9fb6cc" emissiveIntensity={0.6} transparent opacity={0.9} />
          </mesh>
          {/* where it reaches the earth, a damp mark that fades as it soaks in */}
          {sink > 0 && <mesh position={[x, -0.03, Z0 - 0.325]} scale={[0.05 * sink + 0.01, 0.03, 0.01]}><sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#5e4630" transparent opacity={0.5 * (1 - sink)} depthWrite={false} /></mesh>}
        </group>
      );
    })}
  </group>
);

export const batu_penyangga = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1;
  const gang = <Gang tl={tl} cor={1} papan={null} basah air={AIR - 0.03} />;
  if (beat === 2) {
    // circling the sleeper's east end
    const a = mix(-0.5, 0.75, u), C: V3 = [1.2, 0.3, SZ];
    return {
      cam: [C[0] + Math.cos(a) * 0.85, 0.62, C[2] + Math.sin(a) * 0.85 - 0.25], at: [C[0], 0.3, C[2] + 0.05], fov: 42,
      benda: gang,
    };
  }
  if (beat === 3) {
    return {
      cam: mixV([3.9, 0.85, SZ - 2.3], [3.7, 0.8, SZ - 1.9], u), at: [0.9, 0.25, SZ + 0.2], fov: 44,
      benda: (
        <group>
          {gang}
          <Sebar k={smooth(Math.min(u * 1.4, 1))} />
        </group>
      ),
    };
  }
  if (beat === 4) {
    // a cutaway model of the line, set apart from the world (DX): the stone layer seen edge-on on the firm packed earth,
    // a sleeper and the rails on top; beads of water run down through the gaps and soak into the earth, which stays dry
    return {
      cam: mixV([DX + 1.2, 0.0, Z0 - 2.4], [DX + 1.1, -0.02, Z0 - 2.1], u), at: [DX + 1.0, -0.12, Z0], fov: 40,
      benda: (
        <group position={[DX, 0, 0]}>
          <Parit />
          <Rembes tl={tl} />
          <Box p={[0.4, -0.45, Z0 + 0.45]} s={[6.4, 0.9, 1.3]} c={TANAH} r={1} />
          <Box p={[0.25, 0.12, Z0 + 0.45]} s={[5.6, 0.24, 1.3]} c="#5e5c58" r={1} />
          {MUKA.filter((_, i) => i % 2 === 0).map((m, i) => (
            <mesh key={i} position={[m.p[0], batuY(m.p[0]) - 0.03, Z0 - 0.15 + (i % 7) * 0.2]} rotation={m.rot} scale={m.r}><dodecahedronGeometry args={[1, 0]} />
              <meshStandardMaterial color={['#6f6d68', '#7e7b74', '#5e5c58', '#8a867e'][i % 4]} roughness={0.35} metalness={0.1} flatShading /></mesh>
          ))}
          <Box p={[0, 0.3, Z0 + 0.2]} s={[2.6, 0.18, 0.28]} c="#8a8984" r={0.4} />
          {[-0.75, 0.75].map((x) => <Box key={x} p={[x, 0.46, Z0 + 0.45]} s={[0.08, 0.15, 1.3]} c="#7b8087" m={0.7} r={0.3} />)}
          {/* a dark backdrop behind the model */}
          <mesh position={[0.4, 0, Z0 + 4]}><planeGeometry args={[30, 20]} /><meshBasicMaterial color="#2a3038" side={2} /></mesh>
          <pointLight position={[1.5, 1.4, Z0 - 1.8]} intensity={9} distance={6} color="#fff1dc" />
        </group>
      ),
    };
  }
  // beat 1: down along the rails, the train's tail going away south
  const nose = 16 - 4 * tl - panjangBarang(14);  // the tail some 30 m off and drawing away
  return {
    cam: mixV([0.95, 3.1, UZ + 12], [0.95, 1.15, UZ + 9], smooth(u)), at: mixV([0, 1.4, UZ - 20], [0, 0.6, UZ - 14], smooth(u)), fov: 46, palang: 1,
    benda: (
      <group>
        {gang}
        <KeretaBarang nose={nose} jarak={[-120, 40]} />
      </group>
    ),
  };
};
