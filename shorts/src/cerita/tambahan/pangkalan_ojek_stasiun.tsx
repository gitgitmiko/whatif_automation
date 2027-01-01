import {useMemo} from 'react';
import * as THREE from 'three';
import {Box, Many, V3, rand} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {KeretaIndonesia, panjangKereta} from '../../kit3d/kereta/armada';
import {Palma, Path, Rumah, TOP, Trees, makeTextures, sawahTex} from '../../mekanisme/dunia';
import {Sinyal} from '../../mekanisme/duniaKereta';
import {PENUMPANG, ShotIn, ShotOut} from '../shots';
import {Kendaraan} from '../../kit3d/kendaraan';
import {TopiLepas} from '../../kit3d/tokoh/wajah';
import {Orang, cl, mix, mixV} from './gang_cor';

// A small country station on a SINGLE line, built as its own stage out over the sea west of the shared world (the
// double-track world has no single line): a sky dome and a ground disc hide everything else. Local frame (W() moves
// it into the world): the main line runs north-south at x = XU; only at the station a siding (x = XS = 0) splits off
// it (turnouts z +-70..110) beside the platform (x 1.6-10, top y PY, z PZ1-PZ2); an old white-and-green station
// building east of the platform, a road beyond it (x ~26) and across the road the ojek stand under a ketapang tree.
// Rice fields all round. The local train (CC201 + 3 K3) waits on the siding (front at F_STOP), the long train (CC206
// + K1) runs through on the main line from the north. Exported for the other shots of the same story.

export const OX = -580, OZ = 60;
export const W = (p: V3): V3 => [p[0] + OX, p[1], p[2] + OZ];
export const XU = -4.6, XS = 0, PY = 1.0, PZ1 = -42, PZ2 = 38;
export const F_STOP = 44;                 // the local train's front when it waits
export const FX = 2.5, FZ1 = 38.4, FZ2 = 70;  // the green iron fence beside the siding, north of the platform
export const RAIL = TOP + 0.146;
export const MOTOR_X = [31.4, 33, 34.6], MOTOR_Z = 16;  // the three bikes of the stand, pointing north
export const SEAT_Y = 0.45;               // a sitting person's origin on a bike seat
export const DARTO_SEAT: V3 = [MOTOR_X[1], SEAT_Y, MOTOR_Z - 0.3];
export const KETAPANG: V3 = [38, 0, 18.5];
export const PAPAN_OJEK: V3 = [30.9, 0, 12.6], PAPAN_OJEK_RY = 0.89;
export {cl, mix, mixV};
export const sm = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };

// the siding's x along z: on the main line outside the turnouts, beside the platform between them
export const sidingX = (z: number) => XU + (XS - XU) * sm((z + 110) / 40) * sm((110 - z) / 40);
// paths in world coordinates: the local train northwards along the siding route, the long train southwards on the main
export const pathLokal: Path = (s) => {
  const dx = (sidingX(s + 0.5) - sidingX(s - 0.5));
  return {x: sidingX(s) + OX, z: s + OZ, yaw: Math.atan2(dx, -1)};
};
export const pathCepat: Path = (s) => ({x: XU + OX, z: -s + OZ, yaw: 0});
export const N_LOKAL = 3, N_CEPAT = 6;
export const LEN_LOKAL = panjangKereta('lokal', N_LOKAL), LEN_CEPAT = panjangKereta('argo', N_CEPAT);
const L_LOKO = panjangKereta('lokal', 0), L_K3 = panjangKereta('lokal', 1) - L_LOKO - 0.7;
// the centre z of local car i (0 = the first coach) when the front is at f
export const carZ = (f: number, i: number) => f - L_LOKO - 0.7 - L_K3 / 2 - i * (L_K3 + 0.7);
// the cab side window on the platform side (+x) of the CC201 at front f
export const cabZ = (f: number) => f - 2.67;

// the story's people
const named = (s: ShotIn, re: RegExp, fallback: number): Hero3D => {
  const k = Object.keys(s.tokoh).find((n) => re.test(n));
  return (k && s.tokoh[k]) || Object.values(s.tokoh)[fallback] || PENUMPANG[fallback];
};
export const darto = (s: ShotIn): Hero3D => ({...named(s, /darto/i, 0), topi: 'none'});
export const yoga = (s: ShotIn): Hero3D => ({topi: 'helm', ...named(s, /yoga/i, 1)});
export const MASINIS: Hero3D = {seragam: '#24365e', celana: '#1d2538', kulit: '#b07a52', rambut: '#151515', topi: 'masinis'};
export const exprOf = (s: ShotIn, d: string) => s.opsi.expr ?? d;

