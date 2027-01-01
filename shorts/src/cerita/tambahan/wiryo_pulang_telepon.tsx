import {Box, V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Kepul, KeretaTangki, Panggung, ZR, adegan, fr, gumpalan, kolom, sekali, wiryo} from './ember_padamkan_sampah';
import {Badan, Diri, capai, lukis, tanganDi} from './kardus_keripik_gembung';
import {Bersepeda} from './sekolah_ditinggal_sore';
import {Hp, cl, mix, mixV, pose, sm} from './tikungan_rel_kampung';

// Pak Wiryo comes home to smoke over the school.
// beat 1: he brakes at the gate, the lens closing in on his face, smoke above the roof behind him; 2: far from there,
// tank wagons rolling by from left to right; 3: the guard post's wall, his finger on a note that says STASIUN, his
// phone in the other hand; 4: him talking into the phone in the school's yard, smoke behind the fence (he speaks).

const kertas = () => sekali('kertas-stasiun', () => lukis(512, 384, (g) => {
  g.fillStyle = '#fffdf2'; g.fillRect(0, 0, 512, 384); g.strokeStyle = 'rgba(90,140,200,0.35)'; g.lineWidth = 2; for (let y = 70; y < 384; y += 52) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  // written by hand: every letter a little off
  const GORES: Record<string, [number, number][][]> = {S: [[[22, -36], [4, -44], [-18, -36], [-18, -14], [2, -2], [20, 12], [18, 36], [-4, 44], [-24, 34]]], T: [[[-26, -40], [26, -44]], [[1, -42], [-2, 44]]], A: [[[-24, 44], [0, -44], [24, 42]], [[-14, 14], [16, 11]]], I: [[[1, -42], [-1, 43]]], U: [[[-21, -42], [-21, 20], [-8, 42], [10, 41], [21, 20], [22, -43]]], N: [[[-21, 43], [-20, -42], [20, 42], [22, -44]]]};
  g.strokeStyle = '#1c2f8f'; g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = 14;
  [...'STASIUN'].forEach((h, i) => { g.save(); g.translate(62 + i * 64, 150 + Math.sin(i * 2.3) * 9); g.rotate(Math.sin(i * 1.7) * 0.1); for (const t of GORES[h]) { g.beginPath(); t.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); } g.restore(); });
  g.strokeStyle = '#d3302a'; g.lineWidth = 9; g.beginPath(); g.moveTo(44, 228); g.quadraticCurveTo(240, 250, 470, 222); g.stroke();
  g.strokeStyle = '#1c2f8f'; g.lineWidth = 7; for (let i = 0; i < 9; i++) { const x = 70 + i * 45; g.beginPath(); g.moveTo(x, 290); g.quadraticCurveTo(x + 26, 282 + (i % 3) * 8, x + 12, 312); g.quadraticCurveTo(x + 2, 334, x + 24, 330); g.stroke(); }
}));
const TEMBOK: V3 = [-5, 0, -19.6];  // the guard post's wall, facing +z
const Pos: React.FC = () => (
  <group position={TEMBOK}>
    <Box p={[0, 1.35, -0.06]} s={[2.5, 2.7, 0.12]} c="#f3ead2" r={0.9} /><Box p={[0, 0.45, 0.005]} s={[2.5, 0.9, 0.02]} c="#2f78b8" r={0.8} /><Box p={[0, 0.91, 0.012]} s={[2.5, 0.04, 0.03]} c="#ffffff" />
    {[-1.25, 1.25].map((x) => <Box key={x} p={[x, 1.35, -0.04]} s={[0.14, 2.7, 0.2]} c="#2f78b8" />)}<Box p={[0, 2.78, 0.15]} s={[3, 0.12, 1]} c="#b0532f" rot={[0.14, 0, 0]} />
    <mesh position={[-0.27, 1.52, 0.012]} rotation={[0, 0, 0.03]}><planeGeometry args={[0.46, 0.345]} /><meshStandardMaterial map={kertas()} roughness={0.95} /></mesh>
    {[-0.49, -0.05].map((x) => <Box key={x} p={[x, 1.69, 0.016]} s={[0.09, 0.03, 0.002]} c="#e9d9a0" rot={[0, 0, x < -0.2 ? 0.6 : -0.5]} shadow={false} />)}
    {/* a clock and a key board, so that it reads as a guard post */}
    <mesh position={[-0.3, 2.14, 0.03]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.15, 0.15, 0.04, 30]} /><meshStandardMaterial color="#fbfaf4" /></mesh><mesh position={[-0.3, 2.14, 0.045]}><torusGeometry args={[0.15, 0.014, 10, 36]} /><meshStandardMaterial color="#22262b" /></mesh>
    <Box p={[-0.3, 2.18, 0.055]} s={[0.012, 0.09, 0.004]} c="#22262b" shadow={false} /><Box p={[-0.265, 2.125, 0.055]} s={[0.075, 0.01, 0.004]} c="#22262b" rot={[0, 0, -0.4]} shadow={false} />
    <Box p={[-0.86, 1.55, 0.02]} s={[0.3, 0.2, 0.03]} c="#8a5a34" />{[0, 1, 2].map((i) => <Box key={i} p={[-0.95 + i * 0.09, 1.46, 0.045]} s={[0.022, 0.1, 0.008]} c="#d6b04a" m={0.5} />)}
  </group>
);

