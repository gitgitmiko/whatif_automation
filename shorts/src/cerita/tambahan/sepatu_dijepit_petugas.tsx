import {V3} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {Box} from '../../kit3d/core';
import {F_HENTI, P, Peron, RAKA_D, RAKA_I, S_RAKA, Sepatu, W, YP, dariLokal, hadap, mix, pintuDi, raka, rangka, ryKeRel, sm, tambah} from './nenek_tongkat_ujung_peron';
import {RakaHp} from './celah_menganga_pintu';
import {Sosok, pose, tanganP} from './tikungan_rel_kampung';

// The curved platform empty after the train has gone, a dusk sky (nenek_tongkat_ujung_peron's stage). beat 1: low
// from the platform edge: a station officer reaches a long grabber down under the edge and lifts Raka's white sneaker
// out; Raka, one foot in a sock, stands beside him, relieved.
const PETUGAS: Hero3D = {pemeran: 'petugas_palang'};
export const sepatu_dijepit_petugas = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, frame = Math.round(tl * 30), expr = s.opsi.expr ?? 'lega';
  const ry = ryKeRel(S_RAKA), at = P(S_RAKA, 0.5);
  const p = pose('memeriksa', tl, {lean: 0.35, pitch: 0.45, sh: [[-0.9, 0.1], [-0.9, 0.12]], el: [-0.4, -0.35]});
  const h = tanganP(p, -1).map((v) => v * 1.03) as V3, tangan = dariLokal(at, ry, h);
  // the grabber's tip: down in the gap, then up out of it with the shoe (a pole that slides shorter as it comes up)
  const q = pintuDi(F_HENTI, RAKA_I, RAKA_D, 0), e = P(S_RAKA, 0), bawah: V3 = [(q[0] + e[0]) / 2, 0.42, (q[2] + e[2]) / 2];
  const k = sm((u - 0.18) / 0.6), f = rangka(S_RAKA);
  const atas: V3 = tambah(tangan, [-f.nx * 0.55, 0.15, -f.nz * 0.55]);
  const ujung: V3 = [mix(bawah[0], atas[0], k), mix(bawah[1], atas[1], k) + 0.25 * Math.sin(Math.PI * k), mix(bawah[2], atas[2], k)];
  const d: V3 = [ujung[0] - tangan[0], ujung[1] - tangan[1], ujung[2] - tangan[2]], L = Math.hypot(...d);
  const mid: V3 = [(tangan[0] + ujung[0]) / 2, (tangan[1] + ujung[1]) / 2, (tangan[2] + ujung[2]) / 2];
  const rot: V3 = [Math.atan2(Math.hypot(d[0], d[2]), d[1]), 0, 0], yaw = hadap(d[0], d[2]);
  const pR = P(S_RAKA - 1.05, 1.15), ryR = hadap(at[0] - pR[0], at[2] - pR[2]);
  const cam = P(S_RAKA + 3.1 - 0.25 * u, -0.2, YP + 0.55 + 0.1 * u), lihat = P(S_RAKA - 0.35, 0.1, YP + 0.55);
  return {
    cam: W(cam), at: W(lihat), fov: 52,
    benda: (
      <Peron gaya={{senja: true}}>
        <Sosok hero={PETUGAS} p={p} expr="fokus" at={at} ry={ry} tl={tl} />
        {/* the grabber: a grey pole, a trigger grip at the hand, two jaws at the tip */}
        <group position={mid} rotation={[0, yaw, 0]}><group rotation={rot}>
          <mesh castShadow><cylinderGeometry args={[0.014, 0.014, L, 8]} /><meshStandardMaterial color="#9aa0a6" metalness={0.7} roughness={0.35} /></mesh>
          <Box p={[0, L / 2 - 0.08, 0.03]} s={[0.03, 0.12, 0.05]} c="#d63a2a" />
          {[-1, 1].map((sd) => <Box key={sd} p={[sd * 0.03, -L / 2 - 0.03, 0]} s={[0.012, 0.08, 0.04]} c="#2a2a2a" />)}
        </group></group>
        <group position={tambah(ujung, [0, -0.07, 0])} rotation={[0.3 + 0.6 * k, yaw + 1.2, 0.2]}><Sepatu /></group>
        <RakaHp hero={raka(s)} expr={expr} at={pR} ry={ryR - 0.35} tl={tl} kaus ubah={{pitch: 0.15}} />
      </Peron>
    ),
  };
};
