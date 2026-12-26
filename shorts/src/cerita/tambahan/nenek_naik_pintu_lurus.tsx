import {V3} from '../../kit3d/core';
import {Ruang} from '../../kit3d/ruang';
import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {AMBANG, F_HENTI, HW, pintuDi, KRL, Kerumunan, NENEK_D, NENEK_I, P, Peron, PintuBuka, Q, S_NENEK, S_RAKA, W, YP, YR, dariLokal, hadap, langkahNenek, mix, nenek, posisiUnit, raka, ryKeRel, ryTangen, sm, tambah, tepi} from './nenek_tongkat_ujung_peron';
import {RAKA_O} from './raka_nyeletuk_peron';
import {RakaHp} from './celah_menganga_pintu';

// The front door of the first car, on the straight end of the platform (nenek_tongkat_ujung_peron's stage).
// beat 1: from far back towards the bend, a long lens: Nek Sumi steps up into the car, unhurried; 2: low at the edge:
// the gap between the car's floor and the platform is two fingers wide, her stick tip and sandals cross it safely;
// 3: inside the car: she stands in the doorway, turns to look back along the platform towards Raka, smiles and calls
// to him (her mouth moves with the line).

export const nenek_naik_pintu_lurus = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), hero = nenek(s), expr = s.opsi.expr ?? 'biasa';
  const ry = ryKeRel(S_NENEK), pintu = <><KRL front={F_HENTI} frame={frame} /><PintuBuka front={F_HENTI} i={NENEK_I} d={NENEK_D} k={1} /></>;
  const fN = langkahNenek(tl);
  if (beat === 2) {
    // low at the edge, almost on the tiles: her feet and the stick tip step over the thin gap
    // she only gets as far as straddling the gap (one foot on the tiles, one on the car floor), so it stays in view
    const o = mix(0.75, 0.0, sm(u * 1.05)), lantai = Math.max(YP, pintuDi(F_HENTI, NENEK_I, NENEK_D)[1]);
    const y = mix(YP, lantai, sm((0.1 - o) / 0.25)), pN = P(S_NENEK + 0.05, o, y);
    // her stick comes with her model, in her hand: no second one is added here
    // the gap itself: a dark strip between the platform's edge and the car's sill, two fingers wide
    const celah = Q(S_NENEK + 0.05, (HW + tepi(S_NENEK)) / 2, YP - 0.04);
    // low along the platform edge, beside the car's flank: the edge, the thin dark gap and the sill side on, her feet
    // and the stick tip stepping across it
    const cam = P(S_NENEK - 1.5 + 0.35 * u, 1.25, YP + 0.85), at = P(S_NENEK + 0.12, -0.08, YP + 0.25);
    return {
      cam: W(cam), at: W(at), fov: 44,
      benda: (
        <Peron>
          {pintu}
          <Warga hero={hero} pose="berjalan" expr={expr} frame={fN} position={pN} rotationY={ry} />
          <mesh position={celah} rotation={[-Math.PI / 2, 0, ryTangen(S_NENEK)]}><planeGeometry args={[Math.max(0.03, tepi(S_NENEK) - HW), 3]} /><meshBasicMaterial color="#050505" /></mesh>
        </Peron>
      ),
    };
  }
  if (beat === 3) {
    // inside the first car: the doorway, she turns back to the platform and calls; the camera low inside, facing her
    const un = posisiUnit(F_HENTI)[NENEK_I], base: V3 = [un.p[0], YR + AMBANG, un.p[2]];
    const ke = (l: V3) => dariLokal(base, un.ry, l);
    const pN = ke([NENEK_D + 0.1, 0, -1.0]), pR = P(S_RAKA, RAKA_O + 0.6);
    // she faces out of the door, turned most of the way back along the platform towards him (and so towards the lens)
    const luar = ry + Math.PI;
    let muka = hadap(pR[0] - pN[0], pR[2] - pN[2]);
    while (muka - luar > Math.PI) muka -= 2 * Math.PI;
    while (luar - muka > Math.PI) muka += 2 * Math.PI;
    const kepala = tambah(pN, [0, 1.3, 0]);
    // she stands just inside the door, turned down the train towards the platform where he is; the lens faces her
    muka = ryTangen(S_NENEK) + Math.PI;
    const cam = ke([NENEK_D - 1.45 + 0.12 * u, 1.3, -0.4]);
    return {
      cam: W(cam), at: W(tambah(kepala, [0, -0.22, 0])), fov: 40, dalam: true,
      benda: (
        <Peron>
          <KRL front={F_HENTI} frame={frame} />
          {/* the commuter car's inside, shifted so one of its doors meets the cab car's front door */}
          <Ruang jenis="krl" luar={false} position={ke([NENEK_D - 7.35, 0, 0])} rotationY={un.ry} pintu={1} sisiPintu={-1} frame={frame} isi={{kanan1: 'bapak'}} />
          <Warga hero={hero} pose="melambai" expr={expr} frame={frame} position={pN} rotationY={muka - 0.3} />
          <RakaHp hero={raka(s)} expr="kaget" at={pR} ry={ryKeRel(S_RAKA) + 2} tl={tl} kaus />
          <Kerumunan cam={cam} frame={frame} jauh={80} />
          <pointLight position={ke([NENEK_D + 0.6, 1.6, 0.4])} intensity={3} distance={4} color="#fff3dc" />
        </Peron>
      ),
    };
  }
  // beat 1: far back along the platform, the long lens on the door: she steps in
  const o = mix(0.9, -0.85, sm((u - 0.1) / 0.85));
  const cam = P(S_NENEK - 22 + 2 * u, 1.7, YP + 1.5), at = P(S_NENEK, 0.1, YP + 1.5);
  return {
    cam: W(cam), at: W(at), fov: 12,
    benda: (
      <Peron>
        {pintu}
        <Warga hero={hero} pose="berjalan" expr={expr} frame={fN} position={P(S_NENEK + 0.05, o, YP + 0.03 * sm((0.4 - o) * 3))} rotationY={ry} />
        <Kerumunan cam={cam} frame={frame} jauh={90} dekat={3} />
      </Peron>
    ),
  };
};
