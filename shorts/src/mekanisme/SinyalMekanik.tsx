import {useLayoutEffect, useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Sky, Train, Trees, bedShape, captionLines, makeTextures, viewsOf} from './dunia';

// Mechanism: the mechanical semaphore signal. A lever in the PPKA cabin hauls a pair of steel wires running on little
// pulleys beside the line; at the far end they turn a drum at the signal post's foot, which lifts a counterweight and
// pulls the arm up to 45° (clear) while its spectacle slides green glass in front of the lamp. Beats (motion on each
// line's key word): 1 the lever is pulled and, 200 m away, the arm rises; 2 the wire pair and its pulleys, lit as they
// are hauled; 3 level = stop, raised = clear, twice over; 4 night: the spectacle turns the lamp from red to green;
// 5 the wire snaps, the weight and gravity drop the arm back to stop, and the coming train halts calmly before it.

const S0 = -360, S1 = 300;
const path: Path = (s) => ({x: 0, z: -s, yaw: 0});
const PX = 4.4, ZS = -60, ZL = -260;    // the signal post (x, z) and the lever cabin (z): 200 m of wire between them
const STOP_S = -ZS - 8;                 // the train's nose halts 8 m short of the signal
const V0 = 9;
const STAGE: V3 = [3000, 0, 0];
const PIV = 5.6, ZF = 0.2, RS = 0.55;   // arm pivot height, the arm's plane in front of the post, spectacle glass radius
const LAMP_A = (200 / 180) * Math.PI;   // where the lamp sits around the pivot: behind the red glass while the arm is level
const GREEN_A = LAMP_A - Math.PI / 4;   // the green glass, which the 45° lift brings in front of the lamp
const DX = -0.35, DY = 0.75, DR = 0.3;  // the wire drum at the post's foot (axis along x)
const WS = 0.09, WY = 0.5, TRAVEL = 0.6; // the wire pair's half spacing and height along the line, and the lever's stroke

const clamp = (x: number) => Math.min(Math.max(x, 0), 1);
const ramp = (t: number, a: number, d: number) => smooth(clamp((t - a) / d));
const lerp = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const H = at(1);
  const T_STOP = n.length - 0.7, BRAKE = Math.min(key(4) + 0.2, T_STOP - 1.5), span = T_STOP - BRAKE;
  const nose = (t: number) => t >= T_STOP ? STOP_S : t >= BRAKE ? STOP_S - V0 * (T_STOP - t) ** 2 / (2 * span)
    : STOP_S - V0 * span / 2 - V0 * (BRAKE - t);
  // the snap: gravity drops the arm (accelerating), it lands level and bounces a little
  const fall = (t: number) => {
    const tau = t - key(4) - 0.15;
    if (tau < 0) return 1;
    if (tau < 0.4) return 1 - (tau / 0.4) ** 2;
    return 0.1 * Math.abs(Math.sin((tau - 0.4) * 10)) * Math.exp(-(tau - 0.4) * 5);
  };
  const k2 = key(2);
  const stageF = (t: number) => t < at(2) - 0.1 ? ramp(t, key(1) - 0.1, 2.2)                 // hauled: the pulleys turn
    : t < at(3) - 0.1 ? ramp(t, k2 - 0.1, 0.7) - ramp(t, k2 + 1.2, 0.5) + ramp(t, k2 + 2.0, 0.6) // up, down, up again
    : ramp(t, key(3) - 0.3, 0.6);                                                               // red to green
  return {at, key, H, length: n.length, seed: n.seed ?? 0, nose, putus: key(4), stageF,
    tuas: (t: number) => ramp(t, 0.15, 0.95),                  // the hook's lever going over
    naik: (t: number) => ramp(t, H * 0.62, 0.8) * fall(t),     // the world's arm: up as the camera arrives, down at the snap
    malam: (t: number) => ramp(t, at(3) + 0.1, 1.3)};          // the stage goes dark for the lamp beat
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the semaphore signal
const useGeos = () => useMemo(() => {
  const blade = new THREE.Shape();  // the arm, widening to its tip
  blade.moveTo(0.1, -0.065); blade.lineTo(1.45, -0.12); blade.lineTo(1.45, 0.12); blade.lineTo(0.1, 0.065); blade.closePath();
  const spec = new THREE.Shape();  // the spectacle: a cast frame round the pivot with two glass openings
  const a0 = (135 / 180) * Math.PI, a1 = (222 / 180) * Math.PI;
  spec.absarc(0, 0, 0.72, a0, a1, false);
  spec.absarc(0, 0, 0.34, a1, a0, true);
  spec.closePath();
  [LAMP_A, GREEN_A].forEach((a) => { const h = new THREE.Path(); h.absarc(RS * Math.cos(a), RS * Math.sin(a), 0.12, 0, Math.PI * 2, true); spec.holes.push(h); });
  return {
    blade: new THREE.ExtrudeGeometry(blade, {depth: 0.035, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 1}),
    spec: new THREE.ExtrudeGeometry(spec, {depth: 0.03, bevelEnabled: false, curveSegments: 24}),
    post: new THREE.LatheGeometry([[0.001, 0], [0.16, 0], [0.16, 0.05], [0.13, 0.08], [0.085, 6.55], [0.11, 6.6], [0.11, 6.66], [0.001, 6.68]].map(([x, y]) => new THREE.Vector2(x, y)), 20),
  };
}, []);
type Geos = ReturnType<typeof useGeos>;

