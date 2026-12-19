import {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Box, V3, rand, smooth} from '../../kit3d/core';
import {Hero3D, Person, poseAt} from '../../kit3d/person';
import {PENUMPANG, ShotIn, ShotOut} from '../shots';

// A narrow cracked-asphalt gang running beside track 1 (x = 0) between the level crossing and the station, z 30-72:
// on its east side a row of eight rumah petak with lean-to corrugated zinc roofs over tiled terraces (Bu Ratmi's at
// RZ, the little warung at WZ), on its west side a low embankment of grey crushed stone (ballast, real angular stones)
// under concrete sleepers. Looking north (+z) up the gang the houses are on the left and the line on the right.
// Exported for the other shots of the same story (tumpukan_batu_rel ... senja_rel).

export const Z0 = 30, Z1 = 72;           // the stretch of line drawn in stone
export const GW = 3.4, GE = 6.5;         // the gang: its rail-side (west) and house-side (east) edges
export const GX = (GW + GE) / 2;
export const TX = 8.3, TF = 0.25;        // the houses' front walls (terraces x GE-TX, floor at TF)
export const BACK = TX + 4.6;            // the houses' back walls
const ZA = 33.6, UW = 4.6, UNITS = 8;    // the row: first unit's south end, unit width, count
export const unitZ = (i: number) => ZA + UW / 2 + i * UW;
export const RZ = unitZ(2);              // Bu Ratmi's house (45.1)
export const UZ = 49.4;                  // the hole Udin fills, in front of unit 3
export const UX = 4.8;
export const WZ = unitZ(6);              // the warung (63.5)
export const SLEEPERS = Array.from({length: 2154}, (_, i) => -700 + i * 0.65).filter((z) => z > Z0 - 1.2 && z < Z1 + 1.2);
export const RAIL_TOP = 0.36 + 0.148;
export const cl = (x: number) => Math.min(Math.max(x, 0), 1);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const mixV = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
// the top of the stone at x: level between and beside the sleepers, sloping down to the gang (east) and track 2 (west)
export const batuY = (x: number) => (x > 2.0 ? Math.max(0.3 - (x - 2.0) * 0.2, 0.02) : x < -2.0 ? Math.max(0.3 - (-2.0 - x) * 0.22, 0.04) : 0.3);

// the story's people: the named one if the line gives it, else the first other character
export const tokohOf = (s: ShotIn, nama: string, i = 0): Hero3D =>
  s.tokoh[nama] ?? Object.values(s.tokoh)[i] ?? PENUMPANG[i];
export const udin = (s: ShotIn) => {
  const names = Object.keys(s.tokoh);
  const n = names.find((k) => /udin/i.test(k)) ?? (s.opsi.tokoh && !/ratmi/i.test(s.opsi.tokoh) ? s.opsi.tokoh : names[0]);
  return (n && s.tokoh[n]) || PENUMPANG[0];
};
export const ratmi = (s: ShotIn) => {
  const names = Object.keys(s.tokoh);
  const n = names.find((k) => /ratmi/i.test(k)) ?? names[1];
  return (n && s.tokoh[n]) || PENUMPANG[3];
};

// where a pose puts a hand (side 1 = the left, +x), in the person's own frame (feet at the origin, facing +z)
export const tangan = (pose: string, f: number, side: 1 | -1 = 1): V3 => {
  const p = poseAt(pose, f), k = side === 1 ? 0 : 1, th = p.sh[k][0], el = p.el[k];
  const y = 1.22 - 0.3 * Math.cos(th) - 0.32 * Math.cos(th + el), z = -0.3 * Math.sin(th) - 0.32 * Math.sin(th + el);
  const l = p.lean ?? 0, dy = y - 0.8;
  return [side * (0.27 + 0.15 * Math.sin(p.sh[k][1])), 0.8 + dy * Math.cos(l) - z * Math.sin(l) + (p.y ?? 0), dy * Math.sin(l) + z * Math.cos(l)];
};
// the head's centre in the same frame
export const kepala = (pose: string, f: number): V3 => {
  const p = poseAt(pose, f), l = p.lean ?? 0;
  return [0, 0.8 + 0.7 * Math.cos(l) + (p.y ?? 0), 0.7 * Math.sin(l)];
};

