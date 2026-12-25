import {Box, Mat, V3} from '../core';
import {Bola, Pipa, RodaJari, Silinder} from '../kendaraan/bodi';
import {Baki, Bangku, Blek, Bohlam, Ceret, Etalase, Galon, Gas, Gelas, Gonjong, Kaca, Krat, Kursi, Lembar, Meja, Menara, RakBensin, Saset, Seng, Spanduk, Termos, Terpal, Toples, anyaman, rak, tulis} from './perabot';

// The warung, from photographs (README.md). Centre at the origin, y = 0 the ground, the front looks towards +z. No real
// shop's name, no brand. nama: what the sign says instead of the usual name.
export type W = {nama?: string; lit?: boolean};
const KAYU = '#7a4a28', TUA = '#4f3120', BIRU = '#2f7fc4', GORENG = ['#d99a3d', '#c9812c', '#e0ab52'];
// back and side walls round a floor; the front stays open
const Kotak: React.FC<{w: number; d: number; h: number; c: string; dalam?: string; lantai?: string; bawah?: string}> = ({w, d, h, c, dalam, lantai = '#b9b2a4', bawah}) => (
  <>
    <Box p={[0, 0.05, 0]} s={[w + 0.1, 0.1, d + 0.1]} c={lantai} r={0.9} /><Box p={[0, h / 2 + 0.05, -d / 2 + 0.05]} s={[w, h, 0.1]} c={dalam ?? c} r={0.9} />
    {[-1, 1].map((s) => <group key={s}><Box p={[s * (w / 2 - 0.05), h / 2 + 0.05, 0]} s={[0.1, h, d]} c={c} r={0.9} />{bawah && <Box p={[s * (w / 2 - 0.045), 0.5, 0]} s={[0.1, 0.9, d + 0.01]} c={bawah} r={0.9} />}</group>)}
  </>
);
const Tiang: React.FC<{x: number; z: number; h: number; c: string; t?: number}> = ({x, z, h, c, t = 0.09}) => <>{[-1, 1].map((s) => <Box key={s} p={[s * x, h / 2, z]} s={[t, h, t]} c={c} />)}</>;

// coffee, instant noodles, crackers: an arched corrugated roof, a curtain of sachets, a bench along the counter
export const Warkop: React.FC<W> = ({nama = 'WARKOP PAK DARTO', lit}) => (
  <group>
    <Kotak w={4.2} d={3} h={2.5} c="#5fae9a" bawah="#2f7d6b" dalam="#8ec9b9" />
    <Lembar id="rak-warkop" w={3.0} h={1.15} p={[0.1, 1.78, -1.37]} e={lit ? 0.35 : 0.12} lukis={rak(3, 11)} /><Box p={[0.1, 1.18, -1.28]} s={[3.1, 0.04, 0.24]} c={KAYU} />
    <Tiang x={2.02} z={1.45} h={2.6} c="#2f7d6b" /><Tiang x={2.3} z={2.35} h={2.32} c="#8a8f92" t={0.06} />
    <Seng w={4.9} d={3.5} lengkung={0.42} p={[0, 2.56, -0.2]} c="#8d9b8f" /><Seng w={4.9} d={1.25} p={[0, 2.42, 1.95]} rot={[0.16, 0, 0]} c="#9aa3a0" />
    {/* the counter, tiled in front, and what stands on it */}
    <Box p={[0, 0.5, 1.12]} s={[3.8, 0.84, 0.56]} c="#d9e4dc" r={0.5} />{[0.34, 0.62].map((y) => <Box key={y} p={[0, y, 1.402]} s={[3.8, 0.012, 0.004]} c="#8fa79c" shadow={false} />)}<Box p={[0, 0.94, 1.14]} s={[3.95, 0.05, 0.72]} c={KAYU} r={0.45} />
    <Blek p={[-1.68, 0.965, 1.1]} ry={0.15} /><Blek p={[-1.36, 0.965, 1.04]} c={BIRU} /><Toples p={[-1.04, 0.965, 1.2]} c="#c98a45" /><Toples p={[-0.87, 0.965, 1.18]} c="#7a4a2c" tutup={BIRU} /><Toples p={[-0.7, 0.965, 1.2]} c="#e3c27a" tutup="#2f9a4d" />
    <Baki p={[-0.28, 0.965, 1.16]} isi={GORENG} n={24} c="#d94a3a" /><Gelas p={[0.12, 0.965, 1.34]} /><Gelas p={[0.72, 0.965, 1.36]} isi="#b9763c" /><Ceret p={[0.42, 0.965, 1.05]} ry={0.6} /><Termos p={[1.0, 0.965, 1.0]} /><Termos p={[1.2, 0.965, 1.02]} c="#3b7fc4" /><Baki p={[1.62, 0.965, 1.14]} isi={['#f3e6bd', '#efd98f']} n={14} c={BIRU} seed={9} besar={0.05} />
    <Pipa a={[-1.98, 2.2, 1.2]} b={[1.98, 2.2, 1.2]} r={0.014} c="#8a8f92" /><Saset id="kopi" w={1.7} h={0.72} p={[-1.08, 1.83, 1.2]} seed={5} /><Saset id="mi" w={1.0} h={0.55} p={[1.42, 1.91, 1.2]} seed={31} jajan />
    <Spanduk lit={lit} id="warkop" w={3.9} h={0.72} p={[0, 2.5, 2.62]} dasar="#1f2329" dasar2="#3a2a20" baris={[[nama, 0.48, '#ffffff'], ['KOPI  •  MI REBUS  •  ROTI BAKAR', 0.24, '#ffcf3a']]} />
    <Bangku p={[-0.35, 0, 1.78]} w={2.8} /><Kursi p={[1.65, 0, 1.85]} c="#c9302b" /><Gas p={[1.75, 0.1, 0.35]} />
    <Bohlam p={[0, 2.25, 0.55]} lit={lit} />
  </group>
);

