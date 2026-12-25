import * as THREE from 'three';
import {Box, V3} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {KeretaTikungan, Panggung, SP, Sosok, W, dariLokal, kepalaP, mix, posisiUnit, pose, raih, sm, tanganP} from './tikungan_rel_kampung';

// Inside an economy coach going round the bend (tikungan_rel_kampung's stage), morning light through the windows. The
// shot rides with the coach: the coach stays upright in the picture and the whole world outside is rolled about it by
// the cant, as a lens fixed to the coach sees it. The coach's inside is a set in the K3's own livery (white, a blue and
// an orange stripe under the grey window band); the real train's other units ride in the world around it.
// beat 1: from outside the window on the inside of the bend: a man in a T-shirt leans back and sips coffee from a paper
// cup, the world beyond the far windows tilted; 2: close on the cup on the fold-down table under the window: the coffee
// lies flat in it, nothing spilt, the tilted world behind.

const UNIT = 2;                          // the coach the shot rides in (0 = the locomotive)
const LANTAI = 1.2, ATAP = 3.35, HW = 1.49;
const JY1 = 2.1, JY2 = 2.86;             // the window band
const JENDELA: [number, number][] = [[-7.4, -5.9], [-5.3, -3.8], [-3.2, -1.7], [-1.3, 0.55], [1.15, 2.65], [3.25, 4.75], [5.35, 6.85]];
const PENUMPANG: Hero3D = {pemeran: 'bapak', seragam: '#e8e2d2', celana: '#3b4a5e', kulit: '#9c6a46', rambut: '#1d1a18'};
const DUDUK: V3 = [-0.85, LANTAI, -0.95];  // his seat's middle (facing +x, the way the coach goes)
const MEJA: V3 = [-0.05, LANTAI + 0.74, -1.27];

