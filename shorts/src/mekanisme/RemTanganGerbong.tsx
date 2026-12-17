import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, V3, rand, smooth} from '../kit3d/core';
import {PersonReal} from '../kit3d/personReal';
import {SoftCaptions} from '../scene3d';
import {Naskah, Rod, Sky, TOP, TRAIN, Train, captionLines, viewsOf} from './dunia';
import {DuniaKereta, JALUR2, Kereta, path2, trainLen} from './duniaKereta';

// The freight wagon's hand brake. A hand wheel on the wagon's end turns a small gear, the small gear a big one, whose
// shaft winds a chain onto a drum; the chain pulls a long lever, the lever a brake rod, and the shoes press the wheel
// treads. A ratchet with a pawl lets the drum turn only the winding way, so the brake stays on when the hand lets go;
// lifting the pawl releases it. Needed because a parked wagon's air brake slowly leaks off.
// 1 hook: a covered wagon creeping down the yard track south of the station towards the camera; the camera rushes in to
//   the hand wheel, a gloved hand winds it, the chain goes taut, the shoes bite (orange) and the wheels stop (key word);
//   the camera drops to the stopped wheel.
// 2 the world: the loco uncouples and pulls away north, the air hose comes apart; on the key word the pressure gauge
//   (inset) falls, air puffs from the brake cylinder, the shoes open and the wagon creeps a few cm.
// 3 the dark stage: hand wheel, pinion, big gear, chain drum, chain, long lever, brake rod, two shoes on a wheel; it
//   winds, force arrows growing thicker stage by stage; the camera follows the force down, then sees it whole.
// 4 the dark stage, close on the ratchet and pawl: klik per tooth; the hand lets go, the wheel kicks back and is held,
//   the shoes glow orange; then wider.
// 5 the stage: the release lever lifts the pawl, the wheel spins back, the shoes open; the world: the loco couples on,
//   a train clears the station so the signal ahead turns green, the wagon leaves, and the camera ends where frame 0 starts.

const STAGE: V3 = [5000, 0, 0];
const clamp = (x: number, a = 0, b = 1) => Math.min(Math.max(x, a), b);
const ramp = (t: number, a: number, d: number) => smooth(clamp((t - a) / d));
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ------------------------------------------------------------------ the wagon in the world (track 2, x = JALUR2)
// local frame: x across (east +), z along the track, z = 0 at the south end sill, the body runs north to WL
const ZP = 66;                       // the parked wagon's south end
const WL = 12.4;                     // wagon length over the end sills
const LOCO = TRAIN.loco!.len;
const LOCOF = (zs: number) => zs + WL + 0.9 + LOCO;   // the loco's front (s on path2) when coupled to the wagon's north end
const PAX = 2, PAXLEN = trainLen(PAX);
const WR = 0.46;                     // wheel tread radius
const HW: V3 = [0.55, 2.62, -0.05];  // hand wheel centre, local
const PHI = 4 * Math.PI;             // two full turns of the hand wheel: brake fully on

// ------------------------------------------------------------------ the stage model (its own frame, side view, metres)
const H: V3 = [-0.9, 3.0, 0.15];            // hand wheel
const R1 = 0.14, Z1 = 10, Z2 = 36, R2 = R1 * Z2 / Z1;
const G: V3 = [-0.9, 3.0 - R1 - R2 - 0.015, -0.3];  // big gear
const DR = 0.16;                             // chain drum radius
const DZ = -0.58;                            // chain, lever, rods, wheel plane
const F: V3 = [0.42, 0.95, DZ];              // lever fulcrum
const ARM = 1.16, CRANK = 0.36;              // long arm (to the chain), crank arm (to the rod)
const W: V3 = [1.5, WR, DZ];                 // the railway wheel
const RT = 24, RR = 0.22;                    // ratchet teeth, radius (on the big gear's shaft, in front)
const PV: V3 = [G[0] + 0.44, G[1] + 0.2, 0.05];  // pawl pivot

// ------------------------------------------------------------------ timeline
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length, from = (i: number) => (i === 0 ? 0 : at(i) - 0.1), end = (i: number) => (i < 4 ? from(i + 1) : L);
  const k = (i: number, lo: number, hi: number) => clamp(key(i), from(i) + lo, end(i) - hi);
  const k0 = k(0, 3.0, 5), k1 = k(1, 3.0, 9), k2 = k(2, 2.0, 8), k3 = k(3, 2.5, 7), k4 = k(4, 1.0, 10);
  const cut4 = Math.min(k4 + 5.2, L - 8.5);
  const tCouple = cut4 + 2.4, tGo = cut4 + 4.4;
  const beat = (t: number) => (t < from(1) ? 0 : t < from(2) ? 1 : t < from(3) ? 2 : t < from(4) ? 3 : 4);
  // hook: the wagon creeps south at 0.7 m/s and is braked to a stop on the key word
  const v0 = 0.7, creep0 = (t: number) => {
    const a = k0 - 1.2;
    if (t < a) return v0 * t;
    const u = clamp((t - a) / 1.2);
    return v0 * a + v0 * 1.2 * (u - u * u / 2);
  };
  // where the wagon's south end is (local z = 0)
  const zs = (t: number) => {
    const b = beat(t);
    if (b === 0) return ZP + 2.6 - creep0(t);
    if (b === 1) return ZP - 0.22 * ramp(t, k1 + 4.2, 4.5);
    const s = Math.max(t - tGo, 0);
    return ZP + 0.25 * s * s;  // the departure, slowly accelerating north
  };
  // the brake: c 0 (off) .. 1 (fully wound); world shots and the stage
  const cWorld = (t: number) => {
    const b = beat(t);
    if (b === 0) return ramp(t, 0.4, k0 - 0.4);
    if (b === 1) return 0;
    return 0;
  };
  // the air brake's pressure (beat 2): full until the key word, then leaking away
  const pres = (t: number) => 1 - 0.92 * clamp((t - k1) / 6);
  // stage state: c (winding), pawl (0 down on the teeth, 1 lifted), glow (shoes orange), held (hand on the wheel)
  const stage = (t: number) => {
    const b = beat(t);
    let c = 0, pawlUp = 0, glow = 0, hand = 1, kick = 0;
    if (b === 2) {
      // wound on with the narration; let off and wound once more late in the line
      const again = k2 + 8.5 < end(2) - 4;
      c = ramp(t, from(2) + 0.8, Math.max(k2 + 2.6 - from(2) - 0.8, 1.5));
      if (again) c = c * (1 - 0.65 * ramp(t, k2 + 8.5, 1.0)) + 0.65 * ramp(t, k2 + 10, 2.5);
      glow = t > k2 + 2.4 ? 0.6 : 0;
    } else if (b === 3) {
      c = 0.42 + 0.58 * ramp(t, from(3) + 0.6, k3 + 2.4 - from(3) - 0.6);
      hand = t < k3 + 3.4 ? 1 : 0;
      kick = t > k3 + 3.4 ? Math.max(0, Math.sin(clamp((t - k3 - 3.4) / 0.35) * Math.PI)) : 0;
      glow = ramp(t, k3 + 3.6, 0.5);
    } else if (b === 4) {
      pawlUp = ramp(t, k4 - 0.4, 0.6);
      c = 1 - ramp(t, k4 + 0.3, 2.2);
      glow = 1 - ramp(t, k4 + 0.3, 1.2);
      hand = 0;
    }
    return {c, pawlUp, glow, hand, kick};
  };
  // trains: the loco (path2, alone) and a short passenger train clearing the station in the last shot
  const loco = (t: number) => {
    const b = beat(t), f0 = LOCOF(ZP);
    if (b === 1) {
      const s = Math.max(t - (from(1) + 1.6), 0);
      return f0 + Math.min(0.35 * s * s, 2.8 * s);
    }
    if (b === 4) return t < tCouple ? f0 + 1.6 * Math.max(tCouple - t, 0) : LOCOF(zs(t));
    return undefined;
  };
  const pax = (t: number) => 336 + 12 * (t - cut4);
  // for the signals: the consist (loco + wagon) and the passenger train until its tail clears the station's signal
  const kereta = (t: number): Kereta[] => {
    const out: Kereta[] = [];
    const lf = loco(t);
    if (lf !== undefined) out.push({jalur: 2, len: LOCO + 1, front: () => lf});
    out.push({jalur: 2, len: WL, front: () => zs(t) + WL});
    if (beat(t) === 4 && t >= cut4 && pax(t) - PAXLEN < 312) out.push({jalur: 2, len: PAXLEN, front: () => pax(t)});
    return out;
  };
  return {at, key, from, end, length: L, beat, k0, k1, k2, k3, k4, cut4, tCouple, tGo, zs, cWorld, pres, stage, loco, pax, kereta};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ geometry