// the round-the-clock grocer: a shop front crammed to the ceiling, cigarette case, rice bins, gallons, petrol by the bottle
export const Madura: React.FC<W> = ({nama = 'WARUNG MADURA', lit}) => (
  <group>
    <Kotak w={4.6} d={3.4} h={2.9} c="#ece6d6" dalam="#dfe7ea" lantai="#d8d6d0" /><Box p={[0, 3.02, 0]} s={[4.8, 0.16, 3.6]} c="#c9c3b4" />
    <Box p={[0, 2.68, 1.62]} s={[4.6, 0.5, 0.12]} c="#e3dcc9" /><Tiang x={2.2} z={1.66} h={2.95} c={BIRU} t={0.12} /><Silinder p={[0, 2.38, 1.55]} r={0.11} l={4.2} sumbu="x" c="#9aa3a8" m={0.6} />
    <Lembar id="rak-madura" w={4.3} h={2.1} p={[0, 1.32, -1.56]} e={lit ? 0.45 : 0.28} lukis={rak(5, 41, '#5a636a')} />
    {[-1, 1].map((s) => <Lembar key={s} id={`rak-madura${s}`} w={2.5} h={2.0} p={[s * 2.17, 1.32, -0.35]} rot={[0, -s * Math.PI / 2, 0]} e={lit ? 0.4 : 0.24} lukis={rak(5, 60 + s * 9, '#5a636a')} />)}
    {/* the glass case: rows of small packs below, three bins of rice with their prices on top */}
    <Etalase p={[0.42, 0.1, 0.98]} s={[2.5, 0.92, 0.5]} rak={3} c="#dfe3e5" /><Lembar id="bungkus" w={2.42} h={0.86} p={[0.42, 0.56, 1.12]} e={0.18} lukis={(g, w, h) => { g.fillStyle = '#eef1f2'; g.fillRect(0, 0, w, h); for (let r = 0; r < 6; r++) for (let i = 0; i < 46; i++) { g.fillStyle = ['#c8323a', '#f1ede2', '#2f6fb5', '#3c8a4c', '#e4b63a', '#6b3a86', '#22262c'][Math.floor(i / 4 + r * 3) % 7]; g.fillRect(i * w / 46 + 1, r * h / 6 + 6, w / 46 - 2, h / 6 - 10); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(i * w / 46 + 2, r * h / 6 + 12, w / 46 - 4, 4); } }} />
    {[0, 1, 2].map((i) => <group key={i} position={[-0.42 + i * 0.6, 1.04, 0.98]}><Kaca p={[0, 0.15, 0]} s={[0.56, 0.3, 0.46]} o={0.3} /><Box p={[0, 0.1, 0]} s={[0.53, 0.19, 0.43]} c="#f6f2e6" r={0.95} /><Lembar id={`beras${i}`} w={0.24} h={0.12} p={[0, 0.17, 0.236]} lukis={(g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); tulis(g, ['13.000', '14.000', '15.000'][i], w / 2, h / 2, h * 0.55, '#c3202a', {maks: w * 0.9}); }} /></group>)}
    <Toples p={[1.38, 1.04, 0.95]} c="#e8702a" /><Toples p={[1.55, 1.04, 0.97]} c="#d5478a" tutup={BIRU} />
    <Saset id="madura" w={2.9} h={0.62} p={[0.55, 1.98, 1.3]} seed={71} jajan />
    {/* crackers in clear bags, the ice-cream chest, gallons, gas, petrol */}
    {[0, 1, 2, 3].map((i) => <group key={i} position={[-1.98 + i * 0.13, 1.72 - (i % 2) * 0.05, 1.42 + (i % 2) * 0.08]} rotation={[0, 0, (i - 1.5) * 0.08]}><Silinder p={[0, 0, 0]} r={0.085} r2={0.05} l={0.62} c="#f3e6c4" kasar={0.35} n={12} /><Bola p={[0, 0.33, 0]} s={0.03} c="#c9302b" /></group>)}
    <Box p={[-1.62, 0.5, 1.5]} s={[0.92, 0.78, 0.62]} c="#f2f5f7" r={0.35} /><Box p={[-1.62, 0.92, 1.5]} s={[0.96, 0.07, 0.66]} c="#c9302b" r={0.35} /><Kaca p={[-1.62, 0.97, 1.5]} s={[0.8, 0.03, 0.5]} o={0.5} /><Lembar id="es" w={0.8} h={0.5} p={[-1.62, 0.52, 1.816]} lukis={(g, w, h) => { g.fillStyle = '#e8413a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23a'; g.beginPath(); g.arc(w * 0.2, h * 0.5, h * 0.3, 0, 7); g.fill(); tulis(g, 'ES KRIM', w * 0.62, h * 0.5, h * 0.36, '#fff', {maks: w * 0.6}); }} />
    {[0, 1, 2, 3].map((i) => <Galon key={i} p={[-0.62 + i * 0.32, 0.1, 1.52]} kosong={i === 3} />)}<Gas p={[0.86, 0.1, 1.5]} /><Gas p={[1.16, 0.1, 1.5]} /><Gas p={[1.01, 0.46, 1.5]} /><RakBensin p={[1.72, 0.04, 2.02]} ry={-0.12} />
    <Spanduk lit={lit} id="madura" w={4.5} h={0.98} p={[0, 2.86, 1.86]} dasar="#2b2f86" dasar2="#1b1e58" baris={[[nama, 0.46, '#ffffff'], ['BUKA 24 JAM', 0.22, '#ffd23a'], ['SEMBAKO  •  PULSA  •  GAS  •  BENSIN', 0.17, '#dfe6ff']]} />
    <Box p={[0, 2.44, 0.4]} s={[1.2, 0.05, 0.08]} c="#ffffff" e="#ffffff" ei={lit ? 3 : 1.1} shadow={false} />{lit && <pointLight position={[0, 2.2, 0.8]} intensity={14} distance={9} decay={1.8} color="#eef4ff" />}
  </group>
);

