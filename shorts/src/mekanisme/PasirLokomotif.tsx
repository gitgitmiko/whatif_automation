import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {Coach, Lead, RAIL_Y, WHEEL_R} from '../worlds/rel/trains';
import {Environment, G, Naskah, Path, Pemandangan, Rail, Sky, TOP, TRAIN, Trees, bedShape, captionLines, makeTextures, viewsOf} from './dunia';

// Mechanism: the locomotive sander. On a wet rail the driving wheels lose their grip and spin while the train stands
// still; a sandbox on the frame feeds dry sand down a pipe, compressed air blows it into the nip between wheel and rail,
// and the crushed grains bite like sandpaper so the wheel grips again.
// Beats (motion on each line's key word): 1 hook, close on a wheel spinning on a glistening rail, then sand bursts out;
// 2 the stage: steel on steel with a film of water, the contact point blue, the force arrow shrinking; 3 the sandbox
// turns to glass, sand runs down the pipe and the air valve lights green; 4 the slip lamp goes red -> green, the grains
// are crushed under the wheel, the contact turns orange and the arrow grows; 5 back in the world the train pulls away,
// a thin line of sand left on the still-wet rail (loops to the hook).
// World: a straight line along -z; the explainer stage stands far away in the dark.

const S0 = -360, S1 = 220;
const path: Path = (s) => ({x: 0, z: -s, yaw: 0});
const STAGE: V3 = [3000, 0, 0];
const F_H = 30;                         // where the locomotive's nose stands, stalled (s along the line)
const LOCO = TRAIN.loco!.len;
const WHEEL_Z = 2.1;                    // the leading wheel sits this far behind the nose
const WX = -G / 2;                      // the camera side's rail
const UNIT_Y = TOP + 0.146 - RAIL_Y;    // a unit's floor, from dunia's Train
const RAIL_TOP = TOP + 0.148;

const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
// integrate a rate (rad/s) from 0 to t: the wheels' angle when their speed changes over time
const integ = (rate: (t: number) => number, t: number) => {
  let a = 0;
  for (let u = 0; u < t; u += 1 / 30) a += rate(u) / 30;
  return a;
};

