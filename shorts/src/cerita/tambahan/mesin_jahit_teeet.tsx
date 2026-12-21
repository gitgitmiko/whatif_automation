import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Gelombang, JAHIT, Langit, MESIN, Ratna, Teks, Tempat, WZ, cl, lewat, mix, mixV} from './papan_s35_belakang_rumah';

// Ratna's sewing room (papan_s35_belakang_rumah's house), the black machine under the window that faces the line.
// beat 1: from beside the table, Ratna sewing as a train runs past outside the window, the horn's rings pouring in,
// the glass and the scissors on the table shivering; 2: close on the needle: the thread snaps and the seam on the
// batik swerves off crooked; 3: from outside the window looking in through the bars: Ratna on her feet, cross,
// pointing out at the board.

const FACE_W = -Math.PI / 2;  // facing the window (-x)

export const mesin_jahit_teeet = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    // the needle hammering; at u 0.35 the thread snaps, the seam runs on and veers
    const snap = 0.35, putus = cl((u - snap) / 0.1), n = mix(0.38, 0.82, u);
    const jarum = 0.5 + 0.5 * Math.sin(tl * 42);
    const needle: V3 = [MESIN[0], MESIN[1] + 0.08, MESIN[2] + 0.2];
    return {
      cam: mixV([6.56, 1.3, -98.85], [6.54, 1.27, -98.78], u), at: mixV([6.52, 1.14, -98.38], [6.5, 1.13, -98.36], u), fov: mix(48, 42, u),
      shake: u > snap && u < snap + 0.12 ? 0.004 : 0,
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} angin={0.6} meja={{jarum, putus, jahit: n, belok: 0.5, ikut: true}} />
          {/* the snap: a little white burst at the guide */}
          {putus > 0 && putus < 1 && [0, 1, 2, 3, 4, 5].map((i) => {
            const a = i * 1.05, r = 0.02 + putus * 0.05;
            return <mesh key={i} position={[needle[0] + 0.06, needle[1] + 0.16 + Math.sin(a) * r, needle[2] + Math.cos(a) * r]}><sphereGeometry args={[0.005, 6, 4]} />
              <meshBasicMaterial color="#fff8d0" toneMapped={false} /></mesh>;
          })}
        </group>
      ),
    };
  }
  if (beat === 3) {
    // outside the window looking in: on her feet behind the table, pointing out (south-west, towards the board)
    const p: V3 = [7.05, 0.3, -99.0];
    return {
      cam: mixV([4.1, 1.8, -97.85], [4.4, 1.78, -98.05], u), at: mixV([7.0, 1.1, -98.85], [7.0, 1.12, -98.9], u), fov: mix(44, 40, u),
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} angin={0.4} />
          <Ratna s={s} pose="menunjuk" expr="marah" p={p} ry={FACE_W - 0.45} />
          <pointLight position={[6.4, 2.0, -98.9]} intensity={4} distance={3} color="#fff1dc" />
          {/* "?" popping up over her head */}
          {[0, 1].map((i) => {
            const k = cl((u - 0.2 - i * 0.3) / 0.15);
            return k > 0 && (
              <group key={i} position={[p[0] - 0.1, 2.0 + i * 0.12, p[2] + 0.62 + i * 0.22]} rotation={[0, -Math.PI / 2, 0]} scale={k}>
                <Teks t="?" h={0.32 - i * 0.06} c="#ffd21f" e={0.6} />
              </group>
            );
          })}
        </group>
      ),
    };
  }
  // beat 1: beside the table, the train going past outside the window, the horn's rings coming in
  const f = 70 + 30 * tl;
  const near = cl(1 - Math.abs(-f - WZ) / 45);
  return {
    cam: mixV([7.8, 1.4, -99.86], [7.72, 1.42, -99.84], u), at: mixV([6.75, 1.78, -98.45], [6.72, 1.8, -98.4], u), fov: 72, shake: 0.004 * near, ...lewat(f),
    benda: (
      <group>
        <Langit />
        <Tempat tl={tl} angin={0.8} meja={{getar: near, jarum: 0.5 + 0.5 * Math.sin(tl * 30), jahit: 0.5, belok: 0.48}} />
        {/* startled by the horn, she twists round on the stool */}
        <Ratna s={s} pose="duduk" expr={u < 0.22 ? 'fokus' : 'kaget'} p={JAHIT} ry={FACE_W - 0.8 * cl((u - 0.22) / 0.12)} />
        <Gelombang p={[3.2, 2.0, WZ + 0.3]} ry={Math.PI / 2} tl={tl} k={near} besar={2.2} />
      </group>
    ),
  };
};
