import * as THREE from 'three';
import {Baris, TAU, lembar, lonjong, muka, pita, sekali} from './bentuk';
import type {Bahan, Rupa} from './tokoh';

// ------------------------------------------------------------------ the head (origin at its middle, chin at -0.19)
export const KEPALA: Baris[] = [[-0.19, 0.012, 0.012, 0.055], [-0.183, 0.06, 0.05, 0.047], [-0.155, 0.101, 0.095, 0.032], [-0.1, 0.136, 0.137, 0.016], [-0.035, 0.158, 0.159, 0.003], [0.035, 0.166, 0.168, -0.003], [0.1, 0.156, 0.161, -0.008], [0.15, 0.124, 0.13, -0.01], [0.18, 0.074, 0.08, -0.01], [0.192, 0.012, 0.012, -0.01]];
export const zMuka = muka(KEPALA);
// eyelids up/down (radians: larger opens), iris size, gaze; brow height and tilt (+ raises the inner end);
// mouth half width, corner lift, opening
type Raut = {atas: number; bawah: number; iris?: number; alis: [number, number]; mulut: [number, number, number]; lirik?: [number, number]};
const RAUT: Record<string, Raut> = {
  biasa: {atas: 0.55, bawah: 0.68, alis: [0, 0.02], mulut: [0.042, 0.009, 0]},
  senang: {atas: 0.55, bawah: 0.68, alis: [0.012, 0.05], mulut: [0.06, 0.022, 0.044]},
  kaget: {atas: 1.0, bawah: 0.95, iris: 0.8, alis: [0.03, 0.08], mulut: [0.026, -0.004, 0.056]},
  takut: {atas: 0.85, bawah: 0.75, iris: 0.75, alis: [0.018, 0.42], mulut: [0.045, -0.014, 0.018]},
  lega: {atas: 0.1, bawah: 0.55, alis: [0.01, 0.14], mulut: [0.046, 0.016, 0.008]},
  fokus: {atas: 0.28, bawah: 0.62, alis: [-0.012, -0.24], mulut: [0.034, -0.002, 0]},
  marah: {atas: 0.3, bawah: 0.62, alis: [-0.016, -0.46], mulut: [0.046, -0.018, 0.016]},
  datar: {atas: 0.27, bawah: 0.65, alis: [-0.002, 0], mulut: [0.036, 0, 0]},
};
const MATA = {x: 0.064, y: -0.002, r: 0.046};

const Mata: React.FC<{s: 1 | -1; r: Raut; kedip: boolean; lentik: boolean; m: Bahan}> = ({s, r, kedip, lentik, m}) => {
  const [atas, bawah] = kedip ? [-0.32, 0.3] : [r.atas, r.bawah], k = r.iris ?? 1, [lx, ly] = r.lirik ?? [0, 0];
  return (
    <group position={[s * MATA.x, MATA.y, zMuka(MATA.x, MATA.y) - 0.031]} rotation={[0, s * 0.16, 0]} scale={[1, 1.14, 1]}>
      <mesh material={m.putih}><sphereGeometry args={[MATA.r, 28, 20]} /></mesh>
      <group rotation={[Math.PI / 2 + ly, 0, 0]}><group rotation={[0, 0, lx + s * 0.13]}>
        <mesh material={m.iris}><sphereGeometry args={[MATA.r * 1.012, 28, 8, 0, TAU, 0, 0.56 * k]} /></mesh>
        <mesh material={m.pupil}><sphereGeometry args={[MATA.r * 1.022, 24, 6, 0, TAU, 0, 0.31 * k]} /></mesh>
      </group></group>
      <mesh position={[0.011, 0.011, MATA.r * 0.985]} visible={!kedip && r.atas > 0.25} material={m.kilau}><sphereGeometry args={[0.0062, 10, 8]} /></mesh>
      <mesh rotation={[-atas, 0, 0]} material={m.kelopak}><sphereGeometry args={[MATA.r * 1.07, 28, 14, 0, TAU, 0, Math.PI / 2]} /></mesh>
      {/* the lash line, on the edge of the upper lid */}
      <mesh rotation={[-atas + Math.PI / 2, 0, 0]} material={m.garisMata}><torusGeometry args={[MATA.r * 1.07, lentik ? 0.0042 : 0.0032, 6, 32]} /></mesh>
      {/* a woman's lashes: a flick at the outer corner */}
      {lentik && [0, 1].map((k) => <mesh key={k} position={[s * (0.043 - k * 0.007), Math.sin(atas) * 0.03 + 0.012 + k * 0.009, 0.024 + k * 0.006]} rotation={[0.3, 0, s * (-1.0 + k * 0.3)]} material={m.garisMata}><coneGeometry args={[0.0032, 0.019, 6]} /></mesh>)}
      <mesh visible={kedip || bawah < 0.6} rotation={[bawah + Math.PI, 0, 0]} material={m.kulit}><sphereGeometry args={[MATA.r * 1.03, 28, 14, 0, TAU, 0, Math.PI / 2]} /></mesh>
    </group>
  );
};

