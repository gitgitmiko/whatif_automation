import {V3} from '../../kit3d/core';
import {Pose} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {HARJO_P, P_REL, Panggung, RY_BIDIK, Sosok, W, WARUNG, Waterpass, dariLokal, diWarung, hadap, harjo, kepalaP, lerpPose, mix, pose, raih, sm, tanganP} from './tikungan_rel_kampung';
import {Bangku3} from './warung_tikungan_gosip';

// Pak Harjo sights the bend with his yellow spirit level from the shoulder outside the fence (tikungan_rel_kampung's
// stage: he stands on the tangent of the bend's middle P, so the track at P is seen end-on). beat 1: straight behind
// his head, the level held flat at eye height against the rails far off; 2: close past the level, the bubble dead
// centre, the rails beyond plainly tilted against its straight edge; 3: wide from beside the warung: he lowers it and
// turns to the people there, who nod; 4: low in front of him, he points at the bend, angry.

// both hands on the level held level at eye height, out to his right so his eye (and a lens) can sight along it
const BIDIK_L: V3 = [-0.17, 1.5, 0.46], BIDIK_R: V3 = [-0.74, 1.5, 0.4];
export const pegangDatar = (tl: number, turun = 0): {p: Pose; mid: V3} => {
  const y = mix(1.5, 0.98, turun), zf = mix(0.44, 0.3, turun);
  let p = pose('berdiri', tl, {sh: [[-1.2, 0.05], [-1.2, 0.05]]});
  p = raih(p, 1, [BIDIK_L[0], y, zf]);
  p = raih(p, -1, [BIDIK_R[0], y, zf]);
  const a = tanganP(p, 1), b = tanganP(p, -1);
  return {p, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.035, (a[2] + b[2]) / 2]};
};
const keDunia = (l: V3, ry = RY_BIDIK) => W(dariLokal(HARJO_P, ry, l));

export const waterpass_bidik = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, hero = harjo(s), ex = s.opsi.expr ?? 'fokus';
  if (beat === 2) {
    // past the vial (out to his right) along the level's top edge to the rails at P
    const {p, mid} = pegangDatar(tl);
    // higher and further back so the level is a bar across the lower part and the rails sit clear above its edge
    const c: V3 = [mid[0] + 0.02, mid[1] + 0.16 - 0.02 * u, mid[2] - 1.6 + 0.25 * u];
    const at = W(P_REL);
    return {
      cam: keDunia(c), at: [at[0], at[1] + 0.05, at[2]], fov: 20,
      benda: (
        <Panggung tl={tl}>
          <Sosok hero={hero} p={p} expr={ex} at={HARJO_P} ry={RY_BIDIK} tl={tl}>
            <group position={mid}><Waterpass /></group>
          </Sosok>
        </Panggung>
      ),
    };
  }
  if (beat === 3) {
    // wide from beside the warung: the level comes down, he turns round to the bench; they nod along
    const k = sm(u / 0.55), turn = sm((u - 0.3) / 0.45);
    const {p, mid} = pegangDatar(tl, k);
    const keW = hadap(WARUNG[0] - HARJO_P[0], WARUNG[2] - HARJO_P[2]);
    const ry = mix(RY_BIDIK, keW + 0.5, turn);
    // from the road side of the bench, low: the bench's backs near on one side, Pak Harjo beyond
    const B = diWarung([0.05, 0, 1.62]), dx = HARJO_P[0] - B[0], dz = HARJO_P[2] - B[2], dl = Math.hypot(dx, dz);
    const nx = dx / dl, nz = dz / dl, SISI = 1;
    // behind the bench, its people in the foreground, Pak Harjo beyond them
    const camB3: V3 = [B[0] - nx * 0.9 - nz * 1.7 * SISI, 1.15, B[2] - nz * 0.9 + nx * 1.7 * SISI];
    const atB3: V3 = [mix(B[0], HARJO_P[0], 0.45), 1.05, mix(B[2], HARJO_P[2], 0.45)];
    return {
      cam: W(camB3), at: W(atB3), fov: 52,
      benda: (
        <Panggung tl={tl}>
          <Sosok hero={hero} p={{...p, yaw: 0.25 * turn}} expr={ex} at={HARJO_P} ry={ry} tl={tl}>
            <group position={mid}><Waterpass /></group>
          </Sosok>
          <Bangku3 s={s} tl={tl} keluar angguk={sm((u - 0.45) / 0.2)} expr="datar" lihat={0.3} />
        </Panggung>
      ),
    };
  }
  if (beat === 4) {
    // low in front of him: his left arm out at the bend, the level in his right hand at his side
    const ry = RY_BIDIK - 1.05, rel = RY_BIDIK - ry;   // P's direction in his own frame: out to his left-front
    let p = pose('menunjuk', tl, {sh: [[-1.45, 0.35], [0.05, 0.12]], el: [0, -0.2], yaw: 0.6 + 0.05 * Math.sin(tl * 5)});
    p = raih(p, 1, [0.18 + 0.56 * Math.sin(rel), 1.28, 0.56 * Math.cos(rel)]);
    const hb = tanganP(p, -1), shake = 0.012 * Math.sin(tl * 14);
    const c: V3 = [mix(0.55, 0.35, u), 0.95, mix(1.9, 1.7, u)];
    return {
      cam: keDunia(c, ry), at: keDunia([0.1, 1.08, 0], ry), fov: 46,
      benda: (
        <Panggung tl={tl}>
          <Sosok hero={hero} nama="menunjuk" p={{...p, pitch: -0.1 + shake}} expr={s.opsi.expr ?? 'marah'} at={HARJO_P} ry={ry} tl={tl}>
            <group position={[hb[0], hb[1] - 0.04, hb[2]]} rotation={[0, 0, Math.PI / 2]}><Waterpass /></group>
          </Sosok>
        </Panggung>
      ),
    };
  }
  // beat 1: straight behind his head, over it a little, the level across his sight line and the bend beyond
  const {p, mid} = pegangDatar(tl);
  const h = kepalaP(p);
  const c: V3 = [mix(-0.2, -0.26, u), h[1] + 0.24, mix(-0.95, -0.8, u)];
  const at = W(P_REL);
  return {
    cam: keDunia(c), at: [at[0], at[1] - 1.4, at[2]], fov: 30,
    benda: (
      <Panggung tl={tl}>
        <Sosok hero={hero} p={p} expr={ex} at={HARJO_P} ry={RY_BIDIK} tl={tl}>
          <group position={mid}><Waterpass /></group>
        </Sosok>
      </Panggung>
    ),
  };
};
const mixV3 = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export {lerpPose};
