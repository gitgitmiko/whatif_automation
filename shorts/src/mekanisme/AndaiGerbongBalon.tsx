import {useLayoutEffect, useMemo, useRef} from 'react';
import {AbsoluteFill, Audio, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, Many, V3, rand, smooth} from '../kit3d/core';
import {SoftCaptions} from '../scene3d';
import {UnitKereta} from '../kit3d/kereta/armada';
import {NamaPemeran, Pemeran} from '../kit3d/tokoh/pemeran';
import {Naskah, Rod, Sky, TOP, captionLines, viewsOf} from './dunia';
import {DuniaKereta, STASIUN, palangFor} from './duniaKereta';

// "Andai satu gerbong KRL diangkat balon": one empty KRL car (jr205, ~30 t) stands on a short platform siding on the
// far (west) side of platform 2, clear of the overhead line, tied by eight taut strings to a cluster of helium party
// balloons (11 inch, ~10 g lift each). The balloons are ONE InstancedMesh of 4000 (plus one for their knots); the
// cluster's radius follows the cube root of the count (21 m at 3 million), the drawn balloons grow with it.
// 1 hook: close on a roof anchor, the strings trembling taut; the camera rises up them to 1.000 balloons; wheels on rail.
// 2 the counter jumps 10.000, 100.000, 1.000.000 (cluster pops bigger each time), the camera backs away; a cut to the
//   bogie: the BERAT DI REL dial creeps from 20 down to 10 TON while the counter creeps on to 2 million, springs glowing.
// 3 wide and low from the kampung side: the counter races to 3 million, the needle hits 0, the wheels leave the rail,
//   3 JUTA BALON; 43 m against 20 m; the car rises, shoots out of the top, and the cut lands on frame 0 (loop).
// Nobody flies, no balloon bursts.

const XC = -14.6, ZC = 220;               // the car's centre: the siding beside platform 2's outer edge (x -12.6)
const RAIL_Y = TOP + 0.146;               // rail head
const ROOF = RAIL_Y + 3.66;               // jr205 roof
const N = 4000;                           // drawn balloons at most
const TOTAL = 3e6, TON = 30;
const ramp = (t: number, a: number, d: number) => smooth(Math.min(Math.max((t - a) / Math.max(d, 1e-3), 0), 1));
const clamp = (x: number, a: number, b: number) => Math.min(Math.max(x, a), Math.max(a, b));
const radiusOf = (n: number) => 21 * Math.cbrt(n / TOTAL);               // 1.000 -> 1,46 m, 3 juta -> 21 m
const weightOf = (n: number) => Math.max(0, TON * (1 - n / TOTAL));
const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

const wordAt = (n: Naskah, i: number, re: RegExp) => n.lines[i].words.find((x) => re.test(x.w.toLowerCase().replace(/[^a-z0-9.]/g, '')))?.s;

