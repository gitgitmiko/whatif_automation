import {Box, V3, rand, smooth} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {PENUMPANG, ShotIn, ShotOut} from '../shots';
import {GE, GW, Gang, Orang, TF, TX, WZ, cl, mixV, unitZ} from './gang_cor';

// Bu Sumi's kampung: gang_cor's cracked gang beside track 1 (z 30-72, houses on the east), with a low bamboo fence
// between the gang and the line, an earthen footpath crossing both tracks on old planks at FZ (no gates, no keeper)
// just north of the row, and a walkway south from the gang to the official level crossing at z = 0 (gates, the
// keeper's hut). Bu Sumi lives in the last house of the row (unit 7), the warung (unit 6) is Bu Narti's.
// Exported for the other shots of the same story (jalan_setapak_rel ... antre_memutar_bareng).

export const FZ = 79;                      // the footpath over the tracks (clear of the overhead-line mast at z 75)
export const SZ = unitZ(7);                // Bu Sumi's house (68.1)
export const PINTU: V3 = [TX - 0.25, TF, SZ - 1.0];  // in front of her door
export const PAGAR_X = 3.15;               // the bamboo fence
export const JALUR2 = -4.6;

// the story's people, found by name
const cari = (s: ShotIn, re: RegExp, i: number, alt: Hero3D): Hero3D => {
  const n = Object.keys(s.tokoh).find((k) => re.test(k));
  return (n && s.tokoh[n]) || Object.values(s.tokoh)[i] || alt;
};
export const sumi = (s: ShotIn) => cari(s, /sumi/i, 0, PENUMPANG[3]);
export const rini = (s: ShotIn) => cari(s, /rini/i, 1, PENUMPANG[1]);
export const narti = (s: ShotIn) => cari(s, /narti/i, 2, PENUMPANG[4]);
// the line's expression for the character it names, else the default
export const exOf = (s: ShotIn, re: RegExp, d: string) => (s.opsi.tokoh && re.test(s.opsi.tokoh) ? s.opsi.expr ?? d : d);
// the neighbours (ibu-ibu): bright house dresses
export const IBU: Hero3D[] = [
  {seragam: '#d65a7a', celana: '#7a3b52', kulit: '#b98563', rambut: '#1b1714', topi: 'none'},
  {seragam: '#3f9a6e', celana: '#24563f', kulit: '#a8754f', rambut: '#2a2018', topi: 'none'},
  {seragam: '#e7a531', celana: '#8a5a1a', kulit: '#c9967a', rambut: '#111', topi: 'none'},
  {seragam: '#4a78c8', celana: '#28406e', kulit: '#8d5f3f', rambut: '#3b2a1e', topi: 'none'},
  {seragam: '#d2453a', celana: '#7a2620', kulit: '#d3a487', rambut: '#151515', topi: 'none'},
  {seragam: '#2fa3b0', celana: '#1d5a62', kulit: '#b07a50', rambut: '#222', topi: 'none'},
];

// a point given in a person's own frame (facing +z at ry = 0) in the world
export const toW = (p: V3, ry: number, l: V3): V3 =>
  [p[0] + l[0] * Math.cos(ry) + l[2] * Math.sin(ry), p[1] + l[1], p[2] - l[0] * Math.sin(ry) + l[2] * Math.cos(ry)];
// the heading that faces from a to b
export const hadap = (a: V3, b: V3) => Math.atan2(b[0] - a[0], b[2] - a[2]);

