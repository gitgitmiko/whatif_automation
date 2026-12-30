import {Box, V3, rand} from '../../kit3d/core';
import {NamaPemeran, Pemeran} from '../../kit3d/tokoh/pemeran';
import {tempatRuang} from '../../kit3d/ruang';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Bungkus, Diri, Keripik, R, WARNA, bayu, capai, fr, keDunia, kepalaDi, tanganDi, wati} from './kardus_keripik_gembung';
import {KardusKursi, RuangGunung} from './ruang_tunggu_pemesan_curiga';
import {mix, pose, sm} from './tikungan_rel_kampung';

// The mountain station's waiting hall: Bu Wati tries the crisps.
// beat 1: from the front: she pulls a bag open, it sinks at once, the seated passengers' heads turn; 2: her profile,
// close: the bite, crumbs flying; 3: her face from the front, eyes wide, then a smile as she speaks; 4: over the box:
// her hand gives Bayu a plain white envelope above the pile of bags.

const PENONTON: [string, NamaPemeran, number][] = [['kursi5', 'bapak_kampung', -0.7], ['kursi6', 'gadis', 0.8], ['kursi7', 'nenek', -0.8], ['kursi15', 'petani', 0.6], ['kursi16', 'pekerja_kantoran', -0.6], ['kursi13', 'pemuda', 0.7]];
// the seated passengers, their heads going round to the sound (k 0-1)
const Penonton: React.FC<{k: number; frame: number}> = ({k, frame}) => <>{PENONTON.map(([n, siapa, awal], i) => { const t = tempatRuang('ruang_tunggu', n), q = sm(k * 1.6 - i * 0.08), ke = Math.atan2(t.p[0] - R([-0.1, 0, 0])[0], 1.4) * 0.6; return <Pemeran key={n} siapa={siapa} pose="duduk" expr={q > 0.6 ? 'kaget' : 'biasa'} bawa={false} frame={frame + i * 19} position={t.p} rotationY={t.ry} sendi={{yaw: mix(awal, ke, q), pitch: mix(0.2, -0.06, q)}} />; })}</>;

