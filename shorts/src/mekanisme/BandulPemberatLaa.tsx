import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Coach, Lead, RAIL_Y, SPEC, WHEEL_R} from '../worlds/rel/trains';
import {G, Naskah, Path, Rail, Rod, Sky, TOP, captionLines, viewsOf} from './dunia';
import {DuniaKereta, JALUR2, Kereta, palangFor, path1, path2} from './duniaKereta';

// Balance weights: the automatic tensioner at the end of every span of overhead wire. The wire runs onto a small drum
// on a big wheel at an anchor mast; a stack of concrete discs hangs from the big wheel (1:3). Heat lengthens the wire,
// the weights sink; cold shortens it, they rise; the pull stays the same and the wire stays straight.
// 1 hook beside the rice fields: low by an anchor mast, the disc stack sinking and its wheel turning, a KRL rushing at
//   the lens behind it; the camera climbs to the wheel as the stack slides down again on the key word.
// 2 the dark stage, a diorama: the wire bolted dead at both ends, the thermometer climbs, the wire sags between the
//   masts, the pantograph of a passing KRL loses contact after each mast, small blue sparks: MELENDUT.
// 3 the dark stage: the anchor mast, big; the bolt goes, the wheel and the weights scale in, yellow force arrows.
// 4 the kampung anchor (west of track 2) in a day-night timelapse, twice: weights down at noon, up at night, two rulers
//   (x1 at the wire's end, x3 at the stack), a green dashed line on the wire: still straight.
// 5 a KRL leaves the station south, the camera rides behind its pantograph on the straight wire, then cranes up and
//   over to the hook's anchor and ends on the hook's opening view (the loop), the train rushing at the lens.

const S2: V3 = [5000, 0, 0];      // the stage diorama (shot 2)
const S3: V3 = [5000, 0, 400];    // the stage model (shot 3)
const KRL = SPEC.krl, UNIT = KRL.carL + 0.8;
const krlLen = (units: number) => units * KRL.carL + (units - 1) * 0.8;
const KLEN = krlLen(6);
const V = 20;                          // drawn train speed, m/s
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerpC = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.min(Math.max(k, 0), 1)).getHexString();

// the two anchors in the world: A by the rice fields (hook, ending), B by the kampung (timelapse); yaw turns the wire
// (local -z) towards the line's contact wire 25 m away
const ANCHOR_A = {p: [4.4, 0, -100] as V3, yaw: 0.175, L: 25.4};
const ANCHOR_B = {p: [-9.6, 0, 50] as V3, yaw: -0.197, L: 25.5};
const toWorld = (a: {p: V3; yaw: number}, v: V3): V3 =>
  [a.p[0] + v[0] * Math.cos(a.yaw) + v[2] * Math.sin(a.yaw), v[1], a.p[2] - v[0] * Math.sin(a.yaw) + v[2] * Math.cos(a.yaw)];

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length;
  // the ending train: stands in the station, pulls out south and reaches the hook's frame-0 spot at the very end
  const FRONT0 = 72, T0 = at(4) + 0.8, D = Math.max(L - T0, 4), u1 = 0.6 * D, dist = V * D - V * u1 / 2, s0 = FRONT0 - dist;
  const endFront = (t: number) => {
    const u = Math.max(t - T0, 0);
    return u < u1 ? s0 + V / u1 / 2 * u * u : s0 + V * u1 / 2 + V * (u - u1);
  };
  const crossAt = (f: (t: number) => number, a: number, b: number) => { for (let t = a; t < b; t += 0.05) if (f(t) >= 0) return t; return undefined; };
  const kereta: (Kereta & {cross?: number; dari?: number; sampai?: number})[] = [
    {jalur: 1, len: KLEN, front: (t) => FRONT0 + V * t, cross: -FRONT0 / V, sampai: at(1)},            // hook: rushing at the camera by anchor A
    {jalur: 2, len: KLEN, front: (t) => V * (t - 11) - 95, dari: 6, sampai: at(1)},                    // hook: the other way, behind the mast
    {jalur: 1, len: KLEN, front: endFront, dari: at(4) - 0.2, cross: crossAt(endFront, at(4), L + 30)}, // the ending
  ];
  const palang = (t: number) => palangFor(kereta.flatMap((k) => (k.cross === undefined ? [] : [{front: k.front, len: k.len, at: k.cross}])), t);
  const ada = (t: number) => kereta.filter((k) => t >= (k.dari ?? -Infinity) && t < (k.sampai ?? Infinity));
  // the day-night cycle of shot 4: 0 night, 1 noon; two full cycles over the line, from a cool dawn
  const c0 = at(3) + 0.3, P = Math.max((at(4) - 0.1 - c0) / 2, 4);
  const siang = (t: number) => 0.5 - 0.5 * Math.cos(2 * Math.PI * Math.max(t - c0, 0) / P);
  return {at, key, length: L, kereta, ada, palang, endFront, siang,
    // anchor A in the hook: the stack slides at once, and again on the key word; in the ending it rises back to 0
    dropA: (t: number) => t < at(1) ? 0.5 * ramp(t, 0.1, 1.5) + 0.65 * ramp(t, key(0) - 0.2, 2.6) + 0.012 * Math.max(t - key(0) - 2.4, 0)
      : 0.8 * (1 - ramp(t, at(4), L - 0.5 - at(4))),
    // the diorama: the heat, the sag
    panas: (t: number) => ramp(t, key(1) - 0.6, 3.0),
    // the stage model: the bolt goes, the wheel and weights come in on the key word, the arrows after
    pasang: (t: number) => ramp(t, key(2) - 0.1, 1.0),
    panah: (t: number) => ramp(t, key(2) + 2.2, 0.8)};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ a KRL with diamond pantographs on the real wire