// ------------------------------------------------------------------ small pieces
// Pak Darto's brown cap off his head (the origin at its opening)
export const Pet = TopiLepas;
export const Darto: React.FC<{s: ShotIn; pose: string; expr: string; p: V3; ry: number; tl: number; topi?: boolean; tilt?: number; children?: React.ReactNode}> =
  ({s, pose, expr, p, ry, tl, topi = true, tilt = 0, children}) => {
    return (
      <Orang hero={{...darto(s), topi: topi ? 'pet' : 'none'}} pose={pose} expr={expr} p={p} ry={ry} tl={tl} tilt={tilt}>
        {children}
      </Orang>
    );
  };

// the sky over the stage: a dome (hides the rest of the world) warm towards the low sun in the west-south-west
const SUN = new THREE.Vector3(-0.86, 0.12, -0.5).normalize();
export const Langit: React.FC<{senja?: boolean}> = ({senja}) => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(370, 40, 20), pos = g.attributes.position, col: number[] = [];
    const top = new THREE.Color(senja ? '#2c3d70' : '#5f92cc'), mid = new THREE.Color(senja ? '#c0708a' : '#a9c4dc');
    const hor = new THREE.Color(senja ? '#f08a4a' : '#f6cf9c'), glow = new THREE.Color(senja ? '#ffb35a' : '#fff0c8');
    const c = new THREE.Color(), v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
      const e = Math.max(v.y, 0);
      c.copy(hor).lerp(mid, Math.min(e / 0.25, 1));
      if (e > 0.25) c.lerp(top, Math.min((e - 0.25) / 0.6, 1));
      const near = Math.max(v.dot(SUN), 0);
      c.lerp(glow, Math.pow(near, senja ? 5 : 8) * 0.85);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, [senja]);
  const sun = SUN.clone().multiplyScalar(360);
  return (
    <group position={W([0, 0, 0])}>
      <mesh geometry={geo}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} /></mesh>
      <mesh position={[sun.x, senja ? 8 : sun.y, sun.z]}>
        <sphereGeometry args={[senja ? 14 : 9, 20, 12]} /><meshBasicMaterial color={senja ? '#ffc070' : '#fff6dc'} fog={false} toneMapped={false} />
      </mesh>
      {/* low warm light from the sun's side, and a little warm fill */}
      <directionalLight position={[-86, 18, -50]} intensity={senja ? 0.9 : 1.6} color={senja ? '#ff9a50' : '#ffbf78'} />
      <hemisphereLight args={[senja ? '#ff9b6a' : '#ffd9a8', '#5a4a30', senja ? 0.25 : 0.35]} />
    </group>
  );
};
// a coloured film over the whole picture (a sphere round the camera drawn last): golden afternoon, or dusk
export const Wash: React.FC<{cam: V3; c: string; o: number}> = ({cam, c, o}) => (
  <mesh position={cam} renderOrder={990}>
    <sphereGeometry args={[0.4, 12, 8]} />
    <meshBasicMaterial color={c} transparent opacity={o} side={THREE.BackSide} depthTest={false} depthWrite={false} fog={false} toneMapped={false} />
  </mesh>
);

// a text board texture
const papanTex = (lines: {t: string; px: number; y: number; c?: string}[], w: number, h: number, bg: string, fg: string, border?: string) => {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const g = cv.getContext('2d')!;
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  if (border) { g.strokeStyle = border; g.lineWidth = h * 0.07; g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h - h * 0.1); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const l of lines) { g.fillStyle = l.c ?? fg; g.font = `bold ${l.px}px sans-serif`; g.fillText(l.t, w / 2, l.y); }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
// a board on two posts; front faces +z of its group, both sides painted
export const Papan: React.FC<{tex: THREE.Texture; w: number; h: number; y: number; tiang?: string; tebal?: number}> = ({tex, w, h, y, tiang = '#2f6b4a', tebal = 0.08}) => (
  <group>
    {[-w / 2 + 0.15, w / 2 - 0.15].map((x) => <Box key={x} p={[x, y / 2 + h / 4, 0]} s={[0.12, y + h / 2, 0.12]} c={tiang} />)}
    <Box p={[0, y, 0]} s={[w + 0.1, h + 0.1, tebal]} c={tiang} />
    {[1, -1].map((k) => (
      <mesh key={k} position={[0, y, k * (tebal / 2 + 0.003)]} rotation={[0, k > 0 ? 0 : Math.PI, 0]}>
        <planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} roughness={0.6} />
      </mesh>
    ))}
  </group>
);

