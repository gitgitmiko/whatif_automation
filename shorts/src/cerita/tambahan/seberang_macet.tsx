import {Box, V3} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {FACE, Motor, Orang, PENUMPANG, ShotIn, ShotOut, XM, kursi} from '../shots';

// The level crossing with the gates OPEN and the lights dark, but the far side jammed: westbound cars stand bumper to
// bumper from the west edge of track 2 on, going nowhere. The character waits on her bike at the stop line east of
// track 1 (she will not cross until there is room over there); the riders behind her honk and wave at her.
// expr_antre marah: low in front of her, her face and the furious riders behind; otherwise low behind her shoulder,
// looking across the open crossing at the jam she is waiting on.

export const DEK = 0.47;  // the crossing's deck (rail-top level), x -7.8 to 3.2
// The world's traffic only queues while the gates read as closed (> 0.02); just above that the arms still stand upright.
export const PALANG_BUKA = 0.025;

// a parked car, front towards +x (turn it with ry), brake lights lit: a sedan, an SUV or an angkot
export const Mobil: React.FC<{p: V3; ry: number; c: string; jenis?: 'sedan' | 'suv' | 'angkot'}> = ({p, ry, c, jenis = 'sedan'}) => {
  const L = jenis === 'suv' ? 4.8 : jenis === 'angkot' ? 4.3 : 4.5, W = jenis === 'suv' ? 1.95 : 1.8, H = jenis === 'suv' ? 1.6 : 1.2;
  const body = jenis === 'angkot' ? '#2fa36b' : c;
  return (
    <group position={p} rotation={[0, ry, 0]}>
      {jenis === 'angkot' ? (
        <>
          <Box p={[0, 1.25, 0]} s={[L, 1.5, W]} c={body} r={0.4} />
          <Box p={[0.2, 1.55, 0]} s={[3.2, 0.55, W + 0.04]} c="#1b2430" r={0.1} />
          <Box p={[0, 0.95, 0]} s={[L + 0.02, 0.14, W + 0.02]} c="#f4d03f" />
        </>
      ) : (
        <>
          <Box p={[0, 0.55 + H * 0.22, 0]} s={[L, H * 0.45, W]} c={body} m={0.35} r={0.3} />
          <Box p={[-L * 0.06, 0.55 + H * 0.66, 0]} s={[jenis === 'suv' ? 3.2 : 2.2, H * 0.44, W - 0.12]} c={body} m={0.35} r={0.3} />
          <Box p={[-L * 0.06, 0.55 + H * 0.66, 0]} s={[(jenis === 'suv' ? 3.2 : 2.2) + 0.04, H * 0.34, W - 0.08]} c="#1b2430" m={0.4} r={0.1} />
        </>
      )}
      {[L * 0.32, -L * 0.32].flatMap((x) => [W / 2 - 0.1, -W / 2 + 0.1].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 0.36, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.36, 0.36, 0.25, 14]} /><meshStandardMaterial color="#141414" roughness={0.9} />
        </mesh>
      )))}
      {[W / 2 - 0.3, -W / 2 + 0.3].map((z) => <Box key={z} p={[L / 2 + 0.01, 0.55 + H * 0.3, z]} s={[0.05, 0.16, 0.34]} c="#fff" e="#fff6d0" ei={1.2} shadow={false} />)}
      {/* brake lights on: the queue is standing */}
      {[W / 2 - 0.3, -W / 2 + 0.3].map((z) => <Box key={`r${z}`} p={[-L / 2 - 0.01, 0.55 + H * 0.3, z]} s={[0.05, 0.2, 0.38]} c="#a01010" e="#ff2a1a" ei={2.2} shadow={false} />)}
    </group>
  );
};

const WARNA = ['#e8e8ea', '#c2272d', '#20242b', '#7c858f', '#1f4e9c', '#b8b2a6'];
const JENIS = ['sedan', 'suv', 'angkot', 'sedan', 'suv', 'sedan'] as const;
// the westbound queue (cars face -x) in the lane at z, its last car's rear bumper at x0, ~0.7 m between cars
export const antrean = (x0: number, z: number, n = 6): React.ReactNode[] => {
  let x = x0;
  return Array.from({length: n}, (_, i) => {
    const j = JENIS[i % JENIS.length], L = j === 'suv' ? 4.8 : j === 'angkot' ? 4.3 : 4.5;
    const cx = x - L / 2;
    x -= L + 0.7;
    // on the crossing's deck the car sits at rail-top level
    const y = cx - L / 2 > -7.8 && cx + L / 2 < 3.2 ? DEK : 0.02;
    return <Mobil key={i} p={[cx, y, z + (i % 2 ? 0.12 : -0.08)]} ry={Math.PI} c={WARNA[i % WARNA.length]} jenis={j} />;
  });
};

