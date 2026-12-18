import {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {G, Naskah, Rod, Sky, TOP, captionLines, viewsOf} from './dunia';
import {DuniaKereta, Kereta, palangFor} from './duniaKereta';

// The rotary car dumper (Tarahan, Babaranjang coal trains). An open coal wagon has no bottom doors, so a big steel ring
// clamps it and turns it, with its piece of track, to about 160 degrees: the coal falls into the hopper in the pit. The
// ring turns on the line of the couplers, and each wagon has a rotary coupler at one end, so the wagon rolls over while
// its neighbours stay upright and the train is never uncoupled. A positioner arm then pushes the train one wagon on.
// 1 hook (the plant, daylight): camera low beside the next wagon rushing in at the coupler, the ring already turning,
//   the wagon rolls over and the coal pours, the neighbours upright; a second wagon is dumped on the key word.
// 2 the world: a long coal train runs south through the rice fields to the dumper house by the shore (conveyor gallery
//   to a ship at sea), the drone comes down over the full wagons.
// 3 the dark stage: a full wagon rolls in and stops; clamps come down (yellow) and the side bumper closes, the ring
//   turns slowly to 160 degrees on the key word, coal pours into the glowing hopper.
// 4 the dark stage: the blue axis lights through both couplers (key word), close-up of the rotary coupler turning in its
//   housing while the neighbour stays still; then the comparison: axis at the centre of gravity twists the link (red X),
//   axis on the coupler line keeps it straight (green tick).
// 5 the plant in daylight, tandem: the ring comes back, clamps lift, the positioner pushes the train on (key word); the
//   cycle repeats faster, two wagons at once; the camera rises over half-empty, half-full wagons, full ones roll in (loop).

const STAGE: V3 = [5000, 0, 0];
const CMP_X = -40;                          // the comparison models, on the stage floor away from the pit
const RAILY = TOP + 0.146;                  // rail top
const AX = 1.4;                             // coupler line height = the ring's axis
const L = 10.5, HW = 1.5, FL = 1.3, TOPY = 4.1, P = 12.1;   // wagon body length, half width, floor, top; pitch
const R = 4.4, RL = 11.4;                   // ring radius, ring section length
const TH = (160 * Math.PI) / 180;
const LOCO = 18, NCAR = 22, VV = 7;         // the world train
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / Math.max(d, 0.01), 0), 1));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const lerpV = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

// ------------------------------------------------------------------ timeline
type Cyc = {cl: number; s: number; U: number; H: number; D: number; up: number; adv: number; A: number; n: number; tandem: boolean; base: number};
const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const length = n.length;
  const cyc: Cyc[] = [];
  let base = 0, free = -10;
  const add = (want: number, o: {U: number; H: number; D: number; A: number; n?: number; tandem?: boolean; ct?: number; cl0?: number; advAt?: number}) => {
    const ct = o.ct ?? 0.6, s = Math.max(want, free + ct + 0.1), cl = o.cl0 ?? s - ct, up = s + o.U + o.H + o.D + 0.1;
    const c: Cyc = {cl, s, U: o.U, H: o.H, D: o.D, up, adv: Math.max(up + 0.6, o.advAt ?? 0), A: o.A, n: o.n ?? 1, tandem: !!o.tandem, base};
    cyc.push(c); base += c.n; free = c.adv + c.A;
    return c;
  };
  add(0.15, {U: 1.8, H: 1.3, D: 1.5, A: 1.3, cl0: -2});                         // hook: already turning at frame 0
  add(key(0), {U: 2.6, H: 2.0, D: 2.2, A: 2.2, advAt: at(2) + 0.5});            // on the key word; rolls on when beat 3 starts
  add(key(2), {U: 4.5, H: 3.0, D: 3.5, A: 2.2, ct: 1.6});                       // beat 3: slow clamp, slow turn
  const c3 = add(key(3) + 0.6, {U: 4.5, H: 3.0, D: 3.5, A: 2.0, ct: 1.0, advAt: key(4) - 0.4});  // beat 4 turn; pushed on at beat 5's key word
  const tandem0 = c3.adv + c3.A + 0.6;
  for (let s = tandem0; s + 4.9 <= length - 0.3; s = free + 0.6) add(s, {U: 1.3, H: 0.6, D: 1.1, A: 1.3, n: 2, tandem: true, ct: 0.5});
  const cur = (t: number) => { let c: Cyc | undefined; for (const x of cyc) if (t >= x.cl - 0.05) c = x; return c; };
  const thA = (t: number) => { const c = cur(t); return c ? TH * (ramp(t, c.s, c.U) - ramp(t, c.s + c.U + c.H, c.D)) : 0; };
  const thB = (t: number) => (cur(t)?.tandem ? thA(t) : 0);
  const clamp = (t: number) => { const c = cur(t); return c ? ramp(t, c.cl, c.s - c.cl) - ramp(t, c.up, 0.5) : 0; };
  const off = (t: number) => cyc.reduce((a, c) => a + c.n * ramp(t, c.adv, c.A), 0);
  const pourOf = (c: Cyc, t: number) => ramp(t, c.s + c.U * 0.45, c.U * 0.55 + c.H * 0.7);
  const fill = (k: number, t: number) => {
    if (k < 0) return 0;
    let f = 1;
    for (const c of cyc) if (k === c.base || (c.tandem && k === c.base - 1)) f *= 1 - pourOf(c, t);
    return f;
  };
  const rot = (k: number, t: number) => { const c = cur(t); return c && k === c.base ? thA(t) : c && c.tandem && k === c.base - 1 ? thB(t) : 0; };
  // the positioner: carriage z and arm (1 down) from the latest advance
  const pos = (t: number) => {
    let c: Cyc | undefined;
    for (const x of cyc) if (t >= x.adv - 0.7) c = x;
    if (!c) return {z: 2.5 * P, arm: 0, push: 0};
    const push = ramp(t, c.adv, c.A);
    return {z: 2.5 * P - c.n * P * push + c.n * P * ramp(t, c.adv + c.A + 0.5, 1.8), arm: ramp(t, c.adv - 0.7, 0.5) - ramp(t, c.adv + c.A + 0.05, 0.4), push: t > c.adv - 0.2 && t < c.adv + c.A ? 1 : 0};
  };
  // the world train (beat 2): front reaches the dumper house door (s = 430) 2 s before beat 3
  const s0 = 430 - VV * (at(2) - 2 - at(1));
  const front = (t: number) => s0 + VV * (t - at(1));
  const tlen = LOCO + 0.8 + NCAR * P;
  const kereta: (Kereta & {dari: number; sampai: number})[] = [{jalur: 1, len: tlen, front, dari: at(1) - 0.1, sampai: at(2) + 0.1}];
  const ada = (t: number) => kereta.filter((k) => t >= k.dari && t < k.sampai);
  const palang = (t: number) => palangFor([], t);
  // beat 4: the comparison starts once the close-up has had its time
  const cmp0 = key(3) + Math.min(6.5, 0.45 * (at(4) - key(3))), cd = Math.max(at(4) - cmp0, 2);
  const cmp = {t0: cmp0, wrongAt: cmp0 + 0.6, wrongD: 0.3 * cd, rightAt: cmp0 + 0.5 * cd, rightD: 0.3 * cd, xAt: cmp0 + 0.6 + 0.3 * cd, okAt: cmp0 + 0.8 * cd};
  return {at, key, length, cyc, cur, thA, thB, clamp, off, fill, rot, pos, pourOf, front, kereta, ada, palang, cmp, tandem0,
    axis: (t: number) => (t >= at(3) && t < at(4) ? ramp(t, key(3) - 0.2, 0.6) : 0)};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ shared materials
