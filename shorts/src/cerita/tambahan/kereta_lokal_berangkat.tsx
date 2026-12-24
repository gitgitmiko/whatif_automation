import {V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {tangan} from './gang_cor';
import {keDunia} from './catatan_nota';
import {Darto, F_STOP, Lokal, Pet, Stasiun, W, cl, exprOf, mixV, sm, sore} from './pangkalan_ojek_stasiun';

// Just after the long train (pangkalan_ojek_stasiun's place), its dust still settling. beat 1: along the platform at
// the local train: the doors slide shut and it pulls slowly away north, the way the long train came, the green signal
// ahead of it; 2: from beside Pak Darto at the fence, his picked-up cap in his hands, gaping after the leaving train.

// fine dust settling over the line (local coordinates)
export const DebuTurun: React.FC<{tl: number; z0: number; z1: number; o?: number}> = ({tl, z0, z1, o = 0.35}) => (
  <group>
    {Array.from({length: 40}, (_, i) => {
      const ph = (tl * 0.12 + rand(i + 3)) % 1;
      return (
        <mesh key={i} position={[-5 + rand(i) * 9, 3.2 - ph * 3, z0 + rand(i + 7) * (z1 - z0)]} scale={0.25 + rand(i + 1) * 0.5}>
          <sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#d8c39a" transparent opacity={o * Math.sin(ph * Math.PI)} depthWrite={false} />
        </mesh>
      );
    })}
  </group>
);

export const kereta_lokal_berangkat = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  if (beat === 2) {
    // the local already rolling north past him; he holds his dusty cap, mouth open, slowly getting it
    const t2 = tl + 3.2, front = F_STOP + 0.5 * 2.2 * t2 * t2;
    const P: V3 = [3.9, 0, 50.6], ry = Math.atan2(-0.25, 0.97) + 0.1 * sm(u), pose = 'memegang';
    const h = tangan(pose, frame, 1), h2 = tangan(pose, frame, -1);
    const capL: V3 = [(h[0] + h2[0]) / 2, (h[1] + h2[1]) / 2 + 0.06, (h[2] + h2[2]) / 2 + 0.04];
    const cam = W(mixV([5.15, 1.55, 54.0], [5.3, 1.53, 53.8], u)), at = W(mixV([3.75, 1.95, 50.6], [3.7, 1.97, 50.65], u));
    return {
      cam, at, fov: 44,
      benda: (
        <group>
          <Stasiun tl={tl} sinyalSamping={2} />
          <Lokal front={front} frame={frame} lit />
          <group position={W([0, 0, 0])}>
            <Darto s={s} pose={pose} expr={exprOf(s, 'kaget')} p={P} ry={ry} tl={tl} topi={false} />
            <group position={keDunia(P, ry, capL)} rotation={[0, ry, 0]}><group position={[0, -0.05, 0.03]} rotation={[0.75, 0, 0]}><Pet /></group></group>
            <DebuTurun tl={tl + 3} z0={40} z1={60} o={0.25} />
          </group>
          {sore(cam)}
        </group>
      ),
    };
  }
  // beat 1: doors shut, then it moves off; the green light beyond it
  const pintu = 1 - sm(u / 0.32), go = Math.max(tl - s.T * 0.4, 0), front = F_STOP + 0.5 * 2.2 * go * go;
  const cam = W(mixV([5.4, 2.3, 18.5], [5.2, 2.25, 21.0], sm(u))), at = W(mixV([-1.6, 2.9, 48], [-1.8, 3.0, 51], u));
  return {
    cam, at, fov: 60,
    benda: (
      <group>
        <Stasiun tl={tl} sinyalSamping={2} sinyalUtama={0} />
        <Lokal front={front} frame={frame} pintu={pintu} lit />
        <group position={W([0, 0, 0])}><DebuTurun tl={tl} z0={22} z1={70} o={0.3 * cl(1 - u * 0.5)} /></group>
        {sore(cam)}
      </group>
    ),
  };
};
