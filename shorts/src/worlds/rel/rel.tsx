import {Anchor, Box, Look, Mat, Sparks, V3, brake, rand} from '../../kit3d/core';
import {EFFECTS} from '../../kit3d/effects';
import {Person} from '../../kit3d/person';
import {PROPS, PlacedProps, PropSpec} from '../../kit3d/props';
import type {Opsi, ShotCtx, World, WorldViewProps} from '../index';
import {LOKASI, Track, Weather, lokasi} from './lokasi';
import {SISTEM, SIZE} from './sistem';
import {RAIL_Y, RAIL_Z, Train, carX, spec, sparkAt, tailX} from './trains';

// "Rel": the configurable railway world of the train channel. Every scene picks, besides its shot, a location
// (latar), a train (opsi.kereta), what the train does (opsi.gerak), the weather (opsi.suasana), how full the
// carriage is (opsi.penumpang) and, for the explainer, a system (opsi.sistem). Shots follow the train's nose.

const STAGE: V3 = [5000, 0, 0];
type RLook = Look & {latar: string; front: number; braking: boolean; roll: number; gate: number;
  dash?: boolean; driver?: boolean; inside?: boolean; explain?: boolean; opsi: Opsi};

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// Where the nose is at time t of a scene T long: a cruising train passes the location's feature mid-scene, a
// braking one ends at the location's stop point, a starting one leaves it.
export const noseAt = (opsi: Opsi, latar: string, t: number, T: number) => {
  const s = spec(opsi.kereta), L = lokasi(latar), v = s.speed;
  switch (opsi.gerak) {
    case 'mengerem': {
      const d = Math.min(Math.max(v * T * 0.55, 40), 400);
      return brake(L.stop - d, d, t, T * 1.05);
    }
    case 'berhenti': return L.stop;
    case 'berangkat': return L.stop + 0.8 * t * t;
    default: return v * (t - T * (L.pass ?? 0.5));
  }
};

const SKY: Record<string, string | undefined> = {senja: undefined, hujan: '#7d8794'};

const base = (t: number, T: number, ctx: ShotCtx) => {
  const opsi = ctx.opsi ?? {}, latar = ctx.latar && LOKASI[ctx.latar] ? ctx.latar : 'sawah';
  const front = noseAt(opsi, latar, t, T), s = spec(opsi.kereta);
  const near = front > -220 && tailX(s, front) < 20;
  const sky = opsi.suasana && opsi.suasana in SKY ? SKY[opsi.suasana] : lokasi(latar).sky;
  return {opsi, latar, front, s, sky, braking: opsi.gerak === 'mengerem', roll: opsi.gerak === 'oleng' ? Math.sin(t * 3.2) * 0.07 : 0, gate: near ? 1 : 0};
};

type Shot = (t: number, T: number, ctx: ShotCtx) => RLook;
const shot = (f: (b: ReturnType<typeof base>, u: number, t: number, T: number) => Partial<RLook> & {cam: V3; at: V3}): Shot =>
  (t, T, ctx) => {
    const b = base(t, T, ctx), u = Math.min(t / T, 1), r = f(b, u, t, T);
    return {light: [b.front, 0, 0], fov: 52, ...r, latar: b.latar, front: b.front, braking: b.braking, roll: b.roll, gate: b.gate, opsi: b.opsi,
      sky: r.explain ? '#1f8a9a' : b.sky} as RLook;
  };

