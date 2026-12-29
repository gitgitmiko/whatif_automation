import {useLayoutEffect, useRef} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {V3} from '../../kit3d/core';
import {Hero3D, Pose} from '../../kit3d/person';
import {Warga, helmDari} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {Percik} from './gerimis_menyalip_serong';
import {CELAH, MOTOR_FAJAR, Motoris, N_BEBEK, Panggung, RODA_D, Titik, W, fajar, rel, xDi} from './perlintasan_serong_atas';
import {cl, mix, pose, raih, sm} from './tikungan_rel_kampung';

// Fajar crosses along the road, thirty degrees off the rails, in the drizzle: his front wheel drops into the groove on
// the first rail's inner side. beat 1: over his shoulder, the handlebar shaking left and right in his hands, his
// frightened face in the mirrors; 2: low at the rail, the slanting wheel sliding into the groove; 3: from the roadside,
// the bike weaves and stops on the rail, its wheel caught, both his feet down, unhurt; 4: low behind the bike, he has got
// off and hauls it backwards, the front wheel stays where it is.

// where the front wheel touches: it comes along the lane z = Z1, meets the groove at q = 0 and is led along it
const Z1 = 0.3, X1 = xDi(-CELAH, Z1), A1 = X1 * Math.cos(Math.PI / 6) - Z1 * 0.5, Q2 = 0.55;
export const TENGGELAM = -0.075;
// nearly along the rail (PI / 6): the wheel fits between the groove's lips, the back wheel still outside the rail
export const YAW2 = 0.43;
// the groove pulls the bike round before the wheel drops, so the tyre never lies across it
const yawDi = (q: number) => YAW2 * sm((q + 0.9) / 1.05), turunDi = (q: number) => sm((q - 0.02) / 0.26);
const depanDi = (q: number): [number, number] => { if (q < 0) return [X1 + q, Z1]; const p = rel(A1 + q, -CELAH); return [p[0], p[2]]; };
// the bike's middle with its front wheel at that place
export const dariDepan = ([x, z]: [number, number], yaw: number): Titik => ({x: x - RODA_D * Math.cos(yaw), z: z + RODA_D * Math.sin(yaw), yaw});
export const RODA_JEPIT = depanDi(Q2);
export const MACET: Titik = dariDepan(RODA_JEPIT, YAW2);
// a place given in a bike's own frame (x ahead, z to its right) in the stage
export const lok = (at: Titik, [x, y, z]: V3): V3 => [at.x + x * Math.cos(at.yaw) + z * Math.sin(at.yaw), y, at.z - x * Math.sin(at.yaw) + z * Math.cos(at.yaw)];
// a place on the bike once its front wheel is lifted by `angkat` (Motoris turns it round the back wheel's foot)
export const naikkan = ([x, y, z]: V3, angkat: number): V3 => { const a = Math.asin(angkat / (0.59 + RODA_D)), c = Math.cos(a), d = Math.sin(a); return [-0.59 + (x + 0.59) * c - y * d, (x + 0.59) * d + y * c, z]; };
// the grip's middle in the bike's frame, a palm's thickness above the rubber; sisi 1 = the bike's right
export const GRIP = (sisi: 1 | -1): V3 => [0.318, 1.03, sisi * 0.275];
// a place q of the bike in the frame of someone standing at p there, turned by ry
export const keOrang = (q: V3, p: V3, ry: number, tinggi = 1): V3 => { const dx = q[0] - p[0], dz = q[2] - p[2]; return [(dx * Math.cos(ry) - dz * Math.sin(ry)) / tinggi, (q[1] - p[1]) / tinggi, (dx * Math.sin(ry) + dz * Math.cos(ry)) / tinggi]; };
const pegangSetang = (p: Pose, di: V3, angkat: number) => raih(raih(p, 1, keOrang(naikkan(GRIP(-1), angkat), di, Math.PI / 2)), -1, keOrang(naikkan(GRIP(1), angkat), di, Math.PI / 2));
// the rider in the saddle with both palms on the grips
const DUDUK: Partial<Pose> = pegangSetang({...pose('menyetir', 0), ...N_BEBEK.sendi, lean: 0.2, yaw: 0, pitch: -0.12}, [N_BEBEK.x, N_BEBEK.y, 0], 0);
// a rider standing astride with both feet down, hands on the grips
export const KANGKANG: Partial<Pose> = pegangSetang({...pose('berdiri', 0), hip: [-0.1, -0.1], knee: [0.08, 0.08], lean: 0.36}, [-0.2, 0, 0], TENGGELAM);