export const wiryo_pulang_telepon = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'takut', frame = fr(s);
  if (beat === 2) {
    const x0 = -170;
    return adegan([x0 - 6 + 1.2 * u, 1.55, ZR + 10.2], [x0 + 1.5, 2.75, ZR], 46, <><Panggung tl={tl} /><KeretaTangki hidung={x0 + 17 + 15 * tl} n={11} frame={frame} goyang={0.006} /></>);
  }
  if (beat === 3) {
    const tekan = Math.max(Math.sin(tl * 12), 0), d: Diri = {hero: wiryo(s), at: [-4.62, 0, -19.02], ry: -2.45};
    const p1 = capai(d, pose('berdiri', tl, {yaw: 0.16, pitch: 0.16 + 0.12 * sm((u - 0.45) / 0.2), lean: 0.05}), 1, [-5.03, 1.45, -19.42]), hp: V3 = [-4.95, 1.14 + 0.006 * tekan, -19.15], p = capai(d, p1, -1, [hp[0] + 0.06, hp[1] - 0.05, hp[2] - 0.02]), h = tanganDi(d, p, -1);
    return adegan([-5.42 + 0.12 * u, 1.5, -17.2 - 0.2 * u], [-5.0, 1.26, -19.4], 46, (
      <>
        <Panggung tl={tl} /><Pos /><Badan d={d} p={p} expr={expr} tl={tl} nama="menunjuk" />
        <group position={[h[0] - 0.03, h[1] + 0.075, h[2] + 0.045]} rotation={[-0.35, -0.55, 0.1]} scale={1.15}>
          <Hp layar={<group position={[0, 0, 0.0056]}><Box p={[0, 0, 0]} s={[0.066, 0.144, 0.0006]} c="#eaf6ff" e="#cfeaff" ei={0.7} shadow={false} />{Array.from({length: 12}, (_, i) => <Box key={i} p={[((i % 3) - 1) * 0.019, 0.026 - Math.floor(i / 3) * 0.019, 0.0006]} s={[0.014, 0.014, 0.0006]} c={tekan > 0.5 && i === Math.floor(tl * 2) % 9 ? '#2f9be0' : '#9fb4c4'} shadow={false} />)}<Box p={[0, -0.056, 0.0006]} s={[0.03, 0.018, 0.0006]} c="#28b45a" e="#28b45a" ei={0.6} shadow={false} /></group>} />
        </group>
      </>
    ));
  }
  if (beat === 4) {
    const d: Diri = {hero: wiryo(s), at: [-1, 0, 3.3], ry: Math.PI - 0.12}, p = pose('menelepon', tl, {yaw: 0.1 * Math.sin(tl * 2.6), pitch: 0.03 * Math.sin(tl * 7), lean: 0.05 + 0.02 * Math.sin(tl * 5)});
    return adegan([-0.72 - 0.12 * u, 1.5, 0.95 + 0.2 * u], [-1, 1.38, 3.3], 40, (
      <>
        <Panggung tl={tl} hangus kosong={[[-6, 4, 8, 10]]} /><Badan d={d} p={p} expr={expr} tl={tl} nama="menelepon" /><pointLight position={[-0.3, 2.1, 1.2]} intensity={5} distance={5} color="#ffe6c4" />
        <Kepul b={gumpalan([-7, 0.6, 12.5], [8, 5.5, 19], tl, {n: 80, s: 4.2, o: 0.8, arus: [-0.9, 0.35, 0.2]})} />
      </>
    ));
  }
  // rolling in along the street, a foot down, and then only his face
  const t = cl(u / 0.34), x = mix(-3.1, 0.25, t * (2 - t)), z = mix(-23.2, -25.0, t * (2 - t)), henti = sm((u - 0.24) / 0.14), kaget = u > 0.3, k = sm((u - 0.3) / 0.45);
  return adegan(mixV([1.35, 1.72, -29], [0.82, 1.62, -27.05], k), mixV([0.1, 1.05, -24], [0.42, 1.45, -25], k), 42, (
    <>
      <Panggung tl={tl} hangus warung={false} />
      <Bersepeda hero={wiryo(s)} p={[x, 0.03, z]} ry={0.62} jarak={x * 1.15} expr={kaget ? expr : 'biasa'} frame={frame} kaki={henti} ubah={{yaw: -0.5 * sm((u - 0.26) / 0.1) + 0.42 * k, pitch: -0.3 - 0.06 * henti, lean: mix(0.46, 0.4, henti)}} />
      <Kepul c="#a9a39c" b={[...kolom([3.4, 1, 11], tl, {n: 46, h: 24, r: 2.8, o: 0.95, c: [0.06, -0.05], umur: 7}), ...gumpalan([-9, 8, 10], [9, 17, 16], tl, {n: 60, s: 6, o: 0.9})]} />
    </>
  ), {shake: u > 0.3 && u < 0.4 ? 0.02 : 0});
};
