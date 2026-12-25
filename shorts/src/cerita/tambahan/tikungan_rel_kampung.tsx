import {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Box, V3, rand} from '../../kit3d/core';
import {Hero3D, Pose, poseAt} from '../../kit3d/person';
import {UnitKereta} from '../../kit3d/kereta/armada';
import {RODA} from '../../kit3d/kereta/badan';
import {Warga} from '../../kit3d/tokoh/warga';
import {Palma, Rumah, TOP, Trees, makeTextures, sawahTex} from '../../mekanisme/dunia';
import {PENUMPANG, ShotIn, ShotOut} from '../shots';

// A kampung road beside a SINGLE line that bends on a low stone embankment, built as its own stage out over the sea
// west of the shared world (that world has a straight double track only): a sky dome and a ground disc hide the rest.
// Local frame (W() moves it into the world): the line comes from the south along x = 0 (s < 0, z = s), bends left
// (towards +x) round a circle of radius R about (CX, 0) for s 0..SA, then runs east along z = R. Its OUTER rail is
// raised by cant(s) (the superelevation, ramped in over 40 m either end). Every place is given as (s, off): off grows
// outwards from the track centre. Out from the track: the ballast, the stone wall (off 3), a short green iron fence,
// the shoulder, the narrow asphalt road (off 4.5-8.5), banana trees and houses; the wooden warung at s = SW faces the
// bend. A small crossing with a gate (s = XS) on the straight; the crossing road meets the kampung road there.
// Exported for the other shots of the same story.

export const OX = -900, OZ = -300;
export const W = (p: V3): V3 => [p[0] + OX, p[1], p[2] + OZ];
export const R = 60, CX = 60, SA = (R * Math.PI) / 2, E = 0.5, H = 0.26, G = 1.5;
export const cl = (x: number) => Math.min(Math.max(x, 0), 1);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const mixV = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
export const sm = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
// how much higher the outer rail is than the inner one at s
export const cant = (s: number) => H * sm((s + 40) / 40) * sm((SA + 40 - s) / 40);
// the track centre at s, its outward normal n and its direction of travel t
export const rangka = (s: number) => {
  if (s < 0) return {x: 0, z: s, nx: -1, nz: 0, tx: 0, tz: 1};
  if (s > SA) return {x: CX + (s - SA), z: R, nx: 0, nz: 1, tx: 1, tz: 0};
  const a = s / R;
  return {x: CX - R * Math.cos(a), z: R * Math.sin(a), nx: -Math.cos(a), nz: Math.sin(a), tx: Math.sin(a), tz: Math.cos(a)};
};
export const Q = (s: number, off: number, y = 0): V3 => { const f = rangka(s); return [f.x + f.nx * off, y, f.z + f.nz * off]; };
export const QW = (s: number, off: number, y = 0): V3 => W(Q(s, off, y));
// the heights: the rail foot (top of the sleepers) and the rail head at offset o across the track
export const kakiRel = (s: number, o: number) => E + TOP + cant(s) * (o + G / 2) / G;
export const kepalaRel = (s: number, o: number) => kakiRel(s, o) + 0.146;
// a turn that points an object's +z along (dx, dz)
export const hadap = (dx: number, dz: number) => Math.atan2(dx, dz);
export const ryTangen = (s: number) => { const f = rangka(s); return hadap(f.tx, f.tz); };
export const ryKeRel = (s: number) => { const f = rangka(s); return hadap(-f.nx, -f.nz); };   // facing the track
export const ryKeJalan = (s: number) => { const f = rangka(s); return hadap(f.nx, f.nz); };   // facing away from it
// a point given in a frame (origin p, turned ry) into the stage
export const dariLokal = (p: V3, ry: number, l: V3): V3 => [p[0] + l[0] * Math.cos(ry) + l[2] * Math.sin(ry), p[1] + l[1], p[2] - l[0] * Math.sin(ry) + l[2] * Math.cos(ry)];

// the point outside the bend (offset off) on the tangent at sp, behind it (arah -1) or ahead (1): from there the
// track at sp is seen end-on, its cross-section (and the cant) square to the lens
export const ujung = (sp: number, off: number, arah: 1 | -1, y: number): V3 => {
  const f = rangka(sp), d = Math.sqrt((R + off) ** 2 - R * R);
  return [f.x + arah * f.tx * d, y, f.z + arah * f.tz * d];
};
// the places
export const SW = 26, OW = 12.6;       // the warung (its front faces the track)
export const XS = -70;                 // the crossing on the straight
export const SP = (R * Math.PI) / 4;   // P: the middle of the bend
export const DT = 22;                  // from P back along its tangent: that point is outside the fence, on the shoulder
const fP = rangka(SP);
export const HARJO_P: V3 = [fP.x - fP.tx * DT, 0, fP.z - fP.tz * DT];   // where Pak Harjo sights along the bend
export const RY_BIDIK = hadap(fP.tx, fP.tz);                             // looking along P's tangent, at P
export const P_REL: V3 = [fP.x, kepalaRel(SP, 0), fP.z];
export const WARUNG: V3 = Q(SW, OW), RY_WARUNG = ryKeRel(SW);
export const diWarung = (l: V3): V3 => dariLokal(WARUNG, RY_WARUNG, l);

