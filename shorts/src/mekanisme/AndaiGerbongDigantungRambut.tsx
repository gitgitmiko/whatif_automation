import {useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {UnitKereta} from '../kit3d/kereta/armada';
import {NamaPemeran, Pemeran} from '../kit3d/tokoh/pemeran';
import {Naskah, Rod, Sky, TOP, captionLines, viewsOf} from './dunia';
import {DuniaKereta, palangFor} from './duniaKereta';

// "Andai gerbong KRL digantung kepangan rambut": one empty, motorless KRL car (jr205 middle car, ~24 t) under a yellow
// portal crane in a depot yard west of the line (no overhead wire there). One head of hair holds ~10 t in theory.
// 1 hook: close on ONE taut braid, its fibres snapping, the camera races back to the whole car; TAS, it breaks, the car stays.
// 2 dark stage: one hair carries a small orange, then a whole head of hairs; back at the crane TWO braids, the needle creeps
//   to 20/24 of the way to the red line, both break.
// 3 a THIRD braid comes down; the needle reaches the line, cut to the wheels leaving the rail, 3 ORANG, the car hangs;
//   it is set down, the outer two braids go up and the camera closes in on the one left: frame 0 (loop).
// Everything at the crane is in yard coordinates: the car's centre on the ground is the origin, the car lies along z.

const XC = -45, ZC = -128;
const STAGE: V3 = [5000, 0, 0];
const RAIL = TOP + 0.146;                 // rail head
const ROOF = RAIL + 3.66;                 // jr205 roof
const BY = 5.05;                          // the lifting beam's centre, car standing
const EYE = 5.55;                         // the braids' lower ends, car standing
const LB = 3.2;                           // a braid's length
const DRUM = 12.25;                       // the drum's axle
const SLOT = 0.8;                         // the three hooks stand this far apart (along z)
const TON = 24, NAIK = 1.5;               // the car's weight; how high it is lifted (m)
const UP = 0.2;                           // the body comes up this far on its springs before the wheels leave the rail
const clamp = (x: number, a: number, b: number) => Math.min(Math.max(x, a), Math.max(a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ramp = (t: number, a: number, d: number) => smooth(clamp((t - a) / Math.max(d, 1e-3), 0, 1));
const wordAt = (n: Naskah, i: number, re: RegExp) => n.lines[i].words.find((x) => re.test(x.w.toLowerCase().replace(/[^a-z0-9]/g, '')))?.s;

// one braid at a moment: which hook (-1, 0, 1), broken since when (seconds, < 0 whole), its load in tons, how far it is
// away (0 on its hook, 1 out of the picture above)
type Kepang = {slot: -1 | 0 | 1; putus: number; beban: number; jauh: number};

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length, a1 = at(1), a2 = at(2);
  // the braids break on the spoken TAS! (or PUTUS), else on the line's key word
  const B1 = clamp(wordAt(n, 0, /^(tas|putus)$/) ?? key(0), 1.6, a1 - 1);
  const B2 = clamp(wordAt(n, 1, /^(tas|putus)$/) ?? (key(1) > a1 + 0.55 * (a2 - a1) ? key(1) : a2 - 1.5), a1 + 4.5, a2 - 0.9);
  const C2 = clamp(wordAt(n, 1, /^sekarang$/) ?? (key(1) < B2 - 2.5 ? key(1) : a1 + 0.45 * (B2 - a1)), a1 + 2.4, B2 - 2.4);  // back to the crane
  const S2 = clamp(wordAt(n, 1, /^(kepala|ribu)$/) ?? a1 + 0.55 * (C2 - a1), a1 + 1.2, C2 - 0.9);                          // the stage: one hair becomes a head of hair
  // line 3: the wheels leave the rail; the answer never before the key word
  const L0 = clamp(wordAt(n, 2, /^(lepas|terangkat)$/) ?? key(2), a2 + 2.2, L - 4.2);
  const A = Math.max(key(2), L0);
  const D = Math.max(L0 + 1.8, L - 2.9), R = L - D;   // the ending: set down, let go of two, close in
  const H = a2 + 0.36 * (L0 - a2);                    // the third braid is on its hook
  const turun = D + 0.4 * R, lepas = D + 0.42 * R, bersih = D + 0.7 * R;
  const jit = (t: number) => 0.18 * Math.sin(t * 23) + 0.12 * Math.sin(t * 37 + 1);
  const F0 = 7;                                       // the load at frame 0, and at the end
  // the crane's pull in tons: what the needle shows
  const pull = (t: number) => {
    if (t < B1) return F0 + 3 * Math.max(t, 0) / B1 + jit(t) * clamp(t * 3, 0, 1);
    if (t < C2) return Math.max(0, 10 * Math.exp(-(t - B1) * 9));
    if (t < B2) { const p = (t - C2) / (B2 - C2); return 4 + 16 * (1 - (1 - p) ** 1.6) + jit(t); }
    if (t < a2 - 0.1) return Math.max(0, 20 * Math.exp(-(t - B2) * 9));
    if (t < H) return 1.5;
    if (t < L0) {                                     // up, a silent pause just short of the line, then over it
      const p = (t - H) / (L0 - H);
      return 1.5 + 20 * ramp(p, 0, 0.62) + 2.5 * ramp(p, 0.8, 0.2) + jit(t) * 0.7 * clamp((1 - p) * 8, 0, 1);
    }
    if (t < turun) return TON + 1.5 * Math.exp(-(t - L0) * 1.2) * Math.sin(Math.min((t - L0) * 5, 1.57 + (t - L0) * 2)) + 0.25;
    return lerp(TON + 0.25, F0, ramp(t, turun, L - turun));
  };
  const lift = (t: number) => (t < L0 ? 0 : NAIK * Math.min(ramp(t, L0 - 0.15, 2.2) , 1) * (1 - ramp(t, D, turun - D)));
  // the body on its springs: up with the pull, a bounce when it is dropped back
  const naik = (t: number) => {
    const b = t >= B2 ? B2 : B1;
    if ((t >= B1 && t < C2) || (t >= B2 && t < a2 - 0.1)) return UP * (b === B1 ? 10 : 20) / TON * Math.exp(-(t - b) * 3.5) * Math.cos((t - b) * 13);
    return UP * Math.min(pull(t) / TON, 1);
  };
  const kepang = (t: number): Kepang[] => {
    const p = pull(t);
    if (t < C2) return [{slot: 0, putus: t - B1, beban: p, jauh: 0}];
    if (t < a2 - 0.1) return [-1, 1].map((s) => ({slot: s as 1, putus: t - B2 - (s > 0 ? 0.07 : 0), beban: p / 2, jauh: 0}));
    const luar = ramp(t, lepas, bersih - lepas), tiga = 1 - ramp(t, a2 - 0.1, H - a2);
    const b = p / (t < H ? 2 : 3);
    return [{slot: 0, putus: -1, beban: tiga > 0 ? 0 : t > turun ? Math.min(p, lerp(b, p, luar)) : b, jauh: tiga},
      ...(luar < 1 ? [-1, 1].map((s) => ({slot: s as 1, putus: -1, beban: luar > 0 ? 0 : b, jauh: luar})) : [])];
  };
  return {at, key, length: L, B1, B2, C2, S2, L0, A, D, H, turun, lepas, bersih, pull, lift, naik, kepang,
    // the hook block: a braid's length above the lifting beam; it jumps up when the braids let go
    kait: (t: number) => {
      const b = t >= B2 ? B2 : B1, d = t - b, bebas = (t >= B1 && t < C2) || (t >= B2 && t < a2 - 0.1);
      const jumlah = t < C2 ? 1 : t < a2 - 0.1 ? 2 : 3;
      if (bebas) return EYE + LB * 1.06 + 0.35 * (1 - Math.exp(-d * 7)) + 0.3 * Math.exp(-d * 3) * Math.sin(d * 12);
      const tarik = clamp(pull(t) / (t >= turun ? lerp(3, 1, ramp(t, lepas, bersih - lepas)) : jumlah) / 10, 0, 1);
      return EYE + naik(t) + lift(t) + LB * (1 + 0.06 * tarik);
    }};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ hair
const rambutTex = () => {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#2a180f'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {              // single hairs, running along the strand with a little drift
    const y = rand(i) * 256, k = rand(i + 900), d = (rand(i + 500) - 0.5) * 40;
    g.strokeStyle = k > 0.75 ? `rgba(150,96,56,${0.35 + rand(i + 70) * 0.4})` : k > 0.45 ? 'rgba(92,56,32,0.6)' : 'rgba(10,6,4,0.7)';
    g.lineWidth = 1 + rand(i + 30) * 1.8;
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(80, y + d, 170, y - d, 256, y); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 2); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
const Rambut: React.FC<{map: THREE.Texture}> = ({map}) => <meshStandardMaterial map={map} roughness={0.36} metalness={0.12} />;

// a line of length len from `from`, going up (arah 1) or down (-1), curling over by `tekuk` radians towards +-z; `bow` is
// the sideways swing of its middle (a plucked string)
type Jalur = {from: V3; arah: 1 | -1; len: number; tekuk: number; bow?: number};
const tulang = ({from, arah, len, tekuk, bow = 0}: Jalur, n: number) => {
  const out: {p: V3; dir: V3; nor: V3}[] = [];
  let y = from[1], z = from[2];
  for (let i = 0; i <= n; i++) {
    const a = tekuk * (i / n), b = bow * Math.sin(Math.PI * i / n);
    out.push({p: [from[0] + b, y, z + b], dir: [0, arah * Math.cos(a), Math.sin(a)], nor: [0, -arah * Math.sin(a), Math.cos(a)]});
    y += arah * Math.cos(a) * len / n; z += Math.sin(a) * len / n;
  }
  return out;
};
const UP_Y = new THREE.Vector3(0, 1, 0);
const arahkan = (d: V3) => new THREE.Quaternion().setFromUnitVectors(UP_Y, new THREE.Vector3(...d).normalize());
// a tuft: thin cones flaring round a direction
const Jumbai: React.FC<{p: V3; dir: V3; n: number; len: number; buka: number; r?: number; seed: number}> = ({p, dir, n, len, buka, r = 0.03, seed}) => (
  <group position={p} quaternion={arahkan(dir)}>
    {Array.from({length: n}, (_, i) => {
      const a = i * 2.4, b = buka * Math.sqrt((i + 0.6) / n), l = len * (0.6 + 0.5 * rand(seed + i));
      return (
        <group key={i} rotation={[0, a, 0]}><group rotation={[0, 0, b]}>
          <mesh position={[0, l / 2, 0]} castShadow><coneGeometry args={[r, l, 5]} /><meshStandardMaterial color={i % 3 ? '#2c1a10' : '#6a4326'} roughness={0.45} /></mesh>
        </group></group>
      );
    })}
  </group>
);
// three strands weaving round one another; `robek`: the far end is torn (frayed) rather than tied
const Kepangan: React.FC<{map: THREE.Texture; jalur: Jalur; tebal: number; fase?: number; robek?: boolean; seed?: number}> = ({map, jalur, tebal, fase = 0, robek, seed = 0}) => {
  const {geo, ujung} = useMemo(() => {
    const n = Math.max(24, Math.round(jalur.len * 26)), s = tulang(jalur, n), S = Math.SQRT1_2;
    const geo = [0, 1, 2].map((k) => {
      const pts = s.map(({p, nor}, i) => {
        const l = (i / n) * jalur.len, q = fase + l * 2 * Math.PI / 0.78 * jalur.arah + k * 2 * Math.PI / 3;
        const tepi = Math.min(1, 0.35 + l / 0.25, robek ? 1 : 0.35 + (jalur.len - l) / 0.25);        // drawn in at the bands
        const a = 0.118 * tebal * tepi * Math.sin(q), b = 0.06 * tebal * tepi * Math.sin(2 * q);      // flat side to the camera
        return new THREE.Vector3(p[0] + S * (a + b), p[1] + nor[1] * S * (a - b), p[2] + nor[2] * S * (a - b));
      });
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.088 * tebal, 9, false);
    });
    return {geo, ujung: s[n]};
  }, [jalur.from[0], jalur.from[1], jalur.from[2], jalur.len, jalur.tekuk, jalur.bow, jalur.arah, tebal, fase, robek]);
  useEffect(() => () => geo.forEach((g) => g.dispose()), [geo]);
  const f = jalur.from;
  // a band: the red elastic, two turns of it, and the loop of hair that goes over the hook or through the shackle
  const Ikat: React.FC<{y: number; arah: number}> = ({y, arah}) => (
    <group position={[f[0], y, f[2]]}>
      {[0, 0.05].map((d) => <mesh key={d} position={[0, arah * (0.1 + d), 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.125, 0.035, 10, 24]} /><meshStandardMaterial color="#e3202a" roughness={0.35} emissive="#7a0c12" emissiveIntensity={0.4} /></mesh>)}
      <mesh position={[0, -arah * 0.07, 0]} rotation={[0, Math.PI / 2, 0]} castShadow><torusGeometry args={[0.13, 0.045, 10, 24]} /><Rambut map={map} /></mesh>
      <Jumbai p={[0, arah * 0.12, 0]} dir={[0, arah, 0]} n={9} len={0.26} buka={1.15} r={0.02} seed={seed + (arah > 0 ? 40 : 80)} />
    </group>
  );
  return (
    <group>
      {geo.map((g, i) => <mesh key={i} geometry={g} castShadow><Rambut map={map} /></mesh>)}
      <Ikat y={f[1]} arah={jalur.arah} />
      {!robek && <Ikat y={f[1] + jalur.arah * jalur.len} arah={-jalur.arah} />}
      {robek && <Jumbai p={ujung.p} dir={ujung.dir} n={26} len={0.55} buka={0.75} seed={seed} />}
    </group>
  );
};
// one hair that has snapped and springs away from the braid
const Serat: React.FC<{p: V3; arah: 1 | -1; sisi: 1 | -1; d: number; i: number}> = ({p, arah, sisi, d, i}) => {
  const buka = 1 - Math.exp(-d * 9) * Math.cos(d * 16), tekuk = sisi * (1.3 + rand(i + 5) * 1.5) * buka;
  const g = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tulang({from: [0, 0, 0], arah, len: 0.5 + rand(i) * 0.45, tekuk}, 14).map((s) => new THREE.Vector3(...s.p))), 24, 0.013, 5, false), [arah, tekuk, i]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} position={p} rotation={[0, (rand(i + 9) - 0.2) * 1.4 + (sisi > 0 ? 0.6 : -0.6), 0]} castShadow><meshStandardMaterial color="#4a2c18" roughness={0.4} /></mesh>;
};