const Mulut: React.FC<{r: Raut; m: Bahan}> = ({r, m}) => {
  const [w, naik, buka] = r.mulut;
  const g = sekali(`mulut${r.mulut}`, () => {
    const y0 = -0.112, x = (s: number) => s * w, tengah = (s: number) => y0 + naik * (s * s - 0.4), l = (s: number) => Math.sqrt(Math.max(1 - s * s, 0));
    const atas = (t: number) => (s: number) => tengah(s) + (buka * 0.3 + t) * l(s), bawah = (t: number) => (s: number) => tengah(s) - (buka * 0.7 + t) * l(s);
    const xb = (s: number) => s * (w + 0.004);
    return {
      bibir: pita(xb, bawah(buka ? 0.0085 : 0.0045), atas(buka ? 0.005 : 0.0035), zMuka, 0.0015),
      dalam: buka ? pita(x, bawah(0), atas(0), zMuka, 0.003) : null,
      gigi: buka > 0.012 ? pita((s) => s * w * 0.9, (s) => atas(0)(s * 0.9) - Math.min(buka * 0.3, 0.012) * l(s), (s) => atas(-0.001)(s * 0.9), zMuka, 0.0042) : null,
      lidah: buka > 0.03 ? pita((s) => s * w * 0.6, (s) => bawah(-0.002)(s * 0.6), (s) => bawah(-0.002)(s * 0.6) + buka * 0.32 * l(s), zMuka, 0.0042) : null,
    };
  });
  return (
    <>
      <mesh geometry={g.bibir} material={buka ? m.bibir : m.garis} />
      {g.dalam && <mesh geometry={g.dalam} material={m.mulut} />}{g.gigi && <mesh geometry={g.gigi} material={m.gigi} />}{g.lidah && <mesh geometry={g.lidah} material={m.lidah} />}
    </>
  );
};

const Alis: React.FC<{s: 1 | -1; r: Raut; m: Bahan}> = ({s, r, m}) => {
  const [t, miring] = r.alis;
  const g = sekali(`alis${s}${r.alis}`, () => {
    // u runs from the inner to the outer end
    const y = (k: number) => 0.069 + t + 0.009 * (1 - k * k) - miring * 0.034 * k, tebal = (k: number) => 0.0088 * (1 - 0.35 * k) * Math.sqrt(Math.max(1 - k ** 6, 0));
    const x = (k: number) => s * (0.068 + 0.036 * k);
    return pita((q) => x(s * q), (q) => y(s * q) - tebal(s * q), (q) => y(s * q) + tebal(s * q), zMuka, 0.005);
  });
  return <mesh geometry={g} material={m.alis} />;
};

