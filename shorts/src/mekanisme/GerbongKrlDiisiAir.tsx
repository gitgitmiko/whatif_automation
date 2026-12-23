import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {G, Naskah, Rod, Sky, TOP, captionLines, viewsOf} from './dunia';
import {DuniaKereta, JALUR2, Kereta, palangFor} from './duniaKereta';

// "Andai satu gerbong KRL diisi air": one empty KRL car stands alone on track 2 beside the rice fields (z = -100, between
// the masts at -75 and -125), a water tower on the field side pours into it through an open window.
// 1 hook: low beside the near bogie, water already rising behind the door glass, the springs squeezing; the camera rises
// along the body to show the tower and the pipe while the car fills to the roof and sinks on its springs; LITER counter.
// 2 the dark stage: the car cut open, full of glowing water, beside an outline of the same car; a queue of passengers
// rushes in and packs into the outline, layer on layer, up to 1.800: 110.000 LITER, 110 TON, = 1.800 PENUMPANG.
// 3 back at the car: close-up on the squeezed springs, 35 T red against 18 T green; the door slides open and the water
// pours into the ditch, the body rises, the springs stretch; the door closes, the pipe starts again and the camera
// settles on frame 0's picture (the same water level), so the video loops.
// Nobody stands in or near the car; nothing breaks.

const STAGE: V3 = [5000, 0, 0];
const ZC = -100, XC = JALUR2;           // the car's centre
const CL = 20, CW = 2.9, CH = 3.15;      // body length, width, wall height (floor to cantrail)
const IN_H = 2.95;                        // inside height the water can fill
const DOORS = [-7.4, -2.5, 2.5, 7.4], DW = 1.3, DRAIN = 2.5;  // door centres along the car; the one that opens
const BOGIE = 6.8;                        // bogie centres from the car's middle
const AX = TOP + 0.146 + 0.46;            // axle height
const H_REST = 0.4, SAG = 0.13;           // spring length empty, how far it squeezes when full
const F0 = 0.55;                          // the water level at frame 0 (and at the last frame)
const DITCH = -8.6;                       // the field-side ditch, x
const TANK: V3 = [-11.1, 0, ZC];          // the water tower
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const clamp = (x: number, a: number, b: number) => Math.min(Math.max(x, a), b);
const backOut = (x: number) => { const c = 2.2; const u = clamp(x, 0, 1) - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// the moment a word matching re is spoken in line i (after `after`), else the fallback
const wordAt = (n: Naskah, i: number, re: RegExp, fb: number, after = -1) => {
  const w = n.lines[i].words.find((x) => x.s > after && re.test(x.w.toLowerCase()));
  return w ? w.s : fb;
};

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length;
  // beat 2: 110.000 LITER, then 110 TON on the key word, then = 1.800 PENUMPANG (the answer)
  const end2 = at(2) - 0.1;
  const T2 = clamp(key(1), at(1) + 1.6, end2 - 1.6);
  const T1 = clamp(wordAt(n, 1, /^(ribu|liter)/, at(1) + 1.0, at(1)), at(1) + 0.5, T2 - 0.9);
  const T3 = clamp(wordAt(n, 1, /^(seribu|1\.?800|orang|penumpang)/, T2 + 0.45 * (end2 - T2), T2), T2 + 0.8, end2 - 0.6);
  // beat 3: the axle labels, the door on the key word, the water out, the door shut, the pipe on again
  const lab35 = at(2) + 0.4;
  const lab18 = clamp(wordAt(n, 2, /^(delapan|18)/, at(2) + 1.8, at(2)), lab35 + 0.6, L - 4);
  const D0 = clamp(key(2), at(2) + 1.4, L - 5.5);
  const E = L - 2.2;                 // the closing move back to frame 0's picture
  const R = L - 1.7;                 // the pipe opens again
  const fill = (t: number) => {
    if (t < at(2)) return F0 + (1 - F0) * (1 - Math.pow(1 - clamp(t / (at(1) - 0.3), 0, 1), 1.6));
    if (t < R) return 1 - ramp(t, D0 + 0.25, 2.7);
    return F0 * clamp((t - R) / (L - 1 / 30 - R), 0, 1);
  };
  const door = (t: number) => ramp(t, D0, 0.5) * (1 - ramp(t, D0 + 3.1, 0.5));
  const pour = (t: number) => t < at(2) - 0.1 || t >= R;              // the pipe runs
  const drain = (t: number) => (t > D0 + 0.25 && t < D0 + 3.1 ? Math.min(1, (t - D0 - 0.25) * 3) * Math.max(0.15, fill(t)) : 0);
  // stage: the passengers pack in from the stage's start until the answer
  const pack = (t: number) => clamp((t - at(1) - 0.5) / (T3 - at(1) - 0.5), 0, 1);
  return {at, key, length: L, T1, T2, T3, lab35, lab18, D0, E, R, fill, door, pour, drain, pack};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the coil spring (base at y = 0, height h)
class Helix extends THREE.Curve<THREE.Vector3> {
  constructor() { super(); }
  getPoint(u: number, target = new THREE.Vector3()) {
    const a = u * Math.PI * 2 * 5.5;
    return target.set(Math.cos(a) * 0.12, u, Math.sin(a) * 0.12);
  }
}
const Spring: React.FC<{h: number; hot: number}> = ({h, hot}) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new Helix(), 160, 0.028, 8, false), []);
  const c = new THREE.Color('#ffb020').lerp(new THREE.Color('#ff2a1a'), hot);
  return (
    <group>
      <mesh geometry={geo} scale={[1, h, 1]} castShadow><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.55 + hot * 0.9} metalness={0.4} roughness={0.35} /></mesh>
      <mesh position={[0, 0.01, 0]}><cylinderGeometry args={[0.16, 0.16, 0.03, 16]} /><meshStandardMaterial color="#3a3d42" metalness={0.6} roughness={0.4} /></mesh>
      <mesh position={[0, h - 0.01, 0]}><cylinderGeometry args={[0.16, 0.16, 0.03, 16]} /><meshStandardMaterial color="#3a3d42" metalness={0.6} roughness={0.4} /></mesh>
    </group>
  );
};

