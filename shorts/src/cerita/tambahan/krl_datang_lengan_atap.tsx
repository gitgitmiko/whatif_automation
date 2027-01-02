import {ShotIn, ShotOut} from '../shots';
import {DEK, Krl, Tempat, adegan} from './jembatan_kabel_zigzag';
import {cl, mix, sm} from './tikungan_rel_kampung';

// The electric train under the zigzag wire.
// beat 1: a long lens from the bridge, its headlights far up the line, growing; 2: at roof height beside it, running
// along, the folding arm reaching up to the wire; 3: from under the wire, blue light runs down the arm, the windows come on.
const Sorot: React.FC<{z: number; g: number}> = ({z, g}) => <>{[-0.8, 0.8].map((x) => <group key={x} position={[x, 2.15, z - 0.25]}>{[[0.14, 1], [0.34, 0.4], [0.75, 0.16]].map(([r, o]) => <mesh key={r} scale={g}><sphereGeometry args={[r, 16, 12]} /><meshBasicMaterial color="#fff6d2" transparent opacity={o} depthWrite={false} toneMapped={false} fog={false} /></mesh>)}</group>)}</>;

export const krl_datang_lengan_atap = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    const p = 88 - 9 * tl;
    return adegan([-4.2 + 0.4 * u, 5.25, p - 2.7 + 1.2 * u], [0, 4.45, p + 0.35], 50, <><Tempat tl={tl} /><Krl p={p} tl={tl} /></>, 22);
  }
  if (beat === 3) {
    const p = 88 - 2.4 * tl, k = sm((u - 0.3) / 0.5);
    return adegan([mix(-2.3, -5.4, k), mix(4.55, 4.9, k), p - mix(1.5, 4.6, k)], [mix(0, -0.5, k), mix(5.0, 4.0, k), p + mix(0.1, 1.2, k)], mix(44, 50, k), <><Tempat tl={tl} /><Krl p={p} tl={tl} lit={u > 0.72} panto={{alir: cl(u / 0.7)}} /></>, 20);
  }
  const hidung = mix(215, 92, u), p = hidung + 30;
  return adegan([-0.5, DEK + 1.9 - 0.15 * u, 1.9], [0, -1.8, 130], mix(13, 10.5, sm(u)), <><Tempat tl={tl} /><Krl p={p} tl={tl} lit /><Sorot z={p - 30.5} g={mix(1.5, 1, u)} /></>, 50);
};
