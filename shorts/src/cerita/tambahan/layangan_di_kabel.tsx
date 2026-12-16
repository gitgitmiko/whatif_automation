import * as THREE from 'three';
import {V3, smooth} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';

// A grass field east of the double track south of the crossing (x 8-40, z -115..-165), the overhead line over the
// rails. terbang: a big red kite high over the field, its string running back to someone behind the camera, drifting
// towards the rails on the wind; putus: the string snaps and the kite comes down spinning towards the wires; nyangkut:
// the kite hangs from track 1's contact wire (KITE), its string draped down towards the rail, the camera tilting up.
// No sparks. Layangan, Rod and Benang are shared with warung_layangan and kereta_tertahan.

export const KZ = -138;                        // where on track 1 the kite is caught (between the masts at -125 and -175)
export const KITE: V3 = [0.05, 5.05, KZ];      // its centre, hanging just under the contact wire (y 5.5)
const cl = (x: number) => Math.min(Math.max(x, 0), 1);
const UP = new THREE.Vector3(0, 1, 0);

// a thin rod from a to b
export const Rod: React.FC<{a: V3; b: V3; r?: number; c: string; e?: string; ei?: number}> = ({a, b, r = 0.02, c, e, ei = 0}) => {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = Math.max(d.length(), 1e-4);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.normalize());
  return (
    <mesh position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={q}>
      <cylinderGeometry args={[r, r, L, 6]} /><meshStandardMaterial color={c} emissive={e ?? '#000'} emissiveIntensity={ei} roughness={0.7} />
    </mesh>
  );
};
// a string from a to b sagging by `sag` metres in the middle, wobbling a little with the wind (t seconds)
export const Benang: React.FC<{a: V3; b: V3; sag?: number; t?: number; r?: number; c?: string}> = ({a, b, sag = 0.5, t = 0, r = 0.018, c = '#f4f1ea'}) => {
  const n = 14, pts: V3[] = Array.from({length: n + 1}, (_, i) => {
    const k = i / n, w = Math.sin(k * Math.PI) * Math.sin(t * 3 + k * 7) * 0.08;
    return [a[0] + (b[0] - a[0]) * k + w, a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k), a[2] + (b[2] - a[2]) * k + w] as V3;
  });
  return <>{pts.slice(1).map((p, i) => <Rod key={i} a={pts[i]} b={p} r={r} c={c} e="#ffffff" ei={0.25} />)}</>;
};

// the kite: a diamond sail (local xy, nose up, face towards +z) with a lighter inner diamond, a bamboo spine and bow,
// and a tail of ribbons swaying (t seconds). Origin at the crossing of the sticks.
const diamond = (w: number, top: number, mid: number, bot: number) => {
  const s = new THREE.Shape();
  s.moveTo(0, top); s.lineTo(w, mid); s.lineTo(0, -bot); s.lineTo(-w, mid); s.closePath();
  return s;
};
const SAIL = diamond(0.5, 0.62, 0.12, 0.55), INNER = diamond(0.22, 0.3, 0.06, 0.26);
export const Layangan: React.FC<{c1?: string; c2?: string; t?: number; ekor?: boolean}> = ({c1 = '#e0262b', c2 = '#ffd21f', t = 0, ekor = true}) => (
  <group>
    <mesh castShadow><shapeGeometry args={[SAIL]} /><meshStandardMaterial color={c1} side={THREE.DoubleSide} roughness={0.6} emissive={c1} emissiveIntensity={0.15} /></mesh>
    <mesh position={[0, 0.04, 0.006]}><shapeGeometry args={[INNER]} /><meshStandardMaterial color={c2} side={THREE.DoubleSide} roughness={0.6} /></mesh>
    <mesh position={[0, 0.04, -0.006]}><shapeGeometry args={[INNER]} /><meshStandardMaterial color={c2} side={THREE.DoubleSide} roughness={0.6} /></mesh>
    <Rod a={[0, 0.62, 0.015]} b={[0, -0.55, 0.015]} r={0.012} c="#8a6a3a" />
    <Rod a={[-0.5, 0.12, 0.015]} b={[0, 0.2, 0.015]} r={0.01} c="#8a6a3a" />
    <Rod a={[0, 0.2, 0.015]} b={[0.5, 0.12, 0.015]} r={0.01} c="#8a6a3a" />
    {ekor && Array.from({length: 7}, (_, i) => {
      const a = Math.sin(t * 4 - i * 0.7) * 0.12 * (i + 1) * 0.35;
      return (
        <mesh key={i} position={[a, -0.62 - i * 0.16, 0]} rotation={[0, 0, a * 1.5]}>
          <planeGeometry args={[0.09, 0.14]} /><meshStandardMaterial color={i % 2 ? c2 : c1} side={THREE.DoubleSide} />
        </mesh>
      );
    })}
  </group>
);

