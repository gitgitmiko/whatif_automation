import {useEffect, useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {V3, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {G, Naskah, Sky, TOP, Train, captionLines, viewsOf} from './dunia';
import {DuniaKereta, JALUR2, Kereta, palangFor, path1, path2, trainLen} from './duniaKereta';

// Elastic rail fastenings: the e-clip on a concrete sleeper. A spring-steel clip driven into a cast iron shoulder cast
// in the sleeper; bent as it goes in, its toe keeps pressing the rail foot down with about a tonne; a rubber pad under
// the rail; being a spring it gives as the rail lifts and bends under a wheel, then grips again; it holds the gauge.
// 1 hook in the rice fields: lens at rail-foot height racing along the concrete sleepers, a train rushing at it and
//   rolling over the clips beside the lens; on the key word the clips light up down the line: no nail anywhere.
// 2 the dark stage: sleeper, shoulders, pad and rail drop in one by one; a sledge hammer drives the clip into the
//   shoulder in three blows (sparks, clang), then the other three clips, seen from along the sleeper.
// 3 the dark stage, side-on at one clip: the free clip as a ghost dips into the rail foot, the real one sits bent on
//   top of it; on the key word it flicks between the two; an orange arrow ±1 TON; pull back, four clips light blue.
// 4 the dark stage: a wheelset rolls over five sleepers; the rail sinks under the wheel and lifts ahead of it
//   (exaggerated), the clips flex yellow then go green, the pads squash; beside it a dog spike in a timber sleeper
//   works loose and gets a red X; back to a clip flexing on the key word.
// 5 the station: a cyan gauge line 1.067 mm between the rails of track 1, the camera cranes up over the sleepers
//   (±60 cm), the clips light in a wave ahead of a train heading south, and comes down low by one clip as its wheels
//   roll over it, the clip blinking green: the hook's view again (loop).

const STAGE: V3 = [5000, 0, 0];
const K = 4;                    // the stage model is real size (metres) scaled up by K
const CARS = 5, LEN = trainLen(CARS);
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const frac = (x: number) => x - Math.floor(x);
// a path of keyframes at shot fractions u, eased between them
const keys = <T,>(ks: {u: number; v: T}[], lerp: (a: T, b: T, k: number) => T) => (u: number): T => {
  if (u <= ks[0].u) return ks[0].v;
  for (let i = 1; i < ks.length; i++) if (u <= ks[i].u) return lerp(ks[i - 1].v, ks[i].v, smooth((u - ks[i - 1].u) / (ks[i].u - ks[i - 1].u)));
  return ks[ks.length - 1].v;
};

// the hook's clip (track 1, the sleeper at z -100.05) and the ending's clip (track 1, z 109.9)
const SLEEPER = (i: number) => -700 + i * 0.65;
const Z_HOOK = SLEEPER(923), Z_END = SLEEPER(1246), Z_GAUGE = SLEEPER(1378);

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length, from = (i: number) => at(i) - 0.1, end = (i: number) => (i < 4 ? from(i + 1) : L);
  const T5 = from(4), D5 = L - T5, tLow = T5 + 0.8 * D5, V5 = 14;
  const kereta: (Kereta & {cross?: number; dari?: number; sampai?: number})[] = [
    // hook: front 27 m from the lens at frame 0, over the hook clip at 1.7 s, the whole train past by ~10 s
    {jalur: 1, len: LEN, front: (t) => 80 + 16 * t, cross: -80 / 16, sampai: from(1)},
    // the ending: south through the station, its front over the ending clip as the camera comes down to it
    {jalur: 1, len: LEN, front: (t) => -Z_END + V5 * (t - tLow), dari: T5 - 0.05},
  ];
  const palang = (t: number) => palangFor(kereta.flatMap((k) => (k.cross === undefined ? [] : [{front: k.front, len: k.len, at: k.cross}])), t);
  const ada = (t: number) => kereta.filter((k) => t >= (k.dari ?? -Infinity) && t < (k.sampai ?? Infinity));
  // shot 2: the parts drop in before the key word, then the hammer blows (clip 0: three, the others two each)
  const d2 = Math.max(key(1) - at(1) - 0.7, 1.6);
  const drop = (t: number, i: number) => ramp(t, at(1) + 0.2 + d2 * i / 5, 0.45);
  const hits = [0, 1, 2, 3].map((j) => (j === 0 ? [0.5, 1.3, 2.1].map((h) => key(1) + h)
    : [0.5, 1.2].map((h) => key(1) + 3.2 + 1.9 * (j - 1) + h)));
  return {at, key, from, end, length: L, kereta, ada, palang, drop, hits, T5, D5, tLow,
    front5: kereta[1].front, u: (i: number, t: number) => Math.min(Math.max((t - from(i)) / (end(i) - from(i)), 0), 1)};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the parts (real size, metres; rail along z)
// cross-section of a flat-bottom rail, foot on y = 0, 0.16 m tall
const railShape = () => {
  const p: [number, number][] = [[-0.075, 0], [0.075, 0], [0.075, 0.01], [0.02, 0.026], [0.0085, 0.036], [0.0085, 0.108], [0.022, 0.118],
    [0.035, 0.124], [0.036, 0.155], [0.03, 0.16], [-0.03, 0.16], [-0.036, 0.155], [-0.035, 0.124], [-0.022, 0.118], [-0.0085, 0.108],
    [-0.0085, 0.036], [-0.02, 0.026], [-0.075, 0.01]];
  const s = new THREE.Shape();
  s.moveTo(...p[0]); p.slice(1).forEach((q) => s.lineTo(...q)); s.closePath();
  return s;
};
const railGeo = (len: number) => { const g = new THREE.ExtrudeGeometry(railShape(), {depth: len, bevelEnabled: false}); g.translate(0, 0, -len / 2); return g; };
// a pre-stressed concrete sleeper: 2.6 m, its top at y = 0, the rail seats raised, the middle lower
const sleeperGeo = () => {
  const p: [number, number][] = [[-1.32, -0.21], [1.32, -0.21], [1.32, -0.025], [1.29, 0], [0.47, 0], [0.33, -0.035], [-0.33, -0.035], [-0.47, 0], [-1.29, 0], [-1.32, -0.025]];
  const s = new THREE.Shape();
  s.moveTo(...p[0]); p.slice(1).forEach((q) => s.lineTo(...q)); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: 0.22, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.012, bevelSegments: 1});
  g.translate(0, -0.012, -0.11);
  return g;
};
// the cast iron shoulder beside the rail foot (u outward from the rail's centre), the hole the clip's leg goes into
const shoulderGeo = () => {
  const s = new THREE.Shape();
  const p: [number, number][] = [[0.085, -0.02], [0.175, -0.02], [0.175, 0.03], [0.155, 0.066], [0.1, 0.066], [0.085, 0.05]];
  s.moveTo(...p[0]); p.slice(1).forEach((q) => s.lineTo(...q)); s.closePath();
  const h = new THREE.Path(); h.absarc(0.12, 0.035, 0.012, 0, Math.PI * 2, true); s.holes.push(h);
  const g = new THREE.ExtrudeGeometry(s, {depth: 0.1, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2});
  g.translate(0, 0, -0.05);
  return g;
};
// the e-clip: its leg in the shoulder's hole, the heel looping up and back over itself, the toe on the rail foot.
// toeDy: how far the toe sits from where it rests when fitted (the free clip's toe is 22 mm lower: fitting bends it up)
const clipPts = (toeDy: number): THREE.Vector3[] => ([
  [0.12, 0.035, -0.065, 0], [0.12, 0.035, 0.04, 0], [0.124, 0.05, 0.088, 0], [0.13, 0.095, 0.106, 0], [0.133, 0.135, 0.07, 0.05],
  [0.13, 0.142, 0.022, 0.15], [0.118, 0.115, -0.012, 0.35], [0.092, 0.072, -0.03, 0.7], [0.064, 0.04, -0.036, 1], [0.046, 0.036, -0.03, 1],
] as [number, number, number, number][]).map(([u, y, z, w]) => new THREE.Vector3(u, y + toeDy * w, z));
const clipGeo = (toeDy: number, seg = 56, rad = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(clipPts(toeDy)), seg, 0.0105, rad, false);