// ------------------------------------------------------------------ the story's people and the hands
export const tokohDari = (s: ShotIn, re: RegExp, i: number): Hero3D => {
  const k = Object.keys(s.tokoh).find((n) => re.test(n));
  return (k && s.tokoh[k]) || Object.values(s.tokoh)[i] || PENUMPANG[i];
};
export const harjo = (s: ShotIn) => tokohDari(s, /harjo/i, 0);
export const ijah = (s: ShotIn) => tokohDari(s, /ijah/i, 1);
export const BAPAK2: Hero3D = {pemeran: 'bapak', seragam: '#3b6fb0', celana: '#2d2d33', kulit: '#9a6a45', rambut: '#222'};
export const PEMUDA: Hero3D = {pemeran: 'pemuda', seragam: '#2f8f5b', celana: '#2b2f3a', kulit: '#b97f52', rambut: '#1d1712'};
// the same body sums as kit3d/tokoh/sendi.ts, for a pose a shot bends itself (sendi): the palm, side 1 = the left
const condong = ([x, y, z]: V3, l: number, dy: number): V3 => [x, 0.82 + (y - 0.82) * Math.cos(l) - z * Math.sin(l) + dy, (y - 0.82) * Math.sin(l) + z * Math.cos(l)];
export const tanganP = (p: Pose, side: 1 | -1): V3 => {
  const k = side === 1 ? 0 : 1, [a, b, e] = [p.sh[k][0], p.sh[k][1], p.el[k]];
  const y = -0.255 - 0.29 * Math.cos(e), z = -0.29 * Math.sin(e), t = side * (b + 0.06), y1 = y * Math.cos(t);
  return condong([side * 0.18 - y * Math.sin(t), 1.222 + y1 * Math.cos(a) - z * Math.sin(a), -0.004 + y1 * Math.sin(a) + z * Math.cos(a)], p.lean ?? 0, p.y ?? 0);
};
// bend one arm (shoulder swing, sideways lift, elbow) so its palm comes as near as it can to `ke` (person's frame);
// a coarse search, then a fine one round the best; the lift stays near the pose's own when it can
const setArm = (p: Pose, k: number, a: number, b: number, e: number): Pose =>
  ({...p, sh: k ? [p.sh[0], [a, b]] : [[a, b], p.sh[1]], el: k ? [p.el[0], e] : [e, p.el[1]]});
export const raih = (p: Pose, side: 1 | -1, ke: V3): Pose => {
  const k = side === 1 ? 0 : 1, b0 = p.sh[k][1];
  let best = {d: 1e9, a: p.sh[k][0], b: b0, e: p.el[k]};
  const coba = (a: number, b: number, e: number) => {
    const h = tanganP(setArm(p, k, a, b, e), side), d = (h[0] - ke[0]) ** 2 + (h[1] - ke[1]) ** 2 + (h[2] - ke[2]) ** 2 + 0.0004 * (b - b0) ** 2;
    if (d < best.d) best = {d, a, b, e};
  };
  for (let a = -3.1; a <= 0.6; a += 0.1) for (let b = -0.7; b <= 1.7; b += 0.1) for (let e = -2.6; e <= 0; e += 0.1) coba(a, b, e);
  const c = {...best};
  for (let a = c.a - 0.1; a <= c.a + 0.1; a += 0.025) for (let b = c.b - 0.1; b <= c.b + 0.1; b += 0.025) for (let e = Math.max(c.e - 0.1, -2.6); e <= Math.min(c.e + 0.1, 0); e += 0.025) coba(a, b, e);
  return setArm(p, k, best.a, best.b, best.e);
};
export const kepalaP = (p: Pose): V3 => condong([0, 1.525, 0.004], p.lean ?? 0, p.y ?? 0);
export const lerpPose = (a: Pose, b: Pose, k: number): Pose => ({
  sh: [[mix(a.sh[0][0], b.sh[0][0], k), mix(a.sh[0][1], b.sh[0][1], k)], [mix(a.sh[1][0], b.sh[1][0], k), mix(a.sh[1][1], b.sh[1][1], k)]],
  el: [mix(a.el[0], b.el[0], k), mix(a.el[1], b.el[1], k)], hip: [mix(a.hip[0], b.hip[0], k), mix(a.hip[1], b.hip[1], k)],
  knee: [mix(a.knee[0], b.knee[0], k), mix(a.knee[1], b.knee[1], k)], lean: mix(a.lean ?? 0, b.lean ?? 0, k), yaw: mix(a.yaw ?? 0, b.yaw ?? 0, k),
  pitch: mix(a.pitch ?? 0, b.pitch ?? 0, k), y: mix(a.y ?? 0, b.y ?? 0, k)});
export const pose = (nama: string, tl: number, ubah: Partial<Pose> = {}): Pose => ({...poseAt(nama, Math.round(tl * 30)), ...ubah});
// a person whose joints the shot sets, things in their frame as children (feet at the origin, facing +z)
export const Sosok: React.FC<{hero: Hero3D; p: Pose; expr?: string; at: V3; ry: number; tl: number; scale?: number; nama?: string; children?: React.ReactNode}> =
  ({hero, p, expr = 'biasa', at, ry, tl, scale = 1, nama = 'berdiri', children}) => (
    <group position={at} rotation={[0, ry, 0]}>
      <Warga hero={hero} pose={nama} sendi={p} expr={expr} frame={Math.round(tl * 30)} bawa={false} scale={scale} />
      <group scale={scale}>{children}</group>
    </group>
  );

