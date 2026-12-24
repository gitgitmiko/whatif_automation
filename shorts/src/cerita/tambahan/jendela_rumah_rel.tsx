import {Box, V3, rand} from '../../kit3d/core';
import {Warga} from '../../kit3d/tokoh/warga';
import {PROPS} from '../../kit3d/props';
import {PENUMPANG, ShotIn, ShotOut} from '../shots';

// A row of small houses east of track 1 just north of the station (x 15-21, their back yards and a low fence at x 10.5
// facing the line), and the character inside the middle one: from behind his right shoulder at the barred wooden
// window in the back wall, drizzle beading on the glass, track 1 some 15 m off beyond the fence. He turns his head a
// little towards us (expr). kereta: a locomotive, headlight on, rolls up the line towards the window, braking.

export const RX = 15;        // the houses' back (west) wall
export const RZ = 311.3;     // the character's house: its centre, and the window's
export const HOUSES = [275, 284, 293, 302, RZ, 320.3, 329.3];
const WIN = {y1: 1.1, y2: 2.55, w: 1.9};  // the window: sill, head, width (centred on RZ)
const DIND = ['#e9dcc3', '#d9e4d0', '#f0e0c8', '#cfdbe6', '#ead7d7', '#f3e3a8', '#dfe6d2'];

// one small house: plinth, walls, a gable roof with its ridge along z, a back door and window; dalam = hollow, with a
// room inside and a real window opening (the character's)
const Rumah: React.FC<{z: number; c: string; dalam?: boolean; i: number}> = ({z, c, dalam, i}) => {
  const W = 6, D = 8, H = 3.0, F = 0.3, x0 = RX, xc = RX + W / 2;
  const th = Math.atan2(1.3, W / 2 + 0.4), slab = Math.hypot(W / 2 + 0.4, 1.3);
  const wy = (WIN.y1 + WIN.y2) / 2, wh = WIN.y2 - WIN.y1, ww = WIN.w;
  return (
    <group>
      <Box p={[xc, F / 2, z]} s={[W + 0.3, F, D + 0.3]} c="#9a9286" r={1} />
      {dalam ? (
        <>
          {/* the back wall around the window opening */}
          <Box p={[x0, (F + WIN.y1) / 2, z]} s={[0.15, WIN.y1 - F, D]} c={c} r={0.95} />
          <Box p={[x0, (WIN.y2 + H) / 2, z]} s={[0.15, H - WIN.y2, D]} c={c} r={0.95} />
          {[1, -1].map((k) => <Box key={k} p={[x0, wy, z + k * (ww / 2 + (D / 2 - ww / 2) / 2)]} s={[0.15, wh, D / 2 - ww / 2]} c={c} r={0.95} />)}
          {/* the other walls, the ceiling, a tiled floor; inside painted pale green */}
          <Box p={[x0 + W, (F + H) / 2, z]} s={[0.15, H - F, D]} c={c} r={0.95} />
          {[1, -1].map((k) => <Box key={k} p={[xc, (F + H) / 2, z + k * D / 2]} s={[W, H - F, 0.15]} c={c} r={0.95} />)}
          <Box p={[xc, H + 0.05, z]} s={[W, 0.1, D]} c="#e8e4da" r={0.9} />
          <Box p={[xc, F + 0.005, z]} s={[W - 0.2, 0.01, D - 0.2]} c="#b9a58a" r={0.5} shadow={false} />
          <Box p={[x0 + 0.08, wy, z + ww / 2 + 1.5]} s={[0.01, H - F - 0.1, 2.5]} c="#bcd3b4" r={0.95} shadow={false} />
          <Box p={[x0 + 0.08, wy, z - ww / 2 - 1.5]} s={[0.01, H - F - 0.1, 2.5]} c="#bcd3b4" r={0.95} shadow={false} />
          {/* a curtain pushed to the side, a shelf with a jar on it */}
          <Box p={[x0 + 0.14, (WIN.y2 + F + 0.4) / 2, z + ww / 2 + 0.25]} s={[0.06, WIN.y2 - F - 0.2, 0.45]} c="#b5473a" r={0.95} />
          <Box p={[x0 + 0.2, 1.0, z - ww / 2 - 0.8]} s={[0.3, 0.05, 0.9]} c="#6b4a2c" r={0.8} />
          <mesh position={[x0 + 0.2, 1.12, z - ww / 2 - 0.6]}><cylinderGeometry args={[0.07, 0.07, 0.2, 12]} /><meshStandardMaterial color="#d9a441" roughness={0.6} /></mesh>
        </>
      ) : (
        <>
          <Box p={[xc, (F + H) / 2, z]} s={[W, H - F, D]} c={c} r={0.95} />
          {/* the back window: dark glass in a wooden frame, a few bars */}
          <Box p={[x0 - 0.01, wy, z]} s={[0.04, wh, ww]} c="#2c3a46" m={0.2} r={0.2} />
          {[-0.5, 0, 0.5].map((dz) => <Box key={dz} p={[x0 - 0.05, wy, z + dz]} s={[0.03, wh, 0.03]} c="#26292c" shadow={false} />)}
        </>
      )}
      {/* gable ends, two roof slabs over the ridge, a back door */}
      {[1, -1].map((k) => (
        <mesh key={k} position={[xc, H + 0.433, z + k * (D / 2 - 0.08)]} rotation={[-Math.PI / 2, 0, 0]} scale={[W / 1.732, 0.15, 1.3 / 1.5]}>
          <cylinderGeometry args={[1, 1, 1, 3]} /><meshStandardMaterial color={c} roughness={0.95} />
        </mesh>
      ))}
      {[1, -1].map((k) => (
        <Box key={k} p={[xc - k * (W / 4 + 0.2), H + 0.68, z]} s={[slab, 0.12, D + 0.7]} rot={[0, 0, k * th]} c={i % 2 ? '#a04a2c' : '#8a5a3c'} r={0.85} />
      ))}
      <Box p={[x0 - 0.02, F + 1.0, z - 2.6]} s={[0.05, 2.0, 0.9]} c="#5b3a24" r={0.8} />
      <Box p={[x0 - 0.3, F - 0.15, z - 2.6]} s={[0.6, 0.3, 1.2]} c="#8f877b" r={1} />
      {/* the window's wooden frame and iron bars (the character's: drawn in detail below) */}
      {!dalam && <Box p={[x0 - 0.03, WIN.y1 - 0.05, z]} s={[0.1, 0.08, ww + 0.2]} c="#6b4a2c" />}
    </group>
  );
};