export const shots: Record<string, Shot> = {
  // three-quarter front view keeping pace with the nose: the train's face and its length (portrait frames are narrow)
  lebar: shot((b, u) => ({cam: [b.front + 14 - 3 * u, 3.4, 14], at: [b.front - 5, 2.5, 0]})),
  // low and ahead: the train rushes at the camera
  depan: shot((b, u, t, T) => {
    // stand where the nose will be near the end of the shot, so it fills the frame as it arrives
    const end = noseAt(b.opsi, b.latar, T * 0.85, T);
    return {cam: [Math.max(end, b.front) + 10, 1.4, 5.0], at: [b.front, 2.6, 0], fov: 50, shake: b.braking ? 0.03 : 0.01};
  }),
  // drone straight-ish down, the whole train and its place
  atas: shot((b, u) => ({cam: [b.front + 15 - 5 * u, 48, 16], at: [b.front - 25, 0, 0], fov: 58})),
  // far establishing view of the location, the train crossing it
  jauh: shot((b, u, t, T) => {
    const m = noseAt(b.opsi, b.latar, T / 2, T);
    return {cam: [m + 20 - 10 * u, 30, 110], at: [m - 10, 2, 0], fov: 45, light: [m, 0, 0]};
  }),
  // behind the last car, watching it go
  belakang: shot((b, u) => {
    const tail = tailX(b.s, b.front);
    return {cam: [tail - 26 - 6 * u, 4, 7], at: [tail + 10, 2.5, 0], light: [tail, 0, 0]};
  }),
  // trackside at the location's feature: the train thunders past (from the platform at a station)
  pinggir: shot((b) => (b.latar === 'stasiun'
    ? {cam: [26, 2.9, 6.8], at: [-12, 2.2, 0], light: [10, 0, 0], fov: 60}
    : {cam: [12, 1.6, -7.5], at: [-22, 2.4, 0], light: [0, 0, 0], fov: 58, shake: 0.012})),  // the far side: clear of the crossing barriers
  // the driver's view through the windscreen
  kabin: shot((b) => ({cam: [b.front - 1.6, 3.6, -0.5], at: [b.front + 80, 1.8, 0.3], fov: 62, shake: b.braking ? 0.05 : 0.02, dash: true})),
  // the driver at the controls, the line racing past the side window
  masinis: shot((b, u) => ({cam: [b.front - 1.0, 3.2 - 0.05 * u, 0.95 - 0.15 * u], at: [b.front - 2.2, 2.8, -0.6], fov: 52, shake: 0.015, dash: true, driver: true})),
  // the leading bogie, steel on steel (sparks when braking)
  roda: shot((b, u) => {
    const x = sparkAt(b.opsi.kereta, b.front)[0];
    return {cam: [x + 4 - 2 * u, 1.0, 4.6], at: [x, 0.8, RAIL_Z], fov: 55, shake: 0.02};
  }),
  // inside the second car: seats, poles, riders (opsi.penumpang), the land sliding past
  gerbong: shot((b, u) => {
    const x0 = carX(b.s, b.front, 2);
    return {cam: [x0 - 8.5 + 1.2 * u, 2.85, 0.55], at: [x0 + 9, 2.4, -0.25], fov: 64, inside: true, shake: 0.01};
  }),
  // the explainer stage: a turning, animated model of the system the sentence explains (opsi.sistem)
  penjelasan: shot((b, u) => ({cam: add(STAGE, [0.3 - 0.6 * u, 1.7, 5.4 - 0.5 * u]), at: add(STAGE, [0, 1.1, 0]), fov: 42, light: STAGE, explain: true})),
};

// ---------------------------------------------------------------- interiors
const Dash: React.FC<{x: number; frame: number; alarm: boolean}> = ({x, frame, alarm}) => {
  const flash = alarm && Math.floor(frame / 5) % 2 === 0;
  return (
    <group position={[x, 0, 0]}>
      <Box p={[-0.6, 2.55, 0]} s={[1.2, 0.9, 2.8]} c="#2b2f36" r={0.7} />
      <Box p={[-0.2, 3.05, 0]} s={[0.5, 0.1, 2.8]} c="#1c1f24" />
      {[-0.8, -0.2, 0.4].map((z, i) => (
        <mesh key={z} position={[0.02, 2.75, z]} rotation={[0, 0, Math.PI / 2 - 0.6]}>
          <cylinderGeometry args={[0.17, 0.17, 0.04, 24]} /><Mat c="#0b0f14" e={i === 1 ? '#3fd0ff' : '#ffffff'} ei={0.6} />
        </mesh>
      ))}
      <mesh position={[0.05, 3.15, 0.9]}><sphereGeometry args={[0.1, 16, 16]} /><Mat c="#400" e="#ff1a1a" ei={flash ? 10 : 0.3} /></mesh>
      {flash && <pointLight position={[-0.4, 3.0, 0.6]} intensity={15} distance={5} color="#ff2020" />}
      <Box p={[-1.3, 1.66, 0]} s={[3, 0.08, 3.0]} c="#4a4f57" r={0.8} />
      <pointLight position={[-1.4, 3.6, 0]} intensity={6} distance={6} color="#fff0d8" />
      {[1.55, -1.55].map((z) => (
        <group key={z}>
          <Box p={[-1.3, 2.2, z]} s={[3, 1.0, 0.1]} c="#3a3f47" />
          <Box p={[-1.3, 4.3, z]} s={[3, 0.6, 0.1]} c="#3a3f47" />
          <Box p={[-2.75, 3.25, z]} s={[0.12, 1.5, 0.12]} c="#3a3f47" />
          <Box p={[0.15, 3.25, z]} s={[0.12, 1.5, 0.12]} c="#3a3f47" />
        </group>
      ))}
      <Box p={[-1.3, 4.65, 0]} s={[3, 0.15, 3.2]} c="#3a3f47" />
    </group>
  );
};