// a bogie at local z, wheels on the rails, coil springs on the axle boxes; the frame rides on the springs (top = y0)
const Bogie: React.FC<{z: number; h: number; hot: number; spin: number}> = ({z, h, hot, spin}) => {
  const fb = AX + 0.12 + h;
  const steel = <meshStandardMaterial color="#4a4f57" metalness={0.3} roughness={0.5} />;
  return (
    <group position={[0, 0, z]}>
      {[-1.1, 1.1].map((dz) => (
        <group key={dz} position={[0, AX, dz]}>
          <group rotation={[spin, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.08, 0.08, G + 0.55, 12]} /><meshStandardMaterial color="#5d6168" metalness={0.6} roughness={0.4} /></mesh>
            {[-G / 2, G / 2].map((wx) => (
              <group key={wx} position={[wx, 0, 0]}>
                <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.46, 0.46, 0.13, 28]} /><meshStandardMaterial color="#9aa0a8" metalness={0.3} roughness={0.45} /></mesh>
                <mesh position={[-Math.sign(wx) * 0.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.52, 0.52, 0.03, 28]} /><meshStandardMaterial color="#6d7178" metalness={0.7} roughness={0.35} /></mesh>
                <mesh position={[Math.sign(wx) * 0.07, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.2, 0.04, 16]} /><meshStandardMaterial color="#c9ced3" metalness={0.8} roughness={0.25} /></mesh>
              </group>
            ))}
          </group>
          {/* axle boxes outside the wheels, a spring on each */}
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 1.02, 0, 0]}>
              <mesh castShadow><boxGeometry args={[0.24, 0.24, 0.34]} />{steel}</mesh>
              <group position={[0, 0.12, 0]}><Spring h={h} hot={hot} /></group>
            </group>
          ))}
        </group>
      ))}
      {/* the frame: two side beams over the springs, a bolster across */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 1.02, fb + 0.11, 0]} castShadow><boxGeometry args={[0.2, 0.22, 3.1]} />{steel}</mesh>
          <mesh position={[s * 1.02, fb + 0.04, 0]} castShadow><boxGeometry args={[0.22, 0.12, 1.2]} />{steel}</mesh>
        </group>
      ))}
      <mesh position={[0, fb + 0.12, 0]} castShadow><boxGeometry args={[2.2, 0.24, 0.5]} />{steel}</mesh>
    </group>
  );
};

