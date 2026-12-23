import {Box, Mat, V3, rand} from '../core';
import {TOP, Path} from '../../mekanisme/dunia';
import {Ac, Badan, Bogi, Kolong, Kopler, Kuas, Lampu, Livery, Pagar, Panto, Polos, REL_Z, RODA, Sec, Sekop, Sorot, Tabung, Tangga} from './badan';

// The trains that run in Indonesia, modelled from photographs (sources and what each is: README.md here).
// A unit is centred on x = 0 with its nose towards +x and y = 0 at the rail top. No operator logos: the channel
// names no company, so a unit carries its class number instead.

type U = {spin: number; frame: number; lit: boolean};
const HITAM = '#17191c', ABU = '#8f959b', BAJA = '#b9bec3', PUTIH = '#eceeee', MERAH = '#d0202b', BIRU = '#1f2f63', JINGGA = '#ef7f22';
const kolong = (L: number) => <Box p={[0, 1.02, 0]} s={[L, 0.18, 2.66]} c="#26292d" m={0.3} />;
const pelat = (k: Kuas, s: string, x: number, y: number, w = 1.15) => { k.kotak(x - w / 2, y - 0.13, w, 0.26, '#111', 0.03); k.garis(x - w / 2, y - 0.13, w, 0.26, '#ddd', 0.02, 0.03); k.teks(s, x, y, s.length > 9 ? 0.105 : 0.13, '#fff'); };
// louvres and panel doors along a locomotive's hood
const kisi = (k: Kuas, x: number, y: number, w: number, h: number, c = 'rgba(20,22,25,0.55)') => { for (let i = 0; i < h / 0.09; i++) k.kotak(x, y + i * 0.09, w, 0.045, c); };
const panel = (k: Kuas, a: number, b: number, y0: number, y1: number, n: number) => { for (let i = 0; i <= n; i++) k.kotak(a + ((b - a) * i) / n, y0, 0.018, y1 - y0, 'rgba(0,0,0,0.28)'); };
// the row of small MU lamps between a GE cab's headlights
const lampuGE = (x: number, y: number) => (
  <>
    <Box p={[x - 0.02, y, 0]} s={[0.1, 0.26, 2.5]} c={HITAM} />
    {[-1.05, 1.05].map((z) => <Lampu key={z} p={[x + 0.06, y, z]} r={0.12} />)}
    {[-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].map((z, i) => <Lampu key={z} p={[x + 0.05, y, z]} r={0.065} c={['#d23a2a', '#2fae5a', '#f3f0e0', '#f3f0e0', '#2fae5a', '#d23a2a'][i]} ei={0.35} bingkai="#777" />)}
  </>
);
const lampuAtap = (x: number, y: number, piring = true) => (
  <>
    <Box p={[x - 0.22, y, 0]} s={[0.4, 0.3, 0.74]} c="#6c7178" />
    {[-0.17, 0.17].map((z) => <Lampu key={z} p={[x, y, z]} r={0.13} ei={3} />)}
    {piring && [-0.78, 0.78].map((z) => <Tabung key={z} p={[x - 0.1, y, z]} r={0.19} l={0.07} c="#dfe2e4" sumbu="x" m={0.1} />)}
  </>
);
const locoC = (spin: number, j: number) => <><Bogi x={j} spin={spin} n={3} /><Bogi x={-j} spin={spin} n={3} /></>;
const tangki = <Box p={[0, 0.62, 0]} s={[3.0, 0.66, 2.3]} c="#34373c" m={0.3} />;

// ------------------------------------------------------------------ locomotives
// The raked GE cab of the CC203 and CC206: a low face, two big windscreens leaning back, then the roof.
const kabinGE = (rebah: number, dalam: number, hw = 1.36, atap = 3.66): Sec[] => [
  {x: 0, hw: hw - 0.12, y0: 1.08, y1: 2.32, rz: 0.1, ry: 0.06}, {x: -0.12, hw: hw - 0.02, y0: 1.08, y1: 2.42, rz: 0.12, ry: 0.08},
  {x: -0.12 - rebah, hw, y0: 1.08, y1: atap - 0.24, rz: 0.42, ry: 0.4, t: 0.06}, {x: -0.45 - rebah, hw, y0: 1.08, y1: atap, rz: 0.46, ry: 0.42, t: 0.06},
  {x: -dalam, hw, y0: 1.08, y1: atap, rz: 0.46, ry: 0.42, t: 0.06}];
const kacaGE = (k: Kuas) => { for (const x of [-1.13, 0.09]) { k.kaca(x, 2.52, 1.04, 0.74, 0.14); k.garis(x, 2.52, 1.04, 0.74, '#111', 0.05, 0.14); k.garis(x + 0.5, 2.56, 0.01, 0.42, '#111', 0.03); } };
const pintuHidung = (k: Kuas) => { k.garis(-0.75, 1.4, 0.7, 0.72, 'rgba(0,0,0,0.35)', 0.02); k.garis(0.05, 1.4, 0.7, 0.72, 'rgba(0,0,0,0.35)', 0.02); };

const CC206: React.FC<U & {rnb?: boolean}> = ({spin, lit, rnb}) => {
  const v = rnb ? 'rnb' : 'std', dasar = rnb ? '#e2401f' : PUTIH, L = 15.85;
  const strip = (k: Kuas) => { if (rnb) k.pita(1.3, 1.6, '#f1f1ef'); };
  const kabin: Livery = {
    samping: (k) => { k.rata(dasar); strip(k); k.pita(3.42, 5, '#7d8288'); k.kaca(-1.75, 2.45, 1.0, 0.75); k.garis(-1.75, 2.45, 1.0, 0.75, '#333', 0.05, 0.06); k.kotak(-1.26, 2.45, 0.04, 0.75, '#333'); pelat(k, 'CC 206 13 17', -1.2, 2.2, 1.0); if (rnb) return; k.bidang([[-1.6, 1.45], [-0.75, 1.92], [-0.7, 1.8]], JINGGA); k.bidang([[-1.55, 1.35], [-0.72, 1.74], [-0.68, 1.62]], BIRU); },
    depan: (k) => { k.rata(dasar); strip(k); k.pita(3.44, 5, '#7d8288'); kacaGE(k); pintuHidung(k); if (rnb) { k.teks('CC 206', 0, 1.95, 0.3, '#fff'); return; } k.teks('CC 206', 0, 1.95, 0.3, BIRU); k.bidang([[-0.6, 1.52], [0.62, 1.74], [0.55, 1.62]], JINGGA); },
    belakang: (k) => k.rata(dasar)};
  const kap: Livery = {
    samping: (k) => {
      k.rata(rnb ? BIRU : '#e6e8e8'); if (rnb) k.pita(1.3, 1.6, '#f1f1ef'); else k.pita(1.1, 2.12, '#ee8f1c');
      k.pita(3.22, 5, '#83888e'); panel(k, -4.6, 4.7, 1.1, 3.2, 15);
      kisi(k, 3.3, 2.3, 0.9, 0.8); kisi(k, 0.7, 1.6, 0.42, 1.3); kisi(k, 1.4, 1.6, 0.42, 1.3); kisi(k, -1.6, 2.4, 0.5, 0.6);
      k.kotak(-4.5, 1.35, 1.7, 1.75, 'rgba(15,17,20,0.75)', 0.04); kisi(k, -4.4, 1.45, 1.5, 1.55, 'rgba(150,155,160,0.35)');
    }, depan: (k) => k.rata('#50555b')};
  return (
    <group>
      {kolong(L - 0.6)}{tangki}{locoC(spin, 4.75)}
      <Badan id={`cc206kap-${v}`} secs={[{x: 4.95, hw: 1.14, y0: 1.08, y1: 3.45, rz: 0.4, ry: 0.32}, {x: -4.95, hw: 1.14, y0: 1.08, y1: 3.45, rz: 0.4, ry: 0.32}]} cat={kap} />
      {[3.6, 2.2, -0.2, -3.4].map((x, i) => <Box key={x} p={[x, 3.52, 0]} s={[i === 3 ? 1.9 : 1.0, 0.16, 1.3]} c="#666b72" />)}
      <Tabung p={[1.1, 3.55, 0]} r={0.2} l={0.24} c="#222" sumbu="y" />
      {[0, Math.PI].map((ry) => (
        <group key={ry} rotation={[0, ry, 0]}>
          <group position={[L / 2 - 0.12, 0, 0]}>
            <Badan id={`cc206kabin-${v}`} secs={kabinGE(0.55, 2.85)} cat={kabin} lit={lit} />
            {lampuGE(0.02, 1.2)}{lampuAtap(-0.72, 3.72)}
            <Sekop x={-0.02} c="#a81c25" />
          </group>
          <Kopler x={L / 2} />
          {[-1, 1].map((s) => <group key={s}><Pagar x0={2.6} x1={4.9} z={s * 1.3} /><Tangga x={4.9} z={s * 1.32} /></group>)}
        </group>
      ))}
      <Sorot x={L / 2} y={3.4} lit={lit} />
    </group>
  );
};

