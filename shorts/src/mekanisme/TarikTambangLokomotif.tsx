import {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {UnitKereta} from '../kit3d/kereta/armada';
import {Pemeran} from '../kit3d/tokoh/pemeran';
import type {NamaPemeran} from '../kit3d/tokoh/pemeran';
import {Naskah, Rod, Sky, TOP, captionLines, viewsOf} from './dunia';
import {DuniaKereta, Kereta, palangFor} from './duniaKereta';

// "Andai lokomotif diajak tarik tambang": a CC206 (88 t) on track 1 beside the rice fields, south of the station.
// A rope is tied to its front coupler, turned round a pulley on a post beside the line and laid along a raised dirt
// field on the +x side, where the pullers stand (never on the track). A red flag on the rope, a chalk line under it.
// 1 hook: knee-high among the first ten pullers, heels scraping, dust; the camera pushes along the rope to the loco,
//   which drags them a step on the key word; then a wide 3/4 view of the ten being dragged.
// 2 the dial on the pulley post, then backing away and up as the line grows in waves (10 -> 30 -> 60 -> 100 -> 150 ->
//   200, a counter on screen), the needle creeping to the red; down to the front bogie, wheels trembling.
// 3 the last wave pops in (seen from the end of the line), on the key word the wheels slip, spin in place, sparks
//   and smoke, 250 ORANG; cut to the flag crossing the chalk line; up to a drone over the 60 m line; down again to
//   frame 0's picture, and the video loops.
// The loco's front is NOSE - drag(t) metres along track 1 (z = -front): it backs off towards +z when it wins.

const NOSE = 196;              // the loco's nose, metres along track 1 (between the masts at z -175 and -225)
const L = 15.85, HALF = L / 2, RODA = 0.46;
const F = 0.24;                // the top of the raised dirt field the pullers stand on
const RX = 5.6;                // the rope's line along the field
const PX = RX - 0.28, PZ = -NOSE - 4;  // the pulley post (its sheave turns the rope from the coupler onto the field)
const FZ = PZ - 3.2;           // the flag (and the chalk line under it) at the start
const Z1 = PZ - 4.2;           // the first puller
const N = 250, HERO = 10;
const COUNTS = [10, 30, 60, 100, 150, 200, 250];
const DIAL = [0.12, 0.25, 0.42, 0.6, 0.74, 0.86, 0.97];  // the needle for each count; the red zone starts at 0.9
const RED = 0.9;
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / d, 0), 1));
const backOut = (x: number) => { const c = 2.2; const u = Math.min(Math.max(x, 0), 1) - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const clamp = (x: number, a: number, b: number) => Math.min(Math.max(x, a), Math.max(a, b));
// where puller i stands at rest (before the drag): the first ten wider apart, then a dense line, both sides of the rope
const slot = (i: number): [number, number, 1 | -1] => {
  const side = (i % 2 ? 1 : -1) as 1 | -1;
  const z = i < HERO ? Z1 - i * 0.62 : Z1 - HERO * 0.62 - (i - HERO) * 0.26;
  return [RX + side * (i < HERO ? 0.17 : 0.4), z, side];
};
// where the first ten's hands hold the rope (the pose 'menarik' puts both hands in front, about at belt height)
const HAND_Y = 1.12, HAND_Z = 0.08;
const handOf = (i: number, d: number): V3 => { const [x, z] = slot(i); return [x, F + HAND_Y, z + d + HAND_Z]; };
const ROPE_END = slot(N - 1)[1] - 1.6;

const wordAt = (n: Naskah, i: number, re: RegExp, after = -1) => n.lines[i].words.find((x) => x.s > after && re.test(x.w.toLowerCase()))?.s;

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const len = n.length, a1 = at(1), a2 = at(2), k0 = key(0), k1 = key(1), k2 = key(2);
  // line 2: the counter's jumps; 100 on "seratus" (else the key word), 200 on "dua ratus" (else later on)
  const t100 = clamp(wordAt(n, 1, /^(seratus|100)/, a1 - 0.01) ?? k1, a1 + 1.0, a2 - 2.4);
  const t200 = clamp(wordAt(n, 1, /^(dua|200)/, t100 + 0.01) ?? t100 + 0.55 * (a2 - t100), t100 + 0.8, a2 - 1.0);
  const steps = [-1, a1 + 0.3, (a1 + 0.3 + t100) / 2, t100, (t100 + t200) / 2, t200, k2];
  // line 3's phases: A the last wave (if there is time before the key word), B the wheels slip, C1 the flag crosses,
  // C2 up to the drone, E down to frame 0's picture
  const eS = len - Math.min(2.0, Math.max(1.0, 0.24 * (len - k2)));
  const avail = eS - k2;
  const bS = k2 - 0.4 - a2 >= 0.6 ? k2 - 0.4 : a2 - 0.1;
  const c1S = k2 + 0.4 * avail, c2S = k2 + 0.62 * avail, tCross = k2 + 0.5 * avail;
  const wave = (i: number) => COUNTS.findIndex((c) => i < c);
  const pop = (i: number) => {
    const w = wave(i);
    if (w === 0) return -1;
    const lo = COUNTS[w - 1], hi = COUNTS[w], u = (i - lo) / (hi - lo);
    // the last wave runs in over the second before the key word; the others ripple back along the line in 0.5 s
    return w === COUNTS.length - 1 ? Math.max(a2 + 0.1, k2 - 1.0) + u * Math.min(0.9, Math.max(k2 - a2 - 0.2, 0.2)) : steps[w] + u * 0.5;
  };
  const count = (t: number) => { let c = 0; steps.forEach((s, k) => { if (t >= s) c = k; }); return c; };
  // how far the loco has dragged the line towards itself (+z): a creep, a jerk on line 1's key word, slower and slower
  // in line 2, held in line 3 until the key word, then the people win: the flag crosses the chalk line at tCross
  const dMax = 1.5, rel = k2 + 0.3;
  const drag = (t: number) => {
    if (t < rel) {
      const d1 = 0.3 * Math.min(t / Math.max(k0, 0.5), 1) + 0.7 * ramp(t, k0, 1.3);
      const d2 = 0.5 * (1 - Math.exp(-Math.max(t - a1, 0) / 2.2)) / (1 - Math.exp(-Math.max(a2 - a1, 0.5) / 2.2));
      return Math.min(d1 + (t > a1 ? Math.min(d2, 0.5) : 0), dMax);
    }
    const d0 = 0.3 + 0.7 + 0.5;
    if (t < tCross) { const u = (t - rel) / (tCross - rel); return d0 * (1 - u * u); }
    const u = Math.min((t - tCross) / Math.max(eS - tCross, 0.3), 1);
    return -0.6 * (1 - (1 - u) * (1 - u));
  };
  const dial = (t: number) => {
    const c = count(t), prev = DIAL[Math.max(c - 1, 0)], k = ramp(t, steps[c], 0.45);
    const base = c === 0 ? DIAL[0] : prev + (DIAL[c] - prev) * k;
    const strain = t > t200 && t < k2 ? 0.02 * Math.sin(t * 23) + 0.015 : 0;
    return base + strain + (t > k2 ? 0.012 * Math.sin(t * 31) : 0.006 * Math.sin(t * 9));
  };
  // the wheels: tremble from 200 on, slip from the key word of line 3 until the people have won
  const tremble = (t: number) => (t > t200 && t < k2 ? 0.5 + 0.5 * ramp(t, t200, 1.5) : 0);
  const slip = (t: number) => (t < k2 ? 0 : 1 - ramp(t, eS - 0.4, 0.6));
  const spinAt = (t: number) => {
    let s = (NOSE - drag(t)) / RODA + tremble(t) * 0.12 * Math.sin(t * 47);
    if (t > k2) s -= 26 * (Math.min(t, eS + 0.2) - k2);  // spinning in place, as if driving off
    return s;
  };
  return {at, key, length: len, steps, t100, t200, bS, c1S, c2S, tCross, eS, pop, count, drag, dial, tremble, slip, spinAt,
    front: (t: number) => NOSE - drag(t)};
};
type TL = ReturnType<typeof timeline>;