const IRON = <meshStandardMaterial color="#3a3f45" metalness={0.6} roughness={0.45} />;
const ORANGE = '#ff8a1a';

const Semafor: React.FC<{f: number; glow: number; night: number; geo: Geos}> = ({f, glow, night, geo}) => {
  const a = f * Math.PI / 4, rho = -0.45 + 0.9 * f;
  const red = clamp(1 - f * 2.4), green = clamp(1 - (1 - f) * 2.4);
  const col = new THREE.Color('#ff2414').multiplyScalar(red).add(new THREE.Color('#25ff66').multiplyScalar(green))
    .add(new THREE.Color('#fff0c0').multiplyScalar(Math.max(0, 1 - red - green) * 0.7));
  const L: V3 = [RS * Math.cos(LAMP_A), PIV + RS * Math.sin(LAMP_A), ZF - 0.17];
  const pin: V3 = [DX + 0.07, DY + 0.26 * Math.cos(rho), 0.26 * Math.sin(rho)];
  const rodTop: V3 = [-0.2 * Math.cos(a), PIV - 0.2 * Math.sin(a), ZF + 0.05];
  const wireLit = glow > 0.02;
  return (
    <group>
      {/* concrete footing, the tapered post with its bands and finial, the ladder behind */}
      <mesh position={[0, 0.17, 0]} castShadow receiveShadow><boxGeometry args={[0.75, 0.34, 0.75]} /><meshStandardMaterial color="#9d978c" roughness={0.95} /></mesh>
      <mesh geometry={geo.post} position={[0, 0.3, 0]} castShadow><meshStandardMaterial color="#d8dadc" metalness={0.4} roughness={0.5} /></mesh>
      {[1.4, 2.8, 4.2].map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.135 - y * 0.007, 0.135 - y * 0.007, 0.06, 16]} /><meshStandardMaterial color="#2b2e33" metalness={0.5} roughness={0.5} /></mesh>)}
      <mesh position={[0, 7.1, 0]}><coneGeometry args={[0.13, 0.32, 16]} /><meshStandardMaterial color="#2b2e33" metalness={0.5} roughness={0.5} /></mesh>
      {[-0.17, 0.17].map((x) => <mesh key={x} position={[x, 2.9, -0.24]} castShadow><boxGeometry args={[0.03, 5.2, 0.03]} />{IRON}</mesh>)}
      {Array.from({length: 16}, (_, k) => <mesh key={k} position={[0, 0.6 + k * 0.32, -0.24]}><boxGeometry args={[0.34, 0.02, 0.02]} />{IRON}</mesh>)}
      {/* the lamp: fixed to the post on a bracket, shining forward through whichever glass is in front of it */}
      <mesh position={[L[0] * 0.5, L[1] - 0.06, L[2]]}><boxGeometry args={[Math.abs(L[0]), 0.05, 0.08]} />{IRON}</mesh>
      <group position={L}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.13, 0.13, 0.24, 20]} /><meshStandardMaterial color="#1e2226" metalness={0.5} roughness={0.5} /></mesh>
        <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.025, 0.06, 0.16, 10]} /><meshStandardMaterial color="#1e2226" metalness={0.5} roughness={0.5} /></mesh>
        <mesh position={[0, 0, 0.122]}><circleGeometry args={[0.1, 20]} /><meshBasicMaterial color="#fff3cf" toneMapped={false} /></mesh>
        <mesh position={[0, 0, -0.122]} rotation={[0, Math.PI, 0]}><circleGeometry args={[0.04, 14]} /><meshBasicMaterial color={col} toneMapped={false} /></mesh>
      </group>
      <pointLight position={[L[0] + 0.3, L[1], ZF + 1.3]} color={col} intensity={1.5 + 5 * night} distance={5 + 3 * night} />
      {/* the arm on its pivot: red blade with the white band, and the spectacle on the short side, all turning as one */}
      <mesh position={[0, PIV, ZF - 0.08]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.035, 0.3, 12]} />{IRON}</mesh>
      <group position={[0, PIV, ZF]} rotation={[0, 0, a]}>
        <mesh geometry={geo.blade} position={[0, 0, -0.017]} castShadow><meshStandardMaterial color="#c8102e" roughness={0.45} emissive="#ff2a2a" emissiveIntensity={glow * 0.25} /></mesh>
        <mesh position={[1.25, 0, 0]}><boxGeometry args={[0.16, 0.25, 0.06]} /><meshStandardMaterial color="#f4f4f0" roughness={0.5} /></mesh>
        <mesh position={[-0.17, 0, 0]}><boxGeometry args={[0.36, 0.07, 0.05]} /><meshStandardMaterial color="#2a2d31" metalness={0.5} roughness={0.45} /></mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.085, 0.085, 0.08, 18]} /><meshStandardMaterial color="#2a2d31" metalness={0.6} roughness={0.4} /></mesh>
        <mesh geometry={geo.spec} position={[0, 0, 0.0]}><meshStandardMaterial color="#2a2d31" metalness={0.5} roughness={0.45} /></mesh>
        {[[LAMP_A, '#ff2414', red], [GREEN_A, '#22e35c', green]].map(([ang, c, on]) => (
          <mesh key={c as string} position={[RS * Math.cos(ang as number), RS * Math.sin(ang as number), 0.02]}>
            <circleGeometry args={[0.125, 24]} />
            <meshStandardMaterial color={c as string} emissive={c as string} emissiveIntensity={0.15 + 3.2 * (on as number)} transparent opacity={0.82} toneMapped={false} />
          </mesh>
        ))}
      </group>
      {/* the lamp's glow through whichever glass is in front of it */}
      <mesh position={[L[0], L[1], ZF + 0.07]}><circleGeometry args={[0.19, 28]} />
        <meshBasicMaterial color={col} transparent opacity={0.1 + 0.3 * night} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
      <group>
      </group>
      {/* the up-rod from the drum's crank pin to the arm's short side */}
      <Seg a={pin} b={rodTop} r={0.018} col="#7d848c" em={0} />
      {/* the wire drum on its stand, with the counterweight lever: the haul lifts the weight, gravity pulls it back */}
      {[-0.1, 0.1].map((dx) => <mesh key={dx} position={[DX + dx - 0.02, (DY + 0.3) / 2, 0]} castShadow><boxGeometry args={[0.03, DY - 0.1, 0.34]} />{IRON}</mesh>)}
      <group position={[DX, DY, 0]} rotation={[rho, 0, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[DR, DR, 0.1, 32]} />
          <meshStandardMaterial color={wireLit ? '#ffb05a' : '#5a6068'} emissive={ORANGE} emissiveIntensity={glow * 0.9} metalness={0.6} roughness={0.4} /></mesh>
        {[-0.055, 0.055].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[DR + 0.01, 0.018, 8, 32]} />{IRON}</mesh>)}
        <mesh position={[0.07, 0.26, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.025, 0.025, 0.06, 10]} />{IRON}</mesh>
        <mesh position={[0, 0, -0.62]} castShadow><boxGeometry args={[0.06, 0.06, 1.25]} />{IRON}</mesh>
        {[0, 1, 2].map((k) => (
          <mesh key={k} position={[0, -0.09 + k * 0.09, -1.18]} castShadow><cylinderGeometry args={[0.2, 0.2, 0.08, 20]} /><meshStandardMaterial color="#25282c" metalness={0.5} roughness={0.55} /></mesh>
        ))}
      </group>
    </group>
  );
};

