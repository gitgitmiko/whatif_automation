import {useLayoutEffect, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {Many, V3, rand} from '../kit3d/core';
import {PROPS} from '../kit3d/props';
import {Coach, Lead, RAIL_Y, SPEC, WHEEL_R} from '../worlds/rel/trains';

// Shared pieces of the mechanism worlds (src/mekanisme): procedural textures, rails, ballast bed, sky, trees, light, a
// train whose every unit sits on its two bogies. Roads are paths: s (metres along the road) -> position and heading.

export const G = 1.5;            // rail centre to rail centre (m)
export const TOP = 0.36;         // rail foot height (top of sleepers)
export type P = {x: number; z: number; yaw: number};
export type Path = (s: number) => P;
// a point off a road's centre line: + to the right
export const off = (p: P, o: number): [number, number] => [p.x + o * Math.cos(p.yaw), p.z + o * Math.sin(p.yaw)];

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
export const makeTextures = () => {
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
export const railMats = (glow: number) => ({
  side: <meshStandardMaterial color={glow ? '#1fd38a' : '#6e5242'} emissive={glow ? '#0f9a60' : '#000'} emissiveIntensity={glow} metalness={0.5} roughness={0.7} />,
  head: <meshStandardMaterial color={glow ? '#8dffd0' : '#d9dde2'} emissive={glow ? '#30ffa0' : '#000'} emissiveIntensity={glow} metalness={0.95} roughness={0.18} />,
});

// sample points of a road between s1 and s2: every step where dense(s) (a curve), a single span where it is straight
const samples = (dense: (s: number) => boolean, s1: number, s2: number, step: number) => {
  const out = [s1];
  // a fine step (< 0.5, a blade whose offset changes) samples everywhere
  for (let s = s1 + step; s < s2; s += step) if (step < 0.5 || dense(s)) out.push(s);
  out.push(s2);
  return out;
};

// one rail along a road at lateral offset o(s); glow paints it as a moving part
export const Rail: React.FC<{path: Path; dense?: (s: number) => boolean; o: (s: number) => number; s1: number; s2: number; glow?: number; step?: number}> =
  ({path, dense = () => false, o, s1, s2, glow = 0, step = 0.6}) => {
    const pts = samples(dense, s1, s2, step).map((s) => off(path(s), o(s)));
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

// a rod between two points
export const Rod: React.FC<{a: V3; b: V3; r: number; c: string; glow?: number}> = ({a, b, r, c, glow = 0}) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q} castShadow>
      <cylinderGeometry args={[r, r, len, 10]} />
      <meshStandardMaterial color={glow > 0.5 ? '#9be9ff' : c} emissive="#2fd2ff" emissiveIntensity={glow * 2.2} metalness={0.55} roughness={0.35} />
    </mesh>
  );
};
// ------------------------------------------------------------------ keeping every shot's view clear
// A shot's sight line runs from its camera to what it looks at. Scenery standing in front of the subject, inside the
// lens's cone and taller than the line at that point, would block the picture (a tree filling the screen), so it goes.
// Anything behind the subject, behind the camera or under a drone's line stays.
export type View = {cam: V3; at: V3};
export const viewsOf = (look: (t: number) => View & {stage?: boolean}, length: number): View[] =>
  Array.from({length: Math.ceil(length * 4) + 1}, (_, i) => look(i / 4))
    .filter((v) => !v.stage && Math.abs(v.cam[0]) < 1500)
    .map((v) => ({cam: v.cam, at: v.at}));