const CC203: React.FC<U> = ({spin, lit}) => {
  const L = 14.13, garis = (k: Kuas) => { k.pita(1.28, 1.4, '#24488f'); k.pita(1.52, 1.76, '#24488f'); };
  return (
    <group>
      {kolong(L - 0.4)}{tangki}{locoC(spin, 4.1)}
      <group position={[L / 2 - 0.1, 0, 0]}>
        <Badan id="cc203kabin" secs={kabinGE(0.95, 3.5, 1.32, 3.64)} lit={lit} cat={{
          samping: (k) => { k.rata(PUTIH); garis(k); k.pita(3.45, 5, '#dfe1e1'); k.bidang([[-1.25, 2.45], [-1.55, 3.18], [-2.6, 3.18], [-2.6, 2.45]], '#18222d'); k.kotak(-1.95, 2.45, 0.05, 0.75, '#ddd'); pelat(k, 'CC 203 02 03', -1.75, 2.18); },
          depan: (k) => { k.rata(PUTIH); garis(k); kacaGE(k); pintuHidung(k); }, belakang: (k) => k.rata(PUTIH)}} />
        {lampuGE(0.02, 1.2)}{lampuAtap(-1.25, 3.74)}<Sekop x={-0.02} c="#b01d27" />
      </group>
      <Badan id="cc203kap" secs={[{x: 3.55, hw: 1.0, y0: 1.08, y1: 3.4, rz: 0.36, ry: 0.28}, {x: -6.5, hw: 1.0, y0: 1.08, y1: 3.4, rz: 0.36, ry: 0.28}]} cat={{
        samping: (k) => { k.rata(PUTIH); k.pita(1.2, 1.42, '#24488f'); k.pita(1.6, 2.3, '#24488f'); k.pita(1.86, 2.02, PUTIH); k.pita(3.2, 5, '#d5d8d9'); panel(k, -6.2, 3.3, 1.1, 3.15, 15); kisi(k, 2.4, 2.35, 0.8, 0.75); kisi(k, 0.2, 1.4, 0.45, 1.5); kisi(k, -5.9, 1.5, 1.5, 1.5, 'rgba(20,22,25,0.6)'); },
        depan: (k) => { k.rata(PUTIH); garis(k); }}} />
      {[2.4, 0.2, -4.9].map((x) => <Box key={x} p={[x, 3.46, 0]} s={[1.3, 0.16, 1.2]} c="#8a8f95" />)}
      <group rotation={[0, Math.PI, 0]}><group position={[L / 2 - 0.2, 0, 0]}><Sekop x={0} c="#b01d27" /></group><Lampu p={[6.55, 3.1, 0.17]} /><Lampu p={[6.55, 3.1, -0.17]} /><Kopler x={L / 2} /></group>
      {[-1, 1].map((s) => <group key={s}><Pagar x0={-6.8} x1={3.3} z={s * 1.26} /><Tangga x={3.2} z={s * 1.3} /><Tangga x={-6.6} z={s * 1.3} /></group>)}
      <Kopler x={L / 2} /><Sorot x={L / 2} y={3.6} lit={lit} />
    </group>
  );
};

const CC201: React.FC<U> = ({spin, lit}) => {
  const L = 14.13, m = '#c9252b', strip = (k: Kuas) => k.pita(1.45, 1.72, '#f0f0ee');
  return (
    <group>
      {kolong(L - 0.3)}{tangki}{locoC(spin, 4.1)}
      {/* the short high nose, then the cab whose windscreens look past it on both sides */}
      <Badan id="cc201hidung" secs={[{x: 6.55, hw: 0.86, y0: 1.08, y1: 3.12, rz: 0.24, ry: 0.2}, {x: 6.3, hw: 0.98, y0: 1.08, y1: 3.26, rz: 0.26, ry: 0.22}, {x: 5.0, hw: 0.98, y0: 1.08, y1: 3.3, rz: 0.26, ry: 0.22}]} cat={{
        samping: (k) => { k.rata(m); strip(k); }, depan: (k) => { k.rata(m); k.teks('CC 201', 0, 2.75, 0.32, '#fff'); k.kotak(-0.32, 1.72, 0.64, 0.4, '#8f1a20', 0.04); }}} />
      <Badan id="cc201kabin" lit={lit} secs={[{x: 5.25, hw: 1.32, y0: 1.08, y1: 3.55, rz: 0.42, ry: 0.4, t: 0.03}, {x: 5.05, hw: 1.34, y0: 1.08, y1: 3.64, rz: 0.46, ry: 0.42, t: 0.03}, {x: 3.1, hw: 1.34, y0: 1.08, y1: 3.64, rz: 0.46, ry: 0.42, t: 0.03}]} cat={{
        samping: (k) => { k.rata(m); strip(k); k.pita(3.42, 5, '#8e2227'); k.kaca(3.95, 2.35, 0.9, 0.78); k.kotak(4.38, 2.35, 0.04, 0.78, '#c9252b'); k.garis(3.2, 1.15, 0.6, 2.05, '#7d161c', 0.03); k.kaca(3.3, 2.4, 0.4, 0.65); pelat(k, 'CC 201 83 46', 4.4, 2.08); },
        depan: (k) => { k.rata(m); for (const x of [-1.24, 0.86]) k.kaca(x, 2.4, 0.38, 0.72); for (const x of [-0.8, 0.12]) k.kaca(x, 3.3, 0.68, 0.18, 0.04); }}} />
      <Box p={[5.3, 3.5, 0]} s={[0.12, 0.3, 0.72]} c="#5a5f66" />{[-0.17, 0.17].map((z) => <Lampu key={z} p={[5.42, 3.5, z]} r={0.13} ei={3} />)}
      <Badan id="cc201kap" secs={[{x: 3.12, hw: 0.98, y0: 1.08, y1: 3.36, rz: 0.32, ry: 0.26}, {x: -6.55, hw: 0.98, y0: 1.08, y1: 3.36, rz: 0.32, ry: 0.26}]} cat={{
        samping: (k) => { k.rata('#26386f'); strip(k); k.pita(-1, 5, m, -9, -5.3); k.pita(1.45, 1.72, '#f0f0ee', -9, -5.3); k.pita(3.18, 5, '#6d7278'); panel(k, -5.2, 2.9, 1.1, 3.15, 14); kisi(k, 1.9, 2.3, 0.85, 0.8); kisi(k, -6.3, 1.9, 1.0, 1.1); kisi(k, 0.1, 1.9, 0.45, 1.1); },
        depan: (k) => { k.rata(m); strip(k); }}} />
      {[1.9, -0.4, -5.2].map((x) => <Box key={x} p={[x, 3.42, 0]} s={[1.2, 0.16, 1.1]} c="#63686e" />)}
      {[0, Math.PI].map((ry) => (
        <group key={ry} rotation={[0, ry, 0]}>
          <group position={[L / 2 - 0.18, 0, 0]}>{lampuGE(0.04, 1.2)}<Sekop x={0} c={m} />{[-1.15, -0.75, 0.75, 1.15].map((z) => <Tabung key={z} p={[0, 1.75, z]} r={0.022} l={1.1} c="#e4e6e8" sumbu="y" n={8} />)}</group>
          <Kopler x={L / 2} />
        </group>
      ))}
      {[-1, 1].map((s) => <group key={s}><Pagar x0={-6.8} x1={2.9} z={s * 1.27} /><Tangga x={6.6} z={s * 1.25} /><Tangga x={-6.6} z={s * 1.25} /></group>)}
      <Sorot x={L / 2} y={3.5} lit={lit} />
    </group>
  );
};

const CC205: React.FC<U> = ({spin, lit}) => {
  const L = 17.68, m = '#e4431d', strip = (k: Kuas) => k.pita(1.5, 1.78, '#f1f1ef');
  return (
    <group>
      {kolong(L - 0.3)}<Box p={[0, 0.62, 0]} s={[4.0, 0.7, 2.4]} c="#34373c" m={0.3} />{locoC(spin, 5.6)}
      {/* a three-sided face: the corners are cut back and carry their own windows */}
      <Badan id="cc205kabin" lit={lit} secs={[{x: 8.6, hw: 0.86, y0: 1.08, y1: 3.36, rz: 0.2, ry: 0.12}, {x: 8.1, hw: 1.38, y0: 1.08, y1: 3.42, rz: 0.55, ry: 0.4}, {x: 7.9, hw: 1.38, y0: 1.08, y1: 3.72, rz: 0.6, ry: 0.42}, {x: 5.6, hw: 1.38, y0: 1.08, y1: 3.72, rz: 0.6, ry: 0.42}]} cat={{
        samping: (k) => { k.rata(m); strip(k); k.pita(3.4, 5, '#c23a1a'); k.kaca(6.5, 2.35, 1.0, 0.75); k.kotak(6.98, 2.35, 0.05, 0.75, '#ddd'); k.garis(5.75, 1.15, 0.6, 2.1, '#8d2a12', 0.03); pelat(k, 'CC 205 21 19', 7.0, 2.08); },
        depan: (k) => { k.rata(m); k.pita(1.5, 1.78, '#f1f1ef', -2, -0.88); k.pita(1.5, 1.78, '#f1f1ef', 0.88, 2); for (const x of [-0.78, 0.1]) { k.kaca(x, 2.6, 0.68, 0.55, 0.12); k.garis(x, 2.6, 0.68, 0.55, '#111', 0.05, 0.12); } for (const x of [-1.3, 1.0]) k.kaca(x, 2.45, 0.3, 0.75, 0.08); k.teks('CC 205', 0, 2.2, 0.32, '#fff'); k.garis(-0.7, 1.15, 1.4, 1.35, 'rgba(0,0,0,0.25)', 0.02, 0.05); }}} />
      <Badan id="cc205kap" secs={[{x: 5.62, hw: 1.08, y0: 1.08, y1: 3.56, rz: 0.42, ry: 0.34}, {x: -8.4, hw: 1.08, y0: 1.08, y1: 3.56, rz: 0.42, ry: 0.34}]} cat={{
        samping: (k) => { k.rata('#22366e'); k.pita(-1, 5, m, -9, -5.2); strip(k); k.pita(3.3, 5, '#747a80'); panel(k, -5, 5.4, 1.1, 3.25, 16); for (let i = 0; i < 12; i++) k.kotak(-4.6 + i * 0.8, 2.85, 0.28, 0.16, '#10151f', 0.02); kisi(k, -7.9, 2.0, 2.3, 1.2); kisi(k, 4.0, 2.2, 1.0, 0.9); },
        depan: (k) => { k.rata(m); strip(k); }}} />
      {[-6.6, -4.6].map((x) => <Ac key={x} x={x} y={3.54} l={1.7} w={1.6} h={0.18} c="#7c8187" />)}{[2.8, 0.6].map((x) => <Box key={x} p={[x, 3.62, 0]} s={[1.5, 0.18, 1.2]} c="#696e74" />)}
      <Box p={[8.05, 3.5, 0]} s={[0.4, 0.34, 0.74]} c={m} />{[-0.17, 0.17].map((z) => <Lampu key={z} p={[8.28, 3.5, z]} r={0.13} ei={3} />)}
      {[0, Math.PI].map((ry) => (
        <group key={ry} rotation={[0, ry, 0]}><group position={[L / 2 - 0.16, 0, 0]}>{lampuGE(0.04, 1.22)}<Sekop x={0} c={m} /></group><Kopler x={L / 2} /></group>
      ))}
      {[-1, 1].map((s) => <group key={s}><Pagar x0={-8.4} x1={5.4} z={s * 1.32} /><Tangga x={5.3} z={s * 1.32} /><Tangga x={-8.2} z={s * 1.32} /></group>)}
      <Sorot x={L / 2} y={3.5} lit={lit} />
    </group>
  );
};

