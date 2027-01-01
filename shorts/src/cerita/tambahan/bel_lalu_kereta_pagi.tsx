import {useMemo} from 'react';
import * as THREE from 'three';
import {Many, V3, rand} from '../../kit3d/core';
import {Warga, helmDari} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {MOTOR_FAJAR, Motoris, Panggung, W, Y_TROTOAR, fajar, rel, slamet, yati} from './perlintasan_serong_atas';
import {sm} from './tikungan_rel_kampung';

// Just in time: Fajar, Bu Yati and the keeper stand at the road's edge outside the gate, the bike with them, drizzle.
// beat 1: the crossing's lamps start flashing in the foreground and all three turn their heads to them at once;
// 2: from behind their shoulders, the gate is down and the local train tears over the empty crossing from left to
// right, its wind driving the spray and pulling at their clothes.

// a loose piece of cloth at the back of a waist, streaming in the wind (it hangs from its top edge, along +x)
const Kibar: React.FC<{p: V3; ry: number; c: string; w: number; h: number; tl: number; k: number}> = ({p, ry, c, w, h, tl, k}) => {
  const g = useMemo(() => new THREE.PlaneGeometry(w, h, 12, 5), [w, h]);
  const pos = g.attributes.position;
  for (let j = 0, n = 0; j <= 5; j++) for (let i = 0; i <= 12; i++, n++) {
    const x = i / 12, y = j / 5, a = k * y;  // y: down from the hem that holds it
    pos.setXYZ(n, (x - 0.5) * w + a * h * 0.85 + Math.sin(tl * 21 + y * 4 + x * 2) * 0.02 * y * k, -y * h * (1 - 0.5 * a) + Math.sin(tl * 26 + x * 7) * 0.022 * y * k, -0.02 - Math.sin(tl * 23 - x * 6 - y * 3) * 0.05 * y * k - 0.03 * y);
  }
  pos.needsUpdate = true; g.computeVertexNormals();
  return <group position={p} rotation={[0, ry, 0]}><mesh geometry={g} castShadow><meshStandardMaterial color={c} roughness={0.85} side={THREE.DoubleSide} /></mesh></group>;
};
// spray thrown off the train, drifting with it (towards -a) and out over the road
const Semburan: React.FC<{tl: number; k: number}> = ({tl, k}) => {
  const di = Array.from({length: 170}, (_, i) => { const f = tl * (0.9 + rand(i) * 0.6) + rand(i + 5) * 3, q = f - Math.floor(f), v = 1 - q; return {p: rel(9 - 15 * q - rand(i + 9) * 7, -1.7 - 2.3 * q * rand(i + 2), 0.15 + rand(i + 7) * 2.6 * (0.4 + q)), s: [0.012 + 0.2 * k * v, 0.012, 0.012] as V3, ry: Math.PI / 6}; });
  return k > 0.02 ? <Many at={di}><boxGeometry args={[1, 1, 1]} /><meshBasicMaterial color="#eef5fb" transparent opacity={0.5 * k} depthWrite={false} /></Many> : null;
};

export const bel_lalu_kereta_pagi = (s: ShotIn): ShotOut => {
  const {tl, u} = s, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), P = {frame, basah: 1, mendung: true}, expr = s.opsi.expr ?? 'kaget', Y = yati(s), F = fajar(s), L = slamet(s);
  if (beat === 2) {
    // the train's nose enters on the left at once and its five coaches fill the line
    const front = -13 + 27 * tl, angin = sm((front + 2) / 10), g = (i: number) => Math.sin(tl * 17 + i * 2) * 0.02 * angin;
    const di: [typeof Y, V3, number, string][] = [[Y, [-7.9, 0, -3.0], 0.95, '#1f8a84'], [F, [-7.7, 0, -2.2], 1.0, '#c8322b'], [L, [-7.8, 0, -1.4], 1.03, '#ef6a1f']];
    return {cam: W([-12.5 + 0.5 * u, 1.95, -2.35]), at: W([-3, 1.5, -2.05]), fov: 48, shake: 0.018 * angin, benda: (
      <Panggung {...P} turun={1} kereta={front}>
        {di.map(([hero, p, t, c], i) => <group key={i}>
          <Warga hero={hero} helm={i < 2 ? helmDari(hero) : undefined} pose="berdiri" expr={i ? expr : 'lega'} frame={frame + i * 13} bawa={false} position={p} rotationY={Math.PI / 2 - 0.1} sendi={{lean: -0.05 * angin + g(i), sh: [[0.1 + g(i) * 3, 0.16], [0.05 + g(i + 1) * 3, 0.2 + 0.1 * angin]], yaw: 0.55 - 1.2 * sm(u * 1.4)}} />
          <Kibar p={[p[0] - 0.15, 0.86 * t, p[2] + 0.02]} ry={-Math.PI / 2} c={c} w={0.3} h={0.26} tl={tl + i} k={angin} />
        </group>)}
        <Semburan tl={tl} k={angin} />
      </Panggung>)};
  }
  // beat 1: they were looking at each other and the bike; the lamps start and the heads go round together
  const k = sm((tl - 0.5) / 0.3), nyala = tl > 0.35;
  return {cam: W([-1.9 - 0.35 * u, 1.72, -3.4 + 0.1 * u]), at: W([-7.2, 0.68, -3.45]), fov: 48, benda: (
    <Panggung {...P} turun={0} nyala={nyala}>
      <Motoris at={{x: -9.3, z: -2.1, yaw: 0.1}} jarak={0} c={MOTOR_FAJAR} frame={frame} standar />
      <Warga hero={F} helm={helmDari(F)} pose="berdiri" expr={k > 0.5 ? expr : 'lega'} frame={frame} bawa={false} position={[-7.5, 0, -2.35]} rotationY={Math.PI / 2 + 0.55} sendi={{yaw: 0.85 - 1.35 * k, sh: [[-0.1, 0.14], [-0.5 * k, 0.2]], el: [-0.2, -0.3 - 1.1 * k]}} />
      <Warga hero={Y} helm={helmDari(Y)} pose="berdiri" expr={k > 0.5 ? 'kaget' : 'senang'} frame={frame + 9} bawa={false} position={[-6.95, 0, -3.05]} rotationY={Math.PI / 2 - 0.2} sendi={{yaw: -0.8 + 1.0 * k, sh: [[-0.7, 0.05], [-0.7, 0.05]], el: [-1.5, -1.5]}} />
      <Warga hero={L} pose="berdiri" expr={k > 0.5 ? 'fokus' : 'biasa'} frame={frame + 21} bawa={false} position={[-7.7, Y_TROTOAR, -4.0]} rotationY={Math.PI / 2 - 0.55} sendi={{yaw: -0.5 + 0.95 * k}} />
    </Panggung>)};
};