// the character's window: a wooden frame and middle post, the glass, iron bars outside, raindrops on the pane
// (some running down); t seconds into the line
const Jendela: React.FC<{t: number; hujan: boolean}> = ({t, hujan}) => {
  const {y1, y2, w} = WIN, yc = (y1 + y2) / 2, h = y2 - y1;
  const drops = Array.from({length: hujan ? 46 : 0}, (_, i) => {
    const slide = i % 4 === 0, y = y2 - 0.06 - ((rand(i + 3) * (h - 0.1) + (slide ? t * (0.05 + rand(i) * 0.08) : 0)) % (h - 0.1));
    return {p: [RX - 0.035, y, RZ + (rand(i + 7) - 0.5) * (w - 0.12)] as V3, r: 0.006 + rand(i + 11) * 0.01};
  });
  return (
    <group>
      {/* frame */}
      {[y1, y2].map((y) => <Box key={y} p={[RX, y, RZ]} s={[0.2, 0.09, w + 0.1]} c="#7a5232" r={0.75} />)}
      {[1, -1].map((k) => <Box key={k} p={[RX, yc, RZ + k * (w / 2 + 0.02)]} s={[0.2, h, 0.09]} c="#7a5232" r={0.75} />)}
      <Box p={[RX, yc, RZ]} s={[0.16, h, 0.06]} c="#7a5232" r={0.75} />
      <Box p={[RX + 0.12, y1 - 0.02, RZ]} s={[0.22, 0.05, w + 0.3]} c="#6b4a2c" r={0.7} />
      {/* glass */}
      <mesh position={[RX - 0.02, yc, RZ]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[w, h]} /><meshStandardMaterial color="#d8e6f0" transparent opacity={0.1} roughness={0.05} depthWrite={false} />
      </mesh>
      {/* bars outside the glass */}
      {[-0.72, -0.4, 0.4, 0.72].map((dz) => (
        <mesh key={dz} position={[RX - 0.09, yc, RZ + dz]}><cylinderGeometry args={[0.009, 0.009, h, 6]} /><meshStandardMaterial color="#1d1f22" metalness={0.5} roughness={0.5} /></mesh>
      ))}
      <Box p={[RX - 0.09, yc + 0.1, RZ]} s={[0.012, 0.02, w]} c="#1d1f22" m={0.5} r={0.5} shadow={false} />
      {drops.map((d, i) => (
        <mesh key={i} position={d.p} scale={[0.25, 1.25, 1]}><sphereGeometry args={[d.r, 8, 6]} />
          <meshStandardMaterial color="#eef5ff" transparent opacity={0.55} roughness={0.05} emissive="#9fb2c4" emissiveIntensity={0.25} /></mesh>
      ))}
    </group>
  );
};

