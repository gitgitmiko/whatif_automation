import {Box, V3} from '../../kit3d/core';
import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {F_HENTI, HW, KRL, Kerumunan, P, Peron, PintuBuka, Q, RAKA_D, RAKA_I, S_RAKA, W, YP, cl, hadap, mix, pintuDi, raka, ryKeRel, ryTangen, sm, tambah, tepi} from './nenek_tongkat_ujung_peron';
import {ANTRE, RAKA_O} from './raka_nyeletuk_peron';
import {RakaHp} from './celah_menganga_pintu';
import {Sosok, pose} from './tikungan_rel_kampung';

// In front of the open door on the curved part of the platform (nenek_tongkat_ujung_peron's stage). Nobody is hurt.
// beat 1: low and close: Raka's sneaker steps out past the edge into the gap and drops, his body jolting;
// 2: from above the gap: he has pulled his foot back onto the platform, but the left sneaker has come off and falls
// down into the gap; 3: medium: Raka on the platform with one foot in a sock, red in the face, phone still in hand;
// 4: from behind the queue: the people behind him have stopped, unsure, staring at the gap without stepping forward.

// where the shoe lies, down on the ballast in the middle of the gap, straight below where it came off
const sepatuBawah = (): V3 => { const q = pintuDi(F_HENTI, RAKA_I, RAKA_D, 0), e = P(S_RAKA + 0.1, 0); return [mix(e[0], q[0], 0.4), 0.33, mix(e[2], q[2], 0.4)]; };
// a white canvas sneaker with a real shoe's shape (sole, toe cap, high heel collar, laces, blue side stripe), its sole
// at the origin, toe towards +z, about 27 cm long
const SepatuKets: React.FC = () => (
  <group>
    {/* the rubber sole: white midsole over a dark tread */}
    <Box p={[0, 0.006, 0]} s={[0.092, 0.012, 0.27]} c="#3a3a3e" r={0.9} shadow={false} />
    <Box p={[0, 0.022, 0]} s={[0.094, 0.022, 0.268]} c="#f6f5f1" r={0.6} shadow={false} />
    {/* the upper: low at the toe, rising to the heel */}
    <mesh position={[0, 0.05, 0.035]} scale={[0.044, 0.04, 0.1]}><sphereGeometry args={[1, 18, 12]} /><meshStandardMaterial color="#ecebe6" roughness={0.75} /></mesh>
    <Box p={[0, 0.075, -0.075]} s={[0.088, 0.1, 0.1]} c="#ecebe6" r={0.75} shadow={false} />
    {/* the rubber toe cap */}
    <mesh position={[0, 0.04, 0.105]} scale={[0.046, 0.028, 0.035]}><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#d8d6d0" roughness={0.6} /></mesh>
    {/* the dark opening at the ankle */}
    <mesh position={[0, 0.126, -0.075]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1.4, 1]}><circleGeometry args={[0.034, 18]} /><meshStandardMaterial color="#1c1c1e" roughness={0.9} /></mesh>
    {/* laces up the tongue */}
    {[0.0, 0.025, 0.05].map((z) => <Box key={z} p={[0, 0.092 - z * 0.5, z - 0.01]} s={[0.05, 0.008, 0.01]} c="#bdbab2" shadow={false} />)}
    {/* a blue stripe on each side, heel to mid-foot */}
    {[-1, 1].map((x) => <Box key={x} p={[x * 0.046, 0.065, -0.03]} rot={[-0.35, 0, 0]} s={[0.004, 0.022, 0.15]} c="#1f6fd1" r={0.6} shadow={false} />)}
  </group>
);
export const sepatu_jatuh_celah = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), hero = raka(s), expr = s.opsi.expr ?? 'kaget';
  const ryR = ryKeRel(S_RAKA), pintu = <><KRL front={F_HENTI} frame={frame} /><PintuBuka front={F_HENTI} i={RAKA_I} d={RAKA_D} k={1} /></>;
  const antre = (ex: string, pose = 'berdiri') => ANTRE.map((q, i) => <Warga key={i} hero={q.h} pose={pose} expr={ex} frame={frame + i * 9} position={P(S_RAKA + q.ds + 0.25, q.o + 0.3)} rotationY={ryR + 0.1 * i} />);
  if (beat === 2) {
    // from above: the shoe tumbling down into the gap, Raka's feet already back on the tiles (one in a sock)
    // it falls straight down the gap (no sideways drift), from just past the edge to the ballast below
    const b = sepatuBawah(), k = cl(u / 0.6), sp: V3 = [b[0], mix(YP - 0.04, b[1], k * k), b[2]];
    // three quarters from above and behind him: his legs stepping back onto the tiles and the sneaker, seen side on,
    // dropping into the dark gap; the lens over the edge itself so the lip does not hide the gap's floor
    const mundur = sm(u / 0.35), pR = P(S_RAKA + 0.1, mix(0.35, 0.85, mundur));
    const cam = P(S_RAKA - 1.7 + 0.1 * u, -0.05, YP + 1.6 - 0.1 * u);
    const at: V3 = [mix(b[0], pR[0], 0.3), mix(0.6, YP + 0.35, 0.3), mix(b[2], pR[2], 0.3)];
    return {
      cam: W(cam), at: W(at), fov: 52,
      benda: (
        <Peron>
          {pintu}
          <RakaHp hero={hero} expr={expr} at={pR} ry={ryR} tl={tl} kaus />
          {/* the sneaker, larger than life so it reads: it tumbles and lands tipped a little on its side, toe along
              the gap, its laces, dark ankle opening and blue stripe up towards the lens */}
          <group position={sp} rotation={[0.9 * (1 - k), ryTangen(S_RAKA) + 0.3 + 1.2 * (1 - k), 1.3 * (1 - k) + 0.45]} scale={1.8}>
            <SepatuKets />
          </group>
          <pointLight position={tambah(sp, [0, 0.6, 0])} intensity={2.5} distance={1.6} color="#ffffff" />
        </Peron>
      ),
    };
  }
  if (beat === 3) {
    // medium shot from along the platform: the sock foot, the red face, the phone
    const at = P(S_RAKA + 0.1, 0.95), ry = ryR - 0.75;
    const cam = P(S_RAKA - 2.9 + 0.9 * u, 1.75 - 0.3 * u, YP + 1.1);
    return {
      cam: W(cam), at: W(tambah(at, [0, 0.75, 0])), fov: 46,
      benda: (
        <Peron>
          {pintu}
          <RakaHp hero={hero} expr="takut" at={at} ry={ry} tl={tl} kaus ubah={{pitch: 0.4, yaw: -0.1}} />
          {/* the blush: a red light low in front of his face (below chin height, so it reaches his cheeks and
              not the crown of his bowed head), falling off before it reaches his hair */}
          <pointLight position={tambah(at, [Math.sin(ry) * 0.3, 1.24, Math.cos(ry) * 0.3])} intensity={4} distance={0.5} decay={2} color="#ff3a2a" />
          {antre('kaget')}
          <Kerumunan cam={cam} frame={frame} dekat={2.5} kosong={[at, ...ANTRE.map((q) => P(S_RAKA + q.ds + 0.25, q.o + 0.3))]} />
        </Peron>
      ),
    };
  }
  if (beat === 4) {
    // from behind the queue towards the door: they hold back, looking down at the gap; Raka stands aside in his sock
    const cam = P(S_RAKA + 2.2 - 1.0 * u, 4.6 - 0.6 * u, YP + 3.4), at = P(S_RAKA - 0.5, -0.1, YP + 0.1);
    const pR = P(S_RAKA - 0.2, 1.0);
    return {
      cam: W(cam), at: W(at), fov: 46,
      benda: (
        <Peron>
          {pintu}
          {ANTRE.map((q, i) => <Sosok key={i} hero={q.h} p={pose('berdiri', tl, {pitch: 0.75, lean: -0.08, sh: [[-0.3, 0.2], [-0.3, 0.2]], el: [-1.2, -1.2]})} expr={expr} at={P(S_RAKA + q.ds + 0.25, q.o + 0.3)} ry={ryR + 0.1 * i} tl={tl + i * 0.3} />)}
          <RakaHp hero={hero} expr="kaget" at={pR} ry={ryR - 1.2} tl={tl} kaus />
          <Kerumunan cam={cam} frame={frame} expr="takut" dekat={1.5} kosong={[pR, ...ANTRE.map((q) => P(S_RAKA + q.ds + 0.25, q.o + 0.3))]} hanya={(q) => Math.abs(q.s - S_RAKA) > 2.5} />
        </Peron>
      ),
    };
  }
  // beat 1: low beside him: the left foot goes out over the edge into the gap and drops, he jerks back
  // he edges towards the lip as he steps; then the foot misses, drops past the edge into the gap and his standing
  // knee bends so he sinks a little: that foot stays flat on the tiles while the slipping foot, almost straight,
  // goes down past the edge into the gap
  const k = sm(u / 0.28), jatuh = sm((u - 0.26) / 0.18);
  const p = pose('berdiri', tl, {hip: [-0.6 * k + 0.2 * jatuh, -0.75 * jatuh], knee: [0.25 * k - 0.2 * jatuh, 1.3 * jatuh], lean: 0.1 * k - 0.15 * jatuh, y: -0.17 * jatuh, pitch: 0.35,
    sh: [[-0.4 * jatuh, 0.12 + 1.6 * jatuh], [-0.4 * jatuh, 0.12 + 1.6 * jatuh]], el: [-0.6 * jatuh, -0.6 * jatuh]});
  const at = P(S_RAKA, mix(0.3, 0.12, k)), e = P(S_RAKA + 0.1, -0.12, YP);
  const cam = P(S_RAKA - 1.9 + 0.7 * u, -0.12, YP + 0.42 - 0.25 * u);
  return {
    cam: W(cam), at: W([e[0], YP + 0.15 - 0.15 * jatuh, e[2]]), fov: 50, shake: jatuh > 0 && jatuh < 1 ? 0.02 : 0,
    benda: (
      <Peron>
        {pintu}
        <Sosok hero={hero} p={p} expr={expr} at={at} ry={ryR} tl={tl} />
        {/* the dark of the gap under the foot */}
        <mesh position={Q(S_RAKA, tepi(S_RAKA) - (tepi(S_RAKA) - HW) / 2, 0.42)} rotation={[-Math.PI / 2, 0, -hadap(1, 0)]}><planeGeometry args={[3, 3]} /><meshBasicMaterial color="#000" transparent opacity={0.4} /></mesh>
      </Peron>
    ),
  };
};