const STEEL = '#55799a', CONCRETE = '#b3b0a8';
const Clip: React.FC<{toeDy?: number; s: 1 | -1; p: V3; glow?: number; gc?: string; ghost?: boolean}> = ({toeDy = 0, s, p, glow = 0, gc = '#3dff7a', ghost}) => {
  const q = Math.round(toeDy * 2000) / 2000;
  const geo = useMemo(() => clipGeo(q), [q]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group position={p} scale={[s, 1, 1]}>
      <mesh geometry={geo} castShadow={!ghost}>
        {ghost ? <meshBasicMaterial color="#9fe6ff" transparent opacity={0.4} depthTest={false} depthWrite={false} side={THREE.DoubleSide} />
          : <meshStandardMaterial color={glow > 0.05 ? gc : STEEL} emissive={gc} emissiveIntensity={glow * 1.3} metalness={0.6} roughness={0.33} side={THREE.DoubleSide} />}
      </mesh>
      {!ghost && [0, 9].map((i) => <mesh key={i} position={clipPts(q)[i]}><sphereGeometry args={[0.0105, 8, 6]} /><meshStandardMaterial color={glow > 0.05 ? gc : STEEL} metalness={0.6} roughness={0.33} /></mesh>)}
    </group>
  );
};

// ------------------------------------------------------------------ labels, arrows, sparks
const Label: React.FC<{text: string; p: V3; h: number; c: string; bg?: string}> = ({text, p, h, c, bg = 'rgba(10,16,24,0.75)'}) => {
  const tex = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 160;
    const g = cv.getContext('2d')!;
    g.font = 'bold 100px sans-serif';
    const w = Math.min(g.measureText(text).width + 60, 512);
    g.fillStyle = bg;
    g.beginPath(); g.roundRect((512 - w) / 2, 14, w, 132, 30); g.fill();
    g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 84);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text, c, bg]);
  return <sprite position={p} scale={[h * 3.2, h, 1]} renderOrder={10}><spriteMaterial map={tex} toneMapped={false} depthTest={false} transparent /></sprite>;
};
const Arrow: React.FC<{from: V3; dir: V3; len: number; c: string; r?: number}> = ({from, dir, len, c, r = 0.07}) => {
  const d = new THREE.Vector3(...dir).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  const sh = len - r * 4;
  return (
    <group position={from} quaternion={q}>
      <mesh position={[0, sh / 2, 0]}><cylinderGeometry args={[r, r, sh, 12]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.4} toneMapped={false} /></mesh>
      <mesh position={[0, sh + r * 2, 0]}><coneGeometry args={[r * 2.6, r * 4, 16]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.4} toneMapped={false} /></mesh>
    </group>
  );
};
const Sparks: React.FC<{p: V3; age: number}> = ({p, age}) => {
  if (age < 0 || age > 0.4) return null;
  return (
    <group position={p}>
      {Array.from({length: 12}, (_, i) => {
        const a = i * 2.4, up = 0.6 + (i % 4) * 0.25, v = 0.35 + (i % 3) * 0.12;
        const x = Math.cos(a) * v * age, z = Math.sin(a) * v * age + 0.15 * age, y = up * age - 2.5 * age * age;
        return <mesh key={i} position={[x, y, z]}><boxGeometry args={[0.006, 0.006, 0.006]} /><meshBasicMaterial color="#ffd27a" toneMapped={false} transparent opacity={1 - age / 0.4} /></mesh>;
      })}
    </group>
  );
};