// ------------------------------------------------------------------ steel
const Balok: React.FC<{a: V3; b: V3; w: number; d?: number; c: string}> = ({a, b, w, d = w, c}) => {
  const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = v.length();
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={arahkan([v.x, v.y, v.z])} castShadow receiveShadow>
      <boxGeometry args={[w, l, d]} /><meshStandardMaterial color={c} metalness={0.25} roughness={0.5} />
    </mesh>
  );
};
const KUNING = '#f5b81c', BAJA = '#7d868f', GELAP = '#33383f';
const sudutJarum = (f: number) => (212 - (f / TON) * 176) * Math.PI / 180;   // 0 at the lower left, the car's weight at the upper right
const muka = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d')!, o = 512;
  g.fillStyle = '#fbfaf4'; g.beginPath(); g.arc(o, o, 512, 0, 7); g.fill();
  const garis = (f: number, r0: number, r1: number, w: number, col: string) => {
    const a = sudutJarum(f); g.strokeStyle = col; g.lineWidth = w;
    g.beginPath(); g.moveTo(o + Math.cos(a) * r0, o - Math.sin(a) * r0); g.lineTo(o + Math.cos(a) * r1, o - Math.sin(a) * r1); g.stroke();
  };
  g.strokeStyle = 'rgba(226,40,32,0.35)'; g.lineWidth = 120; g.beginPath(); g.arc(o, o, 415, -sudutJarum(TON), -sudutJarum(TON + 6.5)); g.stroke();
  for (let i = 0; i < 12; i++) garis(i * 2, i % 3 ? 420 : 380, 475, i % 3 ? 10 : 18, '#23262b');
  garis(TON, 250, 490, 44, '#e2201a');
  g.fillStyle = '#d31a14'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '150px Anton, sans-serif';
  g.fillText('BERAT', o + 10, 722); g.fillText('GERBONG', o + 10, 880);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