// the back yards: bare earth, a low wooden fence along x = 10.5, a washing line, a bucket and a plant pot
export const DeretRumah: React.FC<{dalam?: boolean}> = ({dalam}) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[12.75, 0.015, 302]} receiveShadow><planeGeometry args={[4.6, 66]} /><meshStandardMaterial color="#6e6448" roughness={1} /></mesh>
    {HOUSES.map((z, i) => <Rumah key={z} z={z} i={i} c={DIND[i % DIND.length]} dalam={dalam && z === RZ} />)}
    {Array.from({length: 45}, (_, k) => 269 + k * 1.5).map((z) => <Box key={z} p={[10.5, 0.45, z]} s={[0.08, 0.9, 0.08]} c="#7d6a55" r={0.9} />)}
    {[0.35, 0.75].map((y) => <Box key={y} p={[10.5, y, 302]} s={[0.05, 0.07, 66]} c="#8a7660" r={0.9} />)}
    {/* the washing line in the character's yard, two cloths hanging */}
    {[RZ - 3, RZ + 2.4].map((z) => <Box key={z} p={[12.3, 0.9, z]} s={[0.05, 1.8, 0.05]} c="#6b6b6b" />)}
    <Box p={[12.3, 1.75, RZ - 0.3]} s={[0.015, 0.015, 5.4]} c="#cfcfcf" shadow={false} />
    <Box p={[12.3, 1.45, RZ - 1.6]} s={[0.02, 0.6, 0.7]} c="#3f7fbf" r={0.95} />
    <Box p={[12.3, 1.5, RZ + 0.9]} s={[0.02, 0.5, 0.55]} c="#e0c04a" r={0.95} />
    <group position={[14.2, 0.02, RZ + 3.2]}><PROPS.ember frame={0} /></group>
    <mesh position={[14.3, 0.2, RZ - 3.4]}><cylinderGeometry args={[0.18, 0.13, 0.4, 10]} /><meshStandardMaterial color="#a0522d" roughness={0.9} /></mesh>
    <mesh position={[14.3, 0.62, RZ - 3.4]}><icosahedronGeometry args={[0.35, 1]} /><meshStandardMaterial color="#3d6b2e" roughness={0.95} flatShading /></mesh>
  </group>
);

export const jendela_rumah_rel = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, hero = s.tokoh[o.tokoh] ?? PENUMPANG[1];
  // he stands at the south half of the window; the camera is behind his right shoulder and sees up the line (north-west)
  const P: V3 = [15.62, 0.3, RZ - 0.42];
  // his body faces the window and a little south; mirrored, so his head (menoleh) turns to his right, towards us,
  // a touch further as the line goes on
  const body = -2.05 - 0.12 * u;
  const f = -341 + 11 * tl - 1.3 * tl * tl;  // the locomotive's front (path1 s): braking, rolling towards the window
  const kereta = !!o.kereta;
  return {
    // at his eye level, looking a little down: his face and the line beyond the window high in the frame (over the
    // captions), the window to the right of him
    cam: [17.8 - 0.3 * u, 1.88 - 0.03 * u, RZ - 2.8 + 0.22 * u], at: [15.1, 1.12, RZ + 0.45], fov: 46,
    ...(kereta ? {kereta: [{jalur: 1 as const, front: f}], lampu: [0, 2.6, -f - 0.3] as V3} : {}),
    benda: (
      <group>
        <DeretRumah dalam />
        <Jendela t={tl} hujan />
        <group position={P} scale={[-1, 1, 1]}>
          <Warga hero={hero} pose="menoleh" expr={o.expr ?? 'biasa'} frame={Math.round(tl * 30)} rotationY={-body} scale={0.95} />
        </group>
        {/* a dim lamp in the room, and the grey daylight from the window on his face */}
        <pointLight position={[16.6, 2.75, RZ - 1.2]} intensity={5} distance={7} color="#ffe2b8" />
        <pointLight position={[16.2, 1.9, RZ - 1.3]} intensity={3.5} distance={3} color="#e8f0ff" />
        {kereta && (
          // the headlight's beam down the line ahead of the locomotive
          <mesh position={[0, 1.8, -f - 9.3]} rotation={[Math.PI / 2, 0, 0]}>
            <coneGeometry args={[2.4, 18, 20, 1, true]} /><meshBasicMaterial color="#fff2c8" transparent opacity={0.08} depthWrite={false} side={2} />
          </mesh>
        )}
      </group>
    ),
  };
};
