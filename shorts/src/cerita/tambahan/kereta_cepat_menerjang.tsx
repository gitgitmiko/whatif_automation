import {V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {kepala} from './gang_cor';
import {Cepat, Darto, F_STOP, LEN_CEPAT, Lokal, Pet, Stasiun, W, cl, exprOf, mix, mixV, sm, sore} from './pangkalan_ojek_stasiun';

// The long-distance train (CC206 + K1 coaches) storming through the small station on the main line from the north,
// the opposite way to the waiting local (pangkalan_ojek_stasiun's place). beat 1: behind the fence at the platform's
// end, its headlights growing fast up the line beside the waiting CC201; 2: slow motion at head height: Pak Darto's
// cap lifting off, dust and leaves whirling, the coaches a blur behind him; 3: from in front of him as he steps back
// from the fence, a hand at his chest, eyes wide, safe, the tail of the train running away behind him.

export const AMAN: V3 = [3.7, 0, 50.0];   // where he stands at the fence as it passes

// dust and leaves whirled up round c (local coordinates); k = strength, slow = slow motion
export const Pusaran: React.FC<{c: V3; tl: number; k: number; n?: number; r?: number}> = ({c, tl, k, n = 70, r = 2.6}) => (
  <group>
    {Array.from({length: n}, (_, i) => {
      const ph = (tl * 0.35 + rand(i + 11)) % 1, a = rand(i) * 6.28 + tl * (0.8 + rand(i + 1)), daun = i % 3 === 0;
      const p: V3 = [c[0] - 1.6 + ph * 3.6 + Math.cos(a) * r * 0.4, c[1] + 0.15 + rand(i + 2) * 2.0 + ph * 0.8, c[2] + Math.sin(a) * r * (0.4 + rand(i + 4))];
      return daun ? (
        <mesh key={i} position={p} rotation={[tl * 3 + i, tl * 2 + i * 2, i]}><planeGeometry args={[0.15, 0.09]} />
          <meshStandardMaterial color={['#a07a3a', '#c9a24a', '#7a8a3a'][i % 3]} side={2} roughness={0.9} /></mesh>
      ) : (
        <mesh key={i} position={p} scale={0.12 + ph * 0.45}><sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#cdb48a" transparent opacity={0.4 * (1 - ph) * k} depthWrite={false} /></mesh>
      );
    })}
  </group>
);

export const kereta_cepat_menerjang = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  if (beat === 2) {
    // slow motion: the coaches sliding by behind him at a crawl, his cap rising off his head and away
    const front = 30 + 7 * tl, pose = 'panik';  // (pathCepat: z = -front; its coaches stretch north of the front)
    const h = kepala('berdiri', 0), lift = sm((u - 0.08) / 0.92);
    const ry = Math.PI / 2 - 0.25;  // flinching round from the blast, towards us
    const hat: V3 = [AMAN[0] + 0.05 + 1.4 * lift, h[1] + 0.12 + 1.1 * lift + 0.2 * Math.sin(lift * 3), AMAN[2] + 0.3 * lift];
    const cam = W(mixV([6.7, 1.75, 51.6], [6.4, 1.8, 51.2], u)), at = W(mixV([3.4, 1.85, 49.6], [3.6, 1.95, 49.8], u));
    return {
      cam, at, fov: 44, shake: 0.004,
      benda: (
        <group>
          <Stasiun tl={tl} sinyalUtama={2} />
          <Lokal front={F_STOP} frame={frame} />
          <Cepat front={front} frame={Math.round(frame * 0.3)} lit />
          <group position={W([0, 0, 0])}>
            <Darto s={s} pose={pose} expr={exprOf(s, 'kaget')} p={AMAN} ry={ry} tl={tl * 0.4} topi={false} />
            <group position={hat} rotation={[0.9 * lift, 3 * lift, 1.6 * lift]}><Pet /></group>
            <Pusaran c={[AMAN[0], 0, AMAN[2]]} tl={tl * 0.5} k={1} />
          </group>
          {sore(cam)}
        </group>
      ),
    };
  }
  if (beat === 3) {
    // he steps back two paces from the fence, hand at his chest; the tail runs off south behind him
    // he backs away from the fence towards us, turned half round, the train's tail going away behind him
    const back = sm(u / 0.45), P = mixV(AMAN, [AMAN[0] + 1.3, 0, AMAN[2] + 0.35], back);
    const front = LEN_CEPAT - 34 + 30 * tl, tail = LEN_CEPAT - front;  // the tail's z: 34 m north, running south
    const ry = Math.PI / 2 - 0.45;
    const cam = W(mixV([8.6, 1.6, 52.6], [8.9, 1.62, 52.9], u)), at = W(mixV([3.6, 1.45, 48.6], [4.0, 1.45, 48.9], u));
    return {
      cam, at, fov: 42,
      benda: (
        <group>
          <Stasiun tl={tl} sinyalUtama={0} />
          <Lokal front={F_STOP} frame={frame} />
          {tail > -200 && <Cepat front={front} frame={frame} lit />}
          <group position={W([0, 0, 0])}>
            <Darto s={s} pose={u < 0.45 ? 'berjalan' : 'mengetik'} expr={exprOf(s, 'takut')} p={P} ry={ry} tl={tl} topi={false} />
            <Pusaran c={[AMAN[0] - 0.5, 0, AMAN[2]]} tl={tl * 0.5 + 2} k={cl(1 - u * 1.3)} n={30} />
          </group>
          {sore(cam)}
        </group>
      ),
    };
  }
  // beat 1: behind the fence, looking up the main line: the long train bearing down past the waiting CC201
  const front = -mix(125, 50, tl / s.T);
  const cam = W(mixV([3.0, 2.3, 40.6], [2.95, 2.2, 41.4], u)), at = W(mixV([-3.0, -0.6, 70], [-3.4, -0.2, 64], u));
  return {
    cam, at, fov: 40, shake: 0.004 + 0.012 * u,
    benda: (
      <group>
        <Stasiun tl={tl} sinyalUtama={2} />
        <Lokal front={F_STOP} frame={frame} />
        <Cepat front={front} frame={frame} lit />
        {sore(cam)}
      </group>
    ),
  };
};