// ------------------------------------------------------------------ the crowd beyond the first ten: low-poly pullers
// Each leans back ~30 degrees from the ankles, arms out to the rope, a red-white headband; drawn as one instanced mesh
// per material. Person space: feet at the origin, facing +z (towards the loco), the rope -side*0.4 to the side.
const PARTS = ['pants', 'shoe', 'shirt', 'arm', 'head', 'hair', 'bandR', 'bandW'] as const;
type PartName = typeof PARTS[number];
const PER: Record<PartName, number> = {pants: 2, shoe: 2, shirt: 1, arm: 2, head: 1, hair: 1, bandR: 1, bandW: 1};
const SHIRTS = ['#d62828', '#f4f1ea', '#d62828', '#1f6fb5', '#f2c214', '#2a9d5c', '#f4f1ea', '#e76f2e', '#7b3fa0', '#d62828'];
const _y = new THREE.Vector3(0, 1, 0);
const seg = (m: THREE.Matrix4, a: THREE.Vector3, b: THREE.Vector3, r: number) => {
  const d = b.clone().sub(a), l = d.length();
  return m.compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(_y, d.normalize()), new THREE.Vector3(r, l, r));
};
const partsOf = (side: number, lean: number, step: number) => {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-lean, 0, 0));
  const Lp = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyQuaternion(q);
  const out: Record<PartName, THREE.Matrix4[]> = {pants: [], shoe: [], shirt: [], arm: [], head: [], hair: [], bandR: [], bandW: []};
  const m = () => new THREE.Matrix4();
  for (const s of [-1, 1]) {
    const fz = 0.16 + (s > 0 ? step : -step) * 0.06;
    out.pants.push(seg(m(), Lp(s * 0.1, 0.9, 0), new THREE.Vector3(s * 0.11, 0.08, fz), 0.08));
    out.shoe.push(m().compose(new THREE.Vector3(s * 0.11, 0.05, fz + 0.05), new THREE.Quaternion(), new THREE.Vector3(0.12, 0.1, 0.27)));
    const hand = new THREE.Vector3(-side * 0.4 + s * 0.03, 1.1,Lp(0, 1.38, 0).z + 0.5 + s * 0.06);
    out.arm.push(seg(m(), Lp(s * 0.19, 1.36, 0), hand, 0.05));
  }
  out.shirt.push(seg(m(), Lp(0, 0.86, 0), Lp(0, 1.44, 0), 0.175));
  const hp = Lp(0, 1.6, 0);
  out.head.push(m().compose(hp, new THREE.Quaternion(), new THREE.Vector3(0.12, 0.13, 0.12)));
  out.hair.push(m().compose(hp.clone().add(new THREE.Vector3(0, 0.01, -0.005)), q, new THREE.Vector3(0.127, 0.13, 0.127)));
  const qb = q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)));
  out.bandR.push(m().compose(Lp(0, 1.665, 0), qb, new THREE.Vector3(0.124, 0.124, 0.124)));
  out.bandW.push(m().compose(Lp(0, 1.635, 0), qb, new THREE.Vector3(0.124, 0.124, 0.124)));
  return out;
};
const Crowd: React.FC<{t: number; tl: TL; d: number}> = ({t, tl, d}) => {
  const refs = useRef<Partial<Record<PartName, THREE.InstancedMesh | null>>>({});
  const n = N - HERO;
  useLayoutEffect(() => {
    const sh = refs.current.shirt;
    if (!sh) return;
    const c = new THREE.Color();
    for (let j = 0; j < n; j++) sh.setColorAt(j, c.set(SHIRTS[Math.floor(rand(j * 7 + 3) * SHIRTS.length)]));
    if (sh.instanceColor) sh.instanceColor.needsUpdate = true;
  }, [n]);
  useLayoutEffect(() => {
    const B = new THREE.Matrix4(), M = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let j = 0; j < n; j++) {
      const i = j + HERO, [x, z, side] = slot(i), p = tl.pop(i);
      const s = t < p ? 0 : backOut((t - p) / 0.35);
      const lean = 0.5 + 0.06 * Math.sin(t * 5.5 + i * 0.9), step = Math.sin(t * 3.1 + i * 1.3);
      const parts = partsOf(side, lean, step);
      B.compose(new THREE.Vector3(x, F, z + d), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1).multiplyScalar(Math.max(s, 1e-4)));
      for (const k of PARTS) {
        const mesh = refs.current[k];
        if (!mesh) continue;
        parts[k].forEach((pm, e) => mesh.setMatrixAt(j * PER[k] + e, s < 0.001 ? zero : M.multiplyMatrices(B, pm)));
      }
    }
    for (const k of PARTS) { const mesh = refs.current[k]; if (mesh) mesh.instanceMatrix.needsUpdate = true; }
  }, [t, tl, d, n]);
  const geo = useMemo(() => ({
    cyl: new THREE.CylinderGeometry(1, 1, 1, 10), box: new THREE.BoxGeometry(1, 1, 1), sph: new THREE.SphereGeometry(1, 14, 10),
    hemi: new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42), tor: new THREE.TorusGeometry(1, 0.2, 6, 18),
  }), []);
  const mk = (k: PartName, g: THREE.BufferGeometry, mat: React.ReactNode) => (
    <instancedMesh key={k} ref={(r) => { refs.current[k] = r; }} args={[g, undefined, n * PER[k]]} castShadow frustumCulled={false}>{mat}</instancedMesh>
  );
  return (
    <>
      {mk('pants', geo.cyl, <meshStandardMaterial color="#2a2f38" roughness={0.8} />)}
      {mk('shoe', geo.box, <meshStandardMaterial color="#eeeeea" roughness={0.6} />)}
      {mk('shirt', geo.cyl, <meshStandardMaterial color="#ffffff" roughness={0.7} />)}
      {mk('arm', geo.cyl, <meshStandardMaterial color="#c68a5e" roughness={0.7} />)}
      {mk('head', geo.sph, <meshStandardMaterial color="#c68a5e" roughness={0.65} />)}
      {mk('hair', geo.hemi, <meshStandardMaterial color="#1a1a1a" roughness={0.8} />)}
      {mk('bandR', geo.tor, <meshStandardMaterial color="#e01b24" roughness={0.5} />)}
      {mk('bandW', geo.tor, <meshStandardMaterial color="#ffffff" roughness={0.5} />)}
    </>
  );
};