// a round platform clock, two faces (along +-z); menit = minutes past 16.00
export const Jam: React.FC<{menit: number; r?: number}> = ({menit, r = 0.42}) => {
  const jam = 4 + menit / 60;
  return (
    <group>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[r + 0.05, r + 0.05, 0.14, 32]} /><meshStandardMaterial color="#1f4a35" metalness={0.4} roughness={0.4} /></mesh>
      {[1, -1].map((k) => (
        <group key={k} position={[0, 0, k * 0.075]} rotation={[0, k > 0 ? 0 : Math.PI, 0]}>
          <mesh><circleGeometry args={[r, 32]} /><meshStandardMaterial color="#fbf8ef" roughness={0.4} emissive="#fff6e0" emissiveIntensity={0.15} /></mesh>
          {Array.from({length: 12}, (_, i) => (
            <mesh key={i} position={[Math.sin(i * Math.PI / 6) * r * 0.82, Math.cos(i * Math.PI / 6) * r * 0.82, 0.003]} rotation={[0, 0, -i * Math.PI / 6]}>
              <planeGeometry args={[i % 3 ? 0.025 : 0.05, i % 3 ? 0.07 : 0.11]} /><meshBasicMaterial color="#111" />
            </mesh>
          ))}
          <group position={[0, 0, 0.008]} rotation={[0, 0, -jam * Math.PI / 6]}><mesh position={[0, r * 0.25, 0]}><planeGeometry args={[0.05, r * 0.6]} /><meshBasicMaterial color="#111" /></mesh></group>
          <group position={[0, 0, 0.012]} rotation={[0, 0, -menit * Math.PI / 30]}><mesh position={[0, r * 0.36, 0]}><planeGeometry args={[0.032, r * 0.86]} /><meshBasicMaterial color="#111" /></mesh></group>
          <group position={[0, 0, 0.016]} rotation={[0, 0, -menit * Math.PI * 2]}><mesh position={[0, r * 0.32, 0]}><planeGeometry args={[0.012, r * 0.8]} /><meshBasicMaterial color="#c0392b" /></mesh></group>
          <mesh position={[0, 0, 0.02]}><circleGeometry args={[0.03, 12]} /><meshBasicMaterial color="#111" /></mesh>
        </group>
      ))}
    </group>
  );
};

// the ketapang: a straight trunk and flat tiers of leaves, the tree of station yards
export const Ketapang: React.FC<{tl: number}> = ({tl}) => (
  <group>
    <mesh position={[0, 3.4, 0]} castShadow><cylinderGeometry args={[0.22, 0.34, 6.8, 10]} /><meshStandardMaterial color="#5a4632" roughness={1} /></mesh>
    {[[4.2, 5.6, 0], [5.4, 4.6, 0.6], [6.6, 3.6, 1.2], [7.7, 2.2, 1.9]].map(([y, r, a], i) => (
      <group key={i} position={[0, y, 0]} rotation={[0, a + Math.sin(tl * 0.8 + i) * 0.02, 0]}>
        {Array.from({length: 7}, (_, k) => (
          <mesh key={k} position={[Math.cos(k * 0.9) * r * 0.55, 0.15 * Math.sin(k * 2.1), Math.sin(k * 0.9) * r * 0.55]} scale={[r * 0.55, 0.42, r * 0.5]} castShadow>
            <icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color={['#3d6b2a', '#4f7d30', '#33591f'][(k + i) % 3]} roughness={0.9} flatShading />
          </mesh>
        ))}
        {i === 0 && [0.7, 2.3, 4.1].map((k) => <mesh key={k} position={[Math.cos(k) * 3.2, -0.2, Math.sin(k) * 3.2]} scale={[0.5, 0.3, 0.5]}><icosahedronGeometry args={[1, 0]} /><meshStandardMaterial color="#b5492a" flatShading /></mesh>)}
      </group>
    ))}
    {[0, 1.3, 2.6, 3.9, 5.2].map((a) => <mesh key={a} position={[Math.cos(a) * 1.2, 4.1, Math.sin(a) * 1.2]} rotation={[0, -a, 0.9]}><cylinderGeometry args={[0.06, 0.09, 2.6, 6]} /><meshStandardMaterial color="#5a4632" /></mesh>)}
  </group>
);