// B51 12, Hanomag 1902, a 4-4-0 with a tender (Ambarawa)
const B51: React.FC<U> = ({spin, frame, lit}) => {
  const k = '#33383f', besar = 0.75, s = spin * RODA;  // s: metres rolled
  const jari = (x: number, r: number, z: number, isi = 12) => (
    <group key={`${x}${z}`} position={[x, r, z]} rotation={[0, 0, -s / r]}>
      <mesh castShadow><torusGeometry args={[r - 0.05, 0.06, 8, 28]} /><Mat c="#30343a" m={0.6} /></mesh>
      <Tabung p={[0, 0, 0]} r={r * 0.2} l={0.16} c="#30343a" />
      {Array.from({length: isi / 2}, (_, i) => <Box key={i} p={[0, 0, 0]} s={[r * 1.9, 0.05, 0.05]} c="#30343a" rot={[0, 0, (i * Math.PI * 2) / isi]} />)}
    </group>
  );
  const a = -s / besar, ex = Math.cos(a) * 0.28, ey = Math.sin(a) * 0.28;  // the coupling rod's crank
  return (
    <group>
      {[-1, 1].map((z) => (
        <group key={z}>
          {[5.6, 3.9].map((x) => jari(x, 0.42, z * REL_Z, 10))}{[1.9, -0.3].map((x) => jari(x, besar, z * REL_Z, 14))}{[-4.2, -5.6, -7.0].map((x) => jari(x, 0.46, z * REL_Z, 10))}
          <Box p={[0.8 + ex, besar + ey, z * 0.92]} s={[2.4, 0.11, 0.06]} c="#a9aeb4" m={0.7} />
          <Box p={[(4.0 + 1.9 + ex) / 2 + 0.2, besar + ey * 0.5, z * 1.0]} s={[2.5, 0.09, 0.05]} c="#a9aeb4" m={0.7} rot={[0, 0, -ey * 0.22]} />
          <Tabung p={[4.7, 0.98, z * 1.05]} r={0.36} l={1.15} c={k} sumbu="x" /><Box p={[4.7, 1.5, z * 1.0]} s={[1.0, 0.5, 0.5]} c={k} />
          <Box p={[1.1, 1.62, z * 1.02]} s={[6.6, 0.07, 0.62]} c="#25282d" />
          <mesh position={[1.9, 1.2, z * 0.98]}><torusGeometry args={[0.86, 0.05, 6, 20, Math.PI]} /><Mat c={k} /></mesh>
        </group>
      ))}
      <Box p={[1.65, 1.0, 0]} s={[10.3, 0.3, 1.0]} c={k} />
      <Tabung p={[2.5, 2.35, 0]} r={0.66} l={5.8} c={k} sumbu="x" m={0.5} n={32} /><Tabung p={[5.55, 2.35, 0]} r={0.71} l={0.95} c="#2a2e34" sumbu="x" n={32} />
      {[0.4, 2.0, 3.6].map((x) => <Tabung key={x} p={[x, 2.35, 0]} r={0.675} l={0.06} c="#3b3f45" sumbu="x" n={32} />)}
      <Tabung p={[6.05, 2.35, 0]} r={0.6} l={0.06} c="#24272b" sumbu="x" n={32} /><Box p={[6.1, 2.62, 0]} s={[0.04, 0.24, 0.72]} c="#c8452a" />
      <mesh position={[6.12, 2.2, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.15, 0.025, 8, 20]} /><Mat c="#d23a2a" /></mesh>
      <Tabung p={[5.45, 3.4, 0]} r={0.27} r2={0.22} l={1.0} c={k} sumbu="y" /><Tabung p={[5.45, 3.95, 0]} r={0.24} r2={0.38} l={0.26} c="#6d4a2c" sumbu="y" />
      <Tabung p={[2.4, 3.2, 0]} r={0.34} l={0.62} c="#a98a4a" sumbu="y" m={0.6} /><mesh position={[2.4, 3.51, 0]} scale={[1, 0.55, 1]}><sphereGeometry args={[0.34, 20, 12]} /><Mat c="#a98a4a" m={0.6} /></mesh>
      {[-0.3, 0.3].map((z) => <group key={z}><Tabung p={[6.0, 3.18, z]} r={0.21} l={0.24} c="#16181b" sumbu="x" /><Lampu p={[6.14, 3.18, z]} r={0.15} ei={lit ? 3 : 1.2} bingkai="#c9a227" /></group>)}
      <Box p={[-1.6, 2.2, 0]} s={[2.0, 1.3, 2.5]} c={k} />{[-0.68, -2.5].map((x) => [-1.18, 1.18].map((z) => <Box key={`${x}${z}`} p={[x, 3.15, z]} s={[0.16, 0.9, 0.1]} c={k} />))}
      <Box p={[-0.66, 3.1, 0]} s={[0.06, 0.8, 1.2]} c="#111" /><Box p={[-1.6, 2.4, 1.26]} s={[0.7, 0.2, 0.02]} c="#c8452a" /><Box p={[-1.6, 2.4, -1.26]} s={[0.7, 0.2, 0.02]} c="#c8452a" />
      <Polos secs={[{x: -0.35, hw: 1.38, y0: 3.55, y1: 3.8, rz: 0.9, ry: 0.2}, {x: -2.85, hw: 1.38, y0: 3.55, y1: 3.8, rz: 0.9, ry: 0.2}]} c="#24272b" />
      {/* tender */}
      <Box p={[-5.55, 1.05, 0]} s={[4.7, 0.24, 2.2]} c={k} /><Box p={[-5.55, 1.85, 0]} s={[4.5, 1.4, 2.4]} c={k} /><Box p={[-5.4, 2.6, 0]} s={[3.9, 0.3, 1.9]} c="#0c0d0f" r={0.95} />
      {[2.7, 2.88, 3.06].map((y) => [-1.18, 1.18].map((z) => <Box key={`${y}${z}`} p={[-5.55, y, z]} s={[4.5, 0.06, 0.05]} c="#2c3036" />))}
      {/* red buffer beam and cowcatcher */}
      <Box p={[6.75, 1.08, 0]} s={[0.2, 0.42, 2.3]} c={MERAH} />{Array.from({length: 11}, (_, i) => <Box key={i} p={[7.0, 0.55, (i - 5) * 0.2]} s={[0.06, 0.75, 0.06]} c={MERAH} rot={[0, 0, 0.5]} />)}<Box p={[7.2, 0.25, 0]} s={[0.1, 0.08, 2.1]} c={MERAH} />
      {Array.from({length: 9}, (_, i) => {
        const u = (frame * 0.025 + i / 9) % 1;
        return <mesh key={i} position={[5.45 - u * 9, 4.2 + u * 4.5, Math.sin(i * 2.1) * u * 0.8]}><sphereGeometry args={[0.28 + u * 1.5, 12, 10]} /><meshStandardMaterial color="#5a5d61" transparent opacity={0.6 * (1 - u)} depthWrite={false} /></mesh>;
      })}
      <Sorot x={7} y={3} lit={lit} />
    </group>
  );
};