// ------------------------------------------------------------------ the first ten: the cast, in the pulling pose
const CAST: NamaPemeran[] = ['pemuda', 'bapak', 'gadis', 'petani', 'ibu', 'ojol', 'bapak_kampung', 'pekerja_kantoran', 'teknisi_rel', 'ibu_pedagang'];
const Heroes: React.FC<{t: number; frame: number; d: number}> = ({t, frame, d}) => (
  <>
    {CAST.map((siapa, i) => {
      const [x, z, side] = slot(i);
      return (
        <group key={siapa} position={[x, F, z + d]} rotation={[-0.3 - 0.04 * Math.sin(t * 5 + i), -side * 0.08, 0]}>
          <Pemeran siapa={siapa} pose="menarik" u={0.85 + 0.15 * Math.sin(t * 5 + i)} expr={i % 3 ? 'senang' : 'fokus'} topi={false} bawa={false} frame={frame + i * 7} />
        </group>
      );
    })}
  </>
);

// dust kicked up by the first pullers' heels while they are dragged (and when they dig in to win)
const Dust: React.FC<{t: number; d: number; v: number}> = ({t, d, v}) => (
  <>
    {Array.from({length: 24}, (_, k) => {
      const i = k % HERO, [x, z] = slot(i), ph = ((t * 1.3 + rand(k) * 3) % 1 + 1) % 1, a = Math.min(v, 1) * (1 - ph);
      if (a < 0.03) return null;
      return (
        <mesh key={k} position={[x + (rand(k + 5) - 0.5) * 0.5, F + 0.08 + ph * 0.55, z + d + 0.3 + ph * 0.4 * (rand(k + 9) - 0.3)]} scale={0.04 + ph * 0.16}>
          <sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#b8996a" transparent opacity={0.4 * a} depthWrite={false} roughness={1} />
        </mesh>
      );
    })}
  </>
);