// The pantograph's head reaches the contact wire (world y 5.5); headY (world) can drop it for the sagging diorama.
const Panto: React.FC<{headY: number; glow?: number}> = ({headY, glow = 0}) => {
  const yb = 5.12, yh = headY - 0.086 - 0.06, arm = 0.95, half = (yh - yb) / 2, w = Math.sqrt(Math.max(arm * arm - half * half, 0.01));
  const ym = yb + half;
  return (
    <group>
      {[[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]].map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 4.95, z]}>
          {[0, 1, 2].map((k) => <mesh key={k} position={[0, k * 0.06, 0]}><cylinderGeometry args={[0.07, 0.07, 0.03, 12]} /><meshStandardMaterial color="#e8e2d6" roughness={0.4} /></mesh>)}
        </group>
      ))}
      <mesh position={[0, 5.08, 0]}><boxGeometry args={[1.5, 0.06, 1.2]} /><meshStandardMaterial color="#3a3d42" metalness={0.6} roughness={0.4} /></mesh>
      {[-0.45, 0.45].map((z) => (
        <group key={z}>
          <Rod a={[-0.3, yb, z]} b={[-w, ym, z]} r={0.035} c="#c4382c" />
          <Rod a={[-w, ym, z]} b={[-0.12, yh, z]} r={0.03} c="#c4382c" />
          <Rod a={[0.3, yb, z]} b={[w, ym, z]} r={0.035} c="#c4382c" />
          <Rod a={[w, ym, z]} b={[0.12, yh, z]} r={0.03} c="#c4382c" />
        </group>
      ))}
      <Rod a={[-w, ym, -0.45]} b={[-w, ym, 0.45]} r={0.025} c="#55595f" />
      <Rod a={[w, ym, -0.45]} b={[w, ym, 0.45]} r={0.025} c="#55595f" />
      {/* the head: a bar across the track, carbon strip on top, horns curling down at both ends */}
      <mesh position={[0, yh + 0.02, 0]}><boxGeometry args={[0.24, 0.05, 1.5]} /><meshStandardMaterial color="#454b52" metalness={0.6} roughness={0.35} /></mesh>
      <mesh position={[0, yh + 0.055, 0]}><boxGeometry args={[0.12, 0.03, 1.3]} />
        <meshStandardMaterial color="#1c1c1e" emissive="#6fd8ff" emissiveIntensity={glow} roughness={0.6} /></mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[0, yh - 0.17, sd * 0.75]} rotation={[0, Math.PI / 2, sd > 0 ? 0 : Math.PI]}>
          <torusGeometry args={[0.2, 0.02, 6, 16, Math.PI / 2]} /><meshStandardMaterial color="#454b52" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
};

const KRLTrain: React.FC<{path: Path; front: number; frame: number; units?: number; pans?: number[]; headY?: (s: number) => number; glow?: number}> =
  ({path, front, frame, units = 6, pans = [1, 4], headY = () => 5.5, glow = 0}) => (
    <>
      {Array.from({length: units}, (_, i) => {
        const f = front - i * UNIT, a = path(f - 3.2), b = path(f - KRL.carL + 3.2);
        const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, yaw = Math.atan2(a.x - b.x, b.z - a.z);
        return (
          <group key={i} position={[cx, TOP + 0.146 - RAIL_Y, cz]} rotation={[0, Math.PI / 2 - yaw, 0]}>
            {i === 0 ? <Lead s={KRL} front={KRL.carL / 2} spin={f / WHEEL_R} lit={false} frame={frame} roll={0} />
              : <Coach s={KRL} x={0} spin={f / WHEEL_R} lit={false} pan={false} frame={frame} roll={0} />}
            {pans.includes(i) && <Panto headY={headY(f - KRL.carL / 2)} glow={glow} />}
          </group>
        );
      })}
    </>
  );

// ------------------------------------------------------------------ labels and arrows
const Label: React.FC<{text: string; p: V3; h: number; c: string; bg?: string}> = ({text, p, h, c, bg = 'rgba(10,16,24,0.72)'}) => {
  const tex = useMemo(() => {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 160;
    const g = cv.getContext('2d')!;
    g.font = 'bold 104px sans-serif';
    const w = Math.min(g.measureText(text).width + 60, 512);
    g.fillStyle = bg;
    g.beginPath(); g.roundRect((512 - w) / 2, 14, w, 132, 30); g.fill();
    g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 84);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text, c, bg]);
  return <sprite position={p} scale={[h * 3.2, h, 1]}><spriteMaterial map={tex} toneMapped={false} depthTest={false} transparent /></sprite>;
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

