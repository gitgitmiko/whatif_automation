import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {KeretaIndonesia} from '../kit3d/kereta/armada';
import {G, Naskah, Path, Rail, Rod, Sky, TOP, captionLines, viewsOf} from './dunia';
import {DuniaKereta, palangFor} from './duniaKereta';

// "Andai KRL 350 ton dipasangi layar": an empty 12-car KRL (cli125, brakes off) stands on a straight single track laid
// along the water's edge of the world's beach (x = -185, on the sand between the sea and the palms; no overhead line
// here: an illustration of a coastal line without wires). A mast on the front car's roof carries a square white sail;
// the wind blows from behind (+z to -z, the way the train faces), streaks of wind flow past, palms and a flag wave.
// 1 hook: close on the small sail (2 x 2 m, a bed sheet) snapping in the wind, the camera pushing in and swinging from
//   the side to behind; the wheels stand still. The question big from frame 0.
// 2 the sail grows on the key word: 4.5 m (a fishing boat's sail), 8 m (a billboard), then creeps larger; a gauge
//   "GAYA ANGIN" climbs towards the red "HAMBATAN RODA" line, the train shivers but stays. The guess: a giant football
//   pitch stands up ahead of the train with a "?", then shrinks away (far too big).
// 3 on the key word the sail fills to 12.8 m (164 m2), the gauge passes the line (green), the wheels turn and the KRL
//   rolls off, gently gathering speed; a volleyball court (18 x 9 m) lies on the sand beside the sail for size and the
//   answer appears. A quick dip to black and the camera is back at frame 0's picture on the next KRL standing further
//   down the beach with its small sail (loop).
// Physics (katalog): starting resistance ~2.5 kgf/t x 350 t = ~875 kgf (8.6 kN); 0.5 x 1.2 x 8.3^2 x 1.28 = ~54 N per m2
// of sail at 30 km/h, so ~160 m2. The gauge is the true force fraction (sail area / 161 m2).