// blue boards, a door on either side, the menu window between them, dishes in the glass case, a long bench
export const Warteg: React.FC<W> = ({nama = 'WARTEG', lit}) => (
  <group>
    <Kotak w={4.4} d={3.2} h={2.45} c="#8cc6df" bawah={BIRU} dalam="#d6ecf2" lantai="#dfe3e2" />
    <Tiang x={2.15} z={1.55} h={2.5} c={BIRU} t={0.12} /><Tiang x={1.2} z={1.55} h={2.5} c={BIRU} t={0.1} /><Box p={[0, 2.38, 1.55]} s={[4.4, 0.2, 0.12]} c={BIRU} />
    <Box p={[0, 0.5, 1.55]} s={[2.32, 0.9, 0.07]} c="#eef4f4" r={0.6} /><Box p={[0, 0.97, 1.56]} s={[2.4, 0.06, 0.16]} c={BIRU} /><Kaca p={[0, 1.64, 1.55]} s={[2.3, 1.28, 0.02]} o={0.16} />
    <Lembar id={`warteg|${nama}`} w={2.2} h={0.62} p={[0, 1.94, 1.575]} tembus lukis={(g, w, h) => { tulis(g, nama, w / 2, h * 0.52, h * 0.66, '#d8262c', {tepi: '#ffffff', maks: w * 0.94}); }} /><Lembar id="warteg-menu" w={2.2} h={0.62} p={[0, 0.5, 1.59]} lukis={(g, w, h) => { g.fillStyle = '#eef4f4'; g.fillRect(0, 0, w, h); tulis(g, 'NASI RAMES  •  SOTO  •  ES TEH', w / 2, h * 0.33, h * 0.24, '#1f5f9c', {maks: w * 0.94}); tulis(g, 'MURAH MERIAH', w / 2, h * 0.7, h * 0.3, '#d8262c', {maks: w * 0.9}); }} />
    {/* the doors stand open against the outer posts */}
    {[-1, 1].map((s) => <group key={s} position={[s * 2.12, 0.1, 1.6]} rotation={[0, s * 1.9, 0]}><Box p={[-s * 0.4, 1.1, 0]} s={[0.8, 2.15, 0.04]} c="#5aa7d6" />{[0.6, 1.6].map((y) => <Box key={y} p={[-s * 0.4, y, 0.024]} s={[0.6, 0.75, 0.012]} c="#8cc6df" />)}</group>)}
    <Lembar id="warteg-samping" w={0.44} h={2.0} p={[2.206, 1.35, 0.95]} rot={[0, Math.PI / 2, 0]} tembus lukis={(g, w, h) => [...'WARTEG'].forEach((a, i) => tulis(g, a, w / 2, (i + 0.5) * h / 6, h / 7, '#17375c'))} />
    {/* the case: three shelves of bowls, seen from the bench and through the window */}
    <Box p={[0, 0.5, 0.1]} s={[3.0, 0.8, 0.62]} c="#e9f0ef" r={0.4} /><Etalase p={[0, 0.9, 0.05]} s={[2.8, 0.98, 0.46]} rak={3} />
    {[0, 1, 2].flatMap((r) => Array.from({length: 7}, (_, i) => { const c = ['#c23b22', '#3f8a3a', '#d9a13a', '#7a4424', '#e8e0c4', '#d9642a', '#5a9a3f'][(i * 3 + r * 2) % 7]; return <group key={`${r}${i}`} position={[-1.2 + i * 0.4, 0.92 + r * 0.327, 0.05]}><Silinder p={[0, 0.05, 0]} r={0.09} r2={0.15} l={0.08} c={i % 2 ? '#f4f5f2' : '#7fc0dc'} n={18} /><Bola p={[0, 0.09, 0]} s={[0.13, 0.05, 0.13]} c={c} kasar={0.8} /></group>; }))}
    <Meja p={[0, 0.02, 0.68]} w={3.0} d={0.36} c="#2f9a5d" kaki="#2f9a5d" /><Bangku p={[0, 0.08, 1.12]} w={2.6} c="#2f9a5d" /><Gelas p={[-0.6, 0.79, 0.68]} isi="#b9632c" /><Gelas p={[0.7, 0.79, 0.68]} isi="#b9632c" /><Toples p={[0.1, 0.79, 0.64]} c="#c9302b" />
    <Lembar id="rak-warteg" w={2.6} h={0.7} p={[0, 1.95, -1.48]} e={lit ? 0.35 : 0.12} lukis={rak(2, 87, '#8fb9c9')} />
    <Seng w={4.9} d={3.9} p={[0, 2.82, 0]} rot={[0.1, 0, 0]} c="#a8693f" m={0.15} /><Box p={[0, 2.68, -1.5]} s={[4.4, 0.6, 0.1]} c="#8cc6df" />{[-1, 1].map((s) => <Box key={s} p={[s * 2.15, 2.6, 0]} s={[0.1, 0.34, 3.2]} c="#8cc6df" />)}
    <Bohlam p={[0, 2.35, 0.6]} lit={lit} />
  </group>
);