// ------------------------------------------------------------------ the KRL car, lengthwise along z, floor at y = 0
// glass windows and door glass show the water inside; cut = the side left open (stage), outline = only the edges
const KCI_RED = '#d4202a';
const glass = <meshStandardMaterial color="#d8e6ee" transparent opacity={0.1} metalness={0.3} roughness={0.05} depthWrite={false} />;
const Badan: React.FC<{fill: number; door: number; t: number; cut?: 1 | -1; openWin?: boolean}> = ({fill, door, t, cut, openWin}) => {
  const white = <meshStandardMaterial color="#f2f2ef" roughness={0.35} metalness={0.2} />;
  const steel = <meshStandardMaterial color="#b9bfc7" roughness={0.3} metalness={0.6} />;
  // wall pieces between the doors
  const segs: [number, number][] = [];
  const edges = [-CL / 2, ...DOORS.flatMap((d) => [d - DW / 2, d + DW / 2]), CL / 2];
  for (let i = 0; i < edges.length; i += 2) segs.push([edges[i], edges[i + 1]]);
  const hw = 0.02 + fill * IN_H;
  const surf = useMemo(() => new THREE.PlaneGeometry(CW - 0.14, CL - 0.2, 6, 40), []);
  const pos = surf.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    pos.setZ(i, (Math.sin(y * 2.1 + t * 5) * 0.025 + Math.sin(x * 4 + y * 0.7 - t * 3.3) * 0.018) * (fill > 0.995 ? 0.3 : 1));
  }
  pos.needsUpdate = true;
  return (
    <group>
      {/* floor, interior benches and ceiling lights */}
      <mesh position={[0, 0.075, 0]} castShadow receiveShadow><boxGeometry args={[CW, 0.15, CL]} /><meshStandardMaterial color="#8e9399" roughness={0.8} /></mesh>
      {segs.map(([a, b], i) => [-1, 1].map((s) => (
        <group key={`${i}${s}`}>
          <mesh position={[s * 1.12, 0.38, (a + b) / 2]}><boxGeometry args={[0.5, 0.12, b - a - 0.3]} /><meshStandardMaterial color="#3d5fae" roughness={0.8} /></mesh>
          <mesh position={[s * 1.34, 0.75, (a + b) / 2]}><boxGeometry args={[0.08, 0.6, b - a - 0.3]} /><meshStandardMaterial color="#3d5fae" roughness={0.8} /></mesh>
        </group>
      )))}
      {[-0.6, 0.6].map((x) => <mesh key={x} position={[x, CH - 0.08, 0]}><boxGeometry args={[0.16, 0.04, CL - 1]} /><meshStandardMaterial color="#fff" emissive="#fff6dc" emissiveIntensity={1.2} /></mesh>)}
      {/* the side walls */}
      {[-1, 1].map((s) => s === cut ? null : (
        <group key={s}>
          {segs.map(([a, b], i) => {
            const m = (a + b) / 2, w = b - a;
            const panes = Math.max(1, Math.round(w / 1.25));
            const gapMid = openWin && s === -1 && Math.abs(m) < 0.1;
            return (
              <group key={i}>
                <mesh position={[s * (CW / 2 - 0.03), 0.825, m]} castShadow><boxGeometry args={[0.06, 1.65, w]} />{white}</mesh>
                <mesh position={[s * (CW / 2 - 0.03), 2.875, m]} castShadow><boxGeometry args={[0.06, 0.55, w]} />{white}</mesh>
                <mesh position={[s * (CW / 2 + 0.005), 1.12, m]}><boxGeometry args={[0.02, 0.26, w]} /><meshStandardMaterial color={KCI_RED} roughness={0.4} /></mesh>
                <mesh position={[s * (CW / 2 + 0.005), 2.7, m]}><boxGeometry args={[0.02, 0.07, w]} /><meshStandardMaterial color={KCI_RED} roughness={0.4} /></mesh>
                {/* glass, split by window posts; one pane open over the pipe */}
                {Array.from({length: panes}, (_, k) => {
                  const z0 = a + (k + 0.5) * w / panes;
                  const open = gapMid && Math.abs(z0 - m) < w / panes * 0.6;
                  return (
                    <group key={k}>
                      {!open && <mesh position={[s * (CW / 2 - 0.03), 2.125, z0]}><boxGeometry args={[0.03, 0.95, w / panes - 0.1]} />{glass}</mesh>}
                      <mesh position={[s * (CW / 2 - 0.02), 2.125, a + k * w / panes]}><boxGeometry args={[0.07, 0.95, 0.1]} />{white}</mesh>
                    </group>
                  );
                })}
                <mesh position={[s * (CW / 2 - 0.02), 2.125, b]}><boxGeometry args={[0.07, 0.95, 0.1]} />{white}</mesh>
              </group>
            );
          })}
          {/* the doors: stainless leaves with tall windows; the drain door slides open */}
          {DOORS.map((d) => {
            const slide = d === DRAIN && s === -1 ? door * (DW - 0.05) : 0;
            return (
              <group key={d} position={[s * (CW / 2 - 0.02 + (slide > 0.01 ? -0.05 : 0)), 0, d + slide]}>
                <mesh position={[0, 0.45, 0]}><boxGeometry args={[0.05, 0.9, DW]} />{steel}</mesh>
                <mesh position={[0, 2.85, 0]}><boxGeometry args={[0.05, 0.6, DW]} />{steel}</mesh>
                {[-1, 1].map((k) => (
                  <group key={k}>
                    <mesh position={[0, 1.7, k * DW * 0.25]}><boxGeometry args={[0.03, 1.6, DW * 0.38]} />{glass}</mesh>
                    <mesh position={[0, 1.7, k * (DW / 2 - 0.035)]}><boxGeometry args={[0.05, 1.6, 0.07]} />{steel}</mesh>
                  </group>
                ))}
                <mesh position={[0, 1.7, 0]}><boxGeometry args={[0.05, 1.6, 0.12]} />{steel}</mesh>
              </group>
            );
          })}
          {/* above the doors the wall carries on */}
          {DOORS.map((d) => <mesh key={`u${d}`} position={[s * (CW / 2 - 0.03), 3.0, d]}><boxGeometry args={[0.07, 0.3, DW]} />{white}</mesh>)}
        </group>
      ))}
      {/* the ends: wall, gangway door, buffers */}
      {[-1, 1].map((e) => (
        <group key={e} position={[0, 0, e * (CL / 2 - 0.04)]}>
          <mesh castShadow position={[-0.95, CH / 2, 0]}><boxGeometry args={[1.0, CH, 0.08]} />{white}</mesh>
          <mesh castShadow position={[0.95, CH / 2, 0]}><boxGeometry args={[1.0, CH, 0.08]} />{white}</mesh>
          <mesh position={[0, CH - 0.3, 0]}><boxGeometry args={[0.9, 0.6, 0.08]} />{white}</mesh>
          <mesh position={[0, 1.4, 0]}><boxGeometry args={[0.9, 2.8, 0.06]} /><meshStandardMaterial color="#6b7079" metalness={0.5} roughness={0.4} /></mesh>
          <mesh position={[0, 1.9, e * 0.02]}><boxGeometry args={[0.6, 0.8, 0.05]} />{glass}</mesh>
          <mesh position={[0, -0.25, e * 0.25]}><boxGeometry args={[0.3, 0.25, 0.5]} /><meshStandardMaterial color="#2a2c30" metalness={0.6} roughness={0.4} /></mesh>
        </group>
      ))}
      {/* the curved roof and two air-conditioning units (left off on the stage's cutaway) */}
      {!cut && <mesh position={[0, CH, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.16]} castShadow><cylinderGeometry args={[CW / 2 + 0.02, CW / 2 + 0.02, CL, 28]} /><meshStandardMaterial color="#c3c7cd" roughness={0.5} metalness={0.4} /></mesh>}
      {!cut && [-5, 5].map((z) => (
        <group key={z} position={[0, CH + 0.3, z]}>
          <mesh castShadow><boxGeometry args={[2.0, 0.34, 2.6]} /><meshStandardMaterial color="#d9dce0" roughness={0.5} metalness={0.3} /></mesh>
          {[-0.5, 0.5].map((x) => <mesh key={x} position={[x, 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.32, 20]} /><meshStandardMaterial color="#555b63" /></mesh>)}
        </group>
      ))}
      {/* under the floor: equipment boxes */}
      {[-2.6, 0.4, 3.2].map((z, i) => <mesh key={z} position={[0, -0.28, z]}><boxGeometry args={[1.9, 0.45, i === 1 ? 2.4 : 1.6]} /><meshStandardMaterial color="#33363b" roughness={0.6} metalness={0.4} /></mesh>)}
      {/* the water: a glowing blue block and its rippling top */}
      {fill > 0.003 && (
        <>
          <mesh position={[0, 0.15 + hw / 2, 0]} renderOrder={1}><boxGeometry args={[CW - 0.14, hw, CL - 0.2]} />
            <meshStandardMaterial color="#0f6fd8" emissive="#0a58c0" emissiveIntensity={0.9} transparent opacity={0.85} roughness={0.1} depthWrite={false} /></mesh>
          <mesh geometry={surf} position={[0, 0.15 + hw, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
            <meshStandardMaterial color="#7fd0ff" emissive="#2a8fe0" emissiveIntensity={0.6} transparent opacity={0.75} roughness={0.05} metalness={0.2} side={THREE.DoubleSide} depthWrite={false} />
          </mesh>
        </>
      )}
    </group>
  );
};

// the whole car on track 2: bogies with springs, the body on them
const Gerbong: React.FC<{tl: TL; t: number}> = ({tl, t}) => {
  const f = tl.fill(t), h = H_REST - SAG * f, y0 = AX + 0.12 + h + 0.27;
  return (
    <group position={[XC, 0, ZC]}>
      {[-BOGIE, BOGIE].map((z) => <Bogie key={z} z={z} h={h} hot={clamp((f - 0.6) / 0.4, 0, 1)} spin={0} />)}
      <group position={[0, y0, 0]}><Badan fill={f} door={tl.door(t)} t={t} openWin /></group>
    </group>
  );
};

// ------------------------------------------------------------------ the water tower, the pipe, the jet, the outflow, the ditch
const PIPE_Y = 5.4;
const SPOUT: V3 = [XC - 1.0, 4.0, ZC];   // inside the open window
const Tandon: React.FC<{tl: TL; t: number; frame: number}> = ({tl, t, frame}) => {
  const f = tl.fill(t), y0 = AX + 0.12 + H_REST - SAG * f + 0.27, top = y0 + 0.15 + 0.02 + f * IN_H;
  const pour = tl.pour(t), drain = tl.drain(t);
  const metal = <meshStandardMaterial color="#8f969d" metalness={0.6} roughness={0.4} />;
  const pipe = <meshStandardMaterial color="#5f6b78" metalness={0.5} roughness={0.4} />;
  const water = (o = 0.75) => <meshStandardMaterial color="#3aa6ff" emissive="#1f7fe0" emissiveIntensity={0.7} transparent opacity={o} depthWrite={false} />;
  const tx = TANK[0], tz = TANK[2];
  const bend: V3 = [XC - 2.1, PIPE_Y, ZC], low: V3 = [XC - 2.1, 4.55, ZC];
  const hit: V3 = [XC - 0.35, Math.max(top, y0 + 0.2), ZC];
  const wob = 1 + Math.sin(frame * 1.7) * 0.12;
  const sill: V3 = [XC - CW / 2 - 0.05, y0 + 0.2, ZC + DRAIN];
  return (
    <>
      {/* the tower: four legs with cross braces, a riveted steel tank, a ladder */}
      <group position={[tx, 0, tz]}>
        {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => <mesh key={`${a}${b}`} position={[a * 1.1, 2.5, b * 1.1]} castShadow><boxGeometry args={[0.18, 5, 0.18]} />{metal}</mesh>)}
        {[1.5, 3.5].flatMap((y) => [0, 1, 2, 3].map((k) => {
          const an = k * Math.PI / 2;
          return <mesh key={`${y}${k}`} position={[Math.cos(an) * 1.1, y, Math.sin(an) * 1.1]} rotation={[0, an, 0]}><boxGeometry args={[0.08, 0.08, 2.2]} />{metal}</mesh>;
        }))}
        <mesh position={[0, 5.05, 0]} castShadow><cylinderGeometry args={[1.6, 1.6, 0.12, 24]} />{metal}</mesh>
        <mesh position={[0, 6.2, 0]} castShadow><cylinderGeometry args={[1.5, 1.5, 2.2, 28]} /><meshStandardMaterial color="#3f7fb0" metalness={0.4} roughness={0.45} /></mesh>
        <mesh position={[0, 7.5, 0]} castShadow><coneGeometry args={[1.58, 0.5, 28]} /><meshStandardMaterial color="#35698f" metalness={0.4} roughness={0.45} /></mesh>
        {[5.4, 6.2, 7.0].map((y) => <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.51, 0.03, 6, 36]} /><meshStandardMaterial color="#2c5677" metalness={0.5} roughness={0.4} /></mesh>)}
        {[-0.25, 0.25].map((z) => <mesh key={z} position={[-1.25, 3.6, z]}><boxGeometry args={[0.05, 7.2, 0.05]} />{metal}</mesh>)}
        {Array.from({length: 14}, (_, i) => <mesh key={i} position={[-1.25, 0.4 + i * 0.5, 0]}><boxGeometry args={[0.04, 0.04, 0.5]} />{metal}</mesh>)}
      </group>
      {/* the pipe: out of the tank, across to the car, an elbow down, into the open window; a red valve wheel */}
      <Rod a={[tx + 1.4, PIPE_Y, tz]} b={bend} r={0.16} c="#5f6b78" />
      <mesh position={bend}><sphereGeometry args={[0.2, 14, 10]} />{pipe}</mesh>
      <Rod a={bend} b={low} r={0.16} c="#5f6b78" />
      <mesh position={low}><sphereGeometry args={[0.2, 14, 10]} />{pipe}</mesh>
      <Rod a={low} b={SPOUT} r={0.15} c="#5f6b78" />
      <mesh position={[(tx + bend[0]) / 2, PIPE_Y, tz]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.28, 0.035, 8, 20]} /><meshStandardMaterial color="#d42020" roughness={0.5} /></mesh>
      <mesh position={[(tx + bend[0]) / 2, PIPE_Y, tz]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.2, 0.24, 14]} />{pipe}</mesh>
      {/* support post under the pipe */}
      <mesh position={[XC - 2.1 - 1.4, PIPE_Y / 2, tz]}><boxGeometry args={[0.14, PIPE_Y, 0.14]} />{metal}</mesh>
      {/* the jet into the car and its splash */}
      {pour && (
        <>
          <mesh position={lerp3(SPOUT, hit, 0.5)} quaternion={new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0),
            new THREE.Vector3(hit[0] - SPOUT[0], hit[1] - SPOUT[1], hit[2] - SPOUT[2]).normalize())} scale={[wob, 1, wob]}>
            <cylinderGeometry args={[0.11, 0.15, Math.hypot(hit[0] - SPOUT[0], hit[1] - SPOUT[1]), 12, 1, true]} />{water(0.85)}
          </mesh>
          {Array.from({length: 10}, (_, i) => {
            const ph = (frame * 0.09 + i / 10) % 1, an = i * 2.4;
            return <mesh key={i} position={[hit[0] + Math.cos(an) * ph * 0.6, hit[1] + Math.sin(ph * Math.PI) * 0.35, hit[2] + Math.sin(an) * ph * 0.6]}><sphereGeometry args={[0.05, 8, 6]} />{water(0.9)}</mesh>;
          })}
        </>
      )}
      {/* the ditch between the track and the field: concrete sides, water that brightens and rises as the car drains */}
      <group position={[DITCH, 0, ZC]}>
        {[-1, 1].map((s) => <mesh key={s} position={[s * 0.5, 0.06, 0]} receiveShadow><boxGeometry args={[0.16, 0.2, 36]} /><meshStandardMaterial color="#9a9890" roughness={0.9} /></mesh>)}
        <mesh position={[0, 0.0, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.85, 36]} /><meshStandardMaterial color="#3a5a6a" roughness={0.3} /></mesh>
        <mesh position={[0, 0.02 + drain * 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.85, 36]} />
          <meshStandardMaterial color="#4fb0ff" emissive="#1f7fe0" emissiveIntensity={0.5 * Math.min(1, drain * 3)} transparent opacity={0.25 + 0.6 * Math.min(1, drain * 3)} depthWrite={false} /></mesh>
      </group>
      {/* the outflow: a sheet of water from the door sill to the ditch, drops flying with it */}
      {drain > 0.01 && (() => {
        const end: V3 = [DITCH, 0.08, ZC + DRAIN];
        const mid: V3 = [(sill[0] + end[0]) / 2 - 0.2, (sill[1] + end[1]) / 2 + 0.05, sill[2]];
        const pts: V3[] = [sill, mid, end];
        return (
          <>
            {pts.slice(1).map((b, k) => {
              const a = pts[k], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
              return (
                <mesh key={k} position={lerp3(a, b, 0.5)} rotation={[0, 0, Math.atan2(dy, dx)]}>
                  <boxGeometry args={[len + 0.1, 0.06 + 0.2 * drain, DW * 0.9]} />{water(0.8)}
                </mesh>
              );
            })}
            {Array.from({length: 26}, (_, i) => {
              const ph = (frame * 0.05 + rand(i) ) % 1, dz = (rand(i + 7) - 0.5) * DW;
              const x = sill[0] + (end[0] - sill[0] - 0.4) * ph, y = sill[1] + 0.15 - ph * ph * (sill[1] - 0.05) + Math.sin(ph * Math.PI) * 0.35;
              return <mesh key={i} position={[x, Math.max(y, 0.1), sill[2] + dz]} scale={drain}><sphereGeometry args={[0.07, 8, 6]} />{water(0.9)}</mesh>;
            })}
          </>
        );
      })()}
    </>
  );
};