export const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  // the hook's burst of sand lands on the word 'pasir' / 'menyembur' when the script says it, never before 1.3 s
  const w = n.lines[0].words.find((x) => /^(menyembur|pasir)/i.test(x.w));
  const SAND = Math.min(Math.max(w ? w.s : key(0) + 0.8, 1.3), at(1) - 0.6);
  const GO = at(4) + 0.3;               // the train pulls away
  const front = (t: number) => t < at(4) ? F_H - 2.2 * Math.pow(1 - Math.min(t / 1.2, 1), 2) : F_H + (t > GO ? 0.45 * (t - GO) * (t - GO) : 0);
  // world wheels: spinning hard (slip) through the hook, in the end rolling with the train after a last slip
  const worldRate = (t: number) => t < at(4) ? 24 : Math.max(0.9 * Math.max(t - GO, 0) / WHEEL_R, 9 * (1 - ramp(t, at(4), 1.4)));
  // stage wheel: slipping fast until the sand bites, then slowing to roll in step with the rail
  const stageRate = (t: number) => 9 - 6.4 * ramp(t, key(3) + 0.3, 1.4);
  return {at, key, SAND, GO, length: n.length, seed: n.seed ?? 0, front, worldRate, stageRate,
    air: (t: number) => ramp(t, key(2) - 0.1, 0.4),        // the valve opens, the sand runs
    glass: (t: number) => ramp(t, key(2) - 0.6, 0.6),      // the sandbox and pipe turn to glass
    licin: (t: number) => ramp(t, key(1) - 0.1, 1.0),      // grip shrinks on the water film
    gigit: (t: number) => ramp(t, key(3) + 0.3, 1.0),      // the crushed grains bite: grip grows
    lamp: (t: number) => ramp(t, key(3) + 0.1, 0.3)};      // the slip lamp, red -> green
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the explainer stage (rail top at y = 0)
// A driving wheel (lathe profile: hub, disc, tapered tread, flange) on a cut length of I-section rail, its axle box,
// spring and side frame; the sandbox hangs ahead of the wheel, its pipe runs through an air valve down to a nozzle
// aimed at the nip. The forward direction is -z, as in the world.
const R = 1.15;
const wheelGeo = (() => {
  const p: [number, number][] = [[0.0, -0.24], [0.3, -0.24], [0.36, -0.09], [R - 0.2, -0.06], [R - 0.13, -0.21], [R - 0.035, -0.21],
    [R, 0.16], [R + 0.06, 0.2], [R + 0.16, 0.25], [R + 0.17, 0.29], [R + 0.11, 0.33], [R - 0.12, 0.33], [R - 0.2, 0.07], [0.36, 0.09], [0.3, 0.26], [0.0, 0.26]];
  return new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), 72);
})();
const railGeo = (() => {
  // UIC-like profile, scaled ~2.5x: foot, web, head with a rounded crown
  const s = new THREE.Shape();
  const pts: [number, number][] = [[-0.19, -0.37], [0.19, -0.37], [0.19, -0.335], [0.05, -0.3], [0.04, -0.12], [0.09, -0.1], [0.095, -0.02],
    [0.07, 0.0], [-0.07, 0.0], [-0.095, -0.02], [-0.09, -0.1], [-0.04, -0.12], [-0.05, -0.3], [-0.19, -0.335]];
  pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  return new THREE.ExtrudeGeometry(s, {depth: 6.4, bevelEnabled: false});
})();
const HOP: V3 = [-0.42, 2.75, -1.95];  // the sandbox's centre
const hopperShape = (k: number) => {
  // side outline (z, y around HOP): a box with a sloping lid and a funnel to the outlet; k < 1 for the sand inside
  const s = new THREE.Shape();
  const pts: [number, number][] = [[-0.55, -0.05], [-0.55, 0.45], [0.55, 0.62], [0.55, -0.05], [0.13, -0.6], [-0.13, -0.6]];
  pts.forEach(([z, y], i) => (i ? s.lineTo(z * k, y * k - (1 - k) * 0.06) : s.moveTo(z * k, y * k - (1 - k) * 0.06)));
  return s;
};
const hopperGeo = new THREE.ExtrudeGeometry(hopperShape(1), {depth: 0.7, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2});
const sandGeo = (() => {
  // the sand inside: the hopper outline cut off at a level just under the lid
  const s = new THREE.Shape();
  const pts: [number, number][] = [[-0.5, -0.05], [-0.5, 0.3], [0.5, 0.36], [0.5, -0.05], [0.11, -0.56], [-0.11, -0.56]];
  pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  return new THREE.ExtrudeGeometry(s, {depth: 0.62, bevelEnabled: false});
})();
const OUTLET: V3 = [-0.42, HOP[1] - 0.62, HOP[2]];
const VALVE: V3 = [-0.42, 1.78, -1.98];
const NOZZLE: V3 = [-0.02, 0.36, -1.0];
const NIP: V3 = [0, 0.03, -0.38];
const pipe = new THREE.CatmullRomCurve3([OUTLET, VALVE, [-0.36, 1.1, -1.85], [-0.16, 0.62, -1.45], NOZZLE].map((v) => new THREE.Vector3(...v)));
const pipeGeo = new THREE.TubeGeometry(pipe, 64, 0.075, 12, false);
const airCurve = new THREE.CatmullRomCurve3([[-1.1, 2.0, 0.1], [-1.05, 1.85, -1.3], [-0.6, 1.78, -1.98]].map((v) => new THREE.Vector3(...v)));
const airGeo = new THREE.TubeGeometry(airCurve, 24, 0.035, 8, false);
const springGeo = (() => {
  const pts = Array.from({length: 120}, (_, i) => { const a = i / 119 * Math.PI * 2 * 5; return new THREE.Vector3(Math.cos(a) * 0.17, i / 119 * 0.5, Math.sin(a) * 0.17); });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.035, 6, false);
})();
const frameGeo = (() => {
  // the bogie side frame seen from the side: a bar dipping over the axle box, with a lightening hole
  const s = new THREE.Shape();
  const pts: [number, number][] = [[-1.5, 0.0], [-1.5, 0.32], [1.5, 0.32], [1.5, 0.0], [0.45, 0.0], [0.3, -0.18], [-0.3, -0.18], [-0.45, 0.0]];
  pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  return new THREE.ExtrudeGeometry(s, {depth: 0.16, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2});
})();

const Arrow: React.FC<{len: number; c: string}> = ({len, c}) => (
  // along -z (forward, the pull the rail gives the wheel), from the contact point
  <group position={[-0.62, 0.16, 0]} rotation={[-Math.PI / 2, 0, 0]}>
    <mesh position={[0, len / 2, 0]}><cylinderGeometry args={[0.035, 0.035, len, 12]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.2} /></mesh>
    <mesh position={[0, len + 0.11, 0]}><coneGeometry args={[0.09, 0.22, 16]} /><meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.2} /></mesh>
  </group>
);