const Timbangan: React.FC<{f: number; p: V3}> = ({f, p}) => {
  const tex = useMemo(muka, []), nyala = clamp((f - 14) / 8, 0, 1);
  return (
    <group position={p} rotation={[0, -0.66, 0]} scale={1.35}>
      <mesh position={[0, 0, -0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[1, 1, 0.24, 48]} /><meshStandardMaterial color="#e9ebec" metalness={0.3} roughness={0.4} /></mesh>
      <mesh><torusGeometry args={[1, 0.075, 14, 60]} /><meshStandardMaterial color={GELAP} metalness={0.6} roughness={0.35} /></mesh>
      <mesh position={[0, 0, 0.01]}><circleGeometry args={[0.97, 60]} /><meshStandardMaterial map={tex} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.25} roughness={0.7} /></mesh>
      <group position={[0, 0, 0.06]} rotation={[0, 0, sudutJarum(f)]}>
        <mesh position={[0.36, 0, 0]}><boxGeometry args={[0.92, 0.075, 0.03]} /><meshStandardMaterial color="#e2201a" emissive="#ff2a10" emissiveIntensity={0.4 + nyala} /></mesh>
        <mesh position={[0.86, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.075, 0.16, 3]} /><meshStandardMaterial color="#e2201a" emissive="#ff2a10" emissiveIntensity={0.4 + nyala} /></mesh>
      </group>
      <mesh position={[0, 0, 0.08]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.11, 0.11, 0.08, 20]} /><meshStandardMaterial color="#22252a" metalness={0.6} roughness={0.3} /></mesh>
    </group>
  );
};

