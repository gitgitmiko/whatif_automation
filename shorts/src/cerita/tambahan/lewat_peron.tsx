import {Box, Mat, V3, smooth} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {Warga} from '../../kit3d/tokoh/warga';
import {trainLen} from '../../mekanisme/duniaKereta';
import {PENUMPANG, ShotIn, ShotOut} from '../shots';

// Low on platform 1 beside the yellow line (x 2.05-2.35), looking south along the edge while a train runs through on
// track 1 without stopping, its wind and the rain sweeping the platform. tepi = the character in front of the line,
// the umbrella ripped away towards the rails and the body tipping towards the train (expr kaget: snatched mid-line,
// otherwise already flying); tarik = tokoh2 behind the line hauls the character back by the bag strap; aman = behind
// the line, only the tie and hair flapping.
const Z0 = 233;                       // where on platform 1 this happens (clear of the staff at z 205)
const LEN = trainLen(5);
const cl = (x: number) => Math.min(Math.max(x, 0), 1);

// an open umbrella: canopy, ribs' tips, shaft and a hooked handle; its origin is the handle
const Payung: React.FC<{p: V3; rot: V3}> = ({p, rot}) => (
  <group position={p} rotation={rot}>
    <mesh position={[0, 0.4, 0]}><cylinderGeometry args={[0.016, 0.016, 0.9, 6]} /><Mat c="#333" m={0.5} r={0.4} /></mesh>
    <mesh position={[0.04, -0.05, 0]} rotation={[0, 0, Math.PI]}><torusGeometry args={[0.04, 0.016, 6, 10, Math.PI]} /><Mat c="#6b3d1e" /></mesh>
    <mesh position={[0, 0.82, 0]} castShadow><coneGeometry args={[0.7, 0.32, 8, 1, true]} /><meshStandardMaterial color="#d63a2c" roughness={0.5} side={2} /></mesh>
    <mesh position={[0, 1.01, 0]}><cylinderGeometry args={[0.012, 0.012, 0.08, 6]} /><Mat c="#333" /></mesh>
  </group>
);

// a person whose whole body can tip (lean about z at the feet: > 0 towards the track), with a flapping tie, hair tufts
// whipped by the wind and, optionally, a shoulder bag
const Tokoh: React.FC<{hero: Hero3D; expr: string; pose: string; p: V3; ry: number; lean: number; tl: number; angin: number;
  tas?: boolean; u?: number; dasi?: boolean}> = ({hero, expr, pose, p, ry, lean, tl, angin, tas, u = 0, dasi = true}) => {
  const f = Math.round(tl * 30), flap = Math.sin(tl * 23) * 0.35 * angin;
  return (
    <group position={p} rotation={[0, 0, lean]}>
      <group rotation={[0, ry, 0]}>
        <Warga hero={hero} pose={pose} expr={expr} frame={f} u={u} />
        {dasi && (
          <group position={[0, 1.24, 0.14]} rotation={[0.25 * angin + flap * 0.4, 0, -0.9 * angin + flap]}>
            <Box p={[0, -0.16, 0]} s={[0.07, 0.32, 0.015]} c="#b8202a" shadow={false} />
          </group>
        )}
        {/* hair tufts blown towards the track */}
        {[-0.1, 0, 0.1].map((x, i) => (
          <group key={i} position={[x, 1.74, -0.02 + i * 0.05]} rotation={[0.3, 0, 0.9 * angin + Math.sin(tl * 19 + i * 2) * 0.3 * angin]}>
            <Box p={[0, 0.05, 0]} s={[0.05, 0.12, 0.08]} c={hero.rambut ?? '#111'} shadow={false} />
          </group>
        ))}
        {tas && (
          <group>
            <Box p={[0.29, 0.82, -0.05]} s={[0.1, 0.26, 0.32]} c="#3b2a1e" r={0.8} />
            <Box p={[0.04, 1.08, 0.0]} s={[0.05, 0.62, 0.27]} rot={[0, 0, -0.9]} c="#2a1e14" shadow={false} />
          </group>
        )}
      </group>
    </group>
  );
};

// streaks of wind-driven spray rushing south along the platform edge
const Angin: React.FC<{tl: number; z0: number; n?: number}> = ({tl, z0, n = 16}) => (
  <group>
    {Array.from({length: n}, (_, i) => {
      const r = (k: number) => { const x = Math.sin((i + 1) * 91.7 + k * 37.1) * 4371.3; return x - Math.floor(x); };
      const z = z0 + 10 - ((tl * 26 + r(1) * 30) % 30);
      return (
        <mesh key={i} position={[1.2 + r(2) * 2.2, 1.3 + r(3) * 2.4, z]}>
          <boxGeometry args={[0.012, 0.012, 1.6 + r(4)]} />
          <meshBasicMaterial color="#e8f0f8" transparent opacity={0.35} />
        </mesh>
      );
    })}
  </group>
);