const GRAINS = 150;
const Stage: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const air = tl.air(t), glass = tl.glass(t), licin = tl.licin(t), gigit = tl.gigit(t), lamp = tl.lamp(t);
  const spin = integ(tl.stageRate, t), rate = tl.stageRate(t);
  const blue = new THREE.Color('#3aa8ff'), orange = new THREE.Color('#ff7a1a');
  const contact = blue.clone().lerp(orange, gigit);
  const arrowLen = Math.max(1.9 - 1.5 * licin + 2.2 * gigit, 0.25);
  const start = tl.key(2) - 0.1, LIFE = 1.3;
  // sand grains: down the pipe (glass), out of the nozzle into the nip; after the bite, crushed into fragments that
  // the rail carries back under the wheel (+z, the rail moving past the rolling wheel)
  const {grains, bits} = useMemo(() => {
    const g: {p: V3; s: V3}[] = [], b: {p: V3; s: V3; ry: number}[] = [];
    const hide = {p: [0, -50, 0] as V3, s: [0.001, 0.001, 0.001] as V3};
    for (let i = 0; i < GRAINS; i++) {
      const since = t - start - rand(i + 3) * LIFE;
      if (since < 0) { g.push(hide); for (let k = 0; k < 2; k++) b.push({...hide, ry: 0}); continue; }
      const a = since % LIFE, sz = 0.035 + rand(i + 9) * 0.025;
      if (a < 0.85) {
        const q = pipe.getPoint(a / 0.85);
        g.push({p: [q.x + (rand(i + 1) - 0.5) * 0.06, q.y + (rand(i + 2) - 0.5) * 0.06, q.z + (rand(i + 5) - 0.5) * 0.06], s: [sz, sz, sz]});
      } else {
        const u = Math.min((a - 0.85) / 0.25, 1), sp = 0.16 * u;
        const p: V3 = [NOZZLE[0] + (NIP[0] - NOZZLE[0]) * u + (rand(i + 7) - 0.5) * sp, NOZZLE[1] + (NIP[1] - NOZZLE[1]) * u + (rand(i + 8) - 0.5) * sp * 0.5,
          NOZZLE[2] + (NIP[2] - NOZZLE[2]) * u + (rand(i + 6) - 0.5) * sp];
        // before the bite they collect in the nip; after it they are drawn in and crushed
        g.push(u >= 1 && gigit > 0.05 ? hide : {p, s: [sz, sz, sz]});
      }
      for (let k = 0; k < 2; k++) {
        const c = a - 1.1;
        if (c < 0 || gigit < 0.05) { b.push({...hide, ry: 0}); continue; }
        const z = NIP[2] + c * rate * R * 1.1;
        const s = 0.03 + rand(i * 3 + k) * 0.025;
        b.push({p: [(rand(i * 5 + k) - 0.5) * 0.14, 0.012, z], s: [s * 1.6, s * 0.35, s], ry: rand(i + k * 13) * 6});
      }
    }
    return {grains: g, bits: b};
  }, [t, start, gigit, rate]);
  const glassMat = (color: string, base: number) => ({color, transparent: true, opacity: base - (base - 0.22) * glass, depthWrite: glass < 0.5});
  return (
    <group position={STAGE}>
      <mesh><sphereGeometry args={[40, 32, 16]} /><meshBasicMaterial color="#0e1a27" side={THREE.BackSide} fog={false} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.62, 0]} receiveShadow><circleGeometry args={[9, 48]} /><meshStandardMaterial color="#15273a" roughness={0.9} /></mesh>
      <gridHelper args={[18, 36, '#24435f', '#1c3449']} position={[0, -0.61, 0]} />
      {/* rail cut off at both ends, on two sleepers; the water film on its head and a few beads */}
      <mesh geometry={railGeo} position={[0, 0, -3.2]} castShadow receiveShadow><meshStandardMaterial color="#b9bec4" metalness={0.85} roughness={0.28} /></mesh>
      <mesh position={[0, 0.002, 0]}><boxGeometry args={[0.13, 0.004, 6.4]} /><meshStandardMaterial color="#eef3f7" metalness={1} roughness={0.08} /></mesh>
      {[-2.0, 1.8].map((z) => <mesh key={z} position={[0.4, -0.48, z]} receiveShadow castShadow><boxGeometry args={[2.2, 0.22, 0.6]} /><meshStandardMaterial color="#6b5440" roughness={0.9} /></mesh>)}
      <mesh position={[0, 0.012, 0]}><boxGeometry args={[0.17, 0.016, 6.4]} />
        <meshStandardMaterial color="#4fb3ff" emissive="#1d6fd0" emissiveIntensity={0.6 + licin * 1.0} transparent opacity={0.4 + 0.3 * licin - 0.35 * gigit} metalness={0.6} roughness={0.05} depthWrite={false} /></mesh>
      {[-2.6, -1.9, -1.2, 0.8, 1.5, 2.3, 2.8].map((z, i) => <mesh key={z} position={[(rand(i) - 0.5) * 0.1, 0.022, z]} scale={[1, 0.45, 1]}><sphereGeometry args={[0.035 + rand(i + 4) * 0.02, 12, 8]} />
        <meshStandardMaterial color="#bfe4ff" metalness={0.3} roughness={0.02} transparent opacity={0.8} /></mesh>)}
      {/* the wheel: disc, tread and flange (lathe), lightening holes, a white mark so its turning reads */}
      <group position={[0, R, 0]} rotation={[-spin, 0, 0]}>
        <mesh geometry={wheelGeo} rotation={[0, 0, -Math.PI / 2]} castShadow><meshStandardMaterial color="#8f959c" metalness={0.85} roughness={0.32} /></mesh>
        {[0, 1, 2, 3, 4, 5].map((k) => { const a = k / 6 * Math.PI * 2; return <mesh key={k} position={[-0.075, Math.cos(a) * 0.68, Math.sin(a) * 0.68]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.12, 0.12, 0.02, 16]} /><meshStandardMaterial color="#2a2d31" roughness={0.6} /></mesh>; })}
        <mesh position={[-0.27, 0.0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.2, 0.2, 0.04, 20]} /><meshStandardMaterial color="#5f646b" metalness={0.7} roughness={0.35} /></mesh>
        <mesh position={[-0.1, R - 0.38, 0]}><boxGeometry args={[0.02, 0.36, 0.08]} /><meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} /></mesh>
        <mesh position={[0.9, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.15, 0.15, 1.3, 16]} /><meshStandardMaterial color="#6a6f76" metalness={0.7} roughness={0.35} /></mesh>
      </group>
      {/* axle box with the wheel-speed sensor on its end cap, coil spring, side frame */}
      <mesh position={[-0.52, R, 0]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.26, 0.26, 0.4, 20]} /><meshStandardMaterial color="#3a3e44" metalness={0.5} roughness={0.5} /></mesh>
      <mesh position={[-0.52, R + 0.3, 0]} castShadow><boxGeometry args={[0.42, 0.18, 0.6]} /><meshStandardMaterial color="#3a3e44" metalness={0.5} roughness={0.5} /></mesh>
      <mesh position={[-0.75, R, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.1, 0.1, 0.08, 16]} />
        <meshStandardMaterial color={lamp > 0.5 ? '#3dff7a' : '#ff3a2a'} emissive={lamp > 0.5 ? '#1fd35a' : '#ff2a1a'} emissiveIntensity={2.5} toneMapped={false} /></mesh>
      <mesh geometry={springGeo} position={[-0.52, R + 0.39, 0]}><meshStandardMaterial color="#c9a227" metalness={0.6} roughness={0.35} /></mesh>
      <mesh geometry={frameGeo} position={[-0.6, R + 0.95, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow><meshStandardMaterial color="#2c3036" metalness={0.5} roughness={0.5} /></mesh>
      {/* bracket and sandbox (glass from beat 3, the sand level dropping), filler cap */}
      <mesh position={[-0.52, R + 1.1, -1.75]}><boxGeometry args={[0.12, 0.5, 0.12]} /><meshStandardMaterial color="#2c3036" metalness={0.5} roughness={0.5} /></mesh>
      <group position={[HOP[0] - 0.35, HOP[1], HOP[2]]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={hopperGeo} castShadow={glass < 0.5}><meshStandardMaterial {...glassMat('#2f6b4a', 1)} metalness={0.3} roughness={0.45} /></mesh>
        <lineSegments><edgesGeometry args={[hopperGeo, 30]} /><lineBasicMaterial color="#8fe0b0" transparent opacity={glass} /></lineSegments>
        <mesh geometry={sandGeo} position={[0, -0.05 * air - 0.12 * Math.max(t - start, 0) / 10, 0.04]} scale={[1, 1 - 0.15 * Math.min(Math.max(t - start, 0) / 8, 1), 1]}>
          <meshStandardMaterial color="#e3c98f" roughness={1} transparent opacity={glass > 0.1 ? 1 : 0} /></mesh>
      </group>
      <mesh position={[HOP[0], HOP[1] + 0.62, HOP[2] + 0.25]}><cylinderGeometry args={[0.13, 0.13, 0.08, 18]} /><meshStandardMaterial color="#c4382c" metalness={0.4} roughness={0.5} /></mesh>
      {/* the sand pipe (glass while it runs), the air valve with its handwheel, the air line from the reservoir */}
      <mesh geometry={pipeGeo}><meshStandardMaterial {...glassMat('#4a4f56', 1)} metalness={0.6} roughness={0.35} /></mesh>
      <mesh position={NOZZLE} rotation={[-0.75, 0, 0.1]}><cylinderGeometry args={[0.06, 0.1, 0.18, 12]} /><meshStandardMaterial color="#2a2d31" metalness={0.6} roughness={0.4} /></mesh>
      <group position={VALVE}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.15, 0.15, 0.34, 16]} />
          <meshStandardMaterial color={air > 0.5 ? '#5dff9a' : '#3d4248'} emissive="#1fd35a" emissiveIntensity={air * 2.2} metalness={0.5} roughness={0.4} /></mesh>
        <mesh position={[-0.25, 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.12, 0.022, 8, 20]} /><meshStandardMaterial color="#c4382c" metalness={0.4} roughness={0.5} /></mesh>
      </group>
      <mesh geometry={airGeo}><meshStandardMaterial color={air > 0.5 ? '#9be9ff' : '#3f6f8f'} emissive="#2fd2ff" emissiveIntensity={air * 1.8} metalness={0.5} roughness={0.4} /></mesh>
      <mesh position={[-1.1, 2.0, 0.75]} rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.22, 1.0, 8, 16]} /><meshStandardMaterial color="#3f6f8f" metalness={0.5} roughness={0.4} /></mesh>
      {/* slip indicator on its post: red while the wheel outruns the train, green once it grips */}
      <group position={[-0.85, 1.92, -1.2]} visible={t >= tl.at(3) - 0.1}>
        <mesh position={[0.15, 0.17, 0]}><boxGeometry args={[0.08, 0.2, 0.08]} /><meshStandardMaterial color="#2c3036" /></mesh>
        <mesh><boxGeometry args={[0.36, 0.36, 0.22]} /><meshStandardMaterial color="#1b1e22" metalness={0.4} roughness={0.5} /></mesh>
        <mesh position={[-0.13, 0, 0]}><sphereGeometry args={[0.13, 20, 14]} />
          <meshStandardMaterial color={lamp > 0.5 ? '#3dff7a' : '#ff3a2a'} emissive={lamp > 0.5 ? '#1fd35a' : '#ff2a1a'} emissiveIntensity={3} toneMapped={false} /></mesh>
        <pointLight position={[-0.4, 0, 0]} intensity={4} distance={2.5} color={lamp > 0.5 ? '#3dff7a' : '#ff3a2a'} />
      </group>
      {/* sand: grains and their crushed fragments */}
      <Many at={grains}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#e8cf96" roughness={0.9} emissive="#6b4e1a" emissiveIntensity={0.25} /></Many>
      <Many at={bits}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#f0c070" emissive="#c06a10" emissiveIntensity={0.6} roughness={1} /></Many>
      {/* the contact patch: blue and slick, then orange and rough; the grip arrow */}
      <mesh position={[0, 0.02, 0]} scale={[2.4, 0.6, 2.4 + gigit * 0.6]}><sphereGeometry args={[0.1 + 0.03 * gigit, 20, 12]} />
        <meshStandardMaterial color={contact} emissive={contact} emissiveIntensity={2.5} toneMapped={false} /></mesh>
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.3, 0.42, 40]} />
        <meshBasicMaterial color={contact} transparent opacity={0.75} toneMapped={false} depthWrite={false} /></mesh>
      <pointLight position={[0, 0.25, -0.1]} intensity={3} distance={1.6} color={contact} />
      <Arrow len={arrowLen} c={gigit > 0.3 ? '#ffb020' : '#ffd23a'} />
      <pointLight position={[-3, 4, -3]} intensity={30} distance={14} color="#fff4e6" />
      <pointLight position={[2.5, 1.5, -3]} intensity={10} distance={10} color="#7fb6ff" />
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
  const out: {p: V3; s: V3}[] = [], probe = Array.from({length: 120}, (_, i) => path(S0 + (S1 - S0) * i / 119));
  for (let i = 0; out.length < 260 && i < 4000; i++) {
    const x = -180 + rand(i + 11) * 400, z = -320 + rand(i + 23) * 560, h = 6 + rand(i + 37) * 9;
    if (probe.every((p) => Math.hypot(p.x - x, p.z - z) > 16)) out.push({p: [x, h * 0.62, z], s: [h * 0.42, h * 0.38, h * 0.42]});
  }
  return out;
};