// ------------------------------------------------------------------ the fastening, real size: one sleeper and its four clips
// rails at x = ±G/2 on 8 mm pads; clips: [rail, side] in the order the hammer drives them
const CLIPS: {x: number; s: 1 | -1}[] = [{x: G / 2, s: 1}, {x: G / 2, s: -1}, {x: -G / 2, s: -1}, {x: -G / 2, s: 1}];
const PAD = 0.008;
const Seat: React.FC<{z?: number; show?: number[]; slide?: number[]; toe?: number[]; glow?: number[]; gc?: string; pad?: number[]; noRail?: boolean; railLen?: number}> =
  ({z = 0, show = [1, 1, 1, 1, 1], slide = [1, 1, 1, 1], toe = [0, 0, 0, 0], glow = [0, 0, 0, 0], gc, pad = [1, 1], noRail, railLen = 1.3}) => {
    const g = useMemo(() => ({sl: sleeperGeo(), sh: shoulderGeo(), rail: railGeo(railLen)}), [railLen]);
    const y = (k: number) => (1 - show[k]) * 0.6;
    return (
      <group position={[0, 0, z]}>
        {show[0] > 0 && <mesh geometry={g.sl} position={[0, y(0), 0]} castShadow receiveShadow><meshStandardMaterial color={CONCRETE} roughness={0.92} /></mesh>}
        {show[1] > 0 && CLIPS.map((c, i) => (
          <mesh key={i} geometry={g.sh} position={[c.x, y(1), 0]} scale={[c.s, 1, 1]} castShadow>
            <meshStandardMaterial color="#3d4247" metalness={0.5} roughness={0.55} side={THREE.DoubleSide} /></mesh>
        ))}
        {show[2] > 0 && [G / 2, -G / 2].map((x, i) => (
          <mesh key={x} position={[x, PAD / 2 * pad[i] + y(2), 0]} scale={[1, pad[i], 1]}><boxGeometry args={[0.17, PAD, 0.2]} /><meshStandardMaterial color="#151515" roughness={0.95} /></mesh>
        ))}
        {show[3] > 0 && !noRail && [G / 2, -G / 2].map((x) => (
          <mesh key={x} geometry={g.rail} position={[x, PAD + y(3), 0]} castShadow receiveShadow><meshStandardMaterial color="#8d939a" metalness={0.75} roughness={0.32} /></mesh>
        ))}
        {show[4] > 0 && CLIPS.map((c, i) => <Clip key={i} s={c.s} p={[c.x, y(4) + PAD - 0.008, (1 - slide[i]) * 0.09]} toeDy={toe[i]} glow={glow[i]} gc={gc} />)}
      </group>
    );
  };

// a sledge hammer, its head striking along -z at the origin when a = 0, raised back over +z as a grows
const Palu: React.FC<{p: V3; a: number}> = ({p, a}) => (
  <group position={[p[0], p[1] + 0.42, p[2] + 0.09]} rotation={[-a * 0.85, 0, 0]}>
    <group position={[0, -0.42, 0]}>
      <mesh position={[0, 0.25, 0.0]}><cylinderGeometry args={[0.014, 0.017, 0.46, 10]} /><meshStandardMaterial color="#9a6b3c" roughness={0.7} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.032, 0.032, 0.17, 8]} /><meshStandardMaterial color="#2a2d31" metalness={0.7} roughness={0.35} /></mesh>
      {[-0.087, 0.087].map((z) => <mesh key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.036, 0.036, 0.012, 16]} /><meshStandardMaterial color="#6c7279" metalness={0.8} roughness={0.25} /></mesh>)}
    </group>
  </group>
);

// a dog spike in a timber sleeper beside a rail foot: worked loose by the shaking
const Paku: React.FC<{rise: number; wob: number; x: number}> = ({rise, wob, x}) => {
  const rail = useMemo(() => railGeo(0.3), []);
  return (
    <group>
      <mesh position={[0, -0.08, 0]} castShadow receiveShadow><boxGeometry args={[0.7, 0.16, 0.26]} /><meshStandardMaterial color="#6e4a2c" roughness={0.9} /></mesh>
      {[-0.06, 0, 0.06].map((z) => <mesh key={z} position={[0, 0.0005, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.7, 0.004]} /><meshBasicMaterial color="#4a301b" /></mesh>)}
      <mesh geometry={rail} position={[-0.12, 0, 0]} castShadow><meshStandardMaterial color="#8d939a" metalness={0.75} roughness={0.32} /></mesh>
      <group position={[-0.03, rise, 0]} rotation={[0, 0, wob]}>
        <mesh position={[0, -0.03, 0]}><boxGeometry args={[0.016, 0.16, 0.016]} /><meshStandardMaterial color="#4a4038" metalness={0.5} roughness={0.6} /></mesh>
        <mesh position={[-0.012, 0.055, 0]}><boxGeometry args={[0.042, 0.016, 0.03]} /><meshStandardMaterial color="#4a4038" metalness={0.5} roughness={0.6} /></mesh>
      </group>
      {x > 0.01 && <group position={[-0.03, 0.17, 0]} scale={x}>
        {[0.785, -0.785].map((r) => <mesh key={r} rotation={[0, 0, r]}><boxGeometry args={[0.2, 0.035, 0.02]} /><meshBasicMaterial color="#ff2a1a" toneMapped={false} /></mesh>)}
      </group>}
    </group>
  );
};