const railWheelGeo = () => new THREE.LatheGeometry(([
  [0.1, 0.05], [0.2, 0.05], [0.23, 0.025], [0.395, 0.025], [0.41, 0.07], [0.44, 0.07], [0.452, -0.045],
  [0.5, -0.06], [0.505, -0.075], [0.49, -0.085], [0.43, -0.085], [0.4, -0.04], [0.23, -0.04], [0.2, -0.1], [0.1, -0.1], [0.1, 0.05],
] as [number, number][]).map(([r, y]) => new THREE.Vector2(r, y)), 40);
// a spur gear in the xy plane, centred, `depth` along z
const gearGeo = (r: number, teeth: number, depth: number, h = 0.045) => {
  const s = new THREE.Shape(), p = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * p, pts: [number, number][] = [[r - h, a], [r - h, a + p * 0.12], [r + h, a + p * 0.32], [r + h, a + p * 0.56], [r - h, a + p * 0.76]];
    pts.forEach(([rr, aa], j) => (i === 0 && j === 0 ? s.moveTo(rr * Math.cos(aa), rr * Math.sin(aa)) : s.lineTo(rr * Math.cos(aa), rr * Math.sin(aa))));
  }
  s.closePath();
  const hole = new THREE.Path(); hole.absarc(0, 0, r * 0.18, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: false, curveSegments: 6});
  g.translate(0, 0, -depth / 2);
  return g;
};
// a ratchet: sawtooth, the steep faces stop it turning clockwise (seen from +z)
const ratchetGeo = (r: number, teeth: number, depth: number, h = 0.055) => {
  const s = new THREE.Shape(), p = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * p;
    const P = (rr: number, aa: number) => [rr * Math.cos(aa), rr * Math.sin(aa)] as const;
    const [x0, y0] = P(r - h, a), [x1, y1] = P(r, a + p * 0.95), [x2, y2] = P(r - h, a + p * 0.95);
    if (i === 0) s.moveTo(x0, y0); else s.lineTo(x0, y0);
    s.lineTo(x1, y1); s.lineTo(x2, y2);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: false});
  g.translate(0, 0, -depth / 2);
  return g;
};
// a brake shoe: a curved block hugging the tread, centred on the +x side of a wheel at the origin (xy plane)
const shoeGeo = (r: number, th: number, half: number, depth: number) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, r + th, -half, half, false);
  s.absarc(0, 0, r, half, -half, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled: false, curveSegments: 16});
  g.translate(0, 0, -depth / 2);
  return g;
};
const useGeo = () => useMemo(() => ({
  wheel: railWheelGeo(),
  pinion: gearGeo(R1, Z1, 0.08, 0.03),
  gear: gearGeo(R2, Z2, 0.07, 0.035),
  ratchet: ratchetGeo(RR, RT, 0.07),
  shoe: shoeGeo(WR + 0.005, 0.09, 0.55, 0.16),
  wshoe: shoeGeo(WR + 0.005, 0.07, 0.5, 0.11),
}), []);
type Geo = ReturnType<typeof useGeo>;

const STEEL = {color: '#b4bac2', metalness: 0.85, roughness: 0.28};
const DARK = {color: '#3a3f47', metalness: 0.6, roughness: 0.45};
const RUST = '#7c3f28';

// the hand wheel: a rim, four dished spokes and a hub, in the xy plane (axis z)
const HandWheel: React.FC<{r: number; rot: number; c?: string; e?: number}> = ({r, rot, c = '#2b2f35', e = 0}) => (
  <group rotation={[0, 0, rot]}>
    <mesh castShadow><torusGeometry args={[r, r * 0.085, 10, 40]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={e} metalness={0.6} roughness={0.4} /></mesh>
    {[0, 1, 2, 3].map((i) => (
      <group key={i} rotation={[0, 0, i * Math.PI / 2 + Math.PI / 4]}>
        <mesh position={[r * 0.5, 0, 0.03]} rotation={[0, -0.12, 0]} castShadow><boxGeometry args={[r * 0.95, r * 0.09, r * 0.05]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={e} metalness={0.6} roughness={0.4} /></mesh>
      </group>
    ))}
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.06]} castShadow><cylinderGeometry args={[r * 0.17, r * 0.2, r * 0.25, 18]} /><meshStandardMaterial {...DARK} /></mesh>
    {/* a knob on the rim, so the turning reads */}
    <mesh position={[0, r, 0.05]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[r * 0.07, r * 0.07, r * 0.2, 10]} /><meshStandardMaterial color="#d9a21a" metalness={0.4} roughness={0.4} /></mesh>
  </group>
);

