import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {cl, mixV} from './gang_cor';
import {FZ, Kampung, SumiO} from './jamu_gendong_gang';
import {tinggiSetapak} from './jalan_setapak_rel';

// A high drone over the kampung in the morning: the straight double line through it, the footpath crossing it at FZ and,
// far down at z = 0, the official level crossing with its red-and-white arms and the keeper's hut. Bu Sumi, a small
// figure with her basket, walks the long way round - from the footpath's end down the gang, along the walkway, over at
// the gates - and an orange route draws itself behind her steps. (Exported: the route, for antre_memutar_bareng.)

export const RUTE: V3[] = [
  [3.5, 0, FZ - 0.1], [4.9, 0, FZ - 2.6], [4.5, 0, 68], [5.6, 0, 60], [4.6, 0, 51], [5.5, 0, 42], [4.7, 0, 33], [5.5, 0, 25],
  [4.6, 0, 17], [5.6, 0, 9.5], [4.8, 0, 5.2], [3.2, 0, 3.7], [-1.0, 0, 3.6], [-5.5, 0, 3.6], [-7.6, 0, 5.2],
];
const LEN = RUTE.slice(1).map((b, i) => Math.hypot(b[0] - RUTE[i][0], b[2] - RUTE[i][2]));
export const RUTE_LEN = LEN.reduce((a, b) => a + b, 0);
const yAt = (x: number, z: number) => (z < 8 ? (Math.abs(x) < 1.4 || Math.abs(x + 4.6) < 1.4 ? 0.55 : 0.08) : Math.abs(z - FZ) < 1 ? tinggiSetapak(x) : 0.04);
// a point d metres along the route, and the heading there
export const diRute = (d: number): {p: V3; ry: number} => {
  let i = 0, r = Math.min(Math.max(d, 0), RUTE_LEN - 0.001);
  while (i < LEN.length - 1 && r > LEN[i]) { r -= LEN[i]; i++; }
  const a = RUTE[i], b = RUTE[i + 1], k = r / LEN[i], x = a[0] + (b[0] - a[0]) * k, z = a[2] + (b[2] - a[2]) * k;
  return {p: [x, yAt(x, z), z], ry: Math.atan2(b[0] - a[0], b[2] - a[2])};
};
// the orange route line up to d metres
export const GarisRute: React.FC<{d: number; w?: number; c?: string}> = ({d, w = 0.55, c = '#ff7a1a'}) => {
  const segs: React.ReactNode[] = [];
  const step = 0.9;
  for (let x = 0; x < d && x < RUTE_LEN; x += step) {
    const a = diRute(x), b = diRute(Math.min(x + step, d));
    const L = Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]);
    if (L < 0.01) continue;
    segs.push(
      <mesh key={x} position={[(a.p[0] + b.p[0]) / 2, Math.max(a.p[1], b.p[1]) + 0.06, (a.p[2] + b.p[2]) / 2]} rotation={[-Math.PI / 2, 0, Math.atan2(b.p[2] - a.p[2], b.p[0] - a.p[0])]}>
        <planeGeometry args={[L + 0.05, w]} /><meshBasicMaterial color={c} toneMapped={false} />
      </mesh>,
    );
  }
  return <group>{segs}</group>;
};
// a bright ring round someone seen from far above
export const Penanda: React.FC<{p: V3; c?: string}> = ({p, c = '#ffd21f'}) => (
  <mesh position={[p[0], p[1] + 0.08, p[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.9, 1.25, 28]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
);

export const jalan_memutar = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl;
  const d = RUTE_LEN * cl(0.04 + u * 1.02), me = diRute(d);
  return {
    cam: mixV([-24, 62, 99], [-21, 66, 95], u), at: mixV([3, 0, 37], [3, 0, 35], u), fov: 56,
    benda: (
      <group>
        <Kampung tl={tl} />
        <GarisRute d={d} />
        <Penanda p={me.p} />
        {/* a little bigger than life, so she reads from up here */}
        <group position={me.p} scale={1.6}>
          <SumiO s={s} pose="berjalan" expr="datar" p={[0, 0, 0]} ry={me.ry} />
        </group>
        {/* a red cross on the footpath: the short way she never takes */}
        {[0.8, -0.8].map((r) => (
          <mesh key={r} position={[-1.8, 0.62, FZ]} rotation={[-Math.PI / 2, 0, r]}><planeGeometry args={[5.5, 0.55]} /><meshBasicMaterial color="#e03131" toneMapped={false} /></mesh>
        ))}
      </group>
    ),
  };
};
