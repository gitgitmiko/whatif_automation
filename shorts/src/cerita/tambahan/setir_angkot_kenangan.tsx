import {Box, V3} from '../../kit3d/core';
import {Hero3D, Pose} from '../../kit3d/person';
import {KENDARAAN, Kendaraan} from '../../kit3d/kendaraan';
import {RUANG, Ruang, diRuang} from '../../kit3d/ruang';
import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {udin} from './udin_jendela_ekonomi';
import {Sosok, dariLokal, mix, pose, raih, sm} from './tikungan_rel_kampung';

// Udin's memory: inside his angkot on a kampung road at midday, warm light like a flashback.
// beat 1: from the front passenger seat, his hands swing the wheel quickly, the knob on its rim going round;
// 2: from behind the driver's seat towards the windscreen, a motorbike cuts in ahead, the angkot swerves a little, the
// passengers on the benches sway, nobody is hurt.

const ANG = 'angkot' as const, LAJU = 9;
const tempat = (n: string) => (RUANG.angkot.tempat as Record<string, {p: V3; ry: number; pose: string}>)[n];
const SUPIR = tempat('supir');
const RODA_SETIR: V3 = [1.33, 0.86, 0.42], R_SETIR = 0.195;
// a point on the wheel's rim at angle a (the wheel as the room builds it: turned to face the driver, tilted 0.55)
const rim = (a: number): V3 => {
  // the torus's (cos a, sin a, 0) turned by Ry(PI/2) then Rz(0.55); a = PI/2 is the top
  const y = R_SETIR * Math.sin(a), z = -R_SETIR * Math.cos(a);
  const c = Math.cos(0.55), s = Math.sin(0.55);
  return [RODA_SETIR[0] - y * s, RODA_SETIR[1] + y * c, RODA_SETIR[2] + z];
};
// a room point into a seated person's own frame
const keLokal = (at: V3, ry: number, q: V3): V3 => { const dx = q[0] - at[0], dz = q[2] - at[2]; return [dx * Math.cos(ry) - dz * Math.sin(ry), q[1] - at[1], dx * Math.sin(ry) + dz * Math.cos(ry)]; };
// the wheel drawn again over the room's own, so it can turn: rim, three spokes, a hub and the knob drivers fit
const Setir: React.FC<{putar: number}> = ({putar}) => (
  <group position={diRuang(RODA_SETIR)} rotation={[0, Math.PI / 2, 0.55, 'ZYX']}>
    <group rotation={[0, 0, putar]}>
      <mesh castShadow><torusGeometry args={[R_SETIR + 0.004, 0.021, 10, 36]} /><meshStandardMaterial color="#1b1d20" roughness={0.6} /></mesh>
      {[0, 2.1, 4.2].map((a) => <Box key={a} p={[Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0]} s={[0.18, 0.03, 0.02]} rot={[0, 0, a]} c="#2b2e33" />)}
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.04, 18]} /><meshStandardMaterial color="#2b2e33" /></mesh>
      <mesh position={[0, R_SETIR, 0.03]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.022, 0.022, 0.05, 12]} /><meshStandardMaterial color="#e8b52a" roughness={0.4} /></mesh>
    </group>
  </group>
);
// someone on a bench, swaying sideways with the swerve (roll about the feet)
const Goyang: React.FC<{hero: Hero3D; n: string; tl: number; roll: number; expr?: string; ubah?: Partial<Pose>}> = ({hero, n, tl, roll, expr = 'biasa', ubah = {}}) => {
  const t = tempat(n);
  return (
    <group position={diRuang(t.p)} rotation={[0, t.ry, 0]}>
      <group rotation={[0, 0, roll]}><Sosok hero={hero} p={pose('duduk', tl, ubah)} expr={expr} at={[0, 0, 0]} ry={0} tl={tl} /></group>
    </group>
  );
};
const IBU: Hero3D = {pemeran: 'ibu', seragam: '#2f8a86', hijab: '#d9a54a', celana: '#3a3a3a'};
const ANAK: Hero3D = {pemeran: 'anak_sd'};
const BAPAK: Hero3D = {pemeran: 'bapak_kampung'};
const GADIS: Hero3D = {pemeran: 'gadis', seragam: '#c94f7c', celana: '#2f3e57'};

