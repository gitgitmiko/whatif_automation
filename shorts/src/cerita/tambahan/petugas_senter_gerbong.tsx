import * as THREE from 'three';
import {V3} from '../../kit3d/core';
import {Pose, poseAt} from '../../kit3d/person';
import {Pemeran} from '../../kit3d/tokoh/pemeran';
import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {Berkas, Cahaya, EKOR, GEDUNG, KeretaBarang, Latar, PERON, Sorot, depanUntuk, tanganKanan} from './kamar_kontrakan_jendela_rel';

// A torch in a hand (worked out by tanganKanan), pointed at `ke`; nyala: switched on (the lens, the beam in the air
// and the light it throws)
export const Senter: React.FC<{tangan: {p: V3}; ke: V3; nyala: boolean; panjang?: number}> = ({tangan, ke, nyala, panjang}) => {
  const p = tangan.p, d = new THREE.Vector3(ke[0] - p[0], ke[1] - p[1], ke[2] - p[2]).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  const ujung: V3 = [p[0] + d.x * 0.13, p[1] + d.y * 0.13, p[2] + d.z * 0.13];
  const L = panjang ?? Math.hypot(ke[0] - ujung[0], ke[1] - ujung[1], ke[2] - ujung[2]);
  const akhir: V3 = [ujung[0] + d.x * L, ujung[1] + d.y * L, ujung[2] + d.z * L];
  return (
    <group>
      <group position={p} quaternion={q}>
        <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.018, 0.018, 0.17, 12]} /><meshStandardMaterial color="#1c1d20" roughness={0.5} /></mesh>
        <mesh position={[0, 0.115, 0]}><cylinderGeometry args={[0.03, 0.02, 0.04, 14]} /><meshStandardMaterial color="#b8bcc0" metalness={0.8} roughness={0.3} /></mesh>
        <mesh position={[0, 0.136, 0]}><circleGeometry args={[0.027, 14]} /><meshBasicMaterial color={nyala ? '#fffbe8' : '#6b6e72'} toneMapped={!nyala} side={THREE.DoubleSide} /></mesh>
      </group>
      {nyala && <>
        <Cahaya p={ujung} c="#fff3d0" s={0.5} />
        <Berkas p={ujung} ke={akhir} r={Math.max(L * 0.09, 0.2)} o={L > 8 ? 0.05 : 0.1} />
        <Sorot p={ujung} ke={akhir} i={60} sudut={0.2} jarak={L * 1.4 + 3} />
      </>}
    </group>
  );
};
// the story's railwayman (the one in the gate keeper's uniform, else Pak Joko) and its young man (else Bayu)
export const petugasDari = (s: ShotIn) => Object.values(s.tokoh).find((h) => h.pemeran === 'petugas_palang') ?? s.tokoh['Pak Joko'];
export const pemudaDari = (s: ShotIn) => s.tokoh['Bayu'] ?? Object.values(s.tokoh).find((h) => h.pemeran !== 'petugas_palang') ?? Object.values(s.tokoh)[0];
// the officer of the story (or the cast's station man) at p
export const Petugas: React.FC<{s: ShotIn; pose: string; expr: string; frame: number; p: V3; ry: number; sendi?: Partial<Pose>; ucap?: [number, number]}> = ({s, pose, expr, frame, p, ry, sendi, ucap}) => {
  const h = petugasDari(s), mulut = ucap ? {ucap} : {};  // no ucap: a speaker's own lips
  return h ? <Warga hero={h} pose={pose} expr={expr} frame={frame} position={p} rotationY={ry} sendi={sendi} bawa={false} {...mulut} />
    : <Pemeran siapa="petugas_palang" pose={pose} expr={expr} frame={frame} position={p} rotationY={ry} sendi={sendi} bawa={false} {...mulut} />;
};
export const SIAPA = 'petugas_palang';
// the right arm holding a torch, the left as the pose has it
export const pegangSenter = (pose: string, frame: number, kanan: [number, number], siku: number): Partial<Pose> => {
  const P = poseAt(pose, frame);
  return {sh: [P.sh[0], kanan], el: [P.el[0], siku]};
};