const timeline = (n: Naskah) => {
  const at = (i: number) => n.lines[i].at, key = (i: number) => n.lines[i].kunci ?? n.lines[i].at + 0.6;
  const L = n.length, a1 = at(1), a2 = at(2);
  // line 2: the counter's jumps on the spoken numbers, else spread over the line
  const j1 = clamp(wordAt(n, 1, /^(sepuluh|10)$/) ?? a1 + 0.3, a1, a2 - 3);
  const j2 = clamp(wordAt(n, 1, /^(seratus|100)$/) ?? j1 + 1.6, j1 + 0.6, a2 - 2.4);
  const j3 = clamp(wordAt(n, 1, /^(sejuta|juta|1.000.000)$/) ?? j2 + 1.6, j2 + 0.6, a2 - 1.8);
  const C2 = clamp(Math.max(key(1), j3 + 0.5), j3 + 0.3, a2 - 1.2);     // the cut to the bogie
  // line 3: lift-off on the key word ("tiga juta"); the counter races 2 -> 3 million into it
  const L0 = Math.max(key(2), a2 + 0.6);  // never before the key word: the answer appears here
  const T3 = Math.min(a2, L0 - 0.8);
  const E = L - 0.8;                     // the loop tail: frame 0's picture again
  const B = Math.max(E - 1.3, L0 + 1.5); // the car shoots up and out
  const dim = clamp(wordAt(n, 2, /^(empat|43|selebar)$/) ?? L0 + 1.6, L0 + 0.8, B - 1.5);
  const jumps = [j1, j2, j3];
  const count = (t: number) => {
    if (t >= E || t < j1) return 1000;
    if (t < j2) return 10000;
    if (t < j3) return 100000;
    if (t < T3) return 1e6 + 1e6 * Math.max(0, (t - C2) / (T3 - C2));  // a clean 1.000.000 until the cut
    return 2e6 + 1e6 * Math.min(Math.max((t - T3) / (L0 - T3), 0), 1);
  };
  // how high the car's wheels are above the rail
  const lift = (t: number) => {
    if (t < L0 || t >= E) return 0;
    const d = t - L0;
    return 0.8 * ramp(t, L0, 1.2) + 0.35 * Math.max(0, d - 1.2) ** 2 + 22 * Math.max(0, t - B) ** 2;
  };
  // the body coming up on its springs while the wheels still stand on the rail (exaggerated)
  const naik = (t: number) => (t < C2 || t >= E ? 0 : 0.3 * ramp(t, C2, a2 - C2));
  // a little pop of the cluster each time the counter jumps
  const pop = (t: number) => jumps.reduce((s, j) => s + (t >= j ? Math.exp(-(t - j) * 6) * Math.sin((t - j) * 18) * 0.08 : 0), 0);
  return {at, key, length: L, j1, j2, j3, jumps, C2, L0, T3, E, B, dim, count, lift, naik, pop,
    // the cluster grows with ease-out after each jump rather than snapping
    R: (t: number) => {
      const c = count(t);
      let r = radiusOf(c);
      for (const [j, prev] of [[j1, 1000], [j2, 1e4], [j3, 1e5]] as const) if (t >= j && t < j + 0.6 && t < E) {
        const k = 1 - (1 - (t - j) / 0.6) ** 3;
        r = radiusOf(prev) + (r - radiusOf(prev)) * k;
      }
      return r * (1 + pop(t));
    }};
};
type TL = ReturnType<typeof timeline>;
const hookT = (tl: TL, t: number) => (t >= tl.E ? t - tl.E - 0.8 : t);  // the tail runs into frame 0

// the cluster's centre and the strings' bottom ends, for radius R, the car lifted by h
const clusterY = (R: number, h: number) => ROOF + h + 4.6 + R * 1.15;
const ANCHORS: [number, number][] = [[-6.6, -0.85], [-6.6, 0.85], [6.6, -0.85], [6.6, 0.85]];  // (along z, across x) on the roof

// ------------------------------------------------------------------ the balloons: one InstancedMesh (+ knots)
const COLORS = ['#e8312f', '#ffd23a', '#2f6fe0', '#3cba54', '#ff8a1f', '#f4f4f4'].map((c) => new THREE.Color(c));
const SEED = Array.from({length: N}, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.399963;  // Fibonacci directions
  return {d: [Math.cos(a) * r, y, Math.sin(a) * r] as V3, u: rand(i * 3 + 1), ph: rand(i * 7 + 2) * 6.28, c: COLORS[Math.floor(rand(i * 11 + 5) * 6)], q: rand(i * 13 + 3)};
});
// shuffle so any first n of them are spread over the whole ball
const ORDER = Array.from({length: N}, (_, i) => i).sort((a, b) => rand(a * 17 + 9) - rand(b * 17 + 9));