// a thin wire or rod between two points, orange-lit when hauled
const Seg: React.FC<{a: V3; b: V3; r: number; col: string; em: number}> = ({a, b, r, col, em}) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q}>
      <cylinderGeometry args={[r, r, len, 6]} />
      <meshStandardMaterial color={em > 0.05 ? '#ffb347' : col} emissive={ORANGE} emissiveIntensity={em * 2} metalness={0.7} roughness={0.35} />
    </mesh>
  );
};

// ------------------------------------------------------------------ the wire run: lever -> pulleys -> drum
// ox: the post's x; zS: the post's z; zL: the lever frame's z. brk: where it snapped and how long ago.
const Pulley: React.FC<{p: V3; spin: number; pr: number}> = ({p, spin, pr}) => (
  <group position={p} rotation={[spin, 0, 0]}>
    <mesh rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[pr, pr * 0.22, 8, 24]} /><meshStandardMaterial color="#8d949c" metalness={0.75} roughness={0.3} /></mesh>
    <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[pr * 0.25, pr * 0.25, 0.05, 12]} /><meshStandardMaterial color="#3a3f45" metalness={0.6} roughness={0.4} /></mesh>
    <mesh><boxGeometry args={[0.025, pr * 2, pr * 0.3]} /><meshStandardMaterial color="#ffb347" metalness={0.5} roughness={0.4} /></mesh>
    <mesh><boxGeometry args={[0.025, pr * 0.3, pr * 2]} /><meshStandardMaterial color="#c9cdd2" metalness={0.7} roughness={0.3} /></mesh>
  </group>
);