// ------------------------------------------------------------------ hand things
// the builder's canvas tool bag (handles up, its top at the origin): open shows a waterpass and tools inside
export const TasPerkakas: React.FC<{buka?: boolean}> = ({buka}) => (
  <group>
    <Box p={[0, -0.16, 0]} s={[0.42, 0.24, 0.2]} c="#5a4f3a" r={0.95} />
    <Box p={[0, -0.275, 0]} s={[0.43, 0.02, 0.21]} c="#2a2520" r={0.9} />
    {[0.1, -0.1].map((z) => <Box key={z} p={[0, -0.12, z * 1.02]} s={[0.44, 0.035, 0.012]} c="#c98a2a" r={0.8} />)}
    {[-0.12, 0.12].map((x) => <mesh key={x} position={[x * 0.4, 0.0, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.06, 0.012, 6, 14, Math.PI]} /><meshStandardMaterial color="#2a2520" roughness={0.9} /></mesh>)}
    {buka ? (
      <group>
        <Box p={[0, -0.04, 0]} s={[0.38, 0.01, 0.16]} c="#1c1a16" shadow={false} />
        <Box p={[0.12, -0.0, 0.03]} s={[0.025, 0.12, 0.025]} c="#c23a1a" />
        <Box p={[0.08, 0.02, -0.04]} s={[0.04, 0.16, 0.02]} c="#9aa0a6" m={0.7} r={0.3} />
      </group>
    ) : <Box p={[0, -0.035, 0]} s={[0.4, 0.02, 0.18]} c="#4d4432" r={0.95} />}
  </group>
);
// the yellow spirit level, 0.6 m along x, its reading edge at the top (y = 0.03); the vial's bubble off by `miring`
export const Waterpass: React.FC<{miring?: number}> = ({miring = 0}) => (
  <group>
    <Box p={[0, 0, 0]} s={[0.6, 0.06, 0.026]} c="#f2c214" r={0.45} m={0.2} />
    {[-0.3, 0.3].map((x) => <Box key={x} p={[x, 0, 0]} s={[0.02, 0.064, 0.03]} c="#1d1d1f" r={0.6} />)}
    <Box p={[0, 0, 0]} s={[0.12, 0.05, 0.03]} c="#d9a90e" r={0.5} />
    {/* the vial in its window, both faces */}
    {[0.016, -0.016].map((z) => (
      <group key={z} position={[0, 0, z]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><capsuleGeometry args={[0.011, 0.07, 6, 12]} /><meshStandardMaterial color="#b9f06a" emissive="#6fbf1a" emissiveIntensity={0.35} transparent opacity={0.85} roughness={0.1} /></mesh>
        <mesh position={[mix(0, 0.03, miring), 0.004, z * 0.3]}><sphereGeometry args={[0.008, 12, 10]} /><meshStandardMaterial color="#ffffff" roughness={0.05} emissive="#ffffff" emissiveIntensity={0.3} /></mesh>
        {[-0.014, 0.014].map((x) => <Box key={x} p={[x, 0, z * 0.4]} s={[0.002, 0.026, 0.004]} c="#1d1d1f" shadow={false} />)}
      </group>
    ))}
  </group>
);
// a phone (screen towards +z), held upright
export const Hp: React.FC<{layar?: React.ReactNode}> = ({layar}) => (
  <group>
    <Box p={[0, 0, 0]} s={[0.076, 0.158, 0.009]} c="#1b1d21" m={0.4} r={0.3} />
    <Box p={[0, 0, 0.0047]} s={[0.07, 0.15, 0.001]} c="#0d0f12" r={0.15} shadow={false} />
    {layar}
  </group>
);
// a glass of black coffee, or an empty one (base at the origin)
export const Gelas: React.FC<{isi?: number}> = ({isi = 0.8}) => (
  <group>
    <mesh position={[0, 0.05, 0]}><cylinderGeometry args={[0.036, 0.03, 0.1, 16, 1, true]} /><meshStandardMaterial color="#e8f2f6" transparent opacity={0.35} roughness={0.05} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 0.003, 0]}><cylinderGeometry args={[0.03, 0.03, 0.006, 16]} /><meshStandardMaterial color="#dfe9ee" transparent opacity={0.6} roughness={0.05} /></mesh>
    {isi > 0 && <mesh position={[0, 0.006 + 0.045 * isi, 0]}><cylinderGeometry args={[0.031 + 0.004 * isi, 0.029, 0.09 * isi, 16]} /><meshStandardMaterial color="#2a1608" roughness={0.15} /></mesh>}
  </group>
);
// a tall glass jar of crackers with a red lid (base at the origin)
export const Toples: React.FC<{c?: string}> = ({c = '#d63a2f'}) => (
  <group>
    <mesh position={[0, 0.16, 0]}><cylinderGeometry args={[0.1, 0.1, 0.32, 18, 1, true]} /><meshStandardMaterial color="#eef6f8" transparent opacity={0.3} roughness={0.05} side={THREE.DoubleSide} /></mesh>
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <mesh key={i} position={[Math.sin(i * 2.3) * 0.03, 0.04 + i * 0.038, Math.cos(i * 1.7) * 0.03]} rotation={[0.5 * Math.sin(i), i, 0.4 * Math.cos(i * 1.3)]}><cylinderGeometry args={[0.07, 0.07, 0.012, 12]} /><meshStandardMaterial color={i % 3 ? '#f3dfa2' : '#f0c98a'} roughness={0.9} /></mesh>)}
    <mesh position={[0, 0.335, 0]}><cylinderGeometry args={[0.104, 0.104, 0.035, 18]} /><meshStandardMaterial color={c} roughness={0.5} /></mesh>
  </group>
);

