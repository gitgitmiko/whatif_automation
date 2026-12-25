import {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {V3} from '../core';
import {Pose, poseAt} from '../person';
import {Baris, TAU, ambil, lembar, lonjong, muka, sekali} from './bentuk';
import {Kepala} from './wajah';

// One body for the whole cast (pemeran.tsx): a rounded family-cartoon figure of about 4.5 heads whose looks (Rupa) set
// its build, clothes, hair and what it carries. Feet at the origin, facing +Z, 1.72 m tall before `tinggi`; takes the
// poses and expressions of person.tsx. y = 0.8 is the waistband, 1.22 the shoulders.

export type KainFn = (k: Kain, depan: boolean) => void;
export type Rupa = {
  nama: string; tinggi?: number; kepala?: number; bungkuk?: number;
  bahu?: number; gemuk?: number; perut?: number; dada?: number;  // width factor; metres added at the waist: sideways, forward; bust
  kulit?: string; kerut?: boolean; pipi?: boolean; perempuan?: boolean; kumis?: boolean; kacamata?: boolean; alis?: string; bibir?: string;
  rambut: {gaya: 'cepak' | 'kuncir' | 'sanggul' | 'none'; c?: string};
  topi?: 'pet' | 'kain' | 'peci' | 'caping' | 'helm_motor' | 'helm_proyek' | 'hijab'; topiC?: string[];
  baju: {c: string; cat: KainFn; lengan: 'pendek' | 'panjang' | 'buntung'; lipit?: string; kerah?: string; keluar?: boolean; pola?: (k: Kain) => void};
  bawah: {jenis: 'celana' | 'pendek' | 'gulung' | 'rok'; c: string; cat?: (k: Kain) => void; ujung?: number};  // ujung: how far down the leg a skirt reaches, 0-1
  kaki: 'sepatu' | 'bot' | 'kets' | 'sandal' | 'telanjang'; kakiC?: string; sarung?: string;  // sarung: glove colour
  sabuk?: string; aksen?: string; jam?: boolean; celemek?: boolean;  // celemek: an apron over the skirt, in the accent colour
  helm?: string;  // a motorcycle helmet of this colour, over whatever is worn
  Badan?: React.FC<{m: Bahan; z: (x: number, y: number) => number; baris: Baris[]}>;  // things on the torso
  Kepala?: React.FC<{m: Bahan}>;
  Bawa?: React.FC<{m: Bahan; lantai: number}>;  // held in the right hand, always upright; lantai: metres from the hand to the floor
  lenganBawa?: [number, number];  // shoulder and elbow bend while holding it
};

// ------------------------------------------------------------------ cloth: painted flat, in metres
export class Kain {
  constructor(public g: CanvasRenderingContext2D) {}
  kotak(x: number, y: number, w: number, h: number, c: string, r = 0) { this.g.fillStyle = c; this.g.beginPath(); this.g.roundRect(x, y, w, h, r); this.g.fill(); }
  bingkai(x: number, y: number, w: number, h: number, c: string, lw = 0.0028) { this.g.strokeStyle = c; this.g.lineWidth = lw; this.g.strokeRect(x, y, w, h); }
  garis(p: [number, number][], c: string, lw: number) { const g = this.g; g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
  bidang(p: [number, number][], c: string) { const g = this.g; g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); }
  bulat(x: number, y: number, r: number, c: string) { this.g.fillStyle = c; this.g.beginPath(); this.g.arc(x, y, r, 0, TAU); this.g.fill(); }
  teks(s: string, x: number, y: number, h: number, c: string) { const g = this.g; g.save(); g.translate(x, y); g.scale(h / 100, -h / 100); g.fillStyle = c; g.font = 'bold 130px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0); g.restore(); }
  lipatan(c: string) { for (const s of [-1, 1]) { this.garis([[s * 0.15, 0.88], [s * 0.1, 0.93]], c, 0.006); this.garis([[s * 0.16, 0.95], [s * 0.115, 0.97]], c, 0.005); this.garis([[s * 0.165, 1.14], [s * 0.13, 1.12]], c, 0.005); } }
}
// w x h metres with its lower left corner at (x0, y0)
const kanvas = (w: number, h: number, x0: number, y0: number, cat: (k: Kain) => void, px = 1024) => {
  const c = document.createElement('canvas'); c.width = px; c.height = px;
  const g = c.getContext('2d')!; g.setTransform(px / w, 0, 0, -px / h, (-x0 * px) / w, ((y0 + h) * px) / h); cat(new Kain(g));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t;
};

const bahan = (c: string, r = 0.8, m = 0, sisi: THREE.Side = THREE.FrontSide) => new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: m, side: sisi});
const gelap = (c: string, k: number) => `#${new THREE.Color(c).lerp(new THREE.Color('#5a2a14'), k).getHexString()}`;
const buatBahan = (r: Rupa) => {
  const kulit = r.kulit ?? '#bb845d', rambut = r.rambut.c ?? '#1c1715', [t1, t2] = r.topiC ?? ['#1c2742', '#131b30'], D = THREE.DoubleSide;
  const kain = (depan: boolean) => { const b = bahan('#fff', 0.85, 0, D); b.map = kanvas(0.6, 0.6, -0.3, 0.78, (k) => { k.kotak(-0.4, 0.7, 0.8, 0.8, r.baju.c); r.baju.cat(k, depan); }); return b; };
  // a skirt's cloth: 1 wide (once round, the front at 0.75), 1 high (hem to waist)
  const rok = bahan(r.bawah.cat ? '#fff' : r.bawah.c, 0.9, 0, D); if (r.bawah.cat) rok.map = kanvas(1, 1, 0, 0, r.bawah.cat);
  // a pattern for sleeves and hem: one tile of 10 x 10 cm, painted 0-1
  const pola = (nx: number, ny: number) => { const b = bahan(r.baju.pola ? '#fff' : r.baju.c, 0.85, 0, D); if (r.baju.pola) { const t = kanvas(1, 1, 0, 0, (k) => { k.kotak(0, 0, 1, 1, r.baju.c); r.baju.pola!(k); }, 256); t.wrapT = THREE.RepeatWrapping; t.repeat.set(nx, ny); b.map = t; } return b; };
  return {
    kulit: bahan(kulit, 0.62), kelopak: bahan(gelap(kulit, 0.17), 0.65), kerut: bahan(gelap(kulit, 0.42), 0.7), pipi: bahan(`#${new THREE.Color(kulit).lerp(new THREE.Color('#e2604e'), 0.32).getHexString()}`, 0.7),
    bibir: bahan(r.bibir ?? '#9a5342', 0.55), garis: bahan(r.bibir ?? '#6d3426', 0.7), mulut: bahan('#4a1518', 0.8), gigi: bahan('#fbf7ee', 0.35), lidah: bahan('#c9625c', 0.6),
    putih: bahan('#fdfcf8', 0.25), iris: bahan('#4a2a17', 0.2), pupil: bahan('#0c0908', 0.12), kilau: new THREE.MeshBasicMaterial({color: '#fff'}),
    rambut: bahan(rambut, 0.85), cepak: bahan(`#${new THREE.Color(rambut).lerp(new THREE.Color(kulit), 0.1).getHexString()}`, 0.95), alis: bahan(r.alis ?? rambut, 0.85), garisMata: bahan('#1c1715', 0.85), kacamata: bahan('#3a2c22', 0.35, 0.2),
    depan: kain(true), belakang: kain(false), kain: pola(4, 2.5), kelim: pola(11, 1.35), lipit: bahan(r.baju.lipit ?? r.baju.c, 0.85, 0, D), kerah: bahan(r.baju.kerah ?? r.baju.c, 0.8, 0, D),
    celana: bahan(r.bawah.c, 0.85, 0, D), rok, sabuk: bahan(r.sabuk ?? '#17181b', 0.5), alas: bahan(r.kakiC ?? '#15161a', r.kaki === 'sepatu' ? 0.22 : 0.7, 0, D), sol: bahan(r.kaki === 'kets' ? '#f1efe9' : '#17181b', 0.6, 0, D), sarung: bahan(r.sarung ?? kulit, r.sarung ? 0.85 : 0.62),
    navy: bahan(t1, 0.75), navyTua: bahan(t2 ?? t1, 0.7), topi: bahan(t1, 0.85, 0, D), topi2: bahan(t2 ?? t1, 0.85, 0, D), topiKilap: bahan(t1, 0.25, 0, D), helm: bahan(r.helm ?? t1, 0.25, 0, D), hijab: bahan(t1, 0.9, 0, D),
    kilap: bahan('#15161a', 0.22, 0.1, D), hitam: bahan('#17181b', 0.5), hitam2: bahan('#202226', 0.95, 0, D), emas: bahan('#e0ad3a', 0.35, 0.35), perak: bahan('#d4d7db', 0.3, 0.5), aksen: bahan(r.aksen ?? '#d9413a', 0.7, 0, D),
    kayu: bahan('#9b6b3d', 0.85), besi: bahan('#6f767d', 0.4, 0.5), anyam: bahan('#c79a55', 0.95, 0, D), hijau: bahan('#4f9a3a', 0.85), merah: bahan('#d3352c', 0.6), jingga: bahan('#ef7a22', 0.7, 0, D),
  };
};
export type Bahan = ReturnType<typeof buatBahan>;

