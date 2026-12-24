import {useMemo} from 'react';
import * as THREE from 'three';
import {V3, rand} from '../core';
import {Baris, ambil, lembar, lonjong, sekali} from './bentuk';
import {Bahan, Kain, Rupa, Tokoh, TokohProps} from './tokoh';
import {COKLAT} from './wajah';

// The cast of the railway world: ten people told apart by their outline alone, and four ordinary ones (pemuda, gadis,
// bapak, ibu) whose clothes take any colours. Generic clothes, no company logos.
// <Pemeran siapa="ibu_pedagang" pose="melambai" expr="senang" frame={frame} position={[x, y, z]} rotationY={ry} />

const kancing = (k: Kain, c: string, tepi: string, dari = 0.88) => { for (let y = dari; y < 1.27; y += 0.075) { k.bulat(0, y, 0.0078, tepi); k.bulat(0, y, 0.0064, c); } };
const plaket = (k: Kain, c: string, g: string) => { k.kotak(-0.017, 0.7, 0.034, 0.7, c); for (const x of [-0.017, 0.017]) k.garis([[x, 0.7], [x, 1.36]], g, 0.002); };
const saku = (k: Kain, s: number, c: string, g: string, y = 1.045) => {
  const x = s * 0.088 - 0.043;
  k.bingkai(x, y, 0.086, 0.09, g); k.bidang([[x - 0.003, y + 0.095], [x + 0.089, y + 0.095], [x + 0.089, y + 0.073], [x + 0.043, y + 0.057], [x - 0.003, y + 0.073]], c);
  k.garis([[x - 0.003, y + 0.095], [x + 0.089, y + 0.095], [x + 0.089, y + 0.073], [x + 0.043, y + 0.057], [x - 0.003, y + 0.073], [x - 0.003, y + 0.095]], g, 0.0028); k.bulat(x + 0.043, y + 0.068, 0.005, '#f7fbff');
};
// a high-visibility vest painted over the shirt: V neck, zip, silver bands
const rompi = (k: Kain, depan: boolean, c: string) => {
  const p = '#dfe4e6', tepi = '#b8480c';
  k.kotak(-0.4, 0.7, 0.8, 0.8, c);
  if (depan) { k.bidang([[-0.075, 1.4], [0.075, 1.4], [0, 1.16]], 'rgba(0,0,0,1)'); }
  for (const y of [0.9, 1.02]) { k.kotak(-0.4, y, 0.8, 0.036, p); k.garis([[-0.4, y], [0.4, y]], tepi, 0.002); k.garis([[-0.4, y + 0.036], [0.4, y + 0.036]], tepi, 0.002); }
  for (const s of [-1, 1]) k.kotak(s * 0.115 - 0.017, 1.056, 0.034, 0.4, p);
  if (depan) k.garis([[0, 0.7], [0, 1.16]], '#3a3d42', 0.005);
};
const leherV = (k: Kain, c: string) => k.bidang([[-0.078, 1.4], [0.078, 1.4], [0, 1.155]], c);
// seven-petalled flowers scattered over cloth
const bunga = (k: Kain, x0: number, y0: number, w: number, h: number, n: number, r: number, warna: string[], inti: string) => {
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i * 0.618034) % 1) * w, y = y0 + (((i + 0.5) / n) % 1) * h, c = warna[i % warna.length], q = r * (0.75 + rand(i) * 0.5);
    for (let j = 0; j < 6; j++) k.bulat(x + Math.cos(j * 1.047 + i) * q * 0.62, y + Math.sin(j * 1.047 + i) * q * 0.62, q * 0.42, c);
    k.bulat(x, y, q * 0.34, inti);
  }
};
const Kotak: React.FC<{p: V3; s: V3; r?: V3; b: Bahan[keyof Bahan]}> = ({p, s, r, b}) => <mesh position={p} rotation={r} material={b} castShadow><boxGeometry args={s} /></mesh>;
const Batang: React.FC<{p: V3; l: number; r: number; r2?: number; rot?: V3; b: Bahan[keyof Bahan]}> = ({p, l, r, r2 = r, rot, b}) => <mesh position={p} rotation={rot} material={b} castShadow><cylinderGeometry args={[r2, r, l, 18]} /></mesh>;
const Bola: React.FC<{p: V3; s: V3 | number; b: Bahan[keyof Bahan]}> = ({p, s, b}) => <mesh position={p} scale={s} material={b} castShadow><sphereGeometry args={[1, 18, 14]} /></mesh>;

