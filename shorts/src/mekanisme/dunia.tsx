import {useLayoutEffect, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {Many, V3, rand} from '../kit3d/core';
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
export const Trees: React.FC<{layout: {p: V3; s: V3}[]}> = ({layout: t}) => {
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

export const Train: React.FC<{path: Path; front: number; frame: number; xray?: boolean}> = ({path, front, frame, xray}) => {
  const units = [{L: TRAIN.loco!.len, lead: true}, ...Array.from({length: TRAIN.cars}, () => ({L: TRAIN.carL, lead: false}))];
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
export type Naskah = {voice: string; length: number; rintangan?: string;
  lines: {text: string; at: number; kunci?: number; words: {w: string; s: number}[]}[]};

// captions line by line (a group never spans two lines), gone half a second after the line's last word
// (and never past the next line's start, so two lines' captions are never on screen together)
export const captionLines = (naskah: Naskah) => naskah.lines.map((l, i) => {
  const from = Math.round(l.at * 30), next = naskah.lines[i + 1] ? Math.round(naskah.lines[i + 1].at * 30) : Math.round(naskah.length * 30);
  const words = l.words.map((w) => ({w: w.w.replace(/\.\.\.$/, ''), s: Math.round(w.s * 30) - from, e: Math.round(w.s * 30) - from + 8}));
  return {from, frames: Math.min(words[words.length - 1].s + 25, next - from), words};
});