const mk = (c: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({color: c, roughness: 0.6, metalness: 0.3, ...o});
const M = {
  body: mk('#6f806c', {roughness: 0.75, metalness: 0.25}),
  rib: mk('#56654f', {roughness: 0.7}),
  lip: mk('#8a9a83', {roughness: 0.6}),
  dark: mk('#26282c', {metalness: 0.5, roughness: 0.5}),
  wheel: mk('#5b6067', {metalness: 0.8, roughness: 0.35}),
  coal: mk('#161616', {roughness: 0.95, metalness: 0.05, flatShading: true}),
  steel: mk('#a3aab1', {metalness: 0.75, roughness: 0.3}),
  ring: mk('#e39a1c', {metalness: 0.4, roughness: 0.4}),
  ringDark: mk('#b06d14', {metalness: 0.45, roughness: 0.45}),
  teeth: mk('#3a3c40', {metalness: 0.7, roughness: 0.35}),
  rail: mk('#c9ced3', {metalness: 0.9, roughness: 0.25}),
  sleeper: mk('#6c645a', {roughness: 0.9, metalness: 0}),
  ballast: mk('#4b4842', {roughness: 1, metalness: 0}),
  concrete: mk('#6a6e73', {roughness: 0.95, metalness: 0}),
  pit: mk('#34373b', {roughness: 0.95, metalness: 0}),
  hopper: mk('#4d4136', {emissive: '#ff6a10', emissiveIntensity: 0.8, side: THREE.DoubleSide, metalness: 0.4}),
  yellow: mk('#f2c214', {roughness: 0.5, metalness: 0.1}),
  blue: mk('#2f5d8a', {roughness: 0.5}),
  wall: mk('#c9c4b8', {roughness: 0.9, metalness: 0}),
  roof: mk('#2f5d8a', {roughness: 0.6}),
  loco: mk('#f1f0ea', {roughness: 0.45, metalness: 0.3}),
  locoBlue: mk('#1f4e9c', {roughness: 0.45}),
  locoOr: mk('#e86a1a', {roughness: 0.45}),
  glass: mk('#1b2430', {roughness: 0.1, metalness: 0.5}),
  hull: mk('#7a1f1f', {roughness: 0.7}),
  water: mk('#2a6f9f', {roughness: 0.2, metalness: 0.3}),
};
const B: React.FC<{p: V3; s: V3; m: THREE.Material; r?: V3; sh?: boolean}> = ({p, s, m, r, sh = true}) => (
  <mesh position={p} rotation={r} material={m} castShadow={sh} receiveShadow><boxGeometry args={s} /></mesh>
);
const Glow: React.FC<{c: string; e: string; k: number; base?: string}> = ({c, e, k, base = '#8a8f96'}) => (
  <meshStandardMaterial color={k > 0.5 ? c : base} emissive={e} emissiveIntensity={k * 1.6} metalness={0.4} roughness={0.4} toneMapped={k < 0.5} />
);

// ------------------------------------------------------------------ the open coal wagon (local: centre at z = 0, front -z)
const STAKES = [-4.4, -2.65, -0.9, 0.9, 2.65, 4.4];
const Wagon: React.FC<{fill: number; head: number; glow?: number}> = ({fill, head, glow = 0}) => {
  const yc = FL + 0.1 + (TOPY - FL - 0.3) * Math.min(fill * 1.2, 1), mid = (FL + TOPY) / 2, h = TOPY - FL;
  return (
    <group>
      {/* two bogies: side frames, bolster, two wheelsets */}
      {[-3.6, 3.6].map((bz) => (
        <group key={bz} position={[0, RAILY + 0.46, bz]}>
          {[-1, 1].map((sx) => <B key={sx} p={[sx * 0.98, 0.05, 0]} s={[0.16, 0.36, 2.5]} m={M.dark} />)}
          <B p={[0, 0.28, 0]} s={[2.1, 0.26, 0.45]} m={M.dark} />
          {[-0.9, 0.9].map((wz) => (
            <group key={wz}>
              {[-G / 2, G / 2].map((wx) => <mesh key={wx} position={[wx, 0, wz]} rotation={[0, 0, Math.PI / 2]} material={M.wheel} castShadow><cylinderGeometry args={[0.46, 0.46, 0.14, 20]} /></mesh>)}
              <mesh position={[0, 0, wz]} rotation={[0, 0, Math.PI / 2]} material={M.dark}><cylinderGeometry args={[0.08, 0.08, 1.9, 8]} /></mesh>
            </group>
          ))}
        </group>
      ))}
      {/* underframe and the open box: floor, walls, outside stakes, belt rail, the thick top lip */}
      <B p={[0, FL - 0.22, 0]} s={[0.55, 0.42, L + 0.3]} m={M.dark} />
      {[-1, 1].map((sd) => (
        <group key={sd}>
          <B p={[sd * (HW - 0.1), FL - 0.12, 0]} s={[0.18, 0.24, L]} m={M.rib} />
          <B p={[sd * (HW - 0.04), mid, 0]} s={[0.08, h, L]} m={M.body} />
          <B p={[0, mid, sd * (L / 2 - 0.04)]} s={[2 * HW, h, 0.08]} m={M.body} />
          {STAKES.map((z) => <B key={z} p={[sd * (HW + 0.05), mid - 0.05, z]} s={[0.1, h - 0.1, 0.16]} m={M.rib} sh={false} />)}
          {[-0.9, 0, 0.9].map((x) => <B key={x} p={[x, mid - 0.05, sd * (L / 2 + 0.05)]} s={[0.16, h - 0.1, 0.1]} m={M.rib} sh={false} />)}
          <B p={[sd * (HW + 0.06), 2.6, 0]} s={[0.08, 0.14, L]} m={M.rib} sh={false} />
          <B p={[sd * HW, TOPY + 0.06, 0]} s={[0.24, 0.16, L + 0.12]} m={M.lip} />
          <B p={[0, TOPY + 0.06, sd * L / 2]} s={[2 * HW + 0.12, 0.16, 0.24]} m={M.lip} />
          <B p={[0, AX - 0.2, sd * (L / 2 + 0.06)]} s={[2.5, 0.42, 0.14]} m={M.dark} />
        </group>
      ))}
      <B p={[0, FL + 0.05, 0]} s={[2 * HW, 0.1, L]} m={M.body} />
      {/* the coal: a black load, heaped above the lip when full */}
      {fill > 0.02 && <B p={[0, (FL + 0.1 + yc) / 2, 0]} s={[2 * HW - 0.18, yc - FL - 0.1, L - 0.18]} m={M.coal} sh={false} />}
      {fill > 0.55 && [-2.6, 2.6].map((z) => (
        <mesh key={z} position={[0, yc, z]} scale={[1.3, 0.6 * (fill - 0.55) / 0.45 + 0.01, 2.5]} material={M.coal} castShadow><icosahedronGeometry args={[1, 1]} /></mesh>
      ))}
      {/* rear: fixed coupler (shank + knuckle) */}
      <B p={[0, AX, L / 2 + 0.32]} s={[0.24, 0.24, 0.6]} m={M.dark} />
      <B p={[0, AX, L / 2 + 0.68]} s={[0.5, 0.42, 0.25]} m={M.steel} />
      {/* front: the rotary coupler: its round housing turns with this wagon, the head with the wagon ahead */}
      <group position={[0, AX, -L / 2 - 0.14]}>
        <mesh><torusGeometry args={[0.36, 0.1, 10, 28]} /><Glow c="#7fe0ff" e="#1aa8ff" k={glow} base="#8d949b" /></mesh>
        <mesh position={[0, 0, 0.07]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.5, 0.5, 0.1, 24]} /><Glow c="#57c8ff" e="#1a8cff" k={glow} base="#5d636a" /></mesh>
        {Array.from({length: 6}, (_, i) => <B key={i} p={[Math.cos(i * 1.047) * 0.42, Math.sin(i * 1.047) * 0.42, -0.0]} s={[0.07, 0.07, 0.08]} m={M.dark} sh={false} />)}
      </group>
      <group position={[0, AX, 0]} rotation={[0, 0, head]}>
        <B p={[0, 0, -L / 2 - 0.4]} s={[0.24, 0.24, 0.6]} m={M.dark} />
        <B p={[0, 0, -L / 2 - 0.68]} s={[0.5, 0.42, 0.25]} m={M.steel} />
        <B p={[0.17, 0.22, -L / 2 - 0.62]} s={[0.14, 0.05, 0.36]} m={M.yellow} sh={false} />
      </group>
    </group>
  );
};
// a wagon turned about the coupler line by th
const Turned: React.FC<{z: number; th: number; children: React.ReactNode}> = ({z, th, children}) => (
  <group position={[0, AX, z]} rotation={[0, 0, th]}><group position={[0, -AX, 0]}>{children}</group></group>
);