// dark caps over the crossing's red lamps: the world blinks them whenever the arms are not fully up
export const LampuMati: React.FC = () => (
  <>
    {[[3.9, 4.4], [-13.1, -4.4]].flatMap(([x, z]) => [0.42, -0.42].map((dx) => (
      <mesh key={`${x}${dx}`} position={[x + dx, 3.0, z]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.215, 0.215, 0.14, 16]} /><meshStandardMaterial color="#2a0808" roughness={0.5} />
      </mesh>
    )))}
  </>
);

// a rider on a bike, the body at y (seated: 0.25 above the bike; standing astride to wave: on the ground)
export const pengendara = (hero: Hero3D, expr: string, x: number, y: number, z: number, pose = 'menyetir', ry = FACE): Motor => ({
  p: [x, y + 0.02, z], ry: Math.PI,
  rider: {hero, expr, pose, p: [x + 0.15, y + (pose === 'menyetir' ? 0.25 : 0.02), z], ry} as Orang,
});

// horn blasts: arcs pulsing out in front of a bike's nose (towards -x)
const Klakson: React.FC<{p: V3; tl: number; k: number}> = ({p, tl, k}) => (
  <group position={p}>
    {[0, 1, 2].map((i) => {
      const a = (tl * 2.2 + i / 3 + k * 0.37) % 1;
      return (
        <mesh key={i} position={[-0.15 - a * 0.9, 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={0.35 + a * 0.9}>
          <torusGeometry args={[0.4, 0.035, 6, 20, Math.PI * 0.7]} />
          <meshBasicMaterial color="#fff2a8" transparent opacity={0.85 * (1 - a)} toneMapped={false} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

// the riders behind her (x, z): squeezed along the north kerb, the first one right at her back
const ANTRE: [number, number][] = [[6.1, 3.35], [8.1, 3.75], [10.1, 3.4]];

export const seberang_macet = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, tk = o.tokoh ?? 'ibu';
  const hero = s.tokoh[tk] ?? PENUMPANG[0], z = kursi(s, tk), marah = (o.expr_antre ?? 'marah') === 'marah';
  const ea = o.expr_antre ?? 'marah';
  const tukang = s.tokoh.pengantre && tk !== 'pengantre' ? s.tokoh.pengantre : PENUMPANG[1];
  // the riders behind her, along the kerb beside the world's queue of cars (which stands in her lane from x 5.8 on)
  const motor: Motor[] = [
    // marah: she half-turns towards the noise behind her, unmoved
    pengendara(hero, o.expr ?? 'datar', XM, 0, z, 'menyetir', FACE + (marah ? 0.55 + 0.08 * Math.sin(tl * 1.5) : 0)),
    pengendara(tukang, ea, ANTRE[0][0], 0, ANTRE[0][1], marah ? 'melambai' : 'menyetir', FACE + (marah ? 0.3 : 0)),
    pengendara(PENUMPANG[2], ea, ANTRE[1][0], 0, ANTRE[1][1], marah ? 'menunjuk' : 'menyetir', FACE + (marah ? 0.15 : 0)),
    pengendara(PENUMPANG[3], ea, ANTRE[2][0], 0, ANTRE[2][1]),
  ];
  const benda = (
    <group>
      <LampuMati />
      {antrean(-5.6, 1.9, 7)}
      {marah && ANTRE.map(([x, zz], k) => <Klakson key={x} p={[x - 0.75, 0.95, zz]} tl={tl} k={k} />)}
    </group>
  );
  if (marah) {
    // low at the track's edge, looking back east up the road: the riders yelling at her face on, her turned half back
    // to them, the bus queueing behind (aimed low so the faces sit above the caption band)
    return {cam: [0.9 + 0.5 * u, 1.5, 3.5 - 0.1 * u], at: [6, 0.4, 1.85], fov: 64, palang: PALANG_BUKA, motor, benda};
  }
  // behind her left shoulder, looking down across the open crossing: the empty rails, the jam standing at track 2
  return {cam: [8.0 - 0.7 * u, 2.5, 0.2 + 0.2 * u], at: [-4, 0.2, 1.9], fov: 46, palang: PALANG_BUKA, motor, benda};
};