// a wheelset: two wheels (lathe: hub, web, conical tread, flange inside) on an axle
const wheelGeo = () => new THREE.LatheGeometry(([[0.09, 0.09], [0.18, 0.09], [0.2, 0.03], [0.4, 0.03], [0.4, 0.07], [0.455, 0.07], [0.465, -0.04],
  [0.505, -0.055], [0.505, -0.066], [0.46, -0.075], [0.4, -0.075], [0.4, -0.03], [0.2, -0.03], [0.18, -0.09], [0.09, -0.09], [0.09, 0.09]] as [number, number][])
  .map(([r, y]) => new THREE.Vector2(r, y)), 56);
const R = 0.465, RAIL_TOP = PAD + 0.16;
const Wheelset: React.FC<{z: number; y: number}> = ({z, y}) => {
  const g = useMemo(wheelGeo, []);
  return (
    <group position={[0, y, z]} rotation={[z / R, 0, 0]}>
      {[1, -1].map((s) => (
        <mesh key={s} geometry={g} position={[s * G / 2, 0, 0]} rotation={[0, 0, -s * Math.PI / 2]} castShadow>
          <meshStandardMaterial color="#7d848b" metalness={0.8} roughness={0.3} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.07, 0.07, G + 0.3, 16]} /><meshStandardMaterial color="#5d6168" metalness={0.7} roughness={0.35} /></mesh>
      {/* a white mark on each wheel's face, so the rolling reads */}
      {[1, -1].map((s) => <mesh key={s} position={[s * (G / 2 + 0.075), 0.3, 0]}><boxGeometry args={[0.01, 0.08, 0.05]} /><meshBasicMaterial color="#f2f2f2" /></mesh>)}
    </group>
  );
};

// ------------------------------------------------------------------ the stage, per shot
const SLZ = [-1.2, -0.6, 0, 0.6, 1.2];  // shot 4: five sleepers
const RAIL_SEG = 0.1, RAIL_N = 36;      // shot 4: the rail as short pieces that follow the wave
const PAKU_X = 2.7;                    // shot 4: the dog spike, off to the side on its own
const Stage: React.FC<{t: number; tl: TL; i: number}> = ({t, tl, i}) => {
  const seg = useMemo(() => railGeo(RAIL_SEG + 0.004), []);
  const u = tl.u(i, t);
  let body: React.ReactNode = null;
  if (i === 1) {
    // assembly: parts drop in, the hammer drives the clips
    const show = [0, 1, 2, 3, 4].map((k) => tl.drop(t, k));
    const slide = tl.hits.map((hs) => hs.reduce((n, h) => n + ramp(t, h, 0.07), 0) / hs.length);
    const j = tl.hits.findIndex((hs) => t > hs[0] - 0.8 && t < hs[hs.length - 1] + 0.5);
    let a = 0.9, hp: V3 = [CLIPS[0].x + CLIPS[0].s * 0.13, 0.095, 0.09];
    if (j >= 0) {
      const c = CLIPS[j], hs = tl.hits[j];
      hp = [c.x + c.s * 0.13, 0.095, 0.09 * (1 - slide[j]) + 0.088];
      const next = hs.find((h) => h > t - 0.12) ?? hs[hs.length - 1];
      const p = (t - (next - 0.7)) / 0.7;
      a = t > hs[hs.length - 1] + 0.12 ? 0.9 * ramp(t, hs[hs.length - 1] + 0.12, 0.35)
        : p < 0 ? 0.9 : p < 0.72 ? 0.25 + 0.95 * Math.sin(Math.min(p / 0.72, 1) * Math.PI / 2) : p <= 1 ? 1.2 * (1 - ((p - 0.72) / 0.28) ** 2) : 0.15 * ramp(t, next, 0.1);
    }
    const glow = slide.map((s, k) => (s > 0.99 ? 0.8 * (1 - ramp(t, tl.hits[k][tl.hits[k].length - 1] + 0.2, 1.2)) + 0.15 : 0));
    const last = tl.hits.flat().filter((h) => h <= t).pop() ?? -9;
    const lj = tl.hits.findIndex((hs) => hs.includes(last));
    body = (
      <>
        <Seat show={show} slide={slide} glow={glow} gc="#ffb040" />
        {show[4] > 0.99 && t < tl.hits[3][1] + 0.9 && <Palu p={hp} a={a} />}
        {lj >= 0 && <Sparks p={[CLIPS[lj].x + CLIPS[lj].s * 0.13, 0.1, 0.09 * (1 - slide[lj]) + 0.09]} age={t - last} />}
        {tl.drop(t, 4) > 0.99 && slide[0] > 0.99 && u < 0.62 && <Arrow from={[G / 2 + 0.052, 0.12, -0.026]} dir={[0, -1, 0]} len={0.07} r={0.005} c="#ff8a1a" />}
      </>
    );
  } else if (i === 2) {
    // the spring: the free clip (ghost) and the fitted one; the flick on the key word, the push, then four clips
    const k = tl.key(2), ph = t - k, cyc = ph < 0 ? -1 : frac(ph / 4) * 4;
    const flick = ph < 0 || ph > 4 * 3 ? 0 : cyc < 0.45 ? smooth(cyc / 0.45) : cyc < 1.6 ? 1 - smooth((cyc - 0.45) / 1.15) : 0;
    const arrow = ramp(t, k + 1.4, 0.4) * (1 - ramp(u, 0.6, 0.04));
    const four = [0, 1, 2, 3].map((n) => ramp(u, 0.66 + 0.07 * n, 0.05));
    const ghost = ramp(t, tl.at(2) + 0.4, 0.5) * (1 - ramp(u, 0.6, 0.05));
    const pulse = 0.75 + 0.25 * Math.sin(t * 7);
    body = (
      <>
        <Seat toe={[-0.022 * flick, 0, 0, 0]} glow={four.map((f, n) => (n === 0 ? Math.max(f, 0.35 * arrow) : f))} gc={four[0] > 0.05 ? '#3fb6ff' : '#ff8a1a'} />
        {ghost > 0.01 && <Clip s={1} p={[G / 2, 0, 0]} toeDy={-0.022} ghost />}
        {arrow > 0.01 && <group position={[G / 2 + 0.052, 0.06, -0.034]} scale={pulse}><Arrow from={[0, 0.17, 0]} dir={[0, -1, 0]} len={0.15} r={0.01} c="#ff8a1a" /></group>}
        {arrow > 0.01 && <Label text="±1 TON" p={[G / 2 + 0.12, 0.27, 0]} h={0.075} c="#ffb040" />}
      </>
    );
  } else {
    // the wheel: rolls over the five sleepers again and again, the rail waves, the clips give and grip again
    const P = 4.4, wz = -2.4 + 4.8 * frac((t - tl.at(3)) / P);
    const on = Math.min(Math.max((1.9 - Math.abs(wz)) / 0.5, 0), 1);
    const d = (z: number) => on * (-0.03 * Math.exp(-(((z - wz) / 0.42) ** 2)) + 0.013 * Math.exp(-(((z - wz - 1.05) / 0.32) ** 2)));
    const rise = 0.05 * ramp(u, 0.42, 0.3), wob = Math.sin(t * 26) * 0.12 * (u > 0.4 ? 1 : 0) * (1 - ramp(u, 0.75, 0.1)) + rise * 1.5;
    body = (
      <>
        {SLZ.map((z, n) => {
          const dz = d(z), gone = z < wz - 0.6 && z > wz - 2.2 && on > 0;
          const c = Math.abs(dz) > 0.004 ? '#ffd23a' : '#3dff7a';
          const g = Math.abs(dz) > 0.004 ? 0.9 : gone ? 0.9 * Math.exp(-(wz - 0.6 - z) * 1.2) : 0;
          const sq = 1 - 0.3 * Math.min(Math.max(-dz, 0) / 0.03, 1);
          return <Seat key={n} z={z} noRail toe={[dz, dz, dz, dz]} glow={[g, g, g, g]} gc={c} pad={[sq, sq]} />;
        })}
        {[G / 2, -G / 2].map((x) => Array.from({length: RAIL_N}, (_, k) => {
          const z = -1.8 + (k + 0.5) * RAIL_SEG, slope = (d(z + 0.05) - d(z - 0.05)) / 0.1;
          return <mesh key={`${x}${k}`} geometry={seg} position={[x, PAD + d(z), z]} rotation={[-Math.atan(slope), 0, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#8d939a" metalness={0.75} roughness={0.32} /></mesh>;
        }))}
        {on > 0 && <Wheelset z={wz} y={RAIL_TOP + d(wz) + R} />}
        {on > 0 && <Arrow from={[G / 2 + 0.25, RAIL_TOP + 0.02, wz + 1.05]} dir={[0, 1, 0]} len={0.18} r={0.012} c="#ffd23a" />}
        <group position={[PAKU_X, 0, 0]}>
          {u > 0.38 && <Paku rise={rise} wob={wob} x={ramp(u, 0.62, 0.05)} />}
        </group>
      </>
    );
  }
  return (
    <group position={STAGE}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.85, 0]} receiveShadow><planeGeometry args={[120, 120]} /><meshStandardMaterial color="#141a22" roughness={0.9} /></mesh>
      {/* a bed of ballast stones under the model */}
      <mesh position={[0, -0.86, 0]} receiveShadow><boxGeometry args={[14, 0.02, 14]} /><meshStandardMaterial color="#1d242d" roughness={1} /></mesh>
      <group scale={K} position={[0, 0, 0]}>{body}</group>
    </group>
  );
};

// ------------------------------------------------------------------ the concrete track in the world: sleepers, shoulders, clips
// over the hook's and the ending's stretches, on top of the world's own sleepers (same spacing, a little bigger)
const RANGES: [number, number][] = [[-140, -20], [90, 302]];
const FIELD = (() => {
  const sl: {x: number; z: number}[] = [];
  for (const x of [0, JALUR2]) for (let i = 0; i < 2154; i++) {
    const z = SLEEPER(i);
    if (RANGES.some(([a, b]) => z > a && z < b)) sl.push({x, z});
  }
  return sl;
})();
const Inst: React.FC<{geo: THREE.BufferGeometry; m: THREE.Matrix4[]; colors?: THREE.Color[]; children: React.ReactNode; shadow?: boolean}> = ({geo, m, colors, children, shadow}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => { m.forEach((x, i) => ref.current!.setMatrixAt(i, x)); ref.current!.instanceMatrix.needsUpdate = true; }, [m]);
  useLayoutEffect(() => {
    if (!colors) return;
    colors.forEach((c, i) => ref.current!.setColorAt(i, c));
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [colors]);
  return <instancedMesh ref={ref} args={[geo, undefined, m.length]} castShadow={shadow} receiveShadow frustumCulled={false}>{children}</instancedMesh>;
};
const Field: React.FC<{lit: (x: number, z: number) => number}> = ({lit}) => {
  const g = useMemo(() => ({sl: sleeperGeo(), sh: shoulderGeo(), clip: clipGeo(0, 18, 5)}), []);
  const M = useMemo(() => {
    const mk = (x: number, y: number, z: number, sx = 1, k = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx * k, k, k));
    const Y = TOP + 0.004;
    const seats = FIELD.flatMap((s) => [s.x + G / 2, s.x - G / 2].flatMap((r) => [1, -1].map((side) => ({r, side, z: s.z, x: s.x}))));
    return {
      sl: FIELD.map((s) => mk(s.x, Y, s.z)),
      sh: seats.map((c) => mk(c.r, Y, c.z, c.side)),
      clip: seats.map((c) => mk(c.r, Y - 0.006, c.z, c.side)),
      glow: seats.map((c) => mk(c.r, Y - 0.006, c.z, c.side, 1.0)),
      seats,
    };
  }, []);
  const colors = M.seats.map((c) => new THREE.Color('#3dff7a').multiplyScalar(Math.min(lit(c.x, c.z), 1.2)));
  return (
    <>
      <Inst geo={g.sl} m={M.sl} shadow><meshStandardMaterial color={CONCRETE} roughness={0.92} /></Inst>
      <Inst geo={g.sh} m={M.sh}><meshStandardMaterial color="#3d4247" metalness={0.5} roughness={0.55} side={THREE.DoubleSide} /></Inst>
      <Inst geo={g.clip} m={M.clip}><meshStandardMaterial color={STEEL} metalness={0.6} roughness={0.33} side={THREE.DoubleSide} /></Inst>
      <Inst geo={g.clip} m={M.glow} colors={colors}>
        <meshBasicMaterial color="#ffffff" transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </Inst>
    </>
  );
};