// ------------------------------------------------------------------ pieces of the stage
const kanvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number]) => {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
const aspal = () => kanvas(256, 256, (g) => {
  g.fillStyle = '#55585c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) { const v = 60 + rand(i) * 50; g.fillStyle = `rgba(${v},${v},${v + 3},0.7)`; g.fillRect(rand(i + 1) * 256, rand(i + 2) * 256, 1.6, 1.6); }
  g.strokeStyle = 'rgba(30,30,32,0.5)'; g.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) { g.beginPath(); let x = rand(i + 90) * 256, y = rand(i + 91) * 256; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (rand(i * 9 + k) - 0.5) * 40; y += (rand(i * 7 + k + 3) - 0.5) * 40; g.lineTo(x, y); } g.stroke(); }
}, [1, 1]);
const batuKali = () => kanvas(512, 256, (g) => {
  g.fillStyle = '#6e675d'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 140; i++) {
    const x = rand(i) * 512, y = rand(i + 300) * 256, r = 14 + rand(i + 600) * 16, v = 120 + rand(i + 900) * 60;
    g.fillStyle = `rgb(${v},${v - 6},${v - 16})`; g.beginPath(); g.ellipse(x, y, r, r * 0.7, rand(i + 50) * 3, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.beginPath(); g.ellipse(x - r * 0.25, y - r * 0.25, r * 0.4, r * 0.25, 0, 0, 7); g.fill();
  }
}, [1, 1]);
const tanah = () => kanvas(256, 256, (g) => {
  g.fillStyle = '#8b7756'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) { const v = 100 + rand(i) * 70; g.fillStyle = `rgba(${v + 20},${v},${v - 30},0.5)`; g.fillRect(rand(i + 1) * 256, rand(i + 2) * 256, 2, 2); }
  for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(70,110,40,0.5)'; g.fillRect(rand(i + 7) * 256, rand(i + 8) * 256, 1.5, 5); }
}, [1, 1]);

// a strip along the line: cross-section points (off, y) at each s, uv in metres
const pita = (s1: number, s2: number, ds: number, prof: (s: number) => [number, number][], k = 0.5) => {
  const n = Math.ceil((s2 - s1) / ds) + 1, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let m = 0;
  for (let i = 0; i < n; i++) {
    const s = s1 + ((s2 - s1) * i) / (n - 1), P = prof(s);
    m = P.length;
    P.forEach(([o, y]) => { const q = Q(s, o, y); pos.push(...q); uv.push(o * k, s * k); });
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
// copies of one mesh, each with its own matrix
const Inst: React.FC<{m: THREE.Matrix4[]; children: React.ReactNode; shadow?: boolean}> = ({m, children, shadow = true}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    m.forEach((x, i) => ref.current!.setMatrixAt(i, x));
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [m]);
  return <instancedMesh ref={ref} args={[undefined, undefined, m.length]} castShadow={shadow} receiveShadow frustumCulled={false}>{children}</instancedMesh>;
};
// a straight piece from a to b (its box's z along it), w x h across
const batang = (a: V3, b: V3, w: number, h: number) => {
  const o = new THREE.Object3D();
  o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  o.lookAt(b[0], b[1], b[2]);
  o.scale.set(w, h, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + 0.01);
  o.updateMatrix();
  return o.matrix.clone();
};
const lewat = (s: number) => Math.abs(s - XS) < 4.2;   // the crossing's gap in the fence

// a banana plant: a soft green trunk and long drooping leaves, some torn
export const Pisang: React.FC<{s?: number; ry?: number}> = ({s = 1, ry = 0}) => (
  <group scale={s} rotation={[0, ry, 0]}>
    <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.1, 0.15, 2.2, 8]} /><meshStandardMaterial color="#7d8f4a" roughness={0.9} /></mesh>
    {[0, 1, 2, 3, 4, 5, 6].map((k) => {
      const a = k * 0.9 + 0.3, up = 0.55 - (k % 3) * 0.25;
      return (
        <group key={k} position={[0, 2.15, 0]} rotation={[0, a, 0]}>
          <group rotation={[0, 0, up]}>
            <mesh position={[0.55, 0, 0]} castShadow><boxGeometry args={[1.1, 0.03, 0.05]} /><meshStandardMaterial color="#6e8f3a" roughness={0.9} /></mesh>
            <group position={[1.05, 0, 0]} rotation={[0, 0, -0.5 - up * 0.6]}>
              <mesh position={[0.7, 0, 0]} castShadow><boxGeometry args={[1.4, 0.015, 0.5 - (k % 2) * 0.12]} /><meshStandardMaterial color={k % 2 ? '#4f8a2c' : '#5f9b34'} roughness={0.85} side={THREE.DoubleSide} /></mesh>
            </group>
          </group>
        </group>
      );
    })}
  </group>
);

// the crossing's gate post with its two red lamps (towards the kampung road, -x) and the arm (down = across the crossing road)
export const PALANG_P: V3 = [-3.75, 0, XS + 2.6];
export const Palang: React.FC<{turun: number; kedip: boolean}> = ({turun, kedip}) => (
  <group position={PALANG_P}>
    <Box p={[0, 1.2, 0]} s={[0.16, 2.4, 0.16]} c="#e8e8e4" />
    {[0.3, 0.9, 1.5].map((y) => <Box key={y} p={[0, y, 0]} s={[0.17, 0.25, 0.17]} c="#d42a2a" shadow={false} />)}
    <Box p={[-0.06, 2.05, 0]} s={[0.06, 0.1, 0.9]} c="#1d1d1f" />
    {[-0.34, 0.34].map((z, i) => {
      const on = kedip === (i === 0);
      return (
        <group key={z} position={[-0.12, 2.05, z]}>
          <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.17, 0.17, 0.05, 20]} /><meshStandardMaterial color="#111" /></mesh>
          <mesh position={[-0.03, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.12, 0.12, 0.02, 20]} />
            <meshStandardMaterial color={on ? '#ff3020' : '#5a1410'} emissive="#ff2a10" emissiveIntensity={on ? 3 : 0} toneMapped={!on} />
          </mesh>
          <mesh position={[-0.1, 0.1, 0]}><boxGeometry args={[0.16, 0.03, 0.3]} /><meshStandardMaterial color="#111" /></mesh>
          {on && <pointLight position={[-0.4, 0, 0]} intensity={2.5} distance={4} color="#ff3a20" />}
        </group>
      );
    })}
    {/* the black and white cross */}
    {[0.7, -0.7].map((r) => <Box key={r} p={[-0.1, 2.65, 0]} s={[0.03, 0.12, 1.0]} rot={[r, 0, 0]} c="#f4f4f0" />)}
    {/* the arm on its hinge */}
    <group position={[0.15, 1.0, 0]} rotation={[(1 - turun) * 1.45, 0, 0]}>
      <Box p={[0, 0, 0.4]} s={[0.2, 0.2, 0.5]} c="#444" />
      {Array.from({length: 9}, (_, i) => <Box key={i} p={[0, 0, -0.25 - i * 0.5]} s={[0.07, 0.11, 0.5]} c={i % 2 ? '#f4f4f0' : '#d42a2a'} />)}
    </group>
  </group>
);