// ------------------------------------------------------------------ multiple units
type Emu = {
  L: number; hw: number; y0: number; atap: number; muka: Sec[];  // muka: the nose, x measured back from the front (0)
  pintu: number[]; pw: number;                                   // door centres on a middle car, width of a double door
  warna: (k: Kuas, kabin: boolean) => void; pintuC?: string; kacaC?: string; depan: (k: Kuas) => void; ambang?: number; jy?: [number, number];
  rodaX: number; sekop?: string; ac: [number, number][]; acH?: number; panto?: number; m?: number; lampu: (x: number) => React.ReactNode; bagian?: Partial<Sec>; roofC?: string; jendelaPenuh?: boolean;
};
const sisiEmu = (e: Emu, kabin: boolean): ((k: Kuas) => void) => (k) => {
  const [w0, w1] = e.jy ?? [2.0, 2.95], lt = e.ambang ?? 1.12, ds = kabin ? e.pintu.map((d) => (d === Math.max(...e.pintu) ? d - 0.9 : d)) : e.pintu;
  e.warna(k, kabin);
  if (e.jendelaPenuh) k.pita(w0 - 0.12, w1 + 0.12, '#1b2128', -e.L / 2 + 0.1, kabin ? e.L / 2 - 2.6 : e.L / 2 - 0.1);
  const urut = [...ds].sort((a, b) => a - b), ujung = [-e.L / 2 + 0.35, ...urut.flatMap((d) => [d - e.pw / 2 - 0.18, d + e.pw / 2 + 0.18]), (kabin ? e.L / 2 - 2.9 : e.L / 2 - 0.35)];
  for (let i = 0; i < ujung.length; i += 2) {
    const [a, b] = [ujung[i], ujung[i + 1]];
    if (b - a < 0.5) continue;
    const n = Math.max(1, Math.round((b - a) / 1.5)), w = (b - a) / n;
    for (let j = 0; j < n; j++) k.kaca(a + j * w + 0.05, w0, w - 0.1, w1 - w0);
  }
  for (const d of ds) {
    if (e.pintuC) k.kotak(d - e.pw / 2, lt, e.pw, w1 + 0.12 - lt, e.pintuC, 0.04);
    k.garis(d - e.pw / 2, lt, e.pw, w1 + 0.12 - lt, 'rgba(20,22,25,0.6)', 0.04, 0.04); k.kotak(d - 0.012, lt, 0.024, w1 + 0.12 - lt, 'rgba(20,22,25,0.7)');
    for (const s of [-1, 1]) k.kaca(d + (s * e.pw) / 4 - e.pw * 0.17, w0 - 0.15, e.pw * 0.34, w1 - w0 + 0.1, 0.07);
  }
  if (kabin) { const x = e.L / 2 - 2.15; k.garis(x - 0.35, lt, 0.7, w1 + 0.1 - lt, 'rgba(20,22,25,0.5)', 0.03, 0.04); k.kaca(x - 0.24, w0, 0.48, w1 - w0, 0.06); }
};
const emu = (id: string, e: Emu, peran: 'ujung' | 'tengah', i: number) => ({spin, lit}: U) => {
  const h = e.L / 2, sec: Sec = {x: 0, hw: e.hw, y0: e.y0, y1: e.atap, rz: 0.5, ry: 0.42, ...e.bagian};
  const secs = peran === 'ujung' ? [...e.muka.map((s) => ({...s, x: h + s.x})), {...sec, x: -h}] : [{...sec, x: h}, {...sec, x: -h}];
  return (
    <group>
      <Badan id={`${id}-${peran}`} secs={secs} lit={lit} m={e.m ?? 0.3} cat={{samping: sisiEmu(e, peran === 'ujung'), depan: peran === 'ujung' ? e.depan : (k) => k.rata(ABU), belakang: (k) => k.rata('#6f757b')}} />
      <Box p={[0, e.y0 - 0.06, 0]} s={[e.L - (peran === 'ujung' ? 2.4 : 0.5), 0.14, e.hw * 2 - 0.25]} c="#2b2e33" />
      <Kolong isi={[[-h * 0.22, h * 0.3], [h * 0.2, h * 0.36]]} w={e.hw * 2 - 0.5} />
      <Bogi x={h - e.rodaX} spin={spin} /><Bogi x={-h + e.rodaX} spin={spin} />
      {e.ac.map(([x, l]) => <Ac key={x} x={x} y={e.atap - 0.03} l={l} h={e.acH} c={e.roofC} />)}
      {e.panto && peran === 'tengah' && i % 3 === 1 && <Panto x={-h * 0.62} y={e.atap} />}
      {peran === 'ujung' && <>{e.lampu(h)}<Kopler x={h - 0.12} />{e.sekop && <Sekop x={h - 0.25} c={e.sekop} hw={e.hw - 0.12} y1={0.78} />}{e.sekop && <Box p={[h - 0.75, 0.82, 0]} s={[1.0, 0.36, 2.1]} c="#1f2226" />}<Sorot x={h} y={2} lit={lit} /></>}
    </group>
  );
};
const berkas = (k: Kuas, y0: number, y1: number) => { for (let y = y0; y < y1; y += 0.11) k.pita(y, y + 0.02, 'rgba(60,66,72,0.16)'); };  // corrugated stainless steel
const PINTU4 = [-7.35, -2.45, 2.45, 7.35];

