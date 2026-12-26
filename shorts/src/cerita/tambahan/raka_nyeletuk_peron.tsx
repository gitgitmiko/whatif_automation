import {V3} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {Warga} from '../../kit3d/tokoh/warga';
import {PENUMPANG, ShotIn, ShotOut} from '../shots';
import {Jalan, Kerumunan, NENEK_V, P, Peron, S_RAKA, W, YP, hadap, langkahNenek, nenek, raka, ryKeRel, ryTangen, tambah} from './nenek_tongkat_ujung_peron';

// The middle of the curved platform (nenek_tongkat_ujung_peron's stage). Raka, in his blue T-shirt and white sneakers,
// waits first in the queue at the door mark by the stairs while Nek Sumi walks past behind the queue.
// beat 1: at shoulder height beside him, his face three-quarters: he rolls his eyes as she goes by behind him;
// 2: from in front of him, a little low: he half shouts after her, pointing at the floor beside him, and the people
// queueing behind him turn to look too (his mouth moves with the line).
export const ANTRE: {o: number; ds: number; h: Hero3D}[] = [
  {o: 1.9, ds: -0.35, h: PENUMPANG[2]}, {o: 2.7, ds: -0.6, h: {pemeran: 'ibu', seragam: '#3f8f6a', hijab: '#1f3f6b'}}, {o: 3.5, ds: -0.4, h: PENUMPANG[1]},
];
export const RAKA_O = 1.05;
export const raka_nyeletuk_peron = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), hero = raka(s), expr = s.opsi.expr ?? 'marah';
  const pR = P(S_RAKA, RAKA_O), kepala = tambah(pR, [0, 1.55, 0]);
  if (beat === 2) {
    // she has gone by: a few metres on along the platform; he turns after her, pointing down at the place beside him
    const sN = S_RAKA + 3.2 + NENEK_V * tl, pN = P(sN, 3.0), arah = hadap(pN[0] - pR[0], pN[2] - pR[2]);
    const d: V3 = [Math.sin(arah), 0, Math.cos(arah)];
    const cam: V3 = [pR[0] + d[0] * (2.0 - 0.15 * u) + d[2] * 0.45, YP + 1.3, pR[2] + d[2] * (2.0 - 0.15 * u) - d[0] * 0.45];
    return {
      cam: W(cam), at: W(tambah(kepala, [0, -0.22, 0])), fov: 44,
      benda: (
        <Peron>
          <Warga hero={hero} pose="menunjuk" sendi={{sh: [[-0.75, 0.05], [0, 0.12]], el: [0, -0.15], yaw: 0, pitch: 0.05}} expr={expr} frame={frame} position={pR} rotationY={arah} />
          {ANTRE.map((q, i) => { const p = P(S_RAKA + q.ds, q.o); return <Warga key={i} hero={q.h} pose="menoleh" expr={i === 1 ? 'kaget' : 'biasa'} frame={frame + i * 9} position={p} rotationY={hadap(pN[0] - p[0], pN[2] - p[2]) - 0.9} />; })}
          <Jalan hero={nenek(s)} expr="biasa" p={pN} ry={ryTangen(sN)} frame={langkahNenek(tl)} />
          <Kerumunan cam={cam} frame={frame} dekat={2.2} kosong={[pR, pN, ...ANTRE.map((q) => P(S_RAKA + q.ds, q.o))]} />
        </Peron>
      ),
    };
  }
  // beat 1: beside him at shoulder height, a little in front; she passes behind the queue, he looks round at her
  const sN = S_RAKA - 1.2 + NENEK_V * tl, pN = P(sN, 3.3);
  const cam = P(S_RAKA + 1.75 - 0.15 * u, -0.25, YP + 1.5);
  const at: V3 = [kepala[0] * 0.7 + pN[0] * 0.3, YP + 1.1, kepala[2] * 0.7 + pN[2] * 0.3];
  return {
    cam: W(cam), at: W(at), fov: 44,
    benda: (
      <Peron>
        {/* his body to the track, his head turned a little this way, eyes rolled up as she shuffles by behind him */}
        <Warga hero={hero} pose="berdiri" sendi={{yaw: 0.3, pitch: -0.24}} expr={expr} frame={frame} position={pR} rotationY={ryKeRel(S_RAKA) + 0.25} />
        {ANTRE.map((q, i) => <Warga key={i} hero={q.h} pose={i === 0 ? 'mengetik' : 'berdiri'} expr="biasa" frame={frame + i * 9} position={P(S_RAKA + q.ds, q.o)} rotationY={ryKeRel(S_RAKA) + 0.2} />)}
        <Jalan hero={nenek(s)} expr="biasa" p={pN} ry={ryTangen(sN)} frame={langkahNenek(tl)} />
        <Kerumunan cam={cam} frame={frame} dekat={2.2} kosong={[pR, pN, ...ANTRE.map((q) => P(S_RAKA + q.ds, q.o))]} />
      </Peron>
    ),
  };
};