// ------------------------------------------------------------------ cameras: one shot per line, moving all through it
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
const st = (v: V3): V3 => [STAGE[0] + v[0] * K, STAGE[1] + v[1] * K, STAGE[2] + v[2] * K];
const pair = (a: {c: V3; a: V3}, b: {c: V3; a: V3}, k: number) => ({c: mix(a.c, b.c, k), a: mix(a.a, b.a, k)});
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const s2 = keys([
    {u: 0, v: {c: [2.7, 1.3, 1.9] as V3, a: [0.5, 0.0, 0] as V3}},
    {u: Math.max(0.25, Math.min((tl.key(1) - tl.from(1)) / (tl.end(1) - tl.from(1)) - 0.04, 0.6)), v: {c: [1.8, 0.62, -0.85] as V3, a: [0.9, 0.12, 0.14] as V3}},
    {u: Math.max(0.3, Math.min((tl.key(1) + 2.6 - tl.from(1)) / (tl.end(1) - tl.from(1)), 0.75)), v: {c: [1.9, 0.66, -0.7] as V3, a: [0.9, 0.1, 0.12] as V3}},
    {u: 1, v: {c: [2.6, 0.9, 0.7] as V3, a: [0.1, 0.0, 0.0] as V3}},
  ], pair);
  const s3 = keys([
    {u: 0, v: {c: [1.5, 0.5, 0.8] as V3, a: [0.84, 0.1, 0.0] as V3}},
    {u: 0.58, v: {c: [1.6, 0.45, 0.62] as V3, a: [0.84, 0.1, 0.0] as V3}},
    {u: 0.7, v: {c: [3.0, 1.5, 1.0] as V3, a: [0.0, 0.0, 0.0] as V3}},
    {u: 1, v: {c: [2.8, 1.75, 1.2] as V3, a: [0.0, 0.0, 0.0] as V3}},
  ], pair);
  const s4 = keys([
    {u: 0, v: {c: [1.9, 0.6, 2.5] as V3, a: [0.7, 0.2, 0.0] as V3}},
    {u: 0.36, v: {c: [2.0, 0.55, 2.15] as V3, a: [0.75, 0.2, 0.0] as V3}},
    {u: 0.48, v: {c: [PAKU_X + 0.55, 0.42, 0.8] as V3, a: [PAKU_X - 0.03, 0.1, 0] as V3}},
    {u: 0.73, v: {c: [PAKU_X + 0.5, 0.38, 0.72] as V3, a: [PAKU_X - 0.03, 0.1, 0] as V3}},
    {u: 0.8, v: {c: [1.85, 0.38, 1.1] as V3, a: [0.84, 0.08, 0.6] as V3}},
    {u: 1, v: {c: [1.8, 0.36, 1.0] as V3, a: [0.84, 0.08, 0.6] as V3}},
  ], pair);
  const s5 = keys([
    {u: 0, v: {c: [2.2, 2.0, Z_GAUGE - 8] as V3, a: [0, 0.4, Z_GAUGE] as V3}},
    {u: 0.28, v: {c: [2.4, 2.4, Z_GAUGE - 10] as V3, a: [0, 0.4, Z_GAUGE + 1] as V3}},
    {u: 0.55, v: {c: [-2.3, 17, 178] as V3, a: [-1, 0, 228] as V3}},
    {u: 0.7, v: {c: [-1.5, 9, 124] as V3, a: [0, 0.5, 150] as V3}},
    {u: 0.82, v: {c: [1.95, 0.45, Z_END - 6] as V3, a: [0.85, 0.42, Z_END + 2] as V3}},
    {u: 1, v: {c: [1.95, 0.5, Z_END - 4.5] as V3, a: [0.85, 0.42, Z_END + 2] as V3}},
  ], pair);
  return [
    // 1 hook: lens at rail-foot height beside track 1 racing north along the sleepers at the oncoming train, then
    // settling on the clip as the wheels roll over it; after the train, a slow creep along the clips
    {from: 0, look: (_u, t) => {
      const z = -114 + 9.2 * smooth(Math.min(t / 1.4, 1)) + 0.25 * Math.max(t - 1.4, 0);
      const k = smooth(Math.min(Math.max((t - 0.5) / 1.2, 0), 1));
      return {cam: [1.78, 0.42 + 0.02 * Math.max(t - 10, 0), z], at: mix([0.4, 1.2, -60], [0.8, 0.4, Z_HOOK + 0.8 + 0.25 * Math.max(t - 1.4, 0)], k), fov: 52, shadow: 30};
    }},
    {from: tl.from(1), look: (u) => { const v = s2(u); return {cam: st(v.c), at: st(v.a), fov: 42, shadow: 14, stage: true}; }},
    {from: tl.from(2), look: (u) => { const v = s3(u); return {cam: st(v.c), at: st(v.a), fov: 42, shadow: 14, stage: true}; }},
    {from: tl.from(3), look: (u) => { const v = s4(u); return {cam: st(v.c), at: st(v.a), fov: 46, shadow: 16, stage: true}; }},
    {from: tl.from(4), look: (u) => { const v = s5(u); return {cam: v.c, at: v.a, fov: 50, shadow: 60}; }},
  ];
};
const shotAt = (tl: TL, t: number) => {
  const shots = shotsOf(tl);
  let i = 0;
  while (i + 1 < shots.length && t >= shots[i + 1].from) i++;
  const end = shots[i + 1]?.from ?? tl.length;
  return {...shots[i].look((t - shots[i].from) / (end - shots[i].from), t), i};
};