const JENIS = 'krl_cli125';                 // 12 cars (front + 10 + tail), ~248 m, ~350 t loaded with nobody
const XP = -185;                            // the beach track, on the sand at the water's edge (LAUT_X = -178)
const pathP: Path = (s) => ({x: XP, z: -s, yaw: 0});   // faces -z, like path1
const SM = 10.1;                            // the mast: middle of the front car, this far behind its nose
const ROOF = TOP + 0.146 + 3.72;            // the KRL's roof
const BOOM = 0.9;                           // the sail's foot above the roof
const ZS1 = 150, ZS2 = -250;                // where each train's mast stands (z) when parked
const A0 = 2, A1 = 4.5, A2 = 8, AC = 11.6, A3 = 12.8;   // sail sides: sheet, fishing boat, billboard, the creep's end, the answer
const AREA = 161;                           // m2 of sail that matches the starting resistance
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / Math.max(d, 1e-3), 0), 1));
const clamp = (x: number, a: number, b: number) => Math.min(Math.max(x, a), Math.max(a, b));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const back = (x: number) => { const e = clamp(x, 0, 1) - 1; return 1 + 2.7 * e * e * e + 1.7 * e * e; };  // ease out with an overshoot
const deg = Math.PI / 180;

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length, a1 = at(1), a2 = at(2), k0 = key(0);
  const k1 = clamp(key(1), a1 + 0.2, a2 - 2.6);
  const K = Math.max(key(2), a2 + 0.3);                         // the answer: never before the last line's key word
  const E = clamp(L - 0.6, K + 2.4, L - 0.4);                   // the loop tail: frame 0's picture again
  const wb = n.lines[1].words.find((w) => /bola/i.test(w.w));    // the guess, as its word is said
  const GS = clamp(wb ? wb.s - 0.5 : a2 - 1.7, k1 + 1.6, a2 - 1.1);
  const s2 = k1 + 0.42 * (GS - k1);                             // second step; then the creep to the guess
  const c0 = s2 + 0.6;
  const size = (t: number) => {
    if (t >= E || t < k1) return A0;
    if (t < s2) return lerp(A0, A1, back((t - k1) / 0.55));
    if (t < c0) return lerp(A1, A2, back((t - s2) / 0.55));
    if (t < K) return lerp(A2, AC, Math.min((t - c0) / Math.max(GS - c0, 0.3), 1) ** 0.8);
    return lerp(AC, A3, back((t - K) / 0.6));
  };
  const hits = [k0, k1, s2, K];                                  // each a gust or a step: the cloth whumps
  const puff = (t: number) => hits.reduce((s, h) => s + (t >= h ? Math.exp(-(t - h) * 4) : 0), 0);
  const force = (t: number) => size(t) ** 2 / AREA;              // fraction of the starting resistance
  // the KRL rolls off on the answer and keeps gathering speed until the sail and the front cars are well out of frame
  // (~110 m by the loop tail): it visibly creeps off at once, then ever faster
  const MV = K + 0.15, DM = Math.max(E - MV, 0.5), V0 = 2.5, ACC = (2 * (110 - V0 * DM)) / DM ** 2;
  const move = (t: number) => (t < MV || t >= E ? 0 : V0 * (t - MV) + 0.5 * ACC * (t - MV) ** 2);
  // line 2: the train strains, the wheels shiver a couple of degrees the closer the force gets, but it stays put
  const shiver = (t: number) => {
    if (t < a1 || t >= MV) return 0;
    const k = clamp((force(t) - 0.1) / 0.75, 0, 1);
    const kick = hits.slice(1).reduce((s, h) => s + (t >= h ? Math.exp(-(t - h) * 6) : 0), 0);
    return (0.006 + 0.016 * k + 0.012 * kick) * Math.sin(t * 47);
  };
  const front1 = (t: number) => -ZS1 + SM + move(t) + shiver(t);
  const bola = (t: number) => (t < GS || t > GS + 1.6 ? 0 : t < GS + 0.7 ? back((t - GS) / 0.35) : 1 - ramp(t, GS + 0.7, 0.8));
  const court = (t: number) => (t < K + 0.15 || t >= E ? 0 : back((t - K - 0.15) / 0.45));
  return {at, key, length: L, k0, k1, s2, GS, K, E, MV, size, puff, force, move, shiver, front1, bola, court};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ textures
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
// a football pitch, 105 x 68 m: mown stripes, touchlines, halfway line, centre circle, both boxes
const pitchTex = () => canvasTex(1050, 680, (g) => {
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#3f9a3a' : '#4aab43'; g.fillRect(i * 75, 0, 75, 680); }
  g.strokeStyle = '#ffffff'; g.lineWidth = 9;
  g.strokeRect(20, 20, 1010, 640); g.beginPath(); g.moveTo(525, 20); g.lineTo(525, 660); g.stroke();
  g.beginPath(); g.arc(525, 340, 91, 0, Math.PI * 2); g.stroke();
  for (const x of [20, 1030 - 165]) { g.strokeRect(x, 138, 165, 403); g.strokeRect(x === 20 ? 20 : 1030 - 55, 248, 55, 183); }
  g.fillStyle = '#fff'; g.beginPath(); g.arc(525, 340, 8, 0, Math.PI * 2); g.fill();
});
// a beach-volley court, 18 x 9 m, laid on the sand: a raked, lighter sand bed, bright blue boundary tapes and the
// centre line under the net
const courtTex = () => canvasTex(1080, 540, (g) => {
  const W = 1080, H = 540, m = W / 18;
  g.fillStyle = '#efd9a6'; g.fillRect(0, 0, W, H);
  g.strokeStyle = 'rgba(160,130,80,0.25)'; g.lineWidth = 3;
  for (let y = 8; y < H; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y + 6); g.stroke(); }
  g.strokeStyle = '#1f6fe0'; g.lineWidth = 22; g.strokeRect(11, 11, W - 22, H - 22);
  g.beginPath(); g.moveTo(9 * m, 11); g.lineTo(9 * m, H - 11); g.stroke();
});