// ------------------------------------------------------------------ the ring (local: on the axis; the wagon swings to -x)
const TEETH = Array.from({length: 44}, (_, i) => (i / 44) * Math.PI * 2);
const Ring: React.FC<{th: number; clamp: number; lit: number}> = ({th, clamp, lit}) => {
  const phi = lerp(-0.95, 0, clamp), lock = clamp > 0.96 ? 1 : 0;
  const bump = -2.25 + 0.47 * clamp;
  return (
    <group rotation={[0, 0, th]}>
      {[-1, 1].map((sd) => {
        const z = sd * (RL / 2 - 0.35);
        return (
          <group key={sd} position={[0, 0, z]}>
            <mesh material={M.ring} castShadow><torusGeometry args={[R, 0.34, 12, 72]} /></mesh>
            <mesh material={M.ringDark}><torusGeometry args={[R - 0.5, 0.14, 8, 64]} /></mesh>
            {/* box-girder web between the two hoops */}
            {TEETH.filter((_, i) => i % 4 === 0).map((a) => <B key={a} p={[Math.cos(a) * (R - 0.25), Math.sin(a) * (R - 0.25), 0]} s={[0.5, 0.14, 0.5]} r={[0, 0, a]} m={M.ringDark} sh={false} />)}
            {/* the drive ring's teeth */}
            {sd > 0 && TEETH.map((a) => <B key={a} p={[Math.cos(a) * (R + 0.44), Math.sin(a) * (R + 0.44), 0]} s={[0.28, 0.24, 0.3]} r={[0, 0, a]} m={M.teeth} sh={false} />)}
            {/* struts from the deck to the hoop, the posts that carry the clamp beam and the side frame */}
            {[-1.2, 1.2].map((x) => <B key={x} p={[x, -2.94, 0]} s={[0.4, 2.6, 0.4]} m={M.ring} />)}
            <B p={[0, -1.85, 0]} s={[3.8, 0.4, 0.4]} m={M.ring} />
            <B p={[2.6, 0.85, 0]} s={[0.36, 4.9, 0.36]} m={M.ring} />
            <B p={[-2.6, 0.3, 0]} s={[0.36, 4.6, 0.36]} m={M.ring} />
            <B p={[-3.15, 2.45, 0]} s={[1.2, 0.36, 0.36]} m={M.ring} />
            <B p={[3.25, 3.0, 0]} s={[1.2, 0.36, 0.36]} m={M.ring} />
            <B p={[-2.2, -1.75, 0]} s={[0.9, 0.36, 0.36]} m={M.ring} />
          </group>
        );
      })}
      {/* longitudinal girders tying the hoops */}
      {[0.5, 2.6, 3.7, 5.0].map((a) => <B key={a} p={[Math.cos(a) * R, Math.sin(a) * R, 0]} s={[0.42, 0.42, RL - 0.7]} r={[0, 0, a]} m={M.ringDark} />)}
      {/* the turning piece of track: deck and rails */}
      <B p={[0, TOP - AX - 0.3, 0]} s={[3.8, 0.6, RL]} m={M.ringDark} />
      {[-G / 2, G / 2].map((x) => <B key={x} p={[x, RAILY - AX - 0.073, 0]} s={[0.08, 0.146, RL]} m={M.rail} />)}
      {/* side frame with the bumper that closes onto the wagon side */}
      <B p={[-2.6, 2.45, 0]} s={[0.3, 0.3, RL - 0.6]} m={M.ring} />
      <mesh position={[bump, 2.3, 0]} castShadow><boxGeometry args={[0.24, 0.9, RL - 1.6]} /><Glow c="#ffe14a" e="#ffb000" k={lit * clamp} base="#3b3f45" /></mesh>
      {[-3, 0, 3].map((z) => <Rod key={z} a={[-2.6, 2.3, z]} b={[bump - 0.1, 2.3, z]} r={0.08} c="#cfd4da" />)}
      {/* clamp beam over the +x side and two clamp arms that come down onto the top lip */}
      <B p={[2.6, 3.35, 0]} s={[0.46, 0.46, RL - 0.4]} m={M.ring} />
      {[-2.8, 2.8].map((z) => {
        const ex = -0.9 * Math.cos(phi) - 0.15 * Math.sin(phi), ey = -0.9 * Math.sin(phi) + 0.15 * Math.cos(phi);
        return (
          <group key={z}>
            <group position={[2.45, 3.2, z]} rotation={[0, 0, phi]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} material={M.dark}><cylinderGeometry args={[0.18, 0.18, 0.62, 14]} /></mesh>
              <B p={[-0.75, 0, 0]} s={[1.6, 0.3, 0.44]} m={M.ringDark} />
              <mesh position={[-1.2, -0.3, 0]} castShadow><boxGeometry args={[0.6, 0.25, 0.75]} /><Glow c="#ffe14a" e="#ffc400" k={lit * lock} base="#2d3035" /></mesh>
            </group>
            <Rod a={[2.75, 4.35, z]} b={[2.45 + ex, 3.2 + ey, z]} r={0.09} c="#cfd4da" />
          </group>
        );
      })}
    </group>
  );
};