const Balon: React.FC<{t: number; R: number; n: number; c: V3}> = ({t, R, n, c}) => {
  const ball = useRef<THREE.InstancedMesh>(null), knot = useRef<THREE.InstancedMesh>(null);
  const geo = useMemo(() => {
    const s = new THREE.SphereGeometry(1, 14, 10);
    const k = new THREE.ConeGeometry(0.16, 0.22, 8); k.translate(0, -1.08, 0);
    return {s, k};
  }, []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
    const count = Math.min(Math.round(n), N);
    const b = 0.14 * Math.max(1, (R / 2.2) ** 0.8);         // drawn balloon radius: real size while they are few
    const w = Math.min(Math.max((R - 2.2) / 5, 0), 1);       // from a packed ball to a thick outer shell
    for (let k = 0; k < count; k++) {
      const i = ORDER[k], s = SEED[i];
      const rr = (1 - w) * R * Math.cbrt(s.u) + w * Math.max(R - b * 3.2 * s.u, 0);
      const wob = b * 0.25;
      p.set(c[0] + s.d[0] * rr + Math.sin(t * 1.7 + s.ph) * wob, c[1] + s.d[1] * rr * 0.96 + Math.sin(t * 1.3 + s.ph * 2) * wob,
        c[2] + s.d[2] * rr + Math.cos(t * 1.5 + s.ph) * wob);
      e.set(Math.sin(t * 1.1 + s.ph) * 0.15 + s.d[2] * 0.4, 0, -s.d[0] * 0.4 + Math.cos(t * 0.9 + s.ph) * 0.15);
      q.setFromEuler(e);
      const bs = b * (0.9 + 0.2 * s.q);
      sc.set(bs, bs * 1.1, bs);
      m.compose(p, q, sc);
      ball.current!.setMatrixAt(k, m); knot.current!.setMatrixAt(k, m);
      ball.current!.setColorAt(k, s.c); knot.current!.setColorAt(k, s.c);
    }
    for (const r of [ball, knot]) {
      r.current!.count = count;
      r.current!.instanceMatrix.needsUpdate = true;
      if (r.current!.instanceColor) r.current!.instanceColor.needsUpdate = true;
      r.current!.computeBoundingSphere();
    }
  });
  return (
    <>
      <instancedMesh ref={ball} args={[geo.s, undefined, N]} castShadow frustumCulled={false}>
        <meshStandardMaterial roughness={0.28} metalness={0.05} />
      </instancedMesh>
      <instancedMesh ref={knot} args={[geo.k, undefined, N]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.5} />
      </instancedMesh>
    </>
  );
};

// ------------------------------------------------------------------ the dial: BERAT DI REL, 0-30 TON
const dialAngle = (w: number) => (225 - (w / TON) * 270) * Math.PI / 180;
const dialTex = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!, cx = 256, cy = 256;
  g.fillStyle = '#f7f4ea'; g.beginPath(); g.arc(cx, cy, 250, 0, Math.PI * 2); g.fill();
  // red zone near full load, green near zero
  const arc = (w0: number, w1: number, col: string) => { g.strokeStyle = col; g.lineWidth = 34; g.beginPath(); g.arc(cx, cy, 196, -dialAngle(w0), -dialAngle(w1)); g.stroke(); };
  arc(0, 3, '#2fb34a'); arc(24, 30, '#e0362c');
  g.strokeStyle = '#1a1c20'; g.fillStyle = '#1a1c20'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let w = 0; w <= 30; w += 2) {
    const a = dialAngle(w), big = w % 10 === 0, r0 = big ? 150 : 175;
    g.lineWidth = big ? 10 : 5;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy - Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * 218, cy - Math.sin(a) * 218); g.stroke();
    if (big) { g.font = 'bold 64px sans-serif'; g.fillText(`${w}`, cx + Math.cos(a) * 108, cy - Math.sin(a) * 108); }
  }
  g.font = 'bold 48px sans-serif'; g.fillText('TON', cx, cy + 150);
  g.font = 'bold 34px sans-serif'; g.fillStyle = '#b3231b'; g.fillText('BERAT DI REL', cx, cy + 206);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
const Gauge: React.FC<{w: number; p: V3}> = ({w, p}) => {
  const tex = useMemo(dialTex, []);
  const a = dialAngle(w);
  return (
    <group position={p}>
      {/* post and its foot */}
      <Box p={[0.16, -0.65, 0]} s={[0.12, 1.3, 0.12]} c="#3d4147" m={0.5} />
      <Box p={[0.16, -1.28, 0]} s={[0.5, 0.06, 0.5]} c="#3d4147" m={0.5} />
      <group rotation={[0, -Math.PI / 2, 0]}>
        {/* case, chrome torus rim, the face */}
        <mesh position={[0, 0, -0.06]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.47, 0.47, 0.12, 40]} /><meshStandardMaterial color="#25282d" metalness={0.5} roughness={0.4} /></mesh>
        <mesh><torusGeometry args={[0.47, 0.045, 14, 48]} /><meshStandardMaterial color="#d8dce0" metalness={0.9} roughness={0.2} /></mesh>
        <mesh position={[0, 0, 0.005]}><circleGeometry args={[0.45, 48]} /><meshStandardMaterial map={tex} roughness={0.6} /></mesh>
        {/* the needle: lit orange, it is what moves */}
        <group position={[0, 0, 0.03]} rotation={[0, 0, a]}>
          <mesh position={[0.17, 0, 0]}><boxGeometry args={[0.38, 0.035, 0.02]} /><meshStandardMaterial color="#ff6a00" emissive="#ff5a00" emissiveIntensity={1.4} /></mesh>
          <mesh position={[-0.05, 0, 0]}><boxGeometry args={[0.1, 0.05, 0.02]} /><meshStandardMaterial color="#ff6a00" emissive="#ff5a00" emissiveIntensity={1.0} /></mesh>
        </group>
        <mesh position={[0, 0, 0.05]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.045, 0.045, 0.04, 16]} /><meshStandardMaterial color="#222" metalness={0.6} /></mesh>
        {/* glass */}
        <mesh position={[0, 0, 0.06]}><circleGeometry args={[0.46, 40]} /><meshStandardMaterial color="#ffffff" transparent opacity={0.08} roughness={0.05} /></mesh>
      </group>
    </group>
  );
};

