import {Box, V3, brake, smooth} from '../../kit3d/core';
import {Warga} from '../../kit3d/tokoh/warga';
import {Orang, PENUMPANG, ShotIn, ShotOut} from '../shots';
import {KITE, KZ, Layangan, Rod, Benang} from './layangan_di_kabel';

// An electric commuter train (a KRL drawn here: stainless body, red band, real window openings with passengers
// behind them, a pantograph on the lead car's roof) on track 1 south of the crossing, under the overhead line, a few
// metres short of the kite caught on the contact wire (KITE). datang: from beside the rail at the kite, up the line:
// the headlight far off, the train coming on and slowing; berhenti: from the side, the train braking to a stand at
// STOP, then its pantograph folding down off the wire, the passengers (expr) waiting at the windows; petugas: two
// linesmen in orange with helmets between the tracks, one radioing, one easing the kite's string off the wire with a
// long insulated pole.

export const STOP = -(KZ + 3);   // the nose's s (path1, z = -s) when standing: 3 m short of the kite
const L = 20, GAP = 0.8, CARS = 4;
const BODY = '#e9ecef', RED = '#d4202a', KUNING = '#f2c214';
const FLOOR = 1.65, WIN = [2.6, 3.65] as const, FS = [2.55, 3.75] as const, ROOF = 4.69, WIRE = 5.5;
const MASINIS = {seragam: '#1f2f4f', celana: '#1f2f4f', kulit: '#b97f52', rambut: '#111', topi: 'masinis' as const};
const cl = (x: number) => Math.min(Math.max(x, 0), 1);
const EXPR: Record<string, string> = {sedih: 'takut', bingung: 'kaget', kesal: 'marah'};

// a diamond pantograph on the roof, h = the head's height over its base (raised to the wire: WIRE - ROOF - 0.03)
const RAISED = WIRE - ROOF - 0.03, LOWERED = 0.12;
const Panto: React.FC<{h: number}> = ({h}) => {
  const a = Math.sqrt(Math.max(0.25 - (h / 2) ** 2, 0));
  return (
    <group position={[0, ROOF, 0]}>
      <Box p={[0, 0.05, 0]} s={[1.3, 0.08, 1.4]} c="#3a3d42" m={0.4} />
      {[[-0.5, -0.55], [0.5, -0.55], [-0.5, 0.55], [0.5, 0.55]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.02, z]}><cylinderGeometry args={[0.06, 0.07, 0.1, 10]} /><meshStandardMaterial color="#8a3b2a" roughness={0.4} /></mesh>
      ))}
      {[-0.35, 0.35].map((x) => (
        <group key={x}>
          <Rod a={[x, 0.08, 0]} b={[x, 0.08 + h / 2, -a]} r={0.035} c="#2d3035" />
          <Rod a={[x, 0.08, 0]} b={[x, 0.08 + h / 2, a]} r={0.035} c="#2d3035" />
          <Rod a={[x, 0.08 + h / 2, -a]} b={[x, 0.08 + h, 0]} r={0.03} c="#2d3035" />
          <Rod a={[x, 0.08 + h / 2, a]} b={[x, 0.08 + h, 0]} r={0.03} c="#2d3035" />
        </group>
      ))}
      <Box p={[0, 0.1 + h, 0]} s={[1.6, 0.05, 0.24]} c="#222" m={0.5} />
      <Box p={[0, 0.13 + h, 0]} s={[1.5, 0.02, 0.1]} c="#c87533" m={0.7} r={0.3} />
      {[1, -1].map((k) => <Rod key={k} a={[k * 0.8, 0.1 + h, 0]} b={[k * 1.0, h - 0.06, 0]} r={0.02} c="#222" />)}
    </group>
  );
};