const EMU: Record<string, Emu> = {
  jr205: {
    L: 20, hw: 1.4, y0: 0.98, atap: 3.66, pintu: PINTU4, pw: 1.3, rodaX: 3.1, sekop: '#d8222c', ac: [[0, 4.6]], acH: 0.36, panto: 1,
    muka: [{x: 0, hw: 1.34, y0: 0.98, y1: 3.45, rz: 0.4, ry: 0.32}, {x: -0.1, hw: 1.4, y0: 0.98, y1: 3.62, rz: 0.48, ry: 0.4}, {x: -0.25, hw: 1.4, y0: 0.98, y1: 3.66, rz: 0.5, ry: 0.42}],
    warna: (k) => { k.rata('#b4b8bb'); berkas(k, 1.0, 1.9); k.pita(3.3, 5, '#8a9096'); k.pita(3.1, 3.2, '#cf2630'); k.pita(1.62, 1.72, '#f2f2f0'); k.pita(1.72, 1.9, '#cf2630'); },
    pintuC: '#c4c8ca', jy: [2.08, 2.92],
    depan: (k) => { k.rata('#8e9398'); k.kotak(-1.22, 1.98, 2.44, 1.42, '#15181c', 0.14); k.kaca(-1.12, 2.3, 0.78, 1.0, 0.1, '#1e2a36'); k.kaca(-0.24, 2.3, 1.36, 1.0, 0.1, '#1e2a36'); k.kotak(-1.05, 3.04, 0.62, 0.17, '#e34a2a'); k.pita(1.5, 1.9, '#d8222c'); k.pita(1.93, 1.97, '#d8222c'); k.teks('KRL', 0, 1.7, 0.24, '#fff', true); },
    lampu: (x) => <>{[-1.0, 1.0].map((z) => <group key={z}><Lampu p={[x + 0.03, 1.7, z]} r={0.11} /><Lampu p={[x + 0.03, 1.32, z]} r={0.08} c="#8a1a1a" ei={0.3} bingkai="#555" /></group>)}</>},
  cli125: {
    L: 20.25, hw: 1.45, y0: 0.95, atap: 3.72, pintu: PINTU4, pw: 1.35, rodaX: 3.0, sekop: '#e23a26', ac: [[-4.6, 3.2], [4.0, 3.2]], acH: 0.24, panto: 1,
    muka: [{x: 0, hw: 0.95, y0: 1.0, y1: 2.0, rz: 0.3, ry: 0.3, b: 0.15}, {x: -0.14, hw: 1.2, y0: 0.96, y1: 2.75, rz: 0.4, ry: 0.4, b: 0.1}, {x: -0.38, hw: 1.36, y0: 0.95, y1: 3.4, rz: 0.55, ry: 0.42}, {x: -0.72, hw: 1.44, y0: 0.95, y1: 3.66, rz: 0.55, ry: 0.42}, {x: -1.2, hw: 1.45, y0: 0.95, y1: 3.72, rz: 0.5, ry: 0.42}],
    warna: (k, kabin) => {
      k.rata('#a9aeb1'); k.pita(3.35, 5, '#8b9095');
      // the red-and-grey ribbon that sweeps up behind the first door, again and again along the train
      for (const x of kabin ? [3.6, -5.6] : [6.2, -3.4]) {
        k.bidang([[x + 1.9, 0.9], [x + 1.3, 0.9], [x + 0.35, 2.4], [x - 0.3, 3.3], [x + 1.1, 3.3], [x + 1.25, 2.5]], '#5d6368');
        k.bidang([[x + 1.35, 0.9], [x + 0.45, 0.9], [x - 0.4, 2.3], [x - 0.75, 3.3], [x + 0.35, 3.3], [x + 0.55, 2.4]], '#e5452b');
        k.bidang([[x + 0.4, 0.9], [x + 0.2, 0.9], [x - 0.62, 2.2], [x - 0.9, 3.3], [x - 0.78, 3.3], [x - 0.45, 2.25]], '#eef0f0');
      }
      if (kabin) k.bidang([[11, 0.9], [9.45, 0.9], [9.05, 2.0], [9.1, 3.1], [9.5, 5], [11, 5]], '#e5352a');
    }, jy: [1.95, 2.95],
    depan: (k) => {
      k.rata('#e5352a'); k.pita(-1, 1.36, '#a3a8ac'); k.bidang([[-1.6, 1.5], [-1.05, 1.36], [1.05, 1.36], [1.6, 1.5], [1.6, 1.2], [-1.6, 1.2]], '#a3a8ac');
      k.bidang([[-0.92, 1.38], [0.92, 1.38], [1.2, 1.7], [1.27, 2.6], [1.12, 3.4], [0.85, 4], [-0.85, 4], [-1.12, 3.4], [-1.27, 2.6], [-1.2, 1.7]], '#14171b');
      k.kaca(-1.0, 1.98, 2.0, 0.92, 0.12, '#2a3a48'); k.garis(-1.0, 1.98, 2.0, 0.92, '#454b52', 0.03, 0.12); k.kotak(-0.48, 3.06, 0.96, 0.14, '#e34a2a'); k.lengkung([[-0.3, 1.95], [-0.05, 2.3], [-0.45, 2.75]], '#0b0c0e', 0.04);
      k.teks('CLI-125', 0, 1.62, 0.16, '#fff'); k.teks('3012', 0, 1.2, 0.1, '#333');
    },
    lampu: (x) => <>{[-1, 1].map((s) => <Box key={s} p={[x - 0.02, 1.62, s * 0.78]} s={[0.1, 0.07, 0.34]} c="#fff" e="#eaf4ff" ei={2.5} rot={[0, -s * 0.5, 0]} />)}</>},
  cli225: {
    L: 20, hw: 1.45, y0: 0.95, atap: 3.66, pintu: PINTU4, pw: 1.3, rodaX: 3.1, sekop: '#e23a2c', ac: [[0, 4.4]], acH: 0.34, panto: 1,
    muka: [{x: 0, hw: 1.3, y0: 1.0, y1: 3.3, rz: 0.4, ry: 0.34}, {x: -0.14, hw: 1.42, y0: 0.96, y1: 3.56, rz: 0.48, ry: 0.4}, {x: -0.35, hw: 1.45, y0: 0.95, y1: 3.66, rz: 0.5, ry: 0.42}],
    warna: (k, kabin) => { k.rata('#b3b2ac'); berkas(k, 1.0, 1.85); k.pita(3.35, 5, '#96968f'); for (const x of kabin ? [4.9, -4.9] : [0, 7.9, -7.9]) k.bidang([[x + 0.9, 0.95], [x + 0.3, 0.95], [x - 0.5, 3.3], [x + 0.1, 3.3]], '#d9352b'); },
    pintuC: '#c2c1bb', jy: [2.0, 2.95],
    depan: (k) => { k.rata('#a9a8a2'); k.kotak(-1.24, 1.42, 2.48, 1.95, '#dd3a2c', 0.26); k.kotak(-1.13, 1.98, 2.26, 1.29, '#15181c', 0.2); k.kaca(-1.02, 2.1, 2.04, 0.98, 0.12, '#33424f'); k.kotak(-0.42, 2.86, 0.84, 0.16, '#e8c22e'); k.teks('CLI-225', 0, 1.2, 0.16, '#333'); },
    lampu: (x) => <>{[-0.9, 0.9].map((z) => <Lampu key={z} p={[x + 0.03, 1.7, z]} r={0.12} />)}{[-0.86, 0.86].map((z) => <Lampu key={z} p={[x - 0.02, 3.18, z]} r={0.06} />)}</>},
  mrt: {
    L: 20, hw: 1.45, y0: 0.95, atap: 3.7, pintu: PINTU4, pw: 1.3, rodaX: 3.1, ac: [[-3.6, 3.6], [3.6, 3.6]], acH: 0.24, panto: 1,
    muka: [{x: 0, hw: 1.05, y0: 0.72, y1: 1.7, rz: 0.4, ry: 0.4, b: 0.25}, {x: -0.2, hw: 1.26, y0: 0.72, y1: 2.5, rz: 0.4, ry: 0.4, b: 0.15}, {x: -0.5, hw: 1.4, y0: 0.74, y1: 3.4, rz: 0.5, ry: 0.42}, {x: -0.8, hw: 1.45, y0: 0.8, y1: 3.65, rz: 0.52, ry: 0.42}, {x: -1.4, hw: 1.45, y0: 0.95, y1: 3.7, rz: 0.5, ry: 0.42}],
    warna: (k) => { k.rata('#c3c7ca'); berkas(k, 1.0, 1.8); k.pita(3.35, 5, '#8d9399'); k.pita(1.78, 2.0, '#6fb3e6'); }, pintuC: '#ccd0d2', jy: [2.06, 2.96],
    depan: (k) => {
      k.rata('#bfc3c7'); k.bidang([[-1.5, 1.2], [-1.0, 0.95], [-0.8, 0.1], [0.8, 0.1], [1.0, 0.95], [1.5, 1.2], [1.3, 1.7], [-1.3, 1.7]], '#1f2fa6');
      k.g.fillStyle = '#14171b'; k.g.beginPath(); k.g.moveTo(-1.33, 3.9); k.g.lineTo(-1.36, 1.95); k.g.quadraticCurveTo(-0.8, 1.36, 0, 1.36); k.g.quadraticCurveTo(0.8, 1.36, 1.36, 1.95); k.g.lineTo(1.33, 3.9); k.g.fill();
      k.lengkung([[-1.38, 1.96], [-0.9, 1.4], [0, 1.36], [0.9, 1.4], [1.38, 1.96]], '#27d3d0', 0.06);
      k.kaca(-1.12, 2.05, 1.3, 1.0, 0.1, '#24323e'); k.kaca(0.32, 2.05, 0.66, 1.0, 0.08, '#24323e'); k.kotak(-0.5, 3.2, 1.0, 0.2, '#0a0b0d'); k.teks('BUNDARAN HI', 0, 3.3, 0.12, '#ff8a3a'); k.kotak(-0.5, 0.75, 1.0, 0.42, '#0d0f12', 0.08);
    },
    lampu: (x) => <>{[-1, 1].map((s) => <group key={s}><Lampu p={[x - 0.42, 3.2, s * 0.85]} r={0.1} c="#ffe9e0" ei={2.6} /><Box p={[x - 0.06, 1.62, s * 0.95]} s={[0.1, 0.07, 0.3]} c="#fff" e="#eaf4ff" ei={2.2} rot={[0, -s * 0.45, 0]} /></group>)}</>},
  lrt_jabodebek: {
    L: 17.1, hw: 1.33, y0: 0.88, atap: 3.36, pintu: [-5.4, 0, 5.4], pw: 1.35, rodaX: 2.9, ac: [[-3.6, 3.4], [3.0, 3.4]], acH: 0.34, roofC: '#c5c8ca', jendelaPenuh: true,
    muka: [{x: 0, hw: 0.85, y0: 0.8, y1: 1.55, rz: 0.35, ry: 0.35, b: 0.15}, {x: -0.3, hw: 1.12, y0: 0.8, y1: 1.95, rz: 0.4, ry: 0.35, b: 0.1}, {x: -0.95, hw: 1.29, y0: 0.82, y1: 3.0, rz: 0.45, ry: 0.4}, {x: -1.3, hw: 1.33, y0: 0.88, y1: 3.34, rz: 0.48, ry: 0.4}, {x: -1.9, hw: 1.33, y0: 0.88, y1: 3.36, rz: 0.48, ry: 0.4}],
    warna: (k, kabin) => { k.rata('#eeefef'); k.pita(0.8, 1.45, '#d5281f'); k.pita(1.45, 1.52, '#eeefef'); k.pita(3.02, 5, '#cf2a20'); k.pita(3.24, 5, '#c3c6c8'); if (kabin) { k.bidang([[9, 0.8], [7.0, 0.8], [6.55, 1.5], [6.5, 3.5], [9, 3.5]], '#d5281f'); k.bidang([[9, 0.95], [8.1, 0.95], [7.5, 1.4], [7.2, 2.95], [9, 2.95]], '#14171b'); } },
    pintuC: '#f3f4f4', jy: [1.85, 2.85],
    depan: (k) => {
      k.rata('#d5281f'); k.bidang([[-1.4, 0.7], [1.4, 0.7], [1.12, 1.25], [0.75, 0.98], [-0.75, 0.98], [-1.12, 1.25]], '#eef0f0');
      k.bidang([[-0.72, 1.02], [0.72, 1.02], [1.0, 1.4], [1.16, 2.9], [-1.16, 2.9], [-1.0, 1.4]], '#14171b'); k.kaca(-0.98, 1.92, 1.96, 0.92, 0.14, '#2b3b49'); k.bidang([[-1.2, 2.92], [1.2, 2.92], [1.1, 4], [-1.1, 4]], '#e4e6e7'); k.teks('LRT', 0, 1.52, 0.28, '#fff', true); k.kotak(-0.2, 2.62, 0.4, 0.13, '#eee');
    },
    lampu: (x) => <>{[-1, 1].map((s) => <group key={s}><Lampu p={[x - 0.2, 1.72, s * 0.98]} r={0.12} bingkai="#7d1712" /><Lampu p={[x - 1.02, 3.1, s * 0.75]} r={0.1} ei={1} /><Lampu p={[x - 1.0, 3.14, s * 0.4]} r={0.12} ei={1} /></group>)}</>},
  lrt_jakarta: {
    L: 14.5, hw: 1.33, y0: 0.88, atap: 3.36, pintu: [-3.9, 3.0], pw: 1.35, rodaX: 2.6, ac: [[0, 4.2]], acH: 0.28, roofC: '#d5d8da',
    muka: [{x: 0, hw: 1.0, y0: 0.8, y1: 1.9, rz: 0.4, ry: 0.4, b: 0.15}, {x: -0.16, hw: 1.17, y0: 0.8, y1: 2.6, rz: 0.45, ry: 0.42, b: 0.1}, {x: -0.42, hw: 1.29, y0: 0.82, y1: 3.15, rz: 0.5, ry: 0.42}, {x: -0.85, hw: 1.33, y0: 0.88, y1: 3.36, rz: 0.5, ry: 0.42}],
    warna: (k, kabin) => { k.rata('#eff0f0'); const b = kabin ? 5.6 : 7; k.bidang([[-8, 0.88], [b - 0.8, 0.88], [b, 1.75], [-8, 1.75]], '#d42a26'); k.bidang([[-8, 2.98], [b - 0.4, 2.98], [b - 1.0, 3.12], [-8, 3.12]], '#d42a26'); if (kabin) k.lengkung([[7.4, 0.98], [6.3, 1.05], [5.9, 2.0], [6.2, 3.1]], '#d42a26', 0.14); },
    pintuC: '#d9322c', jy: [1.85, 2.88],
    depan: (k) => { k.rata('#eff0f0'); k.kotak(-1.12, 0.98, 2.24, 2.16, '#d42a26', 0.5); k.kotak(-1.03, 1.08, 2.06, 1.98, '#14171b', 0.44); k.kaca(-0.9, 1.75, 1.8, 0.92, 0.16, '#2b3b49'); k.kotak(-0.42, 2.78, 0.84, 0.15, '#e34a2a'); k.teks('LRT', 0, 1.5, 0.18, '#fff'); },
    lampu: (x) => <>{[-1, 1].map((s) => <group key={s}><Lampu p={[x + 0.02, 1.32, s * 0.7]} r={0.09} /><Lampu p={[x + 0.03, 1.32, s * 0.45]} r={0.07} c="#c22" ei={0.5} /></group>)}</>},
  krdi: {
    L: 20, hw: 1.45, y0: 0.98, atap: 3.62, pintu: [-5.2, 5.2], pw: 1.2, rodaX: 3.1, sekop: '#d8302a', ac: [[-3.4, 3.0], [3.4, 3.0]], acH: 0.24, m: 0.1,
    muka: [{x: 0, hw: 1.25, y0: 0.98, y1: 1.65, rz: 0.2, ry: 0.2}, {x: -0.55, hw: 1.38, y0: 0.98, y1: 3.1, rz: 0.4, ry: 0.35}, {x: -0.8, hw: 1.42, y0: 0.98, y1: 3.54, rz: 0.5, ry: 0.4}, {x: -1.3, hw: 1.45, y0: 0.98, y1: 3.62, rz: 0.5, ry: 0.42}],
    warna: (k, kabin) => {
      k.rata('#a9dcee'); k.pita(3.3, 5, '#2a56b8'); k.pita(1.02, 1.36, '#1f3f9a'); k.pita(1.36, 1.4, '#f1c62d');
      for (let x = -9.6; x < 9; x += 1.1) k.lengkung([[x, 1.12], [x + 0.25, 1.32], [x + 0.55, 1.1], [x + 0.85, 1.3]], '#f1c62d', 0.05);
      if (kabin) { k.bidang([[11, 0.9], [8.75, 0.9], [8.45, 2.0], [8.6, 5], [11, 5]], '#1f3f9a'); k.lengkung([[8.75, 0.98], [8.45, 2.0], [8.62, 3.6]], '#f1c62d', 0.12); }
    }, pintuC: '#1f3f9a', jy: [2.05, 2.9],
    depan: (k) => { k.rata('#1f3f9a'); k.garis(-1.18, 1.62, 2.36, 1.85, '#f1c62d', 0.1, 0.16); k.kotak(-1.13, 1.66, 2.26, 1.78, '#e9edf0', 0.14); k.kaca(-1.02, 1.8, 2.04, 1.25, 0.12, '#22303c'); k.kotak(-0.95, 1.2, 1.9, 0.3, '#f1c62d', 0.03); k.teks('KRDI', 0, 1.35, 0.22, '#15234f'); },
    lampu: (x) => <>{[-1, 1].map((s) => <group key={s}><Lampu p={[x - 0.62, 3.25, s * 0.42]} r={0.1} ei={3} /><Lampu p={[x + 0.02, 1.35, s * 1.1]} r={0.08} /></group>)}</>},
  krde: {
    L: 20, hw: 1.45, y0: 0.95, atap: 3.66, pintu: [-6.2, 6.0], pw: 1.2, rodaX: 3.1, ac: [[-3.4, 3.4], [3.4, 3.4]], acH: 0.3, m: 0.1, jendelaPenuh: true, roofC: '#d6d9da',
    muka: [{x: 0, hw: 1.08, y0: 0.7, y1: 1.6, rz: 0.4, ry: 0.4, b: 0.15}, {x: -0.25, hw: 1.28, y0: 0.7, y1: 2.3, rz: 0.4, ry: 0.4}, {x: -0.6, hw: 1.4, y0: 0.72, y1: 3.3, rz: 0.5, ry: 0.42}, {x: -0.95, hw: 1.45, y0: 0.8, y1: 3.62, rz: 0.5, ry: 0.42}, {x: -1.5, hw: 1.45, y0: 0.95, y1: 3.66, rz: 0.5, ry: 0.42}],
    warna: (k, kabin) => { k.rata('#eef0ef'); k.pita(0.9, 1.12, '#58c33a'); k.pita(3.12, 3.24, '#58c33a'); for (const x of [-9.7, 0, 9.7]) k.bidang([[x - 0.25, 0.9], [x + 0.05, 0.9], [x + 0.25, 3.2], [x - 0.05, 3.2]], '#58c33a'); if (kabin) k.bidang([[11, 0.6], [8.9, 0.6], [8.2, 1.9], [8.4, 3.2], [9, 5], [11, 5]], '#58c33a'); },
    pintuC: '#f4f5f5', jy: [1.9, 2.92],
    depan: (k) => { k.rata('#58c33a'); k.bidang([[-0.95, 1.05], [0.95, 1.05], [1.25, 1.65], [1.28, 3.35], [0.95, 4], [-0.95, 4], [-1.28, 3.35], [-1.25, 1.65]], '#15181c'); k.kaca(-1.12, 1.9, 2.24, 1.12, 0.16, '#33434f'); k.kotak(-0.35, 3.1, 0.7, 0.14, '#e34a2a'); k.bidang([[-0.7, 0.72], [0.7, 0.72], [0.82, 0.98], [-0.82, 0.98]], '#101215'); k.teks('KRDE', 0, 1.42, 0.18, '#fff'); },
    lampu: (x) => <>{[-1, 1].map((s) => <Box key={s} p={[x - 0.1, 1.5, s * 0.92]} s={[0.1, 0.12, 0.42]} c="#fff" e="#f4f8ff" ei={2.4} rot={[0, -s * 0.55, s * 0.2]} />)}</>},
};