export const buka_bungkus_kres = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, o = s.opsi, frame = fr(s), exB = o.expr_kiri ?? 'takut', exW = o.expr_kanan ?? 'fokus';
  if (beat === 4) {
    const k = sm(u / 0.5), A: V3 = [mix(-0.2, -0.02, k), mix(1.02, 0.98, k), -1.03];
    const dW: Diri = {hero: wati(s), at: R([-0.78, 0, -1.22]), ry: Math.PI / 2 - 0.1}, dB: Diri = {hero: bayu(s), at: R([0.66, 0, -1.2]), ry: -Math.PI / 2 + 0.1};
    const pW = capai(dW, pose('berdiri', tl, {lean: 0.22, pitch: 0.12, yaw: 0.1}), 1, R([A[0] - 0.12, A[1] - 0.01, A[2]]));
    const pB = capai(dB, pose('berdiri', tl, {lean: 0.2, pitch: 0.12, yaw: -0.1}), -1, R([mix(0.3, A[0] + 0.13, sm((u - 0.2) / 0.35)), A[1] - 0.02, A[2]]));
    return {cam: R([mix(-0.02, -0.06, u), mix(2.08, 1.98, u), mix(-2.18, -2.08, u)]), at: R([-0.05, 1.12, -1.0]), fov: 50, dalam: true,
      benda: (
        <RuangGunung tl={tl}>
          <Badan d={dW} p={pW} expr={exW} tl={tl} /><Badan d={dB} p={pB} expr={exB} tl={tl} /><KardusKursi />
          <group position={R(A)} rotation={[-0.75, 0.06, 0]} scale={1.2}>
            <Box p={[0, 0, 0]} s={[0.23, 0.012, 0.12]} c="#fdfdfa" r={0.7} />
            {[1, -1].map((q) => <Box key={q} p={[q * 0.054, 0.0072, -0.026]} s={[0.12, 0.002, 0.004]} rot={[0, q * 0.48, 0]} c="#c9c9c2" shadow={false} />)}
          </group>
        </RuangGunung>
      )};
  }
  if (beat === 3) {
    const d: Diri = {hero: wati(s), at: R([-0.3, 0, -2.0]), ry: 2.47}, kaget = u < 0.28;
    const p0 = pose('berdiri', tl, {pitch: 0.03 * Math.sin(tl * 8) - 0.02, yaw: 0.05 * Math.sin(tl * 3), lean: 0.03}), h = kepalaDi(d, p0);
    const f: V3 = [Math.sin(d.ry), 0, Math.cos(d.ry)], kn: V3 = [-f[2], 0, f[0]], K: V3 = [h[0] + f[0] * 0.24 - kn[0] * 0.17, h[1] - 0.27 + 0.02 * Math.sin(tl * 8), h[2] + f[2] * 0.24 - kn[2] * 0.17];
    const p = capai(d, p0, 1, [K[0] - f[0] * 0.03, K[1] - 0.09, K[2] - f[2] * 0.03]), r = mix(1.32, 1.12, sm(u));
    return {cam: [h[0] + f[0] * r - kn[0] * 0.12, h[1] + 0.02, h[2] + f[2] * r - kn[2] * 0.12], at: [h[0], h[1] - 0.08, h[2]], fov: 41, dalam: true,
      benda: (
        <RuangGunung tl={tl}><Penonton k={1} frame={frame} />
          <Badan d={d} p={p} expr={kaget ? 'kaget' : exW} tl={tl} />
          <group position={K} rotation={[0.2, d.ry, 0.3]}><Keripik s={1.5} /></group>
        </RuangGunung>
      )};
  }
  if (beat === 2) {
    // from her side: the hand comes up, the bite at a third of the line, crumbs burst out and fall
    const d: Diri = {hero: wati(s), at: R([-0.25, 0, -1.9]), ry: Math.PI}, gigit = 0.3, k = sm(u / gigit), p0 = pose('berdiri', tl, {pitch: mix(0.12, 0.02, k), lean: 0.05}), h = kepalaDi(d, p0);
    const M: V3 = [h[0], h[1] - 0.105, h[2] - 0.155], K: V3 = [M[0] + 0.01, mix(M[1] - 0.2, M[1], k), M[2] - mix(0.16, 0.035, k)], t = Math.max(u - gigit, 0) * s.T;
    const p1 = capai(d, p0, -1, [K[0] + 0.12, K[1] - 0.045, K[2] - 0.075]), p = capai(d, p1, 1, R([-0.33, 1.02, -2.22]));
    const B = tanganDi(d, p, 1);
    return {cam: [h[0] + mix(1.3, 1.16, sm(u)), h[1] - 0.02, h[2] - 0.6], at: [h[0], h[1] - 0.22, h[2] - 0.13], fov: 40, dalam: true, shake: u > gigit && u < gigit + 0.12 ? 0.006 : 0,
      benda: (
        <RuangGunung tl={tl} isi={{kursi1: 'bapak'}}>
          <Badan d={d} p={p} expr={u < gigit ? 'kaget' : exW} tl={tl} />
          {/* the hijab's cape lying over the raised arm's shoulder */}
          <mesh position={keDunia(d, [-0.185, 1.215, 0.035])} rotation={[-0.45, 0, 0]} scale={[0.073, 0.092, 0.125]} castShadow receiveShadow><sphereGeometry args={[1, 32, 24]} /><meshStandardMaterial color={d.hero.hijab ?? '#f2c14e'} roughness={0.9} /></mesh>
          <Badan d={{hero: bayu(s), at: R([-1.15, 0, -2.45]), ry: 0.95}} p={pose('berdiri', tl, {pitch: 0.02})} expr={exB} tl={tl} />
          <group position={K} rotation={[0, Math.PI / 2, 0.25]}><Keripik s={u < gigit ? 1.9 : 1.4} /></group>
          <group position={[B[0], B[1] + 0.05, B[2]]} rotation={[-0.2, 2.6, 0]}><Bungkus g={0.15} buka={1} c={WARNA[3]} /></group>
          {Array.from({length: 60}, (_, i) => { const w = t - rand(i + 70) * 0.75; if (w <= 0) return null; const a = rand(i) * 6.28, v = 0.12 + rand(i + 9) * 0.4, q: V3 = [M[0] + 0.02 + Math.cos(a) * v * 0.5 * w, M[1] + (0.05 + rand(i + 20) * 0.5) * w - 1.1 * w * w, M[2] - 0.03 - (0.03 + Math.abs(Math.sin(a)) * v) * w]; return <mesh key={i} position={q} rotation={[i + w * 9, i * 2, w * 7]}><tetrahedronGeometry args={[0.006 + rand(i + 33) * 0.009]} /><meshStandardMaterial color={i % 3 ? '#f3bf4f' : '#d9932e'} roughness={0.8} /></mesh>; })}
        </RuangGunung>
      )};
  }
  // beat 1: the pull, then the bag gives: open at a third of the line, limp right after
  const buka = sm((u - 0.3) / 0.1), g = mix(1, 0.08, sm((u - 0.33) / 0.22)), tarik = sm(u / 0.3) * (1 - buka) * (0.6 + 0.4 * Math.sin(tl * 30)), x = 0.075 + 0.012 * tarik + 0.05 * buka;
  const d: Diri = {hero: wati(s), at: R([-0.45, 0, -1.55]), ry: 2.6}, dB: Diri = {hero: bayu(s), at: R([0.36, 0, -1.4]), ry: 3.0};
  const f: V3 = [Math.sin(d.ry), 0, Math.cos(d.ry)], ki: V3 = [Math.cos(d.ry), 0, -Math.sin(d.ry)], B = [d.at[0] + f[0] * 0.4, 1.0, d.at[2] + f[2] * 0.4] as V3;
  const tepi = (k: number): V3 => [B[0] + ki[0] * k * x - f[0] * 0.02, B[1] + 0.075, B[2] + ki[2] * k * x - f[2] * 0.02];
  const p = capai(d, capai(d, pose('berdiri', tl, {pitch: 0.2, lean: 0.04}), 1, tepi(1)), -1, tepi(-1));
  return {cam: R([mix(0.86, 0.7, u), 1.52, mix(-3.4, -3.28, u)]), at: R([-0.06, 1.1, -1.4]), fov: 56, dalam: true,
    benda: (
      <RuangGunung tl={tl}><Penonton k={sm((u - 0.32) / 0.2)} frame={frame} /><KardusKursi />
        <Badan d={d} p={p} expr={exW} tl={tl} /><Badan d={dB} p={pose('berdiri', tl, {yaw: -0.55, pitch: 0.12, sh: [[-0.6, 0], [-0.6, 0]], el: [-1.4, -1.4]})} expr={exB} tl={tl} />
        <group position={B} rotation={[-0.1, d.ry, 0]} scale={1.15}><Bungkus g={g} buka={buka} c={WARNA[3]} /></group>
      </RuangGunung>
    )};
};
