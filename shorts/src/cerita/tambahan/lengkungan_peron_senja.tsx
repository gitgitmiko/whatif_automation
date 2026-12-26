import {brake} from '../../kit3d/core';
import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {F_HENTI, KRL, Kerumunan, P, Peron, Q, S_NENEK, S_RAKA, W, YP, nenek, raka, ryKeRel} from './nenek_tongkat_ujung_peron';
import {RAKA_O} from './raka_nyeletuk_peron';

// Dusk on the curved platform (nenek_tongkat_ujung_peron's stage), the canopy lamps coming on.
// beat 1: a drone high behind the bend's far end: the platform sweeps round like a bow, Raka small in the middle of the
// curve, Nek Sumi far off at the straight end; 2: low at the curved end of the platform, the KRL running in past the
// lens and stopping all along the curve: each straight car stands clear of the curved edge, the gaps plain to see.
export const lengkungan_peron_senja = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), expr = s.opsi.expr ?? 'biasa';
  const orang = (
    <>
      <Warga hero={raka(s)} pose="mengetik" expr="biasa" frame={frame} position={P(S_RAKA, RAKA_O)} rotationY={ryKeRel(S_RAKA)} />
      <Warga hero={nenek(s)} pose="berdiri" expr="biasa" frame={frame} position={P(S_NENEK, 1.0)} rotationY={ryKeRel(S_NENEK)} />
    </>
  );
  if (beat === 2) {
    // low by the edge on the curve, behind Raka's door: the cars slide past the lens and stop all along the bend,
    // the straight car sides standing clear of the curved edge
    const front = brake(F_HENTI - 28, 28, tl, s.T * 0.8), cam = P(S_RAKA - 16 + 0.6 * u, 0.9, YP + 0.75);
    return {
      cam: W(cam), at: W(P(S_RAKA + 6, -0.9, YP - 0.1)), fov: 38,
      benda: (
        <Peron gaya={{senja: true}}>
          <KRL front={front} frame={frame} />
          {orang}
          <Kerumunan cam={cam} frame={frame} expr={expr} dekat={3} hanya={(q) => q.o > 1.4} />
        </Peron>
      ),
    };
  }
  const cam = Q(-122 + 6 * u, -6 - 1.5 * u, 50 - 3 * u);
  return {
    cam: W(cam), at: W(Q(-28, 4, 0)), fov: 46,
    benda: (
      <Peron gaya={{senja: true}}>
        {orang}
        {/* soft pools of lamplight round the two of them, so the eye finds them */}
        {[P(S_RAKA, RAKA_O, YP + 0.01), P(S_NENEK, 1.0, YP + 0.01)].map((p, i) => (
          <mesh key={i} position={p} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.6, 32]} /><meshBasicMaterial color="#fff1b8" transparent opacity={0.55} toneMapped={false} /></mesh>
        ))}
        <Kerumunan cam={cam} frame={frame} expr={expr} jauh={250} kosong={[P(S_RAKA, RAKA_O), P(S_NENEK, 1.0)]} />
      </Peron>
    ),
  };
};