// Whoosh (KCIC400AF): 27 m end cars with a nose that slopes for nine metres
const WHOOSH_L = 27.2, WHOOSH_T = 25, HIDUNG = 9;
const profil = (d: number) => {  // d metres behind the tip -> height, half width
  const u = Math.min(d / HIDUNG, 1);
  return {y1: 1.35 + 2.5 * Math.pow(u, 0.72) * (1.32 - 0.32 * u), hw: 0.55 + 1.13 * Math.pow(Math.min(d / 6.5, 1), 0.5)};
};
const badanW = {y0: 0.55, y1: 3.85, hw: 1.68, rz: 0.95, ry: 1.0, b: 0.25};
const catWhoosh = (ujung: boolean): Livery => {
  const h = (ujung ? WHOOSH_L : WHOOSH_T) / 2, atas = (x: number) => profil(h - x).y1;
  const pinggir = (a: number, b: number, dy: (x: number) => number) => Array.from({length: 25}, (_, i) => { const x = a + ((b - a) * i) / 24; return [x, atas(x) - dy(x)] as [number, number]; });
  return {
    samping: (k) => {
      k.rata('#aeb4ba'); k.pita(-1, 0.85, '#6d7278');
      const muka = ujung ? h - 7.6 : h;
      k.bidang([[-h - 1, 1.75], [muka - 1.4, 1.75], [muka + 1.7, 1.55], [muka + 0.2, 2.3], [muka - 1.6, 2.82], [-h - 1, 2.82]], '#15191e');
      k.bidang([[-h - 1, 1.62], [muka - 1.4, 1.62], [muka + 2.1, 1.42], [muka + 1.7, 1.55], [muka - 1.4, 1.75], [-h - 1, 1.75]], '#c11f2c');
      const akhir = ujung ? h - 10.6 : h - 2.2;
      for (let x = -h + 2.2; x < akhir; x += 1.9) k.kaca(x, 1.98, 1.35, 0.66, 0.14, '#26323d');
      for (const x of ujung ? [-h + 1.1, h - 9.3] : [-h + 1.1, h - 1.1]) { k.garis(x - 0.45, 0.95, 0.9, 1.95, '#555b61', 0.035, 0.12); k.kaca(x - 0.2, 2.0, 0.4, 0.6, 0.08); }
      if (!ujung) return;
      // the red bonnet, the windscreen above it, a side window and the slanted lamp cluster
      k.bidang([...pinggir(h - 8.2, h - 1.7, () => -0.5), ...pinggir(h - 1.7, h - 8.2, (x) => 0.42 * Math.min(1, (h - 1.7 - x) / 1.4 + 0.15) * Math.min(1, (x - h + 9.2) / 2))], '#c4182a');
      k.bidang([...pinggir(h - 6.4, h - 4.2, () => -0.5), ...pinggir(h - 4.2, h - 6.4, (x) => 0.3 - Math.abs(x - h + 5.3) * 0.1)], '#1a232d');
      k.bidang([[h - 7.6, 2.75], [h - 6.2, 2.72], [h - 7.0, 3.12]], '#15191e');
      k.bidang([[h - 5.5, 2.28], [h - 4.3, 1.9], [h - 4.15, 2.08], [h - 5.2, 2.5]], '#1b1e22'); k.bidang([[h - 5.3, 2.29], [h - 4.4, 2.0], [h - 4.3, 2.09], [h - 5.15, 2.4]], '#fff3d8');
      k.lengkung([[h - 1.75, 0.6], [h - 1.55, 1.2], [h - 1.75, 2.1]], '#7f858b', 0.03);
    }, depan: (k) => k.rata('#a2a8ae'), belakang: (k) => k.rata('#7a8086')};
};
const Whoosh: React.FC<U & {ujung: boolean; i: number}> = ({spin, lit, ujung, i}) => {
  const L = ujung ? WHOOSH_L : WHOOSH_T, h = L / 2;
  const secs: Sec[] = ujung ? [{x: h, hw: 0.22, y0: 0.92, y1: 1.16, rz: 0.12, ry: 0.1}, {x: h - 0.04, hw: 0.4, y0: 0.82, y1: 1.28, rz: 0.2, ry: 0.18}, ...[0.12, 0.22, 0.4, 0.8, 1.4, 2.2, 3.2, 4.4, 5.7, 7.2, 9].map((d) => { const p = profil(d), u = Math.min(d / 6, 1); return {x: h - d, hw: p.hw, y1: p.y1, y0: 0.75 - 0.2 * u, b: 0.25, rz: Math.min(p.hw - 0.3, 0.45 + 0.6 * u), ry: Math.min((p.y1 - 0.8) * 0.6, 1.15)}; }), {...badanW, x: -h}]
    : [{...badanW, x: h}, {...badanW, x: -h}];
  return (
    <group>
      <Badan id={`whoosh-${ujung}`} secs={secs} cat={catWhoosh(ujung)} lit={lit} m={0.3} r={0.25} muka={0.8} />
      <Bogi x={ujung ? h - 6.2 : h - 3.7} spin={spin} /><Bogi x={-h + 3.7} spin={spin} />
      {!ujung && i % 3 === 2 && <><Polos secs={[{x: 4, hw: 0.6, y0: 3.7, y1: 3.86, rz: 0.2, ry: 0.1}, {x: 2.5, hw: 0.9, y0: 3.7, y1: 4.15, rz: 0.3, ry: 0.2}, {x: -2.5, hw: 0.9, y0: 3.7, y1: 4.15, rz: 0.3, ry: 0.2}, {x: -4, hw: 0.6, y0: 3.7, y1: 3.86, rz: 0.2, ry: 0.1}]} c="#b4b9be" /><Panto x={0} y={4.1} c="#4a4d52" /></>}
      {ujung && <Sorot x={h} y={1.8} lit={lit} />}
    </group>
  );
};