const Kawat: React.FC<{ox: number; zS: number; zL: number; sp: number; pull: number; glow: number; r: number; beads?: boolean; pr?: number;
  brk?: {z: number; tau: number} | null}> = ({ox, zS, zL, sp, pull, glow, r, beads, brk, pr = 0.07}) => {
  const xs = [ox + DX - WS, ox + DX + WS], zEnd = zS - 2.5, z0 = zL + 0.28;
  const stakes = useMemo(() => { const o: number[] = []; for (let z = zEnd; z > z0 + 1; z -= sp) o.push(z); return o; }, [zEnd, z0, sp]);
  const spin = pull * TRAVEL / pr;
  const runs = (x: number, k: number) => {
    if (!brk) return [<Seg key={`w${k}`} a={[x, WY, z0]} b={[x, WY, zEnd]} r={r} col="#9aa1a8" em={glow} />];
    // snapped: two slack ends that fall and wave, the rest straight on its pulleys
    const tau = brk.tau, drop = 0.42 * clamp(tau * 2.5), wave = 0.35 * Math.sin(tau * 7 + k) * Math.exp(-tau * 0.8);
    const e1: V3 = [x + wave, WY - drop, brk.z - 0.25], e2: V3 = [x - wave * 0.8, WY - drop * 0.9, brk.z + 0.25];
    return [
      <Seg key={`a${k}`} a={[x, WY, z0]} b={[x, WY, brk.z - 1.8]} r={r} col="#9aa1a8" em={0} />,
      <Seg key={`b${k}`} a={[x, WY, brk.z - 1.8]} b={e1} r={r * 1.4} col="#9aa1a8" em={1.2} />,
      <Seg key={`c${k}`} a={[x, WY, brk.z + 1.8]} b={[x, WY, zEnd]} r={r} col="#9aa1a8" em={0} />,
      <Seg key={`d${k}`} a={[x, WY, brk.z + 1.8]} b={e2} r={r * 1.4} col="#9aa1a8" em={1.2} />,
    ];
  };
  const em = brk ? 0 : glow;
  return (
    <>
      {xs.map((x, k) => runs(x, k))}
      {/* the pair splits onto the drum: one over the top, one under, so pulling either turns it */}
      <Seg a={[xs[0], WY, zEnd]} b={[ox + DX, DY + DR, zS]} r={r} col="#9aa1a8" em={em} />
      <Seg a={[xs[1], WY, zEnd]} b={[ox + DX, DY - DR, zS]} r={r} col="#9aa1a8" em={em} />
      {stakes.map((z) => (
        <group key={z}>
          <mesh position={[ox + DX, (WY - pr) / 2, z]} castShadow><boxGeometry args={[0.07, WY - pr, 0.07]} /><meshStandardMaterial color="#5b5148" roughness={0.9} /></mesh>
          <mesh position={[ox + DX, WY - pr, z]}><boxGeometry args={[0.3, 0.03, 0.05]} />{IRON}</mesh>
          {xs.map((x, k) => <Pulley key={k} p={[x, WY - pr - 0.005, z]} pr={pr} spin={k ? spin : -spin} />)}
        </group>
      ))}
      {/* marks running along the hauled wires: one pair goes to the lever, the other to the signal */}
      {beads && xs.map((x, k) => (
        <Many key={k} at={Array.from({length: Math.floor((zEnd - z0) / 0.6)}, (_, i) => ({p: [x, WY, z0 + 0.3 + i * 0.6 + (k ? 1 : -1) * pull * TRAVEL] as V3, s: [1, 1, 1] as V3}))}>
          <sphereGeometry args={[r * 2.2, 8, 6]} /><meshBasicMaterial color={glow > 0.05 ? '#ffd27a' : '#c9ced4'} toneMapped={false} />
        </Many>
      ))}
    </>
  );
};