// ------------------------------------------------------------------ the explainer stage: the water car vs 1.800 passengers
const SS = 0.5;                       // stage models at half size
const LX = -1.35, RX = 1.45;          // the two cars' centres (x), both along z
const IW = CW - 0.14, IL = CL - 0.4;  // inside, metres (full size)
const NX = 7, NZ = 52, NY = 5, NP = 1800;
const PACK = (() => {
  const out: V3[] = [];
  for (let y = 0; y < NY; y++) for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++)
    if (out.length < NP) out.push([(-IW / 2 + (x + 0.5) * IW / NX) + (y % 2) * 0.05, 0.15 + y * IN_H / NY, IL / 2 - (z + 0.5) * IL / NZ]);
  return out;
})();
const SHIRT = ['#e0483e', '#f2c214', '#2fa36b', '#3d7fd6', '#f4f1ea', '#8a5ad0'];
const MiniOrang: React.FC<{n: number}> = ({n}) => {
  const groups = useMemo(() => SHIRT.map((_, c) => PACK.slice(0, n).filter((_, i) => i % SHIRT.length === c).map((p) => ({p: [p[0], p[1] + 0.2, p[2]] as V3}))), [n]);
  const heads = useMemo(() => PACK.slice(0, n).map((p) => ({p: [p[0], p[1] + 0.47, p[2]] as V3})), [n]);
  if (n < 1) return null;
  return (
    <>
      {groups.map((g, c) => g.length > 0 && <Many key={`${c}${g.length}`} at={g}><cylinderGeometry args={[0.12, 0.14, 0.38, 8]} /><meshStandardMaterial color={SHIRT[c]} roughness={0.7} /></Many>)}
      <Many key={`h${heads.length}`} at={heads}><sphereGeometry args={[0.1, 10, 8]} /><meshStandardMaterial color="#c98e64" roughness={0.6} /></Many>
    </>
  );
};
// the queue: 30 passengers (full size, cylinder bodies, ball heads) rushing in from the front right, shrinking into the outline
const NQ = 30;
const Antre: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const p = tl.pack(t), total = 9 + 1.2 + (NQ - 1) * 0.9, d0 = p * total;
  const items = Array.from({length: NQ}, (_, i) => {
    const d = d0 - i * 0.9;
    if (d < -12 || d > 10.2) return null;
    const bob = Math.abs(Math.sin(t * 9 + i)) * 0.12;
    if (d <= 9) return {p: [RX / SS + 1.9, bob, 14 - d] as V3, s: 1, i};        // walking along the right side, towards the car
    const k = (d - 9) / 1.2;                                                     // turning in and shrinking
    return {p: [RX / SS + 1.9 - 1.9 * k, bob + k * 1.2, 5 - k * 3] as V3, s: 1 - k, i};
  }).filter((x): x is {p: V3; s: number; i: number} => !!x);
  return (
    <>
      {items.map((q) => (
        <group key={q.i} position={q.p} scale={q.s} rotation={[0, Math.PI, 0]}>
          <mesh position={[0, 0.95, 0]} castShadow><cylinderGeometry args={[0.2, 0.24, 0.85, 12]} /><meshStandardMaterial color={SHIRT[q.i % SHIRT.length]} roughness={0.7} /></mesh>
          {[-0.1, 0.1].map((x, k) => <mesh key={x} position={[x, 0.3, Math.sin(t * 9 + q.i + k * Math.PI) * 0.12]}><cylinderGeometry args={[0.07, 0.07, 0.62, 8]} /><meshStandardMaterial color="#2b2f3a" /></mesh>)}
          <mesh position={[0, 1.58, 0]} castShadow><sphereGeometry args={[0.19, 14, 10]} /><meshStandardMaterial color="#c98e64" roughness={0.6} /></mesh>
          <mesh position={[0, 1.66, 0.03]}><sphereGeometry args={[0.18, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#1c1a18" /></mesh>
        </group>
      ))}
    </>
  );
};
const Outline: React.FC<{glow: number}> = ({glow}) => {
  const geo = useMemo(() => new THREE.EdgesGeometry(new THREE.BoxGeometry(CW, CH, CL)), []);
  const c = new THREE.Color('#3dff8a');
  return (
    <group>
      <lineSegments geometry={geo} position={[0, CH / 2, 0]}><lineBasicMaterial color={c} /></lineSegments>
      {/* thick glowing edges along the long sides, so it reads at phone size */}
      {[[-1, 0], [1, 0], [-1, 1], [1, 1]].map(([s, top]) => (
        <mesh key={`${s}${top}`} position={[s * CW / 2, top * CH, 0]}><boxGeometry args={[0.07, 0.07, CL]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.8 + glow * 2} /></mesh>
      ))}
      {[-1, 1].flatMap((e) => [-1, 1].map((s) => (
        <mesh key={`${e}${s}`} position={[s * CW / 2, CH / 2, e * CL / 2]}><boxGeometry args={[0.07, CH, 0.07]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.8 + glow * 2} /></mesh>
      )))}
      {[-1, 1].map((e) => (
        <mesh key={e} position={[0, CH, e * CL / 2]}><boxGeometry args={[CW, 0.07, 0.07]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.8 + glow * 2} /></mesh>
      ))}
      <mesh position={[0, 0.075, 0]} receiveShadow><boxGeometry args={[CW, 0.15, CL]} /><meshStandardMaterial color="#5a6068" roughness={0.8} /></mesh>
    </group>
  );
};
const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const n = Math.round(NP * tl.pack(t));
  const glow = Math.max(0, 1 - Math.abs(t - tl.T3) * 2);
  const y0 = AX + 0.12 + H_REST - SAG + 0.27;
  return (
    <group position={STAGE}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial color="#141a22" roughness={0.9} /></mesh>
      <mesh><sphereGeometry args={[45, 24, 16]} /><meshBasicMaterial color="#0c1118" side={THREE.BackSide} fog={false} /></mesh>
      <group scale={SS}>
        {/* a strip of track under each car */}
        {[LX, RX].map((x) => (
          <group key={x} position={[x / SS, 0, 0]}>
            <mesh position={[0, 0.12, 0]} receiveShadow><boxGeometry args={[3.2, 0.24, CL + 6]} /><meshStandardMaterial color="#3b3a37" roughness={1} /></mesh>
            {[-G / 2, G / 2].map((o) => <mesh key={o} position={[o, TOP + 0.08, 0]}><boxGeometry args={[0.09, 0.16, CL + 6]} /><meshStandardMaterial color="#c9ced3" metalness={0.9} roughness={0.2} /></mesh>)}
          </group>
        ))}
        {/* left: the real car, its near side cut away, full of glowing water */}
        <group position={[LX / SS, 0, 0]}>
          {[-BOGIE, BOGIE].map((z) => <Bogie key={z} z={z} h={H_REST - SAG} hot={1} spin={0} />)}
          <group position={[0, y0, 0]}><Badan fill={1} door={0} t={t} cut={1} /></group>
        </group>
        {/* right: the same car as an outline, filling with passengers layer by layer */}
        <group position={[RX / SS, 0, 0]}>
          {[-BOGIE, BOGIE].map((z) => <Bogie key={z} z={z} h={H_REST - SAG} hot={1} spin={0} />)}
          <group position={[0, y0, 0]}><Outline glow={glow} /><MiniOrang n={n} /></group>
        </group>
        <Antre t={t} tl={tl} />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ cameras: one shot per line
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
const hook = (k: number): Shot => ({cam: lerp3([-8.0, 1.5, -86.6], [-7.5, 1.75, -88.4], k), at: [-5.7, 2.2, -95.5], fov: 50, shadow: 30});
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  return [
    // 1 hook: knee-high beside the near bogie, pushing in; then rising along the body to the tower and the pipe
    {from: 0, look: (_u, t) => {
      const a = hook(smooth(Math.min(t / 1.5, 1)));
      const k = ramp(t, 1.5, tl.at(1) - 1.7);
      const far: Shot = {cam: [-11.5, 8, -79], at: [-7.0, 2.4, -99], fov: 52, shadow: 40};
      return {cam: lerp3(a.cam, far.cam, k), at: lerp3(a.at, far.at, k), fov: a.fov + (far.fov - a.fov) * k, shadow: 40};
    }},
    // 2 the stage: from the front, high, both cars' near ends; drifting in as the outline fills
    {from: tl.at(1) - 0.1, look: (u) => ({cam: st([0.3 - 0.4 * u, 7.6 - 0.5 * u, 12.5 - 1.5 * u]), at: st([0.05, 0.3, -3.2]), fov: 52, shadow: 20, stage: true})},
    // 3 close on the squeezed springs; out wide as the door opens and the water pours into the ditch; back to frame 0
    {from: tl.at(2) - 0.1, look: (_u, t) => {
      const c0 = t - tl.at(2);
      const close: Shot = {cam: [-7.4, 1.45 + 0.05 * c0, -90.6 - 0.2 * c0], at: [-5.6, 1.3, -93.2], fov: 50, shadow: 25};
      const wide: Shot = {cam: [-14.2, 3.2, -87.5], at: [-6.8, 1.7, -98.5], fov: 52, shadow: 40};
      const k = ramp(t, tl.D0 - 0.4, 1.1), e = smooth(clamp((t - tl.E) / 2.0, 0, 1)), h = hook(0);
      const c = lerp3(close.cam, wide.cam, k), a = lerp3(close.at, wide.at, k), fov = close.fov + (wide.fov - close.fov) * k;
      return {cam: lerp3(c, h.cam, e), at: lerp3(a, h.at, e), fov: fov + (h.fov - fov) * e, shadow: 40};
    }},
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
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.1; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.shadow;
  // the standing car, for the signals and the gates (far from the crossing: the road traffic flows)
  const kereta: Kereta[] = useMemo(() => [{jalur: 2, len: CL, front: () => ZC + CL / 2}], []);
  return (
    <>
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 150, 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} />
      <ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - 60, 70, f[2] + 45]} target-position={f} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Stage t={t} tl={tl} /> : (
        <DuniaKereta frame={frame} t={t} palangAt={(u) => palangFor([], u)} kereta={kereta} views={views}>
          <Gerbong tl={tl} t={t} />
          <Tandon tl={tl} t={t} frame={frame} />
        </DuniaKereta>
      )}
    </>
  );
};