// ------------------------------------------------------------------ props a person carries (children of Orang)
// a long skirt (jarik, daster) over the legs, for standing and walking poses
export const Rok: React.FC<{c: string; motif?: string}> = ({c, motif}) => (
  <group>
    <mesh position={[0, 0.47, 0]} castShadow><cylinderGeometry args={[0.21, 0.27, 0.72, 16, 1, true]} /><meshStandardMaterial color={c} roughness={0.9} side={2} /></mesh>
    {motif && [0.25, 0.45, 0.65].map((y) => (
      <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.262 - (y - 0.11) * 0.08, 0.262 - (y - 0.11) * 0.08, 0.035, 16, 1, true]} /><meshStandardMaterial color={motif} roughness={0.9} side={2} /></mesh>
    ))}
  </group>
);
// the jamu basket on her back in a cloth sling: a woven bakul full of coloured glass bottles
export const BOTOL = ['#f2b51d', '#e4572e', '#7cb518', '#c0392b', '#f5e6c8', '#8e5a2b', '#ffd166', '#2a9d8f'];
export const Bakul: React.FC<{lepas?: boolean}> = ({lepas}) => (
  <group position={lepas ? [0, 0, 0] : [0, 0.92, -0.33]}>
    <mesh position={[0, 0.19, 0]} castShadow><cylinderGeometry args={[0.27, 0.21, 0.38, 16]} /><meshStandardMaterial color="#b98a4a" roughness={1} /></mesh>
    {[0.07, 0.17, 0.27].map((y) => <mesh key={y} position={[0, y, 0]}><torusGeometry args={[0.215 + y * 0.16, 0.012, 4, 20]} /><meshStandardMaterial color="#8a6232" roughness={1} /></mesh>)}
    <mesh position={[0, 0.38, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.27, 0.025, 6, 20]} /><meshStandardMaterial color="#7a5228" roughness={1} /></mesh>
    {BOTOL.map((c, i) => {
      const a = i * 0.79 + 0.3, r = i % 2 ? 0.15 : 0.08;
      return (
        <group key={i} position={[Math.cos(a) * r, 0.36, Math.sin(a) * r]}>
          <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.045, 0.045, 0.24, 10]} /><meshStandardMaterial color={c} roughness={0.15} metalness={0.1} transparent opacity={0.88} /></mesh>
          <mesh position={[0, 0.26, 0]}><cylinderGeometry args={[0.018, 0.03, 0.08, 8]} /><meshStandardMaterial color={c} roughness={0.15} /></mesh>
          <mesh position={[0, 0.31, 0]}><cylinderGeometry args={[0.02, 0.02, 0.03, 8]} /><meshStandardMaterial color="#d8d2c4" /></mesh>
        </group>
      );
    })}
    {/* the batik sling over her right shoulder, knotted at her left hip */}
    {!lepas && (
      <group>
        <Box p={[0, 0.12, 0.06]} s={[0.56, 0.09, 0.4]} c="#9a5a34" r={0.95} />
        <Box p={[0.02, 0.18, 0.45]} s={[0.1, 0.62, 0.04]} rot={[0, 0, -0.75]} c="#8a4a30" r={0.95} />
        <mesh position={[0.2, -0.08, 0.47]}><sphereGeometry args={[0.06, 8, 6]} /><meshStandardMaterial color="#7b3f2a" roughness={0.95} /></mesh>
      </group>
    )}
  </group>
);
// a woven shopping bag (tas anyaman), its handles up
export const Tas: React.FC<{c?: string}> = ({c = '#c99a52'}) => (
  <group>
    <Box p={[0, 0.17, 0]} s={[0.36, 0.3, 0.14]} c={c} r={1} />
    {[0.06, 0.14, 0.22].map((y) => <Box key={y} p={[0, y, 0.072]} s={[0.36, 0.015, 0.005]} c="#8a6232" shadow={false} />)}
    <mesh position={[0, 0.32, 0]}><torusGeometry args={[0.1, 0.012, 4, 12, Math.PI]} /><meshStandardMaterial color="#7a5228" /></mesh>
    <Box p={[0, 0.34, 0]} s={[0.2, 0.06, 0.1]} c="#3f9a4e" r={0.8} />
  </group>
);