// a coil spring for the bogie, unit height, lit while it relaxes
const helix = () => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 120; i++) { const a = (i / 120) * Math.PI * 2 * 5; pts.push(new THREE.Vector3(Math.cos(a) * 0.12, i / 120, Math.sin(a) * 0.12)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.026, 6, false);
};

// ------------------------------------------------------------------ the car, its strings, the siding, the people
const LABEL = (s: string) => {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 192;
  const g = c.getContext('2d')!;
  g.font = 'bold 150px Anton, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 18; g.strokeStyle = '#000'; g.strokeText(s, 256, 100); g.fillStyle = '#FFD400'; g.fillText(s, 256, 100);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const ORANG: {siapa: NamaPemeran; x: number; z: number; pose: string; expr: string}[] = [
  {siapa: 'pekerja_kantoran', x: -11.4, z: ZC - 13, pose: 'berdiri', expr: 'kaget'},
  {siapa: 'anak_sd', x: -11.6, z: ZC - 10.5, pose: 'menunjuk', expr: 'senang'},
  {siapa: 'ibu', x: -10.9, z: ZC - 9.6, pose: 'berdiri', expr: 'kaget'},
  {siapa: 'pemuda', x: -11.5, z: ZC - 3, pose: 'menelepon', expr: 'kaget'},
  {siapa: 'nenek', x: -10.8, z: ZC + 2.5, pose: 'berdiri', expr: 'kaget'},
  {siapa: 'gadis', x: -11.4, z: ZC + 11, pose: 'menunjuk', expr: 'senang'},
  {siapa: 'bapak', x: -10.7, z: ZC + 13.5, pose: 'berdiri', expr: 'kaget'},
  {siapa: 'ibu_pedagang', x: -11.2, z: ZC + 17, pose: 'berdiri', expr: 'kaget'},
];
const LIFT_CU = 1.5;        // seconds of the wheel close-up at lift-off
const BOGIE_Z = ZC + 6.9;   // the near bogie's centre (world z), the one the close-up looks at

