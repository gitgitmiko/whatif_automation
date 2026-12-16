import {Box, V3} from '../../kit3d/core';
import {PENUMPANG, Orang, ShotIn, ShotOut} from '../shots';
import {Layangan, Rod} from './layangan_di_kabel';

// A small wooden kite stall on a kampung lane east of the double track (W, ~32 m from track 1), open at the back so
// the overhead line's masts and wires stand behind the seller; kites hang from the front beam and swing in the wind.
// The seller (tokoh, expr) stands behind the counter facing the lane (+x); pembeli (expr_pembeli) stands in front of
// the counter, turned to him. Chest-high camera on the lane, slowly pushing in. Seller senang with a buyer: he holds
// out the biggest kite.

export const W: V3 = [32, 0, -60];
const KAYU = '#8b5a2b', KAYU2 = '#a8743f', GELAP = '#5e3b1c';
const WARNA: [string, string][] = [['#2e86de', '#ffffff'], ['#2fa36b', '#ffd21f'], ['#f08a24', '#1f2f4f'], ['#8e5bd6', '#ffd21f'], ['#e0262b', '#ffffff'], ['#ffd21f', '#e0262b']];
// expressions the face does not have
const EXPR: Record<string, string> = {sedih: 'takut', bingung: 'kaget', kesal: 'marah'};
const ex = (e?: string) => EXPR[e ?? ''] ?? e ?? 'biasa';

// the stall, in local coordinates (front towards +x)
const Warung: React.FC<{t: number; besar: boolean}> = ({t, besar}) => (
  <group>
    <Box p={[0, 0.05, 0]} s={[3.4, 0.1, 3.8]} c="#9a8f7c" r={1} />
    {/* posts, the front beam, a sloping plank roof */}
    {[[1.5, 1.75, 2.6], [1.5, -1.75, 2.6], [-1.5, 1.75, 2.35], [-1.5, -1.75, 2.35]].map(([x, z, h], i) => <Box key={i} p={[x, h / 2, z]} s={[0.13, h, 0.13]} c={GELAP} r={0.9} />)}
    <Box p={[1.5, 2.5, 0]} s={[0.16, 0.16, 3.8]} c={GELAP} r={0.9} />
    <Box p={[0, 2.62, 0]} s={[3.7, 0.08, 4.1]} rot={[0, 0, 0.08]} c="#7a6a58" m={0.3} r={0.6} />
    <Box p={[1.82, 2.5, 0]} s={[0.04, 0.3, 4.1]} c="#c2272d" r={0.7} />
    {/* side walls of planks to shoulder height, a low back rail (so the line shows behind) */}
    {[1.78, -1.78].map((z) => <Box key={z} p={[-0.1, 0.75, z]} s={[2.9, 1.4, 0.06]} c={KAYU2} r={0.9} />)}
    {[0.45, 0.9].map((y) => <Box key={y} p={[-1.5, y, 0]} s={[0.07, 0.08, 3.5]} c={KAYU} r={0.9} />)}
    {/* the counter: a wooden table with a plank front, thread spools and a jar of sweets on it */}
    <Box p={[0.95, 0.92, 0]} s={[0.75, 0.08, 3.2]} c={KAYU2} r={0.8} />
    <Box p={[1.3, 0.46, 0]} s={[0.05, 0.86, 3.2]} c={KAYU} r={0.9} />
    {[-1.1, -0.6, 1.2].map((z, i) => (
      <mesh key={z} position={[0.95, 1.03, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.07, 0.07, 0.14, 12]} /><meshStandardMaterial color={['#f4f1ea', '#e0262b', '#2e86de'][i]} /></mesh>
    ))}
    <mesh position={[0.9, 1.1, 0.75]}><cylinderGeometry args={[0.1, 0.1, 0.28, 12]} /><meshStandardMaterial color="#e8f2f8" transparent opacity={0.5} /></mesh>
    {/* kites for sale pinned on the side walls */}
    {[[0.4, 1.8, 0], [-0.5, 1.75, 1], [0.4, 1.3, 2]].flatMap(([x, y, k]) => [1, -1].map((sd) => (
      <group key={`${x}${sd}`} position={[x, y, sd * 1.72]} rotation={[0, sd > 0 ? Math.PI : 0, 0]} scale={0.55}>
        <Layangan c1={WARNA[(k + (sd > 0 ? 3 : 0)) % 6][0]} c2={WARNA[(k + (sd > 0 ? 3 : 0)) % 6][1]} ekor={false} />
      </group>
    )))}
    {/* kites hanging from the front beam, swinging on their strings (kept off the middle, where the faces are) */}
    {[-1.55, -1.05, 1.05, 1.55].map((z, i) => {
      const a = Math.sin(t * 2.1 + i * 1.7), b = Math.sin(t * 1.4 + i);
      return (
        <group key={z} position={[1.55, 2.42, z]} rotation={[a * 0.12, b * 0.35, a * 0.1]}>
          <Rod a={[0, 0, 0]} b={[0, -0.28, 0]} r={0.006} c="#eeeeee" />
          <group position={[0, -0.62, 0]} rotation={[0, Math.PI / 2, 0]} scale={0.55}><Layangan c1={WARNA[i][0]} c2={WARNA[i][1]} t={t + i} /></group>
        </group>
      );
    })}
    {/* the biggest one, red, on its hook at the back post */}
    {besar && <group position={[-1.42, 1.7, -1.25]} rotation={[0, Math.PI / 2 - 0.3, Math.sin(t * 1.2) * 0.05]} scale={0.95}><Layangan t={t} /></group>}
    {/* three more pinned on the counter's front */}
    {[-1.05, 0, 1.05].map((z, i) => (
      <group key={z} position={[1.35, 0.5, z]} rotation={[0, Math.PI / 2, 0.08 * (i - 1)]} scale={0.5}><Layangan c1={WARNA[i + 2][0]} c2={WARNA[i + 2][1]} ekor={false} /></group>
    ))}
    {/* a stool and a crate behind the counter */}
    <Box p={[-0.9, 0.25, 1.1]} s={[0.4, 0.4, 0.4]} c={KAYU} r={0.9} />
    <Box p={[-1.0, 0.3, -0.4]} s={[0.5, 0.5, 0.6]} c="#c8a06a" r={0.9} />
  </group>
);

