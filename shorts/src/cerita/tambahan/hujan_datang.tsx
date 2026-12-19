import {V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Ember, GE, Gang, Orang, Percik, RAIL_TOP, UZ, WZ, cl, kepala, mix, mixV, roofY, udin} from './gang_cor';

// The storm over the gang (gang_cor's set). beat 1: low on the embankment looking up past the zinc roofs, dark clouds
// rolling in over the afternoon sky; 2: the downpour hammering the roofs and the rails, splashes jumping off them
// (low along the line); 3: Udin running up the gang with the bucket upside down on his head into the warung's terrace,
// the camera chasing behind him.

// a heavy storm cloud: a cluster of dark lumps
const Awan: React.FC<{p: V3; s: number; i: number; c: string}> = ({p, s, i, c}) => (
  <group position={p} scale={s}>
    {Array.from({length: 7}, (_, k) => (
      <mesh key={k} position={[(rand(i * 9 + k) - 0.5) * 6, (rand(i * 5 + k + 2) - 0.3) * 1.6, (rand(i * 7 + k + 4) - 0.5) * 4]} scale={[1.5 + rand(k + i) * 1.4, 0.8 + rand(k + i + 3) * 0.5, 1.3 + rand(k + i + 6)]}>
        <icosahedronGeometry args={[1.6, 2]} /><meshStandardMaterial color={c} roughness={1} flatShading fog={false} />
      </mesh>
    ))}
  </group>
);
// clouds rolling over from the west, t seconds into the line; gelap 0-1 how dark the sky has become
export const Mendung: React.FC<{tl: number; gelap: number}> = ({tl, gelap}) => (
  <group>
    {Array.from({length: 16}, (_, i) => {
      const x = -60 + rand(i + 11) * 110 + tl * (3 + rand(i) * 2), z = 20 + rand(i + 21) * 90, y = 26 + rand(i + 31) * 14;
      const c = ['#3d434b', '#4a5058', '#30353c', '#565c64'][i % 4];
      return <Awan key={i} p={[x, y, z]} s={2.2 + rand(i + 41) * 1.6} i={i} c={gelap > 0.5 ? c : '#6b727b'} />;
    })}
    {/* a dark lid over the whole sky */}
    <mesh position={[0, 60, 60]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[600, 600]} />
      <meshBasicMaterial color="#2c3138" transparent opacity={0.55 * gelap} side={2} fog={false} depthWrite={false} /></mesh>
  </group>
);

export const hujan_datang = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1, hero = udin(s);
  const papan: V3 = [5.75, 0.03, UZ + 2.15];
  if (beat === 2) {
    // along the line, low between the stone and the gang: rain bouncing off the rails and drumming on the roofs
    return {
      cam: mixV([2.35, 0.75, UZ - 6], [2.3, 0.8, UZ - 4.6], u), at: [3.0, 1.0, UZ + 6], fov: 52, shake: 0.004,
      benda: (
        <group>
          <Gang tl={tl} cor={1} papan={papan} basah air={0.02} />
          <Percik tl={tl} x1={-0.78} x2={-0.72} z1={UZ - 5} z2={UZ + 9} y={() => RAIL_TOP} n={60} />
          <Percik tl={tl} x1={0.72} x2={0.78} z1={UZ - 5} z2={UZ + 9} y={() => RAIL_TOP} n={60} />
          <Percik tl={tl} x1={GE - 0.1} x2={9.5} z1={UZ - 4} z2={UZ + 12} y={(x) => roofY(x) + 0.03} n={170} s={1.6} />
          <Percik tl={tl} x1={-1.3} x2={3.3} z1={UZ - 5} z2={UZ + 6} y={() => 0.34} n={90} />
        </group>
      ),
    };
  }
  if (beat === 3) {
    // running north up the gang (a little over 4 m/s), turning in under the warung's roof at the end
    const zEnd = WZ - 0.4, z = Math.min(UZ + 2.6 + 4.3 * tl, zEnd), k = cl((UZ + 2.6 + 4.3 * tl - zEnd) / 1.2);
    const x = mix(4.9, 6.95, k), f = Math.round(tl * 30), pose = k > 0.6 ? 'berdiri' : 'lari';
    const head = kepala(pose, f), ry = mix(0, Math.PI / 2 - 0.3, cl(k * 1.5));
    return {
      cam: [mix(4.7, 5.2, k), 1.75, Math.min(z - 3.4, zEnd - 3.2)], at: [mix(5.0, 6.6, k), 1.15, z + 2.5], fov: 46,
      benda: (
        <group>
          <Gang tl={tl} cor={1} papan={papan} basah air={0.03} />
          <Orang hero={hero} pose={pose} expr={o.expr ?? 'kaget'} p={[x, k > 0 ? mix(0.03, 0.25, cl(k * 2)) : 0.03, z]} ry={ry} tl={tl}>
            {/* the bucket over his head, upside down, swaying with the run */}
            <group position={[head[0], head[1] + 0.17, head[2]]} rotation={[pose === 'lari' ? 0.25 : 0, 0, 0.08 * Math.sin(tl * 12)]}>
              <Ember terbalik />
            </group>
          </Orang>
          <Percik tl={tl} x1={3.5} x2={6.4} z1={z - 4} z2={z + 6} y={() => 0.05} n={110} />
        </group>
      ),
    };
  }
  // beat 1: the sky going dark over the roofs
  return {
    cam: mixV([2.4, 0.55, UZ - 5], [2.5, 0.65, UZ - 4.4], u), at: mixV([7, 11, UZ + 12], [7, 13, UZ + 12], u), fov: 60,
    benda: (
      <group>
        <Gang tl={tl} cor={1} papan={papan} />
        <Mendung tl={tl} gelap={cl(0.4 + u)} />
      </group>
    ),
  };
};