// a rod from a to b
export const Rod: React.FC<{a: V3; b: V3; r: number; c: string; m?: number; ro?: number}> = ({a, b, r, c, m = 0, ro = 0.7}) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q} castShadow>
      <cylinderGeometry args={[r, r, L, 8]} /><meshStandardMaterial color={c} metalness={m} roughness={ro} />
    </mesh>
  );
};

// a person drawn by the shot itself (so the frame its pose uses is known)
export const Orang: React.FC<{hero: Hero3D; pose: string; expr?: string; p: V3; ry: number; tl: number; tilt?: number; children?: React.ReactNode}> =
  ({hero, pose, expr = 'biasa', p, ry, tl, tilt = 0, children}) => (
    <group position={p} rotation={[0, ry, 0]}>
      <group rotation={[tilt, 0, 0]}>
        <Person hero={hero} pose={pose} expr={expr} frame={Math.round(tl * 30)} />
      </group>
      {children}
    </group>
  );

// bare feet in blue flip-flops over the person's shoes (standing poses)
export const Sandal: React.FC<{kulit: string}> = ({kulit}) => (
  <group>
    {[0.11, -0.11].map((x) => (
      <group key={x}>
        <Box p={[x, 0.012, 0.07]} s={[0.17, 0.024, 0.33]} c="#2e6fd6" r={0.6} />
        <Box p={[x, 0.05, 0.06]} s={[0.162, 0.1, 0.3]} c={kulit} r={0.7} />
        <Box p={[x, 0.09, 0.14]} s={[0.17, 0.03, 0.045]} c="#1d4fa6" shadow={false} />
        <Box p={[x, 0.09, 0.08]} s={[0.17, 0.03, 0.03]} rot={[0, 0.6, 0]} c="#1d4fa6" shadow={false} />
      </group>
    ))}
  </group>
);

// ------------------------------------------------------------------ small props
// an empty plastic bucket, base at the origin; terbalik: upside down (rim on the ground)
export const Ember: React.FC<{terbalik?: boolean; c?: string; isi?: number}> = ({terbalik, c = '#e0482f', isi = 0}) => (
  <group rotation={[terbalik ? Math.PI : 0, 0, 0]} position={[0, terbalik ? 0.34 : 0, 0]}>
    <mesh position={[0, 0.17, 0]} castShadow><cylinderGeometry args={[0.19, 0.145, 0.34, 20, 1, true]} /><meshStandardMaterial color={c} side={2} roughness={0.45} /></mesh>
    <mesh position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.145, 20]} /><meshStandardMaterial color={c} side={2} roughness={0.5} /></mesh>
    <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.19, 0.012, 6, 24]} /><meshStandardMaterial color={c} roughness={0.4} /></mesh>
    {/* the wire handle */}
    <mesh position={[0, 0.34, 0]} rotation={[0, 0, 0]}><torusGeometry args={[0.19, 0.005, 4, 20, Math.PI]} /><meshStandardMaterial color="#8a8f96" metalness={0.7} roughness={0.3} /></mesh>
    {isi > 0 && <mesh position={[0, 0.02 + 0.3 * isi, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.15 + 0.035 * isi, 20]} /><meshStandardMaterial color="#8d8a84" roughness={1} /></mesh>}
  </group>
);

// a shovel from its grip (a) to the tip of its blade (b)
export const Sekop: React.FC<{a: V3; b: V3}> = ({a, b}) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
  const k: V3 = [b[0] - d.x * 0.28, b[1] - d.y * 0.28, b[2] - d.z * 0.28];
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  return (
    <group>
      <Rod a={a} b={k} r={0.018} c="#9a6a3a" />
      <mesh position={[(k[0] + b[0]) / 2, (k[1] + b[1]) / 2, (k[2] + b[2]) / 2]} quaternion={q} castShadow>
        <boxGeometry args={[0.24, 0.3, 0.02]} /><meshStandardMaterial color="#6f767d" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={a} quaternion={q} rotation={[0, 0, 0]}><boxGeometry args={[0.12, 0.03, 0.03]} /><meshStandardMaterial color="#222" /></mesh>
    </group>
  );
};

