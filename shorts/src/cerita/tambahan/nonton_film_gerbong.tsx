import {useMemo} from 'react';
import * as THREE from 'three';
import {V3, rand} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {Ruang, tempatRuang} from '../../kit3d/ruang';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Diri, R, capai, kepalaDi} from './kardus_keripik_gembung';
import {fr, tarno} from './sawah_gerbong_copot';
import {BAPAK2, PEMUDA, mix, pose, sm} from './tikungan_rel_kampung';

// Looking back: an evening of films in Pak Tarno's living room (the ruang_tamu room, its television on the sideboard).
// beat 1: from beside the television to his face, a glass of tea in his hand; 2: over his shoulder, closing in on the
// screen where a cartoon wagon races down a hill; 3: wide from the corner, three neighbours nodding along with him.

const TV: V3 = [2.165, 0.89, 0.75], W = 0.92, H = 0.51;
const Rata: React.FC<{p: V3; s: [number, number]; c: string; rot?: number; o?: number}> = ({p, s, c, rot = 0, o = 1}) => <mesh position={p} rotation={[0, 0, rot]}><planeGeometry args={s} /><meshBasicMaterial color={c} toneMapped={false} transparent={o < 1} opacity={o} /></mesh>;
const Bulat: React.FC<{p: V3; r: number; c: string}> = ({p, r, c}) => <mesh position={p}><circleGeometry args={[r, 26]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>;
// the film, drawn flat on the screen: the hill falls to the right, the land streams past, the wagon bounces, speed lines
const TURUN = 0.36, bukit = (x: number) => 0.0 - x * Math.tan(TURUN);
const Film: React.FC<{tl: number}> = ({tl}) => {
  const tanah = useMemo(() => { const s = new THREE.Shape(); s.moveTo(-W / 2, -H / 2); s.lineTo(-W / 2, bukit(-W / 2)); s.lineTo(W / 2, bukit(W / 2)); s.lineTo(W / 2, -H / 2); s.closePath(); return s; }, []);
  const loncat = Math.abs(Math.sin(tl * 13)) * 0.012, x0 = 0.03 + 0.05 * Math.sin(tl * 2.1), lewat = (i: number, n: number, v: number, m: number) => ((((i / n) * (W - m) - tl * v) % (W - m)) + (W - m)) % (W - m) - (W - m) / 2;
  return (
    <group position={R(TV)} rotation={[0, -Math.PI / 2, 0]}>
      <Rata p={[0, 0, 0]} s={[W, H]} c="#ffb35c" /><Rata p={[0, 0.17, 0.0005]} s={[W, 0.17]} c="#ff8a4a" /><Bulat p={[0.29, 0.13, 0.001]} r={0.06} c="#fff0b0" />
      <mesh position={[0, 0, 0.002]}><shapeGeometry args={[tanah]} /><meshBasicMaterial color="#5a8f3a" toneMapped={false} /></mesh>
      {[0, 1, 2, 3].map((i) => { const x = lewat(i, 4, 1.1, 0.16); return <group key={i} position={[x, bukit(x) + 0.05, 0.0015]}><Rata p={[0, 0, 0]} s={[0.012, 0.1]} c="#5a3a22" /><Bulat p={[0, 0.06, 0.0002]} r={0.038} c="#2f6b34" /></group>; })}
      <Rata p={[0, 0, 0.003]} s={[W * 0.99 / Math.cos(TURUN) * 0.985, 0.014]} c="#3b2f28" rot={-TURUN} />
      {Array.from({length: 11}, (_, i) => { const x = lewat(i, 11, 1.6, 0.06); return <Rata key={i} p={[x, bukit(x) - 0.017, 0.0032]} s={[0.022, 0.012]} c="#c9a878" rot={-TURUN} />; })}
      <group position={[x0, bukit(x0) + loncat, 0.004]} rotation={[0, 0, -TURUN + 0.03 * Math.sin(tl * 17)]}>
        <Rata p={[0, 0.105, 0]} s={[0.25, 0.115]} c="#8f2a20" /><Rata p={[0, 0.107, 0.0004]} s={[0.236, 0.1]} c="#e0453a" />{[-0.09, -0.045, 0, 0.045, 0.09].map((x) => <Rata key={x} p={[x, 0.107, 0.0006]} s={[0.012, 0.09]} c="#b5302a" />)}<Rata p={[0, 0.042, 0.0004]} s={[0.27, 0.016]} c="#22252a" />
        {[-0.08, 0.08].map((x) => <group key={x} position={[x, 0.024, 0.0008]} rotation={[0, 0, -tl * 22]}><Bulat p={[0, 0, 0]} r={0.026} c="#1d1f23" /><Bulat p={[0, 0, 0.0002]} r={0.016} c="#c9ced2" /><Rata p={[0, 0, 0.0004]} s={[0.032, 0.005]} c="#1d1f23" /></group>)}
      </group>
      {Array.from({length: 9}, (_, i) => { const k = (tl * 3.2 + rand(i)) % 1, l = 0.06 + rand(i + 5) * 0.09, x = x0 - 0.17 - k * 0.1; return <Rata key={i} p={[x, bukit(x) + 0.045 + (i % 5) * 0.032, 0.005]} s={[l, 0.0055]} c="#ffffff" rot={-TURUN} o={0.95 * (1 - k * 0.7)} />; })}
      {[H / 2 + 0.012, -H / 2 - 0.012].map((y) => <Rata key={y} p={[0, y, 0.006]} s={[W + 0.05, 0.024]} c="#16181b" />)}
      <pointLight position={[0, 0.1, 0.5]} intensity={1.6 + 0.4 * Math.sin(tl * 19) + 0.3 * Math.sin(tl * 31)} distance={5} color="#ffc48a" />
    </group>
  );
};
const Gelas: React.FC<{p: V3}> = ({p}) => <group position={p}><mesh position={[0, 0.012, 0]} castShadow><cylinderGeometry args={[0.031, 0.026, 0.085, 20]} /><meshStandardMaterial color="#b5531c" roughness={0.15} emissive="#7a2f0a" emissiveIntensity={0.35} /></mesh><mesh position={[0, 0.022, 0]}><cylinderGeometry args={[0.036, 0.029, 0.12, 20, 1, true]} /><meshStandardMaterial color="#eaf6fb" transparent opacity={0.35} roughness={0.05} side={THREE.DoubleSide} /></mesh></group>;

const duduk = (nama: string, hero: Hero3D): Diri => { const t = tempatRuang('ruang_tamu', nama); return {hero, at: t.p, ry: t.ry}; };
export const nonton_film_gerbong = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = fr(s), T = duduk('sofa3', tarno(s));
  const angguk = (i: number) => 0.1 + 0.15 * Math.max(Math.sin(tl * 5.2 + i * 0.7), -0.3);
  const teguk = 0.05 * sm((u - 0.3) / 0.4), G = R([-1.45, 0.84 + teguk, 0.46]);
  const p = capai(T, pose('duduk', tl, {pitch: beat === 3 ? angguk(0) : 0.02, yaw: beat === 1 ? 0.06 : 0, lean: beat === 2 ? 0.32 : 0.06}), -1, [G[0], G[1] - 0.01, G[2]]);
  const tarnoDuduk = <><Badan d={T} p={p} expr={beat === 1 ? 'kaget' : 'fokus'} tl={tl} nama="duduk" /><Gelas p={G} /></>;
  if (beat === 2) return {cam: R([-2.38, 1.5, mix(0.52, 0.6, u)]), at: R([2.16, mix(1.4, 1.25, sm(u)), 0.66]), fov: mix(58, 39, sm(u)), dalam: true,
    benda: <group><Ruang jenis="ruang_tamu" frame={frame} lampu={0.75} /><Film tl={tl} />{tarnoDuduk}</group>};
  if (beat === 3) {
    const D: [Diri, number, string][] = [[duduk('sofa1', {pemeran: 'bapak_kampung'}), 0, 'fokus'], [duduk('sofa2', PEMUDA), 0, 'kaget'], [duduk('kursi_belakang1', BAPAK2), 0.75, 'fokus']];
    return {cam: R([0.95 - 0.35 * u, 1.62 + 0.1 * u, 1.95 + 0.17 * u]), at: R([-1.3, 0.42, -0.52]), fov: 70, dalam: true,
      benda: <group><Ruang jenis="ruang_tamu" frame={frame} lampu={0.9} /><Film tl={tl} />{tarnoDuduk}{D.map(([d, yaw, e], i) => <Badan key={i} d={d} p={pose('duduk', tl, {pitch: angguk(i + 1), yaw, lean: 0.08})} expr={e} tl={tl + i} nama="duduk" />)}</group>};
  }
  const k = kepalaDi(T, p);
  return {cam: R([mix(0.75, -0.25, sm(u)), mix(1.42, 1.3, u), mix(1.3, 0.85, sm(u))]), at: [k[0], k[1] - 0.3, k[2] + 0.04], fov: 42, dalam: true,
    benda: <group><Ruang jenis="ruang_tamu" frame={frame} /><Film tl={tl} />{tarnoDuduk}</group>};
};
