import {Box, V3, smooth} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {Warga} from '../../kit3d/tokoh/warga';
import {JALUR2, trainLen} from '../../mekanisme/duniaKereta';
import {FACE, Motor, PENUMPANG, ShotIn, ShotOut, kursi} from '../shots';

// The level crossing, low at the north edge of the road between the two tracks, looking south along track 2: a rider
// who slipped past the lowered arm and over track 1 has braked hard, the front wheel stopped a hand's width short of
// track 2 while a long train rushes past on it (towards the camera), the wind whipping the jacket and hair. The gate's
// red lights blink on the rider from behind. expr kaget: the bike is still skidding to a stop as the line starts;
// otherwise it is already stopped and the rider recoils from the train.
const LEN = trainLen(5);
const cl = (x: number) => Math.min(Math.max(x, 0), 1);
const DEK = 0.47;                       // the crossing's deck (rail-top level) the bike stands on
const BX = JALUR2 + 1.5 + 0.93 + 0.4;  // the bike's origin: its front tyre ends a hand's width short of the train's side

// a rider on the bike, turned and tipped back from the train, with a flapping jacket and hair blown towards the road
const Pengendara: React.FC<{hero: Hero3D; expr: string; p: V3; ry: number; lean: number; tl: number}> = ({hero, expr, p, ry, lean, tl}) => {
  const f = Math.round(tl * 30), flap = (k: number) => Math.sin(tl * 21 + k * 1.7) * 0.3;
  const jaket = hero.seragam ?? '#555';
  return (
    <group position={p} rotation={[0, ry, 0]}>
      <group rotation={[lean, 0, 0]}>
        <Warga hero={hero} pose="menyetir" expr={expr} frame={f} />
        {/* the jacket's hem and its open front flapping back off the body */}
        {[-0.17, 0.17].map((x, i) => (
          <group key={x} position={[x, 1.0, 0.1]} rotation={[0.7 + flap(i), 0, x > 0 ? -0.2 : 0.2]}>
            <Box p={[0, 0, -0.22]} s={[0.16, 0.05, 0.44]} c={jaket} shadow={false} />
          </group>
        ))}
        <group position={[0, 1.12, -0.12]} rotation={[1.15 + flap(3) * 0.6, 0, 0]}>
          <Box p={[0, 0, -0.18]} s={[0.36, 0.04, 0.36]} c={jaket} shadow={false} />
        </group>
        {(hero.topi ?? 'none') === 'none' && [-0.1, 0, 0.1].map((x, i) => (
          <group key={i} position={[x, 1.62, -0.1]} rotation={[1.0 + flap(i + 5) * 0.5, 0, 0]}>
            <Box p={[0, 0.05, 0]} s={[0.06, 0.12, 0.08]} c={hero.rambut ?? '#111'} shadow={false} />
          </group>
        ))}
      </group>
    </group>
  );
};

// wind and grit streaming north along the train's side, and the gate's red light pulsing on the rider from behind
const Angin: React.FC<{tl: number}> = ({tl}) => (
  <group>
    {Array.from({length: 22}, (_, i) => {
      const r = (k: number) => { const x = Math.sin((i + 1) * 77.3 + k * 41.9) * 5813.7; return x - Math.floor(x); };
      const z = -22 + ((tl * 30 + r(1) * 34) % 34);
      return (
        <mesh key={i} position={[JALUR2 + 1.6 + r(2) * 1.4, 0.3 + r(3) * 2.6, z]}>
          <boxGeometry args={[0.012, 0.012, 1.4 + r(4) * 1.2]} />
          <meshBasicMaterial color="#eef3f8" transparent opacity={0.4} />
        </mesh>
      );
    })}
  </group>
);

export const kereta_kedua = (s: ShotIn): ShotOut => {
  const o = s.opsi, tl = s.tl, u = s.u, tk = o.tokoh ?? 'mas';
  const hero = s.tokoh[tk] ?? PENUMPANG[1], expr = o.expr ?? 'kaget', z = Math.max(kursi(s, tk), 2.0);
  const skid = expr === 'kaget', k = skid ? smooth(cl(tl / 0.7)) : 1;
  // kaget: the last 1.3 m of a hard stop, the nose diving then rocking back (the camera follows it in)
  const bx = BX + 1.3 * (1 - k), dive = skid ? Math.sin(k * Math.PI) * 0.09 : 0;
  // the train: its front long past the camera, coaches streaming north for the whole line, the tail never arriving
  const v = Math.min(24, (LEN - 70) / Math.max(s.T, 0.5));
  const kereta = [{jalur: 2 as const, front: 40 + v * tl}];
  // the body twisted back from the train towards the road (and the camera), tipped back
  const ry = FACE + 1.3 * k, lean = -0.12 - 0.08 * k + Math.sin(tl * 8) * 0.025 - dive;
  const motor: Motor[] = [{p: [bx, DEK + 0.02, z], ry: Math.PI}];
  const blink = Math.floor(tl * 2.5) % 2 === 0;
  const m0 = bx + 0.6, m1 = BX + 3.0;  // the skid mark: from the rear tyre back to where the brakes locked
  return {
    // low at the roadside north-east of the bike, looking south-west: the train cuts diagonally just past the wheel;
    // the camera creeps in and round
    cam: [0.7 - 0.5 * u + 0.7 * (bx - BX), DEK + 0.85, z + 5.4 - 1.0 * u], at: [-2.9 - 0.3 * u + (bx - BX), DEK + 2.0, z - 1.6], fov: 50, palang: 1,
    kereta, motor, shake: 0.02 + (skid ? 0.03 * (1 - k) : 0),
    benda: (
      <group>
        <Pengendara hero={hero} expr={expr} p={[bx + 0.15, DEK + 0.25 - dive * 0.5, z]} ry={ry} lean={lean} tl={tl} />
        <Box p={[(m0 + m1) / 2, DEK + 0.012, z]} s={[m1 - m0, 0.005, 0.1]} c="#1a1a1a" shadow={false} />
        <Angin tl={tl} />
        <pointLight position={[bx + 3.0, 2.6, z + 1.2]} color="#ff2a1a" intensity={blink ? 25 : 2} distance={9} />
      </group>
    ),
  };
};
