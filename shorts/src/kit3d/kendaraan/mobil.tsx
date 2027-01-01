import {Box, Mat, rand} from '../core';
import {Badan, Kuas, Sec} from '../kereta/badan';
import {Bodi, Bola, Cat, Lengkung, Panel, Pipa, Potong, Roda, Silinder, Spion, Velg, lampu, pelat} from './bodi';

// Cars, buses and trucks of the Indonesian road, modelled from photographs (README.md). No maker's badges.
export type K = {c?: string; jarak: number; lit: boolean; standar?: boolean};  // standar: a motorcycle's side stand is down

const KACA = '#1a232c', HITAM = '#1b1d20';
type Titik = [number, number][];
const jendela = (k: Kuas, p: Titik, c = KACA) => { k.bidang(p, c); k.g.save(); k.g.beginPath(); p.forEach(([x, y], i) => (i ? k.g.lineTo(x, y) : k.g.moveTo(x, y))); k.g.clip(); const xs = p.map((q) => q[0]), a = Math.min(...xs), w = Math.max(...xs) - a; k.bidang([[a + w * 0.12, 0], [a + w * 0.3, 0], [a + w * 0.55, 3], [a + w * 0.37, 3]], 'rgba(200,222,240,0.14)'); k.g.restore(); };
const garis = (k: Kuas, p: Titik, c = 'rgba(0,0,0,0.38)', lw = 0.009) => { const g = k.g; g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
const lubang = (k: Kuas, x: number, r: number) => { k.g.fillStyle = '#0f1012'; k.g.beginPath(); k.g.arc(x, r, r * 1.17, 0, 7); k.g.fill(); };
const teduh = (k: Kuas) => { const g = k.g.createLinearGradient(0, 0.2, 0, 0.75); g.addColorStop(0, 'rgba(0,0,0,0.32)'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.g.fillStyle = g; k.g.fillRect(k.x0, 0.1, k.x1 - k.x0, 0.65); };
const Empat: React.FC<{x: [number, number]; z: number; r: number; w?: number; jarak: number; velg?: Velg; lengkung?: string}> = ({x, z, r, w = 0.19, jarak, velg, lengkung}) => (
  <>{x.flatMap((a) => [1, -1].map((s) => <group key={`${a}${s}`}><Roda x={a} z={s * (z - w / 2 + 0.012)} r={r} w={w} jarak={jarak} velg={velg} />{lengkung && <Lengkung x={a} z={s * (z - 0.012)} r={r} c={lengkung} />}</group>))}<Box p={[(x[0] + x[1]) / 2, r * 0.95, 0]} s={[x[0] - x[1], r * 0.5, z * 1.3]} c="#141517" shadow={false} /></>
);

// ------------------------------------------------------------------ passenger cars
type Sedan = {rows: Potong[]; roda: [number, number]; r: number; z: number; kaca: Titik[]; pintu: Titik[]; gagang: number[]; yg: number; spion: [number, number, number]; velg: Velg; depan: (k: Kuas, c: string) => void; belakang: (k: Kuas, c: string) => void};
const MPV: Sedan = {
  rows: [[2.09, 0.3, 0.62, 0.66, 0.62, 0.54], [2.03, 0.22, 0.76, 0.82, 0.73, 0.64], [1.85, 0.2, 0.87, 0.95, 0.8, 0.7], [1.5, 0.2, 0.93, 1.03, 0.825, 0.72], [1.18, 0.2, 0.96, 1.1, 0.83, 0.72], [0.72, 0.2, 0.97, 1.4, 0.83, 0.66], [0.32, 0.2, 0.98, 1.6, 0.83, 0.63], [-0.1, 0.2, 0.99, 1.67, 0.83, 0.62], [-0.9, 0.2, 1.0, 1.69, 0.83, 0.62], [-1.6, 0.2, 1.01, 1.64, 0.825, 0.62], [-1.85, 0.22, 1.01, 1.53, 0.82, 0.62], [-1.99, 0.24, 1.0, 1.22, 0.805, 0.66], [-2.07, 0.28, 0.93, 1.02, 0.79, 0.68], [-2.1, 0.34, 0.7, 0.76, 0.74, 0.66]],
  roda: [1.3, -1.36], r: 0.3, z: 0.83, velg: 'racing', yg: 0.88, gagang: [-0.18, -1.12], spion: [0.66, 1.06, 0.83],
  kaca: [[[0.86, 1.05], [0.36, 1.5], [0.02, 1.54], [0.02, 1.05]], [[-0.06, 1.05], [-0.06, 1.54], [-0.98, 1.55], [-1.0, 1.05]], [[-1.08, 1.05], [-1.06, 1.55], [-1.6, 1.5], [-1.86, 1.2], [-1.8, 1.09]]],
  pintu: [[[0.92, 0.98], [0.86, 0.34], [0.0, 0.31], [-0.02, 1.56]], [[-0.02, 0.31], [-0.86, 0.31], [-1.02, 0.66], [-1.03, 1.0], [-1.02, 1.55]]],
  depan: (k, c) => {
    k.rata(c); jendela(k, [[-0.7, 1.13], [0.7, 1.13], [0.58, 1.56], [-0.58, 1.56]]); k.kotak(-0.72, 1.09, 1.44, 0.045, HITAM); for (const s of [-1, 1]) k.g.strokeStyle = HITAM, k.garis(s * 0.32 - 0.24, 1.13, 0.48, 0.006, HITAM, 0.014);
    k.bidang([[-0.5, 0.74], [0.5, 0.74], [0.6, 0.46], [0.5, 0.36], [-0.5, 0.36], [-0.6, 0.46]], '#17191c'); for (let y = 0.42; y < 0.72; y += 0.055) k.kotak(-0.47, y, 0.94, 0.016, '#9ba1a7'); k.kotak(-0.52, 0.735, 1.04, 0.022, '#c9ced2');
    for (const s of [-1, 1]) { k.bidang([[s * 0.5, 0.77], [s * 0.82, 0.88], [s * 0.82, 0.74], [s * 0.56, 0.66]], '#2a3036'); lampu(k, s * 0.66 - 0.1, 0.72, 0.2, 0.085); k.kotak(s * 0.7 - 0.06, 0.4, 0.12, 0.1, '#17191c', 0.02); lampu(k, s * 0.7 - 0.035, 0.42, 0.07, 0.06); }
    k.kotak(-0.75, 0.24, 1.5, 0.06, '#26292d', 0.02); pelat(k, 'B 1945 RI', 0, 0.5);
  },
  belakang: (k, c) => {
    k.rata(c); jendela(k, [[-0.62, 1.07], [0.62, 1.07], [0.54, 1.47], [-0.54, 1.47]]); garis(k, [[0, 1.08], [0.3, 1.24]], HITAM, 0.016);
    for (const s of [-1, 1]) { k.bidang([[s * 0.5, 1.02], [s * 0.82, 1.06], [s * 0.82, 0.78], [s * 0.6, 0.8]], '#c3202a'); k.kotak(s * 0.7 - 0.05, 0.92, 0.1, 0.05, '#f3e3d8', 0.01); }
    k.kotak(-0.5, 0.9, 1.0, 0.03, '#c9ced2'); garis(k, [[-0.68, 1.02], [-0.64, 0.6], [0.64, 0.6], [0.68, 1.02]]); k.kotak(-0.78, 0.26, 1.56, 0.16, 'rgba(0,0,0,0.55)', 0.03); for (const s of [-1, 1]) k.kotak(s * 0.62 - 0.08, 0.44, 0.16, 0.035, '#a3161f'); pelat(k, 'B 1945 RI', 0, 0.74);
  },
};
const KOTA: Sedan = {
  rows: [[1.9, 0.28, 0.58, 0.63, 0.62, 0.54], [1.84, 0.2, 0.72, 0.79, 0.74, 0.64], [1.66, 0.18, 0.82, 0.91, 0.8, 0.7], [1.3, 0.18, 0.88, 0.99, 0.83, 0.72], [1.02, 0.18, 0.91, 1.05, 0.84, 0.72], [0.55, 0.18, 0.93, 1.31, 0.84, 0.64], [0.12, 0.18, 0.95, 1.46, 0.84, 0.6], [-0.3, 0.18, 0.97, 1.5, 0.84, 0.59], [-0.95, 0.18, 1.0, 1.49, 0.835, 0.59], [-1.38, 0.2, 1.01, 1.43, 0.825, 0.6], [-1.62, 0.22, 1.0, 1.29, 0.815, 0.62], [-1.79, 0.24, 0.95, 1.02, 0.8, 0.66], [-1.86, 0.27, 0.84, 0.9, 0.78, 0.66], [-1.9, 0.32, 0.6, 0.66, 0.72, 0.62]],
  roda: [1.17, -1.24], r: 0.29, z: 0.84, velg: 'racing', yg: 0.86, gagang: [-0.32, -0.98], spion: [0.52, 1.02, 0.84],
  kaca: [[[0.72, 1.0], [0.2, 1.36], [-0.1, 1.39], [-0.1, 1.01]], [[-0.18, 1.01], [-0.18, 1.39], [-0.95, 1.38], [-1.34, 1.2], [-1.2, 1.04]]],
  pintu: [[[0.78, 0.94], [0.76, 0.3], [-0.12, 0.28], [-0.14, 1.4]], [[-0.14, 0.28], [-0.72, 0.28], [-0.92, 0.66], [-1.2, 0.98]]],
  depan: (k, c) => {
    k.rata(c); jendela(k, [[-0.7, 1.08], [0.7, 1.08], [0.55, 1.4], [-0.55, 1.4]]); k.kotak(-0.72, 1.04, 1.44, 0.045, HITAM);
    k.bidang([[-0.42, 0.72], [0.42, 0.72], [0.5, 0.56], [0.4, 0.42], [-0.4, 0.42], [-0.5, 0.56]], '#14161a'); for (let y = 0.46; y < 0.7; y += 0.045) for (let x = -0.4; x < 0.4; x += 0.09) k.kotak(x, y, 0.06, 0.012, '#3b4046');
    for (const s of [-1, 1]) { k.bidang([[s * 0.42, 0.7], [s * 0.82, 0.84], [s * 0.82, 0.7], [s * 0.5, 0.58]], '#2a3036'); lampu(k, s * 0.64 - 0.11, 0.67, 0.22, 0.075); k.bidang([[s * 0.55, 0.42], [s * 0.78, 0.46], [s * 0.78, 0.3], [s * 0.5, 0.28]], '#17191c'); lampu(k, s * 0.66 - 0.035, 0.34, 0.07, 0.05); }
    k.kotak(-0.5, 0.22, 1.0, 0.09, '#17191c', 0.02); pelat(k, 'D 2028 KA', 0, 0.36);
  },
  belakang: (k, c) => {
    k.rata(c); jendela(k, [[-0.62, 1.02], [0.62, 1.02], [0.55, 1.38], [-0.55, 1.38]], '#14181d'); for (const s of [-1, 1]) k.bidang([[s * 0.56, 0.96], [s * 0.82, 0.96], [s * 0.82, 0.7], [s * 0.6, 0.74]], '#c3202a');
    garis(k, [[-0.6, 0.98], [-0.58, 0.52], [0.58, 0.52], [0.6, 0.98]]); k.kotak(-0.7, 0.22, 1.4, 0.14, '#17191c', 0.03); pelat(k, 'D 2028 KA', 0, 0.72);
  },
};
const catMobil = (s: Sedan, c: string, tambah?: (k: Kuas, kiri: boolean) => void): Cat => ({
  sisi: (k, kiri) => {
    k.rata(c); teduh(k);
    s.kaca.forEach((p) => jendela(k, p)); const a = s.kaca[0], z = s.kaca[s.kaca.length - 1];
    garis(k, [a[0], a[1], ...s.kaca.flatMap((p) => p.slice(1, -1)), z[z.length - 1]], 'rgba(10,12,14,0.7)', 0.016);
    s.pintu.forEach((p) => garis(k, p)); s.gagang.forEach((x) => { k.kotak(x, s.yg, 0.17, 0.035, 'rgba(0,0,0,0.35)', 0.015); k.kotak(x + 0.005, s.yg + 0.012, 0.16, 0.022, c, 0.01); });
    k.pita(0.1, 0.27, '#1b1d20', s.roda[1] + s.r, s.roda[0] - s.r); s.roda.forEach((x) => lubang(k, x, s.r)); garis(k, [[s.roda[0] - 0.4, 0.62], [s.roda[1] + 0.42, 0.68]], 'rgba(255,255,255,0.22)', 0.012);
    tambah?.(k, kiri);
  }, depan: (k) => s.depan(k, c), belakang: (k) => s.belakang(k, c),
});
const Mobil: React.FC<K & {id: string; s: Sedan; tambah?: (k: Kuas, kiri: boolean) => void; children?: React.ReactNode}> = ({id, s, c = '#e9ebec', jarak, lit, tambah, children}) => (
  <group><Bodi id={`${id}-${c}`} rows={s.rows} cat={catMobil(s, c, tambah)} lit={lit} r={0.11} /><Empat x={s.roda} z={s.z} r={s.r} jarak={jarak} velg={s.velg} lengkung={c} /><Spion p={s.spion} c={c} />{children}</group>
);
export const Mpv: React.FC<K> = (p) => <Mobil {...p} c={p.c ?? '#b9bdc4'} id="mpv" s={MPV} />;
export const MobilKota: React.FC<K> = (p) => <Mobil {...p} c={p.c ?? '#e8b21c'} id="kota" s={KOTA} />;
export const Taksi: React.FC<K> = (p) => (
  <Mobil {...p} c="#4fb4d8" id="taksi" s={{...MPV, velg: 'kaleng', depan: (k, c) => { MPV.depan(k, c); pelat(k, 'B 1928 TX', 0, 0.5, true); }, belakang: (k, c) => { MPV.belakang(k, c); pelat(k, 'B 1928 TX', 0, 0.74, true); }}} tambah={(k) => { k.teks('TAKSI', 0.45, 0.74, 0.15, '#12386b'); k.teks('KA 1928', -1.35, 0.92, 0.07, '#12386b'); }}>
    <Box p={[-0.15, 1.71, 0]} s={[0.16, 0.05, 0.5]} c={HITAM} /><Box p={[-0.15, 1.79, 0]} s={[0.17, 0.13, 0.46]} c="#f6f7f4" e="#fff6d0" ei={p.lit ? 1.6 : 0.25} />
  </Mobil>
);

// ------------------------------------------------------------------ minivans: the angkot, the pickup
const HIDUNG: Potong[] = [[1.95, 0.32, 0.7, 0.75, 0.66, 0.6], [1.9, 0.25, 0.86, 0.93, 0.74, 0.68], [1.76, 0.22, 0.99, 1.08, 0.768, 0.7], [1.6, 0.22, 1.03, 1.18, 0.776, 0.7], [1.15, 0.22, 1.05, 1.72, 0.78, 0.66]];
const mukaCarry = (k: Kuas, c: string, bawah: string, nomor: string, umum: boolean, judul?: string) => {
  k.rata(c); k.pita(-1, 0.8, bawah); jendela(k, [[-0.68, 1.2], [0.68, 1.2], [0.59, 1.72], [-0.59, 1.72]]); garis(k, [[-0.35, 1.2], [0.02, 1.42]], HITAM, 0.016); garis(k, [[0.1, 1.2], [0.47, 1.42]], HITAM, 0.016);
  if (judul) { k.kotak(-0.6, 1.6, 1.2, 0.11, '#111'); k.teks(judul, 0, 1.655, 0.07, '#fff'); }
  k.kotak(-0.68, 0.62, 1.36, 0.15, '#22262a', 0.03); for (let y = 0.645; y < 0.76; y += 0.03) k.kotak(-0.4, y, 0.8, 0.012, '#8b9197');
  for (const s of [-1, 1]) { lampu(k, s * 0.54 - 0.12, 0.635, 0.24, 0.12); k.kotak(s * 0.69 - 0.03, 0.635, 0.06, 0.12, '#f08a24', 0.01); }
  k.kotak(-0.76, 0.34, 1.52, 0.17, '#2b2f34', 0.03); pelat(k, nomor, 0, 0.45, umum, 0.42);
};
const ekorCarry = (k: Kuas, c: string, bawah: string, nomor: string, umum: boolean) => { k.rata(c); k.pita(-1, 0.8, bawah); jendela(k, [[-0.62, 1.12], [0.62, 1.12], [0.56, 1.66], [-0.56, 1.66]]); for (const s of [-1, 1]) { k.kotak(s * 0.68 - 0.06, 0.66, 0.12, 0.34, '#c3202a', 0.02); k.kotak(s * 0.68 - 0.06, 0.77, 0.12, 0.1, '#f08a24'); } garis(k, [[-0.6, 1.05], [-0.6, 0.55], [0.6, 0.55], [0.6, 1.05]]); pelat(k, nomor, 0, 0.72, umum, 0.42); };
export const Angkot: React.FC<K> = ({c = '#4aa6de', jarak, lit}) => {
  const hijau = '#1d8f66', kuning = '#f2d21f';
  return (
    <group>
      <Bodi id={`angkot-${c}`} lit={lit} rows={[...HIDUNG, [0.95, 0.22, 1.05, 1.83, 0.78, 0.65], [0.5, 0.22, 1.05, 1.88, 0.78, 0.65], [-1.6, 0.22, 1.05, 1.88, 0.78, 0.65], [-1.82, 0.23, 1.05, 1.79, 0.775, 0.65], [-1.92, 0.25, 1.02, 1.5, 0.77, 0.66], [-1.97, 0.32, 0.9, 0.96, 0.74, 0.66]]} cat={{
        sisi: (k, kiri) => {
          k.rata(c); k.pita(-1, 0.72, hijau); k.pita(0.72, 0.8, kuning); teduh(k);
          jendela(k, [[1.36, 1.12], [1.02, 1.62], [0.62, 1.66], [0.62, 1.12]]); garis(k, [[1.42, 1.04], [1.4, 0.35], [0.56, 0.33], [0.56, 1.72]]); k.kotak(0.64, 0.94, 0.14, 0.035, HITAM, 0.01);
          const w: Titik[] = [[[-0.42, 1.12], [-0.42, 1.64], [-1.12, 1.64], [-1.12, 1.12]], [[-1.22, 1.12], [-1.22, 1.64], [-1.7, 1.6], [-1.72, 1.12]]]; w.forEach((p) => { jendela(k, p); garis(k, [...p, p[0]], '#0e6b4c', 0.022); });
          garis(k, [[-0.77, 1.12], [-0.77, 1.64]], '#c9ced2', 0.018);
          if (kiri) { // the sliding door stands open, as always: a dark cabin, a bench, the step
            k.kotak(-0.28, 0.36, 0.78, 1.32, '#101316', 0.05); k.kotak(-0.24, 0.72, 0.4, 0.12, '#7a2f34', 0.03); k.kotak(-0.24, 0.84, 0.09, 0.4, '#8c383d', 0.03); garis(k, [[0.4, 0.95], [0.4, 1.4]], '#d8dcdf', 0.022); k.kotak(-0.28, 0.33, 0.78, 0.05, '#c9ced2');
          } else { const p: Titik = [[0.46, 1.12], [0.46, 1.64], [-0.32, 1.64], [-0.32, 1.12]]; jendela(k, p); garis(k, [...p, p[0]], '#0e6b4c', 0.022); }
          k.teks('ANGKUTAN KOTA', -1.0, 0.94, 0.105, '#16202b'); [1.36, -1.08].forEach((x) => lubang(k, x, 0.29));
        }, depan: (k) => mukaCarry(k, c, hijau, 'D 1913 UB', true, 'ST. HALL - PASAR'), belakang: (k) => ekorCarry(k, c, hijau, 'D 1913 UB', true)}} />
      <Empat x={[1.36, -1.08]} z={0.78} r={0.29} jarak={jarak} velg="kaleng" lengkung={hijau} /><Spion p={[1.3, 1.16, 0.77]} c={HITAM} besar={1.1} />
      <Pipa a={[-2.06, 0.42, -0.7]} b={[-2.06, 0.42, 0.7]} r={0.028} c="#c9ced2" m={0.6} />{[-0.6, 0.6].map((z) => <Pipa key={z} a={[-1.9, 0.42, z]} b={[-2.06, 0.42, z]} r={0.02} c="#8b9197" />)}
    </group>
  );
};
// an open load bed: floor, ribbed walls, top rail
const Bak: React.FC<{x0: number; x1: number; y: number; h: number; w: number; c: string; rusuk: number; rel?: string; tebal?: number}> = ({x0, x1, y, h, w, c, rusuk, rel = c, tebal = 0.05}) => {
  const L = x1 - x0, xm = (x0 + x1) / 2;
  return (
    <group>
      <Box p={[xm, y - 0.03, 0]} s={[L, 0.08, w]} c="#3a3d42" />
      {[1, -1].map((s) => <group key={s}><Box p={[xm, y + h / 2, s * (w / 2 - tebal / 2)]} s={[L, h, tebal]} c={c} r={0.45} /><Box p={[xm, y + h - 0.02, s * (w / 2)]} s={[L + 0.02, 0.07, 0.05]} c={rel} r={0.45} /><Box p={[xm, y + 0.03, s * (w / 2)]} s={[L + 0.02, 0.07, 0.05]} c={rel} r={0.45} />
        {Array.from({length: rusuk + 1}, (_, i) => <Box key={i} p={[x0 + 0.03 + (i * (L - 0.06)) / rusuk, y + h / 2, s * (w / 2)]} s={[0.055, h, 0.055]} c={rel} r={0.45} />)}</group>)}
      {[x0 + tebal / 2, x1 - tebal / 2].map((x) => <Box key={x} p={[x, y + h / 2, 0]} s={[tebal, h, w - 0.02]} c={c} r={0.45} />)}
    </group>
  );
};
const Tabung3kg: React.FC<{x: number; y: number; z: number}> = ({x, y, z}) => <group position={[x, y, z]}><Silinder p={[0, 0.13, 0]} r={0.125} l={0.16} c="#8fc13a" m={0.1} /><Bola p={[0, 0.205, 0]} s={[0.125, 0.07, 0.125]} c="#8fc13a" /><Bola p={[0, 0.055, 0]} s={[0.125, 0.06, 0.125]} c="#8fc13a" /><mesh position={[0, 0.305, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.07, 0.013, 8, 20]} /><Mat c="#7fae30" /></mesh><Silinder p={[0, 0.275, 0]} r={0.022} l={0.06} c="#d8b04a" /></group>;
export const Pikap: React.FC<K & {gas?: boolean}> = ({c, jarak, lit, gas = false}) => {
  const w = c ?? (gas ? '#c9262e' : '#eceeed'), y = 0.72;
  return (
    <group>
      <Bodi id={`pikap-${w}`} lit={lit} rows={[...HIDUNG, [0.95, 0.22, 1.05, 1.8, 0.78, 0.65], [0.72, 0.22, 1.05, 1.82, 0.78, 0.65], [0.44, 0.22, 1.05, 1.8, 0.78, 0.65]]} cat={{
        sisi: (k) => { k.rata(w); teduh(k); jendela(k, [[1.36, 1.12], [1.02, 1.62], [0.62, 1.66], [0.62, 1.12]]); garis(k, [[1.42, 1.04], [1.4, 0.35], [0.54, 0.33], [0.54, 1.72]]); k.kotak(0.64, 0.94, 0.14, 0.035, HITAM, 0.01); lubang(k, 1.36, 0.29); },
        depan: (k) => mukaCarry(k, w, w, gas ? 'AA 9183 J' : 'AB 8231 KA', gas), belakang: (k) => { k.rata(w); jendela(k, [[-0.55, 1.2], [0.55, 1.2], [0.5, 1.64], [-0.5, 1.64]]); }}} />
      <Bak x0={-2.12} x1={0.38} y={y} h={0.36} w={1.62} c={w} rusuk={gas ? 6 : 3} /><Box p={[-0.8, 0.52, 0]} s={[2.7, 0.16, 0.8]} c="#26292d" />
      {[1, -1].map((s) => <group key={s}><Box p={[-2.15, 0.62, s * 0.66]} s={[0.05, 0.12, 0.24]} c="#c3202a" /><Lengkung x={-1.15} z={s * 0.78} r={0.29} c={w} t={0.03} /></group>)}<Box p={[-2.16, 0.6, 0]} s={[0.02, 0.13, 0.42]} c={gas ? '#f2c61f' : '#f5f5f2'} />
      <Empat x={[1.36, -1.15]} z={0.79} r={0.29} jarak={jarak} velg="kaleng" /><Spion p={[1.3, 1.16, 0.77]} c={HITAM} besar={1.1} />
      {gas ? <>
        {[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [0, 1, 2, 3, 4].flatMap((j) => (i + j * 3 === 5 ? [0] : [0, 1]).map((l) => <Tabung3kg key={`${i}${j}${l}`} x={-1.95 + i * 0.29} y={y + 0.02 + l * 0.33} z={-0.58 + j * 0.29} />)))}
        {[1, -1].map((s) => <group key={s}>{[0, 1, 2, 3, 4, 5, 6].map((i) => <Pipa key={i} a={[-2.1 + i * 0.41, 1.06, s * 0.79]} b={[-2.1 + i * 0.41, 1.66, s * 0.79]} r={0.016} c={w} />)}{[1.36, 1.66].map((q) => <Pipa key={q} a={[-2.1, q, s * 0.79]} b={[0.36, q, s * 0.79]} r={0.018} c={w} />)}</group>)}
        {[1.36, 1.66].map((q) => <Pipa key={q} a={[-2.1, q, -0.79]} b={[-2.1, q, 0.79]} r={0.018} c={w} />)}
      </> : <>{[-0.6, 0.6].map((z) => <Pipa key={z} a={[0.33, 1.05, z]} b={[0.33, 1.72, z]} r={0.02} />)}<Pipa a={[0.33, 1.72, -0.6]} b={[0.33, 1.72, 0.6]} r={0.02} /><Pipa a={[0.33, 1.4, -0.6]} b={[0.33, 1.4, 0.6]} r={0.014} /></>}
    </group>
  );
};

// ------------------------------------------------------------------ the bajaj
export const Bajaj: React.FC<K> = ({c = '#1f78c8', jarak, lit}) => (
  <group>
    <Bodi id={`bajaj-${c}`} lit={lit} r={0.08} rows={[[1.16, 0.5, 0.66, 0.7, 0.2, 0.17], [1.1, 0.44, 0.82, 0.88, 0.32, 0.28], [0.95, 0.38, 0.94, 1.0, 0.45, 0.41], [0.72, 0.3, 0.97, 1.03, 0.55, 0.51], [0.5, 0.26, 0.9, 0.93, 0.61, 0.58], [0.2, 0.24, 0.8, 0.83, 0.635, 0.61], [-0.4, 0.24, 0.84, 0.87, 0.645, 0.62], [-1.2, 0.26, 0.9, 0.93, 0.645, 0.62], [-1.3, 0.32, 0.86, 0.89, 0.62, 0.59]]} cat={{
      sisi: (k) => { k.rata(c); teduh(k); garis(k, [[0.52, 0.9], [0.5, 0.3]]); garis(k, [[-0.12, 0.8], [-0.12, 0.28]]); k.pita(0.58, 0.61, 'rgba(255,255,255,0.35)', -1.4, 0.5); k.kotak(-0.98, 0.3, 0.5, 0.3, 'rgba(0,0,0,0.28)', 0.05); k.teks('BAJAJ', 0.2, 0.62, 0.13, '#f4f6f7'); lubang(k, -0.88, 0.21); },
      depan: (k) => { k.rata(c); k.garis(-0.19, 0.58, 0.38, 0.32, 'rgba(0,0,0,0.3)', 0.01, 0.05); for (const s of [-1, 1]) lampu(k, s * 0.33 - 0.075, 0.68, 0.15, 0.14); pelat(k, 'B 1207 KQ', 0, 0.8, true, 0.3); }, belakang: (k) => { k.rata(c); for (const s of [-1, 1]) k.kotak(s * 0.5 - 0.06, 0.6, 0.12, 0.1, '#c3202a', 0.02); pelat(k, 'B 1207 KQ', 0, 0.62, true, 0.3); }}} />
    {/* the black hood, closed at the back and open at the sides */}
    <Panel p={[[0.56, 1.6], [0.3, 1.69], [-0.6, 1.72], [-1.18, 1.66], [-1.33, 1.42], [-1.32, 0.9], [-1.16, 0.9], [-1.16, 1.34], [-1.04, 1.56], [-0.5, 1.62], [0.3, 1.6]]} w={1.27} c="#1c1a22" kasar={0.85} tumpul={0.03} />
    {[1, -1].map((s) => <group key={s}>
      <Panel p={[[-0.72, 1.62], [-1.2, 1.62], [-1.29, 1.4], [-1.28, 0.9], [-0.8, 0.9], [-0.84, 1.3]]} w={0.03} z={s * 0.615} c="#1c1a22" kasar={0.85} tumpul={0.008} /><Pipa a={[0.74, 0.98, s * 0.52]} b={[0.5, 1.62, s * 0.52]} r={0.024} c={c} /><Pipa a={[-0.14, 0.84, s * 0.6]} b={[-0.16, 1.64, s * 0.58]} r={0.02} />
      <Lengkung x={-0.88} z={s * 0.62} r={0.21} c={c} t={0.03} /><Roda x={-0.88} z={s * 0.57} r={0.21} w={0.11} jarak={jarak} velg="kaleng" />
    </group>)}
    <mesh position={[0.62, 1.29, 0]} rotation={[0, Math.PI / 2, 0]}><group rotation={[-0.36, 0, 0]}><mesh><planeGeometry args={[1.0, 0.66]} /><meshStandardMaterial color="#9fb9c8" transparent opacity={0.35} roughness={0.08} side={2} /></mesh><mesh position={[0, 0.27, 0.005]}><planeGeometry args={[1.0, 0.09]} /><Mat c="#f2c61f" /></mesh></group></mesh>
    <Pipa a={[0.5, 1.6, -0.52]} b={[0.5, 1.6, 0.52]} r={0.024} c={c} /><Pipa a={[0.74, 0.98, -0.52]} b={[0.74, 0.98, 0.52]} r={0.024} c={c} />
    {/* front wheel and mudguard, handlebar, the two benches */}
    <Panel p={[[1.36, 0.42], [1.2, 0.5], [0.98, 0.5], [0.8, 0.36], [0.86, 0.34], [1.0, 0.44], [1.18, 0.44], [1.33, 0.36]]} w={0.26} c={HITAM} /><Roda x={1.08} r={0.21} w={0.11} jarak={jarak} velg="kaleng" /><Pipa a={[0.98, 0.5, 0]} b={[1.08, 0.22, 0]} r={0.03} c="#4a4e54" />
    <Pipa a={[0.6, 1.02, -0.26]} b={[0.6, 1.02, 0.26]} r={0.016} /><Box p={[0.08, 0.92, 0]} s={[0.32, 0.12, 0.6]} c="#2a2c30" r={0.9} /><Box p={[-0.72, 0.93, 0]} s={[0.46, 0.14, 1.1]} c="#7b2a30" r={0.9} /><Box p={[-1.02, 1.2, 0]} s={[0.12, 0.5, 1.1]} c="#7b2a30" r={0.9} /><Spion p={[0.68, 1.2, 0.54]} c={HITAM} />
  </group>
);

// ------------------------------------------------------------------ trucks: one cab, several bodies
const KABIN: Potong[] = [[2.98, 0.42, 1.2, 1.27, 0.9, 0.86], [2.93, 0.4, 1.23, 1.4, 0.945, 0.9], [2.72, 0.4, 1.24, 2.02, 0.96, 0.85], [2.55, 0.4, 1.24, 2.19, 0.96, 0.83], [1.9, 0.4, 1.24, 2.25, 0.96, 0.83], [1.38, 0.4, 1.24, 2.22, 0.96, 0.83]];
const RT = 0.39;
const Truk: React.FC<K & {id: string; nomor: string; belakang?: number[]; judul?: string; bemper?: string; ekor?: number; children: React.ReactNode}> = ({id, c = '#f0bf2c', jarak, lit, nomor, belakang = [-1.45], judul, bemper = '#e9ebec', ekor = -3.05, children}) => (
  <group>
    <Bodi id={`truk-${id}-${c}`} lit={lit} rows={KABIN} cat={{
      sisi: (k) => { k.rata(c); teduh(k); jendela(k, [[2.62, 1.34], [2.44, 2.02], [1.78, 2.06], [1.78, 1.34]]); garis(k, [[2.7, 1.26], [2.62, 0.7], [1.68, 0.62], [1.68, 2.12], [2.42, 2.1]]); k.kotak(1.74, 1.14, 0.17, 0.045, HITAM, 0.015); k.kotak(2.76, 1.04, 0.12, 0.1, '#f08a24', 0.02); lubang(k, 2.12, RT); k.pita(0.1, 0.52, '#23262a', 1.2, 1.68); },
      depan: (k) => {
        k.rata(c); jendela(k, [[-0.84, 1.32], [0.84, 1.32], [0.76, 2.04], [-0.76, 2.04]]); for (const s of [-0.62, 0.06]) garis(k, [[s, 1.33], [s + 0.5, 1.48]], HITAM, 0.02); if (judul) k.teks(judul, 0, 1.94, judul.length > 9 ? 0.085 : 0.11, '#f5f5f2');
        k.kotak(-0.6, 1.17, 1.2, 0.05, HITAM, 0.01); k.kotak(-0.62, 0.84, 1.24, 0.24, '#1f2226', 0.03); for (let y = 0.87; y < 1.05; y += 0.05) k.kotak(-0.58, y, 1.16, 0.02, '#a9afb4');
        for (const s of [-1, 1]) { k.kotak(s * 0.74 - 0.14, 0.82, 0.28, 0.24, '#24282c', 0.04); lampu(k, s * 0.74 - 0.12, 0.85, 0.24, 0.17); } k.kotak(-0.94, 0.42, 1.88, 0.32, bemper, 0.04); for (const s of [-1, 1]) k.kotak(s * 0.68 - 0.13, 0.52, 0.26, 0.1, '#f08a24', 0.02); pelat(k, nomor, 0, 0.58, true, 0.46);
      }, belakang: (k) => { k.rata(c); jendela(k, [[-0.4, 1.5], [0.4, 1.5], [0.4, 1.95], [-0.4, 1.95]]); }}} />
    {[0.42, -0.42].map((z) => <Box key={z} p={[(1.6 + ekor) / 2, 0.68, z]} s={[1.6 - ekor, 0.17, 0.09]} c="#26292d" m={0.3} />)}<Silinder p={[0.75, 0.62, 0.72]} r={0.21} l={0.75} sumbu="x" c="#4a4e54" /><Box p={[0.7, 0.6, -0.72]} s={[0.6, 0.34, 0.36]} c="#33373c" />
    {[1, -1].map((s) => <group key={s}><Roda x={2.12} z={s * 0.83} r={RT} w={0.24} jarak={jarak} velg="truk" /><Lengkung x={2.12} z={s * 0.94} r={RT} c={c} t={0.03} />{belakang.map((x) => <group key={x}><Roda x={x} z={s * 0.86} r={RT} w={0.23} jarak={jarak} velg="truk" /><Roda x={x} z={s * 0.61} r={RT} w={0.23} jarak={jarak} velg="truk" /></group>)}
      <Box p={[ekor + 0.02, 0.62, s * 0.72]} s={[0.05, 0.14, 0.32]} c="#c3202a" /><group position={[2.62, 1.62, s * 1.12]}><Box p={[0, 0, 0]} s={[0.06, 0.36, 0.2]} c={HITAM} /><Pipa a={[0, 0.16, 0]} b={[-0.05, 0.3, -s * 0.24]} r={0.014} /></group></group>)}
    {belakang.map((x) => <Silinder key={x} p={[x, RT, 0]} r={0.07} l={1.3} sumbu="z" c="#33373c" />)}<Box p={[ekor, 0.5, 0]} s={[0.06, 0.14, 1.8]} c="#e9ebec" />{Array.from({length: 6}, (_, i) => <Box key={i} p={[ekor - 0.032, 0.5, -0.75 + i * 0.3]} s={[0.01, 0.12, 0.15]} c="#c3202a" />)}
    {children}
  </group>
);
export const TrukBak: React.FC<K> = (p) => <Truk {...p} c={p.c ?? '#f0bf2c'} id="bak" nomor="AB 8712 KA" judul="DOA IBU" bemper="#f0bf2c"><Bak x0={-3.05} x1={1.2} y={0.95} h={0.72} w={2.06} c={p.c ?? '#f0bf2c'} rusuk={8} />
  <Box p={[1.16, 1.98, 0]} s={[0.07, 0.62, 1.7]} c={p.c ?? '#f0bf2c'} />{[-3.1].map((x) => <Box key={x} p={[x, 1.3, 0]} s={[0.012, 0.05, 1.7]} c="#c3202a" />)}</Truk>;
export const TrukBoks: React.FC<K> = (p) => <Truk {...p} c={p.c ?? '#2f66b0'} id="boks" nomor="B 9045 KXT"><Box p={[-0.92, 1.93, 0]} s={[4.26, 2.05, 2.06]} c="#eceeed" r={0.4} m={0.1} />
  {[0.92, 2.94].flatMap((y) => [1, -1].map((s) => <Box key={`${y}${s}`} p={[-0.92, y, s * 1.03]} s={[4.3, 0.07, 0.03]} c="#b3b9bd" m={0.4} />))}{[-3.05, 1.21].flatMap((x) => [1, -1].map((s) => <Box key={`${x}${s}`} p={[x, 1.93, s * 1.03]} s={[0.06, 2.08, 0.04]} c="#b3b9bd" m={0.4} />))}
  {[1, -1].map((s) => <Box key={s} p={[-0.92, 1.25, s * 1.035]} s={[4.18, 0.2, 0.01]} c={p.c ?? '#2f66b0'} />)}<Box p={[-3.06, 1.93, 0]} s={[0.012, 1.95, 0.02]} c="#6f757b" />{[-0.22, 0.22].map((z) => <Pipa key={z} a={[-3.09, 1.0, z]} b={[-3.09, 2.88, z]} r={0.014} c="#8b9197" />)}</Truk>;
const SAMPAH = ['#2f3338', '#3d6b3f', '#c8b48a', '#dfe3e5', '#7a5a3a', '#4b7fb5', '#d8b23a'];
export const TrukSampah: React.FC<K> = (p) => <Truk {...p} c={p.c ?? '#c9302c'} id="sampah" nomor="AB 9012 PU"><Bak x0={-3.05} x1={1.2} y={0.95} h={1.12} w={2.06} c="#e2701f" rusuk={9} />
  {Array.from({length: 74}, (_, i) => <mesh key={i} position={[-2.8 + ((i * 0.618034) % 1) * 3.75, 1.96 + rand(i + 3) * 0.32 - Math.abs(((i * 0.7548777) % 1) - 0.5) * 0.35, (((i * 0.7548777) % 1) - 0.5) * 1.7]} rotation={[rand(i) * 6, rand(i + 5) * 6, 0]} scale={[1, 0.7, 0.9]} castShadow><icosahedronGeometry args={[0.17 + rand(i + 9) * 0.14, 1]} /><meshStandardMaterial color={SAMPAH[i % SAMPAH.length]} roughness={0.85} flatShading /></mesh>)}</Truk>;
export const TrukTangki: React.FC<K> = (p) => <Truk {...p} c={p.c ?? '#d32a2e'} id="tangki" nomor="B 9617 SFV" belakang={[-1.2, -2.2]} ekor={-3.3} judul="MUDAH TERBAKAR">
  <group position={[-1.05, 1.68, 0]} scale={[1, 0.86, 1.08]}><Silinder p={[0, 0, 0]} r={0.93} l={4.1} sumbu="x" c="#f1f2f0" m={0.25} kasar={0.3} n={44} />{[1, -1].map((s) => <Bola key={s} p={[s * 2.05, 0, 0]} s={[0.17, 0.93, 0.93]} c={s > 0 ? '#d32a2e' : '#e3e5e4'} m={0.25} kasar={0.3} />)}<Silinder p={[1.6, 0, 0]} r={0.935} l={0.95} sumbu="x" c="#d32a2e" m={0.25} kasar={0.3} n={44} />{[-1.9, -0.8, 0.35, 1.1].map((x) => <Silinder key={x} p={[x, 0, 0]} r={0.945} l={0.05} sumbu="x" c="#c4c8ca" m={0.4} n={44} />)}</group>
  {[-2.1, -0.95, 0.2].map((x) => <Silinder key={x} p={[x, 2.52, 0]} r={0.25} l={0.12} c="#c4c8ca" m={0.4} />)}{[1, -1].map((s) => <group key={s}><Box p={[-1.05, 2.5, s * 0.42]} s={[3.9, 0.03, 0.2]} c="#8b9197" /><Pipa a={[-3.0, 2.86, s * 0.52]} b={[0.9, 2.86, s * 0.52]} r={0.016} c="#c4c8ca" />{[-3, -1.7, -0.4, 0.9].map((x) => <Pipa key={x} a={[x, 2.5, s * 0.52]} b={[x, 2.86, s * 0.52]} r={0.014} c="#c4c8ca" />)}</group>)}
  <Box p={[-1.05, 0.9, 0]} s={[4.2, 0.14, 1.0]} c="#33373c" />{[0, 1, 2, 3, 4, 5].map((i) => <Box key={i} p={[-3.22, 0.95 + i * 0.28, 0]} s={[0.04, 0.035, 0.4]} c="#c4c8ca" />)}
</Truk>;

// ------------------------------------------------------------------ buses (the train kit's body: boxes on wheels, 12 m long)
const busSec = (x: number, y0: number, y1: number, hw: number): Sec => ({x, hw, y0, y1, rz: 0.22, ry: 0.2});
const Bus: React.FC<K & {id: string; tinggi: number; sisi: (k: Kuas) => void; depan: (k: Kuas) => void; belakang: (k: Kuas) => void; roda: number[]; ac?: string; children?: React.ReactNode}> = ({id, tinggi: h, sisi, depan, belakang, roda, jarak, lit, ac = '#dfe3e5', children}) => (
  <group>
    <Badan id={`bus-${id}`} lit={lit} m={0.12} r={0.3} secs={[busSec(6, 0.36, h * 0.42, 1.12), busSec(5.94, 0.32, h * 0.62, 1.2), busSec(5.76, 0.3, h * 0.96, 1.24), busSec(5.5, 0.3, h, 1.25), busSec(-5.85, 0.3, h, 1.25), busSec(-6, 0.36, h - 0.12, 1.2)]} cat={{samping: (k) => { sisi(k); roda.forEach((x) => { k.g.fillStyle = '#0f1012'; k.g.beginPath(); k.g.arc(x, 0.48, 0.58, 0, 7); k.g.fill(); }); }, depan, belakang}} />
    <Box p={[-0.5, h + 0.1, 0]} s={[4.2, 0.24, 1.7]} c={ac} r={0.5} />{roda.map((x, i) => [1, -1].map((s) => <group key={`${x}${s}`}><Roda x={x} z={s * 1.125} r={0.48} w={0.28} jarak={jarak} velg="truk" />{i > 0 && <Roda x={x} z={s * 0.82} r={0.48} w={0.28} jarak={jarak} velg="truk" />}</group>))}
    <Box p={[0, 0.42, 0]} s={[11, 0.3, 1.5]} c="#17191c" shadow={false} />{[1, -1].map((s) => <group key={s}><Pipa a={[5.8, h - 0.28, s * 1.2]} b={[6.22, h - 0.42, s * 1.34]} r={0.025} /><Box p={[6.24, h - 0.68, s * 1.34]} s={[0.1, 0.5, 0.24]} c={HITAM} /></group>)}
    {lit && <pointLight position={[8, 1, 0]} intensity={90} distance={26} color="#fff2c8" />}{children}
  </group>
);
const lampuBus = (z: number, y: number) => <>{[1, -1].map((s) => <group key={s}><Box p={[5.97, y, s * z]} s={[0.06, 0.13, 0.4]} c="#f4f7f8" e="#fff2cc" ei={0.9} /><Box p={[-6.0, y + 0.3, s * 1.02]} s={[0.05, 0.42, 0.16]} c="#c3202a" e="#ff2a1a" ei={0.25} /></group>)}</>;
export const BusKota: React.FC<K> = (p) => (
  <Bus {...p} id="kota" tinggi={3.25} roda={[3.35, -2.75]} sisi={(k) => {
    k.rata('#f1f3f4'); k.pita(-1, 0.72, '#1c56b0'); k.pita(3.0, 5, '#e3e7e9'); k.bidang([[6.2, 0], [3.9, 0], [4.9, 3.4], [6.2, 3.4]], '#1c62c4'); for (const [a, c] of [[-1.6, '#1c62c4'], [-2.2, '#36b3e0'], [-2.8, '#1c62c4']] as const) k.bidang([[a, 0.3], [a - 0.36, 0.3], [a - 1.6, 1.75], [a - 0.36, 3.2], [a, 3.2], [a - 1.24, 1.75]], c);
    k.kotak(-5.7, 1.5, 11.0, 1.25, '#171c22', 0.08); for (let x = -5.6; x < 5; x += 1.36) k.kaca(x, 1.56, 1.28, 1.13, 0.06);
    for (const x of [1.55, -1.25]) { k.kotak(x - 0.72, 0.42, 1.44, 2.4, '#22282e', 0.05); for (const s of [-1, 1]) { k.garis(x + (s - 1) * 0.35 + 0.02, 0.48, 0.66, 2.28, '#d6dbde', 0.04, 0.04); k.kaca(x + (s - 1) * 0.35 + 0.07, 0.62, 0.56, 2.05, 0.04); } } k.teks('BUS KOTA', 0.15, 1.12, 0.2, '#1c56b0');
  }} depan={(k) => { k.rata('#1c62c4'); k.kotak(-1.12, 1.3, 2.24, 1.85, '#12161b', 0.14); k.kaca(-1.06, 1.36, 2.12, 1.36, 0.1, '#1d2832'); k.kotak(-0.8, 2.78, 1.6, 0.26, '#0a0c0e', 0.03); k.teks('1  BLOK M - KOTA', 0, 2.91, 0.15, '#ff9a3a'); k.kotak(-1.2, 0.78, 2.4, 0.04, '#9fd4ee'); k.kotak(-1.15, 0.5, 0.5, 0.2, '#0f1216', 0.05); k.kotak(0.65, 0.5, 0.5, 0.2, '#0f1216', 0.05); pelat(k, 'B 7095 TGN', 0, 0.52, true, 0.52); }}
    belakang={(k) => { k.rata('#1c62c4'); k.kaca(-0.9, 1.85, 1.8, 0.95, 0.1); k.kotak(-0.8, 0.8, 1.6, 0.75, '#164c98', 0.06); for (let y = 0.88; y < 1.5; y += 0.09) k.kotak(-0.7, y, 1.4, 0.035, '#0f3a78'); pelat(k, 'B 7095 TGN', 0, 0.55, true, 0.52); }}>{lampuBus(0.88, 0.62)}</Bus>
);
export const BusAntarkota: React.FC<K> = (p) => (
  <Bus {...p} id="antarkota" tinggi={3.6} roda={[3.5, -2.9]} ac="#f1f3f4" sisi={(k) => {
    k.rata('#f4f5f4'); k.pita(-1, 0.55, '#b3222b'); k.bidang([[-6.2, 0.55], [-6.2, 3.7], [-4.9, 3.7], [-2.6, 1.7], [1.5, 0.95], [6.2, 0.75], [6.2, 0.55]], '#d3322f'); k.bidang([[-4.9, 3.7], [-4.3, 3.7], [-2.2, 1.78], [1.6, 1.05], [6.2, 0.82], [6.2, 0.75], [1.5, 0.95], [-2.6, 1.7]], '#f29a2a');
    k.kotak(-5.75, 1.82, 11.35, 1.25, '#12171c', 0.12); for (let x = -5.65; x < 5.2; x += 1.55) k.kaca(x, 1.88, 1.48, 1.13, 0.06); for (const x of [-4.4, -1.4, -0.3, 0.8, 1.9]) k.garis(x - 0.5, 0.62, 1.0, 0.75, 'rgba(0,0,0,0.25)', 0.018, 0.03);
    k.kotak(4.35, 0.5, 0.85, 2.55, '#20262c', 0.06); k.kaca(4.42, 1.25, 0.71, 1.7, 0.05); k.teks('ANTARKOTA', 1.4, 1.52, 0.34, '#b3222b', true);
  }} depan={(k) => { k.rata('#f4f5f4'); k.pita(-1, 0.55, '#b3222b'); k.kotak(-1.16, 1.18, 2.32, 2.2, '#0f1317', 0.2); k.kaca(-1.08, 1.26, 2.16, 1.5, 0.14, '#1d2832'); k.garis(-0.002, 1.26, 0.004, 1.5, '#0b0d10', 0.03); k.kotak(-0.85, 2.92, 1.7, 0.3, '#0a0c0e', 0.04); k.teks('JAKARTA - YOGYA', 0, 3.07, 0.135, '#ffd23a'); k.bidang([[-1.3, 0.75], [0, 0.95], [1.3, 0.75], [1.3, 0.85], [0, 1.05], [-1.3, 0.85]], '#d3322f'); pelat(k, 'AB 7284 AS', 0, 0.55, true, 0.52); }}
    belakang={(k) => { k.rata('#d3322f'); k.kaca(-1.0, 2.0, 2.0, 1.1, 0.12); k.teks('UTAMAKAN SELAMAT', 0, 1.55, 0.135, '#fff'); k.kotak(-0.85, 0.75, 1.7, 0.6, '#a3232a', 0.06); for (let y = 0.82; y < 1.3; y += 0.09) k.kotak(-0.75, y, 1.5, 0.035, '#5f1217'); pelat(k, 'AB 7284 AS', 0, 0.52, true, 0.52); }}>{lampuBus(0.85, 0.72)}</Bus>
);