// the mixing board: a plank with a mound of grey mortar (adukan, 0-1) on it
export const Papan: React.FC<{adukan?: number; aduk?: number; basah?: boolean}> = ({adukan = 1, aduk = 0, basah}) => (
  <group>
    <Box p={[0, 0.025, 0]} s={[1.0, 0.04, 1.2]} c={basah ? '#5e4630' : '#8a6a46'} r={0.85} />
    {[-0.35, 0, 0.35].map((x) => <Box key={x} p={[x, 0.048, 0]} s={[0.012, 0.006, 1.18]} c="#5e4630" shadow={false} />)}
    {adukan > 0 && (
      <group position={[0.05 * Math.sin(aduk * 7), 0.05, 0.05 * Math.cos(aduk * 5)]}>
        <mesh scale={[0.38 * adukan + 0.08, 0.13 * adukan + 0.02, 0.45 * adukan + 0.08]}><sphereGeometry args={[1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#8f8c85" roughness={0.35} metalness={0.05} /></mesh>
        {/* a groove the shovel drags through it */}
        <Box p={[0.1 * Math.sin(aduk * 9), 0.11 * adukan, 0]} s={[0.05, 0.03, 0.5 * adukan]} c="#6f6c66" shadow={false} rot={[0, aduk * 3, 0]} />
      </group>
    )}
  </group>
);

// a sack of cement, a heap of sand and the shovel's spot: the work site west of the hole
export const Proyek: React.FC = () => (
  <group>
    <group position={[6.05, 0.03, UZ - 2.1]}>
      <Box p={[0, 0.12, 0]} s={[0.5, 0.24, 0.75]} c="#d9d2c2" r={0.95} />
      <Box p={[0, 0.245, 0.0]} s={[0.36, 0.01, 0.3]} c="#2a5fa8" shadow={false} />
    </group>
    <mesh position={[6.0, 0.03, UZ - 3.1]} scale={[0.55, 0.32, 0.6]}><sphereGeometry args={[1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2]} /><meshStandardMaterial color="#b49a6a" roughness={1} /></mesh>
  </group>
);

// the hole in the gang (k = how far the fresh concrete has filled it, 0-1; tenggelam: under the flood)
export const Lubang: React.FC<{k: number; basah?: boolean}> = ({k, basah}) => (
  <group position={[UX, 0, UZ]}>
    <mesh position={[0, 0.034, 0]} rotation={[-Math.PI / 2, 0, 0.3]} scale={[1, 0.7, 1]}><circleGeometry args={[0.95, 9]} /><meshStandardMaterial color="#2e2924" roughness={1} /></mesh>
    {Array.from({length: 9}, (_, i) => (
      <mesh key={i} position={[Math.cos(i * 0.7) * 0.9 * (0.9 + rand(i) * 0.2), 0.045, Math.sin(i * 0.7) * 0.62]} rotation={[0, rand(i + 3) * 3, 0]}>
        <dodecahedronGeometry args={[0.05 + rand(i + 5) * 0.04, 0]} /><meshStandardMaterial color="#3f3d3a" roughness={1} flatShading /></mesh>
    ))}
    {k > 0 && (
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0.3]} scale={[k, 0.7 * k, 1]}><circleGeometry args={[0.97, 18]} />
        <meshStandardMaterial color={basah ? '#7d7a73' : '#a9a69e'} roughness={0.3} /></mesh>
    )}
  </group>
);

