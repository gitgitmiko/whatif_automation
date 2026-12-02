import {useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {PersonReal} from '../kit3d/personReal';
import {PROPS} from '../kit3d/props';
import {SoftCaptions} from '../scene3d';
import contoh from './wesel-naskah.json';
import {Coach, Lead, RAIL_Y, SPEC, WHEEL_R} from '../worlds/rel/trains';

// Prototype of the "how it works" format: a railway switch (wesel). A train comes up the line, a pointsman hauls the
// lever, the blades swing across (glowing green), the train's wheels are steered onto the curve, a drone watches the
// whole train take the branch. Four held shots of 3.5-5 s, no text: the mechanism has to read on its own.
// Coordinates: the line runs along z, trains travel towards -z and the branch leaves to +x. s is the distance along
// a road, 0 at the toe of the points.

const G = 1.5;            // rail centre to rail centre (m)
const R = 40;             // radius of the branch curve
const ALPHA = 0.31;       // the branch's final angle (~18 deg, steeper than real so it reads on a phone)
const SA = R * ALPHA;     // where the curve ends and the branch runs straight
const Z0 = 4;             // z of the toe
const BLADE = 5;          // blade length, toe to heel
const GAP = 0.3;          // an open blade's stand-off at the toe (about twice real)
const TOP = 0.36;         // rail foot height (top of sleepers)
const S0 = -260, S1 = 110; // the stretch of road that is drawn

// The script comes in as props (shorts/mekanisme.py writes it from the Gemini take): five lines, one per beat (hook,
// lever, blades, flanges, payoff), each with its start and the moment its key word is spoken (kunci, seconds), which
// is when that beat's motion happens. rintangan: what is stalled on the straight road in the hook.
export type Naskah = {voice: string; length: number; rintangan?: string;
  lines: {text: string; at: number; kunci?: number; words: {w: string; s: number}[]}[]};
export const WESEL_DEFAULT = contoh as Naskah;

// ------------------------------------------------------------------ geometry of the two roads
type P = {x: number; z: number; yaw: number};
const along = (curved: boolean, s: number): P => {
  if (!curved || s <= 0) return {x: 0, z: Z0 - s, yaw: 0};
  if (s <= SA) { const f = s / R; return {x: R * (1 - Math.cos(f)), z: Z0 - R * Math.sin(f), yaw: f}; }
  const e = along(true, SA), d = s - SA;
  return {x: e.x + d * Math.sin(ALPHA), z: e.z - d * Math.cos(ALPHA), yaw: ALPHA};
};
// a point off a road's centre line: + to the right (towards the branch side)
const off = (p: P, o: number): [number, number] => [p.x + o * Math.cos(p.yaw), p.z + o * Math.sin(p.yaw)];
// where the straight road's right rail meets the branch's left rail: the frog
const FROG = (() => { let s = 0; while (off(along(true, s), -G / 2)[0] < G / 2) s += 0.05; return s; })();

// ------------------------------------------------------------------ timeline (seconds), from the script's beats
const SPEED = 8;                                       // ~30 km/h, the usual limit over a branch
const TRUCK_S = 40;                                    // the stalled obstacle straddles the straight road this far past the toe
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const LEVER_AT = key(1) - 0.4, BLADES_AT = key(2) - 0.15, BLADES_FOR = 1.6;
  const AT_TOE = key(3) - 0.45;                        // the front wheels reach the blades as the flange's word is said
  return {at, LEVER_AT, BLADES_AT, BLADES_FOR, length: n.length,
    lever: (t: number) => ramp(t, LEVER_AT, 1.4),
    setting: (t: number) => ramp(t, BLADES_AT, BLADES_FOR),   // 0 straight, 1 branch
    moving: (t: number) => t > BLADES_AT && t < BLADES_AT + BLADES_FOR,
    nose: (t: number) => SPEED * (t - AT_TOE)};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ deterministic textures
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};
const stones = (g: CanvasRenderingContext2D, n: number, base: string, lo: number, hi: number) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++) {
    const x = rand(i) * 512, y = rand(i + 7e3) * 512, r = 4 + rand(i + 9e3) * 8, v = lo + rand(i + 4e3) * (hi - lo);
    g.fillStyle = 'rgba(0,0,0,0.45)';
    g.beginPath(); g.ellipse(x + 2, y + 2.5, r, r * 0.75, rand(i + 5e3) * 3, 0, 7); g.fill();
    g.fillStyle = `rgb(${v},${v - 3},${v - 9})`;
    g.beginPath(); g.ellipse(x, y, r, r * (0.6 + rand(i + 2e3) * 0.4), rand(i + 5e3) * 3, 0, 7); g.fill();
    g.fillStyle = `rgba(255,255,255,${0.08 + rand(i + 1e3) * 0.12})`;
    g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.4, r * 0.25, 0, 0, 7); g.fill();
  }
};
const makeTextures = () => {
  const ballast = canvasTex(512, 512, (g) => stones(g, 3200, '#3e3b37', 90, 190));
  ballast.repeat.set(0.45, 0.45);
  const grass = canvasTex(512, 512, (g) => {
    g.fillStyle = '#4c6a2e'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(${55 + rand(i) * 60},${85 + rand(i + 1) * 70},${25 + rand(i + 2) * 25},0.8)`;
      g.save(); g.translate(rand(i + 3) * 512, rand(i + 4) * 512); g.rotate(rand(i + 5) * 0.8 - 0.4); g.fillRect(0, 0, 1.6, 5 + rand(i + 6) * 5); g.restore();
    }
    for (let i = 0; i < 40; i++) {  // dry patches
      g.fillStyle = 'rgba(140,130,70,0.12)';
      g.beginPath(); g.arc(rand(i + 50) * 512, rand(i + 60) * 512, 20 + rand(i + 70) * 40, 0, 7); g.fill();
    }
  });
  grass.repeat.set(60, 60);
  const wood = canvasTex(512, 64, (g) => {
    g.fillStyle = '#5e4128'; g.fillRect(0, 0, 512, 64);
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(${25 + rand(i) * 40},${15 + rand(i) * 25},8,0.55)`;
      g.lineWidth = 0.8 + rand(i + 3) * 2.2;
      const y = rand(i + 1) * 64;
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(160, y + rand(i + 2) * 8 - 4, 340, y - 4, 512, y + rand(i + 4) * 6); g.stroke();
    }
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(20,12,6,0.6)'; g.fillRect(rand(i + 30) * 500, rand(i + 40) * 60, 3 + rand(i) * 30, 1.5); }
  });
  return {ballast, grass, wood};
};

