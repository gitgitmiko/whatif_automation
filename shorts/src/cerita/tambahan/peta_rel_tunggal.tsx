import {V3, brake} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Cepat, F_STOP, LEN_CEPAT, Lokal, Stasiun, W, XU, cl, mix, mixV, pathCepat, pathLokal, sidingX, sm, sore} from './pangkalan_ojek_stasiun';

// A high drone over the rice fields and the small station like a diorama (pangkalan_ojek_stasiun's place), the line
// painted in light so it reads: beat 1: ONE track (yellow) through the fields either side, splitting in two only at
// the station (the siding in blue), the camera rising; 2: two trains coming at each other from both ends on the same
// single track, still far apart, a marker over each; 3: the local train turning off into the siding and stopping, the
// camera sinking towards the station; 4: the long train running through on the main line past the waiting local,
// then the local pulling out onto the single track behind it, followed from above.

// the painted line: the single main line (yellow) and the siding (blue); k = how much of it is drawn (0-1, from the station out)
export const GarisRel: React.FC<{k: number; nyala: number}> = ({k, nyala}) => {
  const L = 370 * k, siding: V3[] = [];
  // only the station's loop: along the siding beside the platform, then a short diagonal (the points) back onto the
  // yellow line, so from the drone it reads as one track that splits briefly at the station, not two parallel lines
  siding.push([XU, 0.75, -78]);
  for (let z = -60; z <= 60; z += 5) siding.push([sidingX(z), 0.75, z]);
  siding.push([XU, 0.75, 78]);
  return (
    <group position={W([0, 0, 0])}>
      <mesh position={[XU, 0.8, 0]}><boxGeometry args={[2.2, 0.05, 2 * L]} />
        <meshBasicMaterial color="#ffd21f" transparent opacity={0.55 + 0.3 * nyala} toneMapped={false} /></mesh>
      {k > 0.25 && siding.slice(1).map((b, i) => {
        const a = siding[i], len = Math.hypot(b[0] - a[0], b[2] - a[2]);
        return (
          <mesh key={i} position={[(a[0] + b[0]) / 2, 0.82, (a[2] + b[2]) / 2]} rotation={[0, Math.atan2(b[0] - a[0], b[2] - a[2]), 0]}>
            <boxGeometry args={[2.2, 0.05, len + 0.4]} /><meshBasicMaterial color="#2fb5ff" transparent opacity={0.6 + 0.3 * nyala} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};
// a floating marker over a train's front: a downward cone and a ring, big enough to see from the drone
export const Penanda: React.FC<{p: V3; c: string; tl: number}> = ({p, c, tl}) => (
  <group position={[p[0], p[1] + 18 + Math.sin(tl * 5) * 1.5, p[2]]} scale={1.6}>
    <mesh rotation={[Math.PI, 0, 0]}><coneGeometry args={[3.2, 7, 4]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
    <mesh position={[0, -10.5, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[4.5, 6, 24]} /><meshBasicMaterial color={c} transparent opacity={0.8} side={2} toneMapped={false} /></mesh>
  </group>
);
const atasLokal = (f: number): V3 => { const p = pathLokal(f - 7); return [p.x, 4, p.z]; };
const atasCepat = (f: number): V3 => { const p = pathCepat(f - 8); return [p.x, 4.5, p.z]; };
const BIRU = '#2fb5ff', JINGGA = '#ff6a1a';

export const peta_rel_tunggal = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, T = s.T, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  const nyala = 0.5 + 0.5 * Math.sin(tl * 6);
  if (beat === 2) {
    // both trains coming: the local from the south (blue), the long train from the north (orange)
    // from high over the south end looking up the line, so the one track runs up the picture
    const fl = -100 + 6 * tl, fc = -200 + 6 * tl;   // local front z = fl; long train front z = -fc
    const cam = W(mixV([25, 255, -168], [27, 262, -172], u)), at = W([-4, 0, 60]);
    return {
      cam, at, fov: 56,
      benda: (
        <group>
          <Stasiun tl={tl} />
          <GarisRel k={1} nyala={nyala} />
          <Lokal front={fl} frame={frame} lit />
          <Cepat front={fc} frame={frame} lit />
          <Penanda p={atasLokal(fl)} c={BIRU} tl={tl} />
          <Penanda p={atasCepat(fc)} c={JINGGA} tl={tl} />
          {sore(cam)}
        </group>
      ),
    };
  }
  if (beat === 3) {
    // the local swings into the siding and stops; the long train still coming from the north
    const fl = brake(-85, 85 + F_STOP, tl, T * 0.92), fc = -180 + 15 * tl;
    const cam = W(mixV([27, 255, -170], [20, 165, -105], sm(u))), at = W(mixV([-4, 0, 60], [-3, 0, 45], u));
    return {
      cam, at, fov: 52,
      benda: (
        <group>
          <Stasiun tl={tl} />
          <GarisRel k={1} nyala={nyala} />
          <Lokal front={fl} frame={frame} lit />
          <Cepat front={fc} frame={frame} lit />
          <Penanda p={atasLokal(fl)} c={BIRU} tl={tl} />
          <Penanda p={atasCepat(fc)} c={JINGGA} tl={tl} />
          {sore(cam)}
        </group>
      ),
    };
  }
  if (beat === 4) {
    // the long train runs through on the main line; once its tail is past the north points, the local goes
    const fc = -138 + 150 * Math.min(tl, 1.55) + 60 * Math.max(tl - 1.55, 0);
    const tailZ = -fc + LEN_CEPAT, go = Math.max(tl - 1.25, 0), fl = F_STOP + 0.5 * 60 * go * go;
    const k = sm(u);
    const cam = W(mixV([62, 112, -40], [60, 118, 30], k)), at = W(mixV([-4, 0, 10], [-4, 0, 60], k));
    return {
      cam, at, fov: 54,
      benda: (
        <group>
          <Stasiun tl={tl} sinyalSamping={tailZ < 110 ? 2 : 0} />
          <GarisRel k={1} nyala={nyala} />
          <Lokal front={fl} frame={frame} lit />
          <Cepat front={fc} frame={frame} lit />
          <Penanda p={atasLokal(fl)} c={BIRU} tl={tl} />
          {-fc > -300 && <Penanda p={atasCepat(fc)} c={JINGGA} tl={tl} />}
          {sore(cam)}
        </group>
      ),
    };
  }
  // beat 1: rising over the station until the one yellow line shows running out of the picture on both sides of the
  // short blue loop
  const k = cl(0.12 + u * 1.1);
  const cam = W(mixV([46, 120, -120], [40, 275, -190], sm(u))), at = W(mixV([-4, 0, 0], [-4, 0, 40], sm(u)));
  return {
    cam, at, fov: 54,
    benda: (
      <group>
        <Stasiun tl={tl} />
        <GarisRel k={k} nyala={nyala} />
        {sore(cam)}
      </group>
    ),
  };
};