// a flat strap through points, w wide
const Tali: React.FC<{titik: V3[]; w: number; b: Bahan[keyof Bahan]}> = ({titik, w, b}) => {
  const g = useMemo(() => { const c = new THREE.CatmullRomCurve3(titik.map((q) => new THREE.Vector3(...q))); return lembar((u, v) => { const q = c.getPoint(Math.min(Math.max(v, 0), 1)); return [q.x + (u - 0.5) * w, q.y, q.z]; }, 2, 24); }, []);  // eslint-disable-line react-hooks/exhaustive-deps
  return <mesh geometry={g} material={b} castShadow />;
};
// the sarong rolled over at the waist
const Gulungan: React.FC<{baris: Baris[]; b: Bahan[keyof Bahan]}> = ({baris, b}) => {
  const g = useMemo(() => { const [, x, z, c] = ambil(baris, 0.07); return lonjong([[0.808, x + 0.004, z + 0.004, c], [0.814, x + 0.015, z + 0.016, c], [0.829, x + 0.02, z + 0.021, c], [0.844, x + 0.015, z + 0.016, c], [0.85, x + 0.002, z + 0.002, c]], {e: 0.88}); }, [baris]);
  return <mesh geometry={g} material={b} castShadow />;
};

const T = 'rgba(60,90,125,0.6)', L = 'rgba(40,40,60,0.16)';
export const PEMERAN = {
  masinis: {
    nama: 'masinis', rambut: {gaya: 'cepak'}, topi: 'pet', topiC: ['#1c2742', '#131b30'], sabuk: '#17181b', jam: true, kaki: 'sepatu', bawah: {jenis: 'celana', c: '#232c44'},
    baju: {c: '#a9c8e8', lengan: 'pendek', lipit: '#98bbdf', kerah: '#b7d2ee', cat: (k, depan) => {
      k.lipatan('rgba(70,100,135,0.22)');
      if (!depan) { k.garis([[-0.16, 1.22], [0.16, 1.22]], T, 0.003); k.garis([[0, 1.22], [0, 0.8]], L, 0.004); return; }
      plaket(k, '#b7d2ee', T); kancing(k, '#f7fbff', T); saku(k, -1, '#9dbfe2', T); saku(k, 1, '#9dbfe2', T); k.kotak(-0.13, 1.15, 0.084, 0.024, '#1c2742'); k.teks('MASINIS', -0.088, 1.1612, 0.0125, '#fff');
    }},
    Badan: ({m, z}) => (
      <>
        {/* shoulder boards: navy, three gold bars */}
        {[1, -1].map((s) => (
          <group key={s} position={[s * 0.142, 1.283, -0.006]} rotation={[0, 0, s * -0.56]}>
            <Kotak p={[0, 0, 0]} s={[0.092, 0.01, 0.052]} b={m.navy} />{[0.012, 0.024, 0.036].map((x) => <Kotak key={x} p={[s * x, 0.0055, 0]} s={[0.0062, 0.003, 0.052]} b={m.emas} />)}<Batang p={[s * -0.03, 0.006, 0]} l={0.004} r={0.0065} b={m.emas} />
          </group>
        ))}
        {/* the identity card clipped to his left pocket, a pen, the radio on his belt */}
        <group position={[0.088, 1.06, z(0.088, 1.06) + 0.008]} rotation={[0.03, 0.42, 0]}>
          <Kotak p={[0, 0, 0]} s={[0.044, 0.06, 0.003]} b={m.gigi} /><Kotak p={[0, 0.02, 0.002]} s={[0.044, 0.014, 0.001]} b={m.navy} /><Kotak p={[-0.009, -0.004, 0.002]} s={[0.016, 0.02, 0.001]} b={m.kelopak} /><Kotak p={[0, 0.036, 0]} s={[0.01, 0.014, 0.004]} b={m.perak} />
        </group>
        <Batang p={[0.118, 1.134, z(0.118, 1.134) + 0.006]} l={0.036} r={0.0034} b={m.navy} />
        <Kotak p={[-0.172, 0.835, 0.02]} s={[0.03, 0.088, 0.046]} b={m.hitam} /><Batang p={[-0.172, 0.91, 0.007]} l={0.07} r={0.0055} r2={0.004} b={m.hitam} />
      </>
    ),
  },
  // the crossing keeper: thin, orange vest, whistle, a red flag
  petugas_palang: {
    nama: 'petugas_palang', tinggi: 1.03, bahu: 0.88, kulit: '#a9714a', kumis: true, rambut: {gaya: 'cepak'}, topi: 'kain', topiC: ['#2a4076', '#141d36', '#f08a24'], sabuk: '#17181b', kaki: 'bot', kakiC: '#1b1c1f', bawah: {jenis: 'celana', c: '#2a3350'},
    baju: {c: '#ef6a1f', lengan: 'panjang', lipit: '#24365f', kerah: '#2e4577', cat: (k, depan) => { rompi(k, depan, '#ef6a1f'); if (depan) leherV(k, '#2b4070'); }},
    Badan: ({m, z}) => (
      <>
        {[-1, 1].map((s) => <Kotak key={s} p={[s * 0.034, 1.235, z(0.034, 1.235) + 0.006]} s={[0.004, 0.17, 0.003]} r={[-0.32, 0, s * -0.4]} b={m.hitam} />)}
        <group position={[0, 1.148, z(0, 1.148) + 0.016]}><mesh rotation={[0, 0, Math.PI / 2]} material={m.perak}><cylinderGeometry args={[0.0145, 0.0145, 0.018, 18]} /></mesh><Kotak p={[0.004, 0.012, 0.014]} s={[0.014, 0.01, 0.026]} b={m.perak} /></group>
      </>
    ),
    Bawa: ({m}) => <group rotation={[0.5, 0, 0]}><Batang p={[0, 0.12, 0]} l={0.56} r={0.008} b={m.kayu} /><group position={[0, 0.3, 0]}>{[0, 1, 2, 3, 4, 5].map((i) => <Kotak key={i} p={[Math.sin(i * 1.1) * 0.012, 0, 0.025 + i * 0.044]} s={[0.005, 0.2, 0.047]} r={[0, Math.cos(i * 1.1) * 0.28, 0]} b={m.merah} />)}</group></group>,
  },
  // the market woman: round, a hijab, an apron, a basket of vegetables
  ibu_pedagang: {
    nama: 'ibu_pedagang', tinggi: 0.93, kepala: 1.06, bahu: 1.08, gemuk: 0.05, perut: 0.055, dada: 0.03, perempuan: true, pipi: true, kulit: '#c08a62', bibir: '#b4473f', rambut: {gaya: 'none'}, topi: 'hijab', topiC: ['#d9558a', '#8f2a55'], aksen: '#f2c230', celemek: true, kaki: 'sandal', kakiC: '#7a4a2c',
    bawah: {jenis: 'rok', c: '#3f6f8f', ujung: 0.92, cat: (k) => { k.kotak(0, 0, 1, 1, '#2f6f86'); bunga(k, 0, 0, 1, 1, 64, 0.034, ['#f3e3c2', '#f2a7b8'], '#f2c230'); k.kotak(0, 0, 1, 0.035, '#1f4f63'); }},
    baju: {c: '#2f8a86', lengan: 'panjang', lipit: '#246d6a', keluar: false, cat: (k, depan) => {
      k.lipatan(L);
      if (!depan) { k.kotak(-0.4, 0.83, 0.8, 0.03, '#f2c230'); k.bidang([[-0.004, 0.845], [-0.075, 0.9], [-0.08, 0.81]], '#e0ae1f'); k.bidang([[0.004, 0.845], [0.075, 0.9], [0.08, 0.81]], '#e0ae1f'); return; }
      k.kotak(-0.125, 0.7, 0.25, 0.42, '#f2c230', 0.02); k.bingkai(-0.115, 0.7, 0.23, 0.41, '#d39a12', 0.003);
    }},
    Badan: ({m, z}) => <Kotak p={[0, 0.87, z(0, 0.87) + 0.004]} s={[0.15, 0.085, 0.012]} r={[0.12, 0, 0]} b={m.jingga} />,
    lenganBawa: [-0.12, -1.35],
    Bawa: ({m}) => ( // the basket hangs from her bent forearm
      <group position={[0, -0.2, -0.05]}>
        <mesh material={m.anyam} castShadow><cylinderGeometry args={[0.155, 0.11, 0.15, 28, 1, true]} /></mesh><mesh position={[0, -0.074, 0]} material={m.anyam}><cylinderGeometry args={[0.11, 0.11, 0.004, 28]} /></mesh>
        {[-0.05, 0, 0.05, 0.075].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.kayu}><torusGeometry args={[0.134 + y * 0.29, y > 0.07 ? 0.009 : 0.004, 8, 36]} /></mesh>)}
        <mesh position={[0, 0.07, 0]} material={m.kayu} castShadow><torusGeometry args={[0.145, 0.008, 8, 28, Math.PI]} /></mesh>
        {[0, 1, 2, 3, 4].map((i) => <Bola key={i} p={[Math.cos(i * 1.3) * 0.075, 0.075, Math.sin(i * 1.3) * 0.075]} s={[0.047, 0.043, 0.047]} b={i % 2 ? m.merah : m.jingga} />)}
        {[0, 1, 2, 3, 4, 5].map((i) => <Bola key={`h${i}`} p={[-0.05 + Math.cos(i * 1.05) * 0.032, 0.13, 0.02 + Math.sin(i * 1.05) * 0.032]} s={[0.032, 0.055, 0.032]} b={m.hijau} />)}
        {[0, 1, 2].map((i) => <mesh key={`c${i}`} position={[0.07, 0.125, -0.03 + i * 0.03]} rotation={[0.2 * i - 0.2, 0, -0.5]} material={m.merah} castShadow><coneGeometry args={[0.011, 0.1, 10]} /></mesh>)}
      </group>
    ),
  },
  // the village father: a paunch under a vest, checked sarong, peci, moustache
  bapak_kampung: {
    nama: 'bapak_kampung', tinggi: 0.98, bahu: 1.05, gemuk: 0.035, perut: 0.095, kulit: '#a8714b', kerut: true, kumis: true, alis: '#3d3631', rambut: {gaya: 'cepak', c: '#3d3733'}, topi: 'peci', topiC: ['#1a1a1e', '#111'], aksen: '#2f6f4a', kaki: 'sandal', kakiC: '#2b3a52',
    bawah: {jenis: 'rok', c: '#5a2f3a', ujung: 0.95, cat: (k) => {
      k.kotak(0, 0, 1, 1, '#6d2f3c');
      for (let i = 0; i < 12; i++) { const x = i / 12; k.kotak(x, 0, 0.034, 1, 'rgba(20,38,70,0.62)'); k.kotak(x + 0.05, 0, 0.006, 1, 'rgba(240,220,170,0.75)'); }
      for (let i = 0; i < 9; i++) { const y = i / 9; k.kotak(0, y, 1, 0.044, 'rgba(20,38,70,0.5)'); k.kotak(0, y + 0.072, 1, 0.007, 'rgba(240,220,170,0.7)'); }
    }},
    baju: {c: '#f1efe8', lengan: 'buntung', cat: (k, depan) => {
      const kulit = '#a8714b', s = 'rgba(120,115,100,0.35)'; k.lipatan('rgba(120,115,100,0.18)');
      for (let x = -0.3; x < 0.3; x += 0.013) k.garis([[x, 0.7], [x, 1.3]], 'rgba(120,115,100,0.13)', 0.0022);
      // the vest's deep neck and arm holes show skin
      const b = depan ? 1.165 : 1.215; k.bidang([[-0.078, 1.4], [-0.078, 1.27], [-0.05, b + 0.02], [0, b], [0.05, b + 0.02], [0.078, 1.27], [0.078, 1.4]], kulit); k.garis([[-0.078, 1.3], [-0.078, 1.27], [-0.05, b + 0.02], [0, b], [0.05, b + 0.02], [0.078, 1.27], [0.078, 1.3]], s, 0.004);
      for (const t of [-1, 1]) { k.bidang([[t * 0.127, 1.4], [t * 0.127, 1.25], [t * 0.15, 1.15], [t * 0.3, 1.1], [t * 0.3, 1.4]], kulit); k.garis([[t * 0.127, 1.3], [t * 0.127, 1.25], [t * 0.15, 1.15], [t * 0.2, 1.12]], s, 0.004); }
    }},
    Badan: ({m, z, baris}) => (
      <><Gulungan baris={baris} b={m.celana} /><Bola p={[0.03, 0.828, z(0, 0.83) + 0.022]} s={[0.045, 0.026, 0.02]} b={m.celana} /></>
    ),
  },
  // the commuter: a ponytail, headphones, a lanyard, the backpack worn in front as on a full train
  pekerja_kantoran: {
    nama: 'pekerja_kantoran', tinggi: 0.96, bahu: 0.88, dada: 0.018, perempuan: true, kulit: '#c8946c', bibir: '#b84a48', rambut: {gaya: 'kuncir', c: '#241a17'}, aksen: '#f2c230', kaki: 'kets', kakiC: '#f3f1ec', jam: true,
    bawah: {jenis: 'celana', c: '#3a3f4c'}, sabuk: '#5b3a26',
    baju: {c: '#f0ebe0', lengan: 'panjang', lipit: '#dcd5c5', kerah: '#f7f3ea', cat: (k, depan) => { k.lipatan('rgba(120,105,80,0.2)'); if (depan) { plaket(k, '#f7f3ea', 'rgba(120,105,80,0.4)'); kancing(k, '#fff', 'rgba(120,105,80,0.6)'); } else for (const s of [-1, 1]) k.kotak(s * 0.095 - 0.016, 0.86, 0.032, 0.5, '#27606b'); }},
    Badan: ({m, z}) => {
      const d = z(0, 1.05);
      return (
        <>
          <mesh position={[0, 1.02, d + 0.062]} scale={[1, 1, 0.62]} castShadow><capsuleGeometry args={[0.108, 0.15, 10, 28]} /><meshStandardMaterial color="#2f7886" roughness={0.85} /></mesh>
          <mesh position={[0, 0.965, d + 0.124]} scale={[1, 0.74, 0.3]} castShadow><capsuleGeometry args={[0.076, 0.045, 8, 24]} /><meshStandardMaterial color="#27606b" roughness={0.85} /></mesh>
          <Kotak p={[0, 1.028, d + 0.142]} s={[0.12, 0.005, 0.004]} b={m.perak} /><mesh position={[0, 1.216, d + 0.056]} material={m.hitam}><torusGeometry args={[0.022, 0.005, 8, 18, Math.PI]} /></mesh>
          {[-1, 1].map((s) => <group key={s}><Tali titik={[[s * 0.095, 1.2, -0.118], [s * 0.095, 1.275, -0.072], [s * 0.094, 1.308, -0.012], [s * 0.093, 1.29, 0.055], [s * 0.088, 1.215, 0.118], [s * 0.08, 1.11, d + 0.03]]} w={0.034} b={m.topi} /></group>)}
          <group position={[0.075, 1.075, d + 0.118]} rotation={[0, 0.4, 0.06]}><Kotak p={[0, 0, 0]} s={[0.048, 0.068, 0.003]} b={m.gigi} /><Kotak p={[0, 0.024, 0.002]} s={[0.048, 0.016, 0.001]} b={m.merah} /><Kotak p={[0, -0.005, 0.002]} s={[0.02, 0.024, 0.001]} b={m.kelopak} /></group>
          <Kotak p={[0.062, 1.17, d + 0.082]} s={[0.009, 0.14, 0.003]} r={[-0.42, 0, 0.12]} b={m.merah} />
        </>
      );
    },
    topiC: ['#27606b', '#1c4750'],
    Kepala: ({m}) => (
      <group position={[0, 0.0, -0.012]}><mesh material={m.hitam} castShadow><torusGeometry args={[0.19, 0.0105, 10, 40, Math.PI]} /></mesh>
        {[-1, 1].map((s) => <group key={s} position={[s * 0.188, -0.012, 0.004]}><Batang p={[0, 0, 0]} l={0.034} r={0.043} rot={[0, 0, Math.PI / 2]} b={m.hitam} /><Batang p={[s * 0.018, 0, 0]} l={0.006} r={0.032} rot={[0, 0, Math.PI / 2]} b={m.aksen} /></group>)}</group>
    ),
  },
  // the motorcycle-taxi rider: a plain green jacket and a green helmet
  ojol: {
    nama: 'ojol', bahu: 1.03, kulit: '#b07a54', rambut: {gaya: 'cepak'}, topi: 'helm_motor', topiC: ['#1f9a48', '#f2f4f2'], kaki: 'kets', kakiC: '#2b2e35', bawah: {jenis: 'celana', c: '#34455f'}, sarung: '#26282c',
    baju: {c: '#1f9a48', lengan: 'panjang', lipit: '#17181b', kerah: '#17181b', keluar: true, cat: (k, depan) => {
      k.lipatan('rgba(0,40,15,0.3)'); for (const s of [-1, 1]) k.bidang([[s * 0.125, 0.7], [s * 0.3, 0.7], [s * 0.3, 1.2], [s * 0.15, 1.14]], '#1d2023');
      k.kotak(-0.4, 1.135, 0.8, 0.026, '#e6eae8'); k.garis([[-0.4, 1.135], [0.4, 1.135]], '#12612c', 0.002);
      if (depan) { k.kotak(-0.006, 0.7, 0.012, 0.7, '#17181b'); k.garis([[0, 0.7], [0, 1.4]], '#aeb4b6', 0.003); for (const s of [-1, 1]) k.garis([[s * 0.055, 0.97], [s * 0.105, 0.89]], '#12612c', 0.006); }
    }},
    Badan: ({m, z}) => <Kotak p={[0.085, 1.2, z(0.085, 1.2) + 0.003]} s={[0.05, 0.02, 0.004]} r={[-0.1, 0.35, 0]} b={m.putih} />,
  },
  // the grandmother: bent over her stick, a bun, a lace-edged kebaya over batik
  nenek: {
    nama: 'nenek', tinggi: 0.88, kepala: 1.06, bungkuk: 0.3, bahu: 0.93, gemuk: 0.016, perut: 0.02, dada: 0.012, perempuan: true, kerut: true, kacamata: true, pipi: true, kulit: '#b5805a', bibir: '#a2493f', alis: '#a9a39c', rambut: {gaya: 'sanggul', c: '#c9c5bf'}, kaki: 'sandal', kakiC: '#4a3322', aksen: '#7a4a2c',
    bawah: {jenis: 'rok', c: '#6b4226', ujung: 0.94, cat: (k) => {
      k.kotak(0, 0, 1, 1, '#5a3520');
      // kawung: rings of four petals
      for (let i = 0; i < 14; i++) for (let j = 0; j < 12; j++) { const x = (i + (j % 2) / 2) / 14, y = (j + 0.5) / 12; for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) k.garis([[x + a * 0.007, y + b * 0.008], [x + a * 0.021, y + b * 0.025]], '#d9b06a', 0.0135); k.bulat(x, y, 0.004, '#f0dcae'); }
      k.kotak(0.735, 0, 0.012, 1, '#3a2010'); k.kotak(0, 0, 1, 0.02, '#3a2010');
    }},
    baju: {c: '#8c4f93', lengan: 'panjang', lipit: '#f0e2ee', keluar: true, pola: (k) => bunga(k, 0.3, 0.05, 0.5, 1, 1, 0.17, ['#e8b7d6'], '#f2c230'), cat: (k, depan) => {
      bunga(k, -0.14, 0.78, 0.28, 0.56, 24, 0.018, ['#e8b7d6', '#f4e3ef'], '#f2c230');
      if (depan) { k.bidang([[-0.075, 1.4], [0.075, 1.4], [0.02, 1.225], [0, 1.2], [-0.02, 1.225]], '#b5805a'); k.garis([[-0.078, 1.4], [-0.022, 1.225], [0, 1.19], [0, 0.7]], '#f0e2ee', 0.02); k.garis([[0.078, 1.4], [0.022, 1.225], [0, 1.19]], '#f0e2ee', 0.02); for (const y of [1.13, 1.04, 0.95, 0.86]) k.bulat(0, y, 0.0105, '#e0ad3a'); }
    }},
    lenganBawa: [-0.5, -0.55],
    Bawa: ({m, lantai}) => <><Batang p={[0, -lantai / 2 + 0.03, 0]} l={lantai + 0.06} r={0.0105} r2={0.0125} b={m.kayu} /><mesh position={[0, 0.06, -0.038]} rotation={[0, Math.PI / 2, 0]} material={m.kayu} castShadow><torusGeometry args={[0.038, 0.0125, 10, 20, Math.PI]} /></mesh><Batang p={[0, -lantai + 0.012, 0]} l={0.024} r={0.015} b={m.hitam} /></>,
  },
  // the primary-school boy: red and white, a cap, a satchel as big as his back
  anak_sd: {
    nama: 'anak_sd', tinggi: 0.7, kepala: 1.26, bahu: 0.9, kulit: '#bd865e', pipi: true, rambut: {gaya: 'cepak'}, topi: 'kain', topiC: ['#cf2a2f', '#a31c22', '#f4d13a'], sabuk: '#17181b', kaki: 'sepatu', kakiC: '#1b1c1f', bawah: {jenis: 'pendek', c: '#bf2a2e'}, aksen: '#cf2a2f',
    baju: {c: '#f3f3f0', lengan: 'pendek', lipit: '#e3e4e2', kerah: '#fafaf8', cat: (k, depan) => { k.lipatan('rgba(110,120,135,0.2)'); if (depan) { plaket(k, '#fafaf8', 'rgba(110,120,135,0.4)'); kancing(k, '#fff', 'rgba(110,120,135,0.6)'); saku(k, 1, '#e9eae8', 'rgba(110,120,135,0.6)'); k.kotak(0.062, 1.09, 0.052, 0.012, '#cf2a2f'); } }},
    Badan: ({m, z}) => (
      <>
        <mesh position={[0, 1.3, z(0, 1.3) + 0.018]} material={m.merah} castShadow><sphereGeometry args={[0.02, 14, 10]} /></mesh>
        <mesh position={[0, 1.17, z(0, 1.17) + 0.012]} rotation={[-0.09, 0, 0]} scale={[1, 1, 0.22]} material={m.merah} castShadow><cylinderGeometry args={[0.014, 0.034, 0.23, 4, 1]} /></mesh>
        <group position={[0, 1.07, -0.178]}>
          <mesh castShadow scale={[1, 1, 0.6]}><capsuleGeometry args={[0.13, 0.17, 10, 28]} /><meshStandardMaterial color="#2b62b8" roughness={0.8} /></mesh>
          <mesh position={[0, -0.06, -0.066]} scale={[1, 0.8, 0.35]} castShadow><capsuleGeometry args={[0.092, 0.05, 8, 24]} /><meshStandardMaterial color="#f2c230" roughness={0.8} /></mesh><Kotak p={[0, 0.012, -0.093]} s={[0.15, 0.007, 0.006]} b={m.hitam} />
        </group>
        {[-1, 1].map((s) => <group key={s}><Tali titik={[[s * 0.112, 0.96, z(0.112, 0.96) + 0.008], [s * 0.106, 1.1, z(0.106, 1.1) + 0.008], [s * 0.1, 1.2, z(0.1, 1.2) + 0.01], [s * 0.096, 1.285, 0.045], [s * 0.095, 1.306, -0.012], [s * 0.095, 1.275, -0.075], [s * 0.095, 1.19, -0.13]]} w={0.032} b={m.jingga} /></group>)}
      </>
    ),
  },
  // the farmer: a conical hat, rolled trousers, mud to the ankles, a hoe
  petani: {
    nama: 'petani', tinggi: 0.99, bahu: 0.96, kulit: '#94603c', kerut: true, kumis: true, alis: '#4a423c', rambut: {gaya: 'cepak', c: '#4b433d'}, topi: 'caping', topiC: ['#d6ac63', '#a87a38'], kaki: 'telanjang', kakiC: '#5b4028', aksen: '#d8d2c0', bawah: {jenis: 'gulung', c: '#4a4a3c'},
    baju: {c: '#5d7fa3', lengan: 'panjang', lipit: '#4c6b8b', kerah: '#6b8db1', keluar: true, pola: (k) => { for (const x of [0, 0.5]) k.kotak(x, 0, 0.16, 1, 'rgba(235,235,220,0.28)'); for (const y of [0, 0.5]) k.kotak(0, y, 1, 0.16, 'rgba(25,45,75,0.3)'); }, cat: (k, depan) => {
      for (let x = -0.3; x < 0.3; x += 0.05) k.kotak(x, 0.7, 0.016, 0.7, 'rgba(235,235,220,0.28)'); for (let y = 0.72; y < 1.4; y += 0.05) k.kotak(-0.3, y, 0.6, 0.016, 'rgba(25,45,75,0.3)');
      k.lipatan('rgba(20,35,60,0.3)'); if (depan) { plaket(k, '#6b8db1', 'rgba(20,35,60,0.5)'); kancing(k, '#e8e4d6', 'rgba(20,35,60,0.7)'); }
      if (depan) k.bidang([[0.05, 0.86], [0.11, 0.87], [0.105, 0.93], [0.048, 0.92]], '#8a6d4c'); if (depan) k.garis([[0.05, 0.86], [0.11, 0.87], [0.105, 0.93], [0.048, 0.92], [0.05, 0.86]], '#e8dcc0', 0.003);
    }},
    Badan: ({m}) => ( // a towel round his neck
      <><mesh position={[0, 1.325, -0.004]} rotation={[Math.PI / 2 - 0.15, 0, 0]} scale={[1, 0.95, 1.5]} material={m.aksen} castShadow><torusGeometry args={[0.083, 0.018, 10, 36]} /></mesh>{[-1, 1].map((s) => <Kotak key={s} p={[s * 0.062, 1.215 - (s > 0 ? 0.02 : 0), 0.128]} s={[0.052, 0.2 + (s > 0 ? 0.04 : 0), 0.014]} r={[-0.16, s * 0.2, s * 0.06]} b={m.aksen} />)}</>
    ),
    lenganBawa: [-0.3, -0.75],
    Bawa: ({m, lantai}) => <group><Batang p={[0, 0.2 - lantai / 2, 0]} l={lantai + 0.4} r={0.0145} b={m.kayu} /><group position={[0, 0.06 - lantai, 0]}><Batang p={[0, 0, 0]} l={0.07} r={0.024} b={m.besi} /><Kotak p={[0, -0.022, 0.105]} s={[0.15, 0.012, 0.2]} r={[0.32, 0, 0]} b={m.besi} /></group></group>,
  },
  // the track worker: a white helmet, an orange suit, gloves, boots and a long-handled hammer
  teknisi_rel: {
    nama: 'teknisi_rel', tinggi: 1.02, bahu: 1.12, gemuk: 0.008, kulit: '#ad764f', rambut: {gaya: 'cepak'}, topi: 'helm_proyek', topiC: ['#f3f3ee', '#f3f3ee'], kaki: 'bot', kakiC: '#6a4a2e', sarung: '#d8b44a', sabuk: '#3a2a1c', bawah: {jenis: 'celana', c: '#28406b'},
    baju: {c: '#c9d42a', lengan: 'panjang', lipit: '#1f3357', kerah: '#2f4a7a', cat: (k, depan) => { rompi(k, depan, '#c9d42a'); if (depan) leherV(k, '#28406b'); }},
    Badan: ({m}) => ( // a spanner and a pouch on the belt
      <><Kotak p={[0.178, 0.79, 0.03]} s={[0.05, 0.1, 0.085]} b={m.kayu} /><Kotak p={[0.185, 0.87, 0.045]} s={[0.012, 0.11, 0.022]} b={m.besi} /><mesh position={[0.185, 0.935, 0.045]} rotation={[0, Math.PI / 2, 0]} material={m.besi}><torusGeometry args={[0.017, 0.007, 8, 18, 4.6]} /></mesh></>
    ),
    lenganBawa: [-0.12, -0.5],
    Bawa: ({m, lantai}) => <group><Batang p={[0, 0.06 - lantai / 2, 0]} l={lantai + 0.12} r={0.014} b={m.kayu} /><group position={[0, 0.045 - lantai, 0]}><Batang p={[0, 0, 0]} l={0.2} r={0.034} rot={[Math.PI / 2, 0, 0]} b={m.besi} />{[-1, 1].map((s) => <Batang key={s} p={[0, 0, s * 0.105]} l={0.024} r={0.041} rot={[Math.PI / 2, 0, 0]} b={m.besi} />)}</group></group>,
  },
  // ---- ordinary people: their clothes take the colours a story gives them (WARNA below)
  pemuda: {
    nama: 'pemuda', kulit: '#b98058', rambut: {gaya: 'cepak'}, kaki: 'kets', kakiC: '#e9e7e1', bawah: {jenis: 'celana', c: '#3a4a66'},
    baju: {c: '#3a7bd5', lengan: 'pendek', keluar: true, cat: (k, depan) => { k.lipatan(L); if (depan) { k.bidang([[-0.07, 1.4], [0.07, 1.4], [0.05, 1.305], [0, 1.285], [-0.05, 1.305]], 'rgba(0,0,0,0.22)'); k.kotak(-0.4, 1.06, 0.8, 0.05, 'rgba(255,255,255,0.75)'); k.kotak(-0.4, 1.035, 0.8, 0.012, 'rgba(255,255,255,0.75)'); } }},
  },
  gadis: {
    nama: 'gadis', tinggi: 0.95, bahu: 0.87, dada: 0.018, perempuan: true, kulit: '#c8946c', bibir: '#b84a48', rambut: {gaya: 'kuncir', c: '#231917'}, aksen: '#d9558a', kaki: 'kets', kakiC: '#f3f1ec', bawah: {jenis: 'celana', c: '#46506a'},
    baju: {c: '#e58aa5', lengan: 'pendek', keluar: true, kerah: '#fff', cat: (k, depan) => { k.lipatan(L); if (depan) { k.garis([[0, 0.7], [0, 1.36]], 'rgba(0,0,0,0.18)', 0.003); kancing(k, '#fff', 'rgba(0,0,0,0.35)'); } }},
  },
  bapak: {
    nama: 'bapak', bahu: 1.04, gemuk: 0.016, perut: 0.04, kulit: '#a9744d', kumis: true, kerut: true, rambut: {gaya: 'cepak', c: '#2b2522'}, kaki: 'sandal', kakiC: '#3a2c22', aksen: '#3a2c22', bawah: {jenis: 'celana', c: '#3b3b42'},
    baju: {c: '#7f8f5a', lengan: 'pendek', keluar: true, kerah: '#8f9f6a', cat: (k, depan) => { k.lipatan(L); if (depan) { plaket(k, 'rgba(255,255,255,0.12)', 'rgba(0,0,0,0.25)'); kancing(k, '#f4f0e4', 'rgba(0,0,0,0.4)'); saku(k, 1, 'rgba(0,0,0,0.1)', 'rgba(0,0,0,0.35)'); } }},
  },
  ibu: {
    nama: 'ibu', tinggi: 0.94, kepala: 1.05, bahu: 1.0, gemuk: 0.028, perut: 0.028, dada: 0.025, perempuan: true, pipi: true, kulit: '#bf8961', bibir: '#b4473f', rambut: {gaya: 'none'}, topi: 'hijab', topiC: ['#8c6bb1', '#5b3f7e'], kaki: 'sandal', kakiC: '#4a3a30', aksen: '#4a3a30', bawah: {jenis: 'rok', c: '#4a4a66', ujung: 0.95},
    baju: {c: '#b58fc9', lengan: 'panjang', keluar: true, cat: (k) => { k.lipatan(L); }, pola: () => {}},
  },
} satisfies Record<string, Rupa>;
export type NamaPemeran = keyof typeof PEMERAN;
export const NAMA_PEMERAN = Object.keys(PEMERAN) as NamaPemeran[];
export const LABEL: Record<NamaPemeran, string> = {pemuda: 'Pemuda', gadis: 'Gadis', bapak: 'Bapak', ibu: 'Ibu', masinis: 'Masinis', petugas_palang: 'Petugas palang', ibu_pedagang: 'Ibu pedagang', bapak_kampung: 'Bapak kampung', pekerja_kantoran: 'Pekerja kantoran', ojol: 'Pengemudi ojol', nenek: 'Nenek', anak_sd: 'Anak SD', petani: 'Petani', teknisi_rel: 'Teknisi rel'};