// which clips glow in the world: the hook's wave down the line from its clip; the ending's wave ahead of the train
const litOf = (tl: TL, t: number, i: number) => (x: number, z: number): number => {
  if (i === 0) {
    const k = t - tl.key(0);
    if (k < 0 || x !== 0) return 0;
    const wave = Math.exp(-(((z - (Z_HOOK + 9 * k)) / 4) ** 2));
    return Math.max(wave, Math.abs(z - Z_HOOK) < 0.1 ? 0.6 + 0.4 * Math.sin(t * 6) : 0, z > Z_HOOK && z < Z_HOOK + 9 * k ? 0.25 : 0);
  }
  if (i === 4) {
    const zf = -tl.front5(t), u = tl.u(4, t);
    if (u < 0.25) return 0;
    const ahead = Math.exp(-(((zf - 12 - z) / 9) ** 2)), under = x === 0 && z < zf + 0.5 && z > zf - LEN;
    return Math.max(ahead, z > zf ? 0.35 : 0, under && Math.abs(z - Z_END) < 6 ? (Math.sin(t * 22) > 0 ? 1 : 0.2) : 0);
  }
  return 0;
};

const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = shot.stage ? 0.05 : 0.08; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.shadow;
  const u5 = tl.u(4, t);
  return (
    <>
      {shot.stage ? <color attach="background" args={['#0c1016']} /> : <Sky />}
      <fog attach="fog" args={[shot.stage ? '#0c1016' : '#d4e2ec', shot.stage ? 40 : 150, shot.stage ? 160 : 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', shot.stage ? 0.7 : 1.0]} />
      <ambientLight intensity={shot.stage ? 0.6 : 0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - 30 * (shot.stage ? 0.3 : 2), shot.stage ? 25 : 70, f[2] + (shot.stage ? 14 : 45)]} target-position={f} intensity={shot.stage ? 2.4 : 3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? (
        <>
          <pointLight position={[STAGE[0] + 8, 6, STAGE[2] + 10]} intensity={60} distance={40} color="#bcd6ff" />
          <Stage t={t} tl={tl} i={shot.i} />
        </>
      ) : (
        <DuniaKereta frame={frame} t={t} palangAt={tl.palang} kereta={tl.ada(t)} views={views}>
          {tl.ada(t).map((k, i) => {
            const fr = k.front(t);
            return fr > -720 && fr - k.len < 720 && <Train key={i} path={k.jalur === 1 ? path1 : path2} front={fr} frame={frame} cars={CARS} />;
          })}
          <Field lit={litOf(tl, t, shot.i)} />
          {/* the ending: the gauge across track 1, the sleeper spacing */}
          {shot.i === 4 && u5 < 0.5 && (
            <group>
              <mesh position={[0, TOP + 0.13, Z_GAUGE]}><boxGeometry args={[G - 0.072, 0.025, 0.025]} /><meshBasicMaterial color="#38f0ff" toneMapped={false} transparent opacity={ramp(u5, 0.03, 0.06)} /></mesh>
              {[1, -1].map((s) => <mesh key={s} position={[s * (G / 2 - 0.036), TOP + 0.13, Z_GAUGE]}><boxGeometry args={[0.02, 0.12, 0.06]} /><meshBasicMaterial color="#38f0ff" toneMapped={false} /></mesh>)}
              {u5 > 0.08 && <Label text="1.067 mm" p={[0, TOP + 0.7, Z_GAUGE]} h={0.42} c="#38f0ff" />}
              {u5 > 0.15 && [0, 1].map((n) => <mesh key={n} position={[-0.45, TOP + 0.04, Z_GAUGE - 3.25 + n * 0.65]}><boxGeometry args={[0.4, 0.035, 0.04]} /><meshBasicMaterial color="#ffd23a" toneMapped={false} /></mesh>)}
              {u5 > 0.15 && <mesh position={[-0.3, TOP + 0.04, Z_GAUGE - 3.25 + 0.325]}><boxGeometry args={[0.04, 0.035, 0.65]} /><meshBasicMaterial color="#ffd23a" toneMapped={false} /></mesh>}
              {u5 > 0.15 && <Label text="±60 cm" p={[-0.3, TOP + 0.42, Z_GAUGE - 2.9]} h={0.3} c="#ffd23a" />}
            </group>
          )}
        </DuniaKereta>
      )}
    </>
  );
};

