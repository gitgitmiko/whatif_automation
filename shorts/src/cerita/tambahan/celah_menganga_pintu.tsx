import {V3} from '../../kit3d/core';
import {Hero3D, Pose} from '../../kit3d/person';
import {Ruang} from '../../kit3d/ruang';
import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {AMBANG, F_HENTI, KRL, KausKaki, Kerumunan, P, Peron, PintuBuka, RAKA_D, RAKA_I, S_RAKA, W, YP, YR, dariLokal, mix, pintuDi, posisiUnit, raka, ryKeRel, sm, tambah} from './nenek_tongkat_ujung_peron';
import {ANTRE, RAKA_O} from './raka_nyeletuk_peron';
import {Hp, Sosok, pose, tanganP} from './tikungan_rel_kampung';

// The door of the fourth car on the curved part of the platform, in front of Raka (nenek_tongkat_ujung_peron's stage).
// beat 1: inside the car looking out as the sliding doors open: Raka and the queue on the platform outside;
// 2: low at the platform edge, looking down into the wide dark gap between the car's floor and the edge, the ballast
// and a rail dim below; 3: from the side, Raka steps forward with his eyes on his phone, never looking down.

// Raka with his phone held in front of him, its screen lit; jalan 0-1 blends his legs into a walk; kaus: the left shoe gone
export const RakaHp: React.FC<{hero: Hero3D; expr: string; at: V3; ry: number; tl: number; jalan?: number; kaus?: boolean; ubah?: Partial<Pose>}> =
  ({hero, expr, at, ry, tl, jalan = 0, kaus, ubah = {}}) => {
    const m = pose('mengetik', tl, {pitch: 0.32, lean: 0.06}), w = pose('berjalan', tl);
    const p: Pose = {...m, hip: [w.hip[0] * jalan, w.hip[1] * jalan], knee: [w.knee[0] * jalan, w.knee[1] * jalan], y: (w.y ?? 0) * jalan, ...ubah};
    const hand = tanganP(p, -1);
    return (
      <Sosok hero={hero} p={p} expr={expr} at={at} ry={ry} tl={tl}>
        <group position={[hand[0] + 0.03, hand[1] + 0.06, hand[2] + 0.05]} rotation={[-2.15, 0, Math.PI]} scale={1.35}>
          <Hp layar={<mesh position={[0, 0, 0.0056]}><planeGeometry args={[0.066, 0.142]} /><meshBasicMaterial color="#8fd0ff" toneMapped={false} /></mesh>} />
        </group>
        {kaus && <KausKaki />}
      </Sosok>
    );
  };

export const celah_menganga_pintu = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), hero = raka(s), expr = s.opsi.expr ?? 'biasa';
  const pR = P(S_RAKA, RAKA_O), ryR = ryKeRel(S_RAKA);
  const antre = ANTRE.map((q, i) => <Warga key={i} hero={q.h} pose={i === 0 ? 'mengetik' : 'berdiri'} expr="biasa" frame={frame + i * 9} position={P(S_RAKA + q.ds, q.o)} rotationY={ryR + 0.15} />);
  const kosong = [pR, ...ANTRE.map((q) => P(S_RAKA + q.ds, q.o))];
  if (beat === 2) {
    // looking down into the gap at the open door: from just above the edge, sliding slowly along it
    const q = pintuDi(F_HENTI, RAKA_I, RAKA_D), e = P(S_RAKA, 0, YP), mid: V3 = [(q[0] + e[0]) / 2, 0.45, (q[2] + e[2]) / 2];
    const cam = P(S_RAKA - 2.1 + 0.4 * u, 0.1, YP + 1.45 - 0.15 * u);
    return {
      cam: W(cam), at: W(tambah(mid, [0, 0, 0]).map((v, i) => i === 1 ? v : v + (pintuDi(F_HENTI, RAKA_I, RAKA_D + 1)[i] - q[i]) * 0.3) as V3), fov: 50,
      benda: (
        <Peron>
          <KRL front={F_HENTI} frame={frame} />
          <PintuBuka front={F_HENTI} i={RAKA_I} d={RAKA_D} k={1} />
          <RakaHp hero={hero} expr="fokus" at={P(S_RAKA + 0.25, 0.75)} ry={ryR} tl={tl} />
          {/* a darker hollow down in the gap */}
          <mesh position={[mid[0], 0.42, mid[2]]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3, 3]} /><meshBasicMaterial color="#000" transparent opacity={0.35} /></mesh>
        </Peron>
      ),
    };
  }
  if (beat === 3) {
    // from the side: he walks to the door, eyes on the phone
    const o = mix(RAKA_O, 0.3, sm(u * 1.1));
    const cam = P(S_RAKA - 3.0 + 0.4 * u, 0.85, YP + 1.3), at = P(S_RAKA, 0.25, YP + 1.0);
    return {
      cam: W(cam), at: W(at), fov: 40,
      benda: (
        <Peron>
          <KRL front={F_HENTI} frame={frame} />
          <PintuBuka front={F_HENTI} i={RAKA_I} d={RAKA_D} k={1} />
          <RakaHp hero={hero} expr={expr} at={P(S_RAKA, o)} ry={ryR} tl={tl} jalan={1 - sm((u - 0.85) * 6)} />
          {antre}
          <Kerumunan cam={cam} frame={frame} dekat={2.5} kosong={kosong} />
        </Peron>
      ),
    };
  }
  // beat 1: inside the car: the doors slide open on the platform side, Raka and the queue outside
  const un = posisiUnit(F_HENTI)[RAKA_I], base: V3 = [un.p[0], YR + AMBANG, un.p[2]];
  const ke = (l: V3) => dariLokal(base, un.ry, l);
  const k = sm((u - 0.08) / 0.55);
  const cam = ke([RAKA_D + 0.5 - 0.15 * u, 1.45, 0.95]), at = ke([RAKA_D - 0.05, 1.68, -3.5]);
  return {
    cam: W(cam), at: W(at), fov: 52, dalam: true,
    benda: (
      <Peron>
        <KRL front={F_HENTI} frame={frame} />
        <Ruang jenis="krl" luar={false} position={base} rotationY={un.ry} pintu={k} sisiPintu={-1} frame={frame} isi={{kanan2: 'ibu', kanan5: 'pekerja_kantoran'}} />
        <RakaHp hero={hero} expr={expr} at={pR} ry={ryR} tl={tl} />
        {antre}
        <Kerumunan cam={cam} frame={frame} dekat={2.5} kosong={kosong} />
        <pointLight position={tambah(base, [0, 1.9, 0])} intensity={4} distance={10} color="#fff3dc" />
      </Peron>
    ),
  };
};