// ------------------------------------------------------------------ falling coal: one instanced mesh, fixed size
const NP = 240;
const Particles: React.FC<{pts: {p: V3; s: number}[]}> = ({pts}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < NP; i++) {
      const x = pts[i];
      e.set(i * 0.7, i * 1.3, 0); q.setFromEuler(e);
      m.compose(new THREE.Vector3(...(x ? x.p : [0, -50, 0] as V3)), q, new THREE.Vector3(...(x ? [x.s, x.s, x.s] : [0.001, 0.001, 0.001])));
      ref.current!.setMatrixAt(i, m);
    }
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [pts]);
  return <instancedMesh ref={ref} args={[undefined, undefined, NP]} frustumCulled={false} material={M.coal}><dodecahedronGeometry args={[0.16, 0]} /></instancedMesh>;
};
const pour = (tl: TL, t: number) => {
  const c = tl.cur(t), out: {p: V3; s: number}[] = [];
  if (!c) return out;
  const w0 = c.s + c.U * 0.45, w1 = c.s + c.U + c.H * 0.75, T = 1.05;
  for (const [zc, th] of c.tandem ? [[0, tl.thA(t)], [-P, tl.thB(t)]] : [[0, tl.thA(t)]]) {
    for (let i = 0; i < NP / 2; i++) {
      const ph = rand(i * 3 + 1) * T, m = Math.floor((t - w0 - ph) / T), b = w0 + ph + m * T, tau = t - b;
      if (m < 0 || b > w1 || tau < 0) continue;
      const lx = (rand(i * 5 + 2) - 0.5) * 2.6, lz = (rand(i * 7 + 3) - 0.5) * 9.6, ry = TOPY - AX - 0.1;
      const a = th - 0.15, px = lx * Math.cos(a) - ry * Math.sin(a), py = lx * Math.sin(a) + ry * Math.cos(a) + AX;
      const y = py - 4.9 * tau * tau - 0.8 * tau;
      if (y < -9.2) continue;
      out.push({p: [px - 0.6 * tau, y, zc + lz], s: 0.6 + rand(i * 11) * 1.2});
    }
  }
  return out;
};

// ------------------------------------------------------------------ the plant: floor with the pit, rings, train, positioner
const SLEEP = (() => {
  const a: {p: V3}[] = [];
  for (let z = 6.6; z < 135; z += 0.65) a.push({p: [0, TOP - 0.08, z]});
  for (let z = -P - 6.6; z > -135; z -= 0.65) a.push({p: [0, TOP - 0.08, z]});
  return a;
})();
const Sleepers: React.FC = () => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    SLEEP.forEach((s, i) => { m.makeTranslation(...s.p); ref.current!.setMatrixAt(i, m); });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[undefined, undefined, SLEEP.length]} frustumCulled={false} material={M.sleeper} receiveShadow><boxGeometry args={[2.6, 0.16, 0.26]} /></instancedMesh>;
};