// ------------------------------------------------------------------ the overlay: one key word per beat (max three words)
const KATA = (tl: TL, t: number): {text: string; c: string; at: number} | null => {
  const k = tl.key;
  if (t < tl.from(1)) return t >= k(0) ? {text: 'TIDAK DIPAKU', c: '#ffffff', at: k(0)} : null;
  if (t < tl.from(2)) return t >= tl.hits[0][2] ? {text: 'DIPUKUL MASUK', c: '#ffb040', at: tl.hits[0][2]} : null;
  if (t < tl.from(3)) return tl.u(2, t) > 0.66 ? {text: 'EMPAT KLIP', c: '#7fd0ff', at: tl.from(2) + 0.66 * (tl.end(2) - tl.from(2))}
    : t >= k(2) ? {text: 'DIBENGKOKKAN', c: '#ffb040', at: k(2)} : null;
  if (t < tl.from(4)) {
    const u = tl.u(3, t), d = tl.end(3) - tl.from(3);
    return u > 0.8 && t >= k(3) ? {text: 'MENJEPIT LAGI', c: '#3dff7a', at: Math.max(k(3), tl.from(3) + 0.8 * d)}
      : u > 0.62 && u < 0.76 ? {text: 'PAKU GOYAH', c: '#ff5a4a', at: tl.from(3) + 0.62 * d}
        : t >= k(3) && (u < 0.46 || u >= 0.76) ? {text: 'MELENTUR', c: '#ffd23a', at: Math.max(k(3), u >= 0.76 ? tl.from(3) + 0.76 * d : 0)} : null;
  }
  return tl.u(4, t) > 0.8 ? {text: 'LIHAT KE BAWAH', c: '#3dff7a', at: tl.from(4) + 0.8 * tl.D5} : t >= k(4) ? {text: 'RIBUAN KLIP', c: '#3dff7a', at: k(4)} : null;
};
const Overlay: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const kata = KATA(tl, t);
  if (!kata) return null;
  const pop = 1 + 0.18 * (1 - Math.min((t - kata.at) / 0.25, 1));
  return (
    <AbsoluteFill style={{pointerEvents: 'none', fontFamily: 'sans-serif'}}>
      <div style={{position: 'absolute', top: 250, width: '100%', textAlign: 'center', fontWeight: 900, fontSize: 100 * pop, color: kata.c,
        textShadow: '0 0 24px rgba(0,0,0,0.6), 0 6px 0 rgba(0,0,0,0.55)', letterSpacing: 2}}>{kata.text}</div>
    </AbsoluteFill>
  );
};