// ------------------------------------------------------------------ the lever frame in the PPKA cabin
// the hauled lever (blue) stands at the frame's outer end, over the wire it pulls, so nothing hides it
const FX = -0.6;
const LEVERS = [{dx: -1.2, c: '#e8e8e2'}, {dx: -0.9, c: '#c8102e'}, {dx: -0.6, c: '#1f5fbf'}, {dx: -0.3, c: '#c8102e'}, {dx: 0, c: '#1f5fbf', live: true}];
const LPIV = 0.78, LLEN = 1.2;
const leverA = (pull: number) => 0.38 - 0.76 * pull;
const knobOf = (pull: number): V3 => [0, LPIV + (LLEN + 0.05) * Math.cos(leverA(pull)), (LLEN + 0.05) * Math.sin(leverA(pull))];

const RangkaTuas: React.FC<{pull: number; glow: number; hand?: boolean}> = ({pull, glow, hand}) => {
  const k = knobOf(pull);
  return (
    <group>
      <mesh position={[FX, 0.38, 0]} castShadow receiveShadow><boxGeometry args={[1.75, 0.76, 0.5]} /><meshStandardMaterial color="#2b3036" metalness={0.4} roughness={0.6} /></mesh>
      <mesh position={[FX, 0.78, 0]} castShadow><boxGeometry args={[1.85, 0.05, 0.62]} /><meshStandardMaterial color="#4a525b" metalness={0.6} roughness={0.4} /></mesh>
      <mesh position={[FX, 0.5, 0.26]}><boxGeometry args={[1.6, 0.06, 0.02]} /><meshStandardMaterial color="#c9a94a" metalness={0.7} roughness={0.35} /></mesh>
      {LEVERS.map((l) => {
        const a = l.live ? leverA(pull) : leverA(0), g = l.live ? glow : 0;
        return (
          <group key={l.dx}>
            {/* the quadrant the lever runs in, with its notch plate */}
            {[-0.04, 0.04].map((o) => <mesh key={o} position={[l.dx + o, LPIV + 0.06, 0]}><boxGeometry args={[0.015, 0.12, 0.56]} /><meshStandardMaterial color="#1a1d21" metalness={0.5} roughness={0.5} /></mesh>)}
            <group position={[l.dx, LPIV, 0]} rotation={[a, 0, 0]}>
              <mesh position={[0, LLEN / 2, 0]} castShadow><boxGeometry args={[0.05, LLEN, 0.035]} />
                <meshStandardMaterial color={l.c} metalness={0.35} roughness={0.45} emissive={l.c} emissiveIntensity={g * 0.7} /></mesh>
              <mesh position={[0, LLEN - 0.25, -0.045]}><boxGeometry args={[0.018, 0.34, 0.018]} /><meshStandardMaterial color="#c9cdd2" metalness={0.8} roughness={0.25} /></mesh>
              <mesh position={[0, LLEN + 0.05, 0]} castShadow><sphereGeometry args={[0.06, 18, 12]} /><meshStandardMaterial color="#e3e6ea" metalness={0.9} roughness={0.15} /></mesh>
              <mesh position={[0, 0.32, 0.02]}><boxGeometry args={[0.04, 0.06, 0.005]} /><meshStandardMaterial color="#f4f4f0" /></mesh>
            </group>
          </group>
        );
      })}
      {/* the pointsman's arm: navy sleeve, cuff, hand round the knob */}
      {hand && <>
        <Seg a={add(k, [0.32, -0.42, -0.75])} b={add(k, [0.03, -0.05, -0.12])} r={0.06} col="#1f2a44" em={0} />
        <mesh position={add(k, [0.04, -0.06, -0.13])} rotation={[Math.atan2(0.63, 0.37), 0, 0]}><cylinderGeometry args={[0.064, 0.064, 0.05, 14]} /><meshStandardMaterial color="#e8e8e2" roughness={0.6} /></mesh>
        <mesh position={add(k, [0.01, -0.01, -0.04])} scale={[0.055, 0.075, 0.07]} castShadow><sphereGeometry args={[1, 14, 10]} /><meshStandardMaterial color="#b9825c" roughness={0.7} /></mesh>
      </>}
    </group>
  );
};