// the portal: two A-shaped legs beside the track, a box girder over it, the winch under the girder
const Derek: React.FC<{f: number; putar: number}> = ({f, putar}) => (
  <group>
    {[-4.6, 4.6].map((x) => (
      <group key={x}>
        {[-1, 1].map((s) => (
          <group key={s}>
            <Balok a={[x, 0.55, s * 2.3]} b={[x, 13.4, s * 0.55]} w={0.42} d={0.36} c={KUNING} />
            <Box p={[x, 0.42, s * 2.3]} s={[0.9, 0.35, 1.0]} c={GELAP} m={0.4} />
          </group>
        ))}
        <Balok a={[x, 4.6, -1.72]} b={[x, 4.6, 1.72]} w={0.24} c={KUNING} /><Balok a={[x, 9, -1.1]} b={[x, 9, 1.1]} w={0.22} c={KUNING} />
        <Balok a={[x, 4.7, -1.7]} b={[x, 8.9, 1.1]} w={0.13} c="#d99a0c" /><Balok a={[x, 0.8, 2.2]} b={[x, 4.5, -1.7]} w={0.13} c="#d99a0c" />
      </group>
    ))}
    <Box p={[0, 13.95, 0]} s={[11, 1.1, 1.15]} c={KUNING} m={0.2} />
    {[13.42, 14.48].map((y) => <Box key={y} p={[0, y, 0]} s={[11.1, 0.1, 1.4]} c="#d99a0c" m={0.2} />)}
    {Array.from({length: 9}, (_, i) => <Box key={i} p={[-4.8 + i * 1.2, 13.95, 0]} s={[0.09, 0.98, 1.3]} c="#d99a0c" m={0.2} />)}
    {[-1, 1].flatMap((s) => [0, 1, 2].map((i) => <Box key={`${s}${i}`} p={[s * (5.52), 13.6 + i * 0.36, 0]} s={[0.04, 0.18, 1.16]} c="#1d1f22" />))}
    <Box p={[0, 15.35, 0.6]} s={[11, 0.06, 0.06]} c="#e8e2d0" />{Array.from({length: 8}, (_, i) => <Box key={i} p={[-5.4 + i * 1.54, 14.95, 0.6]} s={[0.05, 0.85, 0.05]} c="#e8e2d0" />)}
    {/* the winch: cheeks, the drum with its turns of rope and spokes so its turning shows, the motor */}
    {[-1.05, 1.05].map((x) => <Box key={x} p={[x, 12.75, 0]} s={[0.12, 1.4, 0.7]} c={GELAP} m={0.4} />)}
    <group position={[0, DRUM, 0]} rotation={[putar, 0, 0]}>
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.4, 0.4, 1.7, 28]} /><meshStandardMaterial color="#c0392b" metalness={0.3} roughness={0.4} /></mesh>
      {Array.from({length: 10}, (_, i) => <mesh key={i} position={[(i < 5 ? -0.72 : 0.3) + (i % 5) * 0.1, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.42, 0.045, 8, 28]} /><meshStandardMaterial color="#59616a" metalness={0.7} roughness={0.35} /></mesh>)}
      {[-0.86, 0.86].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.6, 0.6, 0.07, 28]} /><meshStandardMaterial color="#e8b21a" metalness={0.3} roughness={0.4} /></mesh>)}
      {[0, 1, 2].flatMap((i) => [-0.91, 0.91].map((x) => <Box key={`${i}${x}`} p={[x, 0, 0]} s={[0.04, 1.1, 0.12]} c="#20242a" rot={[i * Math.PI / 3, 0, 0]} />))}
      <Box p={[-0.02, 0.41, 0]} s={[0.4, 0.06, 0.16]} c="#ffffff" />
    </group>
    <Box p={[1.6, DRUM, 0]} s={[0.9, 0.7, 0.7]} c="#2f6f9e" m={0.3} />
    <Timbangan f={f} p={[-2.7, 12.05, 0.95]} />
    <Balok a={[-2.7, 13.45, 0.3]} b={[-2.7, 12.6, 0.6]} w={0.22} c={GELAP} />
  </group>
);
// the hook block hanging on the drum's two ropes: y is where the braids' upper loops lie
const Kait: React.FC<{y: number}> = ({y}) => (
  <group>
    {[-0.5, 0.5].map((x) => <Rod key={x} a={[x, y + 0.85, 0]} b={[x, DRUM - 0.1, 0.4]} r={0.035} c="#3b4148" />)}
    {[-0.5, 0.5].map((x) => <mesh key={x} position={[x, y + 0.88, 0]} rotation={[0, Math.PI / 2, 0]} castShadow><torusGeometry args={[0.16, 0.06, 10, 24]} /><meshStandardMaterial color={BAJA} metalness={0.7} roughness={0.3} /></mesh>)}
    <Box p={[0, y + 0.62, 0]} s={[1.3, 0.3, 0.3]} c={KUNING} m={0.2} /><Box p={[0, y + 0.6, 0]} s={[0.34, 0.26, 2.2]} c={KUNING} m={0.2} />
    {[-1, 0, 1].map((s) => (
      <group key={s} position={[0, y + 0.2, s * SLOT]}>
        <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.06, 0.06, 0.18, 12]} /><meshStandardMaterial color={BAJA} metalness={0.7} roughness={0.3} /></mesh>
        {/* half a ring open at one side, its tip turned up: a crane hook */}
        <mesh rotation={[0, -0.78, 0.35 + Math.PI]} position={[0, -0.02, 0]} castShadow><torusGeometry args={[0.15, 0.05, 10, 24, Math.PI * 1.25]} /><meshStandardMaterial color="#c9d0d6" metalness={0.7} roughness={0.25} /></mesh>
        <mesh position={[0, 0.12, 0]}><sphereGeometry args={[0.075, 12, 10]} /><meshStandardMaterial color="#c9d0d6" metalness={0.7} roughness={0.25} /></mesh>
      </group>
    ))}
  </group>
);
// the lifting frame on the car's roof: a beam on two short stands, a crossbar at each end, a chain to each corner lug
const Rangka: React.FC = () => (
  <group>
    <Box p={[0, BY, 0]} s={[0.36, 0.1, 13.4]} c="#e2572b" m={0.3} /><Box p={[0, BY + 0.17, 0]} s={[0.36, 0.06, 13.4]} c="#e2572b" m={0.3} />
    <Box p={[0, BY - 0.17, 0]} s={[0.36, 0.06, 13.4]} c="#e2572b" m={0.3} /><Box p={[0, BY, 0]} s={[0.12, 0.36, 13.4]} c="#b8421c" m={0.3} />
    {[-4.4, 4.4].map((z) => <group key={z}><Box p={[0, (ROOF + BY - 0.2) / 2, z]} s={[0.26, BY - 0.2 - ROOF, 0.3]} c={GELAP} /><Box p={[0, ROOF + 0.03, z]} s={[0.9, 0.08, 0.6]} c="#202326" /></group>)}
    {[-6.5, 6.5].map((z) => (
      <group key={z}>
        <Box p={[0, BY, z]} s={[3.4, 0.24, 0.24]} c="#e2572b" m={0.3} />
        {[-1.53, 1.53].map((x) => (
          <group key={x}>
            {Array.from({length: 7}, (_, i) => (
              <mesh key={i} position={[x, BY - 0.2 - i * 0.19, z]} rotation={[0, i % 2 ? Math.PI / 2 : 0, 0]} scale={[0.72, 1.15, 1]} castShadow><torusGeometry args={[0.095, 0.027, 8, 16]} /><meshStandardMaterial color="#aab2b9" metalness={0.75} roughness={0.3} /></mesh>
            ))}
            <Box p={[x * 0.985, BY - 1.48, z]} s={[0.17, 0.2, 0.36]} c="#e2572b" m={0.3} />
          </group>
        ))}
      </group>
    ))}
    {[-1, 0, 1].map((s) => (
      <group key={s} position={[0, 0, s * SLOT]}>
        <Box p={[0, BY + 0.26, 0]} s={[0.12, 0.16, 0.34]} c={GELAP} m={0.4} />
        <mesh position={[0, EYE - 0.13, 0]} rotation={[0, -0.78, 0]} castShadow><torusGeometry args={[0.13, 0.04, 10, 24]} /><meshStandardMaterial color="#c9d0d6" metalness={0.7} roughness={0.25} /></mesh>
      </group>
    ))}
  </group>
);

const helix = () => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 2 * 5; pts.push(new THREE.Vector3(Math.cos(a) * 0.12, i / 120, Math.sin(a) * 0.12)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.026, 6, false);
};
const namaTex = () => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 160;
  const g = c.getContext('2d')!; g.fillStyle = '#1f3f6b'; g.fillRect(0, 0, 1024, 160);
  g.fillStyle = '#fff'; g.font = '112px Anton, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DEPO KERETA', 512, 86);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};