// a gloved hand gripping the rim, going round with it and taking a new grip every third of a turn
const Glove: React.FC<{r: number; rot: number; o?: number}> = ({r, rot}) => {
  const step = (Math.PI * 2) / 3, a = Math.PI * 0.55 + (((rot % step) + step) % step) - step / 2;
  const x = Math.cos(a) * r, y = Math.sin(a) * r;
  return (
    <group>
      <group position={[x, y, 0.05]} rotation={[0, 0, a]}>
        <Box p={[0, 0, 0.05]} s={[0.17, 0.12, 0.1]} c="#e0b030" r={0.85} />
        {[-0.045, -0.015, 0.015, 0.045].map((d) => <Box key={d} p={[-0.02, d * 1.1, -0.03]} s={[0.1, 0.028, 0.06]} c="#d9a828" r={0.85} />)}
        <Box p={[0.05, 0.0, 0.11]} s={[0.12, 0.13, 0.06]} c="#c99a22" r={0.85} />
      </group>
      {/* the sleeve, out to the right towards the worker */}
      <Rod a={[x, y, 0.12]} b={[x + 0.9, y - 0.55, 0.75]} r={0.055} c="#1f2f4f" />
    </group>
  );
};

// a chain of links between two points, sagging (sag in metres, sideways x), links moving with `run`
const Rantai: React.FC<{a: V3; b: V3; sag: number; run: number; s?: number; c?: string; e?: number}> = ({a, b, sag, run, s = 1, c = '#4a4e55', e = 0}) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), pitch = 0.055 * s, n = Math.max(2, Math.floor(len / pitch));
  const off = ((run % (2 * pitch)) + 2 * pitch) % (2 * pitch);
  const links = [];
  for (let i = 0; i < n; i++) {
    const u = clamp((i * pitch + off) / len);
    const p = mix(a, b, u), bow = Math.sin(u * Math.PI) * sag;
    links.push(
      <mesh key={i} position={[p[0] + bow, p[1], p[2]]} rotation={[i % 2 ? 0 : Math.PI / 2, Math.PI / 2, 0]}>
        <torusGeometry args={[0.024 * s, 0.008 * s, 6, 12]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={e} metalness={0.7} roughness={0.35} />
      </mesh>,
    );
  }
  return <>{links}</>;
};

// a force arrow, glowing, from a along d (unit-ish), radius w
const Panah: React.FC<{a: V3; d: V3; len: number; w: number; o: number}> = ({a, d, len, w, o}) => {
  if (o < 0.02) return null;
  const v = new THREE.Vector3(...d).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
  const L = len * (0.4 + 0.6 * o), c = '#ffd23a';
  return (
    <group position={a} quaternion={q}>
      <mesh position={[0, L / 2, 0]}><cylinderGeometry args={[w, w, L, 14]} /><meshStandardMaterial color={c} emissive="#ffb000" emissiveIntensity={1.5} transparent opacity={o} toneMapped={false} /></mesh>
      <mesh position={[0, L + w * 1.4, 0]}><coneGeometry args={[w * 2.3, w * 2.8, 16]} /><meshStandardMaterial color={c} emissive="#ffb000" emissiveIntensity={1.5} transparent opacity={o} toneMapped={false} /></mesh>
    </group>
  );
};

// ------------------------------------------------------------------ the stage: the whole rigging, side view
const leverOf = (c: number) => {
  const chain = 0.56 * c, th = Math.asin(clamp(chain / ARM, 0, 0.95));
  const end: V3 = [F[0] - ARM * Math.cos(th), F[1] + ARM * Math.sin(th), DZ];
  const pin: V3 = [F[0] + CRANK * Math.sin(th), F[1] + CRANK * Math.cos(th), DZ];
  const gap = Math.max(0.006, 0.19 - CRANK * Math.sin(th) * 1.05);
  return {th, end, pin, gap, chain};
};
const pawlAngle = (gearRot: number, up: number) => {
  const p = (Math.PI * 2) / RT, f = ((gearRot / p) % 1 + 1) % 1;
  return 0.16 * f + 0.55 * up;  // rides up the slope, drops off the tooth (klik)
};