// one side wall (z = side * HW) with its windows; the outer face painted, the inner face cream
const Dinding: React.FC<{side: 1 | -1}> = ({side}) => {
  const z = side * HW, x1 = -7.9, x2 = 7.9;
  const pita = (y1: number, y2: number, c: string, k: string) => <Box key={k} p={[0, (y1 + y2) / 2, z]} s={[x2 - x1, y2 - y1, 0.05]} c={c} r={0.4} />;
  const tiang: React.ReactNode[] = [];
  let a = x1;
  for (const [w1, w2] of JENDELA) { tiang.push(<Box key={w1} p={[(a + w1) / 2, (JY1 + JY2) / 2, z]} s={[w1 - a, JY2 - JY1, 0.05]} c="#8b9196" r={0.4} />); a = w2; }
  tiang.push(<Box key="ujung" p={[(a + x2) / 2, (JY1 + JY2) / 2, z]} s={[x2 - a, JY2 - JY1, 0.05]} c="#8b9196" r={0.4} />);
  return (
    <group>
      {pita(LANTAI - 0.3, 1.62, '#e6e8e8', 'a')}{pita(1.62, 1.7, '#2b3f86', 'b')}{pita(1.7, 1.8, '#e6e8e8', 'c')}{pita(1.8, 1.92, '#ea7a2c', 'd')}
      {pita(1.92, 1.98, '#e6e8e8', 'e')}{pita(1.98, JY1, '#8b9196', 'f')}{pita(JY2, 2.98, '#8b9196', 'g')}{pita(2.98, ATAP, '#e6e8e8', 'h')}
      {tiang}
      {/* the inside lining */}
      <Box p={[0, (LANTAI + JY1) / 2, z - side * 0.04]} s={[x2 - x1, JY1 - LANTAI, 0.02]} c="#efe8d8" r={0.7} />
      <Box p={[0, (JY2 + ATAP) / 2, z - side * 0.04]} s={[x2 - x1, ATAP - JY2, 0.02]} c="#efe8d8" r={0.7} />
      {JENDELA.map(([w1, w2]) => (
        <group key={w1}>
          <mesh position={[(w1 + w2) / 2, (JY1 + JY2) / 2, z]}><planeGeometry args={[w2 - w1, JY2 - JY1]} />
            <meshStandardMaterial color="#cfe3ee" transparent opacity={0.12} roughness={0.05} metalness={0.3} side={THREE.DoubleSide} depthWrite={false} /></mesh>
          <Box p={[(w1 + w2) / 2, JY1 + 0.02, z]} s={[w2 - w1, 0.04, 0.09]} c="#3a3f45" m={0.5} />
          <Box p={[(w1 + w2) / 2, JY2 - 0.02, z]} s={[w2 - w1, 0.04, 0.09]} c="#3a3f45" m={0.5} />
          {/* curtain tied at the side */}
          <Box p={[w1 + 0.08, (JY1 + JY2) / 2 + 0.05, z - side * 0.08]} s={[0.12, JY2 - JY1 - 0.05, 0.05]} c="#2d5a9c" r={0.9} />
        </group>
      ))}
    </group>
  );
};
// a pair of facing seats (blue cloth) across the coach's side `side`, centred at x
const Kursi: React.FC<{x: number; side: 1 | -1; hadap: 1 | -1}> = ({x, side, hadap}) => (
  <group position={[x, LANTAI, side * 0.78]}>
    <Box p={[0, 0.42, 0]} s={[0.5, 0.12, 1.25]} c="#2f4f8f" r={0.9} />
    <Box p={[-hadap * 0.27, 0.85, 0]} s={[0.12, 0.85, 1.25]} rot={[0, 0, hadap * 0.1]} c="#2f4f8f" r={0.9} />
    <Box p={[-hadap * 0.3, 1.32, 0]} s={[0.16, 0.12, 1.25]} c="#e8e8e0" r={0.9} />
    <Box p={[0, 0.18, 0]} s={[0.4, 0.36, 1.1]} c="#3a3d42" m={0.4} />
  </group>
);
// a paper cup of coffee with its sleeve (base at the origin); the coffee's surface stays square to the cup
export const CangkirKertas: React.FC<{isi?: number; riak?: number}> = ({isi = 0.75, riak = 0}) => (
  <group>
    <mesh position={[0, 0.055, 0]}><cylinderGeometry args={[0.042, 0.032, 0.11, 18, 1, true]} /><meshStandardMaterial color="#f4f1ea" roughness={0.8} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.0405, 0.035, 0.04, 18, 1, true]} /><meshStandardMaterial color="#9a6a3a" roughness={0.9} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 0.002, 0]}><cylinderGeometry args={[0.032, 0.032, 0.004, 18]} /><meshStandardMaterial color="#e8e4da" /></mesh>
    <mesh position={[0, 0.11 * isi, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.032 + 0.01 * isi, 24]} /><meshStandardMaterial color="#3a1e0c" roughness={0.12} metalness={0.1} /></mesh>
    {riak > 0 && <mesh position={[0, 0.11 * isi + 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.012 + 0.012 * riak, 0.014 + 0.012 * riak, 24]} /><meshBasicMaterial color="#6a3e1e" transparent opacity={0.5 * (1 - riak)} /></mesh>}
  </group>
);
// the coach's inside, in its own frame (x along, y from the rail head, z across; the inside of the bend at -z)
const Gerbong: React.FC<{s: ShotIn; tl: number; sruput: number; cangkir?: boolean}> = ({tl, sruput, cangkir = true}) => {
  // he leans back with the cup: the left hand (window side) up to his mouth as he sips
  const base = pose('duduk', tl, {lean: -0.16, pitch: -0.05 - 0.1 * sruput, yaw: -0.15});
  const h = kepalaP(base), mulut: V3 = [h[0] + 0.03, h[1] - 0.12 + 0.03 * sruput, h[2] + 0.17];
  const p = raih(base, 1, [mulut[0] + 0.07, mix(1.0, mulut[1] - 0.03, sm(sruput * 1.6)), mix(0.35, mulut[2] - 0.02, sm(sruput * 1.6))]);
  const hand = tanganP(p, 1);
  return (
    <group>
      <Box p={[0, LANTAI - 0.02, 0]} s={[16, 0.04, HW * 2]} c="#5a5f66" r={0.9} />
      <Box p={[0, ATAP, 0]} s={[16, 0.04, HW * 2]} c="#f2efe6" r={0.7} />
      {[-4, 0, 4].map((x) => <Box key={x} p={[x, ATAP - 0.04, 0]} s={[1.6, 0.03, 0.2]} c="#ffffff" e="#fff6e0" ei={0.8} shadow={false} />)}
      <Dinding side={1} /><Dinding side={-1} />
      {[-1, 1].map((side) => [-3.25, -0.85, 0.75, 3.15].map((x) => <Kursi key={`${side}${x}`} x={x} side={side as 1 | -1} hadap={x < 0 ? 1 : -1} />))}
      {/* the fold-down table under the window */}
      <Box p={[MEJA[0], MEJA[1] - 0.015, MEJA[2]]} s={[0.42, 0.03, 0.3]} c="#c9c3b4" r={0.6} />
      <Box p={[MEJA[0], MEJA[1] - 0.12, -HW + 0.08]} s={[0.12, 0.2, 0.04]} c="#8b9196" m={0.4} />
      <group position={[MEJA[0] + 0.08, MEJA[1], MEJA[2] + 0.06]}><Box p={[0, 0.01, 0]} s={[0.1, 0.02, 0.14]} c="#d9b25a" /></group>
      {/* the passenger at the window, sipping */}
      <Sosok hero={PENUMPANG} p={p} expr="lega" at={[DUDUK[0], DUDUK[1], DUDUK[2]]} ry={Math.PI / 2} tl={tl}>
        {cangkir && <group position={hand} rotation={[-0.5 * sm(sruput * 1.4), 0, 0]}><group position={[0, -0.05, 0.015]}><CangkirKertas /></group></group>}
      </Sosok>
      {/* across the aisle, someone dozing */}
      <Sosok hero={{pemeran: 'ibu', seragam: '#c45a8a', hijab: '#3f6fb3'}} p={pose('duduk', tl, {pitch: 0.35, yaw: 0.3})} expr="datar" at={[-3.25, LANTAI, 0.95]} ry={Math.PI / 2} tl={tl} />
    </group>
  );
};