// ------------------------------------------------------------------ the stone bank
// angular ballast stones, instanced, each its own grey; basah: dark and glossy with rain
const STONES = (() => {
  const out: {p: V3; r: number; rot: V3; c: number}[] = [];
  let i = 0;
  for (let x = -2.5; x < 3.45; x += 0.13) for (let z = Z0; z < Z1; z += 0.13) {
    i++;
    const px = x + (rand(i) - 0.5) * 0.12, pz = z + (rand(i + 0.5) - 0.5) * 0.12, r = 0.05 + rand(i + 0.2) * 0.04;
    const under = Math.abs(px) < 1.33 && SLEEPERS.some((s) => Math.abs(s - pz) < 0.13);
    if (under) continue;
    out.push({p: [px, batuY(px) - r * 0.45 + rand(i + 0.9) * 0.03, pz], r, rot: [rand(i + 1.1) * 6, rand(i + 1.3) * 6, rand(i + 1.7) * 6], c: rand(i + 2.1)});
  }
  return out;
})();
const GREYS = ['#8b8984', '#9c9890', '#77756f', '#a8a49b', '#6c6b67', '#857f76'].map((c) => new THREE.Color(c));
export const Batu: React.FC<{basah?: boolean}> = ({basah}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    STONES.forEach((s, i) => {
      q.setFromEuler(new THREE.Euler(...s.rot));
      m.compose(new THREE.Vector3(...s.p), q, new THREE.Vector3(s.r, s.r * 0.8, s.r * 1.1));
      ref.current!.setMatrixAt(i, m);
      c.copy(GREYS[Math.floor(s.c * GREYS.length)]);
      if (basah) c.multiplyScalar(0.78);
      ref.current!.setColorAt(i, c);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [basah]);
  const base = useMemo(() => {
    const sh = new THREE.Shape();
    sh.moveTo(-3.35, -0.02); sh.lineTo(-2.0, 0.26); sh.lineTo(2.0, 0.26); sh.lineTo(3.5, -0.02); sh.closePath();
    return new THREE.ExtrudeGeometry(sh, {depth: Z1 - Z0 + 0.4, bevelEnabled: false});
  }, []);
  return (
    <group>
      <mesh geometry={base} position={[0, 0, Z0 - 0.2]} receiveShadow><meshStandardMaterial color={basah ? '#4a4845' : '#66645f'} roughness={1} /></mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, STONES.length]} castShadow receiveShadow>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#ffffff" roughness={basah ? 0.28 : 0.95} metalness={basah ? 0.1 : 0} flatShading />
      </instancedMesh>
      {/* concrete sleepers over the world's wooden ones, each with its four rail clips */}
      {SLEEPERS.map((z) => (
        <group key={z}>
          <Box p={[0, 0.285, z]} s={[2.66, 0.18, 0.29]} c={basah ? '#8a8984' : '#b4b2ab'} r={basah ? 0.4 : 0.9} />
          {[-0.86, -0.64, 0.64, 0.86].map((x) => <Box key={x} p={[x, 0.39, z]} s={[0.07, 0.05, 0.12]} c="#3a3c40" m={0.5} shadow={false} />)}
        </group>
      ))}
      {/* the rail heads gleam when wet */}
      {basah && [-0.75, 0.75].map((x) => <Box key={x} p={[x, RAIL_TOP + 0.003, (Z0 + Z1) / 2]} s={[0.07, 0.006, Z1 - Z0 + 2]} c="#d8dde2" m={0.9} r={0.12} shadow={false} />)}
    </group>
  );
};

// ------------------------------------------------------------------ the gang and the row of houses
// corrugated zinc: a plane rippled along its length (w across the slope, d along the row)
const sengGeo = (w: number, d: number) => {
  const g = new THREE.PlaneGeometry(w, d, 1, Math.round(d / 0.038));
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.018 * Math.sin((p.getY(i) / 0.076) * Math.PI * 2));
  g.computeVertexNormals();
  return g;
};
const WALLS = ['#e9dcc3', '#cfdbe6', '#f0e0c8', '#d9e4d0', '#ead7d7', '#f3e3a8', '#dfe6d2', '#e6d4c0'];
const ROOF_FRONT = 2.6, ROOF_BACK = 3.45, RX0 = GE - 0.15;
const roofLen = Math.hypot(BACK + 0.2 - RX0, ROOF_BACK - ROOF_FRONT), roofTilt = Math.atan2(ROOF_BACK - ROOF_FRONT, BACK + 0.2 - RX0);
export const roofY = (x: number) => ROOF_FRONT + (x - RX0) * Math.tan(roofTilt);