// a person drawn by the shot, with a skirt and the jamu basket when asked
export const Wanita: React.FC<{hero: Hero3D; pose: string; expr?: string; p: V3; ry: number; tl: number; rok?: string; motif?: string;
  bakul?: boolean; tilt?: number; children?: React.ReactNode}> = ({hero, pose, expr, p, ry, tl, rok, motif, bakul, tilt, children}) => (
  <Orang hero={hero} pose={pose} expr={expr} p={p} ry={ry} tl={tl} tilt={tilt}>
    {rok && ['berdiri', 'berjalan', 'menunjuk', 'melambai', 'menoleh', 'memegang', 'menghitung', 'menelepon'].includes(pose) && <Rok c={rok} motif={motif} />}
    {bakul && <Bakul />}
    {children}
  </Orang>
);
export const SumiO: React.FC<{s: ShotIn; pose: string; expr: string; p: V3; ry: number; bakul?: boolean; children?: React.ReactNode}> =
  ({s, pose, expr, p, ry, bakul = true, children}) => {
    const h = sumi(s);
    return <Wanita hero={h} pose={pose} expr={expr} p={p} ry={ry} tl={s.tl} rok={h.celana ?? '#6b4a2b'} motif="#3b2615" bakul={bakul}>{children}</Wanita>;
  };