const CROWD = {sepi: 3, ramai: 9, penuh: 22};
const Carriage: React.FC<{x: number; L: number; frame: number; seats: string; density: number; props: PropSpec[]}> = ({x, L, frame, seats, density, props}) => (
  <group position={[x, 0, 0]}>
    <Box p={[0, 1.2, 0]} s={[L, 0.1, 2.9]} c="#8d9096" r={0.8} />
    <Box p={[0, 3.65, 0]} s={[L, 0.1, 2.9]} c="#e6e8ea" />
    {[1.45, -1.45].map((z) => (
      <group key={z}>
        <Box p={[0, 1.75, z]} s={[L, 1.0, 0.08]} c="#e6e8ea" />
        <Box p={[0, 3.4, z]} s={[L, 0.5, 0.08]} c="#e6e8ea" />
        {Array.from({length: Math.floor(L / 2.25)}, (_, i) => <Box key={i} p={[-L / 2 + 1.1 + i * 2.25, 2.78, z]} s={[0.35, 0.8, 0.08]} c="#e6e8ea" />)}
        <Box p={[0, 1.65, z * 0.83]} s={[L - 2, 0.12, 0.5]} c={seats} r={0.5} />
        <Box p={[0, 1.95, z * 0.94]} s={[L - 2, 0.5, 0.1]} c={seats} r={0.5} />
        <Box p={[0, 3.25, z * 0.62]} s={[L, 0.04, 0.04]} c="#c0c4c8" m={0.8} />
      </group>
    ))}
    {[-6, -2, 2, 6].map((px) => <mesh key={px} position={[px, 2.42, 0]}><cylinderGeometry args={[0.025, 0.025, 2.4, 8]} /><Mat c="#c0c4c8" m={0.8} r={0.3} /></mesh>)}
    {[-6, 0, 6].map((lx) => <Box key={`c${lx}`} p={[lx, 3.58, 0]} s={[3.5, 0.04, 0.3]} c="#fff" e="#ffffff" ei={1.2} shadow={false} />)}
    <pointLight position={[-3, 3.3, 0]} intensity={12} distance={10} color="#fffaf0" />
    <pointLight position={[5, 3.3, 0]} intensity={12} distance={10} color="#fffaf0" />
    {Array.from({length: density}, (_, i) => {
      const seated = i < 8, side = i % 2 ? 1 : -1;
      const px = seated ? -6 + (i >> 1) * 3.2 + rand(i) : -7 + rand(i + 3) * 14, pz = seated ? side * 1.05 : (rand(i + 5) - 0.5) * 1.6;
      return <Person key={i} frame={frame + i * 13} pose={seated ? 'duduk' : 'memegang'}
        hero={{seragam: ['#7b2d26', '#2d6a4f', '#e2711d', '#1d3557', '#6c757d', '#b5179e'][i % 6]}}
        position={[px, 1.25, pz]} rotationY={seated ? (side > 0 ? Math.PI : 0) : rand(i + 7) * 6} />;
    })}
    <PlacedProps props={props} anchors={{lantai: {p: [-2.5, 1.25, 0.3], ry: 0.4}, kursi: {p: [0.5, 1.72, -1.2]}}} frame={frame} />
  </group>
);

