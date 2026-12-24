import {Box, V3} from '../../kit3d/core';
import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {tangan} from './gang_cor';
import {keDunia} from './catatan_nota';
import {Darto, FX, F_STOP, Lokal, MASINIS, RAIL, Stasiun, W, cabZ, exprOf, mixV, sm, sore} from './pangkalan_ojek_stasiun';

// The green iron fence beside the siding at the platform's north end (pangkalan_ojek_stasiun's place). beat 1: from the
// end of the platform, Pak Darto walking up to the fence and peering through it, the waiting CC201 in front of him;
// 2: his view between the bars up at the cab: the driver at the open side window, calmly sipping tea from a glass.

// he stands square to the fence, his hands (pose 'memegang') resting just in front of the bars, not through them,
// level with the waiting loco's cab
const REACH = tangan('memegang', 0, 1)[2];
export const INTIP: V3 = [FX + REACH + 0.09, 0, 44.4];
export const INTIP_RY = -Math.PI / 2;               // facing the fence (west) and the cab beyond it

// the driver at the CC201's open side window (platform side), a glass of tea at his lips now and then
export const Masinis: React.FC<{front: number; tl: number}> = ({front, tl}) => {
  // he leans on the open window, his body inside the cab, only his head and the hand with the glass out over the sill
  const z = cabZ(front), wy = RAIL + 2.35, f = Math.round(tl * 30), pose = 'memeriksa';
  const o: V3 = [0.95, wy + 0.42 - 1.43, z], ry = Math.PI / 2;
  const hand = keDunia(o, ry, tangan(pose, f, 1));
  return (
    <group>
      <Warga hero={MASINIS} pose={pose} expr="lega" frame={f} position={o} rotationY={ry} />
      <Box p={[1.4, wy + 0.0, z]} s={[0.14, 0.05, 0.95]} c="#2a2c30" r={0.5} />
      <group position={[hand[0] + 0.02, hand[1] + 0.07, hand[2]]}>
        <mesh><cylinderGeometry args={[0.045, 0.038, 0.13, 14, 1, true]} /><meshStandardMaterial color="#e8f0f0" transparent opacity={0.45} side={2} roughness={0.1} /></mesh>
        <mesh position={[0, -0.012, 0]}><cylinderGeometry args={[0.041, 0.037, 0.095, 14]} /><meshStandardMaterial color="#9a4a12" transparent opacity={0.92} roughness={0.2} /></mesh>
        {[0, 1, 2].map((i) => {
          const ph = (tl * 0.6 + i / 3) % 1;
          return <mesh key={i} position={[Math.sin(tl * 2 + i) * 0.02, 0.1 + ph * 0.25, 0]} scale={0.03 + ph * 0.04}><sphereGeometry args={[1, 8, 6]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.35 * (1 - ph)} depthWrite={false} /></mesh>;
        })}
      </group>
    </group>
  );
};

export const pagar_peron_intip = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  if (beat === 2) {
    // his eyes, between the bars, up at the cab's side window
    // (cheated back from the fence and level with the cab, so the hood doesn't fill the frame)
    const z = cabZ(F_STOP), wy = RAIL + 2.35;
    const eye: V3 = [3.6, 1.65, z + 0.55];
    const cam = W(mixV(eye, [eye[0] - 0.08, eye[1] + 0.02, eye[2] - 0.04], sm(u)));
    const at = W(mixV([1.2, wy - 0.5, z], [1.2, wy - 0.48, z], sm(u)));
    // the fence bars just in front of his eyes, framing the window between them
    const BX = eye[0] - 0.65, barZ = z + 0.55 - (eye[0] - BX) * 0.55 / (eye[0] - 1.2);
    return {
      cam, at, fov: 50,
      benda: (
        <group>
          <Stasiun tl={tl} />
          <Lokal front={F_STOP} frame={frame} />
          <group position={W([0, 0, 0])}>
            <Masinis front={F_STOP} tl={tl + 0.9} />
            {[-0.18, 0.13].map((d) => <Box key={d} p={[BX, 1.6, barZ + d]} s={[0.025, 3.2, 0.025]} c="#2f5a36" r={0.3} />)}
          </group>
          {sore(cam)}
        </group>
      ),
    };
  }
  // beat 1: he walks up to the fence and peers through it; seen from the track side, facing him through the bars, the
  // waiting loco's nose at the edge of the picture
  const k = sm(u / 0.5), walking = u < 0.5;
  const S0: V3 = [5.6, 0, 45.4];
  const P = mixV(S0, INTIP, k);
  const ry = walking ? Math.atan2(INTIP[0] - S0[0], INTIP[2] - S0[2]) : INTIP_RY;
  const cam = W(mixV([-0.5, 1.8, 49.2], [0.1, 1.72, 48.2], sm(u))), at = W(mixV([3.2, 0.82, 44.5], [3.0, 0.86, 44.35], sm(u)));
  return {
    cam, at, fov: 34,
    benda: (
      <group>
        <Stasiun tl={tl} />
        <Lokal front={F_STOP} frame={frame} />
        <group position={W([0, 0, 0])}>
          <Darto s={s} pose={walking ? 'berjalan' : 'memegang'} expr={exprOf(s, 'fokus')} p={P} ry={ry} tl={tl} />
          <Masinis front={F_STOP} tl={tl} />
        </group>
        {sore(cam)}
      </group>
    ),
  };
};