// one car, local z from -L/2 (its front, towards -z) to +L/2; the side facing +x has open windows
const SPANS: [number, number][] = [[-L / 2, -6.6], [-3.4, -1.6], [1.6, 3.4], [6.6, L / 2]];
const Car: React.FC<{kepala?: boolean; ekor?: boolean; panto?: number}> = ({kepala, ekor, panto}) => (
  <group>
    {/* wheels, bogie frames, the underframe */}
    {[-1, 1].flatMap((b) => [-1.1, 1.1].flatMap((ax) => [0.75, -0.75].map((x) => (
      <mesh key={`${b}${ax}${x}`} position={[x, 0.94, b * (L / 2 - 2.8) + ax]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.43, 0.43, 0.12, 18]} /><meshStandardMaterial color="#5d6168" metalness={0.6} roughness={0.4} /></mesh>
    ))))}
    {[-1, 1].map((b) => <Box key={b} p={[0, 0.98, b * (L / 2 - 2.8)]} s={[1.9, 0.32, 3.2]} c="#2a2c30" m={0.4} />)}
    <Box p={[0, 1.22, 0]} s={[2.6, 0.3, L - 3]} c="#30333a" />
    {/* far wall, floor, ceiling, longitudinal seats inside */}
    <Box p={[-1.45, 2.95, 0]} s={[0.08, 3.2, L]} c={BODY} m={0.25} r={0.35} />
    <Box p={[-1.36, 3.0, 0]} s={[0.02, 2.4, L - 0.4]} c="#e6e1d4" e="#fff4dc" ei={0.25} shadow={false} />
    <Box p={[0, FLOOR - 0.05, 0]} s={[2.84, 0.1, L]} c="#6c6f75" />
    <Box p={[0, 4.48, 0]} s={[2.84, 0.06, L]} c="#f4f1ea" e="#fff6e0" ei={0.6} shadow={false} />
    <Box p={[-1.1, FLOOR + 0.45, 0]} s={[0.5, 0.12, L - 4]} c="#2f6d8a" r={0.6} />
    {/* the near side: wall under and over the window band, piers and doors between the openings */}
    <Box p={[1.45, (1.35 + WIN[0]) / 2, 0]} s={[0.08, WIN[0] - 1.35, L]} c={BODY} m={0.25} r={0.35} />
    <Box p={[1.45, (WIN[1] + 4.55) / 2, 0]} s={[0.08, 4.55 - WIN[1], L]} c={BODY} m={0.25} r={0.35} />
    {SPANS.map(([a, b]) => <Box key={a} p={[1.45, (WIN[0] + WIN[1]) / 2, (a + b) / 2]} s={[0.08, WIN[1] - WIN[0], b - a]} c={BODY} m={0.25} r={0.35} />)}
    {[-7.5, -2.5, 2.5, 7.5].filter((z) => !(kepala && z === -7.5)).map((z) => (
      <group key={z}>
        <Box p={[1.5, 2.7, z]} s={[0.04, 2.1, 1.3]} c="#c9ced4" m={0.5} r={0.3} />
        {[-0.32, 0.32].map((d) => <Box key={d} p={[1.53, 3.15, z + d]} s={[0.02, 0.8, 0.45]} c="#1b2430" m={0.3} r={0.1} />)}
      </group>
    ))}
    <Box p={[1.5, 2.42, 0]} s={[0.02, 0.16, L]} c={RED} r={0.4} shadow={false} />
    <Box p={[1.5, 2.27, 0]} s={[0.02, 0.06, L]} c={KUNING} r={0.4} shadow={false} />
    <Box p={[-1.5, 2.42, 0]} s={[0.02, 0.16, L]} c={RED} r={0.4} shadow={false} />
    {[-5, 0, 5].map((z) => (
      <mesh key={z} position={[1.47, (WIN[0] + WIN[1]) / 2, z]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[3.2, WIN[1] - WIN[0]]} /><meshStandardMaterial color="#cfe0ea" transparent opacity={0.12} roughness={0.05} depthWrite={false} />
      </mesh>
    ))}
    {/* roof with air-con units */}
    <Box p={[0, 4.6, 0]} s={[2.9, 0.12, L]} c="#b8bcc2" m={0.5} />
    {[-6, 5].map((z) => <Box key={z} p={[0, 4.8, z]} s={[1.7, 0.26, 3.2]} c="#d5d9de" m={0.4} />)}
    {panto !== undefined && <group position={[0, 0, -6.4]}><Panto h={panto} /></group>}
    {/* the ends: a cab nose (kepala) / tail, or a gangway to the next car */}
    {([[-1, !!kepala], [1, !!ekor]] as [number, boolean][]).map(([k, cab]) => {
      const z = k * (L / 2);
      return cab ? (
        <group key={String(k)}>
          {/* the end wall around the windscreen opening (FS: sill, head), tinted glass in it */}
          <Box p={[0, (1.35 + FS[0]) / 2, z + k * 0.08]} s={[2.98, FS[0] - 1.35, 0.16]} c={BODY} m={0.25} r={0.35} />
          <Box p={[0, (FS[1] + 4.55) / 2, z + k * 0.08]} s={[2.98, 4.55 - FS[1], 0.16]} c={BODY} m={0.25} r={0.35} />
          {[1, -1].map((sx) => <Box key={sx} p={[sx * 1.37, (FS[0] + FS[1]) / 2, z + k * 0.08]} s={[0.24, FS[1] - FS[0], 0.16]} c={BODY} m={0.25} r={0.35} />)}
          <Box p={[0, (FS[0] + FS[1]) / 2, z + k * 0.04]} s={[0.08, FS[1] - FS[0], 0.1]} c="#30333a" />
          <mesh position={[0, (FS[0] + FS[1]) / 2, z + k * 0.17]}><planeGeometry args={[2.5, FS[1] - FS[0]]} />
            <meshStandardMaterial color="#20303e" transparent opacity={0.28} roughness={0.05} depthWrite={false} side={2} /></mesh>
          {/* the cab: a partition behind the driver */}
          <Box p={[0, 2.95, z - k * 2.2]} s={[2.84, 3.2, 0.06]} c="#d8d4c8" e="#fff4dc" ei={0.15} />
          <Box p={[0, 2.3, z + k * 0.17]} s={[2.98, 0.26, 0.04]} c={RED} />
          <Box p={[0, 1.55, z + k * 0.2]} s={[2.6, 0.35, 0.1]} c="#30333a" />
          {[0.95, -0.95].map((x) => (
            <mesh key={x} position={[x, 1.95, z + k * 0.2]}><sphereGeometry args={[0.13, 12, 10]} />
              <meshStandardMaterial color={k < 0 ? '#fff' : '#600'} emissive={k < 0 ? '#fff6d0' : '#ff2020'} emissiveIntensity={k < 0 ? 6 : 3} /></mesh>
          ))}
          {/* the cab's side window */}
          <Box p={[1.5, 3.3, z - k * 1.2]} s={[0.03, 0.9, 1.1]} c="#1b2430" m={0.3} r={0.1} />
        </group>
      ) : <Box key={String(k)} p={[0, 2.9, z + (k as number) * 0.4]} s={[1.4, 2.6, 0.8]} c="#2a2c30" />;
    })}
  </group>
);

