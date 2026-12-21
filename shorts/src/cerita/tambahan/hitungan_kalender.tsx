import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Gelombang, HF, KAL, Langit, Ratna, Spidol, Teks, Tempat, WZ, cl, lewat, mix, mixV, tangan} from './papan_s35_belakang_rumah';

// The paper calendar on the sewing room's west wall (papan_s35_belakang_rumah's house), north of the window.
// beat 1: from the side: Ratna strikes one more tally mark in marker just as a train goes by in the window behind her;
// 2: close on the calendar: the tallies, four full gates of five, twenty, and the count circled in red;
// 3: in front of her face: frowning, scratching her head with the marker's end.

const FACE_W = -Math.PI / 2;
// standing at the calendar turned a little towards the room (so her face shows), her left hand on the 20th mark
const RY = -Math.PI / 2 + 0.6;
const RP: V3 = [KAL[0] + 0.01 - (0.28 * Math.cos(RY) + 0.62 * Math.sin(RY)), HF, KAL[2] - 0.05 - (-0.28 * Math.sin(RY) + 0.62 * Math.cos(RY))];

export const hitungan_kalender = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, f = Math.round(tl * 30);
  if (beat === 2) {
    const k = cl((u - 0.25) / 0.5);
    return {
      cam: mixV([KAL[0] + 0.95, KAL[1] - 0.12, KAL[2] - 0.12], [KAL[0] + 0.78, KAL[1] - 0.1, KAL[2] - 0.08], u), at: [KAL[0], KAL[1] - 0.09, KAL[2] - 0.02], fov: 40,
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} angin={0.3} kal={{n: 20, lingkar: k}} />
          <pointLight position={[KAL[0] + 0.6, KAL[1] + 0.3, KAL[2] - 0.3]} intensity={1.6} distance={2} color="#fff6e8" />
        </group>
      ),
    };
  }
  if (beat === 3) {
    // turned from the wall towards the room, puzzled, the marker's end scratching her head
    const p: V3 = [6.75, HF, -95.3], h = tangan('menelepon', f, 1), sc = Math.sin(tl * 16) * 0.025;
    return {
      cam: mixV([8.55, 1.92, -94.95], [8.3, 1.9, -95.05], u), at: mixV([6.75, 1.45, -95.3], [6.75, 1.47, -95.3], u), fov: mix(46, 42, u),
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} angin={0.3} kal={{n: 20, lingkar: 1}} />
          <Ratna s={s} pose="menelepon" expr="fokus" p={p} ry={Math.PI / 2 - 0.2}>
            <group position={[h[0] - 0.02, h[1] + 0.08 + sc, h[2] + sc * 0.5]} rotation={[-2.4, 0, 0]}><Spidol /></group>
          </Ratna>
          <pointLight position={[7.5, 2.0, -95.2]} intensity={2.5} distance={3} color="#fff1dc" />
          {u > 0.3 && (
            <group position={[p[0] - 0.05, 2.3, p[2] + 0.42]} rotation={[0, Math.PI / 2, 0]} scale={cl((u - 0.3) / 0.12)}>
              <Teks t="?" h={0.24} c="#ffd21f" e={0.6} />
            </group>
          )}
        </group>
      ),
    };
  }
  // beat 1: one more mark, the train in the window beyond her
  const ft = 72 + 28 * tl, near = cl(1 - Math.abs(-ft - WZ) / 45);
  const h = tangan('menunjuk', f, 1), stroke = cl((u - 0.25) / 0.45);
  return {
    cam: mixV([6.55, 1.8, -92.5], [6.5, 1.78, -92.75], u), at: mixV([6.35, 1.42, -97.6], [6.32, 1.44, -97.7], u), fov: 52, ...lewat(ft),
    benda: (
      <group>
        <Langit />
        <Tempat tl={tl} angin={0.7} kal={{n: 19 + stroke}} />
        <Ratna s={s} pose="menunjuk" expr="fokus" p={RP} ry={RY}>
          <group position={[h[0], h[1] - 0.02 + 0.08 * stroke, h[2] - 0.02]}><Spidol /></group>
        </Ratna>
        <Gelombang p={[6.4, 1.85, WZ + 0.5]} ry={0.5} tl={tl} k={near} besar={1.2} />
      </group>
    ),
  };
};