// ------------------------------------------------------------------ cloth: a grid pushed out downwind (-z)
const useCloth = (sx: number, sy: number) => useMemo(() => new THREE.PlaneGeometry(1, 1, sx, sy), [sx, sy]);
const billow = (geo: THREE.PlaneGeometry, f: (x: number, y: number) => number) => {
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, f(p.getX(i), p.getY(i)));
  p.needsUpdate = true;
  geo.computeVertexNormals();
};

// the sail on its mast: a square white sail between a yard and a boom, the mast stepped on a roof plate, stays to the roof
const Layar: React.FC<{a: number; t: number; puff: number}> = ({a, t, puff}) => {
  const geo = useCloth(18, 18);
  const depth = 0.24 + 0.1 * Math.min(puff, 1.4);
  billow(geo, (x, y) => {
    const belly = (1 - 4 * y * y) * (0.55 + 0.45 * (1 - 4 * x * x));
    const flutter = 0.012 * Math.sin(9 * x + 4 * y - t * 15) * (0.4 + Math.abs(x) * 2) + 0.006 * Math.sin(17 * y + t * 23);
    return -(depth * belly + flutter);
  });
  const top = BOOM + a, H = top + 0.5, w = a / 2 + 0.25;
  return (
    <group>
      <mesh position={[0, 0.05, 0]} castShadow><boxGeometry args={[1.1, 0.1, 1.1]} /><meshStandardMaterial color="#5c6268" metalness={0.6} roughness={0.4} /></mesh>
      <mesh position={[0, H / 2, 0.12]} castShadow><cylinderGeometry args={[0.07 + a * 0.008, 0.1 + a * 0.012, H, 12]} /><meshStandardMaterial color="#9aa1a8" metalness={0.7} roughness={0.35} /></mesh>
      {[top, BOOM].map((y) => (
        <mesh key={y} position={[0, y, 0.05]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.05 + a * 0.005, 0.05 + a * 0.005, a + 0.5, 10]} /><meshStandardMaterial color="#8a9198" metalness={0.7} roughness={0.35} />
        </mesh>
      ))}
      <mesh geometry={geo} position={[0, BOOM + a / 2, 0]} scale={[a, a, a]} castShadow>
        <meshStandardMaterial color="#fbf8ef" emissive="#fff4d8" emissiveIntensity={0.12} roughness={0.75} side={THREE.DoubleSide} />
      </mesh>
      {/* stays from the yard's ends down to the roof's corners, and from the boom's ends */}
      {[1, -1].map((sx) => <Rod key={`y${sx}`} a={[sx * w, top, 0.05]} b={[sx * 1.3, 0.1, -4.5]} r={0.018} c="#2a2a2a" />)}
      {[1, -1].map((sx) => <Rod key={`b${sx}`} a={[sx * w, BOOM, 0.05]} b={[sx * 1.3, 0.1, -2.2]} r={0.018} c="#2a2a2a" />)}
    </group>
  );
};

// a coconut palm bending in the wind: a curved trunk, eight fronds flapping downwind, a bunch of coconuts
const PalmAngin: React.FC<{p: V3; s: number; t: number; i: number}> = ({p, s, t, i}) => {
  const segs = [0, 1, 2, 3];
  return (
    <group position={p} scale={s}>
      {segs.map((k) => {
        const lean = 0.06 + k * 0.05;
        const z = -segs.slice(0, k).reduce((a, j) => a + Math.sin(0.06 + j * 0.05) * 1.6, 0);
        return <mesh key={k} position={[0, k * 1.55 + 0.8, z - Math.sin(lean) * 0.8]} rotation={[-lean, 0, 0]} castShadow>
          <cylinderGeometry args={[0.15 - k * 0.012, 0.19 - k * 0.012, 1.7, 7]} /><meshStandardMaterial color="#6e5639" roughness={1} />
        </mesh>;
      })}
      <group position={[0, 6.6, -1.2]}>
        {[0, 1, 2].map((k) => <mesh key={k} position={[Math.cos(k * 2.1) * 0.25, -0.25, Math.sin(k * 2.1) * 0.25]} castShadow><sphereGeometry args={[0.2, 8, 6]} /><meshStandardMaterial color="#5a4a22" roughness={0.8} /></mesh>)}
        {Array.from({length: 8}, (_, k) => {
          const a = k * (Math.PI / 4) + 0.3, down = k % 2 ? 0.55 : 0.35;
          // fronds on the windward side are blown over; all of them flap
          const flap = Math.sin(t * 7 + k * 1.3 + i) * 0.16 + Math.sin(t * 13 + k) * 0.05;
          const wind = Math.cos(a) * 0 + (Math.sin(a) > 0 ? -0.35 : 0.1);
          return (
            <group key={k} rotation={[0, a, 0]}>
              <group rotation={[0, 0, -(down + wind + flap)]}>
                <mesh position={[1.4, 0, 0]} castShadow><boxGeometry args={[2.8, 0.05, 0.55]} /><meshStandardMaterial color={k % 2 ? '#2e6e30' : '#3a7f36'} roughness={1} /></mesh>
                <mesh position={[3.0, -0.25, 0]} rotation={[0, 0, -0.35]} castShadow><boxGeometry args={[0.9, 0.04, 0.35]} /><meshStandardMaterial color="#2e6e30" roughness={1} /></mesh>
              </group>
            </group>
          );
        })}
      </group>
    </group>
  );
};

