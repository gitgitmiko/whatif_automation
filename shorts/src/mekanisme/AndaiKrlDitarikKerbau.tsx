import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, smooth} from '../kit3d/core';
import {PersonReal} from '../kit3d/personReal';
import {SoftCaptions} from '../scene3d';
import {Coach, Lead, RAIL_Y, SPEC, WHEEL_R} from '../worlds/rel/trains';
import {Naskah, Rod, Sky, TOP, captionLines, viewsOf} from './dunia';
import {DuniaKereta, Kereta, palangFor} from './duniaKereta';

// "Andai KRL ditarik kerbau": an empty 12-car KRL (~350 t) on straight, level track beside the rice fields, pulled by
// water buffaloes. 1 hook: low beside one buffalo straining on the sleepers, the rope taut to the KRL's coupler, the
// wheels still; buffaloes pop in two by two ("dua... lima... sepuluh...") and the camera backs away up the team.
// 2 the dark stage: a balance, the KRL on one pan, 700 mini buffaloes piling onto the other; the pile shrinks into one
// small force arrow at the wheel (2,5 kg/ton), then one buffalo's 60 kgf, a tyre on asphalt (3x more) as an aside.
// 3 back at the line: buffaloes 11-15 join, on the 15th the wheels turn and the KRL rolls; ±15 KERBAU; the camera comes
// back down to the first buffalo, framed exactly as frame 0, and the video loops.
// The KRL runs on track 1 (x = 0) with its nose at z = -(NOSE + roll), facing the fields (-z); the team walks ahead of it.

const STAGE: V3 = [5000, 0, 0];
const KRL = SPEC.krl;
const UL = KRL.carL + 0.8, UNITS = 3, LEN = UNITS * UL;
const NOSE = 92;          // the KRL's front, metres along track 1 (z = -92): between the masts at z -75 and -125
const ROW0 = 3.4, ROW = 3.4, ROWX = 1.2;  // first row's body centre ahead of the nose, row spacing, rows left/right of the rope
const N = 15;
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const backOut = (x: number) => { const c = 2.2; const u = Math.min(Math.max(x, 0), 1) - 1; return 1 + (c + 1) * u * u * u + c * u * u; };

// the moment a word matching re is spoken in line i (after `after`), else the fallback
const wordAt = (n: Naskah, i: number, re: RegExp, fb: number, after = -1) => {
  const w = n.lines[i].words.find((x) => x.s > after && re.test(x.w.toLowerCase()));
  return w ? w.s : fb;
};

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length;
  // beat 1: buffalo 1 from frame 0, then 2 on "dua", 5 on "lima", 10 on "sepuluh"
  const end1 = at(1) - 0.5, p0 = Math.max(key(0) + 0.5, at(0) + 0.35 * (at(1) - at(0)));
  let tDua = wordAt(n, 0, /^(dua|2)\b/, p0, key(0) - 0.01);
  tDua = Math.min(Math.max(tDua, at(0) + 1.6), end1 - 1.2);
  let tLima = wordAt(n, 0, /^(lima|5)\b/, tDua + 0.4 * (end1 - tDua), tDua);
  tLima = Math.min(Math.max(tLima, tDua + 0.4), end1 - 0.5);
  let tSep = wordAt(n, 0, /^(sepuluh|10)\b/, end1, tLima);
  tSep = Math.min(Math.max(tSep, tLima + 0.4), end1);
  // beat 3: buffaloes 11-14 hurry in, the 15th on "kelima belas"
  const k15 = Math.min(Math.max(wordAt(n, 2, /^(kelima|15)/, key(2), at(2) - 0.01), at(2) + 1.0), L - 6);
  const gap = Math.min(Math.max((k15 - at(2) - 0.3) / 4, 0.14), 0.5);
  const pops = Array.from({length: N}, (_, i) =>
    i === 0 ? -1
      : i === 1 ? tDua
        : i <= 4 ? tDua + (tLima - tDua) * (i - 1) / 3
          : i <= 9 ? tLima + (tSep - tLima) * (i - 4) / 5
            : k15 - (14 - i) * gap);
  const E = L - 2.3;  // the closing move back to frame 0's picture
  // the KRL rolls from just after the 15th: up to 1.2 m/s in 2 s, stopping again during the closing move
  const R0 = k15 + 0.35;
  const vAt = (t: number) => (t < R0 ? 0 : Math.min((t - R0) * 0.6, 1.2)) * Math.max(0, 1 - Math.max(t - E, 0) / 1.6);
  const roll = (t: number) => { let d = 0; for (let u = R0; u < t; u += 1 / 30) d += vAt(u) / 30; return d; };
  const rollEnd = roll(L);
  // beat 2 on the stage: the pile fills to the key word (350 t = 700 buffaloes), then the arrow, the sum, the tyre
  const K1 = Math.max(key(1), at(1) + 1.8), span = at(2) - K1;
  const B = Math.min(Math.max(wordAt(n, 1, /^(dua|2,5|cuma|roda)/, K1 + 0.3 * span, K1) - 0.2, K1 + 0.8), at(2) - 2.6);
  const C = Math.min(Math.max(wordAt(n, 1, /^(totalnya|delapan|875)/, B + 0.45 * (at(2) - B), B) - 0.1, B + 1.0), at(2) - 1.6);
  const D = C + 0.55 * (at(2) - C);
  const count = (t: number) => (t > E + 0.6 ? 1 : pops.filter((p) => t >= p).length);
  return {at, key, length: L, pops, k15, R0, roll, rollEnd, E, K1, B, C, D, count,
    front: (t: number) => NOSE + roll(t)};
};
type TL = ReturnType<typeof timeline>;
const rowZ = (k: number, front: number) => -front - ROW0 - k * ROW;
const slot = (i: number, front: number): V3 => [i % 2 ? -ROWX : ROWX, TOP, rowZ(Math.floor(i / 2), front)];