// ------------------------------------------------------------------ the stage
const LANGIT = new THREE.Vector3(-0.6, 0.45, 0.45).normalize();
const Statis: React.FC<{atap: boolean}> = ({atap}) => {
  const T = useMemo(() => {
    const m = makeTextures();
    const rumput = m.grass.clone(); rumput.repeat.set(60, 60); rumput.needsUpdate = true;
    const balas = m.ballast.clone(); balas.repeat.set(1, 1); balas.needsUpdate = true;
    return {rumput, balas, kayu: m.wood, sawah: sawahTex(), aspal: aspal(), batu: batuKali(), tanah: tanah()};
  }, []);
  const geo = useMemo(() => {
    const A = -260, B = SA + 160;
    const balas = pita(A, B, 1.5, (s) => [[-2.7, E + 0.02], [-1.75, kakiRel(s, -1.4) - 0.12], [-1.4, kakiRel(s, -1.4) - 0.05], [1.4, kakiRel(s, 1.4) - 0.05], [1.75, kakiRel(s, 1.4) - 0.12], [2.95, E + 0.04]], 0.6);
    const tanggul = pita(A, B, 1.5, () => [[-4.6, 0.02], [-3.0, E - 0.02], [-2.6, E], [-2.69, E + 0.02]], 0.5);
    const dinding = pita(A, B, 1.5, () => [[2.94, E + 0.06], [3.06, E + 0.04], [3.12, 0.0]], 0.9);
    const bahu = pita(A, B, 1.5, () => [[3.1, 0.015], [4.5, 0.02]], 0.5);
    const jalan = pita(A, B, 1.5, () => [[4.5, 0.03], [8.5, 0.03]], 0.25);
    const tepi = pita(A, B, 1.5, () => [[8.5, 0.02], [11.0, 0.015]], 0.5);
    const dindingTex = T.batu.clone(); dindingTex.needsUpdate = true;
    return {balas, tanggul, dinding, bahu, jalan, tepi, dindingTex};
  }, [T]);
  const L = useMemo(() => {
    const r = (i: number) => rand(i * 29 + 4040);
    // sleepers every 0.65 m, tilted with the cant
    const tidur: THREE.Matrix4[] = [];
    for (let s = -260; s < SA + 160; s += 0.65) {
      const f = rangka(s), q = Q(s, 0, (kakiRel(s, -1.3) + kakiRel(s, 1.3)) / 2 - 0.08);
      const o = new THREE.Object3D();
      o.position.set(...q); o.rotation.set(0, Math.atan2(-f.nz, f.nx), Math.atan2(cant(s), G), 'YZX'); o.scale.set(2.6, 1, 1); o.updateMatrix();
      tidur.push(o.matrix.clone());
    }
    // the rails: 2 m pieces, the head and the web/foot
    const kepala: THREE.Matrix4[] = [], badan: THREE.Matrix4[] = [];
    for (const o of [-G / 2, G / 2]) for (let s = -260; s < SA + 160; s += 2) {
      kepala.push(batang(Q(s, o, kepalaRel(s, o) - 0.016), Q(s + 2, o, kepalaRel(s + 2, o) - 0.016), 0.072, 0.032));
      badan.push(batang(Q(s, o, kakiRel(s, o) + 0.06), Q(s + 2, o, kakiRel(s + 2, o) + 0.06), 0.035, 0.12));
      badan.push(batang(Q(s, o, kakiRel(s, o) + 0.01), Q(s + 2, o, kakiRel(s + 2, o) + 0.01), 0.15, 0.02));
    }
    // the fence on the wall: posts every 2.4 m, two pipes
    const tiang: THREE.Matrix4[] = [], pipa: THREE.Matrix4[] = [];
    const FO = 3.0;
    for (let s = -200; s < SA + 140; s += 2.4) {
      if (lewat(s) || lewat(s + 2.4)) continue;
      tiang.push(batang(Q(s, FO, E), Q(s, FO, E + 0.82), 0.05, 0.05));
      for (const y of [0.36, 0.78]) pipa.push(batang(Q(s, FO, E + y), Q(s + 2.4, FO, E + y), 0.042, 0.042));
    }
    // houses beyond the road facing it, banana plants and palms between, the warung's gap kept
    const rumah: {p: V3; ry: number; c: string}[] = [], pisang: {p: V3; s: number; ry: number}[] = [], palem: {p: V3; s: number}[] = [];
    const WALL = ['#e9dcc3', '#d9e4d0', '#f0e0c8', '#cfdbe6', '#ead7d7', '#f3e3a8'];
    let i = 0;
    for (let s = -210; s < SA + 150; s += 9.5, i++) {
      if (Math.abs(s - SW) < 7 || Math.abs(s - XS) < 8) continue;
      rumah.push({p: Q(s, 14.2 + r(i) * 1.2), ry: ryKeRel(s) + (r(i + 50) - 0.5) * 0.15, c: WALL[i % WALL.length]});
      if (i % 3 !== 1) pisang.push({p: Q(s + 4.7, 10.3 + r(i + 80) * 0.6), s: 0.9 + r(i + 90) * 0.35, ry: r(i + 70) * 6});
      if (i % 4 === 0) palem.push({p: Q(s + 2, 21 + r(i + 30) * 6), s: 1.05 + r(i + 40) * 0.4});
    }
    pisang.push({p: Q(SW - 7.5, 11.8), s: 1.1, ry: 1},{p: Q(SW + 7.5, 13.5), s: 0.9, ry: 0.3});
    // inside the bend: a few houses and trees, rice fields beyond the straight
    for (let k = 0; k < 9; k++) { const s = -20 + k * 14; rumah.push({p: Q(s, -16 - r(k + 200) * 8), ry: ryKeJalan(s) + (r(k + 210) - 0.5) * 0.4, c: WALL[(k + 2) % WALL.length]}); }
    const trees: {p: V3; s: V3}[] = [];
    for (let k = 0; k < 120; k++) {
      const s = -200 + r(k + 400) * (SA + 330), o = -19 - r(k + 500) * 55, h = 4 + r(k + 600) * 5, q = Q(s, o);
      if (Math.hypot(q[0] - CX, q[2]) < 6) continue;
      trees.push({p: [q[0], h, q[2]], s: [2.8 + r(k + 700) * 2, 2.4 + r(k + 800), 2.8 + r(k + 900) * 2]});
    }
    for (let k = 0; k < 60; k++) {
      const s = -200 + r(k + 1400) * (SA + 330), o = 26 + r(k + 1500) * 40, h = 5 + r(k + 1600) * 5, q = Q(s, o);
      trees.push({p: [q[0], h, q[2]], s: [3 + r(k + 1700) * 2.5, 2.6 + r(k + 1800), 3 + r(k + 1900) * 2.5]});
    }
    for (let k = 0; k < 170; k++) {
      const a = r(k + 2000) * Math.PI * 2, d = 230 + r(k + 2100) * 110, h = 6 + r(k + 2200) * 6;
      trees.push({p: [30 + Math.cos(a) * d, h, 20 + Math.sin(a) * d], s: [4 + r(k + 2300) * 3, 3.2 + r(k + 2400), 4 + r(k + 2500) * 3]});
    }
    const sawah: {p: V3; s: V3}[] = [];
    for (let zi = 0; zi < 6; zi++) for (let xi = 0; xi < 3; xi++) sawah.push({p: [12 + xi * 26, 0.03, -95 - zi * 26], s: [24, 1, 24]});
    return {tidur, kepala, badan, tiang, pipa, rumah, pisang, palem, trees, sawah};
  }, []);
  const langit = useMemo(() => {
    const g = new THREE.SphereGeometry(385, 40, 20), pos = g.attributes.position, col: number[] = [];
    const top = new THREE.Color('#4f8fd6'), mid = new THREE.Color('#9cc4e6'), hor = new THREE.Color('#f3dcb8'), glow = new THREE.Color('#fff4d6');
    const c = new THREE.Color(), v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
      const e = Math.max(v.y, 0);
      c.copy(hor).lerp(mid, Math.min(e / 0.2, 1));
      if (e > 0.2) c.lerp(top, Math.min((e - 0.2) / 0.6, 1));
      c.lerp(glow, Math.pow(Math.max(v.dot(LANGIT), 0), 10) * 0.8);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, []);
  const AWAN = useMemo(() => Array.from({length: 14}, (_, k) => ({a: rand(k + 70) * 6.28, e: 0.12 + rand(k + 80) * 0.25, s: 18 + rand(k + 90) * 22})), []);
  return (
    <group>
      <group position={[30, 0, 20]}>
        <mesh geometry={langit}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} /></mesh>
        {AWAN.map((w, k) => (
          <group key={k} position={[Math.cos(w.a) * 340 * Math.cos(w.e), 340 * Math.sin(w.e), Math.sin(w.a) * 340 * Math.cos(w.e)]}>
            {[0, 1, 2].map((j) => <mesh key={j} position={[(j - 1) * w.s * 0.6, (j % 2) * w.s * 0.15, 0]} scale={[w.s, w.s * 0.4, w.s * 0.6]}><sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.85} fog={false} /></mesh>)}
          </group>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow><circleGeometry args={[384, 64]} /><meshStandardMaterial map={T.rumput} color="#b9c88f" roughness={1} /></mesh>
      </group>
      {/* the line on its embankment */}
      <mesh geometry={geo.tanggul} receiveShadow><meshStandardMaterial map={T.tanah} color="#b8ad96" roughness={1} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.balas} receiveShadow castShadow><meshStandardMaterial map={T.balas} bumpMap={T.balas} bumpScale={2} color="#b9b2a8" roughness={1} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.dinding} receiveShadow castShadow><meshStandardMaterial map={geo.dindingTex} color="#e0d6c4" roughness={1} side={THREE.DoubleSide} /></mesh>
      <Inst m={L.tidur}><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial color="#9d9a92" roughness={0.9} /></Inst>
      <Inst m={L.badan}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#5b5047" metalness={0.5} roughness={0.6} /></Inst>
      <Inst m={L.kepala}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#d6d9dc" metalness={0.9} roughness={0.22} /></Inst>
      <Inst m={L.tiang}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#2f6b4a" metalness={0.4} roughness={0.5} /></Inst>
      <Inst m={L.pipa}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#357a54" metalness={0.4} roughness={0.5} /></Inst>
      {/* shoulder, road, verge */}
      <mesh geometry={geo.bahu} receiveShadow><meshStandardMaterial map={T.tanah} roughness={1} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.jalan} receiveShadow><meshStandardMaterial map={T.aspal} roughness={0.95} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.tepi} receiveShadow><meshStandardMaterial map={T.tanah} color="#c9b48e" roughness={1} side={THREE.DoubleSide} /></mesh>
      {/* the crossing: its road along x, the deck over the line, ramps */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-35, 0.032, XS]} receiveShadow><planeGeometry args={[56, 4.2]} /><meshStandardMaterial map={T.aspal} roughness={0.95} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[40, 0.032, XS]} receiveShadow><planeGeometry args={[60, 4.2]} /><meshStandardMaterial map={T.aspal} roughness={0.95} /></mesh>
      <Box p={[0, (E + 0.49) / 2, XS]} s={[6.4, E + 0.49, 4.2]} c="#4a4b4d" r={0.95} />
      <Box p={[-3.9, (E + 0.49) / 2 - 0.25, XS]} s={[1.9, 0.3, 4.2]} rot={[0, 0, 0.5]} c="#4d4f52" r={0.95} />
      <Box p={[5.2, (E + 0.49) / 2 - 0.22, XS]} s={[4.4, 0.2, 4.2]} rot={[0, 0, -0.22]} c="#4d4f52" r={0.95} />
      {[-0.95, 0.95].map((x) => <Box key={x} p={[x, E + 0.49, XS]} s={[0.12, 0.02, 4.2]} c="#2b2b2c" shadow={false} />)}
      {/* kampung */}
      {L.rumah.map((h, i) => <group key={i} position={h.p}><Rumah ry={h.ry} c={h.c} /></group>)}
      {L.pisang.map((p, i) => <group key={i} position={p.p}><Pisang s={p.s} ry={p.ry} /></group>)}
      {L.palem.map((p, i) => <group key={i} position={p.p}><Palma s={p.s} /></group>)}
      <Trees layout={L.trees} />
      {L.sawah.map((f, i) => <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={f.p} receiveShadow><planeGeometry args={[f.s[0], f.s[2]]} /><meshStandardMaterial map={T.sawah} color="#c8dca2" roughness={0.6} /></mesh>)}
      <Warung atap={atap} />
    </group>
  );
};