// yellow and red, horned roof, the shop window with towers of plates
export const Padang: React.FC<W> = ({nama = 'SALERO ANDAI', lit}) => (
  <group>
    <Kotak w={6} d={4.6} h={3} c="#f0b52c" bawah="#b3261e" dalam="#f7ecd0" lantai="#cfc8ba" />
    <Box p={[0, 3.12, 0]} s={[6.3, 0.18, 4.9]} c="#b3261e" /><Tiang x={2.92} z={2.24} h={3.1} c="#b3261e" t={0.16} /><Tiang x={0.62} z={2.24} h={3.1} c="#b3261e" t={0.12} />
    {/* two glass fronts on striped plinths, an open door between them */}
    {[-1, 1].map((s) => <group key={s} position={[s * 1.77, 0, 2.24]}>
      <Lembar id="padang-lis" w={2.2} h={0.8} p={[0, 0.5, 0.04]} lukis={(g, w, h) => { for (let i = 0; i < 18; i++) { g.fillStyle = ['#1b1b1b', '#f0b52c', '#b3261e'][i % 3]; g.fillRect(i * w / 18, 0, w / 18 + 1, h); } g.fillStyle = '#b3261e'; g.fillRect(0, 0, w, h * 0.12); g.fillRect(0, h * 0.88, w, h * 0.12); }} /><Box p={[0, 0.5, 0]} s={[2.2, 0.82, 0.07]} c="#b3261e" />
      <Kaca p={[0, 1.76, 0.02]} s={[2.18, 1.66, 0.02]} o={0.14} />{[0.93, 2.6].map((y) => <Box key={y} p={[0, y, 0]} s={[2.24, 0.07, 0.12]} c="#e9c35a" m={0.3} />)}</group>)}
    {/* behind the left glass: shelves of stacked plates; behind the right one: tables */}
    <Box p={[-1.77, 0.93, 1.86]} s={[2.1, 0.05, 0.56]} c="#f4f1e8" /><Box p={[-1.77, 1.62, 1.82]} s={[2.1, 0.035, 0.42]} c="#e6eceb" m={0.2} />{['#8a2f14', '#c9502a', '#5a8a2f'].map((c, i) => <Menara key={c} p={[-2.42 + i * 0.66, 0.955, 1.92]} isi={c} n={4} />)}{['#d99a3d', '#7a2a14', '#c9302b'].map((c, i) => <Menara key={c} p={[-2.42 + i * 0.66, 1.64, 1.84]} isi={c} n={3} />)}
    <Lembar id="padang-kaca" w={2.0} h={0.42} p={[-1.77, 2.33, 2.275]} tembus lukis={(g, w, h) => tulis(g, 'MASAKAN PADANG', w / 2, h / 2, h * 0.62, '#c3202a', {tepi: '#fff6d8', maks: w * 0.94})} /><Lembar id="padang-kaca2" w={2.0} h={0.42} p={[1.77, 2.33, 2.275]} tembus lukis={(g, w, h) => tulis(g, 'RENDANG • GULAI', w / 2, h / 2, h * 0.62, '#c3202a', {tepi: '#fff6d8', maks: w * 0.94})} />
    <Meja p={[1.7, 0.1, 1.2]} w={1.5} d={0.7} c="#e9e0c9" /><Baki p={[1.5, 0.87, 1.2]} isi={['#8a2f14', '#5a8a2f']} n={10} c="#f6f6f1" /><Baki p={[1.95, 0.87, 1.2]} isi={['#c9502a']} n={8} c="#f6f6f1" seed={8} />{[[1.3, 0.62], [2.1, 0.62], [1.3, 1.78], [2.1, 1.78]].map(([x, z]) => <Kursi key={`${x}${z}`} p={[x, 0.1, z]} c="#b3261e" />)}<Meja p={[-1.5, 0.1, -0.4]} w={1.5} d={0.7} c="#e9e0c9" /><Meja p={[1.4, 0.1, -0.7]} w={1.5} d={0.7} c="#e9e0c9" />
    <Lembar id="padang-lukis" w={1.6} h={0.9} p={[0, 1.9, -2.23]} e={lit ? 0.3 : 0.1} lukis={(g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, '#7fbde6'); l.addColorStop(0.55, '#e9f2ee'); l.addColorStop(0.56, '#4f8a46'); l.addColorStop(1, '#2f6a34'); g.fillStyle = l; g.fillRect(0, 0, w, h); g.fillStyle = '#5a7f9c'; g.beginPath(); g.moveTo(w * 0.1, h * 0.56); g.lineTo(w * 0.4, h * 0.15); g.lineTo(w * 0.75, h * 0.56); g.fill(); g.strokeStyle = '#d8b23a'; g.lineWidth = 12; g.strokeRect(0, 0, w, h); }} />
    {/* the sign, a canopy and the roof */}
    <Box p={[0, 3.62, 2.42]} s={[5.7, 0.92, 0.1]} c="#b3261e" /><Lembar id={`padang|${nama}`} w={5.5} h={0.8} p={[0, 3.62, 2.476]} e={lit ? 0.55 : 0.08} lukis={(g, w, h) => {
      g.fillStyle = '#f7d21e'; g.fillRect(0, 0, w, h);
      for (const x of [0.09, 0.91]) { g.fillStyle = '#b3261e'; g.beginPath(); g.moveTo(w * (x - 0.065), h * 0.16); g.quadraticCurveTo(w * (x - 0.035), h * 0.5, w * x, h * 0.22); g.quadraticCurveTo(w * (x + 0.035), h * 0.5, w * (x + 0.065), h * 0.16); g.lineTo(w * (x + 0.05), h * 0.62); g.lineTo(w * (x - 0.05), h * 0.62); g.fill(); g.fillRect(w * (x - 0.042), h * 0.6, w * 0.084, h * 0.26); g.fillStyle = '#f7d21e'; for (const k of [-0.026, 0, 0.026]) g.fillRect(w * (x + k) - w * 0.006, h * 0.67, w * 0.012, h * 0.19); }
      tulis(g, 'RUMAH MAKAN', w / 2, h * 0.24, h * 0.24, '#1b1b1b'); tulis(g, nama, w / 2, h * 0.64, h * 0.5, '#c3202a', {maks: w * 0.62}); }} />
    <Seng w={6.2} d={0.9} p={[0, 2.92, 2.74]} rot={[0.22, 0, 0]} c="#b3402c" m={0.2} />
    <Gonjong L={6.6} D={4.4} h={1.15} tanduk={1.5} p={[0, 3.2, -0.25]} /><Gonjong L={3.4} D={2.5} h={1.35} tanduk={0.9} p={[0, 3.95, 0.75]} rot={[0, Math.PI / 2, 0]} />
    <Bohlam p={[0, 2.7, 1.4]} lit={lit} />{lit && <pointLight position={[-1.8, 2.3, 1.2]} intensity={10} distance={7} decay={1.8} color="#fff0d0" />}
  </group>
);