// a red-and-white flag streaming downwind from a pole on the sand
const Bendera: React.FC<{p: V3; t: number}> = ({p, t}) => {
  const geo = useCloth(14, 6);
  billow(geo, (x, y) => (x + 0.5) * (0.22 * Math.sin((x + 0.5) * 7 - t * 13) + 0.05 * Math.sin(y * 6 + t * 9)));
  return (
    <group position={p}>
      <mesh position={[0, 3.6, 0]} castShadow><cylinderGeometry args={[0.05, 0.07, 7.2, 8]} /><meshStandardMaterial color="#d8d8d8" metalness={0.6} roughness={0.3} /></mesh>
      <mesh position={[0, 7.25, 0]}><sphereGeometry args={[0.1, 8, 6]} /><meshStandardMaterial color="#d4af37" metalness={0.8} roughness={0.3} /></mesh>
      {/* the plane runs along -z away from the pole: top half red, bottom white */}
      <group position={[0, 6.4, -1.1]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={geo} position={[0, 0.3, 0]} scale={[2.2, 0.6, 2.2]}><meshStandardMaterial color="#d8202a" side={THREE.DoubleSide} roughness={0.8} /></mesh>
        <mesh geometry={geo} position={[0, -0.3, 0]} scale={[2.2, 0.6, 2.2]}><meshStandardMaterial color="#f4f4f0" side={THREE.DoubleSide} roughness={0.8} /></mesh>
      </group>
    </group>
  );
};

// streaks of wind flowing past from behind (towards -z), around the sail
const Angin: React.FC<{z: number; a: number; t: number}> = ({z, a, t}) => {
  const n = 46, span = 60;
  return (
    <>
      {Array.from({length: n}, (_, i) => {
        const r1 = Math.sin(i * 12.9898) * 43758.5453, r2 = Math.sin(i * 78.233) * 12345.678, f1 = r1 - Math.floor(r1), f2 = r2 - Math.floor(r2);
        const x = XP + (f1 - 0.5) * (a + 10), y = ROOF - 2 + f2 * (a + 6), len = 2.5 + (i % 4) * 1.2;
        const zz = z + span / 2 - (((t * 14 + i * 7.3) % span) + span) % span;
        const op = 0.75 * Math.sin(Math.PI * (((t * 14 + i * 7.3) % span) / span));
        return <mesh key={i} position={[x, y, zz]}><boxGeometry args={[0.03 + a * 0.004, 0.03 + a * 0.004, len]} /><meshBasicMaterial color="#ffffff" transparent opacity={op} depthWrite={false} /></mesh>;
      })}
    </>
  );
};

// the beach track: ballast, sleepers, two rails along the water's edge
const RelPantai: React.FC = () => {
  const sleepers = useMemo(() => Array.from({length: 2000}, (_, i) => ({p: [XP, TOP - 0.08, -650 + i * 0.65] as V3, s: [2.6, 1, 1] as V3})), []);
  return (
    <>
      <mesh position={[XP, 0.0, 0]} receiveShadow><boxGeometry args={[4.8, 0.12, 1300]} /><meshStandardMaterial color="#9c9182" roughness={1} /></mesh>
      <mesh position={[XP, 0.1, 0]} receiveShadow><boxGeometry args={[3.4, 0.24, 1300]} /><meshStandardMaterial color="#857c72" roughness={1} /></mesh>
      <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial color="#77736c" roughness={0.9} /></Many>
      {[-G / 2, G / 2].map((o) => <Rail key={o} path={pathP} o={() => o} s1={-650} s2={650} step={1300} />)}
    </>
  );
};

// the guess: a football pitch standing up ahead of the train, far too big; the answer: a volleyball court beside the sail
const Lapangan: React.FC<{tex: THREE.Texture; w: number; h: number; k: number; op: number}> = ({tex, w, h, k, op}) => (
  <mesh scale={[Math.max(k, 0.001), Math.max(k, 0.001), 1]}>
    <planeGeometry args={[w, h]} /><meshBasicMaterial map={tex} transparent opacity={op} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
  </mesh>
);

// the answer's yardstick: a real beach-volley court (18 x 9 m = 162 m2, the sail is 164 m2) on the sand beside the
// train, with its net across the middle line
// The court lies flat on the sand on the land side of the train, its 18 m along the track and centred on the mast, so
// the sail stands right beside the ground it would cover; p is the court's centre on the sand, k pops it up from there
const LapanganVoli: React.FC<{tex: THREE.Texture; p: V3; k: number}> = ({tex, p, k}) => {
  const s = Math.max(k, 0.001);
  return (
    <group position={p} rotation={[0, Math.PI / 2, 0]} scale={[s, s, s]}>
      {/* the sand bed with its tapes: 18 m along local x (the track), 9 m across */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]} receiveShadow>
        <planeGeometry args={[18, 9]} /><meshStandardMaterial map={tex} roughness={1} />
      </mesh>
      {/* the net across the middle line: two posts, the mesh band, the white top tape */}
      {[-1, 1].map((sz) => (
        <mesh key={sz} position={[0, 1.25, sz * 5.1]} castShadow><cylinderGeometry args={[0.07, 0.08, 2.5, 10]} /><meshStandardMaterial color="#e8ecef" metalness={0.5} roughness={0.4} /></mesh>
      ))}
      <mesh position={[0, 2.0, 0]} castShadow><boxGeometry args={[0.04, 0.9, 10.2]} /><meshStandardMaterial color="#1b1e22" transparent opacity={0.75} /></mesh>
      <mesh position={[0, 2.47, 0]}><boxGeometry args={[0.06, 0.08, 10.2]} /><meshStandardMaterial color="#ffffff" /></mesh>
    </group>
  );
};