// the train with the locomotive's wheels driven separately from its motion (they spin while it stands)
const LocoTrain: React.FC<{front: number; spin: number; frame: number}> = ({front, spin, frame}) => {
  const units = [{L: LOCO, lead: true}, ...Array.from({length: TRAIN.cars}, () => ({L: TRAIN.carL, lead: false}))];
  let s = front;
  return (
    <>
      {units.map((u, i) => {
        const f = s;
        s -= u.L + 0.8;
        return (
          <group key={i} position={[0, UNIT_Y, -(f - u.L / 2)]} rotation={[0, Math.PI / 2, 0]}>
            {u.lead ? <Lead s={TRAIN} front={u.L / 2} spin={spin} lit={false} frame={frame} roll={0} />
              : <Coach s={TRAIN} x={0} spin={f / WHEEL_R} lit={false} pan={false} frame={frame} roll={0} />}
          </group>
        );
      })}
    </>
  );
};

// what hangs off the locomotive by its leading wheel: the sand pipe and nozzle, blur arcs while it spins, the sand
// burst, water flung back off the tread
const SAND_N = 260, DROPS = 60;
const WheelFx: React.FC<{t: number; tl: TL; front: number; spin: number}> = ({t, tl, front, spin}) => {
  const zw = -front + WHEEL_Z, cy = UNIT_Y + RAIL_Y + WHEEL_R - 0.05;
  const slipping = t < tl.at(4) + 1.2;
  const fast = slipping ? 1 - ramp(t, tl.at(4), 1.2) : 0;
  const noz: V3 = [WX - 0.05, RAIL_TOP + 0.22, zw - 0.72], nip: V3 = [WX, RAIL_TOP + 0.02, zw - 0.36];
  const pipeG = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[WX - 0.32, 1.05, -0.95], [WX - 0.2, 0.86, -0.85], [WX - 0.05, RAIL_TOP + 0.22, -0.72]]
    .map((v) => new THREE.Vector3(...v))), 20, 0.035, 8, false), []);
  const {sand, drops} = useMemo(() => {
    const sd: {p: V3; s: V3}[] = [], dr: {p: V3; s: V3}[] = [];
    const hide = {p: [0, -50, 0] as V3, s: [0.001, 0.001, 0.001] as V3};
    const rateOn = t > tl.SAND ? 1 : 0;
    for (let i = 0; i < SAND_N; i++) {
      const LIFE = 0.55, since = t - tl.SAND - rand(i + 1) * LIFE;
      if (!rateOn || since < 0) { sd.push(hide); continue; }
      const a = since % LIFE, u = a / LIFE, sz = 0.012 + rand(i + 3) * 0.012;
      // the jet from the nozzle to the nip, the grains then scattering back and up off the spinning tread
      if (u < 0.4) {
        const k = u / 0.4, sp = 0.05 + 0.1 * k;
        sd.push({p: [noz[0] + (nip[0] - noz[0]) * k + (rand(i + 5) - 0.5) * sp, noz[1] + (nip[1] - noz[1]) * k + (rand(i + 6) - 0.5) * sp * 0.6, noz[2] + (nip[2] - noz[2]) * k + (rand(i + 7) - 0.5) * sp], s: [sz, sz, sz]});
      } else {
        const k = (u - 0.4) * LIFE, vx = (rand(i + 8) - 0.5) * 1.4, vy = 0.6 + rand(i + 9) * 1.4 * fast, vz = -0.6 - rand(i + 10) * 1.5;
        sd.push({p: [nip[0] + vx * k, Math.max(nip[1] + vy * k - 4.9 * k * k, RAIL_TOP - 0.1), nip[2] + vz * k], s: [sz, sz, sz]});
      }
    }
    for (let i = 0; i < DROPS; i++) {
      if (fast < 0.05) { dr.push(hide); continue; }
      const LIFE = 0.5, a = (t + rand(i + 21) * LIFE) % LIFE;
      const vx = (rand(i + 22) - 0.5) * 1.2, vy = 1.0 + rand(i + 23) * 2.2, vz = 2.5 + rand(i + 24) * 3.5, sz = (0.006 + rand(i + 25) * 0.009) * fast;
      dr.push({p: [WX + vx * a, RAIL_TOP + 0.03 + vy * a - 4.9 * a * a, zw + 0.3 + vz * a], s: [sz, sz, sz]});
    }
    return {sand: sd, drops: dr};
  }, [t, tl, zw, fast]);
  return (
    <>
      {/* sander pipe from under the frame down to its nozzle ahead of the leading wheel */}
      <group position={[0, 0, zw]}>
        <mesh geometry={pipeG}><meshStandardMaterial color="#2a2d31" metalness={0.6} roughness={0.4} /></mesh>
        <mesh position={[WX - 0.05, RAIL_TOP + 0.22, -0.72]} rotation={[-0.9, 0, 0]}><cylinderGeometry args={[0.03, 0.05, 0.1, 10]} /><meshStandardMaterial color="#1b1d20" metalness={0.6} roughness={0.4} /></mesh>
        <mesh position={[WX - 0.34, 1.12, -1.1]}><boxGeometry args={[0.3, 0.3, 0.55]} /><meshStandardMaterial color="#2f6b4a" metalness={0.3} roughness={0.5} /></mesh>
      </group>
      {/* blur arcs over the spinning wheel's outer face */}
      {fast > 0.05 && [0, 1, 2].map((k) => (
        <group key={k} position={[WX - 0.1 - k * 0.004, cy, zw]} rotation={[-spin * 1.0 - k * 2.1, 0, 0]}>
          <mesh rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.3 + k * 0.06, 0.012, 6, 32, 2.0]} />
            <meshBasicMaterial color="#ffffff" transparent opacity={0.55 * fast} depthWrite={false} /></mesh>
        </group>
      ))}
      <Many at={sand}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#f0d8a0" roughness={0.9} emissive="#7a5a20" emissiveIntensity={0.35} /></Many>
      <Many at={drops}><sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#a9d8ff" metalness={0.2} roughness={0.05} transparent opacity={0.6} depthWrite={false} /></Many>
    </>
  );
};