// the village stall: woven bamboo, a gable of old planks, snacks on strings, a bench by the wall
export const Kampung: React.FC<W> = ({nama = 'WARUNG MAK IJAH', lit}) => {
  const w = 3.2, d = 2.4, h = 2.1, gedek = (id: string, a: number, b: number, p: V3, rot?: V3) => <Lembar id={`gedek${id}`} w={a} h={b} p={p} rot={rot} px={150} lukis={anyaman} />;
  return (
    <group>
      <Box p={[0, 0.09, 0]} s={[w + 0.1, 0.18, d + 0.1]} c="#8f877a" r={1} />
      {[-1, 1].flatMap((x) => [-1, 1].map((z) => <Box key={`${x}${z}`} p={[x * (w / 2 - 0.04), h / 2 + 0.1, z * (d / 2 - 0.04)]} s={[0.09, h, 0.09]} c={TUA} />))}
      {gedek('b', w, h, [0, h / 2 + 0.12, -d / 2 + 0.02], [0, Math.PI, 0])}{[-1, 1].map((s) => <group key={s}>{gedek('s', d, h, [s * w / 2, h / 2 + 0.12, 0], [0, s * Math.PI / 2, 0])}</group>)}{gedek('d', w, 0.85, [0, 0.57, d / 2])}
      <Box p={[0, 1.02, d / 2 + 0.02]} s={[w + 0.1, 0.05, 0.42]} c={KAYU} />{[0.2, 0.98].map((y) => <Box key={y} p={[0, y, d / 2 + 0.01]} s={[w, 0.06, 0.05]} c={TUA} />)}<Box p={[0, 2.16, d / 2]} s={[w, 0.09, 0.08]} c={TUA} />
      {/* the plank gable and its wide roof, the ridge from front to back */}
      {[1, -1].map((s) => <group key={s} position={[s * 1.06, 2.72, 0.12]} rotation={[0, 0, -s * 0.52]}><Box p={[0, 0, 0]} s={[2.36, 0.05, d + 1.0]} c="#7d5c42" r={0.95} />{Array.from({length: 8}, (_, i) => <Box key={i} p={[-1.03 + i * 0.295, 0.035, 0]} s={[0.27, 0.03, d + 1.04]} c={i % 2 ? '#a0583a' : '#93503a'} r={0.95} />)}<Box p={[0, -0.02, d / 2 + 0.52]} s={[2.4, 0.17, 0.05]} c="#b59a78" /></group>)}
      {[-1, 1].flatMap((s) => Array.from({length: 9}, (_, i) => <Box key={`${s}${i}`} p={[-1.44 + i * 0.36, 2.2 + (1.1 - Math.abs(-1.44 + i * 0.36) * 0.57) / 2, s * (d / 2 - 0.03)]} s={[0.35, 1.1 - Math.abs(-1.44 + i * 0.36) * 0.57, 0.04]} c={i % 2 ? '#8a6544' : '#7d5a3b'} r={0.95} />))}
      <Seng w={w + 0.3} d={0.75} p={[0, 2.12, d / 2 + 0.38]} rot={[0.24, 0, 0]} c="#b0aca2" m={0.3} />
      <Lembar id="rak-kampung" w={w - 0.5} h={0.9} p={[0, 1.55, -d / 2 + 0.06]} e={lit ? 0.3 : 0.1} lukis={rak(2, 23, '#6b4a2c')} />
      <Saset id="kampung1" w={0.8} h={0.7} p={[-1.1, 1.72, d / 2 - 0.12]} seed={3} jajan /><Saset id="kampung2" w={0.55} h={0.6} p={[0.55, 1.78, d / 2 - 0.14]} seed={17} /><Saset id="kampung3" w={0.6} h={0.75} p={[1.22, 1.7, d / 2 - 0.1]} seed={44} jajan />
      <Blek p={[-1.32, 1.045, d / 2]} ry={0.2} /><Toples p={[-0.98, 1.045, d / 2 + 0.05]} c="#c98a45" /><Toples p={[-0.8, 1.045, d / 2 + 0.03]} c="#e3c27a" tutup="#2f9a4d" /><Baki p={[0.95, 1.045, d / 2 + 0.03]} isi={GORENG} n={18} c="#5a9a3f" />
      <Lembar id={`kampung|${nama}`} w={1.7} h={0.36} p={[0, 2.5, d / 2 + 0.6]} lukis={(g, W, H) => { g.fillStyle = '#6b4a2c'; g.fillRect(0, 0, W, H); g.strokeStyle = '#4a3019'; g.lineWidth = 3; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, i * H / 4); g.lineTo(W, i * H / 4 + 3); g.stroke(); } tulis(g, nama, W / 2, H / 2, H * 0.48, '#f6e7c4', {maks: W * 0.92}); }} />
      <Bangku p={[-2.05, 0, 0.75]} w={1.6} ry={Math.PI / 2} c="#9a7a55" /><Galon p={[1.9, 0, 0.9]} /><Bohlam p={[0, 1.95, 0.3]} lit={lit} />
    </group>
  );
};