// the cabin around the lever frame: floor, back and side walls with a window, a tiled roof (open towards the line)
const Kabin: React.FC = () => (
  <group position={[PX + 0.6, 0, ZL - 0.7]}>
    <mesh position={[0, 0.03, 0]} receiveShadow><boxGeometry args={[3.8, 0.06, 4.8]} /><meshStandardMaterial color="#8c8378" roughness={0.9} /></mesh>
    <mesh position={[0, 1.4, -2.4]} castShadow receiveShadow><boxGeometry args={[3.8, 2.8, 0.15]} /><meshStandardMaterial color="#efe6d2" roughness={0.9} /></mesh>
    <mesh position={[1.9, 1.4, 0]} castShadow receiveShadow><boxGeometry args={[0.15, 2.8, 4.8]} /><meshStandardMaterial color="#efe6d2" roughness={0.9} /></mesh>
    <mesh position={[1.82, 1.7, 0.4]}><boxGeometry args={[0.04, 0.9, 1.6]} /><meshStandardMaterial color="#2c3c4a" roughness={0.2} metalness={0.3} /></mesh>
    <mesh position={[0, 3.0, 0]} rotation={[0, 0, -0.08]} castShadow><boxGeometry args={[4.4, 0.12, 5.4]} /><meshStandardMaterial color="#a04a2c" roughness={0.85} /></mesh>
  </group>
);

// ------------------------------------------------------------------ the explainer stage (dark, far away)
const Stage: React.FC<{t: number; tl: TL; geo: Geos}> = ({t, tl, geo}) => {
  const f = tl.stageF(t), night = tl.malam(t), day = 1 - 0.93 * night;
  const glow = t < tl.at(2) - 0.1 ? f : 0.25 * f;
  const bg = new THREE.Color('#0f1d2b').lerp(new THREE.Color('#02050a'), night);
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[45, 32, 16]} /><meshBasicMaterial color={bg} side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -4]} receiveShadow><circleGeometry args={[15, 48]} /><meshStandardMaterial color="#16293b" roughness={0.9} /></mesh>
      <gridHelper args={[30, 60, '#24435f', '#1c3449']} position={[0, 0.01, -4]} />
      {/* a short length of track beside the signal, for scale */}
      {[-4.8 - G / 2, -4.8 + G / 2].map((x) => <mesh key={x} position={[x, 0.2, -4]}><boxGeometry args={[0.07, 0.14, 18]} /><meshStandardMaterial color="#c9ccd2" metalness={0.8} roughness={0.25} /></mesh>)}
      {Array.from({length: 26}, (_, k) => <mesh key={k} position={[-4.8, 0.08, -12.6 + k * 0.68]}><boxGeometry args={[2.4, 0.14, 0.24]} /><meshStandardMaterial color="#5e4128" roughness={0.9} /></mesh>)}
      <Semafor f={f} glow={glow} night={night} geo={geo} />
      <Kawat ox={0} zS={0} zL={-10} sp={2.5} pull={f} glow={glow} r={0.02} pr={0.15} beads />
      <group position={[DX, 0, -10]}><RangkaTuas pull={f} glow={glow} /></group>
      <pointLight position={[4, 7, 5]} intensity={30 * day} distance={22} color="#fff4e6" />
      <pointLight position={[-4, 3, -6]} intensity={14 * day} distance={18} color="#7fb6ff" />
      <ambientLight intensity={0.25 * day + 0.05} />
    </group>
  );
};