// a parked bike of the stand (front towards +x of its group)
export const Motor: React.FC<{c?: string; standar?: boolean}> = ({c, standar}) => <Kendaraan jenis={c === '#1d1d1d' ? 'motor_bebek' : 'motor_matic'} c={c} standar={standar} />;
export const MOTOR_C = ['#c0392b', '#1d1d1d', '#2e6fd6'];

// ------------------------------------------------------------------ trains
// the local train on the siding route; pintu = how far its platform-side doors are open (0-1)
export const Lokal: React.FC<{front: number; frame: number; pintu?: number; lit?: boolean}> = ({front, frame, pintu = 0, lit}) => (
  <group>
    <KeretaIndonesia jenis="lokal" n={N_LOKAL} path={pathLokal} front={front} frame={frame} lit={lit} />
    {pintu > 0 && Array.from({length: N_LOKAL}, (_, i) => [-9.3, 9.3].map((d) => {
      const z = carZ(front, i) + d, y = RAIL + 1.12 + 1.05;
      return (
        <group key={`${i}${d}`}>
          <Box p={W([XS + 1.505, y, z])} s={[0.02, 2.06, 0.82]} c="#0b0d10" shadow={false} />
          <Box p={W([XS + 1.53, y, z + Math.sign(d) * 0.86 * pintu])} s={[0.04, 2.1, 0.84]} c="#d9dcdc" r={0.5} />
          <Box p={W([XS + 1.555, y + 0.35, z + Math.sign(d) * 0.86 * pintu])} s={[0.01, 0.9, 0.38]} c="#18222d" shadow={false} />
        </group>
      );
    }))}
  </group>
);
export const Cepat: React.FC<{front: number; frame: number; lit?: boolean}> = ({front, frame, lit}) =>
  <KeretaIndonesia jenis="argo" n={N_CEPAT} path={pathCepat} front={front} frame={frame} lit={lit} />;

// ------------------------------------------------------------------ the stage
type Sig = 0 | 1 | 2;
export type StasiunOpts = {tl: number; senja?: boolean; sinyalUtama?: Sig; sinyalSamping?: Sig; jam?: number; lampu?: number; motor?: boolean; dinaiki?: number};  // dinaiki: which bike of the stand has a rider in the saddle
export const SIG_UTAMA: V3 = [XU - 2.6, 0, 150];    // the main line's entry signal for southbound trains (faces north)
export const SIG_SAMPING: V3 = [2.05, 0, 74];  // the siding's exit signal, east of it past the fence's end (faces south)
export const JAM_P: V3 = [5.6, 3.75, 2];