export const warung_layangan = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl;
  const seller = s.tokoh[o.tokoh] ?? PENUMPANG[3], buyer = o.pembeli ? s.tokoh[o.pembeli] ?? PENUMPANG[1] : null;
  const eS = ex(o.expr), eB = ex(o.expr_pembeli);
  const kasih = !!buyer && eS === 'senang';   // handing over the biggest kite
  // seller behind the counter; with a buyer he stands a little to the right (screen) and turns to him
  const sp: V3 = buyer ? [W[0] + 0.25, 0.1, W[2] - 0.35] : [W[0] + 0.25, 0.1, W[2]];
  const orang: Orang[] = [{hero: seller, expr: eS, pose: kasih ? 'memegang' : 'berdiri', p: sp, ry: buyer ? Math.PI / 2 - 0.45 : Math.PI / 2}];
  // the buyer at the counter: pointing at the kites when keen, both hands out taking the big one, else just standing
  const bp: V3 = [W[0] + 1.72, 0, W[2] + 0.6];
  const bPose = kasih ? 'memegang' : eB === 'senang' ? 'menunjuk' : 'berdiri';
  if (buyer) orang.push({hero: buyer, expr: eB, pose: bPose, p: bp, ry: 2.2});
  // chest-high on the lane, pushing in; the aim runs on along the same line to the rails (clears the view of houses)
  const zc = buyer ? W[2] + 0.12 : W[2];
  const cam: V3 = [W[0] + (buyer ? 8.6 : 7.8) - 1.3 * u, 1.32, zc - 0.25 + 0.3 * u];
  const look: V3 = [W[0] + 0.6, buyer ? 0.8 : 0.95, zc];
  const k = (cam[0] + 4) / (cam[0] - look[0]);
  const at: V3 = [cam[0] + (look[0] - cam[0]) * k, cam[1] + (look[1] - cam[1]) * k, cam[2] + (look[2] - cam[2]) * k];
  return {cam, at, fov: buyer ? 31 : 28, orang, palang: 0,
    benda: (
      <group>
        {/* the dirt lane in front */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[W[0] + 4.5, 0.03, W[2]]} receiveShadow><planeGeometry args={[5, 80]} /><meshStandardMaterial color="#9b8b68" roughness={1} /></mesh>
        <group position={W}><Warung t={tl} besar={!kasih} /></group>
        {kasih && (
          // the big red kite held out over the counter between them, below their faces
          <group position={[W[0] + 1.42, 0.66, W[2] - 0.15]} rotation={[0, Math.PI / 2 - 0.2, 0.08 + Math.sin(tl * 2) * 0.04]} scale={0.95}><Layangan t={tl} ekor={false} /></group>
        )}
        {/* warm late-afternoon fill on the faces from the lane */}
        <pointLight position={[W[0] + 3.5, 2.2, W[2] + 0.5]} intensity={6} distance={7} color="#ffd9a8" />
      </group>
    ),
  };
};