// the field: a worn, lighter patch of grass with a bamboo football goal
const Lapangan: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[24, 0.02, -140]} receiveShadow><planeGeometry args={[32, 50]} /><meshStandardMaterial color="#7fa650" roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[20, 0.03, -128]} receiveShadow><circleGeometry args={[4, 18]} /><meshStandardMaterial color="#a59a6a" roughness={1} /></mesh>
    {[-1.4, 1.4].map((dz) => <Rod key={dz} a={[30, 0, -150 + dz]} b={[30, 1.6, -150 + dz]} r={0.05} c="#e8dcb0" />)}
    <Rod a={[30, 1.6, -151.4]} b={[30, 1.6, -148.6]} r={0.05} c="#e8dcb0" />
  </group>
);

export const layangan_di_kabel = (s: ShotIn): ShotOut => {
  const m = s.opsi.mode ?? 'terbang', u = s.u, tl = s.tl;
  const tangan: V3 = [44, 1.3, -160];   // the flyer, behind the camera
  if (m === 'putus') {
    // from high over the field down towards the wires, spinning, the snapped string trailing after it
    const k = smooth(cl(u * 1.1));
    const p: V3 = [9 - 7 * k, 13 - 6.5 * k + Math.sin(tl * 5) * 0.25, -146 + 7 * k];
    const spin = tl * 4.5;
    return {cam: [21 - 3 * u, 1.3, -158 + 2 * u], at: [p[0] + 2.5, p[1] - 4.2, p[2] - 1], fov: 50, palang: 0,
      benda: (
        <group>
          <Lapangan />
          <group position={p} rotation={[0.25 * Math.sin(tl * 3), 2.2 + 0.35 * Math.sin(tl * 2.5), spin]} scale={2.2}><Layangan t={tl} /></group>
          <Benang a={[p[0] + 0.1, p[1] - 0.3, p[2]]} b={[p[0] + 2.8 + Math.sin(tl * 4) * 0.6, p[1] - 3.4, p[2] - 1.2]} sag={-0.3} t={tl} />
        </group>
      ),
    };
  }
  if (m === 'nyangkut') {
    const sway = Math.sin(tl * 1.6) * 0.06;
    return {cam: [10.5 - 1.8 * u, 0.8 + 0.2 * u, -148.5 + 1.0 * u], at: [0.5, 1.4 + 1.2 * smooth(u), KZ], fov: 50, palang: 0,
      benda: (
        <group>
          <Lapangan />
          <group position={KITE} rotation={[0.12 + sway, 2.3, 0.45 + sway]} scale={1.8}><Layangan t={tl} /></group>
          {/* the string: from the kite over the contact wire, then down across the rail to the ballast */}
          <Benang a={[KITE[0], KITE[1] - 0.1, KZ]} b={[0.02, 5.5, KZ - 0.6]} sag={0.02} t={tl * 0.3} />
          <Benang a={[0.02, 5.5, KZ - 0.6]} b={[1.4, 0.45, KZ - 3.5]} sag={0.4} t={tl} />
          <Benang a={[1.4, 0.45, KZ - 3.5]} b={[3.2, 0.12, KZ - 6]} sag={0.05} t={0} />
        </group>
      ),
    };
  }
  // terbang: high over the field, drifting towards the rails on the wind
  const p: V3 = [14 - 5 * u + Math.sin(tl * 1.3) * 0.5, 13.5 + Math.sin(tl * 1.9) * 0.6, -147 + 1.5 * u];
  return {cam: [25 - 2 * u, 1.1, -161], at: [8 - 2 * u, 8.2, -144], fov: 56, palang: 0,
    benda: (
      <group>
        <Lapangan />
        <group position={p} rotation={[-0.3, 2.1, Math.sin(tl * 2.2) * 0.25]} scale={2.4}><Layangan t={tl} /></group>
        <Benang a={[p[0] + 0.2, p[1] - 0.4, p[2]]} b={tangan} sag={1.6} t={tl} />
      </group>
    ),
  };
};