// the Javanese push-cart: kettles on charcoal, parcels of rice, skewers, benches on three sides under a tarpaulin
export const Angkringan: React.FC<W> = ({nama = 'ANGKRINGAN', lit}) => (
  <group>
    <Box p={[0, 0.62, 0]} s={[2.1, 0.5, 0.84]} c={KAYU} r={0.6} />{Array.from({length: 6}, (_, i) => <Box key={i} p={[-0.87 + i * 0.348, 0.62, 0.425]} s={[0.3, 0.4, 0.012]} c="#94603a" />)}<Box p={[0, 0.89, 0]} s={[2.5, 0.05, 1.2]} c="#9a6538" r={0.5} />
    {[-1, 1].map((s) => <RodaJari key={s} x={0.5} z={s * 0.5} r={0.36} jarak={0} n={14} tebal={0.03} c={TUA} kayu />)}<Box p={[-0.85, 0.18, 0]} s={[0.07, 0.36, 0.6]} c={TUA} />{[-1, 1].map((s) => <Pipa key={s} a={[-1.05, 0.7, s * 0.34]} b={[-1.62, 0.78, s * 0.34]} r={0.025} c={TUA} m={0} />)}
    {[-1, 1].flatMap((x) => [-1, 1].map((z) => <Box key={`${x}${z}`} p={[x * 1.0, 1.5, z * 0.4]} s={[0.06, 1.22, 0.06]} c={TUA} />))}{[-1, 1].map((z) => <Box key={z} p={[0, 2.08, z * 0.4]} s={[2.1, 0.07, 0.05]} c={TUA} />)}
    <Terpal w={3.5} d={2.9} naik={0.42} p={[0, 2.12, 0]} warna={['#2a62b8', '#2f6cc6']} />{[-1, 1].flatMap((x) => [-1, 1].map((z) => <Pipa key={`${x}${z}`} a={[x * 1.72, 2.12, z * 1.42]} b={[x * 1.72, 0, z * 1.42]} r={0.02} c="#b08d52" m={0} />))}
    {/* the stove end: three kettles over glowing coals */}
    <Box p={[0.76, 0.97, 0]} s={[0.52, 0.14, 0.86]} c="#5a5e62" m={0.3} /><Box p={[0.76, 1.045, 0]} s={[0.44, 0.015, 0.78]} c="#ff6a1f" e="#ff4a10" ei={1.6} shadow={false} />{[-0.27, 0, 0.27].map((z, i) => <Ceret key={z} p={[0.76, 1.05, z]} ry={Math.PI + 0.3 * (i - 1)} c={i === 1 ? '#8f9598' : '#a8adaf'} />)}
    {/* rice in paper, skewers, fritters, glasses */}
    {Array.from({length: 14}, (_, i) => <mesh key={i} position={[-0.98 + (i % 5) * 0.105, 0.965 + Math.floor(i / 10) * 0.07, 0.08 + (Math.floor(i / 5) % 2) * 0.12]} rotation={[0, 0.78 + i, 0]} castShadow><coneGeometry args={[0.07, 0.1, 4]} /><Mat c={i % 3 ? '#c9a878' : '#dcd6c6'} r={0.95} /></mesh>)}
    <Baki p={[-0.22, 0.915, 0.36]} isi={GORENG} n={20} c="#d5478a" seed={4} /><Baki p={[0.2, 0.915, 0.36]} isi={['#7a4424', '#5b3018']} n={14} c={BIRU} seed={14} />{Array.from({length: 9}, (_, i) => <Pipa key={i} a={[0.08 + i * 0.03, 0.98, 0.3]} b={[0.08 + i * 0.03, 1.0, 0.52]} r={0.004} c="#e8d3a0" m={0} />)}
    <Baki p={[-0.55, 0.915, -0.3]} isi={['#e8e0c4', '#c9502a']} n={16} c="#2f9a4d" seed={24} /><Gelas p={[-0.62, 0.915, 0.46]} isi="#b9632c" /><Gelas p={[0.46, 0.915, 0.5]} isi="#c98a45" /><Toples p={[0.3, 0.915, -0.25]} c="#f3efe4" /><Saset id="angkring" w={0.7} h={0.42} p={[-0.6, 1.84, 0.41]} seed={52} />
    <Spanduk lit={lit} id="angkringan" w={2.0} h={0.5} p={[0, 2.2, 1.5]} dasar="#f2c21f" dasar2="#e9a51a" baris={[[nama, 0.56, '#7a1f1a'], ['NASI KUCING  •  WEDANG JAHE', 0.28, '#2a1a10']]} />
    <Bangku p={[0, 0, 0.98]} w={2.4} c="#9a6538" /><Bangku p={[-1.42, 0, 0]} w={1.2} ry={Math.PI / 2} c="#9a6538" /><Bohlam p={[0, 1.95, 0.1]} lit={lit} l={0.4} />
  </group>
);