const Explain: React.FC<{sistem?: string; prop?: string; frame: number}> = ({sistem, prop, frame}) => {
  const key = SISTEM[sistem ?? ''] ? sistem! : prop && PROPS[prop] ? '' : 'rem';
  const Model = key ? SISTEM[key] : PROPS[prop!];
  const scale = key ? 1.35 / SIZE[key] : 1;  // a portrait frame is only ~2.4 m wide at the stage camera's distance
  return (
    <group position={STAGE}>
      <mesh position={[0, 3, -1]}><cylinderGeometry args={[9, 9, 12, 32, 1, true]} /><meshStandardMaterial color="#1f8a9a" side={1} roughness={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[9, 32]} /><Mat c="#26a0b0" r={1} /></mesh>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow><cylinderGeometry args={[1.5, 1.6, 0.4, 32]} /><Mat c="#f2f2ef" r={0.5} /></mesh>
      <group position={[0, 0.4, 0]} rotation={[0, frame * 0.01 - 0.5, 0]} scale={scale}><Model frame={frame} /></group>
      <pointLight position={[2, 4, 3.5]} intensity={24} distance={12} color="#fff6e8" />
    </group>
  );
};

// Anchors a script may put props on: "rel" (on the track at the location's feature, stays all video), beside the track.
const ANCHORS: Record<string, Anchor> = {
  rel: {p: [0, 0.36, 0], ry: Math.PI / 2 - 0.25},
  samping_kiri: {p: [-4, 0, -6.5], ry: 0.4},
  samping_kanan: {p: [6, 0, 6.5], ry: -0.5},
};

// the driver sits at the controls: only poses that work seated (others would bend him out of the close-up)
const SEATED = new Set(['duduk', 'menoleh', 'panik', 'menunjuk', 'menghitung', 'menelepon', 'menyetir']);

const View: React.FC<WorldViewProps> = ({look, frame, night, hero, heroPose, heroExpr, props = [], efek}) => {
  const k = look as RLook, o = k.opsi ?? {}, s = spec(o.kereta), L = lokasi(k.latar);
  if (k.explain) return <Explain sistem={o.sistem} prop={props.find((p) => p.jenis !== 'orang')?.jenis} frame={frame} />;
  const fx = efek ? EFFECTS[efek] : undefined;
  const snow = k.latar === 'salju', rain = o.suasana === 'hujan';
  const outside = props.filter((p) => !['lantai', 'kursi'].includes(p.di));
  return (
    <>
      {L.bed === undefined && <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[2400, 1200]} /><Mat c={L.ground} r={1} /></mesh>}
      {(o.suasana === 'siang' || !o.suasana) && !night && <hemisphereLight args={['#cfe6ff', '#6a7a50', 0.9]} />}
      <Track electric={s.electric} />
      <L.Scenery frame={frame} night={night} gate={k.gate} props={props} />
      {!k.dash && !k.inside && <Train type={o.kereta} front={k.front} lit={night || rain} frame={frame} roll={k.roll} />}
      {k.inside && <Carriage x={carX(s, k.front, 2)} L={s.carL} frame={frame} seats={s.band}
        density={CROWD[(o.penumpang ?? 'ramai') as keyof typeof CROWD] ?? CROWD.ramai} props={props.filter((p) => ['lantai', 'kursi'].includes(p.di))} />}
      <Sparks x={sparkAt(o.kereta, k.front)[0]} y={RAIL_Y + 0.05} zs={[-RAIL_Z, RAIL_Z]} offsets={[1.1, -1.1]} frame={frame} on={k.braking && !k.inside} />
      {k.dash && <Dash x={k.front - 0.2} frame={frame} alarm={k.braking} />}
      {k.driver && <Person hero={{topi: 'masinis', ...hero}} pose={SEATED.has(heroPose ?? '') ? heroPose : 'duduk'} expr={heroExpr ?? (k.braking ? 'kaget' : 'fokus')} frame={frame}
        position={[k.front - 2.25, 1.7, -0.6]} rotationY={Math.PI / 2} />}
      <PlacedProps props={outside} anchors={ANCHORS} frame={frame} />
      {fx && fx({frame, at: [k.front - 6, 3, 0]})}
      {(rain || snow) && <Weather kind={snow ? 'salju' : 'hujan'} x={k.cam[0]} frame={frame} />}
    </>
  );
};

export const rel: World = {shots, View, sticky: ['rel']};