// ------------------------------------------------------------------ rails
const railMats = (glow: number) => ({
  side: <meshStandardMaterial color={glow ? '#1fd38a' : '#6e5242'} emissive={glow ? '#0f9a60' : '#000'} emissiveIntensity={glow} metalness={0.5} roughness={0.7} />,
  head: <meshStandardMaterial color={glow ? '#8dffd0' : '#d9dde2'} emissive={glow ? '#30ffa0' : '#000'} emissiveIntensity={glow} metalness={0.95} roughness={0.18} />,
});

// sample points of a road between s1 and s2: dense on the curve, a single span where the road is straight
const samples = (curved: boolean, s1: number, s2: number, step: number) => {
  const out = [s1];
  // a fine step (< 0.5, the blades whose offset changes) samples everywhere; otherwise only the curved stretch
  for (let s = s1 + step; s < s2; s += step) if (step < 0.5 || (curved && s > 0 && s < SA + step)) out.push(s);
  out.push(s2);
  return out;
};

// one rail along a road at lateral offset o(s); glow paints it as a moving part
const Rail: React.FC<{curved: boolean; o: (s: number) => number; s1: number; s2: number; glow?: number; step?: number}> =
  ({curved, o, s1, s2, glow = 0, step = 0.6}) => {
    const pts = samples(curved, s1, s2, step).map((s) => off(along(curved, s), o(s)));
    const m = railMats(glow);
    return (
      <>
        {pts.slice(1).map((b, i) => {
          const a = pts[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          return (
            <group key={i} position={[(a[0] + b[0]) / 2, TOP, (a[1] + b[1]) / 2]} rotation={[0, Math.atan2(b[0] - a[0], b[1] - a[1]), 0]}>
              <mesh castShadow receiveShadow position={[0, 0.012, 0]}><boxGeometry args={[0.15, 0.024, len + 0.01]} />{m.side}</mesh>
              <mesh castShadow position={[0, 0.07, 0]}><boxGeometry args={[0.03, 0.1, len + 0.01]} />{m.side}</mesh>
              <mesh castShadow position={[0, 0.13, 0]}><boxGeometry args={[0.072, 0.03, len + 0.01]} />{m.side}</mesh>
              <mesh position={[0, 0.146, 0]}><boxGeometry args={[0.06, 0.004, len + 0.01]} />{m.head}</mesh>
            </group>
          );
        })}
      </>
    );
  };

// ------------------------------------------------------------------ the bed: ballast shoulders, sleepers, fastenings
const bedShape = (curved: boolean, s1: number, s2: number, w: number) => {
  const sh = new THREE.Shape(), ss: number[] = [];
  for (let s = s1; s < s2; s += 2) ss.push(s);
  ss.push(s2);
  const l = ss.map((s) => off(along(curved, s), -w)), r = ss.map((s) => off(along(curved, s), w)).reverse();
  [...l, ...r].forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
  return new THREE.ExtrudeGeometry(sh, {depth: 0.1, bevelEnabled: false});
};

type Inst = {p: V3; s: V3; ry: number};
const sleeperLayout = () => {
  const sleepers: Inst[] = [], clips: Inst[] = [];
  const put = (curved: boolean, s: number, left: number, right: number) => {
    const p = along(curved, s), [x, z] = off(p, (left + right) / 2);
    sleepers.push({p: [x, TOP - 0.08, z], s: [right - left, 1, 1], ry: -p.yaw});
    for (const o of [-G / 2, G / 2]) {
      const [cx, cz] = off(p, o);
      clips.push({p: [cx, TOP + 0.01, cz], s: [1, 1, 1], ry: -p.yaw});
    }
  };
  for (let s = S0; s < FROG + 4; s += 0.62) {
    // inside the switch the sleepers lengthen to carry both roads
    const spread = s > 0 ? off(along(true, s), G / 2)[0] - G / 2 : 0;
    put(false, s, -1.3, 1.3 + spread);
  }
  for (let s = FROG + 4; s < S1; s += 0.62) { put(false, s, -1.3, 1.3); put(true, s, -1.3, 1.3); }
  return {sleepers, clips};
};

// ------------------------------------------------------------------ scenery: grass, trees, sky reflections
const treeLayout = () => {
  const out: {p: V3; s: V3}[] = [];
  const clear = (x: number, z: number) => {
    if (Math.abs(x) < 14) return false;
    const e = along(true, SA), dx = x - e.x, dz = z - e.z;
    return z > Z0 || Math.abs(dx * Math.cos(ALPHA) + dz * Math.sin(ALPHA)) > 14;
  };
  for (let i = 0; out.length < 220 && i < 3000; i++) {
    const x = -160 + rand(i + 11) * 320, z = -220 + rand(i + 23) * 420, h = 6 + rand(i + 37) * 9;
    if (clear(x, z) && Math.hypot(x, z) > 22) out.push({p: [x, h * 0.62, z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  return out;
};

// a sky dome fading from deep blue overhead to a hazy horizon (the fog's colour)
const Sky: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(1000, 32, 16), pos = g.attributes.position, col: number[] = [];
    const top = new THREE.Color('#5d93cf'), hor = new THREE.Color('#d4e2ec'), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { c.copy(hor).lerp(top, Math.pow(Math.max(pos.getY(i) / 1000, 0), 0.6)); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, []);
  return <mesh geometry={geo}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} /></mesh>;
};

// trees as a few overlapping crowns in three greens on a trunk, so the tree line is not one repeated blob
const Trees: React.FC = () => {
  const t = useMemo(treeLayout, []);
  const crowns = useMemo(() => [0, 1, 2].map((k) => t.filter((_, i) => i % 3 === k).flatMap((x, i) => [0, 1, 2].map((j) => ({
    p: [x.p[0] + (rand(i * 7 + j) - 0.5) * x.s[0] * 1.2, x.p[1] + (j - 1) * x.s[1] * 0.35 + rand(i + j * 5) * 0.8, x.p[2] + (rand(i * 3 + j + 9) - 0.5) * x.s[0] * 1.2] as V3,
    s: x.s.map((v) => v * (0.6 + rand(i + j * 11) * 0.35)) as V3, ry: rand(i + j) * 6})))), [t]);
  const trunks = useMemo(() => t.map((x) => ({p: [x.p[0], x.p[1] * 0.4, x.p[2]] as V3, s: [1, x.p[1] * 0.8, 1] as V3})), [t]);
  return (
    <>
      <Many at={trunks} shadow><cylinderGeometry args={[0.18, 0.28, 1, 6]} /><meshStandardMaterial color="#4a3a2a" roughness={1} /></Many>
      {['#355626', '#466b2c', '#2c4a22'].map((c, k) => (
        <Many key={c} at={crowns[k]} shadow><icosahedronGeometry args={[1, 2]} /><meshStandardMaterial color={c} roughness={0.95} flatShading /></Many>
      ))}
    </>
  );
};

const Environment: React.FC = () => {
  const {gl, scene} = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.55;
    return () => { env.dispose(); pm.dispose(); };
  }, [gl, scene]);
  return null;
};

// ------------------------------------------------------------------ the train: each unit sits on its two bogies
const TRAIN = SPEC.jarak_jauh;
// x-ray (the top-down shot): the bodies turn to glass so the bogies show, wheel flanges in red
const Bogie: React.FC<{p: P; spin: number}> = ({p, spin}) => (
  <group position={[p.x, TOP + 0.146 + 0.46, p.z]} rotation={[0, -p.yaw, 0]}>
    {[-1.0, 1.0].map((x) => <mesh key={x} position={[x, 0.05, 0]} castShadow><boxGeometry args={[0.12, 0.22, 3.0]} /><meshStandardMaterial color="#2a2c30" metalness={0.5} roughness={0.5} /></mesh>)}
    {[-1.1, 1.1].map((dz) => (
      <group key={dz} position={[0, 0, dz]} rotation={[-spin, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.08, 0.08, G + 0.4, 12]} /><meshStandardMaterial color="#5d6168" metalness={0.6} roughness={0.4} /></mesh>
        {[-G / 2, G / 2].map((wx) => (
          <group key={wx} position={[wx, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.46, 0.46, 0.13, 28]} /><meshStandardMaterial color="#a3a8ae" metalness={0.8} roughness={0.3} /></mesh>
            <mesh position={[-Math.sign(wx) * 0.085, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.53, 0.53, 0.035, 28]} /><meshStandardMaterial color="#e01e2b" emissive="#7a0a10" emissiveIntensity={0.6} roughness={0.4} /></mesh>
          </group>
        ))}
      </group>
    ))}
  </group>
);

const Train: React.FC<{front: number; frame: number; xray?: boolean; curved?: boolean}> = ({front, frame, xray, curved = true}) => {
  const units = [{L: TRAIN.loco!.len, lead: true}, ...Array.from({length: TRAIN.cars}, () => ({L: TRAIN.carL, lead: false}))];
  let s = front;
  return (
    <>
      {units.map((u, i) => {
        const f = s;
        s -= u.L + 0.8;
        // past the toe the points are set for the branch, so every bogie follows the branch road
        const a = along(curved, f - 3.2), b = along(curved, f - u.L + 3.2);
        const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, yaw = Math.atan2(a.x - b.x, b.z - a.z);
        if (xray) return (
          <group key={i}>
            <Bogie p={a} spin={f / WHEEL_R} /><Bogie p={b} spin={f / WHEEL_R} />
            <mesh position={[cx, 2.9, cz]} rotation={[0, -yaw, 0]}><boxGeometry args={[3.0, 3.4, u.L]} />
              <meshStandardMaterial color={u.lead ? TRAIN.loco!.body : TRAIN.body} transparent opacity={0.07} depthWrite={false} /></mesh>
          </group>
        );
        return (
          <group key={i} position={[cx, TOP + 0.146 - RAIL_Y, cz]} rotation={[0, Math.PI / 2 - yaw, 0]}>
            {u.lead ? <Lead s={TRAIN} front={u.L / 2} spin={f / WHEEL_R} lit={false} frame={frame} roll={0} />
              : <Coach s={TRAIN} x={0} spin={f / WHEEL_R} lit={false} pan={false} frame={frame} roll={0} />}
          </group>
        );
      })}
    </>
  );
};

// ------------------------------------------------------------------ the stalled truck, hazard lights blinking
const Truck: React.FC<{frame: number; jenis?: string}> = ({frame, jenis = 'truk'}) => {
  const on = Math.floor(frame / 12) % 2 === 0, Body = PROPS[jenis] ?? PROPS.truk;
  return (
    <group position={[0.6, TOP + 0.1, Z0 - TRUCK_S]} rotation={[0, Math.PI + 0.25, 0]}>
      <Body frame={frame} />
      {[[3.32, 1.0], [3.32, -1.0], [-3.2, 1.0], [-3.2, -1.0]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 0.9, z]}><boxGeometry args={[0.06, 0.16, 0.22]} />
          <meshStandardMaterial color="#5a3000" emissive="#ff9a00" emissiveIntensity={on ? 6 : 0.1} /></mesh>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ the ground lever and its rod
const LX = -G / 2 - 2.2, LZ = Z0 - 0.4;
const LeverStand: React.FC<{u: number; set: number; glow: number; left: (s: number) => number; woodTex: THREE.Texture}> = ({u, set, glow, left, woodTex}) => {
  // leaning towards the track, hauled over towards the pointsman; pivot, length and swing fitted to the 'menarik' pose's hands
  const a = -0.4 + 0.65 * u;
  const crank = LX + 0.35 - GAP * set, blade = off(along(true, 0.3), left(0.3))[0];
  return (
    <group>
      {/* cast-iron stand on a timber, a quadrant the lever runs in, the lever with its handle and counterweight */}
      <mesh position={[LX, 0.06, LZ]} castShadow receiveShadow><boxGeometry args={[1.0, 0.12, 0.3]} /><meshStandardMaterial map={woodTex} roughness={0.9} /></mesh>
      <mesh position={[LX, 0.15, LZ]} castShadow><boxGeometry args={[0.36, 0.14, 0.2]} /><meshStandardMaterial color="#33402f" metalness={0.5} roughness={0.6} /></mesh>
      <mesh position={[LX, 0.14, LZ]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.3, 0.022, 6, 24, Math.PI]} /><meshStandardMaterial color="#33402f" metalness={0.5} roughness={0.6} /></mesh>
      <group position={[LX, 0.14, LZ]} rotation={[0, 0, a]}>
        <mesh position={[0, 0.52, 0]} castShadow><boxGeometry args={[0.045, 1.04, 0.04]} /><meshStandardMaterial color="#e9e9e4" metalness={0.3} roughness={0.5} /></mesh>
        <mesh position={[0, 1.04, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.03, 0.03, 0.22, 10]} /><meshStandardMaterial color="#1b1b1b" roughness={0.6} /></mesh>
        <mesh position={[0, -0.1, 0]} castShadow><boxGeometry args={[0.18, 0.2, 0.14]} /><meshStandardMaterial color="#c1121f" metalness={0.3} roughness={0.5} /></mesh>
      </group>
      {/* the rod to the blades: rigid, it slides as the lever goes over */}
      <mesh position={[(crank + blade) / 2, TOP + 0.03, Z0 - 0.3]} castShadow>
        <boxGeometry args={[blade - crank, 0.04, 0.05]} />
        <meshStandardMaterial color={glow > 1 ? '#1fd38a' : '#3a3d41'} emissive={glow > 1 ? '#0f9a60' : '#000'} emissiveIntensity={glow} metalness={0.7} roughness={0.4} />
      </mesh>
    </group>
  );
};

// ------------------------------------------------------------------ cameras: four held shots
// nose: the hook's own train, bearing down the straight road on the truck (a flash-forward: the rest of the video rewinds)
type Shot = {cam: V3; at: V3; fov: number; shadow: number; up?: V3; xray?: boolean; nose?: (t: number) => number};
const shotsOf = (tl: TL): {from: number; look: (u: number) => Shot}[] => [
  // the hook: behind the truck stalled across the rails, a long lens down the line at the train coming
  // the hook: above and behind the stalled truck, the train rushing straight at it, horn blaring, the camera pushing in
  {from: 0, look: (u) => ({cam: [-0.8, 7.5 - 0.8 * u, Z0 - TRUCK_S - 9 + 2.5 * u], at: [0.3, 0.4, Z0 - 6], fov: 44 - 4 * u, shadow: 50,
    nose: (t) => -40 + 14 * t})},
  // the pointsman at the lever
  {from: tl.at(1) - 0.1, look: (u) => ({cam: [LX + 1.3 - 0.2 * u, 1.45, LZ + 3.3 - 0.3 * u], at: [LX - 0.35, 0.95, LZ], fov: 40, shadow: 8})},
  // straight down on the points: the blades finish their swing, then the wheels are steered onto the branch
  {from: tl.at(2) - 0.1, look: () => ({cam: [0.9, 13, Z0 + 2.4], at: [0.9, 0, Z0 - 3.2], fov: 40, shadow: 14, up: [0, 0, -1]})},
  // the same view with the train's bodies turned to glass: the flanges being steered
  {from: tl.at(3) - 0.1, look: () => ({cam: [0.9, 13, Z0 + 2.4], at: [0.9, 0, Z0 - 3.2], fov: 40, shadow: 14, up: [0, 0, -1], xray: true})},
  // drone: the whole train taking the branch, past the truck
  {from: tl.at(4) - 0.1, look: (u) => ({cam: [-30 + 6 * u, 30, Z0 + 4], at: [3, 0, Z0 - 28], fov: 46, shadow: 90})},
];
const shotAt = (tl: TL, t: number) => {
  const SHOTS = shotsOf(tl);
  let i = 0;
  while (i + 1 < SHOTS.length && t >= SHOTS[i + 1].from) i++;
  const end = SHOTS[i + 1]?.from ?? tl.length;
  return SHOTS[i].look((t - SHOTS[i].from) / (end - SHOTS[i].from));
};

// ------------------------------------------------------------------ the scene
const Scene: React.FC<{frame: number; t: number; tl: TL; rintangan?: string}> = ({frame, t, tl, rintangan}) => {
  const tex = useMemo(makeTextures, []);
  // the bed's top, then a wider, lower shoulder: two flat steps read as a sloped bank without stretching the stones
  const beds = useMemo(() => [bedShape(false, S0, S1, G / 2 + 1.0), bedShape(true, 0, S1, G / 2 + 1.0),
    bedShape(false, S0, S1, G / 2 + 2.0), bedShape(true, 0, S1, G / 2 + 2.0)], []);
  const lay = useMemo(sleeperLayout, []);
  const shot = shotAt(tl, t);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.up.set(...(shot.up ?? [0, 1, 0]));
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.1; cam.far = 1500;
  cam.updateProjectionMatrix();

  const set = tl.setting(t), pulse = tl.moving(t) ? 1.5 + Math.sin(frame * 0.9) * 0.5 : 0.45;
  const swing = (s: number) => 1 - Math.min(Math.max(s / BLADE, 0), 1);
  // the left blade belongs to the branch and closes on the left stock rail; the right one belongs to the straight road
  const left = (s: number) => -G / 2 + 0.09 + GAP * (1 - set) * swing(s);
  const right = (s: number) => G / 2 - 0.09 - GAP * set * swing(s);
  const S = shot.shadow, focus = shot.at;

  return (
    <>
      <Environment />
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 80, 520]} />
      <hemisphereLight args={['#cfe2ff', '#4f4636', 0.6]} />
      <directionalLight position={[focus[0] - 40, 38, focus[2] + 28]} target-position={focus} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={200} shadow-bias={-0.0002} shadow-normalBias={0.02} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow><planeGeometry args={[1200, 1200]} /><meshStandardMaterial map={tex.grass} roughness={1} /></mesh>
      <Trees />
      {beds.map((g, i) => (
        <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i < 2 ? 0.1 + i * 0.004 : -0.02 + i * 0.002, 0]} receiveShadow>
          <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={1} />
        </mesh>
      ))}
      <Many at={lay.sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.9} /></Many>
      <Many at={lay.clips}><boxGeometry args={[0.34, 0.03, 0.2]} /><meshStandardMaterial color="#2a2b2d" metalness={0.6} roughness={0.6} /></Many>
      {/* stock rails: the left runs straight through, the right bends onto the branch */}
      <Rail curved={false} o={() => -G / 2} s1={S0} s2={S1} />
      <Rail curved={false} o={() => G / 2} s1={S0} s2={0} />
      <Rail curved o={() => G / 2} s1={0} s2={S1} />
      {/* behind the heels each road's inner rail runs on to the frog, leaves a flangeway gap, and carries on */}
      <Rail curved={false} o={() => G / 2} s1={BLADE} s2={FROG - 0.15} />
      <Rail curved o={() => -G / 2} s1={BLADE} s2={FROG - 0.15} />
      <Rail curved={false} o={() => G / 2} s1={FROG + 0.7} s2={S1} />
      <Rail curved o={() => -G / 2} s1={FROG + 0.7} s2={S1} />
      {/* check rails opposite the frog hold the far wheel's flange */}
      <Rail curved={false} o={() => -G / 2 + 0.11} s1={FROG - 1.8} s2={FROG + 2.2} />
      <Rail curved o={() => G / 2 - 0.11} s1={FROG - 1.8} s2={FROG + 2.2} />
      {/* the moving part: two blades on tie bars */}
      <Rail curved o={left} s1={0} s2={BLADE} glow={pulse} step={0.35} />
      <Rail curved={false} o={right} s1={0} s2={BLADE} glow={pulse} step={0.35} />
      {[0.3, 1.8].map((s) => {
        const l = off(along(true, s), left(s))[0], r = right(s);
        return <mesh key={s} position={[(l + r) / 2, TOP + 0.02, Z0 - s]} castShadow><boxGeometry args={[r - l, 0.04, 0.07]} /><meshStandardMaterial color="#2c2e31" metalness={0.6} roughness={0.5} /></mesh>;
      })}
      <LeverStand u={tl.lever(t)} set={set} glow={pulse} left={left} woodTex={tex.wood} />
      <PersonReal pose="menarik" u={tl.lever(t)} frame={frame} position={[LX - 0.38 - 0.3 * tl.lever(t), 0, LZ]} rotationY={Math.PI / 2} />
      <Train front={shot.nose ? shot.nose(t) : tl.nose(t)} frame={frame} xray={shot.xray} curved={!shot.nose} />
      <Truck frame={frame} jenis={rintangan} />
    </>
  );
};