// ------------------------------------------------------------------ the yard: paving, the siding, the shed, the safety line
const DZ1 = -46, DZ2 = 27;                       // the siding's ends (yard z)
const Halaman: React.FC = () => {
  const nama = useMemo(namaTex, []);
  const sleepers = useMemo(() => [0, 9].flatMap((x) => Array.from({length: Math.floor((DZ2 - DZ1) / 0.65)}, (_, i) => ({p: [x, TOP - 0.08, DZ1 + i * 0.65] as V3, s: [2.6, 1, 1] as V3}))), []);
  const atap = useMemo(() => {
    const s = new THREE.Shape(); s.moveTo(-13.5, 0); s.lineTo(0, 3.4); s.lineTo(13.5, 0); s.lineTo(-13.5, 0);
    return new THREE.ExtrudeGeometry(s, {depth: 22, bevelEnabled: false});
  }, []);
  const HZ = -19;                                // the shed's front
  return (
    <group>
      <mesh position={[-2, 0.08, -8]} receiveShadow><boxGeometry args={[56, 0.38, 76]} /><meshStandardMaterial color="#b4b1a8" roughness={0.95} /></mesh>
      {Array.from({length: 9}, (_, i) => <Box key={i} p={[-2, 0.272, -42 + i * 8.5]} s={[56, 0.006, 0.06]} c="#8e8b83" shadow={false} />)}
      {[0, 9].map((x) => (
        <group key={x}>
          <mesh position={[x, 0.17, (DZ1 + DZ2) / 2]} receiveShadow><boxGeometry args={[3.5, 0.26, DZ2 - DZ1]} /><meshStandardMaterial color="#857f75" roughness={1} /></mesh>
          {[-0.75, 0.75].map((o) => (
            <group key={o}>
              <Box p={[x + o, TOP + 0.04, (DZ1 + DZ2) / 2]} s={[0.14, 0.08, DZ2 - DZ1]} c="#5b5048" m={0.5} />
              <Box p={[x + o, TOP + 0.113, (DZ1 + DZ2) / 2]} s={[0.07, 0.066, DZ2 - DZ1]} c="#c6ccd2" m={0.9} r={0.25} />
            </group>
          ))}
          {[-0.75, 0.75].map((o) => <Balok key={o} a={[x + o, 0.4, DZ2 - 2]} b={[x + o, 1.4, DZ2 - 0.6]} w={0.16} c={GELAP} />)}
          <Box p={[x, 1.3, DZ2 - 0.8]} s={[2.6, 0.45, 0.3]} c="#d8322a" />
        </group>
      ))}
      <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial color="#6b5a48" roughness={0.9} /></Many>
      {/* the safety line round the crane's work */}
      {[-6.4, 6.4].map((x) => <Box key={x} p={[x, 0.275, 0]} s={[0.22, 0.012, 27]} c="#ffd21e" shadow={false} />)}
      {[-13.5, 13.5].flatMap((z) => [-4.1, 4.1].map((x) => <Box key={`${x}${z}`} p={[x, 0.275, z]} s={[4.7, 0.012, 0.22]} c="#ffd21e" shadow={false} />))}
      {/* the depot shed: a gabled hall, both tracks run into its doors */}
      <group position={[4.5, 0, HZ]}>
        <Box p={[0, 7.6, -0.2]} s={[26, 1.4, 0.4]} c="#e6e3da" />
        {[-10.2, 0, 10.2].map((x) => <Box key={x} p={[x, 3.6, -0.2]} s={[x ? 5.4 : 3.8, 7, 0.4]} c="#e6e3da" />)}
        {[-13, 13].map((x) => <Box key={x} p={[x, 4.2, -11]} s={[0.3, 8.2, 22]} c="#d9d5ca" />)}
        <Box p={[0, 4.2, -21.8]} s={[26, 8.2, 0.3]} c="#4c5158" />
        {[-4.5, 4.5].map((x) => <group key={x}>{Array.from({length: 5}, (_, i) => <Box key={i} p={[x, 6.75 - i * 0.24, -0.05]} s={[5.2, 0.22, 0.1]} c={i % 2 ? '#7f99ad' : '#93adc0'} />)}</group>)}
        <mesh geometry={atap} position={[0, 8.3, -22]} castShadow><meshStandardMaterial color="#3f78a6" roughness={0.6} metalness={0.2} /></mesh>
        <mesh position={[0, 7.62, 0.03]}><planeGeometry args={[8.4, 1.25]} /><meshStandardMaterial map={nama} roughness={0.6} /></mesh>
      </group>
      {/* sleepers in a stack, ready for the track gang */}
      {Array.from({length: 4}, (_, j) => Array.from({length: 5}, (_x, i) => <Box key={`${i}${j}`} p={j % 2 ? [15.2, 0.4 + j * 0.24, -6 + i * 0.5] : [14.2 + i * 0.5, 0.4 + j * 0.24, -5]} s={j % 2 ? [2.4, 0.2, 0.3] : [0.3, 0.2, 2.4]} c="#7a6248" />))}
    </group>
  );
};

const ORANG: {siapa: NamaPemeran; p: V3; pose: string; ry: number}[] = [
  {siapa: 'teknisi_rel', p: [13.6, 0.275, -14.6], pose: 'menunjuk', ry: -0.75},
  {siapa: 'teknisi_rel', p: [15.2, 0.275, -13.4], pose: 'berdiri', ry: -0.85},
  {siapa: 'teknisi_rel', p: [8.2, 0.275, -15.2], pose: 'berdiri', ry: -0.5},
];
const SERAT = Array.from({length: 18}, (_, i) => ({y: 0.55 + rand(i * 3 + 2) * (LB - 1.1), arah: (rand(i * 5 + 1) > 0.5 ? 1 : -1) as 1 | -1, sisi: (i % 2 ? 1 : -1) as 1 | -1, k: i / 18}));