// ------------------------------------------------------------------ the tensioner on its anchor mast (local frame)
// Mast at the origin (I-beam, guyed backwards to +z), a big wheel (r 0.62) with a small drum (r 0.2) on one axle at
// y 5.6 out at z -0.9: the contact wire leaves the drum's underside towards -z, the rope leaves the big wheel's -z side
// and drops to a stack of ten concrete discs riding two guide tubes. drop: how far the stack has sunk (m); the wire's
// end moves a third of that towards the mast.
const WY = 5.6, WZ = -0.9, RB = 0.62, RD = 0.2, SZ = WZ - RB, TOP0 = 3.9, N = 10, DH = 0.14;
const steel = <meshStandardMaterial color="#9aa1a8" metalness={0.65} roughness={0.4} />;
const Penegang: React.FC<{drop: number; L: number; endY?: number; show?: number; bolt?: number; lit?: number; rope?: number;
  rulers?: number; arrows?: number; straight?: number}> = ({drop, L, endY = 5.5, show = 1, bolt = 0, lit = 0, rope = 0, rulers = 0, arrows = 0, straight = 0}) => {
  const phi = -drop / RB, yTop = TOP0 - drop, dx = drop / 3;
  const s = Math.max(show, 0.001);
  const wireStart: V3 = bolt > 0.5 ? [0, 5.4, -0.18] : [RD, WY - RD, WZ];
  const wireDir = new THREE.Vector3(0, endY - wireStart[1], -L - wireStart[2]);
  const along = (z: number): V3 => {  // a point on the wire at local z
    const k = (z - wireStart[2]) / wireDir.z;
    return [wireStart[0] * (1 - k), wireStart[1] + wireDir.y * k, z];
  };
  const mark = along(-2.45 + dx), ins = along(-3.6 + dx);
  const discC = lerpC('#a19f98', '#ff9a3c', lit);
  return (
    <group>
      {/* foundation, I-beam mast, cap, guy wire to its ground anchor */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow><boxGeometry args={[1.1, 0.5, 1.1]} /><meshStandardMaterial color="#8d8a84" roughness={0.95} /></mesh>
      <mesh position={[0, 3.85, 0]} castShadow><boxGeometry args={[0.05, 7.2, 0.3]} />{steel}</mesh>
      {[-0.15, 0.15].map((z) => <mesh key={z} position={[0, 3.85, z]} castShadow><boxGeometry args={[0.32, 7.2, 0.03]} />{steel}</mesh>)}
      <mesh position={[0, 7.48, 0]}><boxGeometry args={[0.4, 0.06, 0.4]} />{steel}</mesh>
      <Rod a={[0, 7.1, 0.16]} b={[0, 0.25, 4.6]} r={0.022} c="#3b3b3b" />
      <mesh position={[0, 0.15, 4.6]}><boxGeometry args={[0.5, 0.3, 0.5]} /><meshStandardMaterial color="#8d8a84" roughness={0.95} /></mesh>
      {/* the bracket that carries the axle */}
      {[-0.17, 0.17].map((x) => (
        <group key={x}>
          <mesh position={[x, WY, (WZ - 0.15) / 2]}><boxGeometry args={[0.03, 0.2, Math.abs(WZ) + 0.15]} />{steel}</mesh>
          <Rod a={[x, WY - 0.85, -0.16]} b={[x, WY - 0.08, WZ + 0.05]} r={0.025} c="#9aa1a8" />
        </group>
      ))}
      <mesh position={[0.05, WY, WZ]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 0.56, 10]} />{steel}</mesh>
      {/* dead end: the wire bolted to the mast (red), before the tensioner comes */}
      {bolt > 0.01 && (
        <group>
          <mesh position={[0, 5.4, -0.2]}><boxGeometry args={[0.34, 0.34, 0.06]} />
            <meshStandardMaterial color="#e0262c" emissive="#ff2a1a" emissiveIntensity={0.6} transparent opacity={bolt} /></mesh>
          {[-0.09, 0.09].flatMap((x) => [-0.09, 0.09].map((y) => (
            <mesh key={`${x}${y}`} position={[x, 5.4 + y, -0.25]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.03, 0.03, 0.06, 6]} />
              <meshStandardMaterial color="#e8e8e8" transparent opacity={bolt} /></mesh>
          )))}
        </group>
      )}
      {show > 0.01 && <group>
        {/* the wheel: rim, six spokes, hub, a yellow mark on the rim, the copper drum that winds the wire */}
        <group position={[0, WY, WZ]} scale={s}>
          <group rotation={[phi, 0, 0]}>
            <mesh rotation={[0, Math.PI / 2, 0]} castShadow><torusGeometry args={[RB, 0.05, 10, 40]} />
              <meshStandardMaterial color={lerpC('#b9bec4', '#ffd23a', rope * 0.6)} emissive="#ffb000" emissiveIntensity={rope * 0.5} metalness={0.7} roughness={0.3} /></mesh>
            {[0, 1, 2, 3, 4, 5].map((k) => (
              <group key={k} rotation={[k * Math.PI / 3, 0, 0]}><mesh position={[0, RB / 2, 0]}><boxGeometry args={[0.04, RB, 0.06]} />{steel}</mesh></group>
            ))}
            <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.11, 0.11, 0.2, 16]} /><meshStandardMaterial color="#5d6168" metalness={0.7} roughness={0.35} /></mesh>
            <mesh position={[0.03, RB - 0.02, 0]}><boxGeometry args={[0.08, 0.1, 0.1]} /><meshStandardMaterial color="#ffd23a" emissive="#ffb000" emissiveIntensity={0.5} /></mesh>
            <mesh position={[RD, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[RD, RD, 0.16, 20]} /><meshStandardMaterial color="#b87333" metalness={0.75} roughness={0.3} /></mesh>
            {[-0.05, 0, 0.05].map((x) => <mesh key={x} position={[RD + x, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[RD + 0.01, 0.012, 6, 24]} /><meshStandardMaterial color="#8a4f22" metalness={0.7} roughness={0.35} /></mesh>)}
            {[-1, 1].map((sd) => <mesh key={sd} position={[RD + sd * 0.09, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[RD + 0.06, RD + 0.06, 0.02, 20]} />{steel}</mesh>)}
          </group>
        </group>
        {/* the rope from the big wheel down to the stack's yoke */}
        <Rod a={[0, WY, SZ]} b={[0, yTop + 0.3, SZ]} r={0.022} c={rope > 0.3 ? '#ffd23a' : '#2f2f2f'} glow={0} />
        {rope > 0.01 && <mesh position={[0, (WY + yTop + 0.3) / 2, SZ]}><cylinderGeometry args={[0.05, 0.05, WY - yTop - 0.3, 8]} />
          <meshBasicMaterial color="#ffd23a" transparent opacity={0.35 * rope} toneMapped={false} /></mesh>}
        {/* guide tubes clamped to the mast, the yoke and the stack of discs */}
        {[-0.38, 0.38].map((dz) => <mesh key={dz} position={[0, 2.75, SZ + dz]}><cylinderGeometry args={[0.035, 0.035, 4.5, 10]} />{steel}</mesh>)}
        {[0.7, 4.8].map((y) => <mesh key={y} position={[0, y, (SZ - 0.38 - 0.15) / 2]}><boxGeometry args={[0.05, 0.05, Math.abs(SZ - 0.38) - 0.15]} />{steel}</mesh>)}
        <group position={[0, yTop, SZ]} scale={s}>
          <mesh position={[0, 0.12, 0]}><boxGeometry args={[0.12, 0.08, 0.86]} /><meshStandardMaterial color="#5d6168" metalness={0.6} roughness={0.4} /></mesh>
          <mesh position={[0, 0.24, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.07, 0.018, 6, 14]} /><meshStandardMaterial color="#5d6168" metalness={0.6} roughness={0.4} /></mesh>
          {[-0.38, 0.38].map((dz) => <mesh key={dz} position={[0, 0.12, dz]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.05, 0.015, 6, 12]} />{steel}</mesh>)}
          <mesh position={[0, -N * DH / 2, 0]}><cylinderGeometry args={[0.03, 0.03, N * DH + 0.2, 8]} />{steel}</mesh>
          {Array.from({length: N}, (_, i) => (
            <group key={i} position={[0, -0.07 - i * DH, 0]}>
              <mesh castShadow receiveShadow><cylinderGeometry args={[0.285, 0.3, 0.12, 30]} />
                <meshStandardMaterial color={discC} emissive="#ff7a1a" emissiveIntensity={lit * 0.55} roughness={0.85} /></mesh>
              <mesh position={[0, 0.062, 0]}><cylinderGeometry args={[0.22, 0.285, 0.006, 30]} /><meshStandardMaterial color={lerpC('#b6b4ad', '#ffb15c', lit)} roughness={0.9} /></mesh>
            </group>
          ))}
        </group>
      </group>}
      {/* the contact wire, an insulator string and a red clamp on it: they move with the wire's end */}
      <Rod a={wireStart} b={[0, endY, -L]} r={0.03} c="#b87333" />
      {straight > 0.01 && Array.from({length: Math.floor(L / 0.8)}, (_, k) => along(-1.2 - k * 0.8)).map((p, k) => (
        <mesh key={k} position={[p[0], p[1] + 0.09, p[2]]}><boxGeometry args={[0.05, 0.05, 0.4]} />
          <meshBasicMaterial color="#3dff7a" transparent opacity={straight} toneMapped={false} /></mesh>
      ))}
      {bolt < 0.5 && (
        <>
          <group position={ins}>
            {[0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[0, 0, -k * 0.11]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.09, 0.09, 0.03, 14]} /><meshStandardMaterial color="#7a3b2a" roughness={0.4} /></mesh>)}
          </group>
          <mesh position={mark}><boxGeometry args={[0.12, 0.16, 0.12]} /><meshStandardMaterial color="#e0262c" emissive="#ff2a1a" emissiveIntensity={0.8 * rulers} /></mesh>
        </>
      )}
      {/* the two rulers: x1 under the wire's end, x3 beside the stack, the same number of ticks on each */}
      {rulers > 0.01 && (
        <group>
          <mesh position={[0, 5.12, -2.2]}><boxGeometry args={[0.03, 0.06, 0.8]} /><meshStandardMaterial color="#f4f4f0" emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
          {Array.from({length: 6}, (_, k) => <mesh key={k} position={[0, 5.2, -1.95 - k * 0.1]}><boxGeometry args={[0.03, 0.13, 0.015]} /><meshBasicMaterial color="#f4f4f0" /></mesh>)}
          <mesh position={[0.1, 3.15, SZ - 0.62]}><boxGeometry args={[0.03, 1.8, 0.07]} /><meshStandardMaterial color="#f4f4f0" emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
          {Array.from({length: 6}, (_, k) => <mesh key={k} position={[0.1, 3.9 - k * 0.3, SZ - 0.62]}><boxGeometry args={[0.035, 0.025, 0.18]} /><meshBasicMaterial color="#f4f4f0" /></mesh>)}
          <mesh position={[0.1, yTop + 0.12, SZ - 0.5]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.08, 0.2, 3]} /><meshBasicMaterial color="#3dff7a" toneMapped={false} /></mesh>
          <Label text="×1" p={[0.3, 5.75, -2.3]} h={0.38} c="#ffffff" />
          <Label text="×3" p={[0.3, 4.4, SZ - 0.75]} h={0.38} c="#3dff7a" />
        </group>
      )}
      {arrows > 0.01 && (
        <group scale={arrows}>
          <Arrow from={[0, yTop - N * DH - 0.12, SZ]} dir={[0, -1, 0]} len={1.1} c="#ffd23a" />
          <Arrow from={[0.1, 5.75, -3.1]} dir={[0, 0, 1]} len={1.3} c="#ffd23a" />
        </group>
      )}
      {lit > 0.01 && <pointLight position={[1.2, yTop - 0.5, SZ]} intensity={4 * lit} distance={4} color="#ffb060" />}
    </group>
  );
};