// from one pose to another, joint by joint
const campur = (a: Partial<Pose>, b: Partial<Pose>, k: number): Partial<Pose> => {
  const d = (x = 0, y = 0) => mix(x, y, k), d2 = (x: [number, number] = [0, 0], y: [number, number] = [0, 0]): [number, number] => [d(x[0], y[0]), d(x[1], y[1])];
  return {sh: [d2(a.sh?.[0], b.sh?.[0]), d2(a.sh?.[1], b.sh?.[1])], el: d2(a.el, b.el), hip: d2(a.hip, b.hip), knee: d2(a.knee, b.knee), lean: d(a.lean, b.lean), yaw: d(a.yaw, b.yaw), pitch: d(a.pitch, b.pitch), y: d(a.y, b.y)};
};

// the rider's face in a mirror: a small flat copy of him, cut to the glass
const SZ = 0.125, SY = 0.095;
const Spion: React.FC<{hero: Hero3D; expr: string; frame: number; sisi: 1 | -1}> = ({hero, expr, frame, sisi}) => {
  const ref = useRef<THREE.Group>(null), {gl} = useThree(), k = 0.33;
  useLayoutEffect(() => {
    const g = ref.current!; g.updateWorldMatrix(true, false); gl.localClippingEnabled = true;
    const o = new THREE.Vector3().setFromMatrixPosition(g.matrixWorld);
    const batas = Array.from({length: 12}, (_, i) => { const t = (i / 12) * Math.PI * 2, n = new THREE.Vector3(0, Math.sin(t), Math.cos(t)).transformDirection(g.matrixWorld); return new THREE.Plane(n.clone().negate(), n.dot(o) + Math.hypot(SY * Math.sin(t), SZ * Math.cos(t))); });
    g.traverse((m) => { const b = (m as THREE.Mesh).material as THREE.Material | undefined; if (b && m.userData.kaca !== 1) for (const x of Array.isArray(b) ? b : [b]) x.clippingPlanes = batas; });
  });
  return (
    <group ref={ref} position={[0.33, 1.285, sisi * 0.35 + 0.063]} rotation={[0, 0.95, -0.5]}>
      <mesh userData={{kaca: 1}} position={[0.022, 0, 0]} scale={[0.02, SY + 0.012, SZ + 0.012]} castShadow><sphereGeometry args={[1, 24, 16]} /><meshStandardMaterial color="#17181b" roughness={0.4} /></mesh>
      <mesh userData={{kaca: 1}} position={[0.001, 0, 0]} rotation={[0, -Math.PI / 2, 0]} scale={[SZ, SY, 1]}><circleGeometry args={[1, 32]} /><meshBasicMaterial color="#c3d0da" /></mesh>
      <group position={[-0.008, -1.5 * k, 0]} scale={[0.02, k, k]}>
        {/* his own colours, a shade off, so that these materials are his reflection's alone and may be cut */}
        <Warga hero={{...hero, rambut: sisi > 0 ? '#18120f' : '#19130f'}} helm={helmDari(hero)} pose="berdiri" expr={expr} frame={frame} bawa={false} rotationY={-Math.PI / 2} />
      </group>
    </group>
  );
};