const Lapangan: React.FC<{t: number; frame: number; tl: TL}> = ({t, frame, tl}) => {
  const map = useMemo(rambutTex, []), pegas = useMemo(helix, []);
  const up = tl.naik(t), h = tl.lift(t), f = tl.pull(t), ky = tl.kait(t), naik = up + h;
  // the unit draws its own bogies: held down by `up`, they stay on the rail while the body rises
  const car = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    car.current!.children[0].children.forEach((g) => { if (g.type === 'Group' && Math.abs(Math.abs(g.position.x) - 6.9) < 0.01) g.position.y = -up; });
  });
  // the load swings a little, about the drum, only while it hangs
  const bebas = clamp(h / 0.5, 0, 1), ayun = 0.013 * Math.sin((t - tl.L0) * 1.9) * bebas;
  const terangkat = clamp(h / 0.25, 0, 1);
  return (
    <group>
      <Derek f={f} putar={-ky / 0.42} />
      <group position={[0, DRUM, 0]} rotation={[ayun, 0, ayun * 0.4]}><group position={[0, -DRUM, 0]}>
        <Kait y={ky} />
        {tl.kepang(t).map((k) => {
          const z = k.slot * SLOT, tebal = 1 - 0.12 * clamp(k.beban / 10, 0, 1), bawah = EYE + naik, seed = 11 * (k.slot + 2);
          if (k.putus >= 0) {       // broken: the lower half curls over onto the beam, the upper half whips at its hook
            const d = k.putus, s = k.slot || 1, tutup = 1 - Math.exp(-d * 4.2) * Math.cos(d * 7);
            return (
              <group key={k.slot}>
                <Kepangan map={map} robek seed={seed} tebal={1} jalur={{from: [0, bawah, z], arah: 1, len: LB * 0.47, tekuk: s * 2.5 * tutup}} />
                <Kepangan map={map} robek seed={seed + 5} tebal={1} fase={1} jalur={{from: [0, ky, z], arah: -1, len: LB * 0.45, tekuk: s * (1.9 * Math.exp(-d * 1.6) * Math.sin(d * 9) + 0.12)}} />
              </group>
            );
          }
          const tegang = k.beban / 10, len = k.jauh > 0 ? LB : ky - bawah;
          // one still coming (or going) hangs from its own thin line, in front of the hook block, then slides in
          const geser = -1.5 * clamp(k.jauh * 5, 0, 1), tinggi = 7.5 * clamp((k.jauh - 0.15) / 0.85, 0, 1);
          return (
            <group key={k.slot} position={[geser, tinggi, -geser * 0.3]}>
              <Kepangan map={map} seed={seed} tebal={tebal} jalur={{from: [0, bawah, z], arah: 1, len, tekuk: 0, bow: 0.022 * tegang * Math.sin(frame * 2.4 + k.slot)}} />
              {k.jauh > 0.02 && <Rod a={[0, bawah + len + 0.1, z]} b={[0, bawah + len + 9, z]} r={0.02} c="#e8e2d0" />}
              {/* its hairs let go one by one under load, all through the pull */}
              {SERAT.map((q, i) => {
                const [mulai, habis] = t < tl.B1 ? [-0.5, tl.B1] : t < tl.B2 ? [tl.C2 + 0.5, tl.B2] : [1e9, 1e9 + 1];
                const d = t - lerp(mulai, habis, q.k ** 0.8);
                return d > 0 && <Serat key={i} i={i + seed} d={d} arah={q.arah} sisi={q.sisi} p={[-0.05 + q.sisi * 0.09, bawah + q.y, z + q.sisi * 0.09]} />;
              })}
            </group>
          );
        })}
        <group position={[0, naik, 0]}><Rangka /></group>
        <group position={[0, RAIL + naik, 0]} rotation={[0, Math.PI / 2, 0]}>
          <group ref={car}><UnitKereta nama="jr205_tengah" frame={frame} /></group>
          {[-10.02, 10.02].map((x) => (                 // the gangway at each end: bellows, a door with its window
            <group key={x}>
              <Box p={[x, 2.15, 0]} s={[0.16, 2.2, 1.24]} c="#1f2226" /><Box p={[x * 1.008, 2.12, 0]} s={[0.06, 1.98, 0.86]} c="#a9aeb2" m={0.3} /><Box p={[x * 1.012, 2.5, 0]} s={[0.04, 0.8, 0.5]} c="#22303c" m={0.3} r={0.2} />
              {[-1.02, 1.02].map((z) => <Box key={z} p={[x, 2.5, z]} s={[0.05, 0.85, 0.42]} c="#22303c" m={0.3} r={0.2} />)}
              <Box p={[x * 1.02, 0.82, 0]} s={[0.5, 0.26, 0.3]} c="#3a3f45" m={0.5} />
            </group>
          ))}
          {/* the springs drawn bigger, glowing while the load comes off them */}
          {[-6.9, 6.9].flatMap((x) => [-1.2, 1.2].map((z) => (
            <mesh key={`${x}${z}`} geometry={pegas} position={[x, 0.52 - up, z]} scale={[1.1, 0.3 + up, 1.1]}><meshStandardMaterial color="#ff8a1f" emissive="#ff6a00" emissiveIntensity={0.2 + clamp(f / TON, 0, 1)} metalness={0.4} roughness={0.35} /></mesh>
          )))}
        </group>
      </group></group>
      {/* light in the gap between wheel and rail */}
      {terangkat > 0 && [-8, -5.8, 5.8, 8].flatMap((z) => [-0.75, 0.75].map((x) => <Box key={`${z}${x}`} p={[x, RAIL + 0.012, z]} s={[0.09, 0.02, 0.9]} c="#fff3b0" e="#ffd94a" ei={2.2 * terangkat} shadow={false} />))}
      {ORANG.map((o, i) => (
        <Pemeran key={i} siapa={o.siapa} pose={o.pose} expr={h > 0.05 ? 'senang' : 'kaget'} frame={frame + i * 9} position={o.p} rotationY={o.ry} sendi={{pitch: -0.25 - 0.05 * Math.sin(t + i)}} />
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ the dark stage: one hair, one small orange; then a head's worth of hairs
const Panggung: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const map = useMemo(rambutTex, []), d = t - tl.at(1);
  const a = 0.2 * Math.sin(d * 2.5) * Math.exp(-d * 0.12) + 0.03, L = 3.3, puncak = 5.6;
  const helai = useMemo(() => { const p = tulang({from: [0, 0, 0], arah: -1, len: L, tekuk: 0}, 30).map((s, i) => new THREE.Vector3(Math.sin(i * 0.55) * 0.025, s.p[1], Math.cos(i * 0.4) * 0.02)); return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 90, 0.034, 10, false); }, []);
  const kulit = useMemo(() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; g.fillStyle = '#ff8a12'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? 'rgba(200,86,0,0.45)' : 'rgba(255,190,90,0.4)'; g.beginPath(); g.arc(rand(i) * 256, rand(i + 1e3) * 256, 1.6, 0, 7); g.fill(); }
    const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(3, 2); return x;
  }, []);
  const daun = useMemo(() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.2, 0.22, 0.62, 0.05); s.quadraticCurveTo(0.25, -0.2, 0, 0); const g = new THREE.ExtrudeGeometry(s, {depth: 0.015, bevelEnabled: false, curveSegments: 16}); return g; }, []);
  // the curtain of hairs: each drops in from above, spread from the middle outwards
  const N = 900, k = clamp((t - tl.S2) / 0.9, 0, 1);
  const tirai = useMemo(() => Array.from({length: N}, (_, i) => ({x: (rand(i) - 0.5) * 6.4, z: -0.7 - rand(i + 2e3) * 1.6, l: 4.4 + rand(i + 4e3) * 1.6, m: rand(i + 6e3) * 0.45, r: rand(i + 8e3)})), []);
  const ada = tirai.map((h) => ({h, q: smooth(clamp((k - Math.abs(h.x) * 0.14 * 0.55 - h.m * 0.4) / 0.4, 0, 1))})).filter((x) => x.q > 0.01);
  const kel = (s: number) => ada.filter((_, i) => i % 3 === s).map(({h, q}) => ({p: [h.x + Math.sin(t * 1.6 + h.x * 2) * 0.03, 6.3 - h.l * q / 2, h.z] as V3, s: [1, h.l * q, 1] as V3}));
  return (
    <group position={STAGE}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#1a222c" roughness={0.8} /></mesh>
      <mesh position={[0, 8, -5]}><planeGeometry args={[60, 40]} /><meshStandardMaterial color="#22303f" roughness={1} /></mesh>
      <pointLight position={[-2.5, 4.5, 4.5]} intensity={45} color="#ffe2b8" /><pointLight position={[2.5, 4, -3.4]} intensity={50} color="#6fb4ff" />
      {/* a steel arm with a clamp that holds the hair's end */}
      <Box p={[0, 6.25, 0]} s={[7, 0.24, 0.3]} c={BAJA} m={0.6} r={0.35} />
      <Box p={[0, 5.95, 0]} s={[0.42, 0.45, 0.4]} c={KUNING} /><Box p={[0, 5.7, 0]} s={[0.2, 0.2, 0.26]} c={GELAP} m={0.5} />
      <mesh position={[0, 5.95, 0.26]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.1, 0.1, 0.16, 6]} /><meshStandardMaterial color="#c9d0d6" metalness={0.8} roughness={0.25} /></mesh>
      <group position={[0, puncak, 0]} rotation={[0, 0, a]}>
        <mesh geometry={helai} castShadow><meshStandardMaterial color="#8a5a34" emissive="#d98a3c" emissiveIntensity={0.45} roughness={0.3} /></mesh>
        <mesh position={[0, -L + 0.02, 0]}><torusGeometry args={[0.09, 0.034, 10, 20]} /><meshStandardMaterial color="#8a5a34" emissive="#d98a3c" emissiveIntensity={0.45} roughness={0.3} /></mesh>
        <group position={[0, -L - 0.86, 0]}>
          <mesh castShadow scale={[1, 0.92, 1]}><sphereGeometry args={[0.78, 40, 30]} /><meshStandardMaterial map={kulit} bumpMap={kulit} bumpScale={1.5} roughness={0.45} /></mesh>
          <mesh position={[0, 0.74, 0]}><cylinderGeometry args={[0.045, 0.07, 0.2, 8]} /><meshStandardMaterial color="#5d6b2a" roughness={0.8} /></mesh>
          <mesh geometry={daun} position={[0.04, 0.74, 0.02]} rotation={[-0.3, -0.25, 0.25]} scale={1.25} castShadow><meshStandardMaterial color="#3fa034" roughness={0.45} side={THREE.DoubleSide} /></mesh>
          <mesh geometry={daun} position={[-0.04, 0.74, 0]} rotation={[0.3, Math.PI - 0.3, 0.12]} scale={0.95} castShadow><meshStandardMaterial color="#57b545" roughness={0.45} side={THREE.DoubleSide} /></mesh>
        </group>
      </group>
      {['#6b4226', '#8d5a34', '#4a2c18'].map((c, i) => <Many key={c} at={kel(i)}><cylinderGeometry args={[0.018, 0.012, 1, 5]} /><meshStandardMaterial color={c} map={map} emissive={c} emissiveIntensity={0.7} roughness={0.35} /></Many>)}
    </group>
  );
};