const Stage: React.FC<{tl: TL; t: number}> = ({tl, t}) => {
  const geo = useGeo();
  const s = tl.stage(t), b = tl.beat(t);
  const phi = s.c * PHI - s.kick * 0.09;
  const g2 = phi * Z1 / Z2;  // big gear and drum turn the other way, slower
  const lv = leverOf(s.c);
  const pa = pawlAngle(g2, s.pawlUp);
  const arrows = b === 2 ? [0, 1, 2, 3].map((i) => ramp(t, tl.k2 + 0.3 + i * 0.9, 0.5) * (t < tl.k2 + 8.4 || t > tl.k2 + 11.5 ? 1 : 0.25)) : [0, 0, 0, 0];
  const hot = s.glow, shoeC = hot > 0.05 ? '#ff8a1a' : '#5a5f66';
  const lit = (on: boolean) => (on ? {emissive: '#1e8fff', emissiveIntensity: 0.6} : {});
  const flowLit = b === 2;
  const pawlLit = b === 3 || b === 4;
  const drumTop: V3 = [G[0] + DR, G[1], DZ];
  return (
    <group position={STAGE}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.16, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#141a22" roughness={0.9} /></mesh>
      {/* the rail and a few sleepers */}
      <Box p={[1.2, -0.08, DZ]} s={[4.2, 0.16, 0.07]} c="#8a8f96" m={0.7} r={0.35} />
      <Box p={[1.2, -0.005, DZ]} s={[4.2, 0.012, 0.08]} c="#c9ced3" m={0.9} r={0.2} />
      {[-0.4, 0.4, 1.2, 2.0, 2.8].map((x) => <Box key={x} p={[x, -0.15, DZ]} s={[0.26, 0.04, 1.8]} c="#4a4038" r={0.9} />)}
      {/* the wagon, ghosted: its end wall behind the gearbox, the underframe beam */}
      <mesh position={[-0.55, 3.0, -0.95]}><boxGeometry args={[2.0, 2.6, 0.06]} /><meshStandardMaterial color={RUST} transparent opacity={0.35} roughness={0.8} /></mesh>
      {[2.0, 2.6, 3.2, 3.8].map((y) => <Box key={y} p={[-0.55, y, -0.9]} s={[2.0, 0.07, 0.05]} c="#5a2e1e" r={0.8} />)}
      <mesh position={[0.7, 1.72, -0.8]}><boxGeometry args={[4.4, 0.24, 0.5]} /><meshStandardMaterial color="#3a3f47" transparent opacity={0.55} metalness={0.5} roughness={0.5} /></mesh>
      {/* the gearbox housing, see-through */}
      <mesh position={[G[0], (H[1] + G[1]) / 2 - 0.05, -0.32]}><boxGeometry args={[1.3, 1.6, 0.6]} /><meshStandardMaterial color="#8fb7d8" transparent opacity={0.1} depthWrite={false} /></mesh>
      <lineSegments position={[G[0], (H[1] + G[1]) / 2 - 0.05, -0.32]}>
        <edgesGeometry args={[new THREE.BoxGeometry(1.3, 1.6, 0.6)]} /><lineBasicMaterial color="#8fb7d8" transparent opacity={0.5} />
      </lineSegments>
      {/* the hand wheel and its shaft, the pinion behind it */}
      <group position={H}>
        <HandWheel r={0.42} rot={-phi} c={flowLit && arrows[0] > 0.3 ? '#3a6fa0' : '#2b2f35'} e={flowLit ? 0.25 : 0} />
        {s.hand > 0.5 && <Glove r={0.42} rot={-phi} />}
      </group>
      <mesh position={[H[0], H[1], -0.15]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.035, 0.7, 12]} /><meshStandardMaterial {...STEEL} /></mesh>
      <mesh geometry={geo.pinion} position={[H[0], H[1], -0.3]} rotation={[0, 0, -phi]} castShadow>
        <meshStandardMaterial color={flowLit ? '#7fc4ff' : '#c2c8cf'} {...lit(flowLit)} metalness={0.8} roughness={0.3} />
      </mesh>
      {/* the big gear, the chain drum (flanged) and the ratchet on one shaft */}
      <mesh geometry={geo.gear} position={[G[0], G[1], -0.3]} rotation={[0, 0, g2 + 0.05]} castShadow>
        <meshStandardMaterial color={flowLit ? '#7fc4ff' : '#aeb5bd'} {...lit(flowLit)} metalness={0.8} roughness={0.3} />
      </mesh>
      <group position={[G[0], G[1], 0]} rotation={[0, 0, g2]}>
        {[0, 1, 2, 3, 4, 5].map((i) => <mesh key={i} position={[Math.cos(i) * R2 * 0.6, Math.sin(i) * R2 * 0.6, -0.26]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.08, 12]} /><meshStandardMaterial color="#141a22" /></mesh>)}
      </group>
      <mesh position={[G[0], G[1], -0.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.6, 12]} /><meshStandardMaterial {...STEEL} /></mesh>
      <group position={[G[0], G[1], DZ]} rotation={[0, 0, g2]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[DR, DR, 0.2, 24]} /><meshStandardMaterial color="#6d757e" metalness={0.7} roughness={0.35} /></mesh>
        {[-0.11, 0.11].map((z) => <mesh key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[DR + 0.07, DR + 0.07, 0.025, 24]} /><meshStandardMaterial color="#3a3f47" metalness={0.6} roughness={0.4} /></mesh>)}
        {/* the chain wound onto the drum: a few turns of links */}
        {Array.from({length: Math.round(4 + 10 * s.c)}, (_, i) => (
          <mesh key={i} position={[Math.cos(i * 0.5) * (DR + 0.02), Math.sin(i * 0.5) * (DR + 0.02), -0.05 + (i % 3) * 0.05]} rotation={[0, 0, i * 0.5]}>
            <torusGeometry args={[0.024, 0.008, 6, 12]} /><meshStandardMaterial color="#4a4e55" metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
      </group>
      <mesh geometry={geo.ratchet} position={[G[0], G[1], 0.05]} rotation={[0, 0, g2]} castShadow>
        <meshStandardMaterial color={pawlLit ? '#e6c35a' : '#9aa1a8'} emissive={pawlLit ? '#a06a00' : '#000'} emissiveIntensity={pawlLit ? 0.35 : 0} metalness={0.8} roughness={0.3} />
      </mesh>
      {/* the pawl: pivoted on the housing, its tip dropping into each tooth; the release handle on the same pin */}
      <group position={PV} rotation={[0, 0, pa]}>
        <mesh position={[-0.17, -0.07, 0]} rotation={[0, 0, 0.38]} castShadow><boxGeometry args={[0.36, 0.06, 0.06]} />
          <meshStandardMaterial color={pawlLit ? '#ff8a1a' : '#8a8f96'} emissive={pawlLit ? '#ff6a00' : '#000'} emissiveIntensity={pawlLit ? 1.0 : 0} metalness={0.5} roughness={0.4} /></mesh>
        <mesh position={[-0.335, -0.145, 0]} rotation={[0, 0, 0.9]}><boxGeometry args={[0.07, 0.04, 0.06]} />
          <meshStandardMaterial color={pawlLit ? '#ff8a1a' : '#8a8f96'} emissive={pawlLit ? '#ff6a00' : '#000'} emissiveIntensity={pawlLit ? 1.0 : 0} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.04, 0.04, 0.1, 14]} /><meshStandardMaterial {...STEEL} /></mesh>
        {/* release handle */}
        <mesh position={[0.17, 0.12, 0.05]} rotation={[0, 0, 0.62]}><boxGeometry args={[0.38, 0.045, 0.04]} />
          <meshStandardMaterial color={b === 4 ? '#3dff7a' : '#c2272d'} emissive={b === 4 ? '#18c050' : '#000'} emissiveIntensity={b === 4 ? 1.2 : 0} /></mesh>
        <mesh position={[0.33, 0.235, 0.05]}><sphereGeometry args={[0.045, 12, 10]} /><meshStandardMaterial color="#1b1b1b" /></mesh>
      </group>
      {/* the chain from the drum down to the long lever */}
      <Rantai a={drumTop} b={lv.end} sag={0.12 * (1 - Math.min(s.c * 3, 1))} run={-lv.chain} c={flowLit && arrows[1] > 0.3 ? '#7fc4ff' : '#4a4e55'} e={flowLit && arrows[1] > 0.3 ? 0.5 : 0} />
      {/* the long lever with its crank arm, the fulcrum bracket hanging from the frame */}
      <Box p={[F[0], (F[1] + 1.72) / 2, DZ - 0.08]} s={[0.12, 1.72 - F[1], 0.05]} c="#3a3f47" m={0.5} />
      <group position={F} rotation={[0, 0, -lv.th]}>
        <mesh position={[-ARM / 2, 0, 0]} castShadow><boxGeometry args={[ARM + 0.1, 0.1, 0.06]} />
          <meshStandardMaterial color={flowLit && arrows[2] > 0.3 ? '#7fc4ff' : '#c2272d'} emissive={flowLit && arrows[2] > 0.3 ? '#1e8fff' : '#000'} emissiveIntensity={0.5} metalness={0.4} roughness={0.45} /></mesh>
        <mesh position={[0, CRANK / 2, 0]} castShadow><boxGeometry args={[0.09, CRANK + 0.08, 0.06]} />
          <meshStandardMaterial color={flowLit && arrows[2] > 0.3 ? '#7fc4ff' : '#c2272d'} emissive={flowLit && arrows[2] > 0.3 ? '#1e8fff' : '#000'} emissiveIntensity={0.5} metalness={0.4} roughness={0.45} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.12, 14]} /><meshStandardMaterial {...STEEL} /></mesh>
      </group>
      {/* the railway wheel, its two shoes on hangers, the brake rod from the crank to the near shoe, a tie bar over */}
      <mesh geometry={geo.wheel} position={W} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow><meshStandardMaterial {...STEEL} /></mesh>
      <mesh position={[W[0], W[1], DZ - 0.25]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.08, 0.08, 0.5, 14]} /><meshStandardMaterial {...DARK} /></mesh>
      {[-1, 1].map((side) => {
        const x = W[0] + side * lv.gap, headX = W[0] + side * (WR + 0.14 + lv.gap);
        return (
          <group key={side}>
            <mesh geometry={geo.shoe} position={[x, W[1], DZ]} rotation={[0, 0, side < 0 ? Math.PI : 0]} castShadow>
              <meshStandardMaterial color={shoeC} emissive={hot > 0.05 ? '#ff5a00' : '#000'} emissiveIntensity={hot * 1.6} toneMapped={hot < 0.05} metalness={0.4} roughness={0.5} />
            </mesh>
            <Box p={[headX, W[1], DZ]} s={[0.1, 0.36, 0.2]} c="#3a3f47" m={0.5} />
            <Rod a={[W[0] + side * (WR + 0.2), 1.6, DZ]} b={[headX, W[1] + 0.12, DZ]} r={0.03} c="#6d757e" />
          </group>
        );
      })}
      <Rod a={[W[0] - (WR + 0.14 + lv.gap), W[1] + 0.15, DZ + 0.13]} b={[W[0] - 0.05, WR * 2 + 0.17, DZ + 0.13]} r={0.025} c="#6d757e" />
      <Rod a={[W[0] - 0.05, WR * 2 + 0.17, DZ + 0.13]} b={[W[0] + (WR + 0.14 + lv.gap), W[1] + 0.15, DZ + 0.13]} r={0.025} c="#6d757e" />
      <Rod a={lv.pin} b={[W[0] - (WR + 0.14 + lv.gap) - 0.05, W[1] + 0.05, DZ]} r={0.035} c={flowLit && arrows[3] > 0.3 ? '#7fc4ff' : '#9aa1a8'} glow={flowLit && arrows[3] > 0.3 ? 0.6 : 0} />
      {/* force arrows, thicker at every stage: the hand, the chain, the rod, the shoe */}
      <Panah a={add(H, [0.5, 0.15, 0.1])} d={[0, -1, 0]} len={0.35} w={0.012} o={arrows[0]} />
      <Panah a={[G[0] + DR + 0.18, G[1] - 1.05, DZ + 0.1]} d={[0, 1, 0]} len={0.45} w={0.022} o={arrows[1]} />
      <Panah a={[lv.pin[0] + 0.05, lv.pin[1] - 0.25, DZ + 0.15]} d={[0.6, -0.8, 0]} len={0.4} w={0.035} o={arrows[2]} />
      <Panah a={[W[0] - WR - 0.62, W[1] - 0.25, DZ + 0.2]} d={[1, 0, 0]} len={0.3} w={0.055} o={arrows[3]} />
    </group>
  );
};