export const Pemeran: React.FC<TokohProps & {siapa: NamaPemeran}> = ({siapa, ...p}) => <Tokoh key={siapa} rupa={PEMERAN[siapa]} {...p} />;

// The four ordinary people in a story's own colours; the uniformed ones keep theirs, only the skin may differ.
export type Warna = {seragam?: string; celana?: string; kulit?: string; rambut?: string; hijab?: string; helm?: string; topi?: Rupa['topi'] | null};
const WARNA: NamaPemeran[] = ['pemuda', 'gadis', 'bapak', 'ibu'];
const campur = (c: string, d: string, k: number) => `#${new THREE.Color(c).lerp(new THREE.Color(d), k).getHexString()}`;
export const rupaWarna = (siapa: NamaPemeran, w: Warna): Rupa => {
  const r: Rupa = PEMERAN[siapa], bebas = WARNA.includes(siapa), kunci = JSON.stringify(bebas ? w : {k: siapa === 'bapak_kampung' || siapa === 'nenek' ? undefined : w.kulit, h: w.helm});  // those two have skin painted on their clothes
  return sekali(`rupa-${siapa}-${kunci}`, () => {
    const kulit = siapa === 'bapak_kampung' || siapa === 'nenek' ? r.kulit : w.kulit ?? r.kulit;
    if (!bebas) return {...r, nama: `${siapa}-${kunci}`, kulit, helm: w.helm};
    const c = w.seragam ?? r.baju.c, h = w.hijab;
    return {...r, nama: `${siapa}-${kunci}`, kulit, helm: w.helm, rambut: {...r.rambut, c: w.rambut ?? r.rambut.c}, topi: w.topi === null ? undefined : w.topi ?? r.topi,
      topiC: w.topi === 'peci' ? ['#1a1a1e', '#111'] : w.topi === 'kain' ? COKLAT : h ? [h, campur(h, '#000000', 0.4)] : r.topiC,
      baju: {...r.baju, c, lipit: campur(c, '#000000', 0.14), kerah: r.baju.kerah && campur(c, '#ffffff', 0.22)}, bawah: {...r.bawah, c: w.celana ?? r.bawah.c}};
  });
};
