import {V3} from '../../kit3d/core';
import {Hero3D, Pose} from '../../kit3d/person';
import {Warga, helmDari} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {GRIP, MACET, RODA_JEPIT, TENGGELAM, dariDepan, keOrang, lok, naikkan} from './ban_masuk_celah';
import {MOTOR_FAJAR, MOTOR_YATI, Motoris, Panggung, Titik, W, fajar, slamet, yati} from './perlintasan_serong_atas';
import {cl, mix, pose, raih, sm} from './tikungan_rel_kampung';

// Help for the stuck bike, in the drizzle, the gate still up and the line empty both ways.
// beat 1: Bu Yati has parked well short of the rails and waves at the keeper's post; the keeper trots out in his orange
// vest, looking up and down the line; 2: chest high at Fajar's bike, she points at the front wheel and tells them, the
// two men with their hands on its front; 3: low and close, the wheel comes straight up out of the groove, then they
// push the bike back off the rails.

// someone standing at p in the bike's frame, turned by ry in that frame, with both hands on two places of it
const DiMotor: React.FC<{at: Titik; hero: Hero3D; p: V3; ry: number; kiri: V3; kanan: V3; dasar: Partial<Pose>; expr: string; frame: number; helm?: boolean}> = ({at, hero, p, ry, kiri, kanan, dasar, expr, frame, helm}) => {
  const t = hero.pemeran === 'petugas_palang' ? 1.03 : 1;  // the keeper is a little taller
  const sendi = raih(raih({...pose('berdiri', frame / 30), ...dasar}, 1, keOrang(kiri, p, ry, t)), -1, keOrang(kanan, p, ry, t));
  return <Warga hero={hero} helm={helm ? helmDari(hero) : undefined} pose="berdiri" expr={expr} frame={frame} bawa={false} position={lok(at, p)} rotationY={ry + at.yaw} sendi={sendi} />;
};