export const KlipPenambatRel: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const t = frame / fps, sfx = (s: number) => Math.max(0, Math.round(s * fps));
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} />
      </ThreeCanvas>
      <Overlay t={t} tl={tl} />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.5} /></Sequence>
      <Sequence from={sfx(0.9)}><Audio src={staticFile('sfx/kereta.wav')} volume={0.3} /></Sequence>
      {/* key words: no nail (a deep drop), the blows (metal on each), bent (boing), the spike fails (wrong) and the clip
          grips again (correct), the clips light up the line (sparkle); a quiet whoosh on each shot change */}
      <Sequence from={sfx(tl.key(0) - 0.05)}><Audio src={staticFile('sfx/sub-drop.wav')} volume={0.35} /></Sequence>
      {tl.hits.flat().map((h, i) => <Sequence key={i} from={sfx(h - 0.03)}><Audio src={staticFile('sfx/metal.wav')} volume={i < 3 ? 0.4 : 0.2} /></Sequence>)}
      <Sequence from={sfx(tl.key(2) - 0.05)}><Audio src={staticFile('sfx/boing.wav')} volume={0.35} /></Sequence>
      <Sequence from={sfx(tl.from(3) + 0.62 * (tl.end(3) - tl.from(3)))}><Audio src={staticFile('sfx/wrong.wav')} volume={0.25} /></Sequence>
      <Sequence from={sfx(tl.key(3) - 0.05)}><Audio src={staticFile('sfx/correct.wav')} volume={0.3} /></Sequence>
      <Sequence from={sfx(tl.key(4) - 0.05)}><Audio src={staticFile('sfx/sparkle.wav')} volume={0.35} /></Sequence>
      {[1, 2, 3, 4].map((i) => <Sequence key={i} from={sfx(tl.from(i))}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.15} /></Sequence>)}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