// ------------------------------------------------------------------ coaches and wagons
type Gerbong = {L: number; atap: number; hw: number; cat: (k: Kuas) => void; ac?: boolean; m?: number};
const jendela = (k: Kuas, a: number, b: number, n: number, y0: number, y1: number) => { const w = (b - a) / n; for (let i = 0; i < n; i++) k.kaca(a + i * w + 0.04, y0, w - 0.08, y1 - y0, 0.05); };
const pintuUjung = (k: Kuas, c: string) => { for (const x of [-9.3, 9.3]) { k.kotak(x - 0.42, 1.12, 0.84, 2.1, c, 0.05); k.garis(x - 0.42, 1.12, 0.84, 2.1, 'rgba(20,22,25,0.6)', 0.035, 0.05); k.kaca(x - 0.2, 2.05, 0.4, 0.95, 0.12); } };
const COACH: Record<string, Gerbong> = {
  // stainless steel executive (K1): one long dark window band, an orange ribbon waving under it
  k1: {L: 20.7, atap: 3.72, hw: 1.49, m: 0.4, cat: (k) => { k.rata('#b1b2ae'); k.pita(3.42, 5, '#90938f'); k.pita(1.02, 1.12, '#77705f'); pintuUjung(k, '#bcbdb9'); k.kotak(-7.0, 1.98, 13.8, 1.04, '#15191e', 0.06); jendela(k, -6.95, 6.75, 11, 2.05, 2.95); k.kaca(7.4, 2.45, 0.8, 0.34);
    k.lengkung([[7.4, 1.42], [3.5, 1.45], [-0.5, 1.78], [-4, 1.62], [-8.4, 1.75]], '#8d918e', 0.12); k.lengkung([[7.6, 1.3], [3.5, 1.32], [-0.5, 1.66], [-4, 1.45], [-8.6, 1.62]], '#f0702a', 0.12); k.teks('EKSEKUTIF', 7.75, 2.0, 0.14, '#e0662a'); k.teks('K1 0 18 23', 5.4, 1.22, 0.12, '#333'); }, ac: true},
  // new generation economy: polished steel, light blue lines above and below the windows, blue facet doors
  k3_newgen: {L: 20.7, atap: 3.72, hw: 1.49, m: 0.42, cat: (k) => { k.rata('#a9adad'); k.pita(3.42, 5, '#8c9191'); k.pita(3.12, 3.24, '#8fc4ee', -8.8, 8.8); k.pita(1.72, 1.92, '#8fc4ee', -8.8, 8.8); pintuUjung(k, '#4aa3e4'); for (const x of [-9.72, 8.88]) { k.bidang([[x, 1.12], [x + 0.84, 1.12], [x, 1.8]], '#d5ebfa'); k.bidang([[x + 0.84, 1.4], [x + 0.84, 2.0], [x + 0.3, 1.8]], '#1d78c8'); } k.kotak(-7.8, 2.02, 15.4, 1.0, '#15191e', 0.05); jendela(k, -7.75, 7.55, 14, 2.08, 2.96); k.teks('K3 0 24 17', 5.4, 1.35, 0.12, '#222'); }, ac: true},
  // the painted white coach: a grey window band edged in orange
  k3: {L: 20.7, atap: 3.72, hw: 1.49, m: 0.1, cat: (k) => { k.rata('#e6e8e8'); k.pita(3.42, 5, '#8f959a'); k.pita(1.98, 2.98, '#8b9196', -8.6, 8.6); k.pita(1.8, 1.92, '#ea7a2c'); k.pita(1.62, 1.7, '#2b3f86'); pintuUjung(k, '#d9dcdc'); jendela(k, -8.2, 8.2, 10, 2.1, 2.86); k.teks('K3', 7.9, 1.38, 0.16, '#333'); }, ac: true},
};
const Kereta: React.FC<U & {jenis: string}> = ({spin, lit, jenis}) => {
  const g = COACH[jenis], h = g.L / 2;
  return (
    <group>
      <Badan id={jenis} m={g.m} lit={lit} secs={[h, -h].map((x) => ({x, hw: g.hw, y0: 1.0, y1: g.atap, rz: 0.6, ry: 0.42, t: 0.05}))} cat={{samping: g.cat, depan: (k) => { k.rata('#7c8287'); k.kotak(-0.55, 1.05, 1.1, 2.2, '#1a1c1f', 0.08); }}} />
      <Kolong isi={[[-2.6, 2.4], [0.6, 2.2], [3.2, 1.4]]} /><Box p={[0, 0.96, 0]} s={[g.L - 0.4, 0.12, 2.6]} c="#2b2e33" />
      <Bogi x={h - 3.35} spin={spin} /><Bogi x={-h + 3.35} spin={spin} />
      {g.ac && [-6.6, 6.6].map((x) => <Ac key={x} x={x} y={g.atap - 0.03} l={3.0} h={0.22} />)}
      {[-1, 1].map((s) => <Box key={s} p={[s * (h + 0.12), 2.1, 0]} s={[0.26, 2.2, 1.1]} c="#1d1f22" r={0.95} />)}
    </group>
  );
};
const PETI = ['#b5402f', '#2b6aa5', '#3a7d54', '#d98a2b', '#6b7178'];
const PETI_ALUR = ['#8f3022', '#1f5284', '#2b6141', '#b06d1d', '#555a60'];
const Wagon: React.FC<U & {jenis: string; i: number}> = ({spin, jenis, i}) => {
  const L = jenis === 'gd' ? 13.6 : jenis === 'ketel' ? 12.6 : 13.2, h = L / 2;
  return (
    <group>
      <Box p={[0, 1.0, 0]} s={[L, 0.26, jenis === 'gd' ? 2.5 : 1.1]} c="#2b2e33" m={0.3} />{[-1, 1].map((s) => <group key={s} rotation={[0, s > 0 ? 0 : Math.PI, 0]}><Kopler x={h} /></group>)}
      <Bogi x={h - 2.1} spin={spin} /><Bogi x={-h + 2.1} spin={spin} />
      {/* KKBW, the 50-tonne coal gondola of the Babaranjang */}
      {jenis === 'kkbw' && <>
        <Badan id="kkbw" m={0.2} r={0.7} secs={[h - 0.25, -h + 0.25].map((x) => ({x, hw: 1.42, y0: 1.05, y1: 3.1, rz: 0.03, ry: 0.03, b: 0.2}))} cat={{samping: (k) => { k.rata('#43474c'); for (let x = -6; x <= 6; x += 1.2) { k.kotak(x - 0.08, 0.9, 0.16, 2.3, '#2c2f33'); k.kotak(x + 0.08, 0.9, 0.05, 2.3, '#62676d'); } k.pita(2.95, 3.2, '#2c2f33'); k.kotak(-0.95, 1.85, 1.9, 0.5, '#43474c'); k.teks('KKBW 50', 0, 2.1, 0.28, '#e6e6e0'); }, depan: (k) => { k.rata('#3b3f44'); for (const x of [-0.9, 0, 0.9]) k.kotak(x - 0.06, 0.9, 0.12, 2.3, '#2a2d31'); }}} />
        {Array.from({length: 26}, (_, j) => <mesh key={j} position={[-h + 0.9 + (j % 13) * 0.95, 3.05, j < 13 ? -0.6 : 0.6]} rotation={[rand(j + i) * 3, rand(j * 3 + i) * 3, 0]} scale={[1, 0.55, 1]}><icosahedronGeometry args={[0.62 + rand(j * 7 + i) * 0.16, 1]} /><meshStandardMaterial color="#141517" roughness={0.75} flatShading /></mesh>)}
      </>}
      {jenis === 'ketel' && <>
        <Tabung p={[0, 2.3, 0]} r={1.18} l={L - 1.4} c="#dfe2e3" sumbu="x" m={0.3} n={32} />{[-1, 1].map((s) => <mesh key={s} position={[s * (h - 0.7), 2.3, 0]} scale={[0.35, 1, 1]}><sphereGeometry args={[1.18, 28, 18]} /><Mat c="#d3d6d8" m={0.3} /></mesh>)}
        <Tabung p={[0, 2.3, 0]} r={1.19} l={0.5} c={MERAH} sumbu="x" n={32} /><Tabung p={[0, 3.55, 0]} r={0.36} l={0.32} c={BAJA} sumbu="y" />{[-1, 1].map((s) => <Box key={s} p={[0, 3.5, s * 0.62]} s={[4.4, 0.05, 0.3]} c="#777c82" />)}<Pagar x0={-2.2} x1={2.2} z={0.75} y={3.5} h={0.5} />
      </>}
      {jenis === 'gd' && <>
        <Box p={[0, 1.13 + 1.3, 0]} s={[12.19, 2.59, 2.44]} c={PETI[i % 5]} r={0.6} />
        {Array.from({length: 30}, (_, j) => [-1, 1].map((s) => <Box key={`${j}${s}`} p={[-5.8 + j * 0.4, 2.43, s * 1.225]} s={[0.16, 2.3, 0.05]} c={PETI_ALUR[i % 5]} r={0.7} shadow={false} />))}
        {[-6.05, 6.05].map((x) => [-1.2, 1.2].map((z) => <Box key={`${x}${z}`} p={[x, 2.43, z]} s={[0.14, 2.62, 0.14]} c="#3b3f45" />))}
      </>}
    </group>
  );
};