const Set: React.FC<{t: number; frame: number; tl: TL}> = ({t, frame, tl}) => {
  const ht = hookT(tl, t), up = tl.naik(t), h = tl.lift(t) + up, R = tl.R(t), n = tl.count(t), w = weightOf(n);
  const cy = clusterY(R, h), sway = Math.sin(t * 0.6) * 0.02 * R;
  const centre: V3 = [XC + sway, cy, ZC];
  const sleepers = useMemo(() => Array.from({length: 216}, (_, i) => ({p: [XC, TOP - 0.08, STASIUN.z1 + 8 + i * 0.65] as V3, s: [2.6, 1, 1] as V3})), []);
  const spring = useMemo(helix, []);
  const lab = useMemo(() => ({d: LABEL('43 m'), c: LABEL('20 m')}), []);
  // the unit draws its own bogies: held down by `up`, they stay on the rail while the body rises
  const car = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    car.current!.children[0].children.forEach((g) => { if (g.type === 'Group' && Math.abs(Math.abs(g.position.x) - 6.9) < 0.01) g.position.y = -up; });
  });
  const tremble = t >= tl.E ? 1 : Math.max(0, 1 - ht / 1.5);   // the strings hum while they are pulled taut
  const relax = 1 - w / TON;                                   // springs: 0 under full load, 1 empty
  const look = Math.min(1, 0.35 + relax * 0.8 + (h > 0 ? 0.3 : 0));
  const dimOn = t >= tl.dim && t < tl.B ? spring_(t - tl.dim) : 0;
  return (
    <group>
      {/* the siding: ballast, sleepers, two rails, a buffer stop at the end */}
      <mesh position={[XC, 0.1, (STASIUN.z1 + STASIUN.z2) / 2]} receiveShadow><boxGeometry args={[3.8, 0.25, STASIUN.z2 - STASIUN.z1]} /><meshStandardMaterial color="#8a857c" roughness={1} /></mesh>
      <Many at={sleepers} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial color="#6b5a48" roughness={0.9} /></Many>
      {[-0.75, 0.75].map((x) => (
        <group key={x}>
          <Box p={[XC + x, TOP + 0.04, (STASIUN.z1 + STASIUN.z2) / 2]} s={[0.14, 0.08, STASIUN.z2 - STASIUN.z1 - 16]} c="#5b5048" m={0.5} />
          <Box p={[XC + x, TOP + 0.115, (STASIUN.z1 + STASIUN.z2) / 2]} s={[0.07, 0.065, STASIUN.z2 - STASIUN.z1 - 16]} c="#c6ccd2" m={0.9} r={0.25} />
        </group>
      ))}
      <Box p={[XC, 0.9, STASIUN.z2 - 7]} s={[3, 1.0, 0.5]} c="#c8312a" />
      {/* the weighing pads under the near bogie's wheels and the cable to the dial */}
      {[-1.1, 1.1].flatMap((dz) => [-0.75, 0.75].map((x) => (
        <group key={`${dz}${x}`}>
          <Box p={[XC + x, TOP - 0.03, BOGIE_Z + dz]} s={[0.5, 0.12, 0.6]} c="#f2c214" />
          {/* where the wheel presses on the rail: glows while it carries weight */}
          <Box p={[XC + x, RAIL_Y + 0.006, BOGIE_Z + dz]} s={[0.1, 0.012, 0.22]} c="#ff7a1a" e="#ff5a00" ei={2.5 * (w / TON)} shadow={false} />
        </group>
      )))}
      <Rod a={[XC - 0.75, TOP, BOGIE_Z + 1.1]} b={[XC - 2.24, 0.1, BOGIE_Z + 2.9]} r={0.025} c="#222" />
      <Gauge w={w} p={[XC - 2.4, 1.45, BOGIE_Z + 2.9]} />

      {/* the car, lifted with its strings and balloons */}
      <group position={[XC, RAIL_Y + h, ZC]} rotation={[0, Math.PI / 2, 0]}>
        <group ref={car}><UnitKereta nama="jr205" frame={frame} /></group>
        {/* the near bogie's springs drawn bigger, glowing as the load comes off them */}
        {[-1.2, 1.2].map((zl) => (
          <mesh key={zl} geometry={spring} position={[-(10 - 3.1), 0.52 - up, zl]} scale={[1.1, 0.4 + up, 1.1]}>
            <meshStandardMaterial color="#ff8a1f" emissive="#ff6a00" emissiveIntensity={0.3 + 1.6 * relax} metalness={0.4} roughness={0.35} />
          </mesh>
        ))}
      </group>
      {ANCHORS.flatMap(([az, ax], i) => {
        const a: V3 = [XC + ax, ROOF + h + 0.05, ZC + az];
        return [
          <group key={`p${i}`}>
            <Box p={[a[0], a[1] - 0.02, a[2]]} s={[0.3, 0.05, 0.3]} c="#4a4f56" m={0.7} />
            <mesh position={[a[0], a[1] + 0.08, a[2]]}><torusGeometry args={[0.07, 0.02, 8, 16]} /><meshStandardMaterial color="#d8dce0" metalness={0.9} roughness={0.2} /></mesh>
          </group>,
          ...[-1, 1].map((s) => {
            const j = i * 2 + (s > 0 ? 1 : 0);
            const vib = tremble * 0.05 * Math.sin(frame * 2.3 + j);
            const b: V3 = [centre[0] + ax * 0.6 * Math.min(R, 6) / 2 + s * 0.18 * R + vib, cy - R * 0.85, centre[2] + az * Math.min(R / 4, 1) + s * 0.1 * R];
            return <Rod key={`s${j}`} a={[a[0], a[1] + 0.1, a[2]]} b={b} r={0.022} c="#f6f4ee" />;
          }),
        ];
      })}
      <Balon t={t} R={R} n={Math.min(n, N)} c={centre} />

      {/* the comparison: the ball's width, the car's length */}
      {dimOn > 0.01 && (
        <group>
          {/* the bars open out from the middle */}
          {/* drawn in front of the ball, nearer the camera: shortened so its ends meet the ball's edges on screen */}
          <Rod a={[XC - R - 1, cy, ZC - R * 0.76 * dimOn]} b={[XC - R - 1, cy, ZC + R * 0.76 * dimOn]} r={0.35} c="#FFD400" />
          {[-1, 1].map((s) => <Rod key={s} a={[XC - R - 1, cy - 2, ZC + s * R * 0.76 * dimOn]} b={[XC - R - 1, cy + 2, ZC + s * R * 0.76 * dimOn]} r={0.35} c="#FFD400" />)}
          <mesh position={[XC - R - 1.5, cy + 4.2, ZC]} rotation={[0, -Math.PI / 2, 0]} scale={dimOn}><planeGeometry args={[16, 6]} /><meshBasicMaterial map={lab.d} transparent toneMapped={false} /></mesh>
          <Rod a={[XC - 2.2, RAIL_Y + h + 1.8, ZC - 10 * dimOn]} b={[XC - 2.2, RAIL_Y + h + 1.8, ZC + 10 * dimOn]} r={0.22} c="#FFD400" />
          {[-1, 1].map((s) => <Rod key={`c${s}`} a={[XC - 2.2, RAIL_Y + h + 0.6, ZC + s * 10 * dimOn]} b={[XC - 2.2, RAIL_Y + h + 3.0, ZC + s * 10 * dimOn]} r={0.22} c="#FFD400" />)}
          <mesh position={[XC - 2.5, RAIL_Y + h + 6.0, ZC]} rotation={[0, -Math.PI / 2, 0]} scale={dimOn}><planeGeometry args={[10, 3.8]} /><meshBasicMaterial map={lab.c} transparent toneMapped={false} /></mesh>
        </group>
      )}

      {/* passengers on platform 2's outer edge, looking up */}
      {ORANG.map((o, i) => (
        <Pemeran key={i} siapa={o.siapa} pose={o.pose} expr={o.expr} frame={frame + i * 7} position={[o.x, 1.0, o.z]} rotationY={-Math.PI / 2 + (rand(i) - 0.5) * 0.6}
          sendi={{pitch: -0.55 * look - 0.05 * Math.sin(t * 0.8 + i)}} />
      ))}
    </group>
  );
};
const spring_ = (d: number) => 1 - Math.exp(-d * 5) * Math.cos(d * 9);