// where passengers stand in the first two cars: [car, local z], looking out of the near-side windows
const DUDUK: [number, number][] = [[0, -5.7], [0, -4.4], [0, 0.4], [0, 4.6], [1, -5.2], [1, -0.3], [1, 4.8]];

export const Krl: React.FC<{front: number; panto: number; expr: string; frame: number; lihat: number}> = ({front, panto, expr, frame, lihat}) => (
  <group>
    {Array.from({length: CARS}, (_, i) => {
      const cz = -(front - i * (L + GAP)) + L / 2;
      return <group key={i} position={[0, 0, cz]}><Car kepala={i === 0} ekor={i === CARS - 1} panto={i === 0 ? panto : undefined} /></group>;
    })}
    {DUDUK.map(([i, z], k) => (
      <Warga key={k} hero={PENUMPANG[k % PENUMPANG.length]} pose={k % 3 === 2 ? 'memegang' : 'berdiri'} expr={expr} frame={frame + k * 13}
        position={[0.82, FLOOR, -(front - i * (L + GAP)) + L / 2 + z]} rotationY={lihat + (k % 2 ? 0.15 : -0.1)} />
    ))}
    {/* the driver behind the windscreen, looking ahead */}
    <Warga hero={MASINIS} pose="memegang" expr={expr} frame={frame + 5} position={[-0.45, FLOOR - 0.15, -front + 1.0]} rotationY={Math.PI} />
    {/* light inside the lead car */}
    <pointLight position={[0.2, 4.1, -front + 6]} intensity={10} distance={10} color="#fff2d6" />
  </group>
);

const PETUGAS = {seragam: '#ff7a1a', celana: '#2a2f38', kulit: '#a8714a', rambut: '#1a1a1a', topi: 'helm' as const};
const PETUGAS2 = {seragam: '#ff7a1a', celana: '#2f3e57', kulit: '#c68a5a', rambut: '#111', topi: 'helm' as const};