export const kopi_jendela_kereta = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  const f = SP + 40 + 17 * tl, U = posisiUnit(f)[UNIT];
  const P = W(U.p);
  // the world rolled about the coach's own axis, so the coach stands upright in the picture
  const Ry = new THREE.Matrix4().makeRotationY(U.ry), Rx = new THREE.Matrix4().makeRotationX(-U.roll);
  const M = new THREE.Matrix4().makeTranslation(P[0], P[1], P[2]).multiply(Ry).multiply(Rx).multiply(Ry.clone().invert()).multiply(new THREE.Matrix4().makeTranslation(-P[0], -P[1], -P[2]));
  const ke = (l: V3) => dariLokal(P, U.ry, l);
  const dunia = (
    <group matrix={M} matrixAutoUpdate={false}>
      <Panggung tl={tl}><KeretaTikungan front={f} frame={frame} kecuali={UNIT} /></Panggung>
    </group>
  );
  const kereta = <group position={P} rotation={[0, U.ry, 0]}><Gerbong s={s} tl={tl} sruput={beat === 2 ? 0 : sm((u - 0.1) / 0.5)} cangkir={beat !== 2} /></group>;
  if (beat === 2) {
    // the cup on the table, close: the coffee flat in it; through the window the tilted world
    return {
      cam: ke([mix(0.4, 0.34, u), MEJA[1] + 0.36, mix(-0.62, -0.68, u)]), at: ke([MEJA[0] - 0.14, MEJA[1] + 0.1, -HW]), fov: 42,
      benda: (
        <group>
          {dunia}{kereta}
          <group position={ke([MEJA[0] - 0.06, MEJA[1], MEJA[2] + 0.02])} rotation={[0, U.ry, 0]}><CangkirKertas riak={(tl * 0.8) % 1} /></group>
        </group>
      ),
    };
  }
  // beat 1: outside the window on the inside of the bend, riding along, looking in at him
  return {
    cam: ke([mix(-0.85, -1.05, u), 2.6, -HW - 1.2]), at: ke([-1.0, 2.25, -0.6]), fov: 38,
    benda: <group>{dunia}{kereta}</group>,
  };
};