// ------------------------------------------------------------------ cameras: one shot per line, moving all through it
type Shot = {cam: V3; at: V3; fov: number; shadow: number};
// side -1: over the water looking inland, +1: on the sand looking out to sea; phi from straight behind
const orbit = (c: V3, d: number, phi: number, y: number, side = -1): V3 => [c[0] + side * d * Math.sin(phi * deg), y, c[2] + d * Math.cos(phi * deg)];
// the hook: close on the small sail, pushing in over 1.5 s and swinging from the side round to behind it; tau < 0 is the
// loop tail leading into frame 0
const hook = (tau: number, zs: number, a1: number): Shot => {
  const e = clamp(tau / 1.5, 0, 1);
  const d = tau < 0 ? 13.5 - tau * 2.2 : 13.5 - 3 * (1 - (1 - e) ** 2) - 0.6 * clamp((tau - 1.5) / Math.max(a1 - 1.5, 0.5), 0, 1);
  const phi = tau < 0 ? 52 - tau * 4 : 52 - 28 * smooth(clamp(tau / Math.max(a1, 1), 0, 1));
  const c: V3 = [XP, ROOF + 1.2, zs - 0.8];
  return {cam: orbit(c, d, phi, ROOF + 3.2 + 0.5 * clamp(tau / Math.max(a1, 1), 0, 1), 1), at: c, fov: 50, shadow: 30};
};
const sailZ = (tl: TL, t: number) => -(tl.front1(t) - SM);
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => [
  {from: 0, look: (_u, t) => hook(t, ZS1, tl.at(1))},
  // 2 rear quarter from over the water, backing off as the sail grows and swinging behind it; at the guess it pulls back
  //   and looks up at the pitch standing ahead of the train
  {from: tl.at(1) - 0.1, look: (_u, t) => {
    const g = ramp(t, tl.GS - 0.3, 0.5) * (1 - ramp(t, tl.GS + 1.2, 0.5));
    const k = ramp(t, tl.k1 - 0.3, tl.GS - tl.k1 + 0.3);   // backs off as the sail grows from its first step
    const d = lerp(14, 37, k) - 1.5 * ramp(t, tl.at(1) - 0.1, tl.k1 - tl.at(1)) + 14 * g, phi = lerp(lerp(40, 26, ramp(t, tl.at(1), tl.at(2) - tl.at(1))), 9, g);
    const c: V3 = [XP, ROOF + BOOM + lerp(1.6, 5.6, k) + 8 * g, ZS1 - 1 - 14 * g];
    return {cam: orbit(c, d, phi, lerp(ROOF + 3, ROOF + 7.5, k) + 1 * g), at: c, fov: 50, shadow: 70};
  }},
  // 3 from the sand side, high and behind the sail so its face reads square-on, with the beach-volley court lying on the
  //   sand beside the train for size; the camera stays behind (it never swings to the side, where the sail would turn
  //   edge-on) and stands still, so once the KRL rolls off it pulls away from the court and runs out of frame
  {from: tl.at(2) - 0.1, look: (u, t) => {
    const c: V3 = [XP + 8, ROOF - 3, ZS1 - 1];
    const phi = lerp(34, 26, ramp(t, tl.at(2), tl.K - tl.at(2)));
    return {cam: orbit(c, 52 + 4 * u, phi, ROOF + 17 + 2 * u, 1), at: c, fov: 50, shadow: 80};
  }},
  // the loop tail: the next KRL further down the beach, frame 0's picture
  {from: tl.E, look: (_u, t) => hook(t - tl.length, ZS2, tl.at(1))},
];
const shotAt = (tl: TL, t: number) => {
  const shots = shotsOf(tl);
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].from) i++;
  const end = shots[i + 1]?.from ?? tl.length;
  return shots[i].look((t - shots[i].from) / Math.max(end - shots[i].from, 0.1), t);
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const tex = useMemo(() => ({pitch: pitchTex(), court: courtTex()}), []);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.1; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.shadow;
  const tail = t >= tl.E;
  const a = tl.size(t), puff = tl.puff(t), zs1 = sailZ(tl, t);
  const b = tl.bola(t), c = tl.court(t);
  return (
    <>
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 150, 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} />
      <ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - 60, 70, f[2] + 45]} target-position={f} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {/* the world's own tracks carry no train in this set: the KRL stands on the beach track */}
      <DuniaKereta frame={frame} t={t} palangAt={(u) => palangFor([], u)} kereta={[]} views={views}>
        <RelPantai />
        {[ZS1, ZS2].map((z, i) => (
          <group key={z}>
            {/* on the sand by the water, ahead of the sail: behind it from every camera */}
            <PalmAngin p={[XP - 4.8, 0, z - 13]} s={1.15} t={t} i={i * 3} />
            <PalmAngin p={[XP - 5.2, 0, z - 29]} s={1.3} t={t} i={i * 3 + 1} />
            <PalmAngin p={[XP + 7, 0, z - 22]} s={1.05} t={t} i={i * 3 + 2} />
            <Bendera p={[XP + 4.5, 0, z - 6]} t={t} />
          </group>
        ))}
        {!tail ? (
          <>
            <KeretaIndonesia jenis={JENIS} path={pathP} front={tl.front1(t)} frame={frame} />
            <group position={[XP, ROOF, zs1]}>
              <Layar a={a} t={t} puff={puff} />
            </group>
            {c > 0.001 && <LapanganVoli tex={tex.court} p={[XP + 10.5, 0, ZS1]} k={c} />}
            <Angin z={zs1} a={a} t={t} />
            {/* the guess: a football pitch, 105 x 68 m, standing up ahead of the train */}
            {b > 0.001 && <group position={[XP, 34 * b + 1, ZS1 - 60]}><Lapangan tex={tex.pitch} w={105} h={68} k={b} op={0.92 * Math.min(1, b * 1.6)} /></group>}
          </>
        ) : (
          <>
            <KeretaIndonesia jenis={JENIS} path={pathP} front={-ZS2 + SM} frame={frame} />
            <group position={[XP, ROOF, ZS2]}><Layar a={A0} t={t} puff={tl.puff(t - tl.E + tl.k0)} /></group>
            <Angin z={ZS2} a={A0} t={t} />
          </>
        )}
      </DuniaKereta>
    </>
  );
};

