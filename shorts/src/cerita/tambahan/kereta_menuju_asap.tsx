import {Box, V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Kepul, KeretaTangki, Panggung, YR, ZR, adegan, fr, gumpalan, masinis, sekali} from './ember_padamkan_sampah';
import {Badan, Diri, capai, lukis} from './kardus_keripik_gembung';
import {mix, pose, sm} from './tikungan_rel_kampung';

// The tank train comes on towards the smoke.
// beat 1: from behind the school's fence, along the line: a pair of headlights twinkling far off, smoke drifting past;
// 2: in the cab, over the driver's shoulder: straight rails that end in a wall of white, the radio's lamp blinking.

// a soft glow
const cahayaTeks = () => sekali('cahaya', () => lukis(128, 128, (g) => { const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.18, 'rgba(255,250,225,0.95)'); q.addColorStop(0.45, 'rgba(255,225,150,0.35)'); q.addColorStop(1, 'rgba(255,210,120,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));
export const Cahaya: React.FC<{p: V3; s: number; o?: number; c?: string}> = ({p, s, o = 1, c = '#ffffff'}) => <sprite position={p} scale={[s, s, 1]} renderOrder={8}><spriteMaterial map={cahayaTeks()} color={c} transparent opacity={o} depthWrite={false} toneMapped={false} fog={false} /></sprite>;

// the cab in the locomotive's frame (x towards the nose, y over the rail's top)
const KURSI: V3 = [5.3, 1.42, -0.42];
const jarumTeks = () => sekali('spidometer', () => lukis(256, 256, (g) => { g.fillStyle = '#14181c'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill(); g.fillStyle = '#f6f4ea'; g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fill(); g.strokeStyle = '#14181c'; for (let i = 0; i <= 12; i++) { const a = 2.4 + (i / 12) * 4.6; g.lineWidth = i % 3 ? 4 : 9; g.beginPath(); g.moveTo(128 + Math.cos(a) * 104, 128 + Math.sin(a) * 104); g.lineTo(128 + Math.cos(a) * 82, 128 + Math.sin(a) * 82); g.stroke(); } g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillStyle = '#14181c'; g.fillText('km/jam', 128, 196); }));
const Kabin: React.FC<{tl: number; nyala: boolean}> = ({tl, nyala}) => (
  <group>
    <Box p={[5.2, 1.39, 0]} s={[3.4, 0.06, 2.6]} c="#4a4f55" /><Box p={[5.2, 3.62, 0]} s={[3.5, 0.08, 2.7]} c="#d3cdbd" /><Box p={[3.5, 2.5, 0]} s={[0.06, 2.2, 2.7]} c="#c7c2b4" />
    {[1, -1].map((k) => <group key={k}><Box p={[5.2, 1.9, k * 1.3]} s={[3.4, 1.0, 0.06]} c="#a9b6a8" /><Box p={[5.2, 3.44, k * 1.3]} s={[3.4, 0.3, 0.06]} c="#a9b6a8" />{[4.6, 6.6].map((x) => <Box key={x} p={[x, 2.85, k * 1.3]} s={[x > 6 ? 0.5 : 0.14, 0.95, 0.07]} c="#97a596" />)}</group>)}
    {/* the windscreen: a frame, a thin post, a wiper */}
    <Box p={[6.86, 3.46, 0]} s={[0.1, 0.26, 2.6]} c="#2a2f34" /><Box p={[6.86, 2.3, 0]} s={[0.1, 0.1, 2.6]} c="#2a2f34" />{[1.25, -1.25].map((z) => <Box key={z} p={[6.86, 2.85, z]} s={[0.1, 1.1, 0.12]} c="#2a2f34" />)}
    <Box p={[6.9, 2.62, 0.42]} s={[0.015, 0.62, 0.02]} c="#17191c" rot={[0.62, 0, 0]} />    {/* the desk, its dial, levers and buttons */}
    <Box p={[6.5, 1.86, 0]} s={[0.66, 0.9, 2.5]} c="#39434c" /><group position={[6.28, 2.3, 0]} rotation={[0, 0, 0.5]}><Box p={[0, 0, 0]} s={[0.56, 0.05, 2.5]} c="#2b333a" />
      <mesh position={[0.04, 0.03, -0.42]} rotation={[-Math.PI / 2, 0, -Math.PI / 2]}><circleGeometry args={[0.15, 36]} /><meshBasicMaterial map={jarumTeks()} toneMapped={false} /></mesh><group position={[0.04, 0.034, -0.42]} rotation={[0, 0.5 + 0.03 * Math.sin(tl * 9), 0]}><Box p={[0.05, 0, 0]} s={[0.12, 0.003, 0.012]} c="#d8262c" shadow={false} /></group>
      {['#2ecc71', '#f1c40f', '#ecf0f1', '#3498db'].map((c, i) => <mesh key={c} position={[-0.17, 0.035, -0.75 + i * 0.09]}><cylinderGeometry args={[0.024, 0.026, 0.03, 16]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.35} /></mesh>)}
    </group>
    {[[-0.06, '#c0392b'], [-0.86, '#17191c']].map(([z, c]) => <group key={z} position={[6.02, 2.16, z as number]} rotation={[0, 0, 0.25]}><Box p={[0, 0.12, 0]} s={[0.026, 0.26, 0.026]} c="#aab2b8" m={0.5} /><mesh position={[0, 0.27, 0]}><sphereGeometry args={[0.042, 16, 12]} /><meshStandardMaterial color={c as string} roughness={0.35} /></mesh></group>)}
    {/* the radio: a speaker, a handset on its cord, the call lamp */}
    <group position={[6.3, 2.46, 0.5]} rotation={[0, -0.25, 0]}>
      <Box p={[0, 0.06, 0]} s={[0.24, 0.3, 0.46]} c="#1f262c" r={0.5} />{[0, 1, 2, 3].map((i) => <Box key={i} p={[-0.123, 0.13 - i * 0.034, 0.1]} s={[0.006, 0.014, 0.18]} c="#59646c" shadow={false} />)}
      <Box p={[-0.123, 0.13, -0.1]} s={[0.006, 0.07, 0.15]} c={nyala ? '#c8f5a0' : '#55704a'} e="#9be86a" ei={nyala ? 0.9 : 0.1} shadow={false} />
      <mesh position={[-0.13, 0.01, -0.11]}><sphereGeometry args={[0.03, 18, 12]} /><meshStandardMaterial color={nyala ? '#ff5a3a' : '#5a1a12'} emissive="#ff3a1a" emissiveIntensity={nyala ? 2.5 : 0} toneMapped={false} /></mesh>{nyala && <Cahaya p={[-0.17, 0.01, -0.11]} s={0.34} c="#ff8a6a" o={0.9} />}
      <Box p={[-0.06, 0.25, 0]} s={[0.07, 0.06, 0.3]} c="#111417" />{[-1, 1].map((k) => <Box key={k} p={[-0.08, 0.24, k * 0.12]} s={[0.1, 0.09, 0.08]} c="#111417" />)}
    </group>
    <Box p={[KURSI[0], KURSI[1] + 0.4, KURSI[2]]} s={[0.46, 0.08, 0.5]} c="#6a4a32" /><Box p={[KURSI[0] - 0.27, KURSI[1] + 0.62, KURSI[2]]} s={[0.08, 0.46, 0.48]} c="#6a4a32" />
    <pointLight position={[4.9, 3.3, 0.5]} intensity={4} distance={4.5} color="#ffe9cc" />
  </group>
);

export const kereta_menuju_asap = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'kaget', frame = fr(s);
  if (beat === 2) {
    const x = -158 + 14 * tl, d: Diri = {hero: masinis(s), at: [x + KURSI[0], YR + KURSI[1], ZR + KURSI[2]], ry: Math.PI / 2}, maju = sm(u / 0.5), W = (l: V3): V3 => [x + l[0], YR + l[1], ZR + l[2]];
    const p = capai(d, capai(d, pose('duduk', tl, {lean: mix(0.06, 0.3, maju), pitch: mix(0, -0.16, maju), yaw: -0.24 + 0.1 * Math.sin(tl * 3)}), 1, W([6.0, 2.48, -0.84])), -1, W([5.98, 2.48, -0.1])), g = 0.008 * Math.sin(tl * 21);
    return adegan(W([3.72 + 0.25 * u, 3.1 + g, 0.16 - 0.04 * u]), W([8.4, 2.3 + g, -0.24]), 58, (
      <>
        <Panggung tl={tl} /><group position={[x, YR, ZR]}><Kabin tl={tl} nyala={Math.floor(tl * 5) % 2 === 0} /></group><Badan d={d} p={p} expr={expr} tl={tl} nama="duduk" />
        <Kepul b={gumpalan([-82, 1, ZR - 17], [-66, 13, ZR + 17], tl, {n: 130, s: 11, o: 1, arus: [0.4, 0.5, 1.2]})} />
      </>
    ));
  }
  const h = -106 + 13 * tl,kedip = 0.85 + 0.15 * Math.sin(tl * 15);
  return adegan([6.6 - 0.9 * u, 1.62, 8.9], [-30, 4.3, 14.2], 40, (
    <>
      <Panggung tl={tl} rebah={0.45} kosong={[[-46, 9, 8, 10], [-46, 9, 11.2, 13.6]]} /><KeretaTangki hidung={h} n={8} frame={frame} />
      {[-0.55, 0.55].map((z) => <Cahaya key={z} p={[h + 1, YR + 1.9, ZR + z * 2.1]} s={5.2 * kedip} />)}<Cahaya p={[h + 1, YR + 2.3, ZR]} s={13 * kedip} o={0.5} />
      <Kepul b={gumpalan([-12, 0.2, 9], [0, 2.4, 15.5], tl, {n: 20, s: 2.6, o: 0.5, arus: [0.9, 0.35, 1.8], seed: 7})} />
    </>
  ));
};