// the wooden warung (its own frame: front towards +z, the track; the counter inside, a long table and bench out front)
export const MEJA_Z = 0.95, MEJA_Y = 0.74, BANGKU_Z = 1.62, BANGKU_X = [-1.05, 0.05, 1.1];
const Warung: React.FC<{atap: boolean}> = ({atap}) => {
  const KAYU = '#8a5a32', GELAP = '#5e3d22';
  return (
    <group position={WARUNG} rotation={[0, RY_WARUNG, 0]}>
      <Box p={[0, 0.08, 0.2]} s={[4.4, 0.16, 3.6]} c="#9a9286" r={1} />
      {/* back wall of planks, side walls halfway */}
      {Array.from({length: 11}, (_, i) => <Box key={i} p={[-2.0 + i * 0.4, 1.35, -1.5]} s={[0.39, 2.5, 0.05]} c={i % 2 ? KAYU : '#94643a'} r={0.9} />)}
      {[-2.15, 2.15].map((x) => <Box key={x} p={[x, 1.0, -0.6]} s={[0.05, 1.8, 1.8]} c={GELAP} r={0.9} />)}
      {[[-2.12, -1.45], [2.12, -1.45]].map(([x, z], i) => <Box key={i} p={[x, 1.25, z]} s={[0.1, 2.5, 0.1]} c={GELAP} />)}
      {/* zinc roof, sloping to the front */}
      {atap && <><Box p={[0, 2.55, 0.4]} s={[4.7, 0.04, 4.3]} rot={[0.12, 0, 0]} c="#9aa1a6" m={0.6} r={0.45} />
      <Box p={[0, 2.36, 2.5]} s={[4.7, 0.18, 0.04]} c="#2f6fb5" /></>}
      {/* shelves with sachets and bottles on the back wall */}
      {[1.25, 1.75].map((y) => <Box key={y} p={[0, y, -1.32]} s={[3.6, 0.04, 0.3]} c={GELAP} />)}
      {Array.from({length: 16}, (_, i) => <Box key={`b${i}`} p={[-1.6 + i * 0.21, 1.37 + (i % 2) * 0.5, -1.3]} s={[0.07, 0.2, 0.07]} c={['#e4572e', '#f2b51d', '#2a9d8f', '#ffffff', '#3b5bd6'][i % 5]} r={0.4} />)}
      {Array.from({length: 7}, (_, i) => <Box key={`s${i}`} p={[-1.5 + i * 0.5, 2.05, -1.44]} s={[0.16, 0.5, 0.01]} c={['#d6262b', '#f2c214', '#2a7fd4', '#18a058'][i % 4]} shadow={false} />)}
      {/* the counter with jars */}
      <Box p={[0, 0.5, -0.55]} s={[3.8, 0.85, 0.5]} c={KAYU} r={0.9} />
      <Box p={[0, 0.95, -0.55]} s={[3.9, 0.05, 0.6]} c={GELAP} r={0.8} />
      {[-1.75, -1.35, 0.75, 1.15].map((x, i) => <group key={x} position={[x, 0.975, -0.5]}><Toples c={['#d63a2f', '#2a6fd6', '#f2c214'][i % 3]} /></group>)}
      <group position={[1.55, 0.975, -0.55]}>
        <mesh position={[0, 0.12, 0]}><cylinderGeometry args={[0.12, 0.12, 0.24, 16]} /><meshStandardMaterial color="#c9ced2" metalness={0.7} roughness={0.3} /></mesh>
      </group>
      {/* the long table and the bench out front */}
      <Box p={[0, MEJA_Y - 0.02, MEJA_Z]} s={[3.6, 0.04, 0.55]} c={KAYU} r={0.85} />
      {[-1.7, 1.7].map((x) => <Box key={x} p={[x, (MEJA_Y - 0.04) / 2 + 0.1, MEJA_Z]} s={[0.06, MEJA_Y - 0.2, 0.45]} c={GELAP} />)}
      <Box p={[0, 0.44, BANGKU_Z]} s={[3.5, 0.05, 0.36]} c={KAYU} r={0.85} />
      {[-1.6, 1.6].map((x) => <Box key={x} p={[x, 0.28, BANGKU_Z]} s={[0.06, 0.32, 0.3]} c={GELAP} />)}
      {[[-0.4, 0], [0.55, 0], [1.4, 0]].map(([x], i) => <group key={i} position={[x, MEJA_Y, MEJA_Z - 0.08 + (i % 2) * 0.12]}><Gelas isi={i === 1 ? 0.2 : 0.7} /></group>)}
      <group position={[-1.5, MEJA_Y, MEJA_Z - 0.1]}><Toples c="#2a6fd6" /></group>
    </group>
  );
};
// the stage with the gate (turun 0 up .. 1 down), the warung's roof (atap false: a lens inside it would see a grey slab) and anything a shot adds, in stage coordinates
export const Panggung: React.FC<{tl: number; turun?: number; atap?: boolean; children?: React.ReactNode}> = ({tl, turun = 0, atap = true, children}) => (
  <group position={W([0, 0, 0])}>
    <Statis atap={atap} />
    <Palang turun={turun} kedip={turun > 0.01 && Math.floor(tl * 2.5) % 2 === 0} />
    {children}
  </group>
);