// ------------------------------------------------------------------ text on screen
const stroke = {WebkitTextStroke: '10px #000', paintOrder: 'stroke fill' as const};
const Overlay: React.FC<{tl: TL; fps: number; tanya: string; angka: string}> = ({tl, fps, tanya, angka}) => {
  const frame = useCurrentFrame(), t = frame / fps;
  const pop = (from: number) => spring({frame: frame - Math.round(from * fps), fps, config: {damping: 9, stiffness: 190}});
  const a1 = tl.at(1), K = tl.K, E = tl.E;
  const big = t < a1 || t >= E;
  const ok = t >= K + 0.3 && t < E;
  const v = tl.force(t), H = 470, LIM = 0.78;  // the gauge: bar height for force fraction, the red line at the limit
  const bar = Math.min(v, 1.22) * LIM * H;
  const blink = ok && Math.floor((t - K) * 6) % 2 === 0;
  const label = t < tl.k1 ? 'SEPRAI' : t < tl.s2 ? 'LAYAR PERAHU' : 'BALIHO';
  const lab = t >= a1 && t < K && tl.bola(t) < 0.05 ? pop(t < tl.k1 ? a1 + 0.2 : t < tl.s2 ? tl.k1 : tl.s2) : 0;
  const answer = t >= K && t < E ? Math.min(pop(K), 1.04) : 0;
  const q = tl.bola(t);
  const fade = Math.max(0, 1 - Math.abs(t - E) / 0.3);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {big && (
        <div style={{position: 'absolute', top: 110, width: '100%', textAlign: 'center', fontFamily: 'Anton', fontSize: 150, lineHeight: 1.02, color: '#fff', letterSpacing: 2, padding: '0 50px', ...stroke}}>
          {tanya}
        </div>
      )}
      {!big && t < K && (
        <div style={{position: 'absolute', top: 60, left: 50, fontFamily: 'Anton', fontSize: 52, color: '#fff', letterSpacing: 1, ...stroke, WebkitTextStroke: '6px #000'}}>{tanya}</div>
      )}
      {/* the gauge: wind force climbing towards the wheels' starting resistance */}
      {t >= a1 - 0.1 && t < E && (
        <div style={{position: 'absolute', top: 600, right: 46, width: 250, height: H + 90, background: 'rgba(12,16,22,0.78)', borderRadius: 24}}>
          <div style={{position: 'absolute', top: 10, width: '100%', textAlign: 'center', fontFamily: 'Anton', fontSize: 40, color: '#e8e2d0', letterSpacing: 2}}>GAYA ANGIN</div>
          <div style={{position: 'absolute', bottom: 22, left: 150, width: 70, height: H, background: '#273240', borderRadius: 10, overflow: 'hidden'}}>
            <div style={{position: 'absolute', bottom: 0, width: '100%', height: bar, background: ok ? '#3ee06a' : v > 0.6 ? '#ff9a2a' : '#9fe3ff'}} />
          </div>
          <div style={{position: 'absolute', bottom: 22 + LIM * H - 4, left: 12, width: 220, height: 8, background: ok ? (blink ? '#3ee06a' : '#ffffff') : '#ff3b30', borderRadius: 4}} />
          <div style={{position: 'absolute', bottom: 22 + LIM * H + 10, left: 14, width: 140, fontFamily: 'Anton', fontSize: 38, lineHeight: 1.0, color: ok ? '#3ee06a' : '#ff5a4a', ...stroke, WebkitTextStroke: '5px #000'}}>
            HAMBATAN RODA
          </div>
        </div>
      )}
      {lab > 0.01 && (
        <div style={{position: 'absolute', top: 1440, left: 50, transform: `scale(${lab})`, transformOrigin: '0% 50%', background: '#f7f4ea', borderRadius: 20,
          padding: '10px 34px', fontFamily: 'Anton', fontSize: 74, color: '#1a1c20', letterSpacing: 1, boxShadow: '0 12px 40px rgba(0,0,0,0.5)'}}>
          {label}
        </div>
      )}
      {/* the wrong guess */}
      {q > 0.01 && (
        <>
          <div style={{position: 'absolute', top: 330, width: '100%', textAlign: 'center', transform: `scale(${q})`, fontFamily: 'Anton', fontSize: 300, color: '#FFD400', ...stroke, WebkitTextStroke: '14px #000'}}>?</div>
          <div style={{position: 'absolute', top: 1440, left: 50, transform: `scale(${q})`, transformOrigin: '0% 50%', background: '#f7f4ea', borderRadius: 20,
            padding: '10px 34px', fontFamily: 'Anton', fontSize: 74, color: '#1a1c20', letterSpacing: 1}}>LAPANGAN BOLA?</div>
        </>
      )}
      {answer > 0.01 && (
        <div style={{position: 'absolute', top: 24, width: '100%', transform: `scale(${answer})`, textAlign: 'center', fontFamily: 'Anton', fontSize: 104,
          lineHeight: 1.0, color: '#FFD400', letterSpacing: 2, padding: '0 40px', ...stroke}}>
          {angka}
        </div>
      )}
      {fade > 0 && <AbsoluteFill style={{background: '#000', opacity: fade}} />}
    </AbsoluteFill>
  );
};