const Unit: React.FC<{i: number; geo: THREE.BufferGeometry; basah?: boolean}> = ({i, geo, basah}) => {
  const z = unitZ(i), warung = z === WZ, wall = WALLS[i % WALLS.length], H = roofY(TX) - 0.03;
  const rust = i % 3 === 1;
  return (
    <group>
      {/* the body, a pilaster between units, the terrace floor and its step */}
      <Box p={[(TX + BACK) / 2, H / 2, z]} s={[BACK - TX, H, UW - 0.02]} c={wall} r={0.95} />
      <Box p={[TX - 0.03, H / 2, z - UW / 2 + 0.08]} s={[0.12, H, 0.16]} c="#f4f1ea" r={0.9} />
      <Box p={[(GE + TX) / 2, TF / 2, z]} s={[TX - GE, TF, UW]} c={['#b55a3c', '#c9c2b4', '#9fb7a6'][i % 3]} r={basah ? 0.25 : 0.7} />
      <Box p={[GE + 0.05, TF / 2, z]} s={[0.1, TF + 0.01, UW]} c="#8e8a82" r={0.9} />
      {/* a post at the terrace's front corner holding the roof */}
      <Box p={[GE + 0.12, (TF + ROOF_FRONT) / 2, z - UW / 2 + 0.1]} s={[0.1, ROOF_FRONT - TF, 0.1]} c="#6b4a2c" r={0.8} />
      {warung ? (
        <>
          {/* the warung's open front: a counter, a dark shop inside, shelves of bright packets, a sign on the fascia */}
          <Box p={[TX, 0.55 + TF / 2, z]} s={[0.25, 1.0, UW - 0.3]} c="#3f7fbf" r={0.6} />
          <Box p={[TX - 0.05, 1.06 + TF / 2, z]} s={[0.4, 0.05, UW - 0.2]} c="#8a6a46" r={0.6} />
          <Box p={[TX, 2.35, z]} s={[0.2, H - 2.0 + 0.3, UW - 0.2]} c={wall} r={0.9} />
          <Box p={[TX + 1.0, 1.4, z]} s={[0.02, 2.4, UW - 0.4]} c="#2c2620" r={1} shadow={false} />
          {[1.0, 1.45, 1.9].flatMap((y, r) => Array.from({length: 11}, (_, k) => (
            <Box key={`${r}${k}`} p={[TX + 0.85, y + 0.12, z - 1.9 + k * 0.38]} s={[0.15, 0.22, 0.3]} c={['#e63946', '#f4a261', '#2a9d8f', '#ffd166', '#118ab2', '#ef476f'][(k + r * 2) % 6]} r={0.5} shadow={false} />
          )))}
          {[1.0, 1.45, 1.9].map((y) => <Box key={y} p={[TX + 0.85, y, z]} s={[0.4, 0.03, UW - 0.5]} c="#6b4a2c" shadow={false} />)}
          {/* sachets hanging in strips from the roof's edge */}
          {Array.from({length: 7}, (_, k) => (
            <Box key={`s${k}`} p={[GE + 0.35, ROOF_FRONT - 0.42, z - 1.6 + k * 0.5]} s={[0.02, 0.7, 0.14]} c={['#ffd166', '#ef476f', '#06d6a0', '#f77f00'][k % 4]} r={0.4} shadow={false} />
          ))}
          <Box p={[GE - 0.17, ROOF_FRONT + 0.02, z]} s={[0.06, 0.42, 3.2]} c="#c2272d" r={0.5} />
          <Box p={[GE - 0.21, ROOF_FRONT + 0.02, z]} s={[0.02, 0.12, 2.6]} c="#ffd21f" r={0.5} shadow={false} />
          {/* a bench on the terrace */}
          <Box p={[GE + 0.55, TF + 0.42, z + 0.3]} s={[0.4, 0.05, 1.8]} c="#7a5232" r={0.8} />
          {[-0.75, 0.75].map((d) => <Box key={d} p={[GE + 0.55, TF + 0.2, z + 0.3 + d]} s={[0.35, 0.4, 0.05]} c="#6b4a2c" />)}
          <pointLight position={[TX + 0.6, 2.3, z]} intensity={6} distance={6} color="#ffe2b0" />
        </>
      ) : (
        <>
          <Box p={[TX - 0.02, TF + 1.0, z - 1.0]} s={[0.05, 2.0, 0.9]} c={['#5b3a24', '#2f5d8a', '#6b4a2c'][i % 3]} r={0.8} />
          <Box p={[TX - 0.02, 1.65, z + 0.9]} s={[0.04, 0.85, 1.2]} c="#2c3a46" m={0.2} r={0.2} />
          <Box p={[TX - 0.05, 1.65, z + 0.9]} s={[0.06, 0.95, 0.06]} c="#f4f1ea" shadow={false} />
          <Box p={[TX - 0.05, 1.65, z + 0.9]} s={[0.06, 0.06, 1.3]} c="#f4f1ea" shadow={false} />
          {/* a potted plant and a plastic chair, alternating */}
          {i % 2 ? (
            <group position={[TX - 0.4, TF, z + 1.8]}>
              <mesh position={[0, 0.17, 0]}><cylinderGeometry args={[0.16, 0.12, 0.34, 10]} /><meshStandardMaterial color="#a0522d" roughness={0.9} /></mesh>
              <mesh position={[0, 0.55, 0]}><icosahedronGeometry args={[0.3, 1]} /><meshStandardMaterial color="#3d6b2e" roughness={0.95} flatShading /></mesh>
            </group>
          ) : (
            <group position={[TX - 0.55, TF, z + 0.1]}>
              <Box p={[0, 0.42, 0]} s={[0.45, 0.04, 0.45]} c="#2a8f6a" r={0.4} />
              <Box p={[0.2, 0.7, 0]} s={[0.04, 0.55, 0.45]} c="#2a8f6a" r={0.4} />
              {[[-0.2, -0.2], [-0.2, 0.2], [0.2, -0.2], [0.2, 0.2]].map(([x, zz], k) => <Box key={k} p={[x, 0.2, zz]} s={[0.03, 0.4, 0.03]} c="#2a8f6a" shadow={false} />)}
            </group>
          )}
        </>
      )}
      {/* the zinc roof over the house and terrace, its fascia board */}
      <group position={[(RX0 + BACK + 0.2) / 2, (ROOF_FRONT + ROOF_BACK) / 2, z]} rotation={[0, 0, roofTilt]}>
        <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <meshStandardMaterial color={rust ? '#9a7a62' : '#b9c0c6'} metalness={basah ? 0.75 : 0.55} roughness={basah ? 0.22 : 0.45} side={2} />
        </mesh>
      </group>
      <Box p={[RX0, ROOF_FRONT - 0.08, z]} s={[0.05, 0.16, UW]} c="#6b4a2c" r={0.8} />
    </group>
  );
};