// ------------------------------------------------------------------ the long-distance economy train on the bend
// CC203 + K3 coaches, each unit set on its two bogie points along the line and rolled with the cant
const RANGKAIAN: {nama: 'cc203' | 'k3'; L: number; poros: number}[] = [{nama: 'cc203', L: 14.13, poros: 2.96}, ...Array.from({length: 6}, () => ({nama: 'k3' as const, L: 20.7, poros: 3.35}))];
export type Pos = {p: V3; ry: number; roll: number; s: number};
export const posisiUnit = (front: number, n = RANGKAIAN.length): Pos[] => {
  let f = front;
  return RANGKAIAN.slice(0, n).map((u) => {
    const a = Q(f - u.poros, 0), b = Q(f - u.L + u.poros, 0), sm2 = f - u.L / 2;
    f -= u.L + 0.7;
    const yaw = Math.atan2(a[0] - b[0], b[2] - a[2]), ry = Math.PI / 2 - yaw, k = rangka(sm2), c = cant(sm2);
    const sg = Math.sign(Math.sin(ry) * -k.nx + Math.cos(ry) * -k.nz) || 1;
    return {p: [(a[0] + b[0]) / 2, E + TOP + 0.146 + c / 2, (a[2] + b[2]) / 2] as V3, ry, roll: sg * Math.atan2(c, G), s: f + u.L + 0.7};
  });
};
export const KeretaTikungan: React.FC<{front: number; frame: number; n?: number; lit?: boolean; kecuali?: number}> = ({front, frame, n = 7, lit, kecuali = -1}) => (
  <group>
    {posisiUnit(front, n).map((u, i) => i === kecuali ? null : (
      <group key={i} position={u.p} rotation={[u.roll, u.ry, 0, 'YXZ']}>
        <UnitKereta nama={RANGKAIAN[i].nama} spin={u.s / RODA} frame={frame} lit={lit} i={i} />
      </group>
    ))}
  </group>
);
// the headlight of the train with its front at f (stage coordinates)
export const lampuDepan = (f: number): V3 => Q(f - 0.1, 0, E + TOP + 0.146 + cant(f) / 2 + 2.25);