// ------------------------------------------------------------------ the world
const sleeperLayout = () => {
  const out: {p: V3; s: V3; ry: number}[] = [];
  for (let s = S0; s < S1; s += 0.62) { const p = path(s); out.push({p: [p.x, 0.03, p.z], s: [2.6, 1, 1], ry: -p.yaw}); }
  return out;
};
const treeLayout = () => {
  const out: {p: V3; s: V3}[] = [];
  for (let i = 0; out.length < 260 && i < 4000; i++) {
    const x = -180 + rand2(i + 11) * 400, z = -340 + rand2(i + 23) * 600, h = 6 + rand2(i + 37) * 9;
    if (Math.abs(x) > 16 && !(Math.abs(z - ZL) < 14 && x > 0 && x < 22)) out.push({p: [x, h * 0.62, z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  return out;
};
const rand2 = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
// the hook: close on the hand hauling the lever back (it swings at the lens), then a dash down the wire to the signal
const hookCam = (tl: TL, t: number): Shot => {
  const H = tl.H, X = PX + DX;
  const pA = lerp([X + 1.7, 2.15, ZL - 1.1], [X + 1.2, 1.95, ZL - 0.7], ramp(t, 0, 1.2));
  const r1 = ramp(t, 1.15, H * 0.6 - 1.15), r2 = ramp(t, H * 0.58, H * 0.27);
  const cam = lerp(lerp(pA, [X + 0.75, 0.95, ZS - 9], r1), [PX + 3.2, 2.9, ZS - 6.8], r2);
  const lookB: V3 = [cam[0] - 0.55, cam[1] - 0.15, cam[2] + 12];
  const at = lerp(lerp([X - 0.1, 1.5, ZL + 0.1], lookB, ramp(t, 1.05, 0.5)), [PX + 0.2, 5.0, ZS + 2], r2);
  return {cam, at, fov: 48 - 6 * ramp(t, 0, 1.2) + 4 * r2, shadow: 30};
};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => add(STAGE, v);
  return [
    {from: 0, look: (_u, t) => hookCam(tl, t)},
    // the stage: from behind the lever frame along the hauled wire and its turning pulleys to the post's foot
    {from: tl.at(1) - 0.1, look: (u) => { const e = ramp(u, 0.35, 0.6); return {cam: st(lerp([1.5, 2.7, -13.4], [1.0, 1.35, -7.4], e)),
      at: st(lerp([-0.35, 0.9, -7.5], [-0.35, 0.5, -3.2], e)), fov: 44, shadow: 10, stage: true}; }},
    // the arm: level = stop, 45° up = clear
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([2.2, 4.4, 7.4 - 0.8 * u]), at: st([0.3, 4.95, 0]), fov: 40, shadow: 10, stage: true})},
    // night, close on the spectacle and lamp: red slides away, green slides in
    {from: tl.at(3) - 0.1, look: (u) => ({cam: st([0.25 - 0.05 * u, 5.55, 3.1 - 0.5 * u]), at: st([-0.36, 5.45, 0.1]), fov: 32, shadow: 6, stage: true})},
    // the snap: behind the signal, the wire breaks, the weight drops, the arm falls; the train stops; rise to the arm
    {from: tl.at(4) - 0.1, look: (u) => { const up = ramp(u, 0.62, 0.38); return {cam: [PX + 3.2 - 0.6 * up, 2.6 + 2.2 * up, ZS - 13.5 + 1.5 * u],
      at: [PX - 0.6 + 0.4 * up, 2.5 + 2.8 * up, ZS + 2 - up], fov: 44, shadow: 40}; }},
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
  const tex = useMemo(makeTextures, []), geo = useGeos();
  const beds = useMemo(() => [bedShape(path, S0, S1, G / 2 + 1.0), bedShape(path, S0, S1, G / 2 + 2.0)], []);
  const sleepers = useMemo(sleeperLayout, []), trees = useMemo(treeLayout, []);
  const shot = shotAt(tl, t);
  // the hook's dash down the wire covers 200 m in about a second: add dense sight lines along it so nothing stands in it
  const views = useMemo(() => [...viewsOf((u) => shotAt(tl, u), tl.length),
    ...Array.from({length: 52}, (_, i) => ({cam: [PX + DX + 0.8, 1.0, ZL + i * 4] as V3, at: [PX + DX + 0.2, 0.8, ZL + i * 4 + 12] as V3}))], [tl]);
  const {camera, scene} = useThree();
  const day0 = shot.stage ? 1 - 0.93 * tl.malam(t) : 1;
  useLayoutEffect(() => { scene.environmentIntensity = 0.55 * day0; }, [scene, day0]);
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.05; cam.far = 1500;
  cam.updateProjectionMatrix();
  const S = shot.shadow, focus = shot.at, day = day0;
  const tuas = tl.tuas(t), broken = t >= tl.putus;
  return (
    <>
      <Environment />
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 80, 620]} />
      <hemisphereLight args={['#cfe2ff', '#4f4636', 0.6 * day]} />
      <directionalLight position={[focus[0] - 40, 38, focus[2] + 28]} target-position={focus} intensity={3.4 * day} color="#fff1dc" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={260} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Stage t={t} tl={tl} geo={geo} /> : (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow><planeGeometry args={[1600, 1600]} /><meshStandardMaterial map={tex.grass} roughness={1} /></mesh>
          <Trees layout={trees} views={views} />
          <Pemandangan frame={frame} seed={4 + tl.seed} views={views} />
          {beds.map((g, i) => (
            <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i ? -0.02 : 0.1, 0]} receiveShadow>
              <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={1} />
            </mesh>
          ))}
          <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.9} /></Many>
          <Rail path={path} o={() => -G / 2} s1={S0} s2={S1} step={1.5} />
          <Rail path={path} o={() => G / 2} s1={S0} s2={S1} step={1.5} />
          <group position={[PX, 0, ZS]}><Semafor f={tl.naik(t)} glow={0} night={0} geo={geo} /></group>
          <Kawat ox={PX} zS={ZS} zL={ZL} sp={10} pull={tuas} glow={broken ? 0 : 0.8 * tuas} r={0.024}
            brk={broken ? {z: ZS - 6, tau: t - tl.putus} : null} />
          {/* the spark of the snap */}
          {broken && t - tl.putus < 0.25 && <mesh position={[PX + DX, WY, ZS - 6]}><sphereGeometry args={[0.3 * (1 - (t - tl.putus) * 3), 10, 8]} /><meshBasicMaterial color="#fff1b0" toneMapped={false} /></mesh>}
          <group position={[PX + DX, 0, ZL]}><RangkaTuas pull={tuas} glow={0.6 * tuas} hand /></group>
          <Kabin />
          <Train path={path} front={tl.nose(t)} frame={frame} />
        </>
      )}
    </>
  );
};