const Statis: React.FC<{senja?: boolean}> = ({senja}) => {
  const T = useMemo(() => {
    const m = makeTextures();
    m.grass.repeat.set(30, 30);
    const sw = sawahTex();
    return {...m, sawah: sw,
      nama: papanTex([{t: 'SUKAMAJU', px: 150, y: 120}, {t: '+ 48 m', px: 58, y: 222}], 1024, 280, '#ffffff', '#1f3f6b', '#1f3f6b'),
      fasad: papanTex([{t: 'STASIUN SUKAMAJU', px: 104, y: 100}], 1024, 200, '#f6f3ea', '#1f4a35'),
      ojek: papanTex([{t: 'PANGKALAN', px: 84, y: 98}, {t: 'OJEK', px: 150, y: 222}], 640, 300, '#e9c46a', '#3a2412', '#5a3a1e')};
  }, []);
  const L = useMemo(() => {
    const r = (i: number) => rand(i * 31 + 777);
    const sawah: {p: V3; s: V3}[] = [];
    for (let xi = -12; xi < 12; xi++) for (let zi = -15; zi < 15; zi++) {
      const x = xi * 27 + 13.5, z = zi * 25 + 12.5;
      if (Math.abs(x - XU) < 18) continue;
      if (x > -20 && x < 95 && z > -70 && z < 95) continue;
      if (Math.abs(x - 26) < 18) continue;
      if (Math.hypot(x, z) > 360) continue;
      sawah.push({p: [x, 0.025, z], s: [25.6, 1, 23.6]});
    }
    const trees: {p: V3; s: V3}[] = [];
    for (let i = 0; i < 190; i++) {
      const a = r(i) * Math.PI * 2, d = 250 + r(i + 400) * 95, h = 5 + r(i + 800) * 5;
      trees.push({p: [Math.cos(a) * d, h, Math.sin(a) * d], s: [3.5 + r(i + 900) * 2.5, 3 + r(i + 950), 3.5 + r(i + 990) * 2.5]});
    }
    // the village behind the stand and round the station
    for (let i = 0; i < 46; i++) {
      const x = 40 + r(i + 1200) * 50, z = -60 + r(i + 1300) * 150, h = 5 + r(i + 1400) * 4;
      if (Math.abs(z - 18) < 9 && x < 48) continue;
      trees.push({p: [x, h, z], s: [3 + r(i + 1500) * 2, 2.6 + r(i), 3 + r(i + 1600) * 2]});
    }
    for (let i = 0; i < 14; i++) trees.push({p: [-14 - r(i + 1700) * 6, 6, -80 + i * 13], s: [3, 2.6, 3]});
    const rumah = Array.from({length: 12}, (_, i) => ({p: [44 + (i % 3) * 9 + r(i + 2000) * 2, 0, -40 + Math.floor(i / 3) * 24 + r(i + 2100) * 4] as V3, ry: -Math.PI / 2 + (r(i + 2200) - 0.5) * 0.3,
      c: ['#e9dcc3', '#d9e4d0', '#f0e0c8', '#cfdbe6', '#f3e3a8'][i % 5]})).filter((h) => !(Math.abs(h.p[2] - 18) < 10));
    const palms = Array.from({length: 26}, (_, i) => ({p: [(i % 2 ? 1 : -1) * (30 + r(i + 2400) * 150), 0, -330 + i * 26] as V3, s: 1 + r(i + 2500) * 0.5}));
    const tidurU = Array.from({length: 1140}, (_, i) => ({p: [XU, TOP - 0.08, -370 + i * 0.65] as V3, s: [2.6, 1, 1] as V3}));
    const tidurS = Array.from({length: 330}, (_, i) => -107 + i * 0.65).filter((z) => sidingX(z) - XU > 2.2).map((z) => ({p: [sidingX(z), TOP - 0.08, z] as V3, s: [2.6, 1, 1] as V3,
      ry: -Math.atan2(sidingX(z + 0.5) - sidingX(z - 0.5), 1)}));
    // the siding's rails: short straight pieces along its curve
    const seg: {a: [number, number]; b: [number, number]}[] = [];
    for (const o of [-0.75, 0.75]) for (let z = -110; z < 110; z += 2) seg.push({a: [sidingX(z) + o, z], b: [sidingX(z + 2) + o, z + 2]});
    const kerikil = Array.from({length: 150}, (_, i) => ({p: [XU + (r(i + 3000) - 0.5) * 3.4, 0.31, -90 + r(i + 3100) * 220] as V3}));
    return {sawah, trees, rumah, palms, tidurU, tidurS, seg, kerikil};
  }, []);
  const rel = (x1: number, z1: number, x2: number, z2: number, k: string | number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    return (
      <group key={k} position={[(x1 + x2) / 2, TOP, (z1 + z2) / 2]} rotation={[0, Math.atan2(x2 - x1, z2 - z1), 0]}>
        <mesh castShadow receiveShadow position={[0, 0.012, 0]}><boxGeometry args={[0.15, 0.024, len + 0.02]} /><meshStandardMaterial color="#5b544c" metalness={0.5} roughness={0.6} /></mesh>
        <mesh castShadow position={[0, 0.075, 0]}><boxGeometry args={[0.035, 0.11, len + 0.02]} /><meshStandardMaterial color="#5b544c" metalness={0.5} roughness={0.6} /></mesh>
        <mesh position={[0, 0.135, 0]}><boxGeometry args={[0.07, 0.022, len + 0.02]} /><meshStandardMaterial color="#cfd2d4" metalness={0.9} roughness={0.25} /></mesh>
      </group>
    );
  };
  const GREEN = '#2f6b4a', WHITE = '#f4f1e6';
  return (
    <group position={W([0, 0, 0])}>
      {/* ground, fields, trees, village */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow><circleGeometry args={[372, 64]} /><meshStandardMaterial map={T.grass} color="#a9b98a" roughness={1} /></mesh>
      <Many at={L.sawah}><boxGeometry args={[1, 0.02, 1]} /><meshStandardMaterial map={T.sawah} color="#c8dca2" roughness={0.55} metalness={0.05} /></Many>
      <Trees layout={L.trees} />
      {L.rumah.map((h, i) => <group key={i} position={h.p}><Rumah ry={h.ry} c={h.c} /></group>)}
      {L.palms.map((p, i) => <group key={i} position={p.p}><Palma s={p.s} /></group>)}

      {/* the single line and the siding */}
      <Box p={[XU, 0.12, 0]} s={[4.2, 0.24, 740]} c="#6c665e" r={1} shadow={false} />
      {L.seg.filter((_, i) => i % 2 === 0).map((g, i) => {
        const x = (g.a[0] + g.b[0]) / 2 - 0.75, z = (g.a[1] + g.b[1]) / 2;
        return sidingX(z) - XU > 0.3 ? <Box key={i} p={[x, 0.11, z]} s={[4.0, 0.22, 4.1]} rot={[0, Math.atan2(sidingX(z + 1) - sidingX(z - 1), 2), 0]} c="#6c665e" r={1} shadow={false} /> : null;
      })}
      <Many at={L.tidurU} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={T.wood} color="#9a9a94" roughness={0.9} /></Many>
      <Many at={L.tidurS} shadow><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial map={T.wood} color="#9a9a94" roughness={0.9} /></Many>
      {rel(XU - 0.75, -372, XU - 0.75, 372, 'u1')}
      {rel(XU + 0.75, -372, XU + 0.75, 372, 'u2')}
      {L.seg.map((g, i) => (sidingX(g.a[1]) - XU > 0.05 || sidingX(g.b[1]) - XU > 0.05) && rel(g.a[0], g.a[1], g.b[0], g.b[1], i))}

      {/* platform */}
      <Box p={[5.8, PY / 2, (PZ1 + PZ2) / 2]} s={[8.4, PY, PZ2 - PZ1]} c="#c9c3b6" r={0.95} />
      <Box p={[1.85, PY + 0.004, (PZ1 + PZ2) / 2]} s={[0.3, 0.01, PZ2 - PZ1]} c="#f2c214" shadow={false} />
      {[-30, -18, 18, 30].map((z) => (
        <group key={z}>
          <Box p={[8.0, PY + 2.2, z]} s={[0.12, 4.4, 0.12]} c={GREEN} />
          <Box p={[7.6, PY + 4.35, z]} s={[0.9, 0.08, 0.08]} c={GREEN} />
          <mesh position={[7.2, PY + 4.15, z]}><sphereGeometry args={[0.17, 12, 8]} />
            <meshStandardMaterial color={senja ? '#fff2c8' : '#eeeeea'} emissive="#ffd27a" emissiveIntensity={senja ? 3 : 0} toneMapped={!senja} /></mesh>
        </group>
      ))}
      {[[7.6, -8], [7.6, 8], [7.0, 24], [7.0, 32]].map(([x, z], i) => (
        <group key={i} position={[x, PY, z]}>
          <Box p={[0, 0.45, 0]} s={[0.45, 0.06, 1.8]} c="#8a5a2b" />
          <Box p={[0.2, 0.75, 0]} s={[0.06, 0.4, 1.8]} c="#8a5a2b" />
          {[-0.75, 0.75].map((z2) => <Box key={z2} p={[0, 0.22, z2]} s={[0.4, 0.44, 0.06]} c="#333" />)}
        </group>
      ))}
      <group position={[6.2, PY, 30]} rotation={[0, 0.35, 0]}><Papan tex={T.nama} w={3.4} h={0.93} y={2.5} /></group>

      {/* the station building: white walls, green trim, a tiled roof, the canopy over the platform */}
      <group position={[13.5, PY, 0]}>
        <Box p={[0, 1.9, 0]} s={[7, 3.8, 28]} c={WHITE} r={0.85} />
        <Box p={[0, 0.3, 0]} s={[7.08, 0.6, 28.08]} c={GREEN} r={0.7} />
        <Box p={[0, 3.85, 0]} s={[7.3, 0.22, 28.3]} c={GREEN} />
        <mesh position={[0, 4.77, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, 0.4]} castShadow><cylinderGeometry args={[4.6, 4.6, 29.4, 3]} /><meshStandardMaterial color="#9c4a2e" roughness={0.85} flatShading /></mesh>
        {[-11, -6.5, -2, 2.5, 7, 11.5].flatMap((z) => [-1, 1].map((sx) => (
          <group key={`${z}${sx}`} position={[sx * 3.52, 0, z]}>
            <Box p={[0, 2.0, 0]} s={[0.06, 2.3, 1.3]} c={GREEN} r={0.5} />
            <Box p={[sx * 0.01, 2.0, 0]} s={[0.05, 2.0, 1.0]} c={senja ? '#f3d38c' : '#24333d'} e={senja ? '#ffcc70' : undefined} ei={senja ? 0.8 : 0} m={0.3} r={0.2} />
            <Box p={[sx * 0.02, 2.0, 0]} s={[0.04, 2.0, 0.06]} c={GREEN} />
            <Box p={[0, 3.3, 0]} s={[0.08, 0.2, 1.5]} c={GREEN} />
          </group>
        )))}
        {/* the road side: entrance doors, name over them */}
        <Box p={[3.53, 1.5, 0]} s={[0.08, 3.0, 2.4]} c={GREEN} />
        <mesh position={[3.58, 4.45, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[6.2, 1.2]} /><meshStandardMaterial map={T.fasad} /></mesh>
        <Box p={[3.55, 4.45, 0]} s={[0.04, 1.35, 6.4]} c={GREEN} />
        <Box p={[4.6, -0.45, 0]} s={[2.2, 0.3, 6]} c="#bdb6a8" />
        <Box p={[5.4, -0.75, 0]} s={[2.2, 0.3, 7]} c="#bdb6a8" />
      </group>
      {/* the canopy over the platform: green posts, a sloping roof, white fascia */}
      <group position={[0, PY, 0]}>
        {[-15, -9, -3, 3, 9, 15].map((z) => (
          <group key={z}>
            <Box p={[3.6, 1.95, z]} s={[0.16, 3.9, 0.16]} c={GREEN} m={0.3} />
            <Box p={[3.6, 3.75, z + 0.35]} s={[0.08, 0.5, 0.08]} rot={[0.8, 0, 0]} c={GREEN} />
            <Box p={[3.6, 3.75, z - 0.35]} s={[0.08, 0.5, 0.08]} rot={[-0.8, 0, 0]} c={GREEN} />
          </group>
        ))}
        <Box p={[6.6, 4.25, 0]} s={[7.6, 0.12, 32]} rot={[0, 0, -0.1]} c="#7d3a26" r={0.8} />
        <Box p={[2.85, 3.95, 0]} s={[0.1, 0.32, 32]} c={WHITE} />
        <Box p={[2.82, 3.8, 0]} s={[0.12, 0.05, 32]} c={GREEN} />
      </group>
      <Box p={[JAM_P[0], (JAM_P[1] + PY + 4.0) / 2, JAM_P[2]]} s={[0.05, PY + 4.0 - JAM_P[1], 0.05]} c="#222" />
      {/* the forecourt, the road, the pavement and the stand across it */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[20, 0.02, 0]} receiveShadow><planeGeometry args={[5, 34]} /><meshStandardMaterial color="#a8a193" roughness={1} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[26, 0.03, 0]} receiveShadow><planeGeometry args={[7, 740]} /><meshStandardMaterial color="#55585e" roughness={0.95} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[26, 0.04, 0]}><planeGeometry args={[0.15, 740]} /><meshStandardMaterial color="#e8e6dc" /></mesh>
      <Box p={[31.0, 0.08, 0]} s={[3, 0.16, 740]} c="#b3aca0" r={1} shadow={false} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[34.5, 0.05, 18]} receiveShadow><planeGeometry args={[9, 16]} /><meshStandardMaterial color="#9c8a6a" roughness={1} /></mesh>
      <group position={[21.4, 0, 13]} rotation={[0, 0.5, 0]}><Papan tex={T.nama} w={3.0} h={0.82} y={2.3} /></group>
      <group position={PAPAN_OJEK} rotation={[0, PAPAN_OJEK_RY, 0]}><Papan tex={T.ojek} w={2.3} h={1.08} y={2.75} tiang="#6b4a2a" tebal={0.06} /></group>
      {/* the fence beside the siding north of the platform (green iron bars) */}
      <Many at={useMemo(() => Array.from({length: Math.round((FZ2 - FZ1) / 0.16)}, (_, i) => ({p: [FX, 0.75, FZ1 + i * 0.16] as V3})), [])}>
        <boxGeometry args={[0.035, 1.5, 0.035]} /><meshStandardMaterial color="#2f6b4a" metalness={0.4} roughness={0.5} />
      </Many>
      {[0.25, 1.35, 1.5].map((y) => <Box key={y} p={[FX, y, (FZ1 + FZ2) / 2]} s={[0.06, 0.06, FZ2 - FZ1]} c="#2f6b4a" m={0.4} />)}
      {Array.from({length: 9}, (_, i) => <Box key={i} p={[FX, 0.8, FZ1 + i * (FZ2 - FZ1) / 8]} s={[0.1, 1.6, 0.1]} c="#24553a" />)}
      <Many at={useMemo(() => Array.from({length: 45}, (_, i) => ({p: [1.7 + i * 0.18, PY + 0.55, PZ2 - 0.1] as V3})), [])}>
        <boxGeometry args={[0.035, 1.1, 0.035]} /><meshStandardMaterial color="#2f6b4a" metalness={0.4} roughness={0.5} />
      </Many>
      {[0.2, 1.0].map((y) => <Box key={y} p={[5.75, PY + y, PZ2 - 0.1]} s={[8.1, 0.06, 0.06]} c="#2f6b4a" m={0.4} />)}
    </group>
  );
};