export const lewat_peron = (s: ShotIn): ShotOut => {
  const o = s.opsi, mode = o.mode ?? 'tepi', tl = s.tl, u = s.u;
  const hero = s.tokoh[o.tokoh] ?? PENUMPANG[1], expr = o.expr ?? 'kaget';
  // the train: its front already past the camera, coaches streaming by for the whole line, the tail never reached
  const v = Math.min(26, (LEN - 40) / Math.max(s.T, 0.5));
  const kereta = [{jalur: 1 as const, front: -(Z0 - 22) + v * tl}];
  const shake = 0.015;

  if (mode === 'tarik') {
    const ibu = s.tokoh[o.tokoh2] ?? PENUMPANG[4];
    const k = smooth(cl(tl / Math.min(1.6, s.T * 0.75)));
    const mp: V3 = [2.05 + 1.25 * k, 1, Z0 + 0.1 * k], ip: V3 = [3.25 + 1.1 * k, 1, Z0 - 0.5 + 0.1 * k];
    const lean = 0.2 * (1 - k) - 0.08 * k + Math.sin(tl * 9) * 0.03 * (1 - k);
    // the strap from the bag on the man's left hip to the woman's hands
    const bag: V3 = [mp[0] + 0.3 * Math.cos(-0.3) - 0.05 * Math.sin(-0.3), 1.86, mp[2] - 0.3 * Math.sin(-0.3) - 0.05 * Math.cos(-0.3)];
    const iry = -1.0, hand: V3 = [ip[0] + Math.sin(iry) * (0.5 - 0.25 * k), 2.05 - 0.05 * k, ip[2] + Math.cos(iry) * (0.5 - 0.25 * k)];
    const d = [hand[0] - bag[0], hand[1] - bag[1], hand[2] - bag[2]], L = Math.hypot(...d);
    const mid: V3 = [(bag[0] + hand[0]) / 2, (bag[1] + hand[1]) / 2, (bag[2] + hand[2]) / 2];
    return {
      cam: [3.5 + 0.2 * u, 1.6, Z0 + 6.6 - 0.9 * u], at: [3.15, 1.6, Z0 - 2], fov: 40, kereta, shake,
      benda: (
        <group>
          <Tokoh hero={hero} expr={expr} pose={k < 0.6 ? 'panik' : 'memegang'} p={mp} ry={-0.3} lean={lean} tl={tl} angin={1 - 0.4 * k} tas />
          <Tokoh hero={ibu} expr={o.expr2 ?? 'fokus'} pose="menarik" u={0.3 + 0.7 * k} p={ip} ry={iry} lean={-0.05} tl={tl + 0.37} angin={0.5} dasi={false} />
          <mesh position={mid} quaternion={quatY(d)}><cylinderGeometry args={[0.025, 0.025, L, 6]} /><Mat c="#c89a5a" /></mesh>
          <Angin tl={tl} z0={Z0} />
        </group>
      ),
    };
  }

  if (mode === 'aman') {
    return {
      cam: [3.3 + 0.15 * u, 1.8, Z0 + 7.0 - 0.9 * u], at: [2.9, 1.5, Z0 - 2], fov: 40, kereta, shake,
      benda: (
        <group>
          <Tokoh hero={hero} expr={expr} pose="berdiri" p={[3.25, 1, Z0]} ry={-0.35} lean={0.02 + Math.sin(tl * 7) * 0.01} tl={tl} angin={0.8} tas />
          <Angin tl={tl} z0={Z0} />
        </group>
      ),
    };
  }

  // tepi: the umbrella is snatched (kaget: at 45% of the line; otherwise it is already in the air) and swept off
  const lepas = expr === 'kaget' ? s.T * 0.45 : -0.5, ft = tl - lepas, k = smooth(cl(ft / 0.9));
  const p: V3 = [2.0, 1, Z0], ry = -0.3;
  const lean = ft < 0 ? Math.sin(tl * 6) * 0.02 : 0.05 + 0.15 * k + Math.sin(tl * 7) * 0.05 * k;
  const inHand: V3 = [p[0] + Math.sin(ry) * 0.45 - 0.05, 2.05, p[2] + Math.cos(ry) * 0.45];
  const pay: {p: V3; rot: V3} = ft < 0
    ? {p: inHand, rot: [0.1, 0, 0.35 + Math.sin(tl * 14) * 0.12]}
    // up off the edge, then (once above the roof) over the train towards the rails, dragged south by its wind
    : {p: [inHand[0] - 0.12 * k - 1.4 * smooth(cl((ft - 1.9) / 0.8)), inHand[1] + 0.5 * k + 1.1 * ft, inHand[2] - 3 * ft * ft / (ft + 0.5)],
       rot: [-0.2 - ft * 1.4, ft * 4, 0.35 + ft * 2.6]};
  return {
    cam: [2.85 + 0.2 * u, 1.55, Z0 + 6.0 - 0.9 * u], at: [2.05, 1.6, Z0 - 2.5], fov: 40, kereta, shake: ft > 0 ? 0.025 : shake,
    benda: (
      <group>
        <Tokoh hero={hero} expr={expr} pose={ft < 0 ? 'memegang' : 'panik'} p={p} ry={ry} lean={lean} tl={tl} angin={ft < 0 ? 0.6 : 1} tas />
        <Payung p={pay.p} rot={pay.rot} />
        <Angin tl={tl} z0={Z0} />
      </group>
    ),
  };
};

// the rotation turning a cylinder's y axis along d
const quatY = (d: number[]) => {
  const L = Math.hypot(d[0], d[1], d[2]) || 1, x = d[0] / L, y = d[1] / L, z = d[2] / L;
  // axis = (0,1,0) x d = (z, 0, -x), angle = acos(y)
  const a = Math.acos(Math.max(-1, Math.min(1, y))), n = Math.hypot(z, x) || 1, sa = Math.sin(a / 2);
  return [(z / n) * sa, 0, (-x / n) * sa, Math.cos(a / 2)] as [number, number, number, number];
};