export const angkat_ban_bersama = (s: ShotIn): ShotOut => {
  const {tl, u} = s, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), P = {frame, basah: 1, mendung: true}, expr = s.opsi.expr ?? 'fokus';
  const Parkir = <Motoris at={{x: -10.2, z: -2.45, yaw: 0.08}} jarak={0} c={MOTOR_YATI} telur={12} frame={frame} standar />;
  if (beat === 2) {
    const g = Math.sin(tl * 6) * 0.05, at = MACET;
    return {cam: W(lok(at, [2.55 - 0.2 * u, 1.58, 0.14 - 0.2 * u])), at: W(lok(at, [0, 1.16, 0])), fov: 40, benda: (
      <Panggung {...P}>
        <Motoris at={at} jarak={0} c={MOTOR_FAJAR} frame={frame} angkat={TENGGELAM + 0.012 * Math.max(Math.sin(tl * 5), 0)} />
        {/* she stands behind the bike's tail, between the two men, facing the wheel and us */}
        <Warga hero={yati(s)} helm={helmDari(yati(s))} pose="menunjuk" expr={expr} frame={frame} bawa={false} position={lok(at, [-1.2, 0, 0])} rotationY={at.yaw + Math.PI / 2} sendi={{sh: [[-0.98 + g, 0.02], [-0.25, 0.4]], el: [-0.12, -1.5], yaw: -0.08, pitch: 0.06 + g * 0.6, lean: 0.06}} />
        <DiMotor at={at} hero={fajar(s)} helm p={[0.62, 0, 0.75]} ry={Math.PI} kiri={naikkan(GRIP(1), TENGGELAM)} kanan={naikkan([0.66, 0.64, 0.09], TENGGELAM)} dasar={{lean: 0.5, hip: [-0.25, 0.1], knee: [0.3, 0.2], y: -0.05, pitch: -0.1, yaw: 0.35}} expr="takut" frame={frame} />
        <DiMotor at={at} hero={slamet(s)} p={[0.8, 0, -0.77]} ry={-0.2} kiri={naikkan([0.66, 0.64, -0.09], TENGGELAM)} kanan={naikkan(GRIP(-1), TENGGELAM)} dasar={{lean: 0.5, hip: [-0.25, 0.1], knee: [0.3, 0.2], y: -0.05, pitch: -0.1, yaw: -0.3}} expr="fokus" frame={frame + 17} />
      </Panggung>)};
  }
  if (beat === 3) {
    // one, two (two small tries), three: up; then back off the rails
    const coba = 0.03 * Math.max(Math.sin(cl(u / 0.36) * Math.PI * 2), 0), naik = sm((u - 0.38) / 0.16), mundur = sm((u - 0.62) / 0.38) * 1.5, tinggi = mix(TENGGELAM, 0.34, naik) + coba - 0.12 * sm((u - 0.8) / 0.2);
    // pushed back, the bike also turns from the rail's line to the road's, so it leaves the track
    const at: Titik = dariDepan([RODA_JEPIT[0] - mundur, RODA_JEPIT[1]], MACET.yaw * (1 - sm(mundur / 1.5))), jongkok = 1 - naik, lega = u > 0.5;
    // down on bent knees with their backs fairly straight, one a step ahead of the other: the heads stay apart
    const langkah = 0.28 * Math.sin(mundur * 7) * sm(mundur * 4) * sm((1 - u) * 8);
    const badan = {lean: mix(0.24, 0.5, jongkok), hip: [mix(-0.12, -1.1, jongkok) + langkah, mix(0.08, -0.5, jongkok) - langkah] as [number, number], knee: [mix(0.15, 1.6, jongkok), mix(0.12, 1.5, jongkok)] as [number, number], y: mix(-0.02, -0.23, jongkok)};
    const sepatbor = (z: number) => naikkan([0.74, 0.62, z], tinggi), garpu = (z: number) => naikkan([0.5, 0.66, z], tinggi);
    return {cam: W(lok(MACET, [3.15 - 0.1 * u, 0.45 + 0.1 * u, 0.6])), at: W(lok(MACET, [0.4 - 0.25 * u, 0.82, -0.08 * u])), fov: 53, benda: (
      <Panggung {...P}>
        <Motoris at={at} jarak={-mundur} c={MOTOR_FAJAR} frame={frame} angkat={tinggi} />
        <DiMotor at={at} hero={fajar(s)} helm p={[0.36, 0, 0.62]} ry={Math.PI - 0.3} kiri={garpu(0.1)} kanan={sepatbor(0.08)} dasar={{...badan, pitch: -0.25, yaw: 0.45}} expr={lega ? expr : 'fokus'} frame={frame} />
        <DiMotor at={at} hero={slamet(s)} p={[0.8, 0, -0.64]} ry={-0.2} kiri={sepatbor(-0.08)} kanan={garpu(-0.1)} dasar={{...badan, pitch: -0.25, yaw: -0.3}} expr={lega ? 'senang' : 'fokus'} frame={frame + 17} />
      </Panggung>)};
  }
  // beat 1: the keeper runs from his post's door over the pavement to Bu Yati's side, his head turning both ways; he
  // stays between her and the gate's post, his face in the picture to the end
  const lihat = 0.2 + Math.sin(tl * 3.1) * 0.5;
  return {cam: W([-1.5 + 0.35 * u, 1.55, -1.7 + 0.1 * u]), at: W([-6.5, 0.72, -3.42]), fov: 50, benda: (
    <Panggung {...P}>
      {Parkir}
      <Motoris at={MACET} jarak={0} c={MOTOR_FAJAR} frame={frame} angkat={TENGGELAM} />
      <Warga hero={yati(s)} helm={helmDari(yati(s))} pose="melambai" expr={expr} frame={frame} bawa={false} position={[-6.6, 0, -3.0]} rotationY={2.0} sendi={{yaw: -0.1}} />
      <Warga hero={slamet(s)} pose="lari" expr="kaget" frame={frame} bawa={false} position={[mix(-7.4, -5.9, u), 0.135, mix(-5.1, -3.8, u)]} rotationY={0.86} sendi={{yaw: lihat}} />
    </Panggung>)};
};