// ------------------------------------------------------------------ the water buffalo (faces -z, feet at y = 0)
const HIDE = '#3a3a3e', HORN = '#9c8f72';
const Horn: React.FC<{side: 1 | -1}> = ({side}) => {
  const R = 0.42;
  return (
    <group position={[side * 0.13, 0.22, -0.32]} rotation={[-0.12, 0, 0]}>
      <group scale={[side, 1, 1]}>
        <group position={[0, 0, R]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh rotation={[0, 0, -0.32 * Math.PI]} castShadow>
            <torusGeometry args={[R, 0.075, 10, 28, 0.82 * Math.PI]} />
            <meshStandardMaterial color={HORN} roughness={0.55} side={THREE.DoubleSide} />
          </mesh>
          {/* the tip, thinner */}
          <mesh position={[R * Math.cos(-0.32 * Math.PI), R * Math.sin(-0.32 * Math.PI), 0]}><sphereGeometry args={[0.07, 10, 8]} /><meshStandardMaterial color="#6f6450" roughness={0.6} /></mesh>
        </group>
      </group>
    </group>
  );
};
export const Kerbau: React.FC<{ph: number; s?: number}> = ({ph, s = 1}) => {
  const leg = (o: number) => Math.sin(ph + o) * 0.36;
  const nod = Math.sin(ph * 2) * 0.05;
  if (s < 0.01) return null;
  return (
    <group scale={s}>
      <mesh position={[0, 1.04, 0.05]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.9]} castShadow>
        <capsuleGeometry args={[0.5, 1.15, 8, 18]} /><meshStandardMaterial color={HIDE} roughness={0.75} />
      </mesh>
      <mesh position={[0, 1.28, -0.55]} scale={[1, 0.78, 1.15]} castShadow><sphereGeometry args={[0.44, 18, 14]} /><meshStandardMaterial color={HIDE} roughness={0.75} /></mesh>
      {/* the head, lowered as if ploughing, nodding with each step */}
      <group position={[0, 1.18, -0.98]} rotation={[-0.55 + nod, 0, 0]}>
        <mesh position={[0, 0, -0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.3, 0.36, 0.5, 14]} /><meshStandardMaterial color={HIDE} roughness={0.75} /></mesh>
        <mesh position={[0, 0, -0.5]} scale={[0.28, 0.3, 0.44]} castShadow><sphereGeometry args={[1, 18, 14]} /><meshStandardMaterial color={HIDE} roughness={0.7} /></mesh>
        <mesh position={[0, -0.06, -0.86]} scale={[0.22, 0.19, 0.18]}><sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color="#6e6c70" roughness={0.6} /></mesh>
        {[-1, 1].map((x) => <mesh key={`n${x}`} position={[x * 0.08, -0.04, -1.02]}><sphereGeometry args={[0.035, 8, 6]} /><meshStandardMaterial color="#111" /></mesh>)}
        {[-1, 1].map((x) => <mesh key={`e${x}`} position={[x * 0.24, 0.08, -0.58]}><sphereGeometry args={[0.045, 10, 8]} /><meshStandardMaterial color="#0a0a0a" roughness={0.2} /></mesh>)}
        {[-1, 1].map((x) => <mesh key={`r${x}`} position={[x * 0.33, 0.04, -0.3]} rotation={[0, 0, x * -0.35]}><boxGeometry args={[0.26, 0.04, 0.13]} /><meshStandardMaterial color="#4a4a50" roughness={0.8} /></mesh>)}
        <Horn side={1} /><Horn side={-1} />
      </group>
      {/* the tail, swinging */}
      <group position={[0, 1.32, 1.12]} rotation={[0.22, 0, Math.sin(ph * 0.7) * 0.28]}>
        <mesh position={[0, -0.37, 0]}><cylinderGeometry args={[0.03, 0.035, 0.75, 6]} /><meshStandardMaterial color={HIDE} /></mesh>
        <mesh position={[0, -0.78, 0]} scale={[1, 1.6, 1]}><sphereGeometry args={[0.065, 8, 6]} /><meshStandardMaterial color="#151515" /></mesh>
      </group>
      {/* four short thick legs, diagonal pairs in step */}
      {([[-0.28, -0.72, 0], [0.28, -0.72, Math.PI], [-0.28, 0.75, Math.PI], [0.28, 0.75, 0]] as const).map(([x, z, o]) => (
        <group key={`${x}${z}`} position={[x, 0.74, z]} rotation={[leg(o), 0, 0]}>
          <mesh position={[0, -0.3, 0]} castShadow><cylinderGeometry args={[0.13, 0.1, 0.62, 10]} /><meshStandardMaterial color={HIDE} roughness={0.75} /></mesh>
          <mesh position={[0, -0.67, 0]} castShadow><cylinderGeometry args={[0.1, 0.115, 0.13, 10]} /><meshStandardMaterial color="#121212" roughness={0.5} /></mesh>
        </group>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ the KRL on track 1, nose towards -z
const KrlTrain: React.FC<{front: number; frame: number}> = ({front, frame}) => (
  <>
    {Array.from({length: UNITS}, (_, i) => {
      const uc = front - 10 - i * UL, spin = front / WHEEL_R;
      return (
        <group key={i} position={[0, TOP + 0.146 - RAIL_Y, -uc]} rotation={[0, Math.PI / 2, 0]}>
          {i === 0 ? <Lead s={KRL} front={10} spin={spin} lit frame={frame} roll={0} />
            : <Coach s={KRL} x={0} spin={spin} lit pan={i === 1} frame={frame} roll={0} />}
        </group>
      );
    })}
    {/* the coupler the rope is tied to */}
    <mesh position={[0, TOP + 0.75, -front - 0.35]} castShadow><boxGeometry args={[0.22, 0.22, 0.7]} /><meshStandardMaterial color="#2a2c30" metalness={0.6} roughness={0.4} /></mesh>
    <mesh position={[0, TOP + 0.75, -front - 0.75]} castShadow><boxGeometry args={[0.5, 0.36, 0.3]} /><meshStandardMaterial color="#33363b" metalness={0.6} roughness={0.4} /></mesh>
  </>
);

// the team: buffaloes, a wooden yoke over each row, one rope from the coupler through the yokes
const Tim: React.FC<{t: number; tl: TL; front: number}> = ({t, tl, front}) => {
  const out = Math.max(0, 1 - ramp(t, tl.E, 0.8));
  const sc = (i: number) => (i === 0 ? 1 : (t < tl.pops[i] ? 0 : backOut((t - tl.pops[i]) / 0.35)) * out);
  const n = tl.pops.filter((p) => t >= p).length;
  const rows = Math.ceil(n / 2);
  const last = tl.pops.filter((p) => p <= t).reduce((a, b) => Math.max(a, b), -9);
  const twang = Math.exp(-(t - last) * 3.5) * Math.sin((t - last) * 38) * 0.09 * (last > 0 ? 1 : 0);
  const yokeY = TOP + 1.33, cp: V3 = [0, TOP + 0.75, -front - 0.9];
  const pts: V3[] = [cp, ...Array.from({length: rows}, (_, k) => [0, yokeY, rowZ(k, front) - 0.9] as V3)];
  const lastRowShown = (k: number) => (k === 0 ? 1 : Math.min(sc(2 * k), 1));
  return (
    <>
      {Array.from({length: N}, (_, i) => {
        const p = slot(i, front);
        return <group key={i} position={p}><Kerbau ph={t * 5.2 + i * 1.7} s={sc(i)} /></group>;
      })}
      {Array.from({length: rows}, (_, k) => {
        const s = lastRowShown(k);
        return s > 0.01 && (
          <mesh key={k} position={[0, yokeY, rowZ(k, front) - 0.9]} rotation={[0, 0, Math.PI / 2]} scale={[1, s, 1]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 2 * ROWX + 0.9, 10]} /><meshStandardMaterial color="#7a5432" roughness={0.8} />
          </mesh>
        );
      })}
      {pts.slice(1).map((b, k) => {
        const a = pts[k], m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (k === rows - 1 ? twang : twang * 0.4), (a[2] + b[2]) / 2];
        return (k === 0 || lastRowShown(k) > 0.5) && (
          <group key={k}><Rod a={a} b={m} r={0.035} c="#d6c69a" /><Rod a={m} b={b} r={0.035} c="#d6c69a" /></group>
        );
      })}
    </>
  );
};

// ------------------------------------------------------------------ the explainer stage: a balance, the KRL vs 700 buffaloes
const PILE = (() => {
  const out: {p: V3; ry: number}[] = [];
  for (let layer = 0; out.length < 700 && layer < 60; layer++) {
    const r = Math.max(1.18 - layer * 0.045, 0.35);
    for (let x = -r; x <= r && out.length < 700; x += 0.15) for (let z = -r; z <= r && out.length < 700; z += 0.25)
      if (x * x + z * z <= r * r) out.push({p: [x + (layer % 2) * 0.075, 0.1 + layer * 0.12, z + (layer % 2) * 0.12], ry: 0});
  }
  return out;
})();
const MiniPile: React.FC<{n: number}> = ({n}) => {
  const body = useMemo(() => PILE.slice(0, n).map((q) => ({p: q.p})), [n]);
  const head = useMemo(() => PILE.slice(0, n).map((q) => ({p: [q.p[0], q.p[1] + 0.01, q.p[2] + 0.15] as V3})), [n]);
  const horn = useMemo(() => PILE.slice(0, n).map((q) => ({p: [q.p[0], q.p[1] + 0.07, q.p[2] + 0.14] as V3})), [n]);
  if (n < 1) return null;
  return (
    <>
      <Many at={body}><boxGeometry args={[0.15, 0.12, 0.24]} /><meshStandardMaterial color="#45454b" roughness={0.7} /></Many>
      <Many at={head}><boxGeometry args={[0.09, 0.09, 0.1]} /><meshStandardMaterial color="#38383d" roughness={0.7} /></Many>
      <Many at={horn}><boxGeometry args={[0.24, 0.03, 0.035]} /><meshStandardMaterial color="#d8c79a" roughness={0.5} /></Many>
    </>
  );
};
const Arrow: React.FC<{len: number; c: string; glow?: number; r?: number}> = ({len, c, glow = 1, r = 0.05}) => len < 0.01 ? null : (
  // points along +x
  <group>
    <mesh position={[len / 2, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[r, r, len, 10]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={glow} /></mesh>
    <mesh position={[len + r * 2, 0, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[r * 2.6, r * 5, 14]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={glow} /></mesh>
  </group>
);
const BEAM = 2.4, PIVOT_Y = 4.4, HANG = 2.5;
const Stage: React.FC<{t: number; frame: number; tl: TL}> = ({t, frame, tl}) => {
  const a1 = tl.at(1);
  const fill = ramp(t, a1 + 0.3, tl.K1 - a1 - 0.3);
  const n = Math.round(700 * Math.min(Math.max((t - a1 - 0.3) / (tl.K1 - a1 - 0.3), 0), 1));
  const shrink = 1 - ramp(t, tl.B, 0.6), arrow = ramp(t, tl.B + 0.3, 0.6), one = ramp(t, tl.C, 0.5), tyre = backOut((t - tl.D) / 0.4) * (t > tl.D ? 1 : 0);
  const tilt = 0.22 * (1 - fill) + Math.sin(t * 2.2) * 0.012;
  const end = (s: 1 | -1): V3 => [s * BEAM * Math.cos(tilt), PIVOT_Y + s * -BEAM * Math.sin(tilt), 0];
  const L = end(-1), R = end(1);
  const metal = <meshStandardMaterial color="#b9bec6" metalness={0.85} roughness={0.28} />;
  const pan = (p: V3, children: React.ReactNode) => (
    <group position={[p[0], p[1] - HANG, p[2]]}>
      <mesh castShadow receiveShadow><cylinderGeometry args={[1.3, 1.15, 0.12, 40]} />{metal}</mesh>
      <mesh position={[0, 0.07, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[1.3, 0.04, 8, 40]} />{metal}</mesh>
      {[0, 1, 2].map((k) => { const an = k * 2.094 + 0.5; return <Rod key={k} a={[1.25 * Math.cos(an), 0.05, 1.25 * Math.sin(an)]} b={[0, HANG, 0]} r={0.015} c="#d0d4da" />; })}
      {children}
    </group>
  );
  return (
    <group position={STAGE}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[80, 80]} /><meshStandardMaterial color="#141a22" roughness={0.9} /></mesh>
      <mesh><sphereGeometry args={[45, 24, 16]} /><meshBasicMaterial color="#0c1118" side={THREE.BackSide} fog={false} /></mesh>
      {/* the balance: foot, column, pivot, beam */}
      <mesh position={[0, 0.12, 0]} castShadow><cylinderGeometry args={[1.0, 1.2, 0.24, 36]} /><meshStandardMaterial color="#2c333c" metalness={0.6} roughness={0.4} /></mesh>
      <mesh position={[0, PIVOT_Y / 2, 0]} castShadow><cylinderGeometry args={[0.11, 0.15, PIVOT_Y, 16]} />{metal}</mesh>
      <mesh position={[0, PIVOT_Y + 0.35, 0]} rotation={[0, 0, tilt]}><coneGeometry args={[0.08, 0.6, 10]} /><meshStandardMaterial color="#ffb020" emissive="#ff9a10" emissiveIntensity={0.8} /></mesh>
      <mesh position={[0, PIVOT_Y, 0]} rotation={[0, 0, tilt]} castShadow><boxGeometry args={[2 * BEAM + 0.2, 0.16, 0.22]} />{metal}</mesh>
      <mesh position={[0, PIVOT_Y, 0.13]}><sphereGeometry args={[0.13, 14, 10]} /><meshStandardMaterial color="#ffb020" emissive="#ff9a10" emissiveIntensity={0.6} /></mesh>
      {/* left pan: the KRL on a stretch of rail, a small orange force arrow at its front wheel */}
      {pan(L, (
        <group position={[0, 0.2, 0]}>
          <mesh position={[0, -0.07, 0]} castShadow><boxGeometry args={[2.6, 0.14, 0.5]} /><meshStandardMaterial color="#5b5852" roughness={0.95} /></mesh>
          {[-0.11, 0.11].map((z) => <mesh key={z} position={[0, 0.02, z]}><boxGeometry args={[2.6, 0.04, 0.03]} /><meshStandardMaterial color="#e6eaee" metalness={0.9} roughness={0.2} emissive="#9be9ff" emissiveIntensity={arrow * 0.6} /></mesh>)}
          <group scale={0.115} position={[0, 0.0, 0]} rotation={[0, Math.PI, 0]}>
            <Lead s={KRL} front={10} spin={0} lit frame={frame} roll={0} />
          </group>
          <group position={[-1.2, 0.12, 0.2]} rotation={[0, Math.PI, 0]}><Arrow len={0.8 * arrow} c="#ff8a1a" r={0.045} /></group>
          {arrow > 0.01 && [-0.9, 0.9].map((x) => <mesh key={x} position={[x, 0.06, 0.13]}><torusGeometry args={[0.055, 0.012, 8, 20]} /><meshStandardMaterial color="#ff8a1a" emissive="#ff6a00" emissiveIntensity={2} /></mesh>)}
        </group>
      ))}
      {/* right pan: 700 mini buffaloes, then just one real one */}
      {pan(R, (
        <>
          <group scale={[shrink, shrink, shrink]}><MiniPile n={n} /></group>
          {one > 0.01 && (
            <group position={[0.1, 0.06, 0]} rotation={[0, -Math.PI / 2 - 0.5, 0]} scale={0.55 * backOut(one)}>
              <Kerbau ph={t * 4} />
            </group>
          )}
        </>
      ))}
      {/* the aside: a tyre on asphalt, front right */}
      {tyre > 0.01 && (
        <group position={[2.5, 1.1, 2.6]} scale={tyre}>
          <mesh position={[0, -0.55, 0]} castShadow><boxGeometry args={[1.2, 1.1, 0.8]} /><meshStandardMaterial color="#2c333c" metalness={0.4} roughness={0.5} /></mesh>
          <mesh position={[0, 0.06, 0]} receiveShadow><boxGeometry args={[2.0, 0.12, 1.1]} /><meshStandardMaterial color="#3b3e43" roughness={0.95} /></mesh>
          <group position={[0, 0.12 + 0.52, 0]} rotation={[0, 0.5, -t * 1.5]}>
            <mesh castShadow><torusGeometry args={[0.36, 0.16, 14, 30]} /><meshStandardMaterial color="#141414" roughness={0.9} /></mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.24, 0.24, 0.2, 20]} /><meshStandardMaterial color="#a8adb4" metalness={0.8} roughness={0.3} /></mesh>
          </group>
          {/* the flattened contact patch, glowing: where a tyre loses energy */}
          <mesh position={[0, 0.125, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.36, 0.3]} /><meshStandardMaterial color="#ff8a1a" emissive="#ff6a00" emissiveIntensity={1.5} /></mesh>
        </group>
      )}
    </group>
  );
};

// ------------------------------------------------------------------ cameras: one shot per line
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  // the hook's framing, relative to the first buffalo (which moves with the KRL once it rolls)
  const hook = (h: number, k: number): Shot => ({cam: lerp3([3.9, 0.95, h - 7.2], [3.4, 1.0, h - 5.6], k), at: [0.5, 1.35, h + 2.4], fov: 52, shadow: 25});
  return [
    // 1 hook: knee-high beside the first buffalo, pushing in; then backing away and up as the team grows
    {from: 0, look: (_u, t) => {
      const h = rowZ(0, NOSE), a = hook(h, smooth(Math.min(t / 1.6, 1)));
      const back = ramp(t, tl.pops[1] - 0.2, tl.at(1) - tl.pops[1]);
      const far: Shot = {cam: [4.6, 3.6, h - 23], at: [0.2, 1.2, h - 4], fov: 50, shadow: 40};
      return {cam: lerp3(a.cam, far.cam, back), at: lerp3(a.at, far.at, back), fov: a.fov + (far.fov - a.fov) * back, shadow: 40};
    }},
    // 2 the stage: the whole balance, pushing to the KRL's wheel on the arrow, pulling back for the sum and the tyre
    {from: tl.at(1) - 0.1, look: (_u, t) => {
      const wide: Shot = {cam: st([0.6, 3.6, 13.5]), at: st([0, 2.3, 0]), fov: 50, shadow: 20, stage: true};
      const near: Shot = {cam: st([-2.5, 3.5, 6.6]), at: st([-2.8, 2.0, 0]), fov: 50, shadow: 20, stage: true};
      const last: Shot = {cam: st([1.0, 3.5, 14.8]), at: st([0.3, 2.0, 0]), fov: 50, shadow: 20, stage: true};
      const k1 = ramp(t, tl.B - 0.2, 1.0), k2 = ramp(t, tl.C - 0.1, 1.0);
      const drift: V3 = [Math.sin(t * 0.5) * 0.4, 0, -(t - tl.at(1)) * 0.12];
      const c = lerp3(lerp3(wide.cam, near.cam, k1), last.cam, k2);
      return {...wide, cam: [c[0] + drift[0], c[1], c[2] + drift[2]], at: lerp3(lerp3(wide.at, near.at, k1), last.at, k2)};
    }},
    // 3 back at the line: front three-quarter of the team, tracking the KRL as it rolls; then down to frame 0's picture
    {from: tl.at(2) - 0.1, look: (u, t) => {
      const h = rowZ(0, tl.front(t));
      const side: Shot = {cam: [5.4 - 0.8 * u, 2.6 - 0.3 * u, h - 25 + 2 * u], at: [0.3, 1.4, h - 6], fov: 50, shadow: 45};
      const k = smooth(Math.min(Math.max((t - tl.E) / 1.9, 0), 1)), a = hook(h, 0);
      return {cam: lerp3(side.cam, a.cam, k), at: lerp3(side.at, a.at, k), fov: side.fov + (a.fov - side.fov) * k, shadow: 45};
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
  const front = tl.front(t);
  const kereta: Kereta[] = [{jalur: 1, len: LEN, front: (u) => tl.front(u)}];
  return (
    <>
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 150, 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} />
      <ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - 60, 70, f[2] + 45]} target-position={f} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Stage t={t} frame={frame} tl={tl} /> : (
        <DuniaKereta frame={frame} t={t} palangAt={(u) => palangFor([], u)} kereta={kereta} views={views}>
          <KrlTrain front={front} frame={frame} />
          <Tim t={t} tl={tl} front={front} />
          {/* a farmer in a caping at the edge of the field, only watching */}
          <PersonReal frame={frame} position={[-13.5, 0, rowZ(2, NOSE)]} rotationY={Math.PI / 2} baju={{topi: 'caping', baju: '#6d7f55', celana: '#2b2b2b'}} />
        </DuniaKereta>
      )}
    </>
  );
};

// ------------------------------------------------------------------ text on screen
const stroke = {WebkitTextStroke: '10px #000', paintOrder: 'stroke fill' as const};
const Overlay: React.FC<{tl: TL; fps: number}> = ({tl, fps}) => {
  const frame = useCurrentFrame(), t = frame / fps;
  const onStage = t >= tl.at(1) - 0.1 && t < tl.at(2) - 0.1;
  const n = tl.count(t);
  const pop = (from: number) => spring({frame: frame - Math.round(from * fps), fps, config: {damping: 9, stiffness: 190}});
  const lastPop = tl.pops.filter((p) => p <= t).reduce((a, b) => Math.max(a, b), 0);
  const bump = 1 + 0.25 * Math.max(0, 1 - (t - lastPop) * 4);
  const big = t >= tl.R0 && !onStage ? pop(tl.R0) * Math.max(0, 1 - Math.max(t - (tl.E - 0.2), 0) / 0.6) : 0;
  const text = (s: string, size: number, color: string, extra: React.CSSProperties = {}) => (
    <div style={{fontFamily: 'Anton', fontSize: size, color, lineHeight: 1.05, textAlign: 'center', letterSpacing: 2, ...stroke, ...extra}}>{s}</div>
  );
  const s1 = onStage && t >= tl.K1 - 0.1 ? pop(tl.K1 - 0.1) : 0, s2 = onStage && t >= tl.B + 0.3 ? pop(tl.B + 0.3) : 0;
  const s3 = onStage && t >= tl.C ? pop(tl.C) : 0, s4 = onStage && t >= tl.D ? pop(tl.D) : 0;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {!onStage && (
        <div style={{position: 'absolute', top: 540, right: 56, transform: `scale(${bump})`, transformOrigin: '100% 50%',
          background: 'rgba(12,16,22,0.7)', borderRadius: 24, padding: '8px 28px', display: 'flex', alignItems: 'baseline', gap: 14}}>
          <span style={{fontFamily: 'Anton', fontSize: 40, color: '#e8e2d0', letterSpacing: 2}}>KERBAU</span>
          <span style={{fontFamily: 'Anton', fontSize: 84, color: '#FFD400', minWidth: 60, textAlign: 'right'}}>{n}</span>
        </div>
      )}
      {big > 0.01 && (
        <div style={{position: 'absolute', top: 700, width: '100%', transform: `scale(${big})`, opacity: Math.min(big * 1.5, 1)}}>
          {text('±15 KERBAU', 190, '#FFD400')}
        </div>
      )}
      {onStage && (
        <div style={{position: 'absolute', top: 1330, width: '100%'}}>
          {s1 > 0.01 && s2 < 0.5 && <div style={{transform: `scale(${s1})`}}>{text('350 TON', 150, '#ffffff')}{text('= ±700 KERBAU', 110, '#FFD400')}</div>}
          {s2 > 0.01 && s3 < 0.5 && <div style={{transform: `scale(${s2})`}}>{text('CUMA', 80, '#ffffff')}{text('2,5 kg / ton', 150, '#ff9a2a')}</div>}
          {s3 > 0.01 && <div style={{transform: `scale(${s3})`}}>{text('875 kgf ÷ 60 kgf', 120, '#ffffff')}{text('per kerbau', 76, '#FFD400')}</div>}
        </div>
      )}
      {s4 > 0.01 && (
        <div style={{position: 'absolute', top: 1570, right: 60, transform: `scale(${s4})`, transformOrigin: '100% 0%',
          background: 'rgba(12,16,22,0.75)', borderRadius: 22, padding: '10px 26px', textAlign: 'right'}}>
          <div style={{fontFamily: 'Anton', fontSize: 40, color: '#e8e2d0'}}>DI JALAN RAYA</div>
          <div style={{fontFamily: 'Anton', fontSize: 64, color: '#ff9a2a'}}>±3× LEBIH BERAT</div>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const AndaiKrlDitarikKerbau: React.FC<Naskah> = (naskah) => {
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
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.35} /></Sequence>
      {/* line 1: the rope pulls taut on the key word, a pop for every buffalo that joins */}
      <Sequence from={at(tl.key(0))}><Audio src={staticFile('sfx/rantai.wav')} volume={0.4} /></Sequence>
      {tl.pops.slice(1, 10).map((p) => <Sequence key={p} from={at(p)}><Audio src={staticFile('sfx/pop.wav')} volume={0.3} /></Sequence>)}
      {/* line 2: the pile lands on the balance, the arrow, the sum */}
      <Sequence from={at(tl.K1 - 0.1)}><Audio src={staticFile('sfx/hit.wav')} volume={0.45} /></Sequence>
      <Sequence from={at(tl.B + 0.3)}><Audio src={staticFile('sfx/sparkle.wav')} volume={0.3} /></Sequence>
      <Sequence from={at(tl.C)}><Audio src={staticFile('sfx/clock.wav')} volume={0.25} /></Sequence>
      {/* line 3: buffaloes 11-15, the KRL starts to roll, the answer */}
      {tl.pops.slice(10).map((p) => <Sequence key={p} from={at(p)}><Audio src={staticFile('sfx/pop.wav')} volume={0.3} /></Sequence>)}
      <Sequence from={at(tl.k15)}><Audio src={staticFile('sfx/kereta.wav')} volume={0.35} /></Sequence>
      <Sequence from={at(tl.R0)}><Audio src={staticFile('sfx/correct.wav')} volume={0.4} /></Sequence>
      {[1, 2].map((i) => <Sequence key={`w${i}`} from={at(naskah.lines[i].at - 0.1)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.15} /></Sequence>)}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