const Plant: React.FC<{t: number; tl: TL; dark: boolean}> = ({t, tl, dark}) => {
  const off = tl.off(t), k0 = Math.floor(off), c = tl.cur(t), pz = tl.pos(t);
  const lit = dark ? 1 : 0.8, axis = tl.axis(t), clamp = tl.clamp(t);
  const pile = c ? 1.2 + 1.6 * tl.pourOf(c, t) : 1.2;
  const phiArm = lerp(-1.1, 0.01, pz.arm);
  return (
    <group position={STAGE}>
      {/* concrete floor around the pit, yellow edge lines */}
      <B p={[-32.8, -0.5, 0]} s={[54.4, 1, 400]} m={M.concrete} sh={false} />
      <B p={[105.6, -0.5, 0]} s={[200, 1, 400]} m={M.concrete} sh={false} />
      <B p={[0, -0.5, 106.2]} s={[11.2, 1, 200]} m={M.concrete} sh={false} />
      <B p={[0, -0.5, -P - 106.2]} s={[11.2, 1, 200]} m={M.concrete} sh={false} />
      {[-5.8, 5.8].map((x) => <B key={x} p={[x, 0.01, -P / 2]} s={[0.3, 0.02, P + 12.8]} m={M.yellow} sh={false} />)}
      {/* the pit: walls, floor, a hopper under each ring with the coal heap growing in it */}
      {[-6.1, 6.1].map((x) => <B key={x} p={[x, -5.5, -P / 2]} s={[1, 9, P + 12.4]} m={M.pit} sh={false} />)}
      {[6.7, -P - 6.7].map((z) => <B key={z} p={[0, -5.5, z]} s={[11.2, 9, 1]} m={M.pit} sh={false} />)}
      <B p={[0, -10, -P / 2]} s={[11.2, 0.4, P + 12.4]} m={M.pit} sh={false} />
      {[0, -P].map((zc) => (
        <group key={zc} position={[0, 0, zc]}>
          <mesh position={[0, -7.3, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 1]} material={M.hopper}>
            <cylinderGeometry args={[5.0, 1.0, 4.4, 4, 1, true]} />
          </mesh>
          <mesh position={[0, -9.4 + pile / 2, 0]} material={M.coal}><coneGeometry args={[2.0, pile, 9]} /></mesh>
          {/* support rollers on cross beams under each hoop */}
          {[-1, 1].map((sd) => (
            <group key={sd} position={[0, 0, sd * (RL / 2 - 0.35)]}>
              <B p={[0, -5.0, 0]} s={[11.6, 0.6, 0.7]} m={M.dark} />
              {[-1, 1].map((sx) => (
                <group key={sx}>
                  <mesh position={[sx * 2.91, AX - 4.15, 0]} rotation={[Math.PI / 2, 0, 0]} material={M.steel}><cylinderGeometry args={[0.36, 0.36, 0.6, 20]} /></mesh>
                  <B p={[sx * 2.91, -3.95, 0]} s={[0.5, 1.6, 0.8]} m={M.dark} />
                </group>
              ))}
            </group>
          ))}
          <pointLight position={[0, -4, 0]} color="#ff8a2a" intensity={dark ? 160 : 60} distance={22} decay={1.5} />
        </group>
      ))}
      {/* drive: motor house and pinion beside the toothed hoop */}
      <B p={[6.6, 0.8, RL / 2 - 0.35]} s={[1.8, 1.6, 1.4]} m={M.blue} />
      <mesh position={[5.35, 0.2, RL / 2 - 0.35]} rotation={[Math.PI / 2, 0, 0]} material={M.teeth}><cylinderGeometry args={[0.55, 0.55, 0.36, 12]} /></mesh>
      {/* the track off the rings */}
      <Sleepers />
      {[[6.4, 135], [-P - 6.4, -135]].map(([a, b]) => (
        <group key={a}>
          <B p={[0, 0.14, (a + b) / 2]} s={[3.6, 0.28, Math.abs(b - a)]} m={M.ballast} sh={false} />
          {[-G / 2, G / 2].map((x) => <B key={x} p={[x, RAILY - 0.073, (a + b) / 2]} s={[0.08, 0.146, Math.abs(b - a)]} m={M.rail} sh={false} />)}
        </group>
      ))}
      {/* the two rings (the second one turns only in tandem) */}
      <group position={[0, AX, 0]}><Ring th={tl.thA(t)} clamp={clamp} lit={lit} /></group>
      <group position={[0, AX, -P]}><Ring th={tl.thB(t)} clamp={c?.tandem ? clamp : 0} lit={lit} /></group>
      {/* the train: wagon k sits at (k - off) wagons; dumped ones are empty */}
      {Array.from({length: 19}, (_, i) => k0 - 9 + i).map((k) => {
        const z = (k - off) * P;
        return (
          <Turned key={k} z={z} th={tl.rot(k, t)}>
            <Wagon fill={tl.fill(k, t)} head={tl.rot(k - 1, t) - tl.rot(k, t)} glow={axis} />
          </Turned>
        );
      })}
      <Particles pts={pour(tl, t)} />
      {/* the positioner: carriage on its own rail beside the track, arm drops between two wagons and pushes */}
      {[6.4, 7.6].map((x) => <B key={x} p={[x, 0.08, 20]} s={[0.14, 0.16, 44]} m={M.rail} sh={false} />)}
      <group position={[7.0, 0, pz.z]}>
        <B p={[0, 0.95, 0]} s={[1.9, 1.5, 3.4]} m={M.yellow} />
        <B p={[0, 1.85, 0]} s={[1.5, 0.3, 2.6]} m={M.dark} />
        {[-1.1, 1.1].map((z) => [-0.6, 0.6].map((x) => <mesh key={`${x}${z}`} position={[x, 0.3, z]} rotation={[0, 0, Math.PI / 2]} material={M.dark}><cylinderGeometry args={[0.3, 0.3, 0.2, 12]} /></mesh>))}
        <group position={[-0.9, 1.9, 0]} rotation={[0, 0, phiArm]}>
          <mesh position={[-2.8, 0, 0]} castShadow><boxGeometry args={[5.6, 0.34, 0.38]} /><Glow c="#7dff9a" e="#19e07a" k={pz.push * lit} base="#e0a21c" /></mesh>
          <B p={[-5.5, -0.25, 0]} s={[0.4, 0.7, 0.5]} m={M.dark} />
        </group>
      </group>
      {/* the axis: one blue line through every coupler (beat 4) */}
      {axis > 0.01 && <pointLight position={[-1.6, 3.4, P / 2]} color="#dff4ff" intensity={30 * axis} distance={8} decay={1.5} />}
      {axis > 0.01 && (
        <mesh position={[0, AX, -P / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 4 * P, 8]} />
          <meshBasicMaterial color="#5fd0ff" transparent opacity={0.9 * axis} toneMapped={false} />
        </mesh>
      )}
      {/* the harbour around it in daylight: coal stockpiles, the quay, the sea and a bulk ship */}
      {!dark && (
        <>
          {[-40, 5, 50].map((z, i) => <mesh key={z} position={[42 + i * 4, 4, z]} material={M.coal} castShadow><coneGeometry args={[15, 9, 10]} /></mesh>)}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-530, -1.6, 0]} material={M.water}><planeGeometry args={[940, 1200]} /></mesh>
          <B p={[-60.5, -0.8, 0]} s={[1, 1.6, 400]} m={M.pit} sh={false} />
          <group position={[-82, 0, -10]}>
            <B p={[0, 1.5, 0]} s={[22, 7, 150]} m={M.hull} />
            <B p={[0, 5.2, 0]} s={[21, 0.4, 148]} m={M.steel} />
            <B p={[0, 10, 66]} s={[16, 10, 12]} m={M.loco} />
          </group>
        </>
      )}
      {dark && <Banding t={t} tl={tl} />}
    </group>
  );
};

