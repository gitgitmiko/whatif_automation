import {Pose} from '../../kit3d/person';
import {Warga} from '../../kit3d/tokoh/warga';
import {ShotIn, ShotOut} from '../shots';
import {KeretaBarang, Latar, Meja, depanUntuk, diKamar} from './kamar_kontrakan_jendela_rel';

// Night, back in the young man's room by the window onto the track. 1: beside the desk: he shuts the notebook full of
// tallies and pushes the pencil away. 2: behind him: a train goes past the window and he watches the two red lamps on
// its last wagon. 3: close on his face lit red from outside: he smiles and whispers.
const DUDUK = (x = 0) => diKamar(-1.02 + x, 0, -0.1);
const ss = (a: number, b: number, u: number) => { const k = Math.min(Math.max((u - a) / (b - a), 0), 1); return k * k * (3 - 2 * k); };
// two-bone reach for his right arm (Tokoh: shoulder at x 0.18, y 1.222 - 0.3 seated; upper arm 0.255, forearm to the
// hand's centre ~0.33), seated at DUDUK facing -X: room point -> his local frame (x = room z + 0.1, z = -(room x + 1.02))
const L1 = 0.255, L2 = 0.33;
const ik = (q: [number, number, number]) => {
  const t = [q[2] + 0.1 - 0.18, q[1] - 0.922, -(q[0] + 1.02) + 0.004];
  const d = Math.min(Math.hypot(t[0], t[1], t[2]), L1 + L2 - 0.005);
  const el = -(Math.PI - Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)));
  const ey = -L1 - L2 * Math.cos(el), ez = -L2 * Math.sin(el);
  const c = Math.asin(Math.min(Math.max(-t[0] / ey, -1), 1)), Y = ey * Math.cos(c);
  return {sh: [Math.atan2(t[2], t[1]) - Math.atan2(ez, Y), c - 0.06] as [number, number], el};
};
const raih = (q: [number, number, number]) => ik(q).sh, raihEl = (q: [number, number, number]) => ik(q).el;
export const jendela_lampu_merah =(s: ShotIn): ShotOut => {
  const frame = Math.round(s.tl * 30), beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'senang';
  const hero = s.tokoh[s.opsi.tokoh ?? 'Bayu'] ?? Object.values(s.tokoh)[0];
  if (beat === 2) {
    const ekor = -47.5 - 5.2 * s.tl, k = (ekor + 50.3) / 6;  // the lamps abreast of the window at k = 0
    const sendi: Partial<Pose> = {yaw: Math.max(Math.min(0.5 * k + 0.05, 0.6), -0.6), pitch: -0.05, sh: [[-0.6, 0.1], [-0.6, 0.1]], el: [-0.8, -0.8]};
    return {cam: diKamar(-0.3 - 0.1 * s.u, 1.66, 0.46 - 0.06 * s.u), at: diKamar(-1.95, 1.55, -0.62), fov: 46, dalam: true, benda: (
      <group>
        <Latar frame={frame} lampuKamar={0.06} />
        <Meja n={30} tutup={1} pensil={1} layar={0.3} />
        <Warga hero={hero} pose="duduk" expr={expr} frame={frame} position={DUDUK()} rotationY={-Math.PI / 2} sendi={sendi} />
        <KeretaBarang front={depanUntuk(ekor)} frame={frame} buntut="nyala" besar={1.3} />
      </group>)};
  }
  if (beat === 3) {
    const merah = 0.35 + 0.65 * Math.max(1 - Math.abs(s.u - 0.35) / 0.55, 0), bisik = s.u > 0.3 && s.u < 0.85;
    const ucap: [number, number] = bisik ? [0.034, 0.006 + 0.012 * Math.abs(Math.sin(frame * 0.7))] : [0.04, 0];
    return {cam: diKamar(-1.82 + 0.06 * s.u, 1.33, 0.16 - 0.04 * s.u), at: diKamar(-1.05, 0.98, -0.12), fov: 46 - 4 * s.u, dalam: true, benda: (
      <group>
        <Latar frame={frame} lampuKamar={0.05} />
        <Meja n={30} tutup={1} pensil={1} layar={0.3} />
        <Warga hero={hero} pose="duduk" expr={expr} frame={frame} position={DUDUK()} rotationY={-Math.PI / 2} sendi={{yaw: 0.12, pitch: -0.04}} ucap={ucap} />
        <pointLight position={diKamar(-2.3, 1.45, 0.0)} intensity={3 * merah} distance={4} decay={1.3} color="#ff2a18" />
        <pointLight position={diKamar(-1.5, 1.0, -0.4)} intensity={0.6} distance={2} decay={1.5} color="#b4ccff" />
      </group>)};
  }
  // 1: the notebook shut (u 0.1-0.5), the pencil pushed aside (0.55-0.85), both by his right hand: its target follows
  // the cover's outer edge as it folds over, then the pencil as it slides; the left hand rests on his thigh
  const tutup = ss(0.1, 0.5, s.u), pensil = ss(0.55, 0.85, s.u), pindah = ss(0.5, 0.56, s.u);
  const c = Math.cos(Math.PI * tutup), sn = Math.sin(Math.PI * tutup);
  const buku: [number, number, number] = [-1.6, 0.775 + 0.13 * sn, 0.12 + 0.13 * c];  // room coords, hand on the cover edge
  const pen: [number, number, number] = [-1.54 + pensil * 0.08, 0.77, 0.12 + pensil * 0.08 - 0.05];  // just on its inner side, pushing out
  const tgt = buku.map((v, i) => v + (pen[i] - v) * pindah) as [number, number, number];
  const sendi: Partial<Pose> = {sh: [raih(tgt), [-0.35, 0.05]], el: [raihEl(tgt), -0.9], pitch: 0.35 - 0.2 * pensil, yaw: 0.1 * pensil};
  return {cam: diKamar(-1.78, 1.6 - 0.04 * s.u, 1.25 - 0.12 * s.u), at: diKamar(-1.3, 0.98, -0.12), fov: 46, dalam: true, benda: (
    <group>
      <Latar frame={frame} lampuKamar={0.08} />
      <Meja n={30} tutup={tutup} pensil={pensil} layar={0.6} />
      <Warga hero={hero} pose="duduk" expr={expr} frame={frame} position={DUDUK()} rotationY={-Math.PI / 2} sendi={sendi} />
    </group>)};
};