// ------------------------------------------------------------------ the wagon in the world
// a covered goods wagon (brown, ribbed), its hand brake on the south end
const Gerbong: React.FC<{zs: number; c: number; spin: number; hand: boolean; hose: number; geo: Geo; leak: number; t: number}> = ({zs, c, spin, hand, hose, geo, leak, t}) => {
  const phi = c * PHI, gap = 0.08 * (1 - c) + 0.004, hot = c > 0.97;
  const axles = [1.5, 3.3, 9.1, 10.9];
  const chainTop: V3 = [HW[0], HW[1] - 0.42, 0.12], chainLow: V3 = [HW[0] - 0.1, 1.38, 0.2];
  return (
    <group position={[JALUR2, 0, zs]}>
      {/* the body: walls with ribs, a sliding door, a curved roof */}
      <Box p={[0, 2.65, WL / 2]} s={[2.8, 2.5, WL - 0.6]} c={RUST} r={0.75} />
      {[-1, 1].map((sx) => (
        <group key={sx}>
          {Array.from({length: 11}, (_, i) => 0.8 + i * 1.08).map((z) => <Box key={z} p={[sx * 1.42, 2.65, z]} s={[0.06, 2.45, 0.1]} c="#6a3420" r={0.7} />)}
          <Box p={[sx * 1.45, 2.5, WL / 2]} s={[0.05, 2.1, 2.6]} c="#8e4a30" r={0.7} />
          <Box p={[sx * 1.48, 3.62, WL / 2]} s={[0.06, 0.08, 5.6]} c="#3a3f47" m={0.5} />
          <Box p={[sx * 1.43, 1.47, WL / 2]} s={[0.12, 0.18, WL - 0.4]} c="#2a2c30" m={0.4} />
        </group>
      ))}
      <mesh position={[0, 3.9, WL / 2]} rotation={[0, 0, 0]} castShadow><boxGeometry args={[2.95, 0.12, WL - 0.4]} /><meshStandardMaterial color="#5e3020" roughness={0.8} /></mesh>
      <mesh position={[0, 3.62, WL / 2]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.3]}><cylinderGeometry args={[1.48, 1.48, WL - 0.4, 24, 1, false, -Math.PI / 2, Math.PI]} /><meshStandardMaterial color="#5e3020" roughness={0.8} /></mesh>
      {/* the south end wall: corrugations, a ladder, the gearbox and the hand wheel */}
      {[1.7, 2.2, 2.7, 3.2, 3.6].map((y) => <Box key={y} p={[0, y, 0.27]} s={[2.75, 0.14, 0.08]} c="#6a3420" r={0.7} />)}
      {[-1.15, -0.75].map((x) => <Box key={x} p={[x, 2.5, 0.2]} s={[0.05, 2.0, 0.05]} c="#c9b48a" m={0.4} />)}
      {[1.7, 2.1, 2.5, 2.9, 3.3].map((y) => <Box key={y} p={[-0.95, y, 0.2]} s={[0.45, 0.04, 0.04]} c="#c9b48a" m={0.4} />)}
      <Box p={[HW[0], HW[1] - 0.12, 0.16]} s={[0.42, 0.62, 0.18]} c="#2f343b" m={0.5} r={0.5} />
      <group position={HW} rotation={[0, Math.PI, 0]}>
        <HandWheel r={0.36} rot={-phi} />
        {hand && <Glove r={0.36} rot={-phi} />}
      </group>
      <Rantai a={chainTop} b={chainLow} sag={0.09 * (1 - Math.min(c * 2.5, 1))} run={-0.6 * c} s={1.1} c={hot ? '#ff9a3a' : '#3a3e44'} e={hot ? 0.6 : 0} />
      <Rod a={chainLow} b={[0.3, 1.05, 2.0]} r={0.03} c="#3a3e44" />
      {/* underframe: sills, buffers-beam, knuckle coupler, the air hose with its glad hand */}
      <Box p={[0, 1.25, WL / 2]} s={[0.4, 0.3, WL]} c="#24272c" m={0.4} />
      {[0, WL].map((z) => (
        <group key={z}>
          <Box p={[0, 1.22, z]} s={[2.8, 0.32, 0.25]} c="#2a2c30" m={0.4} />
          <Box p={[0, 1.0, z + (z ? 0.45 : -0.45)]} s={[0.26, 0.2, 0.9]} c="#3a3f47" m={0.6} />
          <Box p={[0.08, 1.0, z + (z ? 0.95 : -0.95)]} s={[0.42, 0.34, 0.22]} c="#3a3f47" m={0.6} />
        </group>
      ))}
      {/* air hoses: the south one hangs on its dummy; the north one meets the loco's until it parts */}
      <Rod a={[-0.45, 1.1, -0.05]} b={[-0.5, 0.7, -0.4]} r={0.045} c="#1b1b1b" />
      <Box p={[-0.5, 0.66, -0.45]} s={[0.12, 0.1, 0.16]} c="#c2272d" m={0.4} />
      <Rod a={[-0.45, 1.1, WL + 0.05]} b={[-0.45 - 0.05 * hose, 0.75 - 0.08 * hose, WL + 0.45 - 0.05 * hose]} r={0.045} c="#1b1b1b" />
      <Box p={[-0.45 - 0.05 * hose, 0.72 - 0.08 * hose, WL + 0.48 - 0.05 * hose]} s={[0.12, 0.1, 0.16]} c="#c2272d" m={0.4} />
      {/* the brake cylinder under the middle, leaking */}
      <mesh position={[0.75, 0.98, 6.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.2, 0.2, 0.6, 18]} /><meshStandardMaterial color="#3a3f47" metalness={0.5} roughness={0.5} /></mesh>
      <Box p={[0.75, 1.15, 6.2]} s={[0.18, 0.18, 0.66]} c="#2f343b" />
      {leak > 0.02 && Array.from({length: 14}, (_, i) => {
        const ph = (t * 0.9 + rand(i)) % 1;
        return <mesh key={i} position={[0.95 + ph * 0.6, 0.98 + ph * 0.25 + (rand(i + 9) - 0.5) * 0.15, 6.45 + (rand(i + 3) - 0.5) * 0.3 + ph * 0.2]}>
          <sphereGeometry args={[0.04 + ph * 0.1, 8, 6]} /><meshBasicMaterial color="#f2f6fa" transparent opacity={leak * 0.45 * (1 - ph)} depthWrite={false} /></mesh>;
      })}
      {/* bogies: side frames, bolster, wheelsets, a shoe on each wheel */}
      {[2.4, 10.0].map((bz) => (
        <group key={bz}>
          {[-1, 1].map((sx) => <Box key={sx} p={[sx * 0.95, 0.85, bz]} s={[0.16, 0.42, 3.0]} c="#2a2c30" m={0.4} />)}
          {[-1, 1].map((sx) => [0, 1, 2].map((k) => <mesh key={`${sx}${k}`} position={[sx * 0.95, 0.9, bz - 0.25 + k * 0.25]}><cylinderGeometry args={[0.06, 0.06, 0.3, 8]} /><meshStandardMaterial color="#c2272d" /></mesh>))}
          <Box p={[0, 1.0, bz]} s={[2.0, 0.3, 0.4]} c="#2a2c30" m={0.4} />
        </group>
      ))}
      {axles.map((az) => (
        <group key={az} position={[0, TOP + 0.146 + WR, az]}>
          <group rotation={[spin, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.08, 0.08, 1.9, 12]} /><meshStandardMaterial {...DARK} /></mesh>
            {[-0.75, 0.75].map((x) => (
              <group key={x} position={[x, 0, 0]}>
                <mesh geometry={geo.wheel} rotation={[0, 0, (x > 0 ? -1 : 1) * Math.PI / 2]} castShadow><meshStandardMaterial {...STEEL} /></mesh>
                <mesh position={[x > 0 ? 0.08 : -0.08, 0.28, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 0.04, 8]} /><meshStandardMaterial color="#20242a" /></mesh>
              </group>
            ))}
          </group>
          {/* shoes on the inner side of each wheel (towards the bogie's middle) */}
          {[-0.75, 0.75].map((x) => {
            const inward = az === 1.5 || az === 9.1 ? 1 : -1;
            return (
              <mesh key={x} geometry={geo.wshoe} position={[x, 0, inward * gap]} rotation={[0, inward > 0 ? -Math.PI / 2 : Math.PI / 2, 0]}>
                <meshStandardMaterial color={hot ? '#ff8a1a' : '#5a5f66'} emissive={hot ? '#ff5a00' : '#000'} emissiveIntensity={hot ? 1.5 : 0} toneMapped={!hot} metalness={0.4} roughness={0.5} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ cameras
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
const sl = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
const hwWorld = (zs: number): V3 => [JALUR2 + HW[0], HW[1], zs + HW[2]];
// the hook's opening pose, relative to the hand wheel; the last shot ends on it
const hookPose = (zs: number, q: number): Shot => {
  const h = hwWorld(zs);
  return {cam: add(h, mix([1.5, 0.3, -8.5], [0.75, 0.05, -2.6], q)), at: add(h, mix([-0.4, -0.7, 0], [-0.1, -0.3, 0], q)), fov: 46, shadow: 14};
};
const shotAt = (tl: TL, t: number): Shot => {
  const b = tl.beat(t), u = clamp((t - tl.from(b)) / (tl.end(b) - tl.from(b)));
  const zs = tl.zs(t);
  const Wl = (v: V3): V3 => [JALUR2 + v[0], v[1], zs + v[2]];
  if (b === 0) {
    // rush in to the hand wheel (1.5 s), hold close while it is wound, then drop to the stopped wheel and its shoe
    const q = smooth(clamp(t / 1.5));
    const close = hookPose(zs, q);
    const drift = clamp(t / Math.max(tl.k0, 1));
    close.cam = add(close.cam, [-0.15 * drift, -0.35 * drift, 0.15 * drift]);
    close.at = add(close.at, [0, -0.3 * drift, 0]);
    const d = ramp(t, tl.k0 + 0.6, 2.6), dd = clamp((t - tl.k0 - 3.2) / Math.max(tl.end(0) - tl.k0 - 3.2, 1));
    const low: Shot = {cam: Wl([2.75 - 0.25 * dd, 1.35 + 0.15 * dd, -1.2 + 1.4 * dd]), at: Wl([0.75, 0.75, 1.9 + 0.6 * dd]), fov: 44, shadow: 12};
    return {cam: mix(close.cam, low.cam, d), at: mix(close.at, low.at, d), fov: 46 - 2 * d, shadow: 14};
  }
  if (b === 1) {
    // the coupling at the north end, the loco pulling away; along the side to the leaking cylinder; to the south bogie
    const q1 = ramp(t, tl.k1 - 1.2, 2.6), q2 = ramp(t, tl.k1 + 3.0, 2.8);
    const A: Shot = {cam: Wl([2.9, 2.4 - 0.3 * u, WL - 4.2 + 0.8 * u]), at: Wl([-0.2, 1.1, WL + 1.6 + 1.2 * u]), fov: 46, shadow: 20};
    const B: Shot = {cam: Wl([3.0, 1.5, 3.4]), at: Wl([0.8, 1.0, 6.4]), fov: 46, shadow: 14};
    const C: Shot = {cam: Wl([2.7, 1.3, -1.6 - 0.6 * u]), at: Wl([0.75, 0.75, 1.9]), fov: 42, shadow: 12};
    const p = mix(mix(A.cam, B.cam, q1), C.cam, q2), a = mix(mix(A.at, B.at, q1), C.at, q2);
    return {cam: p, at: a, fov: 46 - 4 * q2, shadow: 20};
  }
  if (b === 2) {
    // follow the force: the hand wheel and gears, down the chain to the lever, the shoes; then the whole rigging
    const k = tl.k2;
    const p1: Shot = {cam: sl([-0.2, 3.1, 3.3]), at: sl([-0.85, 2.65, -0.3]), fov: 44, shadow: 6, stage: true};
    const p2: Shot = {cam: sl([0.3, 1.9, 3.6]), at: sl([-0.3, 1.45, -0.5]), fov: 44, shadow: 6, stage: true};
    const p3: Shot = {cam: sl([1.6, 1.3, 3.4]), at: sl([1.1, 0.75, -0.5]), fov: 44, shadow: 6, stage: true};
    const p4: Shot = {cam: sl([1.9 - 0.6 * u, 2.2, 7.6]), at: sl([0.25, 1.75, -0.4]), fov: 44, shadow: 6, stage: true};
    const a1 = ramp(t, k + 0.4, 1.6), a2 = ramp(t, k + 2.2, 1.6), a3 = ramp(t, k + 4.4, 2.4);
    const drift: V3 = [0.25 * Math.sin(t * 0.4), 0, 0];
    const cam = add(mix(mix(mix(p1.cam, p2.cam, a1), p3.cam, a2), p4.cam, a3), drift);
    const at = mix(mix(mix(p1.at, p2.at, a1), p3.at, a2), p4.at, a3);
    return {cam, at, fov: 44, shadow: 6, stage: true};
  }
  if (b === 3) {
    // close on the ratchet and pawl from the front, drifting; after the hand lets go, back to see the shoes held
    const back = ramp(t, tl.k3 + 4.2, 2.8);
    const close: V3 = [G[0] + 0.55 - 0.3 * u, G[1] + 0.45, 1.45], closeAt: V3 = [G[0] + 0.18, G[1] + 0.05, 0];
    const wide: V3 = [1.2 + 0.6 * u, 2.3, 6.8], wideAt: V3 = [0.3, 1.6, -0.4];
    return {cam: sl(mix(close, wide, back)), at: sl(mix(closeAt, wideAt, back)), fov: 42, shadow: 6, stage: true};
  }
  // 5: the release on the stage, then the world: the loco couples, the signal clears, the wagon leaves, the loop
  if (t < tl.cut4) {
    const q = clamp((t - tl.from(4)) / (tl.cut4 - tl.from(4))), back = ramp(t, tl.k4 + 0.8, 2.2);
    return {cam: sl(mix([G[0] + 0.7 - 0.2 * q, G[1] + 0.5, 1.6], [1.0, 2.0, 6.6], back)), at: sl(mix([G[0] + 0.25, G[1] + 0.08, 0], [0.3, 1.5, -0.4], back)), fov: 42, shadow: 6, stage: true};
  }
  const L = tl.length, q = smooth(clamp((t - tl.cut4) / (L - 2.2 - tl.cut4))), end = hookPose(zs, 0);
  // from high south-east of the wagon (the loco, the signal and the station beyond) round and down to the hand wheel
  const wide: Shot = {cam: Wl([6.5 - 2 * q, 7.5 - 2 * q, -14 + 4 * q]), at: Wl([-1.0, 2.6, 16 - 6 * q]), fov: 50, shadow: 40};
  const w = ramp(t, L - 5.5, 3.3);
  return {cam: mix(wide.cam, end.cam, w), at: mix(wide.at, end.at, w), fov: 50 - 4 * w, shadow: 40 - 26 * w};
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const geo = useGeo();
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = shot.stage ? 0.05 : 0.1; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.shadow, b = tl.beat(t);
  const zs = tl.zs(t), lf = tl.loco(t);
  const spin = b === 0 ? -(tl.zs(0) - zs) / WR : b === 1 ? -(ZP - zs) / WR : (zs - ZP) / WR;
  const c = b === 0 ? tl.cWorld(t) : b === 1 ? 0.0 : 0;
  const leak = b === 1 ? ramp(t, tl.k1, 0.6) * (1 - ramp(t, tl.k1 + 7, 2)) : 0;
  const hose = b === 1 ? ramp(t, tl.from(1) + 1.0, 0.8) : b === 4 ? 1 - ramp(t, tl.tCouple + 0.3, 0.8) : 1;
  // the parked wagon's shoes in beat 2: on while the air holds, opening as it leaks
  const cShoe = b === 1 ? clamp((tl.pres(t) - 0.35) / 0.65) * 0.999 : c;
  return (
    <>
      {shot.stage ? <color attach="background" args={['#0c1016']} /> : <Sky />}
      <fog attach="fog" args={[shot.stage ? '#0c1016' : '#d4e2ec', shot.stage ? 14 : 150, shot.stage ? 60 : 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', shot.stage ? 0.8 : 1.0]} />
      <ambientLight intensity={shot.stage ? 0.75 : 0.9} color="#fff8ee" />
      <directionalLight position={[f[0] + (shot.stage ? 3 : -60), shot.stage ? 9 : 70, f[2] + (shot.stage ? 8 : 45)]} target-position={f} intensity={shot.stage ? 2.6 : 3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? (
        <>
          <pointLight position={[STAGE[0] - 1.5, 3.5, STAGE[2] + 2.5]} intensity={14} distance={14} color="#bcd6ff" />
          <pointLight position={[STAGE[0] + 2.5, 2.0, STAGE[2] + 2.5]} intensity={10} distance={12} color="#ffe2c0" />
          <Stage tl={tl} t={t} />
        </>
      ) : (
        <DuniaKereta frame={frame} t={t} kereta={tl.kereta(t)} views={views}>
          <Gerbong zs={zs} c={b === 1 ? cShoe : c} spin={spin} hand={b === 0 && t < tl.k0 + 1.0} hose={hose} geo={geo} leak={leak} t={t} />
          {lf !== undefined && <Train path={path2} front={lf} frame={frame} cars={0} />}
          {b === 4 && <Train path={path2} front={tl.pax(t)} frame={frame} cars={PAX} />}
          {/* the shunter beside the wagon's end, winding (hook) */}
          {b === 0 && <PersonReal pose="memegang" frame={frame} position={[JALUR2 + 1.75, 0.4, zs - 0.9]} rotationY={-Math.PI / 2 - 0.5} baju={{kerja: true, baju: '#1f2f4f'}} />}
        </DuniaKereta>
      )}
    </>
  );
};

// ------------------------------------------------------------------ overlays: one key word, and the pressure gauge
const KATA = (tl: TL, t: number): {text: string; c: string; at: number} | null => {
  const b = tl.beat(t);
  if (b === 0) return t >= tl.k0 ? {text: 'TERKUNCI', c: '#ff9a3a', at: tl.k0} : null;
  if (b === 1) return t >= tl.k1 + 4.2 ? {text: 'BERGESER!', c: '#ff5a4a', at: tl.k1 + 4.2} : t >= tl.k1 ? {text: 'UDARA BOCOR', c: '#9fd8ff', at: tl.k1} : null;
  if (b === 2) return t >= tl.k2 + 3.6 ? {text: 'TENAGA BERLIPAT', c: '#ffd23a', at: tl.k2 + 3.6} : null;
  if (b === 3) return t >= tl.k3 + 3.6 ? {text: 'TETAP TERKUNCI', c: '#ff9a3a', at: tl.k3 + 3.6} : t >= tl.k3 - 1 ? {text: 'KLIK... SATU ARAH', c: '#ffffff', at: tl.k3 - 1} : null;
  return t >= tl.k4 - 0.4 && t < tl.cut4 ? {text: 'ANGKAT PAWL', c: '#3dff7a', at: tl.k4 - 0.4} : null;
};
const Overlay: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const kata = KATA(tl, t), b = tl.beat(t);
  const pop = kata ? 1 + 0.18 * (1 - Math.min((t - kata.at) / 0.25, 1)) : 1;
  // the gauge: in beat 2, from shortly before the key word
  const g = b === 1 ? ramp(t, tl.k1 - 1.5, 0.6) : 0, p = tl.pres(t), ang = -120 + 240 * p * 0.83;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', fontFamily: 'sans-serif'}}>
      {kata && <div style={{position: 'absolute', top: 250, width: '100%', textAlign: 'center', fontWeight: 900, fontSize: 88 * pop, color: kata.c,
        textShadow: '0 0 24px rgba(0,0,0,0.6), 0 6px 0 rgba(0,0,0,0.55)', letterSpacing: 2}}>{kata.text}</div>}
      {g > 0.01 && (
        <div style={{position: 'absolute', top: 400, right: 70, width: 300, height: 300, opacity: g, transform: `scale(${0.8 + 0.2 * g})`}}>
          <svg viewBox="-150 -150 300 300" width={300} height={300}>
            <circle r={142} fill="#2a2e34" stroke="#c9ced3" strokeWidth={10} />
            <circle r={124} fill="#f4f1ea" />
            <path d="M -100 58 A 116 116 0 0 1 -58 -100" stroke="#e0402a" strokeWidth={14} fill="none" />
            {Array.from({length: 11}, (_, i) => -120 + i * 24).map((a) => (
              <line key={a} x1={0} y1={-112} x2={0} y2={a % 48 === 0 ? -92 : -100} stroke="#1b1b1b" strokeWidth={5} transform={`rotate(${a})`} />
            ))}
            {[0, 1, 2, 3, 4, 5].map((v, i) => {
              const a = (-120 + i * 48) * Math.PI / 180;
              return <text key={v} x={Math.sin(a) * 76} y={-Math.cos(a) * 76 + 10} fontSize={28} fontWeight={700} textAnchor="middle" fill="#1b1b1b">{v}</text>;
            })}
            <text y={62} fontSize={26} fontWeight={800} textAnchor="middle" fill="#1b1b1b">bar</text>
            <line x1={0} y1={18} x2={0} y2={-104} stroke="#c2272d" strokeWidth={8} strokeLinecap="round" transform={`rotate(${ang})`} />
            <circle r={14} fill="#1b1b1b" />
          </svg>
        </div>
      )}
    </AbsoluteFill>
  );
};

// the moments the pawl drops into a tooth (beat 4): one klik each
const kliks = (tl: TL, fps: number) => {
  const out: number[] = [], p = (Math.PI * 2) / RT;
  let last = -1;
  for (let f = Math.round(tl.from(3) * fps); f < Math.round(tl.from(4) * fps); f++) {
    const t = f / fps, s = tl.stage(t), n = Math.floor((s.c * PHI * Z1 / Z2) / p);
    if (last >= 0 && n > last) out.push(t);
    last = n;
  }
  return out;
};

export const RemTanganGerbong: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const klik = useMemo(() => kliks(tl, fps), [tl, fps]);
  const t = frame / fps, fr = (s: number) => Math.max(0, Math.round(s * fps));
  const S = (at: number, name: string, v: number, k?: string, dur?: number) =>
    <Sequence key={k ?? `${name}${at}`} from={fr(at)} durationInFrames={dur ? fr(dur) : undefined}><Audio src={staticFile(`sfx/${name}.wav`)} volume={v} /></Sequence>;
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} />
      </ThreeCanvas>
      <Overlay t={t} tl={tl} />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.4} /></Sequence>
      {/* 1: the chain winding, the shoes biting, the wagon locked */}
      {S(0.4, 'rantai', 0.3, 'r0', Math.max(tl.k0 - 0.4, 1))}
      {S(tl.k0 - 0.7, 'rem-decit', 0.3)}
      {S(tl.k0 - 0.03, 'slam', 0.4)}
      {/* 2: uncoupled, the air leaks away, the wagon shifts */}
      {S(tl.from(1) + 1.0, 'metal', 0.35, 'u1')}
      {S(tl.k1 - 0.05, 'sub-drop', 0.35)}
      {S(tl.k1 + 4.2, 'wrong', 0.25)}
      {/* 3: the chain winding on the drum, force growing */}
      {S(tl.k2 - 0.05, 'rantai', 0.3, 'r2', 3)}
      {S(tl.k2 + 0.3, 'riser', 0.25)}
      {/* 4: klik per tooth, the hand lets go and the pawl holds */}
      {klik.map((k, i) => S(k, 'metal', 0.22, `kl${i}`, 0.4))}
      {S(tl.k3 + 3.4, 'slam', 0.35, 's3')}
      {/* 5: the pawl lifted, the chain runs off, coupled, away */}
      {S(tl.k4 - 0.4, 'pop-up', 0.35)}
      {S(tl.k4 + 0.3, 'rantai', 0.3, 'r4', 2.2)}
      {S(tl.tCouple - 0.05, 'metal', 0.35, 'c5')}
      {S(tl.tGo - 0.3, 'klakson', 0.25)}
      {S(tl.tGo, 'kereta', 0.25, 'k5', tl.length - tl.tGo)}
      {/* a quiet whoosh on every cut */}
      {[tl.from(1), tl.from(2), tl.from(3), tl.from(4), tl.cut4].map((c, i) => S(c, 'whoosh', 0.15, `w${i}`))}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