// captions line by line (a group never spans two lines), gone half a second after the line's last word
// (and never past the next line's start, so two lines' captions are never on screen together)
const captionLines = (naskah: Naskah) => naskah.lines.map((l, i) => {
  const from = Math.round(l.at * 30), next = naskah.lines[i + 1] ? Math.round(naskah.lines[i + 1].at * 30) : Math.round(naskah.length * 30);
  const words = l.words.map((w) => ({w: w.w.replace(/\.\.\.$/, ''), s: Math.round(w.s * 30) - from, e: Math.round(w.s * 30) - from + 8}));
  return {from, frames: Math.min(words[words.length - 1].s + 25, next - from), words};
});

export const Wesel: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const {LEVER_AT, BLADES_AT, BLADES_FOR} = tl;
  const {width, height, fps} = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} rintangan={naskah.rintangan} />
      </ThreeCanvas>
      <Audio src={staticFile(naskah.voice)} />
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.55} /></Sequence>
      {/* the lever going over, the blades sliding, the lock */}
      <Sequence from={Math.round(LEVER_AT * fps)}><Audio src={staticFile('sfx/metal.wav')} volume={0.25} /></Sequence>
      <Sequence from={Math.round(BLADES_AT * fps)} durationInFrames={Math.round(BLADES_FOR * fps)}><Audio src={staticFile('sfx/machine.wav')} volume={0.18} /></Sequence>
      <Sequence from={Math.round((BLADES_AT + BLADES_FOR) * fps)}><Audio src={staticFile('sfx/slam.wav')} volume={0.3} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