// the whole place for a frame: the static set plus what changes (signals, clock, the stand's bikes)
export const Stasiun: React.FC<StasiunOpts> = ({tl, senja, sinyalUtama = 0, sinyalSamping = 0, jam = 0, motor = true, dinaiki}) => (
  <group>
    <Langit senja={senja} />
    <Statis senja={senja} />
    <group position={W([0, 0, 0])}>
      <group position={JAM_P}><Jam menit={jam} /></group>
      <Sinyal x={SIG_UTAMA[0]} z={SIG_UTAMA[2]} face={1} a={sinyalUtama} />
      <Sinyal x={SIG_SAMPING[0]} z={SIG_SAMPING[2]} face={-1} a={sinyalSamping} />
      <group position={KETAPANG}><Ketapang tl={tl} /></group>
      {motor && MOTOR_X.map((x, i) => <group key={x} position={[x, 0.02, MOTOR_Z]} rotation={[0, -Math.PI / 2, 0]}><Motor c={MOTOR_C[i]} standar={i !== dinaiki} /></group>)}
      {senja && [-30, -18, 18, 30].map((z) => <pointLight key={z} position={[6.5, PY + 3.8, z]} intensity={18} distance={14} color="#ffd9a0" />)}
    </group>
  </group>
);

// golden-afternoon film over a frame
export const sore = (cam: V3) => <Wash cam={cam} c="#ff9a3c" o={0.12} />;