// ------------------------------------------------------------------ text on screen
const stroke = {WebkitTextStroke: '10px #000', paintOrder: 'stroke fill' as const};
const titik = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const Overlay: React.FC<{tl: TL; fps: number}> = ({tl, fps}) => {
  const frame = useCurrentFrame(), t = frame / fps;
  const onStage = t >= tl.at(1) - 0.1 && t < tl.at(2) - 0.1;
  const pop = (from: number) => (t < from ? 0 : spring({frame: frame - Math.round(from * fps), fps, config: {damping: 9, stiffness: 190}}));
  const text = (s: string, size: number, color: string, extra: React.CSSProperties = {}) => (
    <div style={{fontFamily: 'Anton', fontSize: size, color, lineHeight: 1.05, textAlign: 'center', letterSpacing: 2, ...stroke, ...extra}}>{s}</div>
  );
  const liter = Math.round(tl.fill(t) * 110000 / 100) * 100;
  const out = 1 - ramp(t, tl.E - 0.6, 0.5);
  const l35 = pop(tl.lab35) * out, l18 = pop(tl.lab18) * out, x2 = pop(tl.lab18 + 1.0) * out;
  const blink = Math.floor(frame / 6) % 2 === 0 ? 1 : 0.55;
  const s1 = onStage ? pop(tl.T1) : 0, s2 = onStage ? pop(tl.T2) : 0, s3 = onStage ? pop(tl.T3) : 0;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {!onStage && (
        <div style={{position: 'absolute', top: 250, right: 56, background: 'rgba(12,16,22,0.72)', borderRadius: 24, padding: '8px 28px',
          display: 'flex', alignItems: 'baseline', gap: 16}}>
          <span style={{fontFamily: 'Anton', fontSize: 84, color: '#6fc8ff', minWidth: 300, textAlign: 'right'}}>{titik(liter)}</span>
          <span style={{fontFamily: 'Anton', fontSize: 40, color: '#e8e2d0', letterSpacing: 2}}>LITER</span>
        </div>
      )}
      {onStage && (
        <div style={{position: 'absolute', top: 170, width: '100%'}}>
          {s1 > 0.01 && <div style={{transform: `scale(${s1})`}}>{text('110.000 LITER', 110, '#6fc8ff')}</div>}
          {s2 > 0.01 && <div style={{transform: `scale(${s2})`, marginTop: 6}}>{text('110 TON', 150, '#ffffff')}{text('1 liter = 1 kg', 52, '#c9d3dc', {letterSpacing: 1})}</div>}
        </div>
      )}
      {onStage && s3 > 0.01 && (
        <div style={{position: 'absolute', top: 1420, width: '100%', transform: `scale(${s3})`}}>
          {text('= 1.800', 230, '#FFD400')}
          {text('PENUMPANG', 130, '#FFD400')}
        </div>
      )}
      {!onStage && t > tl.at(2) - 0.1 && (
        <div style={{position: 'absolute', top: 420, width: '100%', display: 'flex', justifyContent: 'center', gap: 40}}>
          {l35 > 0.01 && (
            <div style={{transform: `scale(${l35})`, background: `rgba(${Math.round(150 * blink + 40)},20,20,0.85)`, borderRadius: 26, padding: '6px 34px', textAlign: 'center'}}>
              <div style={{fontFamily: 'Anton', fontSize: 130, color: '#fff', lineHeight: 1.1}}>35 T</div>
              <div style={{fontFamily: 'Anton', fontSize: 40, color: '#ffd6d0', letterSpacing: 2}}>PER GANDAR</div>
            </div>
          )}
          {l18 > 0.01 && (
            <div style={{transform: `scale(${l18})`, background: 'rgba(20,120,60,0.85)', borderRadius: 26, padding: '6px 34px', textAlign: 'center'}}>
              <div style={{fontFamily: 'Anton', fontSize: 130, color: '#fff', lineHeight: 1.1}}>18 T</div>
              <div style={{fontFamily: 'Anton', fontSize: 40, color: '#d6ffe0', letterSpacing: 2}}>BATAS REL</div>
            </div>
          )}
        </div>
      )}
      {!onStage && x2 > 0.01 && (
        <div style={{position: 'absolute', top: 700, width: '100%', transform: `scale(${x2})`}}>{text('≈ 2× LIPAT', 110, '#ff5a4a')}</div>
      )}
    </AbsoluteFill>
  );
};