const DASAR: Baris[] = [[0.8, 0.16, 0.12, 0], [0.86, 0.165, 0.127, 0.006], [0.96, 0.171, 0.134, 0.012], [1.07, 0.18, 0.131, 0.007], [1.17, 0.188, 0.12, 0], [1.24, 0.178, 0.105, -0.005], [1.29, 0.13, 0.088, -0.008], [1.325, 0.075, 0.068, -0.006], [1.34, 0.062, 0.06, -0.004]];
const barisBadan = (r: Rupa): Baris[] => DASAR.map(([y, x, z, c = 0]) => {
  const g = Math.exp(-(((y - 0.93) / (y < 0.93 ? 0.21 : 0.13)) ** 2)), d = Math.exp(-(((y - 1.12) / 0.06) ** 2)) * (r.dada ?? 0), b = y > 1.3 ? 1 : r.bahu ?? 1;
  return [y, x * b + g * (r.gemuk ?? 0), z * (0.5 + b / 2) + g * (r.perut ?? 0) * 0.6 + d / 2, c + g * (r.perut ?? 0) * 0.45 + d / 2];
});

// ------------------------------------------------------------------ limbs
const Jari: React.FC<{p: V3; l: number; r: number; tekuk: number; m: Bahan; rz?: number}> = ({p, l, r, tekuk, m, rz = 0}) => (
  <group position={p} rotation={[-tekuk * 0.75, 0, rz]}>
    <mesh position={[0, -l * 0.28, 0]} material={m.sarung} castShadow><capsuleGeometry args={[r, l * 0.5, 6, 12]} /></mesh>
    <group position={[0, -l * 0.56, 0]} rotation={[-tekuk, 0, 0]}><mesh position={[0, -l * 0.2, 0]} material={m.sarung} castShadow><capsuleGeometry args={[r * 0.94, l * 0.36, 6, 12]} /></mesh></group>
  </group>
);
// the hand hangs down -Y, its palm towards the thigh and the thumb in front; tunjuk: the forefinger out, the others
// folded; hp: a phone in the palm
const Tangan: React.FC<{side: 1 | -1; tunjuk: boolean; hp: boolean; genggam: number; m: Bahan}> = ({side, tunjuk, hp, genggam, m}) => (
  <group rotation={[0, side * (tunjuk ? -1.5 : -1.1), 0]}>
    <mesh position={[0, -0.002, 0]} scale={[1, 1.25, 0.95]} material={m.sarung}><sphereGeometry args={[0.0262, 18, 14]} /></mesh>
    <mesh position={[0, -0.038, 0]} scale={[0.036, 0.045, 0.021]} material={m.sarung} castShadow><sphereGeometry args={[1, 18, 14]} /></mesh>
    {[0, 1, 2, 3].map((i) => <Jari key={i} p={[-side * (i * 0.0172 - 0.0258), -0.068 + Math.abs(i - 1.3) * 0.004, 0]} l={i === 0 && tunjuk ? 0.074 : [0.054, 0.06, 0.056, 0.045][i]} r={0.0098} tekuk={tunjuk ? (i === 0 ? 0 : 1.9) : hp ? 0.75 : genggam} m={m} />)}
    <Jari p={[side * 0.031, -0.024, 0.009]} l={0.046} r={0.0112} tekuk={tunjuk ? 0.9 : 0.35} rz={side * (tunjuk ? -0.2 : 0.6)} m={m} />
    {hp && <mesh position={[0, -0.062, 0.028]} material={m.hitam} castShadow><boxGeometry args={[0.052, 0.122, 0.009]} /></mesh>}
  </group>
);
const LENGAN: Baris[] = [[-0.245, 0.0255, 0.024], [-0.2, 0.0285, 0.027], [-0.1, 0.0375, 0.037], [-0.01, 0.0395, 0.0395], [0.02, 0.036, 0.036]];
type LenganProps = {side: 1 | -1; sh: [number, number]; el: number; x: number; rupa: Rupa; tunjuk: boolean; hp?: boolean; genggam?: number; m: Bahan; children?: React.ReactNode};
const Lengan: React.FC<LenganProps> = ({side, sh, el, x, rupa, tunjuk, hp = false, genggam, m, children}) => {
  const jenis = rupa.baju.lengan, g = sekali('lengan', () => ({
    atas: lonjong([[-0.255, 0.0397, 0.0397], [-0.15, 0.042, 0.043], [-0.05, 0.046, 0.046], [0.02, 0.046, 0.047], [0.045, 0.024, 0.026], [0.05, 0.001, 0.001]], {nu: 20, nv: 18}),
    bawah: lonjong(LENGAN, {nu: 20, nv: 14}),
    pendek: lonjong([[-0.168, 0.057, 0.06], [-0.166, 0.066, 0.069], [-0.1, 0.0655, 0.068], [-0.03, 0.064, 0.066], [0.022, 0.054, 0.055], [0.047, 0.03, 0.031], [0.053, 0.001, 0.001]], {nu: 26, nv: 26}),
    lipit: lonjong([[-0.17, 0.0665, 0.0695], [-0.146, 0.0672, 0.0702]], {nu: 26, nv: 2}),
    panjang: lonjong([[-0.255, 0.052, 0.053], [-0.15, 0.056, 0.058], [-0.03, 0.062, 0.064], [0.022, 0.054, 0.055], [0.047, 0.03, 0.031], [0.053, 0.001, 0.001]], {nu: 26, nv: 26}),
    ujung: lonjong([[-0.216, 0.037, 0.037], [-0.214, 0.041, 0.041], [-0.1, 0.048, 0.049], [0, 0.052, 0.053]], {nu: 24, nv: 16}),
    manset: lonjong([[-0.219, 0.0425, 0.0425], [-0.192, 0.0435, 0.0435]], {nu: 24, nv: 2}),
  }));
  return (
    <group position={[side * x, 1.222, -0.004]} rotation={[sh[0], 0, side * (sh[1] + 0.06)]}>
      {jenis === 'pendek' && <><mesh geometry={g.pendek} material={m.kain} castShadow /><mesh geometry={g.lipit} material={m.lipit} /></>}
      <mesh geometry={jenis === 'panjang' ? g.panjang : g.atas} material={jenis === 'panjang' ? m.kain : m.kulit} castShadow />
      <group position={[0, -0.255, 0]} rotation={[el, 0, 0]}>
        <mesh material={jenis === 'panjang' ? m.kain : m.kulit} castShadow><sphereGeometry args={[jenis === 'panjang' ? 0.0525 : 0.0398, 20, 16]} /></mesh><mesh geometry={g.bawah} material={m.kulit} castShadow />
        {jenis === 'panjang' && <><mesh geometry={g.ujung} material={m.kain} castShadow /><mesh geometry={g.manset} material={m.lipit} /></>}
        {side === 1 && rupa.jam && (
          <group position={[0, -0.215, 0]}>
            <mesh material={m.hitam}><cylinderGeometry args={[0.031, 0.03, 0.02, 20]} /></mesh>
            <mesh position={[0.03, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.hitam}><cylinderGeometry args={[0.018, 0.018, 0.012, 20]} /></mesh>
            <mesh position={[0.0365, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={m.putih}><cylinderGeometry args={[0.0135, 0.0135, 0.001, 20]} /></mesh>
          </group>
        )}
        <group position={[0, -0.24, 0]}><Tangan side={side} tunjuk={tunjuk} hp={hp} genggam={genggam ?? 0.42 + Math.min(Math.abs(el), 1) * 0.3} m={m} /></group>
        {children && <group position={[0, -0.305, 0]}>{children}</group>}
      </group>
    </group>
  );
};

const PAHA = 0.365, BETIS = 0.372;
const Kaki: React.FC<{side: 1 | -1; hip: number; knee: number; x: number; rupa: Rupa; m: Bahan}> = ({side, hip, knee, x, rupa, m}) => {
  const g = sekali('kaki', () => ({
    paha: lonjong([[-0.365, 0.063, 0.0665], [-0.2, 0.074, 0.084], [-0.06, 0.083, 0.113], [0.02, 0.081, 0.1235], [0.045, 0.05, 0.08], [0.05, 0.001, 0.001]], {nu: 26, nv: 30}),
    pendek: lonjong([[-0.265, 0.074, 0.08], [-0.263, 0.086, 0.094], [-0.06, 0.086, 0.115], [0.02, 0.081, 0.1235], [0.045, 0.05, 0.08], [0.05, 0.001, 0.001]], {nu: 26, nv: 30}),
    betis: lonjong([[-0.345, 0.05, 0.056], [-0.343, 0.06, 0.066], [-0.2, 0.0605, 0.066], [-0.03, 0.063, 0.0665], [0.0, 0.063, 0.0665]], {nu: 26, nv: 26}),
    gulung: lonjong([[-0.13, 0.058, 0.06], [-0.128, 0.071, 0.075], [-0.092, 0.071, 0.075], [-0.088, 0.063, 0.067], [0.0, 0.063, 0.0665]], {nu: 26, nv: 26}),
    kulitPaha: lonjong([[-0.365, 0.049, 0.052], [-0.2, 0.06, 0.066], [0, 0.066, 0.075]], {nu: 22, nv: 14}),
    kulitBetis: lonjong([[-0.36, 0.031, 0.035, 0.002], [-0.28, 0.033, 0.037], [-0.15, 0.045, 0.051, -0.008], [-0.05, 0.047, 0.05, -0.002], [0.0, 0.049, 0.052]], {nu: 22, nv: 20}),
    mataKaki: lonjong([[-0.36, 0.031, 0.035, 0.002], [-0.3, 0.032, 0.036], [-0.255, 0.034, 0.038]], {nu: 22, nv: 8}),  // all of a leg a long skirt shows
    // shoes, built standing on the heel and laid down: y runs from the heel to the toe
    sepatu: lonjong([[-0.082, 0.012, 0.012], [-0.074, 0.036, 0.036], [-0.02, 0.045, 0.047], [0.05, 0.047, 0.04], [0.12, 0.05, 0.034], [0.165, 0.037, 0.027], [0.182, 0.006, 0.006]], {e: 0.85, nu: 24, nv: 24}),
    sol: lonjong([[-0.087, 0.0005, 0.0005], [-0.086, 0.015, 0.011], [-0.076, 0.042, 0.012], [0.05, 0.051, 0.012], [0.125, 0.054, 0.012], [0.172, 0.04, 0.012], [0.19, 0.012, 0.01], [0.191, 0.0005, 0.0005]], {e: 0.55, nu: 24, nv: 20}),
    telapak: lonjong([[-0.07, 0.002, 0.002, 0.01], [-0.06, 0.03, 0.028, 0.004], [-0.01, 0.036, 0.034, 0], [0.05, 0.04, 0.024, 0.01], [0.105, 0.046, 0.017, 0.018], [0.13, 0.04, 0.014, 0.02], [0.138, 0.002, 0.002, 0.02]], {e: 0.9, nu: 22, nv: 22}),
    bot: lonjong([[-0.375, 0.058, 0.064], [-0.32, 0.066, 0.072], [-0.22, 0.0685, 0.0745], [-0.205, 0.07, 0.076], [-0.203, 0.06, 0.066]], {nu: 24, nv: 16}),
  }));
  const j = rupa.bawah.jenis, telanjang = j !== 'celana', kain = j === 'rok' ? null : j === 'pendek' ? g.pendek : g.paha;
  const k = rupa.kaki, kosong = k === 'sandal' || k === 'telanjang', lutut: V3 = j === 'gulung' || j === 'celana' ? [0.063, 0.063, 0.0665] : [0.049, 0.049, 0.052];
  return (
    <group position={[side * x, 0.79, 0]} rotation={[hip, 0, 0]}>
      {kain && <mesh geometry={kain} material={m.celana} castShadow />}{j === 'pendek' && <mesh geometry={g.kulitPaha} material={m.kulit} castShadow />}
      <group position={[0, -PAHA, 0]} rotation={[knee, 0, 0]}>
        <mesh visible={j !== 'rok'} scale={lutut} material={j === 'gulung' || j === 'celana' ? m.celana : m.kulit} castShadow><sphereGeometry args={[1, 22, 16]} /></mesh>
        {telanjang ? <mesh geometry={j === 'rok' ? g.mataKaki : g.kulitBetis} material={m.kulit} castShadow /> : <mesh geometry={g.betis} material={m.celana} castShadow />}{j === 'gulung' && <mesh geometry={g.gulung} material={m.celana} castShadow />}
        {k === 'bot' && <mesh geometry={g.bot} material={m.alas} castShadow />}
        {(k === 'kets' || k === 'sepatu') && j === 'pendek' && <mesh position={[0, -0.3, 0]} material={m.putih}><cylinderGeometry args={[0.04, 0.041, 0.12, 20]} /></mesh>}
        <group position={[0, -BETIS, 0.012]} rotation={[0, side * 0.12, 0]}><group rotation={[Math.PI / 2, 0, 0]}>
          {kosong ? <>
            <mesh geometry={g.telapak} material={k === 'telanjang' ? m.alas : m.kulit} castShadow />
            {[0, 1, 2, 3, 4].map((i) => <mesh key={i} position={[side * (-0.031 + i * 0.0155), 0.137 - i * i * 0.0022, 0.021]} material={k === 'telanjang' ? m.alas : m.kulit}><sphereGeometry args={[i ? 0.0095 : 0.0135, 12, 10]} /></mesh>)}
            {k === 'sandal' && <><mesh geometry={g.sol} scale={[1, 0.86, 1]} position={[0, -0.002, 0.043]} material={m.alas} castShadow />
              {[1, -1].map((s) => <mesh key={s} position={[s * 0.021, 0.062, -0.006]} rotation={[0.1, 0.5 * s, s * 0.42]} material={m.aksen}><boxGeometry args={[0.011, 0.105, 0.007]} /></mesh>)}</>}
          </> : <><mesh geometry={g.sepatu} scale={k === 'bot' ? [1.12, 1.04, 1.12] : 1} material={m.alas} castShadow /><mesh geometry={g.sol} scale={k === 'bot' ? [1.1, 1.05, 1.2] : [1, 1, k === 'kets' ? 1.35 : 1]} position={[0, 0, 0.041]} material={m.sol} castShadow /></>}
        </group></group>
      </group>
    </group>
  );
};

// A skirt or a sarong: a tube hung on both legs, so it stretches with a stride and bends over the knees of someone sitting.
const Rok: React.FC<{hip: [number, number]; knee: [number, number]; pinggang: [number, number]; ujung: number; bahan: THREE.Material; tebal?: number; busur?: [number, number]; dari?: number}> = ({hip, knee, pinggang, ujung, bahan: b, tebal = 0, busur = [0, TAU], dari = 0}) => {
  const [h0, h1] = hip, [k0, k1] = knee, [px, pz] = pinggang, [b0, b1] = busur;
  const geo = useMemo(() => {
    const L = 0.75, titik = (h: number, k: number, d: number): [number, number] => {  // d metres down a leg -> [y, z]
      const a = Math.min(d, PAHA), c = Math.max(d - PAHA, 0);
      return [-Math.cos(h) * a - Math.cos(h + k) * c, -Math.sin(h) * a - Math.sin(h + k) * c];
    };
    const halus = (h: number, k: number, d: number): [number, number] => {  // the knee's corner rounded off
      const p = [-0.07, -0.035, 0, 0.035, 0.07].map((e) => titik(h, k, Math.max(d + e, 0)));
      return d < 0.07 ? titik(h, k, d) : [p.reduce((s, q) => s + q[0], 0) / 5, p.reduce((s, q) => s + q[1], 0) / 5];
    };
    const tengah = (d: number) => { const p = halus(h0, k0, d), q = halus(h1, k1, d); return {y: (p[0] + q[0]) / 2, z: (p[1] + q[1]) / 2, p, q}; };
    return lembar((u, v) => {
      const s = dari + (1 - dari) * (1 - v), d = s * L * ujung, c = tengah(d), e = tengah(d + 0.01);
      let ty = e.y - c.y, tz = e.z - c.z; const n = Math.hypot(ty, tz) || 1; ty /= n; tz /= n;
      const ny = tz, nz = -ty;  // forward, across the cloth
      const beda = Math.abs((c.p[0] - c.q[0]) * ny + (c.p[1] - c.q[1]) * nz) / 2, w = Math.min(s * 3, 1);
      const rx = px + (0.148 - px) * w * 0.8 + 0.012 * s + tebal, rz = pz + (0.098 - pz) * w + beda + 0.012 * s + tebal, a = b1 - (b1 - b0) * u;
      const lipat = 1 + Math.sin(a * 9) * 0.018 * s, zz = Math.sin(a) * rz * lipat;
      return [Math.cos(a) * rx * lipat, 0.815 + c.y + ny * zz, c.z + nz * zz];
    }, 56, 36);
  }, [h0, h1, k0, k1, px, pz, ujung, tebal, b0, b1, dari]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <mesh geometry={geo} material={b} castShadow receiveShadow />;
};

// ------------------------------------------------------------------ the person
// poses in which the right hand is free to hold something at the side
const BEBAS = ['berdiri', 'berjalan', 'menoleh', 'menunjuk', 'menelepon', 'melambai', 'menghitung'];
export type TokohProps = {pose?: string; expr?: string; frame: number; u?: number; position?: V3; rotationY?: number; scale?: number;
  topi?: boolean; bawa?: boolean;  // hat on, thing in the hand: both on unless a scene says otherwise
  sendi?: Partial<Pose>;  // joint angles that replace the pose's own (a rider on a motorcycle)
  ucap?: [number, number]};  // the mouth while speaking (bicara.ts)
export const Tokoh: React.FC<TokohProps & {rupa: Rupa}> = ({rupa, pose = 'berdiri', expr = 'biasa', frame, u = 0, position = [0, 0, 0], rotationY = 0, scale = 1, topi = true, bawa = true, sendi, ucap}) => {
  const m = sekali(`bahan-${rupa.nama}`, () => buatBahan(rupa)), p = {...poseAt(pose, frame, u), ...sendi}, bk = p.lie ? 0 : rupa.bungkuk ?? 0, badanX = 0.18 * (rupa.bahu ?? 1);
  if (pose === 'menelepon') { p.sh = [[-1.6, 0.34], p.sh[1]]; p.el = [-2.2, p.el[1]]; }  // these arms are longer than person.tsx's: this brings the phone to the ear
  const pegang = bawa && !!rupa.Bawa && BEBAS.includes(pose), lebar = Math.max(rupa.gemuk ?? 0, 0) * 1.6;
  const sh = p.sh.map(([a, b], i): [number, number] => [(i && pegang && rupa.lenganBawa ? rupa.lenganBawa[0] : a) - bk, b + (Math.abs(a) < 1 && b < 1 ? lebar : 0)]) as [[number, number], [number, number]];
  const el = [p.el[0], pegang && rupa.lenganBawa ? rupa.lenganBawa[1] : p.el[1]], lean = (p.lean ?? 0) + bk;
  const g = sekali(`badan-${rupa.nama}`, () => {
    const B = barisBadan(rupa), z = muka(B, 0.88), uv = (q: V3): [number, number] => [q[0] / 0.6 + 0.5, (q[1] - 0.78) / 0.6];
    const [, wx, wz, wc] = ambil(B, 0), [, sx, sz, sc] = ambil(B, 0.09);
    return {
      B, z, wx, wz,
      depan: lonjong(B, {e: 0.88, a: () => [0, Math.PI], uv, nu: 32}), belakang: lonjong(B, {e: 0.88, a: () => [Math.PI, TAU], uv, nu: 32}),
      pinggul: lonjong([[0.68, 0.004, 0.02], [0.705, 0.05, 0.07], [0.75, wx * 0.81, wz * 0.89], [0.79, wx * 1.01, wz * 1.01], [0.835, wx * 1.025, wz * 1.05, wc + 0.003]], {e: 0.88}),
      sabuk: lonjong([[0.812, sx + 0.005, sz + 0.006, sc], [0.845, sx + 0.006, sz + 0.007, sc]], {e: 0.88, nv: 2}),
      keluar: lonjong([[0.725, wx + 0.03, wz + 0.038, wc], [0.727, wx + 0.034, wz + 0.042, wc], [0.8, wx + 0.022, wz + 0.028, wc], [0.86, sx + 0.004, sz + 0.004, sc]], {e: 0.88, nv: 12}),
      leher: lonjong([[1.29, 0.066, 0.064, -0.006], [1.33, 0.053, 0.053, -0.004], [1.4, 0.052, 0.052, 0.004]], {nu: 24, nv: 8}),
      // the stand of the collar and its two points, folded down over the chest
      kerah: lonjong([[1.31, 0.081, 0.077, -0.006], [1.362, 0.064, 0.063, -0.008]], {a: () => [Math.PI / 2 + 0.3, Math.PI / 2 + TAU - 0.3], nv: 4}),
      sayap: ([1, -1] as const).map((s) => lembar((a, b) => {
        const k = s > 0 ? a : 1 - a, x = s * (0.012 + 0.07 * k), y = 1.348 + 0.004 * k - b * (0.066 - 0.028 * k);
        return [x + s * b * 0.018, y, Math.max(z(x + s * b * 0.018, Math.min(y, 1.335)), 0.056 - k * 0.055) + 0.009];
      }, 10, 6)),
      // the cape of a hijab: over the shoulders, longer in front
      kerudung: lembar((a, b) => {
        const t = -TAU * a, depan = Math.max(Math.sin(t), 0), v = 1 - b, ry = ambil([[0, 0.092, 0.092, 0.0], [0.33, 0.168, 0.142, 0.004], [0.66, badanX + 0.054, 0.164 + (rupa.dada ?? 0) * 0.7, 0.01], [1, badanX + 0.064, 0.176 + (rupa.dada ?? 0) + (rupa.perut ?? 0) * 0.35, 0.012]], v);
        return [Math.cos(t) * ry[1] * (1 + Math.sin(t * 7) * 0.012 * v), 1.375 - v * (0.24 + 0.11 * depan ** 2), ry[3] + Math.sin(t) * ry[2] * (1 + Math.sin(t * 7) * 0.02 * v)];
      }, 64, 24),
    };
  });
  const napas = 1 + Math.sin(frame * (p.br ? 0.5 : 0.1)) * (p.br ?? 0.006), kakiX = 0.083 * (0.55 + 0.45 * (g.wx / 0.16)), y0 = p.y ?? 0;
  // the right hand: its turn (to hold things upright) and its height over the floor
  const tangan = useMemo(() => {
    const rot = (x: number, zz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, 0, zz)), geser = (x: number, y: number, zz: number) => new THREE.Matrix4().makeTranslation(x, y, zz);
    const M = geser(0, 0.82 + y0, 0).multiply(rot(lean)).multiply(geser(-badanX, 0.402, -0.004)).multiply(rot(sh[1][0], -(sh[1][1] + 0.06))).multiply(geser(0, -0.255, 0)).multiply(rot(el[1])).multiply(geser(0, -0.305, 0));
    const pos = new THREE.Vector3(), q = new THREE.Quaternion(); M.decompose(pos, q, new THREE.Vector3());
    return {q: q.invert(), lantai: pos.y};
  }, [y0, lean, badanX, sh[1][0], sh[1][1], el[1]]);
  const rok = rupa.bawah.jenis === 'rok', rokProps = {hip: p.hip, knee: p.knee, pinggang: [g.wx + 0.006, g.wz + 0.008] as [number, number], ujung: rupa.bawah.ujung ?? 0.9};
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale * (rupa.tinggi ?? 1)}>
      <group position={[0, p.lie ? 0.14 : y0, p.lie ? 0.8 : 0]} rotation={[p.lie ? -Math.PI / 2 : 0, 0, 0]}>
        <Kaki side={1} hip={p.hip[0]} knee={p.knee[0]} x={kakiX} rupa={rupa} m={m} /><Kaki side={-1} hip={p.hip[1]} knee={p.knee[1]} x={kakiX} rupa={rupa} m={m} />
        {rok ? <Rok {...rokProps} bahan={m.rok} /> : <mesh geometry={g.pinggul} material={m.celana} castShadow />}
        {rupa.celemek && <Rok {...rokProps} ujung={rokProps.ujung * 0.74} bahan={m.aksen} tebal={0.016} busur={[0.35, Math.PI - 0.35]} />}
        <group position={[0, 0.82, 0]} rotation={[lean, 0, 0]}><group position={[0, -0.82, 0]}>
          {rupa.sabuk && <><mesh geometry={g.sabuk} material={m.sabuk} /><mesh position={[0, 0.8285, g.z(0, 0.83) + 0.009]} material={m.emas}><boxGeometry args={[0.046, 0.03, 0.008]} /></mesh></>}
          <group position={[0, 0.8, 0]} scale={[1, napas, napas]}><group position={[0, -0.8, 0]}>
            <mesh geometry={g.depan} material={m.depan} castShadow receiveShadow /><mesh geometry={g.belakang} material={m.belakang} castShadow receiveShadow />
            {rupa.baju.keluar && <mesh geometry={g.keluar} material={m.kelim} castShadow />}
            {rupa.baju.kerah && <><mesh geometry={g.kerah} material={m.kerah} />{g.sayap.map((x, i) => <mesh key={i} geometry={x} material={m.kerah} castShadow />)}</>}
            {rupa.topi === 'hijab' && <mesh geometry={g.kerudung} material={m.hijab} castShadow />}
            {rupa.Badan && <rupa.Badan m={m} z={g.z} baris={g.B} />}
          </group></group>
          <Lengan side={1} sh={sh[0]} el={el[0]} x={badanX} rupa={rupa} tunjuk={pose === 'menunjuk'} hp={pose === 'menelepon'} m={m} />
          <Lengan side={-1} sh={sh[1]} el={el[1]} x={badanX} rupa={rupa} tunjuk={false} genggam={pegang ? 1.35 : undefined} m={m}>
            {pegang && rupa.Bawa && <group quaternion={tangan.q}><rupa.Bawa m={m} lantai={tangan.lantai} /></group>}
          </Lengan>
          <mesh geometry={g.leher} material={m.kulit} castShadow />
          <group position={[0, 1.36, 0]} rotation={[(p.pitch ?? 0) - bk * 0.8, p.yaw ?? 0, 0]} scale={rupa.kepala ?? 1}><group position={[0, 0.165, 0.004]}><Kepala expr={expr} frame={frame} topi={topi} rupa={rupa} m={m} ucap={ucap} /></group></group>
        </group></group>
      </group>
    </group>
  );
};
