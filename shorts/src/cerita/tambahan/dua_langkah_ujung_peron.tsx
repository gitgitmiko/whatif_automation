import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {Jalan, Kerumunan, NENEK_V, P, Peron, W, YP, langkahNenek, nenek, raka, ryTangen, tambah} from './nenek_tongkat_ujung_peron';

// The same platform the next afternoon, bright and busy (nenek_tongkat_ujung_peron's stage). Raka walks behind
// Nek Sumi to the straight end. beat 1: low from behind: her stick taps the tiles, then a pair of white sneakers steps
// in behind it; 2: the camera turned round, ahead of them: Raka's face, a little sheepish but smiling, walking behind
// her; 3: high under the canopy's edge: the two of them walking on towards the straight end, the waiting people looking
// at them, nobody grumbling.
const JARAK = 1.25;  // how far behind her he walks
export const dua_langkah_ujung_peron = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), fN = langkahNenek(tl);
  const dua = (sN: number, oN: number, oR: number, exprR: string) => {
    const pN = P(sN, oN), pR = P(sN - JARAK, oR);
    return {pN, pR, el: (
      <>
        <Jalan hero={nenek(s)} expr="senang" p={pN} ry={ryTangen(sN)} frame={fN} />
        <Warga hero={raka(s)} pose="berjalan" expr={exprR} frame={Math.round(tl * 30 * 0.6) + 7} position={pR} rotationY={ryTangen(sN - JARAK)} />
      </>
    )};
  };
  if (beat === 2) {
    // ahead of them, looking back at Raka's face over her bent head
    const sN = -20 + NENEK_V * tl, {pR, el} = dua(sN, 2.3, 2.75, s.opsi.expr ?? 'senang');
    const cam = P(sN + 1.6 - 0.1 * u, 2.5, YP + 1.55), at = tambah(pR, [0, 1.85, 0]);
    return {
      cam: W(cam), at: W(at), fov: 34,
      benda: <Peron>{el}<Kerumunan cam={cam} frame={frame} dekat={2} kosong={[P(sN, 2.3), pR]} /></Peron>,
    };
  }
  if (beat === 3) {
    // high under the canopy's edge: the people round them turn to watch, not a grumble among them
    const sN = -10 + NENEK_V * tl, {pN, el} = dua(sN, 2.4, 2.4, s.opsi.expr ?? 'senang');
    const cam = P(sN + 7 - 0.6 * u, -0.1, YP + 4.6 - 0.3 * u), at = P(sN - 6, 2.9, YP + 0.2);
    return {
      cam: W(cam), at: W(at), fov: 44,
      benda: <Peron>{el}<Kerumunan cam={cam} frame={frame} dekat={1.5} kosong={[pN, P(sN - JARAK, 2.4), P(sN + 0.8, 2.4)]} ke={pN} marah="senang" tunjuk={false} /></Peron>,
    };
  }
  // beat 1: low behind them on the tiles: her stick ahead, his white sneakers stepping in behind
  const sN = -30 + NENEK_V * tl, {el} = dua(sN, 2.45, 1.95, 'senang');
  const cam = P(sN - JARAK - 1.9 + 0.2 * u, 2.5, YP + 0.28), at = P(sN + 1.0, 2.25, YP + 0.42);
  return {
    cam: W(cam), at: W(at), fov: 50,
    benda: <Peron>{el}<Kerumunan cam={cam} frame={frame} dekat={2.5} hanya={(q) => q.o < 1.6 || q.o > 3.4} /></Peron>,
  };
};