// on-screen labels for the arm beat ("BERHENTI" / "AMAN")
const Label: React.FC<{text: string; color: string; o: number}> = ({text, color, o}) => o <= 0 ? null : (
  <div style={{position: 'absolute', top: 250, width: '100%', textAlign: 'center', opacity: o}}>
    <span style={{fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, fontSize: 92, color, letterSpacing: 4,
      padding: '10px 34px', borderRadius: 20, background: 'rgba(5,15,25,0.72)', border: `5px solid ${color}`}}>{text}</span>
  </div>
);

export const SinyalMekanik: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const t = frame / fps;
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const k = (i: number) => tl.key(i);
  const o3 = interpolate(t, [tl.at(2), tl.at(2) + 0.2, tl.at(3) - 0.3, tl.at(3) - 0.1], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const aman = tl.stageF(t) > 0.5;
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} />
      </ThreeCanvas>
      <Label text={aman ? 'AMAN' : 'BERHENTI'} color={aman ? '#2bff6a' : '#ff4a3d'} o={o3} />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.5} /></Sequence>
      <Sequence from={Math.round(0.2 * fps)}><Audio src={staticFile('sfx/metal.wav')} volume={0.35} /></Sequence>
      <Sequence from={Math.round(1.1 * fps)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.3} /></Sequence>
      <Sequence from={Math.round((k(1) - 0.1) * fps)}><Audio src={staticFile('sfx/metal.wav')} volume={0.25} /></Sequence>
      <Sequence from={Math.round(k(4) * fps)}><Audio src={staticFile('sfx/hit.wav')} volume={0.35} /></Sequence>
      <Sequence from={Math.round((k(4) + 0.55) * fps)}><Audio src={staticFile('sfx/slam.wav')} volume={0.3} /></Sequence>
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
