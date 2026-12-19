import {Box, V3, smooth} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {PENUMPANG, ShotIn, ShotOut} from '../shots';
import {GW, Gang, Orang, Rod, UZ, mix, mixV, udin} from './gang_cor';

// The stone beside the gang (gang_cor's set). beat 1: over Udin's right shoulder at the gang's edge, the grey bank
// running away beside the rails up the line; 2: Udin squatting at the edge grinning at the stones, chin up, hands on his
// knees (low from the rail side, at his face); 3: wide from a roof, two neighbours cycling up the gang glancing at the
// stones without interest; 4: right down among the sharp stones, the camera creeping along them from near to far.

// a bicycle, front towards +x, wheels on the ground at the origin
export const Sepeda: React.FC<{c: string; spin: number}> = ({c, spin}) => (
  <group>
    {[0.52, -0.52].map((x) => (
      <group key={x} position={[x, 0.34, 0]} rotation={[0, 0, -spin]}>
        <mesh><torusGeometry args={[0.32, 0.022, 6, 24]} /><meshStandardMaterial color="#1a1a1a" roughness={0.8} /></mesh>
        {[0, 1, 2].map((k) => <Box key={k} p={[0, 0, 0]} s={[0.62, 0.008, 0.008]} rot={[0, 0, (k * Math.PI) / 3]} c="#aab0b6" m={0.6} shadow={false} />)}
      </group>
    ))}
    <Rod a={[-0.52, 0.34, 0]} b={[0.0, 0.34, 0]} r={0.018} c={c} />
    <Rod a={[0.0, 0.34, 0]} b={[-0.12, 0.78, 0]} r={0.018} c={c} />
    <Rod a={[-0.12, 0.78, 0]} b={[0.4, 0.78, 0]} r={0.018} c={c} />
    <Rod a={[0.0, 0.34, 0]} b={[0.4, 0.78, 0]} r={0.018} c={c} />
    <Rod a={[0.52, 0.34, 0]} b={[0.44, 0.98, 0]} r={0.018} c={c} />
    <Rod a={[-0.52, 0.34, 0]} b={[-0.12, 0.78, 0]} r={0.014} c={c} />
    <Box p={[-0.14, 0.84, 0]} s={[0.24, 0.05, 0.12]} c="#1a1a1a" />
    <Box p={[0.44, 1.0, 0]} s={[0.05, 0.03, 0.55]} c="#333" m={0.5} />
  </group>
);
// a neighbour riding one along +z (rider sitting on the saddle, hands on the bars), glancing: head turn (+ = to -x)
export const Pesepeda: React.FC<{hero: Hero3D; p: V3; tl: number; lirik?: number; c: string}> = ({hero, p, tl, lirik = 0, c}) => (
  <group position={p}>
    <group rotation={[0, -Math.PI / 2, 0]}><Sepeda c={c} spin={(p[2] / 0.34) % (Math.PI * 2)} /></group>
    <Orang hero={hero} pose="menyetir" expr="datar" p={[0, 0.36, -0.14]} ry={-lirik} tl={tl} />
  </group>
);

export const tumpukan_batu_rel = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, hero = udin(s), beat = o.beat ?? 1, expr = o.expr ?? 'biasa';
  if (beat === 2) {
    // squatting at the gang's edge facing the line (-x), leaning back a touch so the chin lifts
    const P: V3 = [GW + 0.25, 0.03, UZ + 1.4];
    return {
      cam: mixV([GW - 2.9, 0.62, UZ + 2.3], [GW - 2.6, 0.64, UZ + 2.0], u), at: [GW + 0.2, 0.55, UZ + 1.4], fov: 40,
      benda: (
        <group>
          <Gang tl={tl} cor={1} papan={[5.75, 0.03, UZ + 2.15]} />
          <Orang hero={hero} pose="jongkok" expr={o.expr ?? 'senang'} p={P} ry={-Math.PI / 2 - 0.25} tilt={-0.18 - 0.05 * Math.sin(tl * 3)} tl={tl} />
        </group>
      ),
    };
  }
  if (beat === 3) {
    // two neighbours cycling north up the gang, their heads turning to the stone and back
    const z1 = UZ - 2.2 + 3.2 * tl, z2 = UZ - 4.2 + 3.4 * tl;
    const look = (k: number) => 0.7 * Math.max(Math.sin(k), 0);
    return {
      cam: mixV([6.3, 4.9, UZ - 6.5], [6.2, 4.8, UZ - 5.4], u), at: mixV([4.0, 0.3, UZ + 1], [4.0, 0.3, UZ + 2.5], u), fov: 50,
      benda: (
        <group>
          <Gang tl={tl} cor={1} papan={[5.75, 0.03, UZ + 2.15]} />
          <Pesepeda hero={PENUMPANG[1]} p={[4.4, 0.03, z1]} tl={tl} lirik={look(tl * 2.2)} c="#2a6fd6" />
          <Pesepeda hero={{...PENUMPANG[2], seragam: '#e07a3f'}} p={[5.4, 0.03, z2]} tl={tl + 0.4} lirik={look(tl * 2.2 - 1.2)} c="#c2272d" />
        </group>
      ),
    };
  }
  if (beat === 4) {
    // low over the stone shoulder, sliding north and lifting the view from the near stones to the far ones
    const k = smooth(u);
    return {
      cam: [2.55 - 0.15 * k, 0.48 + 0.04 * k, UZ + 0.4 + 1.0 * k], at: [1.75, mix(0.26, 0.32, k), UZ + mix(1.6, 4.0, k)], fov: mix(34, 30, k),
      benda: <Gang tl={tl} cor={1} papan={null} proyek={false} />,
    };
  }
  // beat 1: from behind his right shoulder, up the line
  const P: V3 = [GW + 0.45, 0.03, UZ + 1.1], ry = -0.6;
  return {
    cam: mixV([GW + 1.45, 1.78, UZ - 1.0], [GW + 1.35, 1.74, UZ - 0.5], u), at: [0.9, 0.5, UZ + 14], fov: 42,
    benda: (
      <group>
        <Gang tl={tl} cor={1} papan={[5.75, 0.03, UZ + 2.15]} />
        <Orang hero={hero} pose="berdiri" expr={expr} p={P} ry={ry} tl={tl} />
      </group>
    ),
  };
};