// cracks in the old asphalt: thin dark slivers, fixed
const CRACKS = Array.from({length: 46}, (_, i) => ({p: [GW + 0.3 + rand(i + 40) * (GE - GW - 0.6), 0.032, Z0 + rand(i + 80) * (Z1 - Z0)] as V3,
  l: 0.4 + rand(i + 120) * 1.1, ry: rand(i + 160) * 3}));

// the washing line on Bu Ratmi's terrace (along x at z = RZ + 1.4), two cloths on it
export const JEMUR_Z = RZ + 1.4;
const Jemuran: React.FC<{tl: number}> = ({tl}) => (
  <group>
    <Box p={[(GE + TX) / 2 + 0.05, 2.08, JEMUR_Z]} s={[TX - GE - 0.2, 0.012, 0.012]} c="#d0d0d0" shadow={false} />
    {[[6.75, '#3f7fbf', 0.5], [7.95, '#e0c04a', 0.42]].map(([x, c, w], k) => (
      <Box key={k} p={[x as number, 1.72, JEMUR_Z + 0.01 * Math.sin(tl * 3 + k)]} s={[w as number, 0.7, 0.02]} rot={[0.03 * Math.sin(tl * 2.2 + k), 0, 0]} c={c as string} r={0.95} />
    ))}
  </group>
);

// the whole place. air: the flood's surface height over the gang (0 = dry); basah: everything wet from the rain;
// cor: how far the hole is filled (0-1); papan: where the mixing board lies (null = not there)
export type GangOpts = {tl: number; air?: number; basah?: boolean; cor?: number; papan?: V3 | null; adukan?: number; proyek?: boolean;
  jemuran?: boolean; senja?: boolean};