export const setir_angkot_kenangan = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), hU = udin(s);
  // the wheel: brisk turns in beat 1; in beat 2 a hard flick left and back as the bike cuts in
  const banting = beat === 2 ? sm((u - 0.25) / 0.15) - sm((u - 0.55) / 0.25) : 0;
  const putar = beat === 2 ? 1.6 * banting : 1.3 * Math.sin(tl * 2.6) + 0.4 * Math.sin(tl * 5.1);
  // both hands on the rim, a quarter of a turn either side of the top, going round with it
  let p = pose('duduk', tl, {lean: 0.08});
  const at = SUPIR.p, ry = SUPIR.ry;
  p = raih(p, 1, keLokal(at, ry, rim(putar + Math.PI / 2 - 1.2)));
  p = raih(p, -1, keLokal(at, ry, rim(putar + Math.PI / 2 + 1.2)));
  const supir = <Sosok hero={hU} p={p} expr={beat === 2 ? 'fokus' : 'senang'} at={diRuang(at)} ry={ry} tl={tl} />;
  // a warm wash: the memory
  const hangat = <><pointLight position={diRuang([0.2, 1.4, 0])} intensity={2.2} distance={6} color="#ffb15a" /><ambientLight intensity={0.35} color="#ffcf8a" /></>;
  if (beat === 2) {
    const roll = 0.12 * banting * Math.cos(Math.max(u - 0.3, 0) * 9) * Math.exp(-Math.max(u - 0.45, 0) * 3);
    // the bike: overtakes on the right and cuts across ahead, towards the kerb side
    const k = sm((u - 0.05) / 0.45), mx = mix(1.5, 6.5, k) + 2 * u, mz = mix(1.6, -0.6, sm((u - 0.2) / 0.4));
    const j = 'motor_matic' as const, n = KENDARAAN[j].naik;
    const cam = diRuang([0.05 + 0.1 * u, 1.24, 0.12 + 0.05 * Math.sin(tl * 7) * banting]), dz = 0.6 * banting;
    return {cam, at: diRuang([3.2, 0.82, 0.2 - dz]), fov: 62, dalam: true, shake: 0.012 * banting,
      benda: (
        <group>
          <Ruang jenis={ANG} jalan={LAJU * tl + 60} frame={frame} />
          <Setir putar={putar} />
          {supir}
          <Goyang hero={IBU} n="kanan3" tl={tl} roll={roll} expr={banting > 0.3 ? 'kaget' : 'biasa'} />
          <Goyang hero={ANAK} n="kiri2" tl={tl} roll={roll} expr={banting > 0.3 ? 'kaget' : 'senang'} />
          <Goyang hero={BAPAK} n="kanan5" tl={tl} roll={roll * 0.8} />
          <group position={diRuang([mx, -0.36, mz])} rotation={[0, -0.25 * sm((u - 0.2) / 0.4) * (1 - sm((u - 0.6) / 0.3)), 0]}>
            <Kendaraan jenis={j} c="#c3202a" jarak={tl * 12} />
            <Warga hero={{pemeran: 'pemuda', seragam: '#3d3f46'}} helm="#2a5fa8" pose="menyetir" frame={frame} bawa={false} position={[n.x, n.y, 0]} rotationY={Math.PI / 2} sendi={n.sendi} />
          </group>
          {hangat}
        </group>
      )};
  }
  // beat 1: from the front passenger seat, close on the hands and the wheel
  const fokus = dariLokal([0, 0, 0], 0, RODA_SETIR);
  return {cam: diRuang([0.78 + 0.08 * u, 1.18 - 0.04 * u, -0.38 + 0.06 * u]), at: diRuang([fokus[0], fokus[1] + 0.08, fokus[2] - 0.04]), fov: 44, dalam: true,
    benda: (
      <group>
        <Ruang jenis={ANG} jalan={LAJU * tl} frame={frame} isi={{kanan3: 'ibu', kiri2: 'gadis'}} />
        <Setir putar={putar} />
        {supir}
        <Sosok hero={GADIS} p={pose('duduk', tl)} expr="biasa" at={diRuang(tempat('kanan1').p)} ry={tempat('kanan1').ry} tl={tl} />
        {hangat}
      </group>
    )};
};