// ------------------------------------------------------------------ the stage: the dark room
const Room: React.FC<{at: V3; r?: number}> = ({at, r = 70}) => (
  <group position={at}>
    <mesh><sphereGeometry args={[r, 32, 16]} /><meshBasicMaterial color="#0f1d2b" side={THREE.BackSide} fog={false} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow><circleGeometry args={[r * 0.9, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
    <gridHelper args={[r * 1.6, 80, '#24435f', '#1c3449']} position={[0, -0.01, 0]} />
  </group>
);

// shot 2's diorama: a short track, masts on the far side every 14 m, the wire bolted dead at both ends (red)
const pathS: Path = (s) => ({x: S2[0], z: S2[2] - s, yaw: 0});
const SUP = [-35, -21, -7, 7, 21, 35];
const DY = 6.1;  // the diorama's wire hangs a little higher than the world's, so its sag clears the KRL roof
const sagAt = (z: number, sag: number) => { const u = (((z + 35) % 14) + 14) % 14 / 14; return DY - sag * 0.7 * 4 * u * (1 - u); };
const dioFront = (tl: TL, t: number) => -18 + 3.3 * (t - tl.at(1));   // the KRL creeps through the diorama
const gapAt = (z: number, sag: number) => {  // after each mast the pantograph bounces off the sagging wire
  const past = SUP.map((m) => m - z).filter((d) => d > 0);
  const d = past.length ? Math.min(...past) : 99;
  return sag * 0.32 * Math.exp(-d / 2.2) * Math.min(d / 0.4, 1);
};
const Diorama: React.FC<{t: number; frame: number; tl: TL}> = ({t, frame, tl}) => {
  const sag = tl.panas(t);
  const sleepers = useMemo(() => Array.from({length: 130}, (_, i) => ({p: [S2[0], TOP - 0.08, S2[2] - 42 + i * 0.65] as V3, s: [2.6, 1, 1] as V3})), []);
  const tube = useMemo(() => {
    const pts = Array.from({length: 141}, (_, i) => { const z = -35 + i * 0.5; return new THREE.Vector3(0, sagAt(z, sag), z); });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 280, 0.035, 6, false);
  }, [sag]);
  const front = dioFront(tl, t), sp = front - KRL.carL / 2, zp = -sp;  // the pantograph rides on the lead car's middle
  const gap = gapAt(zp, sag), head = sagAt(zp, sag) - gap;
  const spark = gap > 0.05 && rand(Math.floor(frame / 3)) > 0.35;
  return (
    <group>
      <Room at={S2} />
      <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial color="#6b5a4a" roughness={0.9} /></Many>
      <mesh position={[S2[0], 0.12, S2[2]]} receiveShadow><boxGeometry args={[5, 0.24, 85]} /><meshStandardMaterial color="#3b3a38" roughness={1} /></mesh>
      {[-G / 2, G / 2].map((o) => <Rail key={o} path={pathS} o={() => o} s1={-42} s2={42} step={1000} />)}
      <group position={S2}>
        {SUP.map((z) => {
          const end = Math.abs(z) === 35;
          return (
            <group key={z} position={[-2.8, 0, z]}>
              <mesh position={[0, 3.9, 0]} castShadow><boxGeometry args={[0.3, 7.8, 0.3]} /><meshStandardMaterial color="#8d949b" metalness={0.6} roughness={0.45} /></mesh>
              {!end && <mesh position={[1.45, DY + 1.1, 0]}><boxGeometry args={[3.2, 0.1, 0.1]} /><meshStandardMaterial color="#a9afb5" metalness={0.6} roughness={0.4} /></mesh>}
              {!end && <Rod a={[0.1, DY - 0.5, 0]} b={[2.8, DY, 0]} r={0.035} c="#a9afb5" />}
              {!end && <mesh position={[2.8, DY + 0.55, 0]}><boxGeometry args={[0.02, 1.1, 0.02]} /><meshStandardMaterial color="#3a3a3a" /></mesh>}
              {end && (
                <group>
                  <Rod a={[0.15, DY, 0]} b={[2.8, DY, 0]} r={0.035} c="#b87333" />
                  <mesh position={[0.2, DY, 0]}><boxGeometry args={[0.1, 0.5, 0.5]} /><meshStandardMaterial color="#e0262c" emissive="#ff2a1a" emissiveIntensity={0.9} /></mesh>
                  {[-0.12, 0.12].flatMap((y) => [-0.12, 0.12].map((dz) => <mesh key={`${y}${dz}`} position={[0.27, DY + y, dz]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.045, 0.045, 0.08, 6]} /><meshStandardMaterial color="#f0f0f0" /></mesh>))}
                </group>
              )}
            </group>
          );
        })}
        <mesh geometry={tube}><meshStandardMaterial color={lerpC('#c07a3a', '#ff5a3a', sag)} emissive="#ff3a1a" emissiveIntensity={sag * 0.5} metalness={0.6} roughness={0.35} /></mesh>
        {/* where the wire should be: a faint straight line */}
        {sag > 0.02 && Array.from({length: 70}, (_, k) => <mesh key={k} position={[0, DY, -34.5 + k]}><boxGeometry args={[0.03, 0.03, 0.5]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.45 * sag} /></mesh>)}
        {spark && (
          <group position={[0, head + gap / 2, zp + (rand(frame) - 0.5) * 0.6]}>
            {[0, 1, 2, 3].map((k) => <mesh key={k} position={[(rand(frame + k) - 0.5) * 0.3, (rand(frame * 3 + k) - 0.5) * gap, (rand(frame * 7 + k) - 0.5) * 0.3]}>
              <sphereGeometry args={[0.04 + rand(frame + k * 5) * 0.06, 6, 5]} /><meshBasicMaterial color="#bfe8ff" toneMapped={false} /></mesh>)}
            <pointLight intensity={8} distance={5} color="#6fb6ff" />
          </group>
        )}
      </group>
      <KRLTrain path={pathS} front={front} frame={frame} units={2} pans={[0]} headY={(s) => sagAt(-s, sag) - gapAt(-s, sag)} />
      <pointLight position={[S2[0] + 6, 9, S2[2] + zp - 4]} intensity={30} distance={30} color="#fff4e6" />
    </group>
  );
};