// ------------------------------------------------------------------ cameras: one shot per line, moving all through it
type Shot = {cam: V3; at: V3; fov: number; shadow: number};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const hookShot = (ht: number): Shot => {
  // 0-1.5 s: pushing in on the west roof anchor, the strings humming; then up the strings to the cluster and back
  const p = Math.min(Math.max(ht / 1.5, -1), 1), up = ramp(ht, 1.3, 4.2);
  const cy0 = clusterY(radiusOf(1000), 0);
  return {
    cam: [lerp(XC - 3.0 + 0.5 * p, XC - 8.5, up), lerp(4.9 + 0.2 * p, 5.2, up), lerp(ZC - 10.8 + 1.6 * p, ZC - 20, up)],
    at: [lerp(XC - 0.5, XC, up), lerp(5.6 + 0.3 * p, cy0 - 0.8, up), lerp(ZC - 5.2, ZC - 2, up)],
    fov: lerp(50, 54, up), shadow: 30};
};
const shotsOf = (tl: TL): {from: number; look: (u: number, t: number) => Shot}[] => [
  {from: 0, look: (_u, t) => hookShot(t)},
  // 2a wide from the kampung side, framed on the ball as it was a second ago: on each jump the ball swells
  // in the frame (towards and past its edges), then the camera backs off and rises to take it in again
  {from: tl.at(1) - 0.1, look: (u, t) => {
    const R = tl.R(t), Rend = tl.R(tl.C2 - 0.05);
    let Rc = 0;
    for (let i = 0; i < 24; i++) Rc += tl.R(t - 0.8 * (i + 0.5) / 24);
    Rc = Math.max(Rc / 24, 0.72 * R);  // never so far behind that the ball swallows the whole frame
    // plus a slow push in while the counter waits, so the long held part still moves
    const d = (11 + 2.5 * Rc) * (1.12 - 0.14 * u);
    const top = clusterY(0.5 * (R + Rc), 0) + 0.5 * (R + Rc);
    return {cam: [XC - d * 0.85, 3.5 + 0.38 * d, ZC + d * 0.55], at: [XC, (RAIL_Y + top) * 0.5 + 0.6, ZC], fov: 56, shadow: 40 + Rend * 2};
  }},
  // 2b close on the near bogie: the dial in front, the springs glowing, the needle creeping down
  {from: tl.C2, look: (u) => ({cam: [XC - 5.8 + 0.6 * u, 1.5, BOGIE_Z + 5.5 - 1.0 * u], at: [XC - 1.4, 0.95, BOGIE_Z + 1.25], fov: 50, shadow: 12})},
  // 3 wide and low from the west: the whole ball over the car; it lifts, rises, the camera tilts after it, it shoots out
  {from: tl.at(2) - 0.1, look: (u, t) => {
    const R = tl.R(t), D = 44 + R * 1.3 - 4 * u;
    // from y 12, so the kampung's roofs in front stay below the line to the car
    return {cam: [XC - D, 12, ZC + 3], at: [XC, ROOF + R * 1.05, ZC], fov: 56, shadow: 70};
  }},
  // 3b lift-off: close and low on the near bogie's west wheels, the flanges coming up off the rail head
  {from: tl.L0, look: (u) => ({cam: [XC - 4.6 + 0.4 * u, RAIL_Y + 0.55 + 0.25 * u, BOGIE_Z - 4.2 + 0.6 * u],
    at: [XC - 0.75, RAIL_Y + 0.45 + 0.3 * u, BOGIE_Z], fov: 46, shadow: 12})},
  // 3c wide again: the camera rises and tilts after the car, keeping it in frame until the last moment
  {from: tl.L0 + LIFT_CU, look: (u, t) => {
    const h = tl.lift(t), follow = Math.min(h, tl.lift(tl.B + 0.7));
    const R = tl.R(t), D = 40 + R * 1.3 - 6 * u;
    return {cam: [XC - D, 12 + 0.6 * follow, ZC + 3], at: [XC, ROOF + R * 0.6 + follow, ZC], fov: 58, shadow: 70};
  }},
  // the loop tail: the next car's roof anchor, as at frame 0
  {from: tl.E, look: (_u, t) => hookShot(hookT(tl, t))},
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
  // plus, for the wide shot that looks up at the ball, lines down to the car itself: no tree or roof in front of it
  const views = useMemo(() => [...viewsOf((u) => shotAt(tl, u), tl.length),
    ...Array.from({length: 12}, (_, i) => ({cam: shotAt(tl, tl.at(2) + (tl.E - tl.at(2)) * i / 11).cam, at: [XC, 1.5, ZC] as V3}))], [tl]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(...shot.cam);
  cam.lookAt(...shot.at);
  cam.fov = shot.fov; cam.near = 0.1; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = shot.at, S = shot.shadow;
  return (
    <>
      <Sky />
      <fog attach="fog" args={['#d4e2ec', 150, 1400]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', 1.0]} />
      <ambientLight intensity={0.9} color="#fff8ee" />
      <directionalLight position={[f[0] - 60, f[1] + 70, f[2] + 45]} target-position={f} intensity={3.4} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      <DuniaKereta frame={frame} t={t} palangAt={(u) => palangFor([], u)} kereta={[]} views={views}>
        <Set t={t} frame={frame} tl={tl} />
      </DuniaKereta>
    </>
  );
};

// ------------------------------------------------------------------ text on screen
const stroke = {WebkitTextStroke: '10px #000', paintOrder: 'stroke fill' as const};
const Overlay: React.FC<{tl: TL; fps: number; tanya: string; angka: string}> = ({tl, fps, tanya, angka}) => {
  const frame = useCurrentFrame(), t = frame / fps;
  const pop = (from: number) => spring({frame: frame - Math.round(from * fps), fps, config: {damping: 9, stiffness: 190}});
  const n = tl.count(t), w = weightOf(n);
  const last = tl.jumps.filter((j) => j <= t && t < tl.E).reduce((a, b) => Math.max(a, b), -9);
  const bump = 1 + 0.25 * Math.max(0, 1 - (t - last) * 4) + (t > tl.T3 && t < tl.L0 ? 0.06 * Math.sin(t * 40) : 0);
  const big = t < tl.at(1) || t >= tl.E;
  const answer = t >= tl.L0 ? pop(tl.L0) : 0;
  const pill = (label: string, value: string, color: string, size: number) => (
    <div style={{background: 'rgba(12,16,22,0.72)', borderRadius: 24, padding: '6px 26px', display: 'flex', alignItems: 'baseline', gap: 16}}>
      <span style={{fontFamily: 'Anton', fontSize: size * 0.48, color: '#e8e2d0', letterSpacing: 2}}>{label}</span>
      <span style={{fontFamily: 'Anton', fontSize: size, color, minWidth: size * 2.4, textAlign: 'right'}}>{value}</span>
    </div>
  );
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {big && (
        <div style={{position: 'absolute', top: 110, width: '100%', textAlign: 'center', fontFamily: 'Anton', fontSize: 150, lineHeight: 1.02, color: '#fff', letterSpacing: 2, padding: '0 50px', ...stroke}}>
          {tanya}
        </div>
      )}
      {!big && answer < 0.01 && (
        <div style={{position: 'absolute', top: 60, left: 50, fontFamily: 'Anton', fontSize: 56, color: '#fff', letterSpacing: 1, ...stroke, WebkitTextStroke: '6px #000'}}>{tanya}</div>
      )}
      <div style={{position: 'absolute', top: big ? 470 : 150, right: 50, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 14}}>
        <div style={{transform: `scale(${bump})`, transformOrigin: '100% 50%'}}>{pill('BALON', fmt(n), '#FFD400', 92)}</div>
        {pill('BERAT DI REL', `${Math.round(w)} TON`, w < 0.5 ? '#3ee06a' : w < 12 ? '#ff9a2a' : '#ffffff', 60)}
      </div>
      {answer > 0.01 && t < tl.E && (
        <div style={{position: 'absolute', top: 470, width: '100%', transform: `scale(${answer})`, opacity: Math.min(answer * 1.5, 1) * (1 - ramp(t, tl.B - 0.4, 0.4)),
          textAlign: 'center', fontFamily: 'Anton', fontSize: 140, lineHeight: 1.0, color: '#FFD400', letterSpacing: 2, ...stroke}}>
          {angka}
        </div>
      )}
    </AbsoluteFill>
  );
};

export const AndaiGerbongBalon: React.FC<Naskah> = (naskah) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const tl = useMemo(() => timeline(naskah), [naskah]), lines = useMemo(() => captionLines(naskah), [naskah]);
  const at = (s: number) => Math.max(0, Math.round(s * fps));
  return (
    <AbsoluteFill style={{background: '#a9c6e3'}}>
      <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 48, position: [0, 20, 10]}}>
        <Scene frame={frame} t={frame / fps} tl={tl} />
      </ThreeCanvas>
      <Overlay tl={tl} fps={fps} tanya="BUTUH BERAPA BALON?" angka="3 JUTA BALON" />
      {naskah.voice && <Audio src={staticFile(naskah.voice)} />}
      <Sequence from={4}><Audio src={staticFile('wesel/horn.wav')} volume={0.3} /></Sequence>
      {/* line 1: the strings creak taut, the question */}
      <Sequence from={0}><Audio src={staticFile('sfx/rantai.wav')} volume={0.25} /></Sequence>
      <Sequence from={at(tl.key(0))}><Audio src={staticFile('sfx/question.wav')} volume={0.35} /></Sequence>
      {/* line 2: a pop for every jump of the counter, a clock ticking on the key word, the springs creak at the cut */}
      {tl.jumps.map((j) => <Sequence key={j} from={at(j)}><Audio src={staticFile('sfx/pop.wav')} volume={0.35} /></Sequence>)}
      <Sequence from={at(tl.key(1))}><Audio src={staticFile('sfx/clock.wav')} volume={0.3} /></Sequence>
      <Sequence from={at(tl.C2 + 0.2)}><Audio src={staticFile('sfx/metal.wav')} volume={0.2} /></Sequence>
      {/* line 3: the counter races up, lift-off and the answer, the cheer, the car shoots away */}
      <Sequence from={at(Math.max(tl.T3, tl.L0 - 1.5))}><Audio src={staticFile('sfx/riser.wav')} volume={0.25} /></Sequence>
      <Sequence from={at(tl.L0)}><Audio src={staticFile('sfx/correct.wav')} volume={0.4} /></Sequence>
      <Sequence from={at(tl.L0 + 0.3)}><Audio src={staticFile('sfx/sorak.wav')} volume={0.25} /></Sequence>
      <Sequence from={at(tl.B)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.3} /></Sequence>
      {[naskah.lines[1].at - 0.1, tl.C2, naskah.lines[2].at - 0.1, tl.E].map((s) => <Sequence key={`w${s}`} from={at(s)}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.15} /></Sequence>)}
      {lines.map((l) => <Sequence key={l.from} from={l.from} durationInFrames={l.frames}><SoftCaptions words={l.words} /></Sequence>)}
    </AbsoluteFill>
  );
};