export const Gang: React.FC<GangOpts> = ({tl, air = 0, basah, cor = 1, papan = null, adukan = 1, proyek = true, jemuran = true, senja}) => {
  const geo = useMemo(() => sengGeo(roofLen, UW + 0.02), []);
  return (
    <group>
      {/* the gang's asphalt, cracked, an old cement patch, a grass verge along the houses */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[GX, 0.025, (Z0 + Z1) / 2]} receiveShadow>
        <planeGeometry args={[GE - GW + 0.2, Z1 - Z0 + 8]} /><meshStandardMaterial color={basah ? '#2f3133' : '#55575a'} roughness={basah ? 0.3 : 0.95} />
      </mesh>
      {CRACKS.map((c, i) => <Box key={i} p={c.p} s={[0.025, 0.004, c.l]} rot={[0, c.ry, 0]} c="#1e1f21" shadow={false} />)}
      <mesh rotation={[-Math.PI / 2, 0, 0.2]} position={[5.6, 0.029, 38]}><planeGeometry args={[0.9, 1.4]} /><meshStandardMaterial color="#8a877f" roughness={0.9} /></mesh>
      <Lubang k={cor} basah={basah} />
      {proyek && <Proyek />}
      {papan && <group position={papan}><Papan adukan={adukan} aduk={tl} basah={basah} /></group>}
      <Batu basah={basah} />
      {Array.from({length: UNITS}, (_, i) => <Unit key={i} i={i} geo={geo} basah={basah} />)}
      {jemuran && <Jemuran tl={tl} />}
      {/* the flood: brown water over the gang, rain rings on it */}
      {air > 0 && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(GW - 0.7 + GE + 0.02) / 2, air, (Z0 + Z1) / 2]}>
            <planeGeometry args={[GE + 0.02 - GW + 0.7, Z1 - Z0 + 6]} />
            <meshStandardMaterial color={senja ? '#3e2e2a' : '#8f6a42'} emissive={senja ? '#ff7f5a' : '#5a3c1c'} emissiveIntensity={senja ? 0.5 : 0.45}
              roughness={0.12} metalness={0.15} transparent opacity={0.8} depthWrite={false} />
          </mesh>
          {basah && <Riak air={air} tl={tl} />}
        </group>
      )}
    </group>
  );
};

