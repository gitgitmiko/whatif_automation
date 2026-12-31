import * as THREE from 'three';
import {Many, V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Angin, BagianBelakang, BagianDepan, GD, Jepitan, L, LOK, O, PANJANG_DEPAN, Panggung, SELA, SelangGantung, XB, XF, YS, ZS, fr, rY, ujungSelang} from './sawah_gerbong_copot';
import {Butir, Nyala, RodaDekat, pipaRoda} from './selang_dan_jepitan';
import {mix, sm} from './tikungan_rel_kampung';

// The explanation goes on.
// beat 1: close on the hose between two wagons tearing, the air rushing out, its blue light dying; 2: the wheel again,
// the blocks closing on it from both sides until it stands, a clothes peg shutting with them in the picture's corner;
// 3: from above, both parts standing still with the gap between them, every wheel ringed in green.

// the green light round the wheels on the near side: [axle x along the train]
const poros = (hidungBelakang: number, ekorDepan: number) => {
  const gd = (n: number, c: number) => Array.from({length: n}, (_, i) => c - GD / 2 - i * (GD + SELA)).flatMap((m) => [4.7, -4.7].flatMap((b) => [m + b + 1.1, m + b - 1.1])), n = ekorDepan + PANJANG_DEPAN;
  return [...gd(3, hidungBelakang), ...gd(4, n - LOK - SELA), ...[4.7, -4.7].flatMap((b) => [-1.65, 0, 1.65].map((q) => n - LOK / 2 + b + q))];
};
const HIJAU = '#27ff6a';
const Hijau: React.FC<{xs: number[]; k: number}> = ({xs, k}) => <><Many at={xs.map((x) => ({p: [x, rY(x) + 0.46, 1.3] as V3, s: [k, k, 1] as V3}))}><torusGeometry args={[0.56, 0.1, 10, 30]} /><meshBasicMaterial color={HIJAU} toneMapped={false} /></Many><Many at={xs.map((x) => ({p: [x, rY(x) + 0.46, 1.28] as V3, s: [k, k, 1] as V3}))}><circleGeometry args={[0.92, 28]} /><meshBasicMaterial color={HIJAU} toneMapped={false} transparent opacity={0.3} depthWrite={false} /></Many></>;

export const rem_menjepit_roda = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = fr(s);
  if (beat === 2) {
    const k = sm((u - 0.14) / 0.3), x = 14 + 1.9 * (u < 0.44 ? u - (u * u) / 0.88 : 0.22), P = pipaRoda(x), cam: V3 = [x - 0.75 + 0.45 * u, rY(x) + 0.95 - 0.2 * u, 4.25], at: V3 = [x, rY(x) + 0.86, 0.75], fov = 40;
    // the peg hangs in the upper left corner of the picture, 1.3 m before the lens
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...cam), new THREE.Vector3(...at), new THREE.Vector3(0, 1, 0)), q = new THREE.Quaternion().setFromRotationMatrix(m), h = 2.6 * Math.tan((fov * Math.PI) / 360), sudut = new THREE.Vector3(-0.27 * h * 0.5625, 0.32 * h, -1.3).applyQuaternion(q).add(new THREE.Vector3(...cam));
    return {cam: L(cam), at: L(at), fov, dalam: true, shake: k > 0.9 && u < 0.52 ? 0.015 : 0,
      benda: (
        <group position={O}><Panggung /><RodaDekat x={x} spin={x / 0.46} tutup={k} panas={k * (1 - sm((u - 0.5) / 0.4))} /><Nyala p={P} r={0.1} k={0} />
          <group position={sudut} quaternion={q}><mesh position={[0, 0, -0.08]}><circleGeometry args={[0.118, 40]} /><meshBasicMaterial color="#fffbe8" toneMapped={false} /></mesh><mesh position={[0, 0, -0.082]}><circleGeometry args={[0.128, 40]} /><meshBasicMaterial color="#e02b26" toneMapped={false} /></mesh><group rotation={[0, 0, 0.12]}><Jepitan buka={1 - k} s={2.1} nyala={0.45} /></group></group>
        </group>
      )};
  }
  if (beat === 3) return {cam: L([mix(78, 70, sm(u)), mix(19, 23, u), mix(36, 40, u)]), at: L([mix(33, 29, u), 10.5, 2]), fov: 50, dalam: true,
    benda: <group position={O}><Panggung /><BagianBelakang hidung={XB} frame={0} /><BagianDepan ekor={XF} frame={0} /><SelangGantung x={XB} arah={1} ayun={0} r={0.07} /><SelangGantung x={XF} arah={-1} ayun={0} r={0.07} /><Hijau xs={poros(XB, XF)} k={(0.75 + 0.25 * sm(u / 0.25)) * (1 + 0.1 * Math.sin(tl * 7))} /></group>};
  // beat 1: from the upper end, low; the hose whole for a moment, then its two ends hissing
  const P = 0.24, putus = u > P, k = Math.max(u - P, 0) / (1 - P), a = 14, b = a + SELA + 0.12 * sm(u / P) + 0.95 * sm(k * 1.4), y = rY(a) + YS, padam = 1 - sm(k * 1.15), ay = 0.75 * Math.exp(-k * 1.6) * Math.cos(k * 10) + 0.25;
  const ujung = (x: number, arah: 1 | -1): V3[] => { const e = ujungSelang(x, arah, ay); return [[x - arah * 0.7, rY(x) + YS + 0.02, ZS + 0.1], [x - arah * 0.25, rY(x) + YS + 0.02, ZS + 0.05], [x + arah * 0.02, rY(x) + YS, ZS + 0.05], [mix(x, e[0], 0.55) + arah * 0.05, mix(rY(x) + YS, e[1], 0.5), ZS + 0.05], e]; };
  const utuh: V3[] = [[a - 0.7, y, ZS + 0.1], [a - 0.25, y, ZS + 0.05], [a + 0.05, y - 0.02, ZS + 0.05], [(a + b) / 2, y - 0.4 + 0.3 * sm(u / P), ZS + 0.1], [b - 0.05, y, ZS + 0.05], [b + 0.25, y + 0.02, ZS + 0.05], [b + 0.7, y + 0.02, ZS + 0.1]], ea = ujungSelang(a, 1, ay), eb = ujungSelang(b, -1, ay);
  return {cam: L([a + 2.15 - 0.3 * u, y + 0.22, 3.35 - 0.15 * u]), at: L([(a + b) / 2 - 0.08, y - 0.02, 0.5]), fov: 42, dalam: true, shake: putus && k < 0.35 ? 0.03 : 0,
    benda: (
      <group position={O}><Panggung /><BagianBelakang hidung={a} frame={frame} /><BagianDepan ekor={b} frame={frame} />
        {putus ? <><Nyala p={ujung(a, 1)} r={0.062} k={padam} /><Nyala p={ujung(b, -1)} r={0.062} k={padam} />
          <Angin dari={ea} arah={[0.55, -0.35, 0.45]} tl={tl} l={0.95} r={0.15} n={60} kuat={1 - 0.45 * k} o={0.5} /><Angin dari={eb} arah={[-0.55, -0.3, 0.5]} tl={tl + 3} l={0.95} r={0.15} n={60} kuat={1 - 0.45 * k} o={0.5} /></>
          : <><Nyala p={utuh} r={0.062} /><Butir p={utuh} geser={-1.5 * tl} jarak={0.16} r={0.03} /></>}
      </group>
    )};
};