// ------------------------------------------------------------------ the place
const BAMBU = ['#c9a55a', '#b8934a', '#d4b46a'];
const PAGAR: number[] = [];
for (let z = 29.5; z < 112; z += 1.1) if (Math.abs(z - FZ) > 1.0) PAGAR.push(z);
const Pagar: React.FC = () => (
  <group>
    {PAGAR.map((z, i) => (
      <mesh key={z} position={[PAGAR_X, 0.42, z]} castShadow><cylinderGeometry args={[0.04, 0.045, 0.84, 7]} /><meshStandardMaterial color={BAMBU[i % 3]} roughness={0.8} /></mesh>
    ))}
    {/* two rails of split bamboo, a gap where the footpath goes through */}
    {[[29.5, FZ - 1.0], [FZ + 1.0, 111.5]].flatMap(([a, b]) => [0.32, 0.68].map((y) => (
      <mesh key={`${a}${y}`} position={[PAGAR_X + 0.03, y, (a + b) / 2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.025, 0.025, b - a, 6]} />
        <meshStandardMaterial color="#c2a058" roughness={0.8} /></mesh>
    )))}
    {/* crossed slats between the posts */}
    {PAGAR.slice(0, -1).filter((z, i) => PAGAR[i + 1] - z < 1.3).map((z) => (
      <Box key={`x${z}`} p={[PAGAR_X + 0.05, 0.5, z + 0.55]} s={[0.015, 0.03, 1.2]} rot={[(z * 7) % 2 > 1 ? 0.3 : -0.3, 0, 0]} c="#bf9b52" shadow={false} />
    ))}
  </group>
);
// weeds along the footpath and the fence
const RUMPUT = Array.from({length: 120}, (_, i) => {
  const side = i % 2 ? 1 : -1, x = 6.5 - rand(i + 3) * 19;
  return {p: [x, x < 2.9 && x > -7.4 ? 0.12 : 0.03, FZ + side * (0.85 + rand(i + 7) * 2.2)] as V3, h: 0.25 + rand(i + 11) * 0.35, c: ['#5f8a32', '#6f9a3a', '#4f7a2a', '#86a845'][i % 4]};
}).filter((g) => !(g.p[0] < 1.5 && g.p[0] > -1.5) && !(g.p[0] < JALUR2 + 1.5 && g.p[0] > JALUR2 - 1.5) && !(g.p[0] > GW && g.p[2] < 74));
export const Setapak: React.FC = () => (
  <group>
    {/* packed earth: from the gang onto the stone bank, across, down to the kampung lane on the far side */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(6.5 + 2.9) / 2, 0.036, FZ]} receiveShadow><planeGeometry args={[6.5 - 2.9, 1.5]} /><meshStandardMaterial color="#8a6a48" roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(2.9 - 7.4) / 2, 0.125, FZ]} receiveShadow><planeGeometry args={[10.3, 1.5]} /><meshStandardMaterial color="#7d6044" roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-10.5, 0.036, FZ]} receiveShadow><planeGeometry args={[6.2, 1.5]} /><meshStandardMaterial color="#8a6a48" roughness={1} /></mesh>
    {/* worn planks between and beside the rails of both tracks */}
    {[0, JALUR2].flatMap((xc) => [[xc, 1.3], [xc + 1.12, 0.5], [xc - 1.12, 0.5]].flatMap(([x, w], j) => [-0.48, 0, 0.48].map((dz, k) => (
      <Box key={`${xc}${j}${k}`} p={[x, 0.4, FZ + dz]} s={[w, 0.06, 0.44]} rot={[0, 0, 0]} c={['#8a6f52', '#7a5f44', '#9a7c5a'][(j + k) % 3]} r={0.95} />
    ))))}
    {RUMPUT.map((g, i) => (
      <mesh key={i} position={[g.p[0], g.p[1] + g.h / 2, g.p[2]]} rotation={[0, i, 0.2 * Math.sin(i)]}><coneGeometry args={[0.09, g.h, 4]} /><meshStandardMaterial color={g.c} roughness={1} flatShading /></mesh>
    ))}
  </group>
);
// the walkway from the gang's south end to the road at the level crossing
const Jalan: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[5.2, 0.03, 17.2]} receiveShadow><planeGeometry args={[2.4, 26]} /><meshStandardMaterial color="#6b6862" roughness={1} /></mesh>
    {Array.from({length: 18}, (_, i) => (
      <mesh key={i} position={[6.7 + rand(i + 50) * 1.2, 0.03 + 0.15, 6 + i * 1.4]}><coneGeometry args={[0.08, 0.3, 4]} /><meshStandardMaterial color="#5f8a32" roughness={1} flatShading /></mesh>
    ))}
  </group>
);
// the glass display case of gorengan on the warung's terrace
export const ETALASE: V3 = [7.35, TF, WZ - 1.75];
export const Etalase: React.FC = () => (
  <group position={ETALASE}>
    {[[-0.45, -0.3], [-0.45, 0.3], [0.45, -0.3], [0.45, 0.3]].map(([x, z], i) => <Box key={i} p={[x, 0.4, z]} s={[0.05, 0.8, 0.05]} c="#6b4a2c" />)}
    <Box p={[0, 0.8, 0]} s={[1.0, 0.04, 0.7]} c="#7a5232" />
    <mesh position={[0, 1.08, 0]}><boxGeometry args={[0.95, 0.52, 0.65]} /><meshStandardMaterial color="#dff1fa" transparent opacity={0.28} roughness={0.05} metalness={0.1} depthWrite={false} /></mesh>
    <Box p={[0, 1.35, 0]} s={[1.0, 0.03, 0.7]} c="#2b6cb0" />
    {/* gorengan piled on two trays */}
    {Array.from({length: 22}, (_, i) => (
      <mesh key={i} position={[-0.35 + (i % 8) * 0.1, 0.87 + Math.floor(i / 8) * 0.05, -0.15 + (i % 3) * 0.13]} rotation={[0, i, 0]} scale={[1.3, 0.55, 0.9]}>
        <sphereGeometry args={[0.05, 8, 6]} /><meshStandardMaterial color={['#c8862f', '#d99a3a', '#b8722a'][i % 3]} roughness={0.8} /></mesh>
    ))}
  </group>
);
// her steps from the door to the rails, dashes on the ground (n of them shown, 0-20)
const JEJAK_A: V3 = [PINTU[0] - 0.3, 0.05, PINTU[2] + 0.3], JEJAK_B: V3 = [5.1, 0.05, 72.5], JEJAK_C: V3 = [1.55, 0.14, FZ];
export const jejakAt = (k: number): V3 => (k < 0.45 ? mixV(JEJAK_A, JEJAK_B, k / 0.45) : mixV(JEJAK_B, JEJAK_C, (k - 0.45) / 0.55));
export const Jejak: React.FC<{n: number}> = ({n}) => (
  <group>
    {Array.from({length: 20}, (_, i) => {
      if (i >= n) return null;
      const a = jejakAt(i / 20), b = jejakAt((i + 0.55) / 20);
      return (
        <mesh key={i} position={[(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + (i === 0 ? 0.22 : 0), (a[2] + b[2]) / 2]} rotation={[-Math.PI / 2, 0, Math.atan2(b[2] - a[2], b[0] - a[0])]}>
          <planeGeometry args={[Math.hypot(b[0] - a[0], b[2] - a[2]), 0.13]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
        </mesh>
      );
    })}
  </group>
);

export const Kampung: React.FC<{tl: number; jejak?: number}> = ({tl, jejak = 0}) => (
  <group>
    <Gang tl={tl} cor={1} proyek={false} jemuran={false} />
    <Pagar />
    <Setapak />
    <Jalan />
    <Etalase />
    {jejak > 0 && <Jejak n={jejak} />}
    {/* the rest of the gang past the row: grass north of the footpath */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[GE + 2, 0.02, 92]} receiveShadow><planeGeometry args={[12, 30]} /><meshStandardMaterial color="#7d9a4a" roughness={1} /></mesh>
  </group>
);

// ------------------------------------------------------------------ the shot
// beat 1: low in the gang in front of Bu Sumi as she walks slowly towards us with her jamu on her back, three
// neighbours on their terraces behind her pointing and laughing; 2: a drone rising over the zinc roofs of the row:
// her small house at its end, and dashed steps from her door to the rails, twenty of them
export const jamu_gendong_gang = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1;
  const ex = exOf(s, /sumi/i, 'biasa');
  if (beat === 2) {
    // from just over the roofs at the row's north end, rising and tilting down over the gang to the rails
    const k = smooth(cl(u * 1.1));
    return {
      cam: mixV([10.5, 4.4, 77.5], [6.5, 13.5, 85.5], k), at: mixV([5.6, 0.9, 68.5], [4.2, 0.0, 71.0], k), fov: 46,
      benda: (
        <group>
          <Kampung tl={tl} jejak={Math.round(4 + 16 * cl(u * 1.4))} />
          <SumiO s={s} pose="berdiri" expr={o.expr ?? 'biasa'} p={[5.3, 0.03, PINTU[2] + 1.3]} ry={-Math.PI / 2 + 0.5} />
        </group>
      ),
    };
  }
  // she walks south down the middle of the gang, slowly; the camera backs away low in front of her
  const z = 56.5 - 0.55 * tl, P: V3 = [4.95, 0.03, z];
  const ibu = [[IBU[0], unitZ(5) - 1.3], [IBU[2], unitZ(5) + 0.4], [IBU[4], unitZ(5) + 1.9]] as const;
  return {
    cam: [4.3 + 0.2 * u, 0.6, z - 4.7 - 0.25 * u], at: [5.25, 0.95, z + 0.4], fov: 44,
    benda: (
      <group>
        <Kampung tl={tl} />
        <SumiO s={s} pose="berjalan" expr={ex} p={P} ry={Math.PI + 0.4} />
        {ibu.map(([h, iz], i) => {
          const p: V3 = [7.0 + (i % 2) * 0.5, TF, iz];
          return (
            <group key={i} position={[0, 0.03 * Math.abs(Math.sin(tl * 9 + i)), 0]}>
              <Wanita hero={h} pose={i === 1 ? 'memegang' : 'menunjuk'} expr="senang" p={p} ry={hadap(p, P) + (i === 1 ? 0.3 : 0)} tl={tl + i * 0.3} rok={h.celana} />
            </group>
          );
        })}
      </group>
    ),
  };
};