export const ban_masuk_celah = (s: ShotIn): ShotOut => {
  const {tl, u, T} = s, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), P = {frame, basah: 1, mendung: true}, hero = fajar(s);
  if (beat === 2) {
    const v = cl(u / 0.78), q = mix(-1.9, Q2, v * (2 - v)), d = depanDi(q), turun = turunDi(q), yaw = yawDi(q) + 0.02 * Math.sin(tl * 24) * turun * (1 - u);
    return {cam: W(rel(A1 + 1.8 + 0.2 * u, -0.2, 0.46 - 0.04 * u)), at: W(rel(A1 + 0.05 + 0.4 * u, -0.7, 0.2 - 0.03 * u)), fov: 40, benda: (
      <Panggung {...P}>
        <Motoris at={dariDepan(d, yaw)} jarak={q} hero={hero} expr="kaget" c={MOTOR_FAJAR} frame={frame} sendi={DUDUK} angkat={TENGGELAM * turun} roll={0.06 * turun * Math.sin(tl * 9)} />
        <Percik n={18} tl={tl} di={(i, ke) => rel(A1 - 1 + ((i * 0.37 + ke * 0.61) % 1) * 2.4, -1.3 + ((i * 0.71 + ke * 0.43) % 1) * 1.6, 0.008)} skala={1.1} />
      </Panggung>)};
  }
  if (beat === 3) {
    // weaving along the groove, then still, turned along the rail
    const v = cl(tl / (T * 0.55)), k = v * (2 - v), q = mix(-1.1, Q2, k), oleng = Math.sin(tl * 13) * (1 - k);
    // he rises off the saddle and puts both feet down over the last 0.3 s of the bike's roll, still as it stops
    const turun = sm((tl - (T * 0.55 - 0.3)) / 0.3), angkat = TENGGELAM * turunDi(q), roll = 0.2 * oleng, sadel = naikkan([N_BEBEK.x, N_BEBEK.y, 0], angkat);
    const at = dariDepan(depanDi(q), yawDi(q) + 0.16 * oleng * (1 - 0.8 * turunDi(q)));
    return {cam: W([1.5 - 0.3 * u, 1.35, 3.3 - 0.2 * u]), at: W([-1.85, 0.86, 0.2]), fov: 46, benda: (
      <Panggung {...P}>
        <Motoris at={at} jarak={q} c={MOTOR_FAJAR} frame={frame} angkat={angkat} roll={roll} />
        {/* the rider in the bike's own frame: tipped with it in the saddle, upright once he stands */}
        <group position={[at.x, 0, at.z]} rotation={[roll, at.yaw, 0, 'YXZ']}>
          <group position={[mix(sadel[0], -0.2, turun), mix(sadel[1], 0, turun), 0]} rotation={[0, 0, Math.asin(angkat / (0.59 + RODA_D)) * (1 - turun)]}>
            <Warga hero={hero} helm={helmDari(hero)} pose="berdiri" expr={s.opsi.expr ?? 'kaget'} frame={frame} bawa={false} rotationY={Math.PI / 2} sendi={campur({...DUDUK, yaw: -0.3}, {...KANGKANG, yaw: -0.5, pitch: -0.2}, turun)} />
          </group>
        </group>
      </Panggung>)};
  }
  if (beat === 4) {
    // he stands on its right, turned to it, one hand on the grip and one on the seat's rail, and heaves it back in jerks
    const tarik = 0.5 + 0.5 * Math.sin(tl * 6.2 - 1.4), at: Titik = {...MACET, x: MACET.x - 0.03 * tarik, yaw: YAW2 + 0.03 * Math.sin(tl * 6.2)};
    const p: V3 = [-0.1 - 0.05 * tarik, 0, 0.52], ry = Math.PI - 0.25, dasar: Pose = {...pose('berdiri', tl), hip: [-0.4, 0.2], knee: [0.45, 0.2], y: -0.06, lean: 0.34 - 0.1 * tarik, yaw: 0.35, pitch: -0.12};
    const sendi = raih(raih(dasar, 1, keOrang(naikkan([-0.52, 0.8, 0.13], TENGGELAM), p, ry)), -1, keOrang(naikkan(GRIP(1), TENGGELAM), p, ry));
    return {cam: W(lok(MACET, [-3.1 + 0.25 * u, 0.62, -1.25 + 0.2 * u])), at: W(lok(MACET, [0.0, 0.8, 0.3])), fov: 46, benda: (
      <Panggung {...P}>
        <Motoris at={at} jarak={Q2 - 0.03 * tarik} c={MOTOR_FAJAR} frame={frame} angkat={TENGGELAM} />
        <Warga hero={hero} helm={helmDari(hero)} pose="berdiri" expr={s.opsi.expr ?? 'takut'} frame={frame} bawa={false} position={lok(at, p)} rotationY={ry + at.yaw} sendi={sendi} />
      </Panggung>)};
  }
  // beat 1: on the rails' doorstep; the bar jerks from side to side
  const g = Math.sin(tl * 15) * (0.35 + 0.65 * sm(tl / 0.35)), q = -0.35 + 0.75 * u, at = dariDepan(depanDi(q), yawDi(q) + 0.1 * g * (1 - 0.75 * turunDi(q)));
  const tetap = dariDepan(depanDi(q), yawDi(q));
  return {cam: W(lok(tetap, [-0.16 + 0.08 * u, 1.97, 1.02])), at: W(lok(tetap, [0.13, 0.99, 0.43])), fov: 64, shake: 0.012, benda: (
    <Panggung {...P}>
      <Motoris at={at} jarak={q} hero={hero} expr={s.opsi.expr ?? 'takut'} c={MOTOR_FAJAR} frame={frame} roll={0.06 * g} angkat={TENGGELAM * turunDi(q)} sendi={DUDUK}>
        {([1, -1] as const).map((k) => <Spion key={k} sisi={k} hero={hero} expr={s.opsi.expr ?? 'takut'} frame={frame} />)}
      </Motoris>
    </Panggung>)};
};