export const clearOf = <T extends {p: V3; s?: V3 | number}>(items: T[], views: View[] = []) => items.filter((it) => {
  const size = typeof it.s === 'number' ? [it.s, it.s, it.s] : it.s ?? [3, 6, 3];
  return views.every(({cam: c, at: a}) => {
    const dx = a[0] - c[0], dz = a[2] - c[2], L = Math.hypot(dx, dz);
    if (L < 1) return true;
    const qx = it.p[0] - c[0], qz = it.p[2] - c[2], proj = (qx * dx + qz * dz) / L;
    if (proj <= -size[0] || proj > L + 4) return true;
    const lineY = c[1] + (a[1] - c[1]) * Math.max(proj, 0) / L, top = it.p[1] + size[1];
    if (lineY > top + 1) return true;
    return Math.abs(qx * dz - qz * dx) / L > 1.5 + Math.max(proj, 0) * 0.24 + size[0];
  });
});

// ------------------------------------------------------------------ ballast bed
export const bedShape = (path: Path, s1: number, s2: number, w: number) => {
  const sh = new THREE.Shape(), ss: number[] = [];
  for (let s = s1; s < s2; s += 2) ss.push(s);
  ss.push(s2);
  const l = ss.map((s) => off(path(s), -w)), r = ss.map((s) => off(path(s), w)).reverse();
  [...l, ...r].forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
  return new THREE.ExtrudeGeometry(sh, {depth: 0.1, bevelEnabled: false});
};