// the night tent: poles, a striped tarpaulin, the painted cloth across the front, tables behind it, a wok at the side
const lele = (g: CanvasRenderingContext2D, x: number, y: number, s: number, c: string) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.moveTo(-1, 0); g.bezierCurveTo(-0.9, -0.42, -0.3, -0.34, 0.75, -0.08); g.lineTo(1.12, -0.3); g.lineTo(1.05, 0.02); g.lineTo(1.12, 0.32); g.lineTo(0.75, 0.1); g.bezierCurveTo(-0.3, 0.36, -0.9, 0.4, -1, 0); g.fill(); g.strokeStyle = c; g.lineWidth = 0.05; for (const k of [-0.35, -0.12, 0.14, 0.36]) { g.beginPath(); g.moveTo(-0.92, k * 0.3); g.quadraticCurveTo(-1.2, k * 0.6, -1.42, k * 1.3); g.stroke(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(-0.72, -0.1, 0.07, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(-0.73, -0.1, 0.035, 0, 7); g.fill(); g.restore(); };
const ayam = (g: CanvasRenderingContext2D, x: number, y: number, s: number, c: string) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0.05, 0.55, 0.38, -0.2, 0, 7); g.fill(); g.beginPath(); g.moveTo(-0.3, 0.02); g.lineTo(-0.62, -0.62); g.lineTo(-0.28, -0.6); g.lineTo(0.05, -0.2); g.fill(); g.beginPath(); g.arc(-0.48, -0.6, 0.19, 0, 7); g.fill(); g.beginPath(); g.moveTo(0.35, 0); g.quadraticCurveTo(0.6, -0.75, 0.95, -0.6); g.quadraticCurveTo(0.95, -0.1, 0.45, 0.25); g.fill(); g.fillStyle = '#d8262c'; for (const k of [-0.58, -0.47, -0.36]) { g.beginPath(); g.arc(k, -0.8, 0.075, 0, 7); g.fill(); } g.fillStyle = '#f2a81f'; g.beginPath(); g.moveTo(-0.65, -0.64); g.lineTo(-0.86, -0.56); g.lineTo(-0.64, -0.5); g.fill(); g.fillRect(-0.12, 0.38, 0.05, 0.32); g.fillRect(0.1, 0.38, 0.05, 0.32); g.fillStyle = '#111'; g.beginPath(); g.arc(-0.53, -0.63, 0.03, 0, 7); g.fill(); g.restore(); };
export const PecelLele: React.FC<W> = ({nama = 'PECEL LELE', lit}) => (
  <group>
    {[-2.2, 2.2].flatMap((x) => [-1.6, 1.6].map((z) => <Pipa key={`${x}${z}`} a={[x, 0, z]} b={[x, 2.25, z]} r={0.03} c="#b9bec0" m={0.5} />))}{[-1.6, 1.6].map((z) => <Pipa key={z} a={[-2.3, 2.25, z]} b={[2.3, 2.25, z]} r={0.025} c="#b9bec0" m={0.5} />)}<Pipa a={[-2.3, 2.82, 0]} b={[2.3, 2.82, 0]} r={0.025} c="#b9bec0" m={0.5} />{[-2.2, 2.2].flatMap((x) => [-1.6, 1.6].map((z) => <Pipa key={`r${x}${z}`} a={[x, 2.25, z]} b={[x, 2.82, 0]} r={0.022} c="#b9bec0" m={0.5} />))}
    <Terpal w={4.9} d={3.9} naik={0.72} p={[0, 2.14, 0]} warna={['#e8702a', '#2a6fc2']} />
    <Lembar id="tenda-belakang" w={4.4} h={1.9} p={[0, 1.3, -1.6]} lukis={(g, w, h) => { g.fillStyle = '#2a5fa8'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.07)'; for (let i = 0; i < 30; i += 2) g.fillRect(i * w / 30, 0, w / 30, h); }} />
    {/* the painted cloth */}
    <Spanduk lit={lit} id="pecel" w={3.5} h={1.15} p={[-0.45, 1.52, 1.68]} dasar="#fbf8ee" baris={[]} hias={(g, w, h) => {
      const l = g.createLinearGradient(0, 0, w, 0); ['#e2368a', '#e8702a', '#2f9a4d', '#2a6fc2'].forEach((c, i) => l.addColorStop(i / 3, c)); g.fillStyle = l; g.fillRect(0, 0, w, h * 0.06); g.fillRect(0, h * 0.94, w, h * 0.06);
      tulis(g, nama, w / 2, h * 0.24, h * 0.3, '#d8262c', {tepi: '#ffd23a', maks: w * 0.92}); tulis(g, 'AYAM  •  BEBEK  •  TAHU  •  TEMPE', w / 2, h * 0.87, h * 0.11, '#1f6b3a', {maks: w * 0.92});
      lele(g, w * 0.23, h * 0.6, h * 0.25, '#3a3f45'); ayam(g, w * 0.53, h * 0.61, h * 0.19, '#c9632a'); lele(g, w * 0.82, h * 0.6, h * 0.25, '#4a5560'); }} />
    <Meja p={[-0.6, 0, 0.15]} w={2.9} d={0.72} c="#3aa35d" kaki="#8a8f92" /><Bangku p={[-0.6, 0, 0.85]} w={2.7} /><Bangku p={[-0.6, 0, -0.55]} w={2.7} />
    <Baki p={[-1.4, 0.77, 0.15]} isi={['#4a2f1c', '#7a4424']} n={8} c="#e8702a" besar={0.06} /><Silinder p={[-0.95, 0.79, 0.2]} r={0.08} r2={0.13} l={0.035} c="#f6f6f1" /><Bola p={[-0.95, 0.81, 0.2]} s={[0.085, 0.045, 0.085]} c="#fdfcf6" /><Baki p={[-0.4, 0.77, 0.1]} isi={['#5a9a3f', '#79b84c']} n={12} c="#f6f6f1" seed={6} /><Silinder p={[0.0, 0.8, 0.12]} r={0.05} r2={0.07} l={0.07} c="#c3301f" /><Gelas p={[-0.15, 0.77, 0.32]} isi="#b9632c" /><Gelas p={[-1.75, 0.77, 0.3]} isi="#e8a23a" /><Termos p={[0.45, 0.77, 0.1]} c="#2a6fc2" />
    {/* the cook's corner, open to the street */}
    <Meja p={[1.72, 0, 1.15]} w={0.95} d={0.7} c="#c9ced0" kaki="#8a8f92" h={0.8} /><Silinder p={[1.55, 0.87, 1.15]} r={0.12} l={0.09} c="#3a3e44" m={0.4} /><Silinder p={[1.55, 0.925, 1.15]} r={0.1} l={0.012} c="#4aa3ff" /><mesh position={[1.55, 1.16, 1.15]} castShadow><sphereGeometry args={[0.24, 28, 12, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.4]} /><meshStandardMaterial color="#2a2d31" metalness={0.5} roughness={0.45} side={2} /></mesh><Silinder p={[1.55, 1.0, 1.15]} r={0.15} r2={0.17} l={0.02} c="#c98a2f" kasar={0.2} />{[0, 1, 2].map((i) => <Bola key={i} p={[1.48 + i * 0.07, 1.02, 1.1 + i * 0.05]} s={[0.085, 0.02, 0.025]} c="#5b3018" />)}
    <Baki p={[1.98, 0.82, 1.2]} w={0.34} d={0.4} isi={['#4a5560', '#5f6a74']} n={8} besar={0.065} seed={12} /><Gas p={[1.75, 0, 1.0]} /><Kursi p={[0.95, 0, 0.35]} c="#c9302b" /><Bohlam p={[0.2, 2.1, 0.3]} lit={lit} l={0.6} />{lit && <pointLight position={[1.6, 1.9, 1.3]} intensity={6} distance={6} decay={1.8} color="#ffe2b0" />}
  </group>
);

// the pavement kiosk: a red arch of shelves, crates for a counter, a stool and a patch of tarpaulin
export const Kios: React.FC<W> = ({nama = 'KIOS ANDAI', lit}) => {
  const R = 1.05;
  return (
    <group>
      <Box p={[0, 0.55, -0.2]} s={[2.1, 1.02, 0.85]} c="#dfe3e4" m={0.3} r={0.45} /><Lembar id="rak-kios" w={1.98} h={1.02} p={[0, 1.57, -0.52]} e={lit ? 0.6 : 0.22} tembus lukis={(g, w, h) => { g.beginPath(); g.arc(w / 2, h * 0.745, w * 0.5, 0, 7); g.rect(0, h * 0.745, w, h); g.clip(); rak(4, 77, '#7a2a22')(g, w, h); }} />
      {/* the arch: front rim, metal inner band, back */}
      {[[0.1, '#c0262c', 0.06], [-0.6, '#9a1f25', 0.05]].map(([z, c, t]) => <group key={z as number}><mesh position={[0, 1.32, z as number]} castShadow><torusGeometry args={[R, t as number, 10, 36, Math.PI]} /><Mat c={c as string} r={0.4} /></mesh>{[-1, 1].map((s) => <Box key={s} p={[s * R, 0.68, z as number]} s={[(t as number) * 2, 1.32, (t as number) * 2]} c={c as string} r={0.4} />)}</group>)}
      <mesh position={[0, 1.32, -0.25]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[R, R, 0.7, 40, 1, true, Math.PI / 2, Math.PI]} /><meshStandardMaterial color="#c9ced0" metalness={0.6} roughness={0.35} side={2} /></mesh><mesh position={[0, 1.32, -0.6]}><circleGeometry args={[R, 32, 0, Math.PI]} /><meshStandardMaterial color="#8f9698" metalness={0.4} side={2} /></mesh>
      <Box p={[0, 1.1, 0.28]} s={[2.3, 0.05, 0.5]} c="#eef1f2" r={0.4} /><Lembar id={`kios|${nama}`} w={1.5} h={0.32} p={[0, 2.22, 0.2]} e={lit ? 0.5 : 0.08} lukis={(g, w, h) => { g.fillStyle = '#c0262c'; g.fillRect(0, 0, w, h); tulis(g, nama, w / 2, h / 2, h * 0.6, '#ffffff', {maks: w * 0.92}); }} />
      <Seng w={2.7} d={0.95} p={[0, 2.42, 0.32]} rot={[0.14, 0, 0]} c="#d9dcdc" />
      <Saset id="kios" w={0.4} h={0.5} p={[-0.6, 1.62, 0.02]} seed={9} jajan /><Saset id="kios2" w={0.36} h={0.5} p={[0.62, 1.62, 0.02]} seed={29} /><Toples p={[-0.85, 1.125, 0.35]} c="#e8702a" /><Toples p={[-0.68, 1.125, 0.33]} c="#d5478a" tutup={BIRU} /><Toples p={[-0.51, 1.125, 0.35]} c="#e3c27a" tutup="#2f9a4d" /><Baki p={[0.7, 1.125, 0.3]} isi={['#e8c93a', '#d9a13a']} n={12} c={BIRU} w={0.4} />
      {[0, 1, 2].flatMap((x) => [0, 1, 2].slice(0, 3 - (x === 1 ? 1 : 0)).map((y) => <Krat key={`${x}${y}`} p={[-0.62 + x * 0.62, y * 0.27, 0.42]} c={['#c9302b', '#2a6fc2', '#e8b41f'][(x + y) % 3]} isi={x === 1 && y === 1} />))}
      <Kursi p={[-1.55, 0, 0.55]} /><Kursi p={[1.5, 0, 0.7]} c="#c9302b" /><Bohlam p={[0, 2.12, -0.05]} lit={lit} l={0.1} />
    </group>
  );
};
