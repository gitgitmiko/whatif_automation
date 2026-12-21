import {V3, smooth} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {hadap} from './jamu_gendong_gang';
import {Gelombang, Gerobak, HF, JAHIT, Langit, PAPAN, PAPAN_RY, PAPAN_Y, Ratna, Tempat, WZ, Yanto, cl, lewat, mix, mixV} from './papan_s35_belakang_rumah';

// Ratna's house at dusk (papan_s35_belakang_rumah's place), the sky turning purple. beat 1: close on Ratna on the
// terrace, a small smile, looking at the board; 2: from beside the table: sewing again, unbothered, a train going by
// in the window; 3: by the house: Yanto comes by with his cart, Ratna points up the line to the official gated
// crossing, Yanto nods, and the camera swings round to that crossing far off; 4: pulling slowly back from her lit
// window to the black S35 board by the line against the purple sky.

export const ratna_tenang = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    const f = 74 + 28 * tl, near = cl(1 - Math.abs(-f - WZ) / 45);
    const ry = -Math.PI / 2 + 0.35;
    return {
      cam: mixV([8.2, 1.5, -96.5], [8.1, 1.48, -96.65], u), at: mixV([6.8, 1.9, -98.7], [6.8, 1.92, -98.75], u), fov: 70, ...lewat(f),
      benda: (
        <group>
          <Langit jenis="senja" />
          <Tempat tl={tl} lampu angin={0.5} meja={{getar: near, jarum: 0.5 + 0.5 * Math.sin(tl * 26), jahit: 0.75, belok: 0.9}} />
          <Ratna s={s} pose="duduk" expr="senang" p={JAHIT} ry={ry} />
          <Gelombang p={[3.4, 2.0, WZ]} ry={Math.PI / 2} tl={tl} k={near * 0.5} besar={2} />
        </group>
      ),
    };
  }
  if (beat === 3) {
    // Yanto comes up the strip by the house pushing north; Ratna at the terrace corner points up the line; he nods
    // Yanto has stopped beside his cart (parked facing north) and nods; then the camera swings to the crossing
    const nod = Math.max(Math.sin(tl * 7), 0) * 0.2 * cl((u - 0.1) / 0.1);
    const R: V3 = [5.55, 0, -101.0], Y: V3 = [4.2, 0, -102.0];
    const pan = smooth(cl((u - 0.55) / 0.3));
    return {
      cam: mixV([5.3, 1.7, -95.6], [5.2, 1.75, -95.3], u),
      at: mixV([5.3, 1.15, -102.2], [1.2, 1.6, 0], pan), fov: mix(48, 22, pan), palang: 1,
      benda: (
        <group>
          <Langit jenis="senja" />
          <Tempat tl={tl} lampu />
          <Ratna s={s} pose="menunjuk" expr="senang" p={R} ry={-0.35} />
          <group position={[3.3, 0, -101.6]} rotation={[0, Math.PI / 2, 0]}><Gerobak tl={tl} /></group>
          <Yanto s={s} pose="berdiri" expr="senang" p={Y} ry={0.75} leher={1} tilt={nod} />
          <pointLight position={[5.0, 2.0, -98.5]} intensity={3} distance={6} color="#ffc8a0" />
        </group>
      ),
    };
  }
  if (beat === 4) {
    // from her lit window back along to the board, the purple sky behind it
    const k = smooth(u), k2 = smooth(cl(u / 0.5)), boardC: V3 = [PAPAN[0] + 0.06 * Math.sin(PAPAN_RY), PAPAN_Y, PAPAN[2] + 0.06 * Math.cos(PAPAN_RY)];
    return {
      cam: mixV([4.4, 1.95, -97.6], [3.55, 0.7, -102.6], k), at: mixV([6.6, 1.65, -98.4], [boardC[0], boardC[1] - 0.75, boardC[2]], k2), fov: mix(36, 44, k),
      benda: (
        <group>
          <Langit jenis="senja" />
          <Tempat tl={tl} lampu angin={0.3} meja={{jarum: 0.5 + 0.5 * Math.sin(tl * 26), jahit: 0.8, belok: 0.95}} />
          <Ratna s={s} pose="duduk" expr="senang" p={JAHIT} ry={-Math.PI / 2} />
        </group>
      ),
    };
  }
  // beat 1: close on her face on the terrace, looking at the board, a small smile
  const R: V3 = [6.65, HF, -101.7], ry = hadap(R, PAPAN);
  const fw: [number, number] = [Math.sin(ry), Math.cos(ry)];
  return {
    cam: mixV([R[0] + fw[0] * 2.3 - 0.5, 1.95, R[2] + fw[1] * 2.3 + 0.45], [R[0] + fw[0] * 2.0 - 0.45, 1.92, R[2] + fw[1] * 2.0 + 0.4], u),
    at: [R[0], 1.2, R[2]], fov: 42,
    benda: (
      <group>
        <Langit jenis="senja" />
        <Tempat tl={tl} lampu />
        <Ratna s={s} pose="berdiri" expr="lega" p={R} ry={ry} />
        <pointLight position={[R[0] + fw[0] * 1.0, 1.9, R[2] + fw[1] * 1.0]} intensity={2.5} distance={3} color="#ffb48a" />
      </group>
    ),
  };
};