// Night at the small station, the container train standing. 1: low from the platform, the officer comes down the steps
// of the station building switching his torch on. 2: moving alongside him as he walks the wagons, the beam sweeping
// the wheels and the couplings. 3: over his shoulder at the end of the last wagon: the torch lights the empty track
// behind the train far into the dark.
export const petugas_senter_gerbong = (s: ShotIn): ShotOut => {
  const frame = Math.round(s.tl * 30), beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'fokus';
  const kereta = <KeretaBarang front={depanUntuk(EKOR)} frame={frame} buntut="kosong" />;
  if (beat === 2) {
    const z = -123 + 1.3 * s.tl, x = 3.0, sendi = {...pegangSenter('berjalan', frame, [-0.5, 0.5], -0.35), yaw: -0.55};
    const tangan = tanganKanan(SIAPA, 'berjalan', frame, sendi, [x, PERON.y, z], 0);
    const ke: V3 = [1.0, 0.7 + 0.25 * Math.sin(frame * 0.09), z + 1.8 + 1.6 * Math.sin(frame * 0.11)];
    return {cam: [5.5, 1.85, z + 1.9], at: [2.5, 1.45, z - 0.2], fov: 44, benda: (
      <group>
        <Latar frame={frame} />{kereta}
        <Petugas s={s} pose="berjalan" expr={expr} frame={frame} p={[x, PERON.y, z]} ry={0} sendi={sendi} />
        <Senter tangan={tangan} ke={ke} nyala />
      </group>)};
  }
  if (beat === 3) {
    const p: V3 = [2.35, PERON.y, EKOR + 1.1], ry = -0.25, sendi = {...pegangSenter('berdiri', frame, [-1.3, 0.22], -0.1), yaw: -0.15, pitch: 0.12};
    const tangan = tanganKanan(SIAPA, 'berdiri', frame, sendi, p, ry);
    const ke: V3 = [0.1 + 0.3 * Math.sin(frame * 0.05), 0.4, EKOR + 20 + 6 * s.u];
    return {cam: [1.95 + 0.1 * s.u, 2.3, EKOR - 1.6 - 0.4 * s.u], at: [0.5, 1.0, EKOR + 22], fov: 46, benda: (
      <group>
        <Latar frame={frame} />{kereta}
        <Petugas s={s} pose="berdiri" expr={expr} frame={frame} p={p} ry={ry} sendi={sendi} />
        <Senter tangan={tangan} ke={ke} nyala />
      </group>)};
  }
  // 1: down the three steps from the building's door, the torch clicked on halfway
  const k = Math.min(s.u / 0.85, 1), x = GEDUNG.x1 - 0.05 - 1.25 * k;
  const y = x > 7.37 ? GEDUNG.lantai : x > 7.14 ? 0.85 : x > 6.91 ? 0.65 : PERON.y, z = GEDUNG.pintuZ - 0.1;
  const pose = k < 1 ? 'berjalan' : 'berdiri', sendi = pegangSenter(pose, frame, [-0.75, 0.2], -0.55);
  const tangan = tanganKanan(SIAPA, pose, frame, sendi, [x, y, z], -Math.PI / 2);
  return {cam: [3.4, 0.95 + 0.1 * s.u, -135.8 + 0.4 * s.u], at: [6.9, 1.2, z + 0.3], fov: 42, benda: (
    <group>
      <Latar frame={frame} />{kereta}
      <Petugas s={s} pose={pose} expr={expr} frame={frame} p={[x, y, z]} ry={-Math.PI / 2} sendi={sendi} />
      <Senter tangan={tangan} ke={[x - 4, PERON.y, z - 0.8]} nyala={s.u > 0.5} />
      <pointLight position={[5.2, 2.4, z - 1.6]} intensity={2.5} distance={5} decay={1.5} color="#ffe2b8" />
    </group>)};
};