// shot 3's model: the anchor mast, big, the wire running away to an ordinary mast
const Model: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const k = tl.pasang(t), a = tl.panah(t);
  const drop = 0.75 * k + 0.35 * Math.sin((t - tl.key(2)) * 0.9) * ramp(t, tl.key(2) + 1, 1.5);
  return (
    <group>
      <Room at={S3} r={40} />
      <group position={S3}>
        <Penegang drop={drop} L={14} endY={5.5} show={k} bolt={1 - k} lit={k * 0.6} rope={a} arrows={a} />
        <group position={[0, 0, -14]}>
          <mesh position={[-2.4, 3.6, 0]} castShadow><boxGeometry args={[0.3, 7.2, 0.3]} /><meshStandardMaterial color="#8d949b" metalness={0.6} roughness={0.45} /></mesh>
          <Rod a={[-2.3, 5.0, 0]} b={[0, 5.5, 0]} r={0.035} c="#a9afb5" />
        </group>
        {a > 0.01 && <Label text="TARIKAN" p={[0.2, 4.85, -2.9]} h={0.45} c="#ffd23a" />}
        {a > 0.01 && <Label text="BERAT" p={[0.6, 1.0, SZ]} h={0.5} c="#ffd23a" />}
        <pointLight position={[3, 7, 2]} intensity={40} distance={20} color="#fff4e6" />
        <pointLight position={[3, 2, -3]} intensity={14} distance={14} color="#7fb6ff" />
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ cameras: one shot per line, moving all through it
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean; lapse?: boolean};
const hookShot = (tl: TL, t: number): Shot => {
  // low by anchor A looking up the line: the stack in front, the KRL rushing in; then up to the wheel and the stack
  const camA: V3 = [3.4, 1.8 + 0.25 * Math.min(t / 2, 1), -110 + 1.5 * Math.min(t / 2, 1)], atA: V3 = [1.2, 3.2, -80];
  const w = ramp(t, 3.0, 4.0), orbit = Math.max(t - 7, 0) * 0.035;
  // side-on to the wheel (the anchor's local +x), drifting round towards the wire
  const camB = toWorld(ANCHOR_A, [7.4 * Math.cos(orbit), 4.3 + 0.05 * Math.max(t - 7, 0), -1.4 - 7.4 * Math.sin(orbit)]);
  const atB = toWorld(ANCHOR_A, [0, 3.9, -1.5]);
  return {cam: mix(camA, camB, w), at: mix(atA, atB, w), fov: 54 - 4 * w, shadow: 40};
};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (o: V3, v: V3): V3 => add(o, v);
  return [
    // 1 hook
    {from: 0, look: (_u, t) => hookShot(tl, t)},
    // 2 the diorama: riding beside the pantograph, looking down the line of spans ahead
    {from: tl.at(1) - 0.1, look: (u, t) => {
      const zp = -(dioFront(tl, t) - KRL.carL / 2);
      return {cam: st(S2, [5.0 - 0.5 * u, 8.4 + 0.3 * u, zp + 6.5]), at: st(S2, [0, 5.4, zp - 2.5]), fov: 60, shadow: 30, stage: true};
    }},
    // 3 the model: three-quarters from the wheel's side, drifting round
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st(S3, [10.5 - 1.5 * u, 4.6 + 0.8 * u, 1.5 - 3.5 * u]), at: st(S3, [0, 3.8, -1.2 - 0.5 * u]), fov: 46, shadow: 14, stage: true})},
    // 4 anchor B by the kampung, from between the tracks, the timelapse
    {from: tl.at(3) - 0.1, look: (u) => {
      const c = toWorld(ANCHOR_B, [0.3, 3.8, -1.4]);
      return {cam: [1.2 - 0.8 * u, 4.6 + 0.5 * u, c[2] - 4.5 + 5.0 * u], at: c, fov: 44, shadow: 30, lapse: true};
    }},
    // 5 behind the ending KRL's pantograph out of the station, then craning up and over to the hook's opening view
    {from: tl.at(4) - 0.1, look: (_u, t) => {
      const zp = -(tl.endFront(t) - UNIT - KRL.carL / 2);
      const A: Shot = {cam: [-1.0, 7.3, zp + 6.5], at: [0.1, 5.0, zp - 5], fov: 46, shadow: 60};
      const w0 = tl.key(4) + 2.2, w = ramp(t, w0, Math.max(tl.length - 0.5 - w0, 1)), H = hookShot(tl, 0);
      // the look swings from the pantograph onto anchor A's weights, then settles on the hook's view up the line
      const P = toWorld(ANCHOR_A, [0, 3.6, -1.5]);
      const look = w < 0.6 ? mix(A.at, P, smooth(w / 0.6)) : mix(P, H.at, smooth((w - 0.6) / 0.4));
      return {cam: add(mix(A.cam, H.cam, w), [0, 16 * Math.sin(Math.PI * w), 0]), at: look, fov: 46 + (H.fov - 46) * w, shadow: 60};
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

// the timelapse sky: a dome lerped night -> dusk -> noon, the sun and the moon over the kampung
const LapseSky: React.FC<{d: number; at: V3}> = ({d, at}) => {
  const top = d < 0.5 ? lerpC('#0e1a3a', '#4a5f9a', d * 2) : lerpC('#4a5f9a', '#5d93cf', d * 2 - 1);
  const hor = d < 0.5 ? lerpC('#24345e', '#f08a4a', d * 2) : lerpC('#f08a4a', '#d4e2ec', d * 2 - 1);
  const geo = useMemo(() => new THREE.SphereGeometry(950, 32, 16), []);
  const cols = useMemo(() => {
    const pos = geo.attributes.position, c = new THREE.Color(), a = new THREE.Color(hor), b = new THREE.Color(top), out: number[] = [];
    for (let i = 0; i < pos.count; i++) { c.copy(a).lerp(b, Math.pow(Math.max(pos.getY(i) / 950, 0), 0.6)); out.push(c.r, c.g, c.b); }
    return new THREE.Float32BufferAttribute(out, 3);
  }, [geo, hor, top]);
  geo.setAttribute('color', cols);
  const el = (e: number): V3 => [at[0] - 500 * Math.cos(e), 500 * Math.sin(e) - 20, at[2] + 140];
  return (
    <>
      <mesh geometry={geo}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} /></mesh>
      <mesh position={el(-0.15 + 0.9 * d)}><sphereGeometry args={[22, 20, 14]} /><meshBasicMaterial color={lerpC('#ff8a3a', '#fff4c0', d)} fog={false} toneMapped={false} /></mesh>
      <mesh position={el(0.75 - 0.9 * d)}><sphereGeometry args={[14, 20, 14]} /><meshBasicMaterial color="#e8eef8" fog={false} toneMapped={false} /></mesh>
    </>
  );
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
  const d = shot.lapse ? tl.siang(t) : 1;
  const sunC = shot.lapse ? (d < 0.5 ? lerpC('#7f98d8', '#ffb070', d * 2) : lerpC('#ffb070', '#fff1dc', d * 2 - 1)) : t < tl.at(1) ? '#ffe2b0' : '#fff1dc';
  const fogC = shot.lapse ? (d < 0.5 ? lerpC('#24345e', '#f0a070', d * 2) : lerpC('#f0a070', '#d4e2ec', d * 2 - 1)) : '#d4e2ec';
  const inShot = (i: number) => t >= tl.at(i) - 0.1 && (i === 4 || t < tl.at(i + 1) - 0.1);
  return (
    <>
      {shot.lapse ? <LapseSky d={d} at={f} /> : <Sky />}
      <fog attach="fog" args={[fogC, 150, 1400]} />
      <hemisphereLight args={[shot.lapse ? lerpC('#6a80c0', '#dbe8ff', d) : '#dbe8ff', '#b3a990', shot.lapse ? 0.8 + 0.2 * d : 1.0]} />
      <ambientLight intensity={shot.lapse ? 0.7 + 0.2 * d : shot.stage ? 0.7 : 0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - 60, 30 + 40 * d, f[2] + 45]} target-position={f} intensity={shot.lapse ? 0.9 + 2.5 * d : shot.stage ? 1.6 : 3.4} color={sunC} castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? (inShot(1) ? <Diorama t={t} frame={frame} tl={tl} /> : <Model t={t} tl={tl} />) : (
        <DuniaKereta frame={frame} t={t} palangAt={tl.palang} kereta={tl.ada(t)} views={views}>
          {tl.ada(t).map((k, i) => {
            const fr = k.front(t);
            return fr > -720 && fr - k.len < 720 && <KRLTrain key={i} path={k.jalur === 1 ? path1 : path2} front={fr} frame={frame} />;
          })}
          {/* anchor A: the hook and the ending; anchor B: the timelapse */}
          <group position={ANCHOR_A.p} rotation={[0, ANCHOR_A.yaw, 0]}>
            <Penegang drop={tl.dropA(t)} L={ANCHOR_A.L} lit={inShot(4) ? 0.35 * (1 - ramp(t, tl.length - 2.2, 1.6)) : 0.2 * ramp(t, tl.key(0), 1)} />
          </group>
          <group position={ANCHOR_B.p} rotation={[0, ANCHOR_B.yaw, 0]}>
            <Penegang drop={1.5 * tl.siang(t)} L={ANCHOR_B.L} lit={0.25 + 0.5 * (1 - d)} rope={0.4} rulers={inShot(3) ? ramp(t, tl.at(3) + 0.5, 1) : 0}
              straight={inShot(3) ? ramp(t, tl.key(3), 1) : 0} />
          </group>
        </DuniaKereta>
      )}
    </>
  );
};