// ------------------------------------------------------------------ the rope, the pulley post, the dial, the flag
const ROPE = '#d8c79a';
const Dial: React.FC<{v: number; t: number}> = ({v, t}) => {
  const phi = (x: number) => (225 - 270 * x) * Math.PI / 180;
  const hot = v > RED - 0.06;
  return (
    // faces +x (towards the field and the cameras)
    <group rotation={[0, Math.PI / 2, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.07]} castShadow><cylinderGeometry args={[0.44, 0.46, 0.14, 40]} /><meshStandardMaterial color="#2c3138" metalness={0.6} roughness={0.35} /></mesh>
      <mesh position={[0, 0, 0.005]}><torusGeometry args={[0.43, 0.035, 10, 44]} /><meshStandardMaterial color="#c9ced3" metalness={0.9} roughness={0.2} /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.0]}><cylinderGeometry args={[0.41, 0.41, 0.02, 40]} /><meshStandardMaterial color="#f6f4ee" roughness={0.5} /></mesh>
      {/* the scale: green, then the red zone on the right, glowing when the needle comes near */}
      <mesh position={[0, 0, 0.014]}><ringGeometry args={[0.27, 0.37, 30, 1, phi(1.0), phi(RED) - phi(1.0)]} />
        <meshStandardMaterial color="#ff2a1a" emissive="#ff2a1a" emissiveIntensity={hot ? 1.2 + 0.8 * Math.sin(t * 14) : 0.25} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 0, 0.013]}><ringGeometry args={[0.31, 0.37, 40, 1, phi(RED), phi(0) - phi(RED)]} />
        <meshStandardMaterial color="#39b54a" side={THREE.DoubleSide} /></mesh>
      {Array.from({length: 11}, (_, k) => {
        const a = phi(k / 10);
        return <mesh key={k} position={[Math.cos(a) * 0.235, Math.sin(a) * 0.235, 0.016]} rotation={[0, 0, a]}><boxGeometry args={[k % 5 ? 0.04 : 0.07, 0.012, 0.004]} /><meshStandardMaterial color="#222" /></mesh>;
      })}
      {/* the red limit line */}
      <mesh position={[Math.cos(phi(RED)) * 0.32, Math.sin(phi(RED)) * 0.32, 0.02]} rotation={[0, 0, phi(RED)]}><boxGeometry args={[0.16, 0.022, 0.006]} /><meshStandardMaterial color="#b00000" /></mesh>
      {/* the needle */}
      <group position={[0, 0, 0.03]} rotation={[0, 0, phi(Math.min(v, 1.04))]}>
        <mesh position={[0.15, 0, 0]}><boxGeometry args={[0.34, 0.03, 0.012]} /><meshStandardMaterial color="#111" /></mesh>
        <mesh position={[-0.05, 0, 0]}><boxGeometry args={[0.08, 0.045, 0.012]} /><meshStandardMaterial color="#111" /></mesh>
      </group>
      <mesh position={[0, 0, 0.04]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.035, 0.035, 0.03, 16]} /><meshStandardMaterial color="#ffb020" emissive="#ff9a10" emissiveIntensity={0.6} /></mesh>
      <mesh position={[0, 0, 0.045]}><circleGeometry args={[0.41, 40]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.08} metalness={0.9} roughness={0.05} /></mesh>
    </group>
  );
};
const PulleyPost: React.FC<{t: number; tl: TL; d: number}> = ({t, tl, d}) => {
  const y = F + 1.15, turn = d / 0.28;
  return (
    <group position={[PX, 0, PZ]}>
      <mesh position={[0, F + 0.12, 0]} castShadow receiveShadow><cylinderGeometry args={[0.35, 0.42, 0.24, 20]} /><meshStandardMaterial color="#9a958c" roughness={0.9} /></mesh>
      <mesh position={[0, F + 1.35, 0]} castShadow><cylinderGeometry args={[0.07, 0.08, 2.5, 14]} /><meshStandardMaterial color="#c0392b" metalness={0.4} roughness={0.45} /></mesh>
      {/* the sheave: a grooved wheel turning on the post, spokes so its turning shows */}
      <group position={[0, y, 0]} rotation={[0, turn, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><torusGeometry args={[0.28, 0.06, 12, 36]} /><meshStandardMaterial color="#d7dbe0" metalness={0.85} roughness={0.25} /></mesh>
        {[0, 1, 2].map((k) => <mesh key={k} rotation={[0, k * Math.PI / 3, 0]}><boxGeometry args={[0.52, 0.05, 0.06]} /><meshStandardMaterial color="#8d949b" metalness={0.7} roughness={0.35} /></mesh>)}
        <mesh><cylinderGeometry args={[0.1, 0.1, 0.16, 16]} /><meshStandardMaterial color="#3a3f45" metalness={0.6} roughness={0.4} /></mesh>
      </group>
      {[-0.1, 0.1].map((dy) => <mesh key={dy} position={[0, y + dy, 0]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.36, 0.36, 0.015, 30]} /><meshStandardMaterial color="#6d737a" metalness={0.6} roughness={0.4} /></mesh>)}
      {/* the dial on top of the post */}
      <mesh position={[0.05, F + 2.0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.04, 0.04, 0.14, 10]} /><meshStandardMaterial color="#3a3f45" /></mesh>
      <group position={[0.16, F + 2.05, 0]}><Dial v={tl.dial(t)} t={t} /></group>
    </group>
  );
};
const Rope: React.FC<{t: number; tl: TL; d: number; front: number}> = ({t, tl, d, front}) => {
  const y = F + 1.15, c: V3 = [0, TOP + 0.146 + 0.78, -front - 0.3];
  // the rope trembles each time a wave joins in
  const last = tl.steps.filter((s) => s > 0 && s <= t).reduce((a, b) => Math.max(a, b), -9);
  const tw = last > 0 ? Math.exp(-(t - last) * 4) * Math.sin((t - last) * 40) * 0.06 : 0;
  // from the sheave the rope runs through the first ten's hands (they stand close either side of it), then on along
  // the dense line, where the low-poly pullers' hands sit on x = RX
  const p0: V3 = [RX, y, PZ - 0.05], p1: V3 = [RX, F + HAND_Y + tw, Z1 + d + 0.6];
  const hands = Array.from({length: HERO}, (_, i) => handOf(i, d));
  const pH: V3 = [RX, F + 1.1, slot(HERO)[1] + d + 0.3], p2: V3 = [RX, F + 1.1, ROPE_END + d];
  const path: V3[] = [p1, ...hands, pH, p2];
  const fz = FZ + d, fy = y + (F + HAND_Y + tw - y) * Math.min((PZ - fz) / (PZ - p1[2]), 1);
  return (
    <>
      {/* the coupler's tow eye, the rope from it round the sheave */}
      <mesh position={[c[0], c[1], c[2] + 0.05]} rotation={[0, 0, 0]}><torusGeometry args={[0.09, 0.025, 8, 16]} /><meshStandardMaterial color="#e8c22a" metalness={0.5} roughness={0.4} /></mesh>
      <Rod a={c} b={[PX - 0.12, y, PZ + 0.26]} r={0.035} c={ROPE} />
      <Rod a={[PX - 0.12, y, PZ + 0.26]} b={[PX + 0.2, y, PZ + 0.2]} r={0.035} c={ROPE} />
      <Rod a={[PX + 0.2, y, PZ + 0.2]} b={p0} r={0.035} c={ROPE} />
      <Rod a={p0} b={p1} r={0.035} c={ROPE} />
      {path.slice(1).map((b, k) => <Rod key={k} a={path[k]} b={b} r={0.035} c={ROPE} />)}
      {/* the red flag tied to the middle of the rope, fluttering */}
      <group position={[RX, fy, fz]}>
        <mesh><sphereGeometry args={[0.06, 10, 8]} /><meshStandardMaterial color="#f4f1ea" /></mesh>
        <mesh position={[0, -0.26, 0]} rotation={[Math.sin(t * 7) * 0.12, Math.sin(t * 5.3) * 0.2, 0]} castShadow>
          <boxGeometry args={[0.03, 0.4, 0.34]} /><meshStandardMaterial color="#e01b24" emissive="#e01b24" emissiveIntensity={0.25} roughness={0.6} />
        </mesh>
      </group>
    </>
  );
};

// ------------------------------------------------------------------ the loco, its exhaust, sparks and smoke at the wheels
const Loco: React.FC<{t: number; frame: number; tl: TL; front: number}> = ({t, frame, tl, front}) => {
  const zc = -(front - HALF), jit = tl.tremble(t) * 0.012 * Math.sin(t * 61) + tl.slip(t) * 0.02 * Math.sin(t * 73);
  const slip = tl.slip(t), tr = tl.tremble(t);
  const axles = [4.75, -4.75].flatMap((b) => [-1.65, 0, 1.65].map((a) => b + a));
  const roar = 0.4 + 0.6 * Math.max(slip, tr, ramp(t, tl.key(0) - 0.2, 0.4) * (1 - ramp(t, tl.key(0) + 1.5, 1)));
  return (
    <>
      <group position={[jit, TOP + 0.146, zc]} rotation={[0, Math.PI / 2, 0]}>
        <UnitKereta nama="cc206" spin={tl.spinAt(t)} frame={frame} lit />
      </group>
      {/* exhaust from the stack on the hood */}
      {Array.from({length: 10}, (_, k) => {
        const ph = ((t * (0.7 + roar * 0.5) + k / 10) % 1 + 1) % 1;
        return (
          <mesh key={k} position={[0.2 * Math.sin(k * 2.1), TOP + 0.146 + 3.8 + ph * 3.2, zc - 1.1 + ph * 2.2]} scale={0.18 + ph * 0.7}>
            <sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#6f7377" transparent opacity={(0.5 * roar + 0.1) * (1 - ph)} depthWrite={false} roughness={1} />
          </mesh>
        );
      })}
      {/* sparks where the wheels meet the rail: a flicker while they tremble, a shower while they slip */}
      {axles.map((ax, a) => [0.75, -0.75].map((x) => Array.from({length: 7}, (_, k) => {
        const id = a * 31 + k * 7 + (x > 0 ? 3 : 0), ph = ((t * 2.6 + rand(id)) % 1 + 1) % 1;
        const on = slip > 0.05 ? slip : tr > 0 && Math.sin(t * 9 + a * 1.7) > 0.86 ? 0.5 : 0;
        if (on <= 0 || (slip <= 0.05 && k > 1)) return null;
        const vx = (rand(id + 1) - 0.3) * 1.6 * Math.sign(x), vz = (rand(id + 2) - 0.5) * 2.4, vy = 1.2 + rand(id + 3) * 1.4;
        const T = ph * 0.45;
        return (
          <mesh key={`${a}${x}${k}`} position={[x + vx * T, TOP + 0.16 + vy * T - 4.9 * T * T, zc - ax + vz * T]} scale={0.07 * (1 - ph) + 0.025}>
            <sphereGeometry args={[1, 6, 5]} /><meshStandardMaterial color="#ffb347" emissive="#ff7a00" emissiveIntensity={4} toneMapped={false} />
          </mesh>
        );
      })))}
      {slip > 0.05 && axles.map((ax, a) => Array.from({length: 3}, (_, k) => {
        const ph = ((t * 0.9 + k / 3 + a * 0.13) % 1 + 1) % 1;
        return (
          <mesh key={`s${a}${k}`} position={[0.9 + ph * 0.4, TOP + 0.25 + ph * 1.1, zc - ax + ph * 0.3]} scale={0.12 + ph * 0.45}>
            <sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#c9c9c9" transparent opacity={0.35 * slip * (1 - ph)} depthWrite={false} roughness={1} />
          </mesh>
        );
      }))}
    </>
  );
};

// the raised field beside the line, the chalk line, a couple of red-white stakes
const Field: React.FC = () => (
  <>
    <mesh position={[(3.3 + 12) / 2, F / 2 - 0.03, (-194 + ROPE_END - 4) / 2]} receiveShadow castShadow>
      <boxGeometry args={[12 - 3.3, F + 0.06, -194 - ROPE_END + 4]} /><meshStandardMaterial color="#a8865a" roughness={1} />
    </mesh>
    <mesh position={[RX, F + 0.006, FZ]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[3.2, 0.14]} /><meshStandardMaterial color="#ffffff" roughness={0.9} /></mesh>
    {[RX - 1.8, RX + 1.8].map((x) => (
      <group key={x} position={[x, F, FZ]}>
        {[0, 1, 2, 3].map((k) => <mesh key={k} position={[0, 0.12 + k * 0.2, 0]} castShadow><cylinderGeometry args={[0.04, 0.04, 0.2, 8]} /><meshStandardMaterial color={k % 2 ? '#ffffff' : '#e01b24'} /></mesh>)}
      </group>
    ))}
  </>
);

// ------------------------------------------------------------------ cameras: one shot per line, moving all through it
type Shot = {cam: V3; at: V3; fov: number; shadow: number};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => {
  const a1 = tl.at(1), a2 = tl.at(2), k2 = tl.key(2);
  // the hook's picture, relative to the line (it moves with the drag): knee-high among the first pullers, looking up
  // the rope to the loco; k pushes along the rope
  // (in front of them, beside the flag, facing their faces and heels; pushing in along the rope, so they grow)
  const hook = (d: number, k: number): Shot => ({cam: lerp3([RX + 0.85, F + 0.8, Z1 + 3.5 + d], [RX + 0.72, F + 0.65, Z1 + 2.2 + d], k),
    at: [RX + 0.05, F + 0.85, Z1 - 1.5 + d], fov: 52, shadow: 18});
  const wheel = (front: number): Shot => {
    const wz = -(front - HALF) - 6.4;  // the front bogie's leading axle
    return {cam: [3.9, 1.3, wz - 5.6], at: [0.5, 0.9, wz + 1.2], fov: 46, shadow: 18};
  };
  // the dial filling the frame, centred, seen a little from the loco's side (the loco behind it), pushing in slowly
  const dialShot = (s: number): Shot => {
    const c: V3 = [PX + 0.16, F + 2.05, PZ], r = 2.7 - 0.25 * smooth(Math.min(Math.max(s, 0) / 2.5, 1)), a = 0.65;
    return {cam: [c[0] + r * Math.cos(a), c[1] + 0.12, c[2] - r * Math.sin(a)], at: [c[0], c[1] - 0.02, c[2]], fov: 38, shadow: 10};
  };
  return [
    // 1 hook: push along the rope, then up and back to see the loco drag the ten
    {from: 0, look: (_u, t) => {
      const d = tl.drag(t), h = hook(d, smooth(Math.min(t / 1.5, 1)));
      const wide: Shot = {cam: [RX + 6.5, F + 3.4, Z1 - 11.5 + d], at: [RX - 2.8, F + 1.0, Z1 + 6 + d], fov: 50, shadow: 30};
      const k = ramp(t, 1.6, Math.max(Math.min(tl.key(0) - 1.6, 2.0), 0.8));
      const drift = (t - 1.6) * 0.15 * k;
      const c = lerp3(h.cam, wide.cam, k);
      return {cam: [c[0], c[1], c[2] - drift], at: lerp3(h.at, wide.at, k), fov: h.fov + (wide.fov - h.fov) * k, shadow: 30};
    }},
    // 2 the dial close, then backing away and up the growing line; down to the trembling wheels at 200
    // (cuts: the dial through 10 -> 100, back and up to see the line grow to 150, the dial again at 200 with the needle
    // straining at the red, then the trembling wheels if there is time)
    {from: a1 - 0.1, look: (_u, t) => {
      const d1 = tl.t100 + 0.75, d2 = tl.t200 - 0.35, d3 = Math.min(tl.t200 + 1.0, a2 - 0.1);
      if (t < d1) return dialShot(t - a1);
      if (t >= d2 && t < d3) return dialShot(t - d2);
      if (t < d2) {
        const up: Shot = {cam: [RX + 6, F + 9, PZ + 7], at: [RX + 0.5, F, PZ - 28], fov: 52, shadow: 60};
        const u = (t - d1) / Math.max(d2 - d1, 0.5);
        return {...up, cam: [up.cam[0] + 0.6 * u, up.cam[1] + 1.2 * u, up.cam[2] + 1.0 * u]};
      }
      const wh = wheel(tl.front(t));
      return {...wh, cam: [wh.cam[0], wh.cam[1], wh.cam[2] + (t - d3) * 0.25]};
    }},
    // 3 the end of the line as the last wave runs in; the wheels slip; the flag crosses; up to the drone; down to frame 0
    {from: a2 - 0.1, look: (_u, t) => {
      const d = tl.drag(t), fr = tl.front(t);
      if (t < tl.bS) {
        const u = (t - a2) / Math.max(tl.bS - a2, 0.5);
        return {cam: [RX + 3.2 - 0.5 * u, F + 2.7 - 0.3 * u, ROPE_END - 3.8 + 1.2 * u], at: [RX - 0.3, F + 0.9, ROPE_END + 14], fov: 50, shadow: 40};
      }
      // the dial as the needle swings past the red line on the key word, then the slipping wheels
      const dEnd = Math.min(k2 + 0.55, tl.c1S - 0.5);
      if (t < dEnd) return dialShot(t - tl.bS);
      if (t < tl.c1S) {
        const w = wheel(fr), u = (t - dEnd) / (tl.c1S - dEnd);
        return {...w, cam: [w.cam[0] + 0.3 * u, w.cam[1] - 0.1 * u, w.cam[2] + 0.5 * u]};
      }
      // side-on to the rope: the chalk line runs into the picture, the flag slides right across it to the people's side
      const flag: Shot = {cam: [RX + 3.4, F + 1.45, FZ - 0.35], at: [RX, F + 1.0, FZ - 0.35], fov: 50, shadow: 20};
      const drone: Shot = {cam: [RX + 18, 52, PZ + 44], at: [RX - 1, 0, PZ - 22], fov: 54, shadow: 80};
      const h = hook(d, 0);
      const k = ramp(t, tl.c2S - 0.1, tl.eS - tl.c2S + 0.1), e = ramp(t, tl.eS, tl.length - tl.eS - 1 / 30);
      const fc: V3 = [flag.cam[0], flag.cam[1], flag.cam[2] - 0.4 * ramp(t, tl.c1S, tl.c2S - tl.c1S)];
      const c = lerp3(lerp3(fc, drone.cam, k), h.cam, e), a = lerp3(lerp3(flag.at, drone.at, k), h.at, e);
      const fov = (flag.fov + (drone.fov - flag.fov) * k) * (1 - e) + h.fov * e;
      return {cam: c, at: a, fov, shadow: 80};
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
  const d = tl.drag(t), front = tl.front(t);
  const kereta: Kereta[] = useMemo(() => [{jalur: 1, len: L, front: (u: number) => tl.front(u)}], [tl]);
  const v = Math.abs(tl.drag(t + 0.05) - tl.drag(t - 0.05)) * 10;
  return (
    <>
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 150, 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} />
      <ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - 60, 70, f[2] + 45]} target-position={f} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      <DuniaKereta frame={frame} t={t} palangAt={(u) => palangFor([], u)} kereta={kereta} views={views}>
        <Field />
        <Loco t={t} frame={frame} tl={tl} front={front} />
        <PulleyPost t={t} tl={tl} d={d} />
        <Rope t={t} tl={tl} d={d} front={front} />
        <Heroes t={t} frame={frame} d={d} />
        <Crowd t={t} tl={tl} d={d} />
        <Dust t={t} d={d} v={v * 2.5 + 0.25} />
      </DuniaKereta>
    </>
  );
};

// ------------------------------------------------------------------ text on screen
const stroke = {WebkitTextStroke: '10px #000', paintOrder: 'stroke fill' as const};
const Overlay: React.FC<{tl: TL; fps: number; tanya: string; angka: string}> = ({tl, fps, tanya, angka}) => {
  const frame = useCurrentFrame(), t = frame / fps;
  const c = tl.count(t), n = COUNTS[c];
  const pop = (from: number) => spring({frame: frame - Math.round(from * fps), fps, config: {damping: 9, stiffness: 190}});
  const bump = c > 0 ? 1 + 0.3 * Math.max(0, 1 - (t - tl.steps[c]) * 4) : 1;
  const k2 = tl.key(2), big = t >= k2 ? pop(k2) * (1 - ramp(t, tl.length - 0.45, 0.4)) : 0;
  const tBig = t < tl.at(1);
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {tBig && (
        <div style={{position: 'absolute', top: 120, width: '100%', textAlign: 'center', fontFamily: 'Anton', fontSize: 150, lineHeight: 1.02,
          color: '#fff', letterSpacing: 2, padding: '0 50px', boxSizing: 'border-box', ...stroke}}>{tanya}</div>
      )}
      {!tBig && t < k2 && (
        <div style={{position: 'absolute', top: 60, left: 50, fontFamily: 'Anton', fontSize: 56, color: '#fff', letterSpacing: 1, ...stroke, WebkitTextStroke: '6px #000'}}>{tanya}</div>
      )}
      <div style={{position: 'absolute', top: tBig ? 480 : 160, right: 50, transform: `scale(${bump})`, transformOrigin: '100% 50%',
        background: 'rgba(12,16,22,0.72)', borderRadius: 26, padding: '6px 30px', display: 'flex', alignItems: 'baseline', gap: 16}}>
        <span style={{fontFamily: 'Anton', fontSize: 44, color: '#e8e2d0', letterSpacing: 2}}>ORANG</span>
        <span style={{fontFamily: 'Anton', fontSize: 110, color: c === COUNTS.length - 1 ? '#FFD400' : '#ffffff', minWidth: 150, textAlign: 'right'}}>{n}</span>
      </div>
      {big > 0.01 && (
        <div style={{position: 'absolute', top: 340, width: '100%', textAlign: 'center', transform: `scale(${big})`, opacity: Math.min(big * 1.5, 1),
          fontFamily: 'Anton', fontSize: 200, lineHeight: 1.0, color: '#FFD400', letterSpacing: 2, ...stroke}}>{angka}</div>
      )}
      <div style={{position: 'absolute', bottom: 46, left: 40, fontFamily: 'sans-serif', fontWeight: 700, fontSize: 30, color: 'rgba(255,255,255,0.85)',
        textShadow: '0 2px 6px rgba(0,0,0,.9)'}}>ilustrasi, jangan ditiru</div>
    </AbsoluteFill>
  );
};