// ------------------------------------------------------------------ beat 4's comparison: axis at the centre of gravity vs on the couplers
const Banding: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const C = tl.cmp, wr = (120 * Math.PI / 180) * ramp(t, C.wrongAt, C.wrongD), ok = TH * ramp(t, C.rightAt, C.rightD);
  const CG = 2.75;
  const pair = (dx: number, wrong: boolean) => {
    const th = wrong ? wr : ok, pivot = wrong ? CG : AX, twist = wrong ? wr * 0.35 : 0;
    // A's front coupler point, turned about the pivot
    const ry = AX - pivot, ax = -ry * Math.sin(th), ay = pivot + ry * Math.cos(th);
    const zl = -L / 2 - 0.8;
    const lineC = wrong ? '#ff3b30' : '#5fd0ff';
    return (
      <group position={[CMP_X + dx, 3.2, 0]} scale={0.45}>
        {/* the neighbour B on a short track plinth */}
        <B p={[0, TOP - 0.3, -P]} s={[3.6, 0.6, L + 1.2]} m={M.pit} />
        {[-G / 2, G / 2].map((x) => <B key={x} p={[x, RAILY - 0.073, -P]} s={[0.08, 0.146, L + 1.2]} m={M.rail} sh={false} />)}
        <Turned z={-P} th={twist}><Wagon fill={0} head={0} /></Turned>
        {/* A in its hoops, turning about the pivot */}
        <group position={[0, pivot, 0]} rotation={[0, 0, th]}>
          {[-1, 1].map((sd) => <mesh key={sd} position={[0, 0, sd * (RL / 2 - 0.35)]} material={M.ring}><torusGeometry args={[R, 0.3, 10, 56]} /></mesh>)}
          <group position={[0, -pivot, 0]}><Wagon fill={1} head={0} /></group>
        </group>
        <mesh position={[0, pivot, -P / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.09, 2.4 * P, 8]} /><meshBasicMaterial color={lineC} toneMapped={false} />
        </mesh>
        {/* the link between A and B: red and stretched when it twists */}
        <Rod a={[ax, ay, zl]} b={[0, AX, -P + L / 2 + 0.8]} r={0.16} c={wrong ? '#ff3b30' : '#19e07a'} glow={wrong ? 0 : 0.2} />
        {wrong && th > 0.2 && <mesh position={[ax, ay, zl]}><sphereGeometry args={[0.5, 14, 10]} /><meshBasicMaterial color="#ff2a1a" transparent opacity={0.7} toneMapped={false} /></mesh>}
      </group>
    );
  };
  return (
    <>
      <B p={[CMP_X, -0.02, -P / 2]} s={[22, 0.04, 30]} m={M.pit} sh={false} />
      {pair(-3.4, true)}
      {pair(3.4, false)}
    </>
  );
};