// the wet sheen on both rail heads, puddles on the bed, and the sand line left behind the wheels once it rolls
const Wet: React.FC<{front: number; t: number; tl: TL}> = ({front, t, tl}) => {
  const z0 = -F_H + WHEEL_Z, z1 = -front + WHEEL_Z, len = Math.max(z0 - z1, 0) + (t > tl.SAND ? 0.4 : 0);
  return (
    <>
      {[-G / 2, G / 2].map((x) => (
        <group key={x}>
          <mesh position={[x, RAIL_TOP + 0.002, -70]}><boxGeometry args={[0.064, 0.003, 580]} />
            <meshStandardMaterial color="#e6f4ff" emissive="#9fd8ff" emissiveIntensity={0.35} metalness={1} roughness={0.03} envMapIntensity={2.2} /></mesh>
          {len > 0.01 && <mesh position={[x, RAIL_TOP + 0.005, z1 + len / 2 - 0.4]}><boxGeometry args={[0.05, 0.004, len]} /><meshStandardMaterial color="#e3c88e" roughness={1} /></mesh>}
        </group>
      ))}
      {[[-1.6, -40, 0.9], [1.9, -33, 0.7], [-2.1, -24, 1.1], [0.2, -36, 0.5], [-0.4, -27, 0.6], [2.2, -45, 1.0]].map(([x, z, r], i) => (
        <mesh key={i} position={[x, 0.215, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 0.6, 1]}><circleGeometry args={[r, 24]} />
          <meshStandardMaterial color="#3a4e60" metalness={0.9} roughness={0.06} transparent opacity={0.85} /></mesh>
      ))}
    </>
  );
};