// ------------------------------------------------------------------ the catalogue
type Unit = {L: number; poros: number; Gambar: React.FC<U & {i: number}>};  // poros: bogie pivot to the unit's end
const loko = (L: number, poros: number, Gambar: React.FC<U>): Unit => ({L, poros, Gambar});
const UNIT: Record<string, Unit> = {
  cc201: loko(14.13, 2.96, CC201), cc203: loko(14.13, 2.96, CC203), cc206: loko(15.85, 3.2, CC206), cc206_rnb: loko(15.85, 3.2, (u) => <CC206 {...u} rnb />), cc205: loko(17.68, 3.24, CC205), b51: loko(14.6, 3, B51),
  whoosh: {L: WHOOSH_L, poros: 5, Gambar: (u) => <Whoosh {...u} ujung />}, whoosh_tengah: {L: WHOOSH_T, poros: 3.7, Gambar: (u) => <Whoosh {...u} ujung={false} />},
  ...Object.fromEntries(Object.keys(COACH).map((j) => [j, {L: COACH[j].L, poros: 3.35, Gambar: (u: U) => <Kereta {...u} jenis={j} />}])),
  ...Object.fromEntries(([['kkbw', 13.2], ['ketel', 12.6], ['gd', 13.6]] as const).map(([j, L]) => [j, {L, poros: 2.1, Gambar: (u: U & {i: number}) => <Wagon {...u} jenis={j} />}])),
  ...Object.fromEntries(Object.entries(EMU).flatMap(([id, e]) => (['ujung', 'tengah'] as const).map((p) => {
    const satu = [0, 1, 2].map((i) => emu(id, e, p, i));  // made once, so React keeps the component between frames
    const Gambar: Unit['Gambar'] = (u) => satu[u.i % 3](u);
    return [p === 'ujung' ? id : `${id}_tengah`, {L: e.L, poros: e.rodaX, Gambar}];
  }))),
};
export type NamaUnit = string;

// A train: the leading unit(s), what follows, and for multiple units the same end car turned round at the tail.
type Rangkaian = {label: string; depan: string[]; isi: string[]; n: number; ekor?: string; laju: number};  // n: usual cars behind the front, laju: m/s
const emuR = (label: string, id: string, n: number, laju: number): Rangkaian => ({label, depan: [id], isi: [`${id}_tengah`], n, ekor: id, laju});
export const KERETA_ID = {
  argo: {label: 'kereta jarak jauh eksekutif (CC206)', depan: ['cc206'], isi: ['k1'], n: 8, laju: 33},
  new_generation: {label: 'kereta ekonomi new generation (CC206 merah-biru)', depan: ['cc206_rnb'], isi: ['k3_newgen'], n: 8, laju: 33},
  ekonomi: {label: 'kereta jarak jauh ekonomi (CC203)', depan: ['cc203'], isi: ['k3'], n: 8, laju: 28},
  lokal: {label: 'kereta lokal (CC201)', depan: ['cc201'], isi: ['k3'], n: 6, laju: 22},
  babaranjang: {label: 'kereta batu bara Babaranjang, Sumatera Selatan-Lampung (dua CC205)', depan: ['cc205', 'cc205'], isi: ['kkbw'], n: 60, laju: 14},
  peti_kemas: {label: 'kereta peti kemas (CC206)', depan: ['cc206'], isi: ['gd'], n: 30, laju: 20},
  bbm: {label: 'kereta ketel BBM (CC201)', depan: ['cc201'], isi: ['ketel'], n: 16, laju: 17},
  krl_205: emuR('KRL Jabodetabek seri 205, eks Jepang', 'jr205', 10, 22),
  krl_cli125: emuR('KRL Jabodetabek CLI-125, buatan Tiongkok 2025', 'cli125', 10, 22),
  krl_cli225: emuR('KRL Jabodetabek CLI-225 (iE305), buatan Madiun', 'cli225', 10, 22),
  mrt: emuR('MRT Jakarta', 'mrt', 4, 22),
  lrt_jabodebek: emuR('LRT Jabodebek', 'lrt_jabodebek', 4, 22),
  lrt_jakarta: emuR('LRT Jakarta', 'lrt_jakarta', 0, 18),
  whoosh: emuR('kereta cepat Jakarta-Bandung (Whoosh)', 'whoosh', 6, 90),
  krdi: emuR('KRDI, kereta diesel lokal', 'krdi', 2, 20),
  krde: emuR('KRDE, kereta bandara dan lokal Yogya-Solo', 'krde', 2, 24),
  uap: {label: 'kereta uap B51, Ambarawa', depan: ['b51'], isi: ['k3'], n: 2, laju: 8},
} satisfies Record<string, Rangkaian>;
export type JenisKereta = keyof typeof KERETA_ID;

const SELA = 0.7;
const susun = (jenis: JenisKereta, n?: number) => {
  const r: Rangkaian = KERETA_ID[jenis], m = n ?? r.n;
  return [...r.depan, ...Array.from({length: m}, (_, i) => r.isi[i % r.isi.length]), ...(r.ekor ? [r.ekor] : [])].map((u, i, a) => ({u, balik: !!r.ekor && i === a.length - 1}));
};
export const panjangKereta = (jenis: JenisKereta, n?: number) => susun(jenis, n).reduce((s, x) => s + UNIT[x.u].L + SELA, -SELA);

// One unit on its own, centred, rail top at y = 0 (a stage, a turntable, a close-up).
export const UnitKereta: React.FC<{nama: NamaUnit; spin?: number; frame?: number; lit?: boolean; i?: number}> = ({nama, spin = 0, frame = 0, lit = false, i = 0}) => {
  const {Gambar} = UNIT[nama];
  return <Gambar spin={spin} frame={frame} lit={lit} i={i} />;
};
export const UNIT_ID = Object.keys(UNIT);

// A whole train on a path of the shared railway world, its nose at distance `front`; the same call as dunia.tsx's Train.
export const KeretaIndonesia: React.FC<{jenis: JenisKereta; path: Path; front: number; frame: number; n?: number; lit?: boolean}> = ({jenis, path, front, frame, n, lit = false}) => {
  let s = front;
  return (
    <>
      {susun(jenis, n).map(({u, balik}, i) => {
        const {L, poros} = UNIT[u], f = s;
        s -= L + SELA;
        const a = path(f - poros), b = path(f - L + poros), yaw = Math.atan2(a.x - b.x, b.z - a.z);
        return (
          <group key={i} position={[(a.x + b.x) / 2, TOP + 0.146, (a.z + b.z) / 2] as V3} rotation={[0, Math.PI / 2 - yaw + (balik ? Math.PI : 0), 0]}>
            <UnitKereta nama={u} spin={((balik ? -1 : 1) * f) / RODA} frame={frame} lit={lit} i={i} />
          </group>
        );
      })}
    </>
  );
};