// ------------------------------------------------------------------ the overlay: one key word per beat, the thermometer
const KATA = (tl: TL, t: number): {text: string; c: string; at: number} | null => {
  const k = tl.key;
  if (t < tl.at(1) - 0.1) return t >= k(0) ? {text: 'TURUN SENDIRI', c: '#ffd23a', at: k(0)} : null;
  if (t < tl.at(2) - 0.1) return t >= k(1) + 2.2 ? {text: 'MELENDUT', c: '#ff4a3a', at: k(1) + 2.2} : t >= k(1) - 0.5 ? {text: 'MEMANJANG', c: '#ffb04a', at: k(1) - 0.5} : null;
  if (t < tl.at(3) - 0.1) return t >= k(2) + 2.2 ? {text: 'TARIKAN TETAP', c: '#ffd23a', at: k(2) + 2.2} : null;
  if (t < tl.at(4) - 0.1) return t >= k(3) ? (tl.siang(t) >= 0.5 ? {text: 'SIANG TURUN', c: '#ffd23a', at: k(3)} : {text: 'MALAM NAIK', c: '#8fc8ff', at: k(3)}) : null;
  return t >= k(4) ? {text: 'CUMA GRAVITASI', c: '#3dff7a', at: k(4)} : null;
};
const Overlay: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const kata = KATA(tl, t);
  const diorama = t >= tl.at(1) - 0.1 && t < tl.at(2) - 0.1, lapse = t >= tl.at(3) - 0.1 && t < tl.at(4) - 0.1;
  const temp = diorama ? 0.15 + 0.85 * tl.panas(t) : lapse ? tl.siang(t) : 0;
  const deg = Math.round(22 + 26 * temp);
  const pop = kata ? 1 + 0.18 * (1 - Math.min((t - kata.at) / 0.25, 1)) : 1;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', fontFamily: 'sans-serif'}}>
      {kata && <div style={{position: 'absolute', top: 250, width: '100%', textAlign: 'center', fontWeight: 900, fontSize: 104 * pop, color: kata.c,
        textShadow: '0 0 24px rgba(0,0,0,0.6), 0 6px 0 rgba(0,0,0,0.55)', letterSpacing: 2}}>{kata.text}</div>}
      {(diorama || lapse) && (
        <div style={{position: 'absolute', top: 420, left: 70, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10}}>
          {lapse && <div style={{width: 92, height: 92, borderRadius: 46, background: tl.siang(t) >= 0.5 ? '#ffd23a' : '#e8eef8',
            boxShadow: tl.siang(t) >= 0.5 ? '0 0 40px #ffb000' : 'inset -26px -8px 0 #24345e', marginBottom: 12}} />}
          <div style={{width: 46, height: 380, borderRadius: 23, background: 'rgba(255,255,255,0.85)', border: '5px solid #1b2530', position: 'relative', overflow: 'hidden'}}>
            <div style={{position: 'absolute', bottom: 0, width: '100%', height: `${18 + 80 * temp}%`, background: '#e0262c'}} />
          </div>
          <div style={{width: 78, height: 78, borderRadius: 39, background: '#e0262c', border: '5px solid #1b2530', marginTop: -26}} />
          <div style={{fontSize: 54, fontWeight: 900, color: '#fff', textShadow: '0 3px 8px rgba(0,0,0,0.8)'}}>{deg}°C</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const BandulPemberatLaa: React.FC<Naskah> = (naskah) => {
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
      {/* on each key word: the wheel and the sliding stack, the wire sagging (wrong), the tensioner fitted (metal),
          the timelapse clock, gravity does it (correct); the sparks crackle; a quiet whoosh on each shot change */}
      <Sequence from={sfx(tl.key(0) - 0.1)}><Audio src={staticFile('sfx/rantai.wav')} volume={0.35} /></Sequence>
      <Sequence from={sfx(tl.key(1) + 2.1)}><Audio src={staticFile('sfx/wrong.wav')} volume={0.3} /></Sequence>
      <Sequence from={sfx(tl.key(1) + 1.2)}><Audio src={staticFile('sfx/hit.wav')} volume={0.15} /></Sequence>
      <Sequence from={sfx(tl.key(2) - 0.1)}><Audio src={staticFile('sfx/metal.wav')} volume={0.35} /></Sequence>
      <Sequence from={sfx(tl.key(3) - 0.1)}><Audio src={staticFile('sfx/clock.wav')} volume={0.3} /></Sequence>
      <Sequence from={sfx(tl.key(4) - 0.05)}><Audio src={staticFile('sfx/correct.wav')} volume={0.35} /></Sequence>
      {[1, 2, 3, 4].map((i) => <Sequence key={i} from={sfx(tl.at(i) - 0.1)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.15} /></Sequence>)}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