// ------------------------------------------------------------------ the world: the coal train and the dumper house by the shore
const Loco: React.FC = () => (
  <group>
    {[-5.5, 5.5].map((bz) => (
      <group key={bz} position={[0, RAILY + 0.5, bz]}>
        <B p={[0, 0.1, 0]} s={[2.3, 0.6, 4.2]} m={M.dark} />
        {[-1.5, 0, 1.5].map((wz) => [-G / 2, G / 2].map((wx) => <mesh key={`${wz}${wx}`} position={[wx, 0, wz]} rotation={[0, 0, Math.PI / 2]} material={M.wheel}><cylinderGeometry args={[0.5, 0.5, 0.14, 18]} /></mesh>))}
      </group>
    ))}
    <B p={[0, 1.55, 0]} s={[2.9, 0.5, LOCO]} m={M.dark} />
    <B p={[0, 3.0, 1.8]} s={[2.4, 2.4, LOCO - 5]} m={M.loco} />
    <B p={[0, 2.2, 1.8]} s={[2.42, 0.35, LOCO - 5]} m={M.locoBlue} />
    <B p={[0, 2.55, 1.8]} s={[2.42, 0.18, LOCO - 5]} m={M.locoOr} />
    {[-1, 1].map((sd) => Array.from({length: 6}, (_, i) => <B key={`${sd}${i}`} p={[sd * 1.22, 3.3, -2 + i * 2]} s={[0.04, 1.0, 1.2]} m={M.dark} sh={false} />))}
    {/* the cab at the front (-z) */}
    <B p={[0, 3.3, -LOCO / 2 + 2.2]} s={[2.9, 3.0, 3.4]} m={M.loco} />
    <B p={[0, 2.1, -LOCO / 2 + 2.2]} s={[2.92, 0.45, 3.42]} m={M.locoBlue} />
    <B p={[0, 3.9, -LOCO / 2 + 0.48]} s={[2.5, 0.9, 0.06]} m={M.glass} sh={false} />
    {[-1, 1].map((sd) => <B key={sd} p={[sd * 1.46, 3.9, -LOCO / 2 + 2.2]} s={[0.04, 0.8, 1.4]} m={M.glass} sh={false} />)}
    <B p={[0, 4.9, -LOCO / 2 + 2.2]} s={[3.0, 0.2, 3.6]} m={M.locoOr} />
    <mesh position={[0, 2.6, -LOCO / 2 + 0.45]}><boxGeometry args={[0.5, 0.3, 0.05]} /><meshStandardMaterial color="#fff" emissive="#fff6d0" emissiveIntensity={2} toneMapped={false} /></mesh>
    <B p={[0, 1.35, -LOCO / 2 + 0.2]} s={[2.9, 0.5, 0.3]} m={M.locoOr} />
  </group>
);
const KeretaBatubara: React.FC<{front: number; camZ: number}> = ({front, camZ}) => (
  <>
    <group position={[0, 0, -front + LOCO / 2]}><Loco /></group>
    {Array.from({length: NCAR}, (_, k) => -front + LOCO + 0.8 + L / 2 + 0.8 + k * P).map((z, k) => (
      Math.abs(z - camZ) < 330 && <group key={k} position={[0, 0, z]}><Wagon fill={1} head={0} /></group>
    ))}
  </>
);
const ZD = -450;   // the dumper house: z -430..-470 on track 1, between two masts
const RumahPembalik: React.FC = () => (
  <group position={[0, 0, ZD]}>
    {/* walls round a door over track 1 */}
    <B p={[-2.5, 7, 0]} s={[0.4, 14, 40]} m={M.wall} />
    <B p={[14, 7, 0]} s={[0.4, 14, 40]} m={M.wall} />
    <B p={[5.75, 7, -20]} s={[16.9, 14, 0.4]} m={M.wall} />
    <B p={[8.3, 7, 20]} s={[11.4, 14, 0.4]} m={M.wall} />
    <B p={[0, 10.5, 20]} s={[5, 7, 0.4]} m={M.wall} />
    <B p={[5.75, 14.2, 0]} s={[17.6, 0.5, 41]} m={M.roof} />
    <B p={[0, 7.2, 20.25]} s={[5, 0.4, 0.1]} m={M.yellow} sh={false} />
    <mesh position={[0, 3.5, 19.9]}><planeGeometry args={[4.8, 7]} /><meshBasicMaterial color="#0d0f12" /></mesh>
    {/* the conveyor gallery to the ship loader on the shore, over track 2 and the fields */}
    <mesh position={[-90, 12.5, 0]} rotation={[0, 0, 0.03]} castShadow><boxGeometry args={[176, 2.4, 3]} /><meshStandardMaterial color="#d6d2c6" roughness={0.8} /></mesh>
    {[-20, -45, -70, -95, -120, -145, -170].map((x) => <B key={x} p={[x, 6, 0]} s={[0.8, 12, 0.8]} m={M.steel} />)}
    <B p={[-182, 10, 0]} s={[4, 20, 4]} m={M.yellow} />
    <B p={[-196, 18, 0]} s={[26, 1.4, 2]} m={M.yellow} />
    <group position={[-222, 0, 0]}>
      <B p={[0, 1.5, 0]} s={[20, 6, 110]} m={M.hull} />
      <B p={[0, 4.7, 0]} s={[19, 0.4, 108]} m={M.steel} />
      <B p={[0, 9.5, 46]} s={[14, 9, 10]} m={M.loco} />
    </group>
  </group>
);

// ------------------------------------------------------------------ cameras: one shot per line, moving all through it
type Shot = {cam: V3; at: V3; fov: number; shadow: number; stage?: boolean; dark?: boolean};
const st = (v: V3): V3 => [STAGE[0] + v[0], STAGE[1] + v[1], STAGE[2] + v[2]];
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => [
  // 1 hook: low beside the next full wagon, pushing in at the coupler while the ring already turns
  {from: 0, look: (_u, t) => {
    const push = smooth(Math.min(t / 1.5, 1)), s2 = smooth(Math.min(Math.max((t - 1.5) / Math.max(tl.at(1) - 1.5, 1), 0), 1));
    return {cam: st(lerpV(lerpV([-7.5, 5.0, 30], [-7.0, 5.2, 17], push), [-10.5, 7.5, 15], s2)), at: st([0, 1.3, -1.5]), fov: 52, shadow: 30, stage: true};
  }},
  // 2 the world: drone over the rice fields with the coal train, down over its full wagons by the dumper house
  {from: tl.at(1) - 0.1, look: (u, t) => {
    const zf = -tl.front(t), zw = zf + LOCO + 0.8 + 0.8 + L / 2 + 3 * P, k = smooth(u);
    return {cam: lerpV([42, 26, zf + 22], [13, 13, zw + 13], k), at: lerpV([-25, 1, zf - 30], [0, 3.2, zw - 7], k), fov: 50, shadow: lerp(110, 40, k)};
  }},
  // 3 the dark stage: three-quarter from the side the top swings to, orbiting slowly
  {from: tl.at(2) - 0.1, look: (u) => {
    const a = lerp(-0.55, -0.85, u), r = 21;
    return {cam: st([r * Math.sin(a), 11 - 1.5 * u, r * Math.cos(a)]), at: st([-0.8, -0.8, -1.0]), fov: 50, shadow: 30, stage: true, dark: true};
  }},
  // 4 wide on the axis, in to the rotary coupler, across to the comparison
  {from: tl.at(3) - 0.1, look: (u, t) => {
    const k12 = ramp(t, tl.key(3) + 0.2, 1.3), k23 = ramp(t, tl.cmp.t0 - 0.2, 1.4);
    const p1 = {cam: [-10, 5, 17 - 2 * u] as V3, at: [0, 1.4, -2] as V3};
    // looking down into the gap between the two wagon ends (z = P/2), the neighbour's rotary housing lit blue
    const p2 = {cam: [-4.2 - 0.6 * u, 6.0 - 0.4 * u, P / 2 + 0.02] as V3, at: [0, 1.4, P / 2] as V3};
    const p3 = {cam: [CMP_X - 1 + 2 * u, 16, 19 - 2 * u] as V3, at: [CMP_X, 2.4, -4.5] as V3};
    const cam = lerpV(lerpV(p1.cam, p2.cam, k12), p3.cam, k23), at = lerpV(lerpV(p1.at, p2.at, k12), p3.at, k23);
    return {cam: st(cam), at: st(at), fov: lerp(lerp(50, 34, k12), 48, k23), shadow: 30, stage: true, dark: true};
  }},
  // 5 the plant in daylight, rising and pulling back over the long train
  {from: tl.at(4) - 0.1, look: (u) => {
    const k = smooth(u);
    return {cam: st(lerpV([-13, 6.5, 17], [-32, 40, 48], k)), at: st(lerpV([0, 1.2, -3], [0, 0, -12], k)), fov: 52, shadow: lerp(35, 90, k), stage: true};
  }},
];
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
  return (
    <>
      {shot.dark ? (
        <>
          <color attach="background" args={['#0c1117']} />
          <fog attach="fog" args={['#0c1117', 45, 230]} />
          <hemisphereLight args={['#a9bfe0', '#1c2026', 0.75]} />
          <ambientLight intensity={0.45} color="#dfe8ff" />
        </>
      ) : (
        <>
          <Sky />
          <fog attach="fog" args={['#d4e2ec', 150, 1400]} />
          <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} />
          <ambientLight intensity={0.9} color="#fff8ee" />
        </>
      )}
      <directionalLight position={[f[0] - 60, 70, f[2] + 45]} target-position={f} intensity={shot.dark ? 2.6 : 3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {shot.stage ? <Plant t={t} tl={tl} dark={!!shot.dark} /> : (
        <DuniaKereta frame={frame} t={t} palangAt={tl.palang} kereta={tl.ada(t)} views={views}>
          {tl.ada(t).map((k, i) => <KeretaBatubara key={i} front={k.front(t)} camZ={shot.at[2]} />)}
          <RumahPembalik />
        </DuniaKereta>
      )}
    </>
  );
};

