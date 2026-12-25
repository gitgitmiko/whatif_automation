import {V3} from '../../kit3d/core';
import {Pose} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {BANGKU_X, BANGKU_Z, BAPAK2, Gelas, MEJA_Y, MEJA_Z, Panggung, RY_WARUNG, Sosok, W, cl, diWarung, ijah, lerpPose, mix, pose, raih, sm, tanganP} from './tikungan_rel_kampung';

// The wooden warung facing the bend (tikungan_rel_kampung's stage). beat 1: from inside, past the jars on the counter,
// Bu Ijah and two men on the bench out front pointing back at the bend behind them as they talk; 2: close at table
// height, Bu Ijah's hand slowly tipping an empty coffee glass over on the table: the train rolling over.

// the three on the bench (warung frame: they face the counter, -z), all seated
// keluar: turned round to face the road; angguk: nodding; berdiri: 0 seated .. 1 standing; lihat: heads turned to (warung frame)
export const Bangku3: React.FC<{s: ShotIn; tl: number; tunjuk?: number; expr?: string; keluar?: boolean; angguk?: number; berdiri?: number; tawa?: number; lihat?: number}> =
  ({s, tl, tunjuk = 0, expr = 'senang', keluar, angguk = 0, berdiri = 0, tawa = 0, lihat = 0}) => {
    const ryL = RY_WARUNG + (keluar ? 0 : Math.PI);
    const ngobrol = (i: number) => (keluar ? 0.08 : 0.18) * Math.sin(tl * 2.2 + i * 2.1);
    const dasar = (i: number, ubah: Partial<Pose>): Pose => {
      const k = sm(cl((berdiri * 1.25 - i * 0.08))), b = lerpPose(pose('duduk', tl), pose('berdiri', tl), k);
      const nod = angguk * Math.max(Math.sin(tl * 6 + i * 1.7), 0) * 0.3, gelak = tawa * Math.abs(Math.sin(tl * 8 + i * 1.3));
      return {...b, ...ubah, pitch: (ubah.pitch ?? 0) + nod - gelak * 0.18, lean: (b.lean ?? 0) - gelak * 0.12, yaw: (ubah.yaw ?? 0) + lihat * (0.5 - i * 0.25)};
    };
    // Bu Ijah: left arm out and back towards the bend (warung -x), head round to it
    const pi = dasar(0, tunjuk > 0 ? {sh: [[mix(-0.7, 0.35, tunjuk), mix(0.1, 1.35, tunjuk)], [-0.7, 0.1]], el: [mix(-0.7, -0.1, tunjuk), -0.7], yaw: mix(ngobrol(0), 0.75, tunjuk)} : {yaw: ngobrol(0)});
    const pk = dasar(1, tunjuk > 0 ? {sh: [[mix(-0.7, -0.2, tunjuk), mix(0.1, 1.5, tunjuk)], [-0.7, 0.1]], el: [mix(-0.7, -0.05, tunjuk), -0.7], yaw: mix(ngobrol(1), 0.55, tunjuk)} : {yaw: ngobrol(1)});
    const p2 = dasar(2, {yaw: ngobrol(2) + (keluar ? -0.1 : 0.25)});
    const z = BANGKU_Z + (keluar ? -0.02 : 0.08);
    return (
      <group>
        <Sosok hero={ijah(s)} p={pi} expr={expr} at={diWarung([BANGKU_X[0], 0.08, z])} ry={ryL + (keluar ? 0.15 : -0.15)} tl={tl} />
        <Sosok hero={{pemeran: 'bapak_kampung'}} p={pk} expr={expr} at={diWarung([BANGKU_X[1], 0.08, z])} ry={ryL} tl={tl + 0.3} />
        <Sosok hero={BAPAK2} p={p2} expr={expr === 'datar' ? 'datar' : expr} at={diWarung([BANGKU_X[2], 0.08, z])} ry={ryL + (keluar ? -0.2 : 0.25)} tl={tl + 0.7} />
      </group>
    );
  };

export const warung_tikungan_gosip = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    // Bu Ijah's right hand round the glass, tipping it over its edge, slowly
    const ryL = RY_WARUNG + Math.PI, me = diWarung([BANGKU_X[0], 0.08, BANGKU_Z + 0.08]);
    const k = sm(u / 0.9), tilt = 1.35 * k;
    // the glass in the warung frame: its base edge on the table (towards the bend, warung -x), falling that way
    const G0: V3 = [BANGKU_X[0] + 0.12, MEJA_Y, MEJA_Z + 0.12];
    const tip: V3 = [G0[0] - 0.036 + Math.cos(tilt) * 0.036 - Math.sin(tilt) * 0.07, MEJA_Y + Math.sin(tilt) * 0.036 + Math.cos(tilt) * 0.07, G0[2]];
    // the hand's target in her own frame (she is turned ryL - 0.15 about her origin)
    const a = ryL - 0.15 - RY_WARUNG, dx = tip[0] - BANGKU_X[0], dz = tip[2] - (BANGKU_Z + 0.08);
    const ke: V3 = [dx * Math.cos(a) - dz * Math.sin(a), tip[1] - 0.08 + 0.02, dx * Math.sin(a) + dz * Math.cos(a)];
    const p = raih(pose('duduk', tl, {pitch: 0.35, yaw: -0.1}), -1, ke);
    // where the palm really got to (warung frame): the glass is put under it so she holds it
    const hl = tanganP(p, -1), hx = BANGKU_X[0] + hl[0] * Math.cos(a) + hl[2] * Math.sin(a), hz = BANGKU_Z + 0.08 - hl[0] * Math.sin(a) + hl[2] * Math.cos(a);
    G0[0] += hx - tip[0]; G0[2] += hz - tip[2];
    const cam = diWarung([mix(-0.3, -0.42, u), MEJA_Y + 0.42, MEJA_Z - 0.95 + 0.06 * u]);
    return {
      cam: W(cam), at: W(diWarung([G0[0] - 0.02, MEJA_Y + 0.26, G0[2] + 0.02])), fov: 46,
      benda: (
        <Panggung tl={tl} atap={false}>
          <Sosok hero={ijah(s)} p={p} expr="senang" at={me} ry={ryL - 0.15} tl={tl} />
          <group position={diWarung([G0[0] - 0.036, MEJA_Y, G0[2]])} rotation={[0, RY_WARUNG, 0]}>
            <group rotation={[0, 0, tilt]}><group position={[0.036, 0, 0]}><Gelas isi={0} /></group></group>
          </group>
        </Panggung>
      ),
    };
  }
  // beat 1: from inside the warung, out over the counter's jars to the bench and the bend behind
  const tunjuk = sm((u - 0.08) / 0.3);
  return {
    cam: W(diWarung([mix(-0.2, -0.45, u), 1.5, -1.3])), at: W(diWarung([-0.9, 0.85, 5])), fov: 54,
    benda: (
      <Panggung tl={tl} atap={false}>
        <Bangku3 s={s} tl={tl} tunjuk={tunjuk} />
      </Panggung>
    ),
  };
};