const Topi: React.FC<{m: Bahan}> = ({m}) => {
  const g = sekali('pet', () => ({
    pita: lonjong([[0.078, 0.171, 0.176, -0.006], [0.1, 0.173, 0.178, -0.006], [0.128, 0.173, 0.178, -0.006]], {nv: 6}),
    atas: lonjong([[0.126, 0.172, 0.177, -0.006], [0.15, 0.187, 0.192, -0.004], [0.176, 0.203, 0.21, -0.002], [0.192, 0.2, 0.207, -0.002], [0.204, 0.16, 0.166, -0.004], [0.21, 0.08, 0.085, -0.006], [0.211, 0.001, 0.001, -0.006]], {nu: 48}),
    // the peak: a crescent that dips towards the front
    lidah: lembar((u, v) => { const a = Math.PI * (0.5 + (0.5 - u) * 0.74), l = Math.sin(Math.PI * u) ** 0.6 * 0.085 * v; return [Math.cos(a) * (0.171 + l * 0.55), 0.084 - l * 0.42 - 0.006 * v * v, -0.006 + Math.sin(a) * (0.176 + l)]; }, 32, 8),
    tali: lonjong([[0.081, 0.1755, 0.1805, -0.006], [0.0865, 0.1765, 0.1815, -0.006], [0.092, 0.1755, 0.1805, -0.006]], {a: () => [0.12, Math.PI - 0.12], nv: 4}),
  }));
  return (
    <group position={[0, 0.016, 0]} rotation={[-0.09, 0, 0]}>
      <mesh geometry={g.pita} material={m.navyTua} castShadow /><mesh geometry={g.atas} material={m.navy} castShadow />
      <mesh geometry={g.lidah} material={m.kilap} castShadow /><mesh geometry={g.tali} material={m.emas} />
      {/* a winged wheel, the railwayman's emblem */}
      <group position={[0, 0.143, 0.185]} rotation={[0.55, 0, 0]}>
        <mesh material={m.emas}><torusGeometry args={[0.0125, 0.0036, 8, 20]} /></mesh>
        {[0, 1, 2].map((k) => <mesh key={k} rotation={[0, 0, k * 1.05]} material={m.emas}><boxGeometry args={[0.024, 0.0028, 0.003]} /></mesh>)}
        {[-1, 1].map((s) => [0, 1, 2].map((k) => <mesh key={`${s}${k}`} position={[s * (0.029 - k * 0.003), 0.008 - k * 0.0075, 0]} rotation={[0, 0, s * (0.3 - k * 0.12)]} material={m.emas}><boxGeometry args={[0.028 - k * 0.006, 0.005, 0.004]} /></mesh>))}
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ what people wear on their heads
// a cloth cap with a peak: the railway field cap and the red school cap
export const COKLAT = ['#7a5232', '#5e3d22'];
const TopiKain: React.FC<{m: Bahan; lencana?: string}> = ({m, lencana}) => {
  const g = sekali('topi_kain', () => ({
    atas: lonjong([[0.07, 0.17, 0.174, -0.006], [0.115, 0.1665, 0.172, -0.006], [0.16, 0.146, 0.154, -0.008], [0.189, 0.105, 0.112, -0.008], [0.202, 0.045, 0.05, -0.008], [0.204, 0.001, 0.001, -0.008]]),
    lidah: lembar((u, v) => { const a = Math.PI * (0.5 + (0.5 - u) * 0.62), l = Math.sin(Math.PI * u) ** 0.5 * 0.135 * v; return [Math.cos(a) * (0.17 + l * 0.42), 0.086 - l * 0.36 - (Math.cos(a) * v) ** 2 * 0.05, -0.006 + Math.sin(a) * (0.174 + l)]; }, 32, 8),
  }));
  return (
    <group position={[0, 0.006, 0]} rotation={[-0.08, 0, 0]}>
      <mesh geometry={g.atas} material={m.topi} castShadow /><mesh geometry={g.lidah} material={m.topi2} castShadow />
      <mesh position={[0, 0.205, -0.008]} material={m.topi2}><sphereGeometry args={[0.011, 12, 8]} /></mesh>
      {lencana && <mesh position={[0, 0.132, 0.163]} rotation={[1.25, 0, 0]}><cylinderGeometry args={[0.022, 0.022, 0.006, 5]} /><meshStandardMaterial color={lencana} /></mesh>}
    </group>
  );
};
// the same cap off the head (blown away, held in the hands): its opening at the origin
export const TopiLepas: React.FC<{c?: string}> = ({c = COKLAT[0]}) => { const m = sekali(`topi_lepas${c}`, () => new THREE.MeshStandardMaterial({color: c, roughness: 0.85, side: THREE.DoubleSide})); return <group position={[0, -0.08, 0]}><TopiKain m={{topi: m, topi2: m} as Bahan} /></group>; };
const Peci: React.FC<{m: Bahan}> = ({m}) => {
  const g = sekali('peci', () => lonjong([[0.092, 0.168, 0.174, -0.008], [0.21, 0.158, 0.168, -0.008], [0.222, 0.152, 0.162, -0.008], [0.224, 0.08, 0.09, -0.008], [0.224, 0.001, 0.001, -0.008]], {nv: 24}));
  return <group rotation={[-0.1, 0, 0]}><mesh geometry={g} material={m.topi} castShadow /></group>;
};
const Caping: React.FC<{m: Bahan}> = ({m}) => (
  <group position={[0, 0.2, -0.005]} rotation={[-0.09, 0, 0]}>
    <mesh material={m.topi} castShadow><coneGeometry args={[0.37, 0.21, 48, 1, true]} /></mesh>
    {[0.98, 0.72, 0.46, 0.22].map((k) => <mesh key={k} position={[0, 0.105 - 0.21 * k, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.topi2}><torusGeometry args={[0.37 * k, k > 0.9 ? 0.007 : 0.003, 6, 48]} /></mesh>)}
    {Array.from({length: 18}, (_, i) => <group key={i} rotation={[0, (i * TAU) / 18, 0]}><mesh position={[0.186, 0.001, 0]} rotation={[0, 0, 1.055]} material={m.topi2}><cylinderGeometry args={[0.0018, 0.0018, 0.42, 5]} /></mesh></group>)}
  </group>
);
// an open-face motorcycle helmet with its visor up
const HelmMotor: React.FC<{m: Bahan}> = ({m}) => {
  const g = sekali('helm_motor', () => {
    const T: Baris[] = [[-0.12, 0.168, 0.162, -0.02], [-0.06, 0.192, 0.194, -0.014], [0.03, 0.203, 0.208, -0.008], [0.11, 0.196, 0.202, -0.006], [0.175, 0.158, 0.165, -0.006], [0.212, 0.095, 0.1, -0.006], [0.226, 0.001, 0.001, -0.006]];
    const buka = (y: number) => (y < 0.07 ? 1.32 : Math.max(1.32 - (y - 0.07) * 40, 0));
    const a = (d: number) => (y: number): [number, number] => [Math.PI / 2 + buka(y) - d, Math.PI / 2 + TAU - buka(y) + d];
    return {kulit: lonjong(T, {a: a(0), nu: 60, nv: 60}), dalam: lonjong(T, {a: a(0.05), tebal: -0.012, nu: 48, nv: 40}),
      garis: lonjong([[0.128, 0.193, 0.199, -0.006], [0.15, 0.181, 0.188, -0.006]], {tebal: 0.002, nv: 4}),
      kaca: lembar((u, v) => { const x = Math.PI * (0.5 + (0.5 - u) * 0.84), y = 0.088 + v * 0.085, r = 0.212 - v * v * 0.02; return [Math.cos(x) * r, y + Math.sin(x) * 0.012, -0.006 + Math.sin(x) * (r + 0.018)]; }, 36, 8)};
  });
  return (
    <group>
      <mesh geometry={g.kulit} material={m.helm} castShadow /><mesh geometry={g.dalam} material={m.hitam2} /><mesh geometry={g.garis} material={m.putih} />
      <mesh geometry={g.kaca}><meshStandardMaterial color="#26323c" transparent opacity={0.72} roughness={0.08} metalness={0.2} side={THREE.DoubleSide} /></mesh>
      {[1, -1].map((s) => <group key={s}><mesh position={[s * 0.208, 0.085, 0]} rotation={[0, 0, Math.PI / 2]} material={m.hitam}><cylinderGeometry args={[0.022, 0.024, 0.012, 20]} /></mesh>
        <mesh position={[s * 0.128, -0.155, 0.045]} rotation={[-0.35, 0, s * -0.62]} material={m.hitam}><boxGeometry args={[0.016, 0.12, 0.004]} /></mesh></group>)}
    </group>
  );
};
const HelmProyek: React.FC<{m: Bahan}> = ({m}) => {
  const g = sekali('helm_proyek', () => ({
    atas: lonjong([[0.078, 0.183, 0.19, -0.006], [0.12, 0.181, 0.19, -0.006], [0.175, 0.153, 0.163, -0.006], [0.213, 0.095, 0.105, -0.006], [0.228, 0.001, 0.001, -0.006]]),
    bibir: lembar((u, v) => { const a = TAU * -u, d = 0.022 + 0.055 * Math.max(Math.sin(a), 0) ** 3; return [Math.cos(a) * (0.181 + d * v), 0.08 - 0.014 * v, -0.006 + Math.sin(a) * (0.188 + d * v)]; }, 48, 3),
  }));
  return (
    <group rotation={[-0.06, 0, 0]}>
      <mesh geometry={g.atas} material={m.topiKilap} castShadow /><mesh geometry={g.bibir} material={m.topiKilap} castShadow />
      {[-0.045, 0, 0.045].map((x) => <mesh key={x} position={[x, 0.125 - Math.abs(x) * 0.12, -0.006]} rotation={[0, Math.PI / 2, 0]} material={m.topiKilap}><torusGeometry args={[0.107, 0.0085, 8, 32, Math.PI]} /></mesh>)}
      <mesh position={[0, 0.128, 0.186]} rotation={[-0.25, 0, 0]}><boxGeometry args={[0.044, 0.03, 0.004]} /><meshStandardMaterial color="#f26a1b" /></mesh>
    </group>
  );
};
// the head part of a hijab: an inner band, and the cloth round the face down to under the chin (its cape is on the body)
const Hijab: React.FC<{m: Bahan}> = ({m}) => {
  const g = sekali('hijab', () => {
    const T: Baris[] = [[-0.235, 0.085, 0.085, 0.0], [-0.2, 0.108, 0.11, 0.012], [-0.15, 0.135, 0.128, 0.012], [-0.08, 0.163, 0.157, 0.006], [0, 0.179, 0.177, -0.002], [0.08, 0.176, 0.182, -0.01], [0.145, 0.143, 0.153, -0.016], [0.188, 0.085, 0.095, -0.016], [0.208, 0.001, 0.001, -0.014]];
    const lubang = (w: number, a0: number, b0: number) => (y: number): [number, number] => { const c = (a0 + b0) / 2, h = (a0 - b0) / 2, q = 1 - ((y - c) / h) ** 2, o = q > 0 ? w * q ** 0.42 : 0; return [Math.PI / 2 + o, Math.PI / 2 + TAU - o]; };
    return {luar: lonjong(T, {a: lubang(1.0, 0.108, -0.182), nu: 60, nv: 90}), ciput: lonjong(T, {a: lubang(0.95, 0.094, -0.176), tebal: -0.008, nu: 60, nv: 80})};
  });
  return <><mesh geometry={g.ciput} material={m.topi2} /><mesh geometry={g.luar} material={m.hijab} castShadow /></>;
};

// ------------------------------------------------------------------ hair
const Rambut: React.FC<{gaya: Rupa['rambut']['gaya']; tertutup: boolean; m: Bahan}> = ({gaya, tertutup, m}) => {
  const g = sekali('rambut', () => {
    const buka = (y: number) => (y < -0.045 ? 2.0 : y < -0.02 ? 1.62 - (y + 0.02) * 15.2 : y < 0.085 ? 1.62 - (y + 0.02) * 4.6 : Math.max(1.14 - (y - 0.085) * 16, 0));
    const a = (y: number): [number, number] => [Math.PI / 2 + buka(y), Math.PI / 2 + TAU - buka(y)];
    // long hair drawn back: a parting high on the forehead, covering the temples and the nape
    const tarik = (y: number): [number, number] => { const b = y < -0.03 ? 1.85 : y < 0.06 ? 1.5 - (y + 0.03) * 3.2 : Math.max(1.21 - (y - 0.06) * 15, 0); return [Math.PI / 2 + b, Math.PI / 2 + TAU - b]; };
    return {
      cepak: lonjong(KEPALA.slice(3), {a, tebal: 0.005, nu: 48, nv: 44}), tarik: lonjong(KEPALA.slice(3), {a: tarik, tebal: 0.013, helai: 0.0014, nu: 180, nv: 44}),
      jambul: lonjong([[0.088, 0.153, 0.149, -0.024], [0.115, 0.156, 0.168, -0.01], [0.158, 0.137, 0.156, 0.001], [0.193, 0.098, 0.115, 0.008], [0.209, 0.045, 0.055, 0.008], [0.212, 0.001, 0.001, 0.006]], {e: 0.96, helai: 0.0018, nu: 180}),
      ekor: lonjong([[-0.27, 0.001, 0.001, -0.02], [-0.25, 0.018, 0.016, -0.018], [-0.15, 0.04, 0.036, -0.008], [-0.05, 0.041, 0.036, 0], [0, 0.022, 0.022, 0]], {helai: 0.0016, nu: 120, nv: 20}),
      sanggul: lonjong([[-0.062, 0.001, 0.001], [-0.055, 0.04, 0.03], [0, 0.075, 0.055], [0.055, 0.04, 0.03], [0.062, 0.001, 0.001]], {helai: 0.0022, nu: 140, nv: 24}),
    };
  });
  if (gaya === 'none') return null;
  if (gaya === 'cepak') return <><mesh geometry={g.cepak} material={m.cepak} />{!tertutup && <mesh geometry={g.jambul} material={m.rambut} castShadow />}</>;
  return (
    <>
      <mesh geometry={g.tarik} material={m.rambut} castShadow />
      {gaya === 'kuncir' && <group position={[0, 0.075, -0.178]} rotation={[0.24, 0, 0]}><mesh rotation={[Math.PI / 2, 0, 0]} material={m.aksen}><torusGeometry args={[0.024, 0.009, 8, 20]} /></mesh><mesh geometry={g.ekor} material={m.rambut} castShadow /></group>}
      {gaya === 'sanggul' && <group position={[0, 0.01, -0.2]}><mesh geometry={g.sanggul} material={m.rambut} castShadow /><mesh position={[0.03, 0.045, -0.02]} rotation={[0.3, 0, -0.9]} material={m.emas}><cylinderGeometry args={[0.003, 0.003, 0.15, 8]} /></mesh></group>}
    </>
  );
};

const Kerut: React.FC<{m: Bahan}> = ({m}) => {
  const g = sekali('kerut', () => {
    const l = (x0: number, y0: number, x1: number, y1: number, k: number) => {
      const x = (s: number) => x0 + ((x1 - x0) * (s + 1)) / 2, y = (s: number) => y0 + ((y1 - y0) * (s + 1)) / 2 + k * (1 - s * s), t = (s: number) => 0.0016 * Math.sqrt(1 - s * s * 0.98);
      return pita(x, (s) => y(s) - t(s), (s) => y(s) + t(s), zMuka, 0.0015);
    };
    return [l(-0.05, 0.1, 0.05, 0.1, 0.005), l(-0.04, 0.115, 0.04, 0.115, 0.005), ...[1, -1].flatMap((s) => (s > 0 ? [l(0.034, -0.062, 0.062, -0.103, 0.004), l(0.108, 0.004, 0.128, 0.012, 0), l(0.108, -0.008, 0.128, -0.012, 0)] : [l(-0.062, -0.103, -0.034, -0.062, 0.004), l(-0.128, 0.012, -0.108, 0.004, 0), l(-0.128, -0.012, -0.108, -0.008, 0)]))];
  });
  return <>{g.map((x, i) => <mesh key={i} geometry={x} material={m.kerut} />)}</>;
};

// ucap: the mouth while speaking (half width, opening), in steps so that its shapes are few
export const Kepala: React.FC<{expr: string; frame: number; topi: boolean; rupa: Rupa; m: Bahan; ucap?: [number, number]}> = ({expr, frame, topi, rupa, m, ucap}) => {
  const r0 = RAUT[expr] ?? RAUT.biasa, r: Raut = ucap ? {...r0, mulut: [Math.round(ucap[0] / 0.003) * 0.003, r0.mulut[1] * 0.6, Math.max(Math.round(ucap[1] / 0.004) * 0.004, 0.002)]} : r0, kedip = (frame + rupa.nama.length * 13) % 97 < 4, pakai = rupa.topi === 'hijab' ? 'hijab' : rupa.helm ? undefined : topi ? rupa.topi : undefined;
  const g = sekali('kepala', () => ({kepala: lonjong(KEPALA, {nu: 48, nv: 48}), kumis: pita((s) => s * 0.043, (s) => -0.086 - 0.012 * s * s - 0.004, (s) => -0.086 - 0.012 * s * s + 0.0085 * Math.sqrt(1 - s ** 4 * 0.98), zMuka, 0.006)}));
  return (
    <group>
      <mesh geometry={g.kepala} material={m.kulit} castShadow />
      {pakai !== 'hijab' && <Rambut gaya={rupa.rambut.gaya} tertutup={!!pakai || !!rupa.helm} m={m} />}
      {([1, -1] as const).map((s) => (
        <group key={s}>
          <Mata s={s} r={r} kedip={kedip} lentik={!!rupa.perempuan} m={m} /><Alis s={s} r={r} m={m} />
          {/* ear: a rim and its hollow */}
          {pakai !== 'hijab' && pakai !== 'helm_motor' && !rupa.helm && <group position={[s * 0.165, -0.01, -0.008]} rotation={[0, s * 0.35, s * -0.12]}>
            <mesh scale={[0.35, 1, 0.72]} material={m.kulit} castShadow><sphereGeometry args={[0.043, 18, 14]} /></mesh>
            <mesh position={[s * 0.009, 0, 0.006]} scale={[0.25, 0.68, 0.46]} material={m.kelopak}><sphereGeometry args={[0.041, 14, 10]} /></mesh>
            {rupa.perempuan && <mesh position={[s * 0.01, -0.044, 0.01]} material={m.emas}><sphereGeometry args={[0.0075, 12, 8]} /></mesh>}
          </group>}
          {/* the wings of the nose */}
          <mesh position={[s * 0.019, -0.052, zMuka(0.019, -0.052) + 0.004]} scale={[1, 0.82, 0.9]} material={m.kulit}><sphereGeometry args={[0.0145, 14, 10]} /></mesh>
          {rupa.kacamata && <group position={[s * 0.066, -0.002, 0.187]} rotation={[0, s * 0.2, 0]}><mesh material={m.kacamata}><torusGeometry args={[0.052, 0.0042, 8, 32]} /></mesh>
            <mesh position={[s * 0.066, 0.006, -0.085]} rotation={[0, s * -0.13, 0]} material={m.kacamata}><boxGeometry args={[0.004, 0.005, 0.17]} /></mesh></group>}
          {rupa.pipi && <mesh position={[s * 0.098, -0.06, zMuka(0.098, -0.06) - 0.011]} rotation={[0, s * 0.6, 0]} scale={[1.2, 0.85, 0.5]} material={m.pipi}><sphereGeometry args={[0.027, 16, 12]} /></mesh>}
        </group>
      ))}
      {rupa.kacamata && <mesh position={[0, 0.006, 0.194]} material={m.kacamata}><boxGeometry args={[0.032, 0.005, 0.004]} /></mesh>}
      <mesh position={[0, -0.047, zMuka(0, -0.047) + 0.011]} scale={[1.05, 0.88, 1]} material={m.kulit}><sphereGeometry args={[0.0215, 20, 14]} /></mesh>
      <mesh position={[0, -0.024, zMuka(0, -0.024) - 0.002]} rotation={[-0.38, 0, 0]} scale={[0.95, 2.1, 0.85]} material={m.kulit}><sphereGeometry args={[0.0165, 16, 12]} /></mesh>
      <Mulut r={r} m={m} />
      {rupa.kumis && <mesh geometry={g.kumis} material={m.alis} />}{rupa.kerut && <Kerut m={m} />}
      {pakai === 'pet' && <Topi m={m} />}{pakai === 'kain' && <TopiKain m={m} lencana={rupa.topiC?.[2]} />}{pakai === 'peci' && <Peci m={m} />}{pakai === 'caping' && <Caping m={m} />}
      {(pakai === 'helm_motor' || rupa.helm) && <HelmMotor m={m} />}{pakai === 'helm_proyek' && <HelmProyek m={m} />}{pakai === 'hijab' && <Hijab m={m} />}
      {rupa.Kepala && <rupa.Kepala m={m} />}
    </group>
  );
};