// ------------------------------------------------------------------ the shot
// beat 1: Pak Harjo walks along the road with his tool bag, the camera beside him at waist height; 2: he stops and
// looks round at the bend, over his shoulder the rails curving away behind the fence; 3: low from the shoulder outside
// the fence, across the two rails in the bend: the outer one higher, the sleepers tilted. Nobody on the line.
export const tikungan_rel_kampung = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, hero = harjo(s);
  if (beat === 2) {
    const sh = -16, at = Q(sh, 5.0), ry = ryTangen(sh);
    const look = sm(u / 0.35);
    const p = pose('berdiri', tl, {yaw: mix(0.2, 0.85, look), sh: [[0.05, 0.1], [0, 0.12]]});
    const hand = tanganP(p, -1);
    const c = dariLokal(at, ry, [-0.7 + 0.12 * u, 1.85, -2.3 + 0.35 * u]);
    return {
      cam: W(c), at: QW(SP - 4, 0, 1.0), fov: 40,
      benda: (
        <Panggung tl={tl}>
          <Sosok hero={hero} p={p} expr="fokus" at={at} ry={ry} tl={tl}>
            <group position={[hand[0], hand[1], hand[2]]}><TasPerkakas /></group>
          </Sosok>
        </Panggung>
      ),
    };
  }
  if (beat === 3) {
    // low on the shoulder, between the fence pipes, slowly along the bend looking across the rails
    // end-on to the rails at sp: from the point on its tangent just outside the fence, between the fence's pipes
    const sp = mix(SP + 12, SP + 15, u), c = ujung(sp, 3.35, -1, 1.95), t = Q(sp, 0, kepalaRel(sp, 0) - 1.0);
    return {cam: W(c), at: W(t), fov: 14, benda: <Panggung tl={tl} />};
  }
  // beat 1: walking north along the road's edge towards the bend
  const sh = -44 + 1.25 * tl, at = Q(sh, 5.2), ry = ryTangen(sh);
  const p = pose('berjalan', tl);
  const hand = tanganP(p, -1);
  return {
    cam: QW(sh + 2.1, 8.6, 1.3), at: QW(sh + 0.1, 5.0, 1.15), fov: 40,
    benda: (
      <Panggung tl={tl}>
        <Sosok hero={hero} p={p} expr="biasa" at={at} ry={ry} tl={tl}>
          <group position={[hand[0], hand[1] + 0.02, hand[2]]}><TasPerkakas /></group>
        </Sosok>
      </Panggung>
    ),
  };
};