export const GerbongKrlDiisiAir: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const at = (s: number) => Math.max(0, Math.round(s * fps));
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={frame / fps} tl={tl} />
      </ThreeCanvas>
      <Overlay tl={tl} fps={fps} />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.3} /></Sequence>
      {/* line 1: the water pouring in, the springs creaking on the key word */}
      <Sequence from={2}><Audio src={staticFile('sfx/splash.wav')} volume={0.4} /></Sequence>
      <Sequence from={at(tl.key(0))}><Audio src={staticFile('sfx/metal.wav')} volume={0.35} /></Sequence>
      {/* line 2: the litres, the tons on the key word, the answer */}
      <Sequence from={at(tl.T1)}><Audio src={staticFile('sfx/pop.wav')} volume={0.35} /></Sequence>
      <Sequence from={at(tl.T2)}><Audio src={staticFile('sfx/hit.wav')} volume={0.45} /></Sequence>
      <Sequence from={at(tl.T3)}><Audio src={staticFile('sfx/correct.wav')} volume={0.4} /></Sequence>
      {/* line 3: the red axle load, the door opening and the water out on the key word, the pipe again */}
      <Sequence from={at(tl.lab35)}><Audio src={staticFile('sfx/wrong.wav')} volume={0.3} /></Sequence>
      <Sequence from={at(tl.D0)}><Audio src={staticFile('sfx/splash.wav')} volume={0.5} /></Sequence>
      <Sequence from={at(tl.D0 + 3.1)}><Audio src={staticFile('sfx/slam.wav')} volume={0.2} /></Sequence>
      {[1, 2].map((i) => <Sequence key={`w${i}`} from={at(naskah.lines[i].at - 0.1)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.15} /></Sequence>)}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