// ------------------------------------------------------------------ overlay: the comparison marks, the tandem label
const Overlay: React.FC<{t: number; tl: TL}> = ({t, tl}) => {
  const C = tl.cmp, inB4 = t >= tl.at(3) && t < tl.at(4), inB5 = t >= tl.tandem0 - 0.6;
  const x = inB4 ? ramp(t, C.xAt, 0.3) : 0, ok = inB4 ? ramp(t, C.okAt, 0.3) : 0, lab = inB5 ? ramp(t, tl.tandem0 - 0.6, 0.4) : 0;
  const mark = (k: number, left: string, txt: string, c: string, sub: string) => k > 0.01 && (
    <div style={{position: 'absolute', top: 330, left, width: 360, marginLeft: -180, textAlign: 'center', opacity: k, transform: `scale(${0.6 + 0.4 * k})`}}>
      <div style={{fontSize: 190, fontWeight: 900, color: c, lineHeight: 1, textShadow: '0 0 30px rgba(0,0,0,0.7)'}}>{txt}</div>
      <div style={{fontSize: 46, fontWeight: 800, color: '#fff', textShadow: '0 4px 0 rgba(0,0,0,0.6)'}}>{sub}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{pointerEvents: 'none', fontFamily: 'sans-serif'}}>
      {mark(x, '27%', '✕', '#ff3b30', 'titik berat')}
      {mark(ok, '73%', '✓', '#19e07a', 'garis perangkai')}
      {lab > 0.01 && (
        <div style={{position: 'absolute', top: 300, width: '100%', textAlign: 'center', opacity: lab}}>
          <span style={{background: 'rgba(15,20,28,0.75)', color: '#ffd23a', fontSize: 64, fontWeight: 900, padding: '14px 34px', borderRadius: 18}}>2 GERBONG SEKALIGUS</span>
        </div>
      )}
    </AbsoluteFill>
  );
};

export const PembalikGerbong: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const fr = (s: number) => Math.max(0, Math.round(s * fps));
  const S = (at: number, name: string, v: number, k?: string, dur?: number) =>
    <Sequence key={k ?? `${name}${at}`} from={fr(at)} durationInFrames={dur ? fr(dur) : undefined}><Audio src={staticFile(`sfx/${name}.wav`)} volume={v} /></Sequence>;
  const c = tl.cyc;
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={frame / fps} tl={tl} />
      </ThreeCanvas>
      <Overlay t={frame / fps} tl={tl} />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.4} /></Sequence>
      {/* 1: the ring turning, the coal pouring; again on the key word */}
      {S(0.1, 'machine', 0.3, 'm0', 3)}
      {S(c[0].s + c[0].U * 0.5, 'boom', 0.3, 'b0')}
      {S(tl.key(0), 'machine', 0.3, 'm1', 4)}
      {S(c[1].s + c[1].U * 0.5, 'drop', 0.3, 'd1')}
      {/* 2: the long train on the key word */}
      {S(tl.key(1), 'kereta', 0.28, 'k1', 7)}
      {/* 3: the clamps lock, the ring turns on the key word, the coal falls */}
      {S(c[2].s - 0.15, 'slam', 0.35, 's2')}
      {S(tl.key(2), 'machine', 0.3, 'm2', 5)}
      {S(c[2].s + c[2].U * 0.5, 'boom', 0.3, 'b2')}
      {/* 4: the axis lights; the wrong and the right way */}
      {S(tl.key(3), 'sparkle', 0.35, 'sp3')}
      {S(tl.cmp.xAt, 'wrong', 0.3, 'x3')}
      {S(tl.cmp.okAt, 'correct', 0.3, 'ok3')}
      {/* 5: the positioner pushes on the key word, the cycles speed up */}
      {S(tl.key(4), 'rantai', 0.3, 'r4', 2.5)}
      {c.filter((x) => x.tandem).map((x, i) => S(x.s, 'machine', 0.22, `mt${i}`, 2.5))}
      {c.length > 4 && S(tl.tandem0 - 0.6, 'pop-up', 0.3, 'pu')}
      {/* a quiet whoosh on every cut, and on the fly to the comparison */}
      {[tl.at(1), tl.at(2), tl.at(3), tl.at(4), tl.cmp.t0].map((x, i) => S(x - 0.1, 'whoosh', 0.15, `w${i}`))}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