// ------------------------------------------------------------------ cameras
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
// round the crane: az degrees from the west (0) towards the car's near end (90), d metres away, y high; geser moves the aim sideways
const kitar = (az: number, d: number, y: number, ay: number, fov: number, geser = 0): Shot => {
  const a = az * Math.PI / 180, gx = Math.sin(a) * geser, gz = Math.cos(a) * geser;
  return {cam: [XC - d * Math.cos(a) + gx, y, ZC + d * Math.sin(a) + gz], at: [XC + gx, ay, ZC + gz], fov, shadow: Math.max(d * 0.9, 9)};
};
const campur = (p: Shot, q: Shot, k: number): Shot => ({cam: p.cam.map((v, i) => lerp(v, q.cam[i], k)) as V3, at: p.at.map((v, i) => lerp(v, q.at[i], k)) as V3, fov: lerp(p.fov, q.fov, k), shadow: lerp(p.shadow, q.shadow, k)});
const HOOK = kitar(53, 6.5, 7.9, 6.35, 50);
const goyang = (t: number, b: number) => (t >= b ? 0.16 * Math.exp(-(t - b) * 5) * Math.sin((t - b) * 45) : 0);
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const tutup = (u: number, t: number): Shot => {          // hanging free: the camera rises round it, then dives to the braid
    const w = clamp((t - tl.L0 - 1.35) / Math.max(tl.D - tl.L0 - 1.35, 0.5), 0, 1.6);
    return campur(kitar(68 - 13 * w, 24.5 - 1.5 * w, 2.6 + 3.4 * w, 8.1, 52), HOOK, ramp(t, tl.D + 0.3 * (tl.length - tl.D), 0.7 * (tl.length - tl.D)));
  };
  return [
    // 1 close on the braid, then racing back to the whole car; a slow push in until it breaks
    {from: 0, look: (u, t) => {
      const s = kitar(60 - 6 * u, 25.5 - 5 * u, 8.5 - 0.9 * u, 7.9, 50), g = goyang(t, tl.B1);
      const m = campur(HOOK, s, ramp(t, 0.35, 1.9));
      return {...m, at: [m.at[0], m.at[1] + g, m.at[2]]};
    }},
    // 2a the stage: the orange swinging on one hair, backing off as the rest of the hair comes down
    {from: tl.at(1) - 0.1, look: (u, t) => {
      const k = ramp(t, tl.S2 - 0.2, 1.2);
      return {cam: [STAGE[0] - 1.3 + 1.6 * u, 2.7 + 0.4 * k, 7.4 - 0.7 * u + 1.8 * k], at: [STAGE[0], 1.65 + 0.1 * k, 0], fov: 46, shadow: 9, stage: true};
    }},
    // 2b the dial, the drum and two braids in one frame, creeping closer with the needle
    {from: tl.C2, look: (u, t) => { const s = kitar(47 - 5 * u, 13.8 - 2.6 * u, 9.2 + 0.5 * u, 9.7 + 0.45 * u, 50, -0.75); return {...s, at: [s.at[0], s.at[1] + goyang(t, tl.B2), s.at[2]]}; }},
    // 3a the third braid comes down and is hooked on, the pull begins
    {from: tl.at(2) - 0.1, look: (u) => kitar(40 + 8 * u, 15.5 - 3 * u, 8 + 1.2 * u, 8.6 + 0.6 * u, 50, -0.6)},
    // 3b low at the near bogie: the wheels come off the rail
    {from: tl.L0 - 0.4, look: (u) => ({cam: [XC - 4.3 + 0.4 * u, RAIL + 0.35 + 0.1 * u, ZC + 11.2 - 0.8 * u], at: [XC - 0.75, RAIL + 0.55 + 0.35 * u, ZC + 7.0], fov: 44, shadow: 12})},
    // 3c the whole car in the air, and the way back to frame 0
    {from: tl.L0 + 1.35, look: tutup},
  ];
};
const shotAt = (tl: TL, t: number) => {
  const shots = shotsOf(tl);
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].from) i++;
  const end = shots[i + 1]?.from ?? tl.length;
  return shots[i].look((t - shots[i].from) / (end - shots[i].from), t);
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, Math.min(u, tl.length - 0.01)), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.1; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.shadow, gelap = !!shot.stage;
  return (
    <>
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 150, 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', gelap ? 0.5 : 1.0]} />
      <ambientLight intensity={gelap ? 0.45 : 0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - 60, f[1] + 70, f[2] + 45]} target-position={f} intensity={gelap ? 1.6 : 3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Panggung t={t} tl={tl} /> : (
        <DuniaKereta frame={frame} t={t} palangAt={(u) => palangFor([], u)} kereta={[]} views={views}>
          <group position={[XC, 0, ZC]}><Halaman /><Lapangan t={t} frame={frame} tl={tl} /></group>
        </DuniaKereta>
      )}
    </>
  );
};

