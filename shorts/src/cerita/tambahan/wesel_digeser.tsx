import {V3} from '../../kit3d/core';
import {G} from '../../mekanisme/dunia';
import {ShotIn, ShotOut} from '../shots';
import {Ekonomi, Panggung, YR, Z0, cabang, titik} from './kereta_belok_cabang';
import {mix, sm} from './tikungan_rel_kampung';

// The switch at the station's south throat (kereta_belok_cabang's stage), midday, grey ballast.
// beat 1: low at ballast height before the train comes: the pointed blades slide across and the curved one closes
// against the rail, the station and its office windows soft in the distance;
// 2: low beside the rail, the locomotive's front wheels run into the switch and follow the blade onto the branch;
// 3: close on a front wheel from ahead of it: the flange on the inside of the rail pressed against the rail's edge as
// it turns, in a soft pool of light.

export const wesel_digeser = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  if (beat === 3) {
    const f = 74.5 + 1.3 * tl, sw = f - 1.315;  // the leading axle of the CC203's front bogie
    const roda = titik(cabang, sw, -(G / 2 - 0.085), YR + 0.46), p = cabang(sw);
    const cam = titik(cabang, sw + 1.25 - 0.1 * u, -0.42, YR + 0.27), at = titik(cabang, sw, -0.72, YR + 0.17);
    const ry = Math.atan2(Math.cos(p.yaw), Math.sin(p.yaw));
    const sorot = titik(cabang, sw + 0.45, -0.35, YR + 0.45);
    return {cam, at, fov: 36,
      benda: (
        <group>
          <Panggung set={1} frame={frame} />
          <Ekonomi f={f} frame={frame} />
          <pointLight position={sorot} intensity={5} distance={2.6} decay={1.6} color="#ffe2a8" />
          {/* a soft glow round the flange */}
          <mesh position={roda} rotation={[0, ry, 0]}><torusGeometry args={[0.49, 0.014, 8, 48]} /><meshBasicMaterial color="#ffd27a" transparent opacity={0.55} toneMapped={false} depthWrite={false} /></mesh>
        </group>
      )};
  }
  if (beat === 2) {
    // the lens keeps beside the front bogie's leading wheels as they run onto the blades
    const f = 65 + 3.2 * tl, sw = f - 1.315;
    return {cam: [-3.5 + 0.1 * u, 1.45, sw + 4.6], at: [0.0, 0.3, sw - 0.4], fov: 44,
      benda: <group><Panggung set={1} frame={frame} /><Ekonomi f={f} frame={frame} /></group>};
  }
  // beat 1: the blades move across, lit up while they move
  const set = sm((u - 0.15) / 0.55), glow = 0.7 * Math.sin(Math.PI * set);
  const cam: V3 = [1.05 - 0.12 * u, 0.92, Z0 - 3.6 + 0.5 * u];
  return {cam, at: [-0.05, 0.3, Z0 + 2.6], fov: 42,
    benda: <group><Panggung set={set} frame={frame} glow={glow} /></group>};
};