// ------------------------------------------------------------------ sky, trees, light
// a sky dome fading from deep blue overhead to a hazy horizon (the fog's colour)
export const Sky: React.FC = () => {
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
export const Trees: React.FC<{layout: {p: V3; s: V3}[]; views?: View[]}> = ({layout, views}) => {
  const t = useMemo(() => clearOf(layout, views), [layout, views]);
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

export const Environment: React.FC = () => {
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
export const TRAIN = SPEC.jarak_jauh;
// x-ray (the top-down shot): the bodies turn to glass so the bogies show, wheel flanges in red
export const Bogie: React.FC<{p: P; spin: number}> = ({p, spin}) => (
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

export const Train: React.FC<{path: Path; front: number; frame: number; xray?: boolean; cars?: number}> = ({path, front, frame, xray, cars = TRAIN.cars}) => {
  const units = [{L: TRAIN.loco!.len, lead: true}, ...Array.from({length: cars}, () => ({L: TRAIN.carL, lead: false}))];
  let s = front;
  return (
    <>
      {units.map((u, i) => {
        const f = s;
        s -= u.L + 0.8;
        const a = path(f - 3.2), b = path(f - u.L + 3.2);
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


// ------------------------------------------------------------------ the script, as props
// shorts/mekanisme.py writes it from the Gemini take: one line per beat, each with its start and the moment its key
// word is spoken (kunci, seconds), when that beat's motion happens; rintangan: an obstacle, for mechanisms that have one.
export type Naskah = {voice: string; length: number; rintangan?: string; seed?: number;  // seed: the run's countryside
  lines: {text: string; at: number; kunci?: number; words: {w: string; s: number}[]}[]};

// captions line by line (a group never spans two lines), gone half a second after the line's last word
// (and never past the next line's start, so two lines' captions are never on screen together)
export const captionLines = (naskah: Naskah) => naskah.lines.map((l, i) => {
  const from = Math.round(l.at * 30), next = naskah.lines[i + 1] ? Math.round(naskah.lines[i + 1].at * 30) : Math.round(naskah.length * 30);
  const words = l.words.map((w) => ({w: w.w.replace(/\.\.\.$/, ''), s: Math.round(w.s * 30) - from, e: Math.round(w.s * 30) - from + 8}));
  return {from, frames: Math.min(words[words.length - 1].s + 25, next - from), words};
});


// --------------------------------------------------------------- the living world beside the line
// Seeded and deterministic (parallel renders must agree frame to frame); a different seed per video keeps
// the daily videos from showing the same countryside. The hero stretch of line (z -170..80) stays free of
// woods, and the crossing roads sit outside every mechanism's camera band, so nothing new blocks a shot.
const scenery = (seed: number) => {
  const r = (i: number) => rand(i * 31 + seed * 7919 + 17);
  const mountains: {p: V3; s: V3; ry: number; c: string}[] = [], clouds: {p: V3; s: V3}[] = [],
    fields: {p: V3; s: V3; c: string}[] = [], forest: {p: V3; s: V3}[] = [], huts: {p: V3; ry: number; s: V3; c: string}[] = [],
    palms: {p: V3; s: number; ry: number}[] = [], buildings: {p: V3; s: V3; c: string}[] = [],
    cars: {p: V3; ry: number; v: number; i: number}[] = [], crossings: number[] = [];
  for (let i = 0; i < 22; i++) {
    const side = i % 2 ? 1 : -1, x = side * (200 + r(i) * 260), z = -520 + r(i + 40) * 940, h = 70 + r(i + 80) * 80;
    mountains.push({p: [x, h * 0.32, z], s: [h * 1.7, h, h * 1.7], ry: r(i + 120) * 3, c: r(i + 160) > 0.5 ? '#7d93a3' : '#91a6b4'});
  }
  for (let i = 0; i < 12; i++) clouds.push({p: [-300 + r(i + 200) * 600, 95 + r(i + 210) * 55, -560 + r(i + 220) * 980], s: [26 + r(i + 230) * 26, 8, 15 + r(i + 240) * 12]});
  const FIELD = ['#5f7f34', '#6b8a38', '#55772f', '#768f3e'];  // a shade off the grass: patches, not panels
  for (let i = 0; i < 12; i++) {
    const side = i % 2 ? 1 : -1;
    fields.push({p: [side * (20 + r(i + 300) * 52), 0.0, -320 + r(i + 310) * 620], s: [22 + r(i + 320) * 28, 1, 18 + r(i + 330) * 26], c: FIELD[i % 4]});
  }
  // kampung houses in small clusters beside the fields
  const WALL = ['#e9dcc3', '#d9e4d0', '#f0e0c8', '#cfdbe6', '#ead7d7'];
  for (let c = 0; c < 5; c++) {
    const side = c % 2 ? 1 : -1, cx = side * (26 + r(c + 340) * 34), cz = -260 + r(c + 345) * 520;
    for (let k = 0; k < 3 + Math.floor(r(c + 348) * 3); k++)
      huts.push({p: [cx + (r(c * 9 + k) - 0.5) * 22, 0, cz + (r(c * 7 + k + 3) - 0.5) * 26], ry: r(c * 5 + k) * 0.6 - 0.3 + (side > 0 ? Math.PI / 2 : -Math.PI / 2),
        s: [4.6, 3.2, 4.6], c: WALL[(c + k) % WALL.length]});
  }
  // a telegraph line along the track, kilometre posts, low bushes on the embankment, cows grazing, birds overhead
  const poles: {p: V3; s: V3}[] = [], posts: {p: V3; s: V3}[] = [], bushes: {p: V3; s: V3}[] = [], cows: {p: V3; ry: number; s: V3}[] = [], birds: {p: V3; i: number}[] = [];
  for (let z = -420; z <= 420; z += 45) poles.push({p: [-6.8, 3.75, z], s: [0.4, 7.5, 0.4]});
  for (let z = -400; z <= 400; z += 100) posts.push({p: [3.4, 0.55, z], s: [0.3, 1.1, 0.3]});
  for (let i = 0; i < 90; i++) {
    const side = r(i + 800) > 0.5 ? 1 : -1, h = 0.5 + r(i + 810) * 0.8;
    bushes.push({p: [side * (5 + r(i + 820) * 6), h * 0.45, -330 + r(i + 830) * 660], s: [h * 0.9, h * 0.6, h * 0.9]});
  }
  for (let i = 0; i < 7; i++) cows.push({p: [(i % 2 ? 1 : -1) * (18 + r(i + 850) * 30), 0, -200 + r(i + 860) * 400], ry: r(i + 870) * 6, s: [1.5, 1.6, 1.5]});
  for (let i = 0; i < 9; i++) birds.push({p: [-40 + r(i + 880) * 12 + i * 2.2, 34 + r(i + 890) * 6 - Math.abs(i - 4) * 1.4, -60 + Math.abs(i - 4) * 2.5], i});
  for (let i = 0; i < 110; i++) {
    const x = (r(i + 400) > 0.5 ? 1 : -1) * (16 + r(i + 410) * 44), z = -320 + r(i + 420) * 620, h = 5 + r(i + 430) * 11;
    if (Math.abs(x) < 22 && z > -170 && z < 80) continue;
    forest.push({p: [x, h * 0.62, z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  for (let i = 0; i < 10; i++) palms.push({p: [(i % 2 ? 1 : -1) * (18 + r(i + 450) * 26), 0, -260 + r(i + 460) * 520], s: 7 + r(i + 470) * 4, ry: r(i + 480) * 6});
  const CITY = ['#7c8794', '#93a0ab', '#6c7887', '#a2acb6'];
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1, x = side * (74 + r(i + 500) * 110), z = -300 + r(i + 510) * 580, h = 18 + r(i + 520) * 56;
    buildings.push({p: [x, h / 2, z], s: [13 + r(i + 530) * 13, h, 11 + r(i + 540) * 11], c: CITY[i % 4]});
  }
  crossings.push(-255 + Math.round(r(700) * 30), 115 + Math.round(r(701) * 40), 255 + Math.round(r(702) * 30));
  for (let i = 0; i < 6; i++) cars.push({p: [i % 2 ? 34.8 : -34.8, 0, 0], ry: i % 2 ? Math.PI / 2 : -Math.PI / 2, v: (i % 2 ? -1 : 1) * (0.7 + r(i + 600) * 0.5), i});
  return {mountains, clouds, fields, forest, huts, palms, buildings, cars, crossings, poles, posts, bushes, cows, birds};
};

export const Palma: React.FC<{s: number}> = ({s}) => (
  <group scale={s}>
    <mesh position={[0, 2.6, 0]}><cylinderGeometry args={[0.14, 0.22, 5.2, 6]} /><meshStandardMaterial color="#6b5138" roughness={1} /></mesh>
    {[0, 1, 2, 3, 4, 5].map((k) => (
      <mesh key={k} position={[Math.cos(k * 1.05) * 1.35, 5.3, Math.sin(k * 1.05) * 1.35]} rotation={[0.5 * Math.sin(k * 1.05 + 1), k * 1.05, 0.5 * Math.cos(k * 1.05 + 1)]}>
        <boxGeometry args={[2.9, 0.08, 0.8]} /><meshStandardMaterial color="#2f6b33" roughness={1} />
      </mesh>
    ))}
  </group>
);

// a kampung house: pastel walls on a plinth, a clay-tile hip roof, a door and two windows
export const Rumah: React.FC<{ry: number; c: string}> = ({ry, c}) => (
  <group rotation={[0, ry, 0]}>
    <mesh position={[0, 0.15, 0]} receiveShadow><boxGeometry args={[5, 0.3, 4.6]} /><meshStandardMaterial color="#9a9286" roughness={1} /></mesh>
    <mesh position={[0, 1.6, 0]} castShadow receiveShadow><boxGeometry args={[4.4, 2.6, 4]} /><meshStandardMaterial color={c} roughness={0.95} /></mesh>
    <mesh position={[0, 3.55, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 1]} castShadow><coneGeometry args={[3.7, 1.7, 4]} /><meshStandardMaterial color="#a04a2c" roughness={0.85} flatShading /></mesh>
    <mesh position={[0, 1.2, 2.01]}><boxGeometry args={[0.9, 1.8, 0.04]} /><meshStandardMaterial color="#5b3a24" roughness={0.8} /></mesh>
    {[-1.35, 1.35].map((x) => <mesh key={x} position={[x, 1.85, 2.01]}><boxGeometry args={[0.8, 0.7, 0.04]} /><meshStandardMaterial color="#2c3c4a" roughness={0.2} metalness={0.3} /></mesh>)}
  </group>
);

// a bird in a flock: two wings beating
export const Burung: React.FC<{frame: number; i: number}> = ({frame, i}) => {
  const a = Math.sin(frame * 0.45 + i * 1.3) * 0.6;
  return (
    <group>
      {[1, -1].map((sd) => <mesh key={sd} position={[sd * 0.45, 0, 0]} rotation={[0, 0, sd * a]}><boxGeometry args={[0.9, 0.04, 0.32]} /><meshStandardMaterial color="#2a2a2e" roughness={1} /></mesh>)}
    </group>
  );
};

export const Gubuk: React.FC<{ry: number}> = ({ry}) => (
  <group rotation={[0, ry, 0]}>
    <mesh position={[0, 1.1, 0]} castShadow><boxGeometry args={[3.4, 2.2, 3]} /><meshStandardMaterial color="#8a6a44" roughness={1} /></mesh>
    <mesh position={[0, 2.9, 0]} castShadow><coneGeometry args={[2.9, 1.6, 4]} /><meshStandardMaterial color="#5d452c" roughness={1} flatShading /></mesh>
  </group>
);

const Perlintasan: React.FC<{zc: number; frame: number}> = ({zc, frame}) => (
  <group position={[0, 0, zc]}>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.035, 0]} receiveShadow><planeGeometry args={[64, 8]} /><meshStandardMaterial color="#45484d" roughness={0.95} /></mesh>
    {[[-5.8, 5.4, 1], [5.8, -5.4, -1]].map(([x, dz, way], i) => (
      <group key={i} position={[x, 0, dz]}>
        <mesh position={[0, 1.3, 0]} castShadow><boxGeometry args={[0.18, 2.6, 0.18]} /><meshStandardMaterial color="#5a6068" metalness={0.6} roughness={0.4} /></mesh>
        <mesh position={[-way * 2.1, 2.32, 0]} rotation={[0, 0, way * 0.1]} castShadow><boxGeometry args={[4.2, 0.16, 0.16]} /><meshStandardMaterial color="#c2272d" roughness={0.6} /></mesh>
        <mesh position={[0, 2.86, 0]}><sphereGeometry args={[0.17, 8, 8]} /><meshBasicMaterial color={Math.floor(frame / 15) % 2 ? '#ff3b30' : '#4d1310'} toneMapped={false} /></mesh>
      </group>
    ))}
    <group position={[7.4, 0.02, 7.2]} rotation={[0, Math.PI, 0]}><PROPS.mobil frame={frame} /></group>
    <group position={[-7.8, 0.02, -7]}><PROPS.motor frame={frame} /></group>
  </group>
);

// sawah: rows of young rice over standing water, tiled over each field
export const sawahTex = () => {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#6f8f6a'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    g.fillStyle = 'rgba(70,120,40,0.85)'; g.fillRect(0, y, 256, 4);
    for (let x = 0; x < 256; x += 6) { g.fillStyle = `rgba(${90 + rand(x + y) * 40},${150 + rand(x * y) * 50},60,0.9)`; g.fillRect(x, y, 3, 4); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

export const Pemandangan: React.FC<{frame: number; seed?: number; views?: View[]}> = ({frame, seed = 0, views}) => {
  const sawah = useMemo(sawahTex, []);
  const L = useMemo(() => {
    const l = scenery(seed);
    return {...l, fields: clearOf(l.fields, views), forest: clearOf(l.forest, views), huts: clearOf(l.huts, views),
      palms: clearOf(l.palms, views), buildings: clearOf(l.buildings, views), poles: clearOf(l.poles, views),
      posts: clearOf(l.posts, views), bushes: clearOf(l.bushes, views), cows: clearOf(l.cows, views)};
  }, [seed, views]);
  const groups = <T extends {c: string}>(items: T[]) => [...new Set(items.map((x) => x.c))].map((c) => ({c, items: items.filter((x) => x.c === c)}));
  return (
    <>
      {groups(L.mountains).map(({c, items}) => (
        <Many key={c} at={items}><coneGeometry args={[1, 1, 28, 4]} /><meshStandardMaterial color={c} roughness={1} /></Many>
      ))}
      <Many at={L.clouds}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#fdfefe" roughness={1} emissive="#dfe9f2" emissiveIntensity={0.35} /></Many>
      <Many at={L.fields}><boxGeometry args={[1, 0.005, 1]} /><meshStandardMaterial map={sawah} color="#a9c48e" roughness={0.8} /></Many>
      <Many at={L.forest} shadow><icosahedronGeometry args={[1, 2]} /><meshStandardMaterial color="#33582a" roughness={0.95} flatShading /></Many>
      {L.huts.map((h, i) => <group key={i} position={h.p}><Rumah ry={h.ry} c={h.c} /></group>)}
      <Many at={L.poles} shadow><cylinderGeometry args={[0.12, 0.16, 1, 8]} /><meshStandardMaterial color="#6b5a46" roughness={1} /></Many>
      {L.poles.slice(1).map((q, i) => {
        const a = L.poles[i];
        if (Math.abs(q.p[2] - a.p[2]) > 50) return null;  // a gap where a pole was cleared from a shot: no wire across it
        return [-0.5, 0, 0.5].map((dx) => (
          <mesh key={`${i}${dx}`} position={[a.p[0] + dx, 7.0, (a.p[2] + q.p[2]) / 2]}><boxGeometry args={[0.025, 0.025, Math.abs(q.p[2] - a.p[2])]} /><meshStandardMaterial color="#2b2b2b" /></mesh>
        ));
      })}
      {L.poles.map((q, i) => <mesh key={`x${i}`} position={[q.p[0], 7.2, q.p[2]]}><boxGeometry args={[1.4, 0.1, 0.1]} /><meshStandardMaterial color="#6b5a46" roughness={1} /></mesh>)}
      <Many at={L.posts}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#f2f2ee" roughness={0.7} /></Many>
      <Many at={L.bushes} shadow><icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#3f6a2c" roughness={1} flatShading /></Many>
      {L.cows.map((c, i) => <group key={`c${i}`} position={c.p} rotation={[0, c.ry + Math.sin(frame * 0.02 + i) * 0.15, 0]}><PROPS.sapi frame={frame} /></group>)}
      {L.birds.map((b) => <group key={`b${b.i}`} position={[b.p[0] + frame * 0.22, b.p[1] + Math.sin(frame * 0.05 + b.i) * 0.4, b.p[2] - frame * 0.1]}><Burung frame={frame} i={b.i} /></group>)}
      {L.palms.map((p, i) => <group key={i} position={p.p} rotation={[0, p.ry, 0]}><Palma s={p.s / 8} /></group>)}
      {groups(L.buildings).map(({c, items}) => (
        <Many key={c} at={items}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color={c} roughness={0.85} /></Many>
      ))}
      {[34.5, -34.5].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.03, -40]} receiveShadow><planeGeometry args={[8, 880]} /><meshStandardMaterial color="#45484d" roughness={0.95} /></mesh>
      ))}
      {L.crossings.map((zc) => <Perlintasan key={zc} zc={zc} frame={frame} />)}
      {L.cars.map((c) => {
        const z = (((frame * c.v * 0.32 + c.i * 137) % 840) + 840) % 840 - 420;
        return <group key={c.i} position={[c.p[0], 0.02, z]} rotation={[0, c.ry, 0]}>{c.i % 3 ? <PROPS.mobil frame={frame} /> : <PROPS.motor frame={frame} />}</group>;
      })}
    </>
  );
};