// ------------------------------------------------------------------ text on screen
const garis = (w: number) => ({WebkitTextStroke: `${w}px #000`, paintOrder: 'stroke fill' as const, fontFamily: 'Anton'});
// a head with a braid over its shoulder: one per braid on the crane, no number
const Kepala: React.FC<{s: number}> = ({s}) => (
  <svg width={104} height={124} viewBox="0 0 104 124" style={{transform: `scale(${s})`}}>
    <g stroke="#fff" strokeWidth={5} strokeLinejoin="round">
      <path d="M8 122 C8 92 28 84 52 84 C76 84 96 92 96 122 Z" fill="#2f6fb0" />
      <path d="M52 6 C26 6 20 28 22 50 C23 62 26 72 32 78 L72 78 C78 72 81 62 82 50 C84 28 78 6 52 6 Z" fill="#2a180f" />
    </g>
    <path d="M36 42 C44 40 56 36 62 28 C66 36 70 40 72 44 C72 64 64 76 53 76 C42 76 35 62 36 42 Z" fill="#d99a6c" />
    <g fill="#2a180f" stroke="#fff" strokeWidth={2.5}><ellipse cx="80" cy="74" rx="9" ry="8" /><ellipse cx="82" cy="86" rx="8.5" ry="8" /><ellipse cx="83" cy="98" rx="8" ry="8" /></g>
    <rect x="75" y="104" width="16" height="6" rx="3" fill="#e3202a" />
  </svg>
);
const Overlay: React.FC<{tl: TL; fps: number; tanya: string; angka: string}> = ({tl, fps, tanya, angka}) => {
  const frame = useCurrentFrame(), t = frame / fps;
  const pop = (from: number) => (t < from ? 0 : spring({frame: frame - Math.round(from * fps), fps, config: {damping: 9, stiffness: 190}}));
  const akhir = tl.length - 0.5, besar = t < tl.at(1) || t >= akhir;
  const jawab = t < akhir ? pop(tl.A) * (1 - ramp(t, akhir - 0.25, 0.25)) : 0;
  const kata = (isi: string, dari: number, sampai: number, top: number, size: number, warna: string) => t >= dari && t < sampai && (
    <div style={{position: 'absolute', top, width: '100%', textAlign: 'center', fontSize: size, lineHeight: 1.05, color: warna, letterSpacing: 2, transform: `scale(${pop(dari)})`, ...garis(12)}}>{isi}</div>
  );
  const panggung = t >= tl.at(1) - 0.1 && t < tl.C2, hampir = tl.C2 + 0.62 * (tl.B2 - tl.C2);
  const n = t < tl.C2 ? 1 : t < tl.H ? 2 : t < tl.lepas ? 3 : 1;
  const catat = panggung ? 'angka rata-rata · ilustrasi' : besar ? 'gerbong kosong tanpa motor · tebal kepangan ilustrasi' : 'hitungan ideal, beban merata · ilustrasi';
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {besar && <div style={{position: 'absolute', top: 120, width: '100%', boxSizing: 'border-box', textAlign: 'center', fontSize: 142, lineHeight: 1.06, color: '#fff', letterSpacing: 1, padding: '0 60px', ...garis(12)}}>{tanya}</div>}
      {!besar && jawab < 0.01 && t < tl.A && <div style={{position: 'absolute', top: 70, left: 50, fontSize: 54, color: '#fff', letterSpacing: 1, ...garis(7)}}>{tanya}</div>}
      {!besar && !panggung && t < tl.A && (
        <div style={{position: 'absolute', top: 160, left: 46, display: 'flex', gap: 10, background: 'rgba(12,16,22,0.6)', borderRadius: 22, padding: '10px 16px'}}>{Array.from({length: n}, (_, i) => <Kepala key={i} s={i === 2 ? pop(tl.H) : 1} />)}</div>
      )}
      {kata('PUTUS!', tl.B1, tl.at(1) - 0.1, 1275, 210, '#ff4a3a')}
      {kata('1 HELAI = 100 GRAM', tl.at(1) + 0.2, tl.S2, 250, 118, '#FFD400')}
      {kata('1 KEPALA = 100 RIBU HELAI', tl.S2, tl.C2, 250, 92, '#FFD400')}
      {kata('HAMPIR!', hampir, tl.B2, 815, 160, '#FFD400')}
      {kata('PUTUS LAGI!', tl.B2, tl.at(2) - 0.1, 1275, 180, '#ff4a3a')}
      {jawab > 0.01 && (
        <div style={{position: 'absolute', top: 130, width: '100%', textAlign: 'center', opacity: Math.min(jawab * 1.5, 1)}}>
          <div style={{fontSize: 118, lineHeight: 1.1, color: '#fff', letterSpacing: 2, ...garis(10)}}>TERANGKAT!</div>
          <div style={{fontSize: 225, lineHeight: 1.1, color: '#FFD400', letterSpacing: 2, transform: `scale(${jawab})`, ...garis(16)}}>{angka}</div>
        </div>
      )}
      {!((t >= tl.B1 && t < tl.at(1) - 0.1) || (t >= tl.B2 && t < tl.at(2) - 0.1)) && (
        <div style={{position: 'absolute', top: 1385, width: '100%', textAlign: 'center'}}>
          <span style={{fontFamily: 'sans-serif', fontWeight: 600, fontSize: 32, color: '#fff', background: 'rgba(12,16,22,0.55)', borderRadius: 14, padding: '6px 18px'}}>{catat}</span>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const AndaiGerbongDigantungRambut: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const bunyi = (s: number, nama: string, volume: number, lama?: number) => (
    <Sequence key={`${nama}${s}`} from={Math.max(0, Math.round(s * fps))} durationInFrames={lama === undefined ? undefined : Math.max(1, Math.round(lama * fps))}><Audio src={staticFile(`sfx/${nama}.wav`)} volume={volume} /></Sequence>
  );
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={frame / fps} tl={tl} />
      </ThreeCanvas>
      <Overlay tl={tl} fps={fps} tanya="BUTUH RAMBUT BERAPA ORANG?" angka="3 ORANG" />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.25} /></Sequence>
      {/* line 1: hairs snapping one after another, then TAS and the frame's clang */}
      {[0.15, 0.6, 1.0, 1.35].filter((s) => s < tl.B1 - 0.1).map((s) => bunyi(s, 'pop', 0.15))}
      {bunyi(tl.B1, 'slam', 0.45)}{bunyi(tl.B1 + 0.08, 'rantai', 0.3)}
      {/* line 2: the orange drops into its hair, the hairs rush in, the drum hums, a heartbeat, TAS again */}
      {bunyi(tl.at(1) + 0.2, 'boing', 0.25)}{bunyi(tl.S2, 'sparkle', 0.25)}
      {bunyi(tl.C2, 'machine', 0.18, tl.B2 - tl.C2)}{bunyi(tl.C2 + 0.5 * (tl.B2 - tl.C2), 'heartbeat', 0.35, 0.5 * (tl.B2 - tl.C2))}
      {bunyi(tl.B2, 'slam', 0.5)}{bunyi(tl.B2 + 0.08, 'rantai', 0.3)}
      {/* line 3: the third braid clicks on, the drum, silence just short of the line, the wheels ring off the rail */}
      {bunyi(tl.H, 'metal', 0.25)}{bunyi(tl.H + 0.1, 'machine', 0.18, 0.6 * (tl.L0 - tl.H))}
      {bunyi(tl.L0, 'metal', 0.3)}{bunyi(tl.A, 'correct', 0.4)}{bunyi(tl.A + 0.3, 'sorak', 0.2)}
      {bunyi(tl.turun, 'hit', 0.3)}
      {[naskah.lines[1].at - 0.1, tl.C2, naskah.lines[2].at - 0.1, tl.L0 + 1.35].map((s) => bunyi(s, 'whoosh', 0.15))}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