// raindrop rings on the flood near the middle of the gang
export const Riak: React.FC<{air: number; tl: number; x1?: number; x2?: number; z1?: number; z2?: number; n?: number}> =
  ({air, tl, x1 = GW - 0.3, x2 = GE, z1 = 40, z2 = 68, n = 90}) => (
    <group>
      {Array.from({length: n}, (_, i) => {
        const per = 0.55 + rand(i + 7) * 0.3, ph = tl / per + rand(i), cyc = Math.floor(ph), k = ph - cyc;
        const x = x1 + rand(i * 3 + cyc * 17) * (x2 - x1), z = z1 + rand(i * 5 + cyc * 13 + 1) * (z2 - z1);
        return (
          <mesh key={i} position={[x, air + 0.004, z]} rotation={[-Math.PI / 2, 0, 0]} scale={0.03 + k * 0.16}>
            <ringGeometry args={[0.8, 1, 18]} /><meshBasicMaterial color="#e8dccb" transparent opacity={0.55 * (1 - k)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );

// splashes jumping off surfaces in the rain: points (x1-x2, y(x), z1-z2)
export const Percik: React.FC<{tl: number; x1: number; x2: number; z1: number; z2: number; y: (x: number) => number; n?: number; s?: number}> =
  ({tl, x1, x2, z1, z2, y, n = 80, s = 1}) => (
    <group>
      {Array.from({length: n}, (_, i) => {
        const per = 0.3 + rand(i + 3) * 0.2, ph = tl / per + rand(i + 9), cyc = Math.floor(ph), k = ph - cyc;
        const x = x1 + rand(i * 7 + cyc * 11) * (x2 - x1), z = z1 + rand(i * 3 + cyc * 19) * (z2 - z1);
        return (
          <mesh key={i} position={[x, y(x) + 0.05 * s * Math.sin(k * Math.PI), z]} scale={[0.02 * s * (0.5 + k), 0.03 * s * (1 - k), 0.02 * s * (0.5 + k)]}>
            <sphereGeometry args={[1, 6, 4]} /><meshBasicMaterial color="#e6eef6" transparent opacity={0.7 * (1 - k)} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );

// ------------------------------------------------------------------ the shot
// beat 1: Udin in the middle of the gang with his shovel, turning to point at the stone by the line (from the gang's
// south end at waist height, the line on the right); 2: bent over the board stirring the mortar, then pouring it into
// the hole (low beside the board); 3: the empty bucket upside down, his hand rapping its bottom, then standing up
// scratching his head (from above the bucket)
export const gang_cor = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, hero = udin(s), beat = o.beat ?? 1, expr = o.expr ?? 'biasa';
  const PAPAN: V3 = [5.75, 0.03, UZ + 2.15];
  if (beat === 2) {
    // stirring (facing the board, north) until u 0.5, then turned to the hole, the shovel tipping mortar into it
    const pour = u > 0.5, k = cl((u - 0.5) / 0.45);
    const p: V3 = [5.7, 0.03, UZ + 1.2];
    const ry = pour ? mix(0, -2.45, smooth(cl((u - 0.5) / 0.12))) : 0;
    const pose = 'memeriksa', f = Math.round(tl * 30), hl = tangan(pose, f, 1), hr = tangan(pose, f, -1);
    const tip: V3 = pour ? [hl[0] + 0.05, 0.25 + 0.1 * (1 - k), hl[2] + 0.55] : [0.12 * Math.sin(tl * 5), 0.1, 0.9 + 0.12 * Math.cos(tl * 5)];
    return {
      cam: mixV([3.55, 0.55, UZ + 3.45], [3.75, 0.6, UZ + 3.15], u), at: mixV([5.5, 0.72, UZ + 1.5], [5.2, 0.62, UZ + 1.0], smooth(cl((u - 0.4) / 0.4))), fov: 46,
      benda: (
        <group>
          <Gang tl={tl} cor={pour ? 0.15 + 0.85 * k : 0} papan={PAPAN} adukan={pour ? 0.75 : 1} />
          <Orang hero={hero} pose={pose} expr={o.expr ?? 'fokus'} p={p} ry={ry} tl={tl}>
            <Sekop a={[hr[0], hr[1] + 0.1, hr[2] - 0.1]} b={tip} />
            {pour && <mesh position={[tip[0], tip[1] - 0.06, tip[2] + 0.05]} scale={[0.1, 0.12 + 0.1 * Math.sin(tl * 9), 0.1]}><sphereGeometry args={[1, 10, 8]} /><meshStandardMaterial color="#8f8c85" roughness={0.35} /></mesh>}
          </Orang>
        </group>
      ),
    };
  }
  if (beat === 3) {
    // the bucket in front of him; rapping it (menekan: arms locked, pumping down) until u 0.5, then up, scratching
    const B: V3 = [4.6, 0.03, UZ + 2.2];
    const up = u > 0.45, pose = up ? 'menelepon' : 'menekan';
    const hl = tangan('menekan', 0, 1);
    const p: V3 = up ? [B[0], 0.03, B[2] + 0.75] : [B[0], 0.03, B[2] + hl[2] + 0.05];
    return {
      cam: mixV([B[0] - 0.2, 2.0, B[2] - 1.45], [B[0] - 0.3, 2.3, B[2] - 2.1], u), at: mixV([B[0], 0.55, B[2] + 0.4], [B[0], 0.95, B[2] + 0.6], smooth(cl((u - 0.35) / 0.4))), fov: 46,
      benda: (
        <group>
          <Gang tl={tl} cor={1} papan={PAPAN} adukan={1} />
          <group position={B}><Ember terbalik /></group>
          <Orang hero={hero} pose={pose} expr={expr} p={p} ry={Math.PI + (up ? 0.25 * Math.sin(tl * 9) * 0.3 : 0)} tl={tl} />
        </group>
      ),
    };
  }
  // beat 1: the shovel planted at his right; facing us at first, then turning to point at the stone
  const turn = smooth(cl((u - 0.15) / 0.3)), pose = turn > 0.5 ? 'menunjuk' : 'berdiri';
  const P: V3 = [4.6, 0.03, UZ + 0.9];
  return {
    cam: mixV([2.95, 1.0, UZ - 4.4], [3.1, 1.02, UZ - 3.8], u), at: [4.3, 0.5, UZ + 0.9], fov: 42,
    benda: (
      <group>
        <Gang tl={tl} cor={0} papan={PAPAN} adukan={1} />
        <Orang hero={hero} pose={pose} expr={expr} p={P} ry={mix(-2.85, -1.75, turn)} tl={tl} />
        {/* the shovel stays where he planted it, its grip at his right hand */}
        <group position={P} rotation={[0, -2.85, 0]}><Sekop a={[-0.42, 0.72, 0.05]} b={[-0.55, 0.0, 0.3]} /></group>
      </group>
    ),
  };
};