export const kereta_tertahan = (s: ShotIn): ShotOut => {
  const o = s.opsi, m = o.mode ?? 'berhenti', u = s.u, tl = s.tl, frame = Math.round(tl * 30);
  const expr = EXPR[o.expr] ?? o.expr ?? 'biasa';
  const sway = Math.sin(tl * 1.6) * 0.05;
  // the caught kite (ry: turned towards the camera), its string over the wire and down to the ballast
  const kite = (ry: number, p: V3 = KITE, foot: V3 = [1.4, 0.45, KZ - 3.5]) => (
    <group>
      <group position={p} rotation={[0.12 + sway, ry, 0.45 + sway]} scale={1.8}><Layangan t={tl} /></group>
      <Benang a={[p[0], p[1] - 0.1, KZ]} b={[0.02, WIRE, KZ - 0.6]} sag={0.02} t={tl * 0.3} />
      <Benang a={[0.02, WIRE, KZ - 0.6]} b={foot} sag={0.4} t={tl} />
    </group>
  );
  if (m === 'datang') {
    // beside the rail just past the kite, up the line: the headlight far off, the train coming on, slowing
    const f = brake(-25, 70, tl, s.T * 1.3);
    return {cam: [1.25, 1.55, KZ - 12 + 1.0 * u], at: [-0.2, 13.5, -40], fov: 36, palang: 1, lampu: [0, 2.0, -f - 0.4],
      benda: (
        <group>
          <Krl front={f} panto={RAISED} expr={expr} frame={frame} lihat={0.9} />
          {kite(3.0)}
        </group>
      ),
    };
  }
  if (m === 'petugas') {
    // from the south-east: the linesmen between the tracks under the kite, the stopped train behind them
    const lepas = smooth(cl(u * 1.2));
    const ujung: V3 = [KITE[0] - 0.1 + 0.3 * lepas, KITE[1] - 0.2 - 0.3 * lepas, KZ + 0.05];
    const tangan: V3 = [-1.5, 1.12, KZ - 1.0];
    const orang: Orang[] = [
      {hero: PETUGAS, expr: 'fokus', pose: 'memegang', p: [-2.0, 0.05, KZ - 0.8], ry: 1.95},
      {hero: PETUGAS2, expr: 'fokus', pose: 'menelepon', p: [-1.9, 0.05, KZ + 1.3], ry: 2.5},
    ];
    return {cam: [3.6 - 0.5 * u, 1.6, KZ - 9 + 0.8 * u], at: [-1.3, 3.0 + 0.35 * u, KZ], fov: 50, palang: 1, orang,
      benda: (
        <group>
          <Krl front={STOP} panto={LOWERED} expr={expr} frame={frame} lihat={2.29} />
          {kite(2.5, [ujung[0], ujung[1] + 0.05, KZ], [0.6, 0.45, KZ - 3.5])}
          {/* the insulated pole: yellow fibreglass, a hook at its tip */}
          <Rod a={tangan} b={ujung} r={0.035} c={KUNING} />
          <Rod a={[tangan[0] - 0.25, tangan[1] - 0.45, tangan[2]]} b={tangan} r={0.04} c="#1b1b1b" />
          <mesh position={ujung} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.12, 0.02, 6, 14, Math.PI * 1.3]} /><meshStandardMaterial color="#c0c0c0" metalness={0.7} /></mesh>
          <pointLight position={[1.5, 2.2, KZ - 4]} intensity={6} distance={8} color="#fff1dc" />
        </group>
      ),
    };
  }
  // berhenti: braking to a stand short of the kite, then the pantograph folds down off the wire
  const stand = 0.55 * s.T;
  const f = brake(STOP - 13, 13, tl, stand);
  const h = RAISED + (LOWERED - RAISED) * smooth(cl((tl - stand - 0.1) / Math.max(s.T - stand - 0.2, 0.3)));
  // from ahead and beside the line: the nose with the driver behind the glass, the first windows, the pantograph,
  // and the kite hanging over the rails just in front
  return {cam: [3.3 - 0.3 * u, 4.2, KZ - 3.8 + 0.6 * u], at: [-1.9, 3.3, KZ + 9], fov: 60, palang: 1,
    shake: tl < stand ? 0.015 * (1 - tl / stand) : 0,
    benda: (
      <group>
        <Krl front={f} panto={h} expr={expr} frame={frame} lihat={2.29} />
        {kite(2.6)}
        <pointLight position={[3, 3.2, KZ + 1]} intensity={8} distance={10} color="#fff1dc" />
      </group>
    ),
  };
};