export const TarikTambangLokomotif: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const at = (s: number) => Math.max(0, Math.round(s * fps));
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={frame / fps} tl={tl} />
      </ThreeCanvas>
      <Overlay tl={tl} fps={fps} tanya="BUTUH BERAPA ORANG?" angka="250 ORANG" />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.35} /></Sequence>
      {/* line 1: the loco roars and drags the ten on the key word */}
      <Sequence from={at(tl.key(0) - 0.1)}><Audio src={staticFile('sfx/machine.wav')} volume={0.4} /></Sequence>
      {/* line 2: a pop for each wave of pullers, a heartbeat on the key word as the needle nears the red */}
      {tl.steps.slice(1, 6).map((s) => <Sequence key={s} from={at(s)}><Audio src={staticFile('sfx/pop.wav')} volume={0.3} /></Sequence>)}
      <Sequence from={at(tl.key(1))}><Audio src={staticFile('sfx/heartbeat.wav')} volume={0.4} /></Sequence>
      {/* line 3: the last wave, the wheels slip and squeal on the key word, the crowd cheers as the flag crosses */}
      <Sequence from={at(tl.pop(N - 30))}><Audio src={staticFile('sfx/pop.wav')} volume={0.3} /></Sequence>
      <Sequence from={at(tl.key(2))}><Audio src={staticFile('sfx/rem-decit.wav')} volume={0.4} /></Sequence>
      <Sequence from={at(tl.tCross - 0.2)}><Audio src={staticFile('sfx/sorak.wav')} volume={0.4} /></Sequence>
      {[naskah.lines[1].at - 0.1, naskah.lines[2].at - 0.1, ...(tl.bS > naskah.lines[2].at ? [tl.bS] : []), tl.c1S].map((s) => (
        <Sequence key={`w${s}`} from={at(s)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.15} /></Sequence>
      ))}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