// ------------------------------------------------------------------ the shot: the ojek stand across from the station
// beat 1: low from behind Pak Darto's shoulder as he sits sideways on his bike frowning at the station, the local
// train standing far off at the empty platform; 2: pulling back to a wide shot from the pavement: the PANGKALAN OJEK
// board, three bikes in a row, him in the middle, the station building and its name board behind.
export const pangkalan_ojek_stasiun = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  const seat = DARTO_SEAT;
  if (beat === 2) {
    // wide from the pavement north-east of the stand: him in the middle facing us, the board over him, the station behind
    const cam = W(mixV([38.6, 1.7, 20.4], [41.2, 2.0, 22.8], sm(u))), at = W(mixV([27.5, 1.25, 10.8], [26.5, 1.45, 10.0], u));
    return {
      cam, at, fov: 46,
      benda: (
        <group>
          <Stasiun tl={tl} />
          <Lokal front={F_STOP} frame={frame} />
          <group position={W([0, 0, 0])}>
            <Darto s={s} pose="duduk" expr={exprOf(s, 'biasa')} p={seat} ry={0.75} tl={tl} />
          </group>
          {sore(cam)}
        </group>
      ),
    };
  }
  // beat 1: waist-high over his right shoulder towards the station, drifting round so his frowning profile shows
  const ry = Math.atan2(-0.917, 0.397);
  const cam = W(mixV([35.2, 1.2, 14.1], [34.85, 1.32, 14.5], sm(u))), at = W(mixV([2, 2.4, 31], [4, 2.3, 33], u));
  return {
    cam, at, fov: 40,
    benda: (
      <group>
        <Stasiun tl={tl} />
        <Lokal front={F_STOP} frame={frame} />
        <group position={W([0, 0, 0])}>
          <Darto s={s} pose="duduk" expr={exprOf(s, 'fokus')} p={seat} ry={ry + 0.35 * sm(u)} tl={tl} />
        </group>
        {sore(cam)}
      </group>
    ),
  };
};