export const AndaiKrlLayarAngin: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const at = (s: number) => Math.max(0, Math.round(s * fps));
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={frame / fps} tl={tl} />
      </ThreeCanvas>
      <Overlay tl={tl} fps={fps} tanya="LAYARNYA HARUS SEBESAR APA?" angka="SELUAS LAPANGAN VOLI" />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.3} /></Sequence>
      {/* line 1: a gust fills the sail, the train stays */}
      <Sequence from={at(tl.k0)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.45} /></Sequence>
      {/* line 2: the cloth whumps at each step, the strain builds, the guess pops up and is wrong */}
      {[tl.k1, tl.s2].map((s) => <Sequence key={s} from={at(s)}><Audio src={staticFile('sfx/pop.wav')} volume={0.45} /></Sequence>)}
      <Sequence from={at(tl.k1)} durationInFrames={Math.max(1, at(tl.GS) - at(tl.k1))}><Audio src={staticFile('sfx/heartbeat.wav')} volume={0.3} /></Sequence>
      <Sequence from={at(tl.GS)}><Audio src={staticFile('sfx/question.wav')} volume={0.35} /></Sequence>
      <Sequence from={at(tl.GS + 0.75)}><Audio src={staticFile('sfx/wrong.wav')} volume={0.3} /></Sequence>
      {/* line 3: the sail fills, the answer rings, the wheels start rolling */}
      <Sequence from={at(tl.K)}><Audio src={staticFile('sfx/pop.wav')} volume={0.45} /></Sequence>
      <Sequence from={at(tl.K + 0.2)}><Audio src={staticFile('sfx/correct.wav')} volume={0.4} /></Sequence>
      <Sequence from={at(tl.MV)} durationInFrames={Math.max(1, at(tl.E) - at(tl.MV))}><Audio src={staticFile('sfx/kereta.wav')} volume={0.2} /></Sequence>
      {[naskah.lines[1].at - 0.1, naskah.lines[2].at - 0.1, tl.E].map((s) => <Sequence key={`w${s}`} from={at(s)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.15} /></Sequence>)}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};