type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
  return [
    // the hook: low at rail height beside the leading wheel, the camera dollying in as the locomotive lurches up and stalls
    {from: 0, look: (_u, t) => {
      const zw = -tl.front(t) + WHEEL_Z, e = ramp(t, 0, 1.6), d = Math.min(t, 4) * 0.05;
      return {cam: [WX - 2.7 + 1.1 * e + d, 0.88 - 0.1 * e, zw - 4.6 + 2.0 * e], at: [WX, 0.55, zw + 0.1], fov: 40 - 4 * e, shadow: 12};
    }},
    // the stage, low by the contact: steel on steel with water in between
    {from: tl.at(1) - 0.1, look: (u) => ({cam: st([-3.0 + 0.3 * u, 0.6, -3.4 + 0.3 * u]), at: st([0, -0.1, -0.2]), fov: 36, shadow: 8, stage: true})},
    // the stage, wide: sandbox, pipe, valve, wheel
    {from: tl.at(2) - 0.1, look: (u) => ({cam: st([-7.4 + 0.5 * u, 2.6, -7.0 + 0.5 * u]), at: st([-0.3, 1.55, -0.9]), fov: 42, shadow: 10, stage: true})},
    // the stage, closer: the slip lamp, the grains crushed under the wheel, the arrow growing
    {from: tl.at(3) - 0.1, look: (u) => ({cam: st([-6.6 + 0.4 * u, 1.0, -5.6 + 0.4 * u]), at: st([-0.4, 0.2, -0.3]), fov: 38, shadow: 8, stage: true})},
    // the end: three-quarter front, backing away as the train pulls off over the sanded wet rail
    {from: tl.at(4) - 0.1, look: (u, t) => {
      const zN = -tl.front(t);
      return {cam: [-6.0 - 1.4 * u, 2.5 + 0.6 * u, zN - 12 - 3 * u], at: [-0.3, 1.5, zN + 7], fov: 44, shadow: 40};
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

export const Scene: React.FC<{frame: number; t: number; tl: TL}> = ({frame, t, tl}) => {
  const tex = useMemo(makeTextures, []);
  const beds = useMemo(() => [bedShape(path, S0, S1, G / 2 + 1.0), bedShape(path, S0, S1, G / 2 + 2.0)], []);
  const sleepers = useMemo(sleeperLayout, []), trees = useMemo(treeLayout, []);
  const shot = shotAt(tl, t);
  const views = useMemo(() => viewsOf((u) => shotAt(tl, u), tl.length), [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.05; cam.far = 1500;
  cam.updateProjectionMatrix();
  const S = shot.shadow, focus = shot.at;
  const front = tl.front(t), spin = integ(tl.worldRate, t);
  return (
    <>
      <Environment />
      <Sky />
      <fog attach="fog" args={['#c9d6df', 60, 520]} />
      <hemisphereLight args={['#cfe2ff', '#4f4636', 0.6]} />
      <directionalLight position={[focus[0] - 40, 38, focus[2] + 28]} target-position={focus} intensity={3.0} color="#fff1dc" castShadow
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={260} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Stage t={t} tl={tl} /> : (
        <>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]} receiveShadow><planeGeometry args={[1600, 1600]} /><meshStandardMaterial map={tex.grass} roughness={1} /></mesh>
          <Trees layout={trees} views={views} />
          <Pemandangan frame={frame} seed={4 + tl.seed} views={views} />
          {beds.map((g, i) => (
            <mesh key={i} geometry={g} rotation={[-Math.PI / 2, 0, 0]} position={[0, i ? -0.02 : 0.1, 0]} receiveShadow>
              <meshStandardMaterial map={tex.ballast} bumpMap={tex.ballast} bumpScale={2.5} roughness={0.55} />
            </mesh>
          ))}
          <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={tex.wood} bumpMap={tex.wood} bumpScale={1.5} roughness={0.7} /></Many>
          <Rail path={path} o={() => -G / 2} s1={S0} s2={S1} step={1.5} />
          <Rail path={path} o={() => G / 2} s1={S0} s2={S1} step={1.5} />
          <Wet front={front} t={t} tl={tl} />
          <LocoTrain front={front} spin={spin} frame={frame} />
          <WheelFx t={t} tl={tl} front={front} spin={spin} />
        </>
      )}
    </>
  );
};

// a word or two at the top of the frame for the beats that need one
const Label: React.FC<{text: string; frames: number}> = ({text, frames}) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [0, 8, frames - 10, frames], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <div style={{position: 'absolute', top: 130, width: '100%', textAlign: 'center', opacity: o}}>
      <span style={{fontFamily: 'Arial Black, Arial, sans-serif', fontWeight: 900, fontSize: 92, color: '#ffd23a', letterSpacing: 4,
        textShadow: '0 6px 18px rgba(0,0,0,0.75), 0 0 4px #000'}}>{text}</span>
    </div>
  );
};

export const PasirLokomotif: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const t = frame / fps;
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const F = (s: number) => Math.round(s * fps);
  const labels: {text: string; a: number; b: number}[] = [
    {text: 'SELIP', a: 0.4, b: tl.at(1) - 0.2},
    {text: 'BAK PASIR', a: tl.key(2) - 0.2, b: tl.at(3) - 0.2},
    {text: 'MENCENGKERAM', a: tl.key(3) + 0.3, b: tl.at(4) - 0.2},
  ];
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0, 20, 10]}}>
        <Scene frame={frame} t={t} tl={tl} />
      </ThreeCanvas>
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.5} /></Sequence>
      <Sequence from={F(tl.SAND - 0.05)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.35} /></Sequence>
      <Sequence from={F(tl.key(2) - 0.1)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.25} /></Sequence>
      <Sequence from={F(tl.key(3) + 0.3)}><Audio src={staticFile('sfx/metal.wav')} volume={0.3} /></Sequence>
      {labels.filter((l) => l.b > l.a).map((l) => <Sequence key={l.text} from={F(l.a)} durationInFrames={F(l.b - l.a)}><Label text={l.text} frames={F(l.b - l.a)} /></Sequence>)}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
