import {useMemo} from 'react';
import * as THREE from 'three';
import {Box, V3, rand} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {Warga} from '../../kit3d/tokoh/warga';
import {PENUMPANG, ShotIn, ShotOut, lampuKereta} from '../shots';
import {Orang, Rod, cl, kepala, mix, mixV, tangan} from './gang_cor';
import {Wanita} from './jamu_gendong_gang';

// Ratna's place: a small pale-green house east of track 1 among the rice fields south of the crossing (x 6-12,
// z -100..-92), its back (west) wall towards the line with the sewing room's barred window, a terrace on its south
// side looking down the line. A black "S35" whistle board stands by track 1 at z -106 (turned a little towards the
// house), then thick bamboo clumps hide the line (z -118..-142), and just past them an earthen footpath crosses both
// tracks on planks at z -152 with no gates. The train (path1) comes from the north: house, board, bamboo, footpath.
// Exported for the story's other shots (mesin_jahit_teeet ... ratna_tenang).
// beat 1: from inside the sewing room, out through the barred window at the board, the half-made batik with its
// crooked seam on the table in front, the curtain lifting in the wind; 2: low beside the board, a passenger train
// with its headlight on runs past it left to right, the board trembling, its horn's sound rings spreading.

export const HX = 6, HX2 = 12, HZ1 = -100, HZ2 = -92, HF = 0.3, HH = 3.0;  // the house: walls, floor, wall top
export const WZ = -98.5, WY1 = 1.2, WY2 = 2.4, WW = 1.8;                    // the sewing room's window (west wall)
export const MEJA_Y = HF + 0.76;                                            // the sewing table's top
export const MESIN: V3 = [6.42, MEJA_Y - 0.054, WZ - 0.1];                 // the machine, its bed sunk flush in the table (needle at z + 0.2)
export const JAHIT: V3 = [7.4, HF, WZ + 0.08];                             // Ratna seated at it, facing the window
export const KAL: V3 = [HX + 0.085, 1.55, -95.4];                        // the calendar on the west wall, inside
export const PAPAN: V3 = [2.45, 0, -106], PAPAN_RY = 0.35;                 // the S35 board (face towards +z, turned east)
export const PAPAN_Y = 1.95;                                                // its centre's height
export const KURSI: V3 = [8.4, HF, -101.7];                                // the plastic chair on the terrace
export const FZ = -152;                                                     // the footpath over the tracks
export const JALUR2 = -4.6;
export const KAYU = '#7a5232', DIND = '#b9dfb0';

// the story's people, found by name
const cari = (s: ShotIn, re: RegExp, i: number, alt: Hero3D): Hero3D => {
  const n = Object.keys(s.tokoh).find((k) => re.test(k));
  return (n && s.tokoh[n]) || Object.values(s.tokoh)[i] || alt;
};
export const ratnaOf = (s: ShotIn) => cari(s, /ratna/i, 0, PENUMPANG[0]);
export const yantoOf = (s: ShotIn) => cari(s, /yanto/i, 1, {seragam: '#1E88E5', celana: '#424242', kulit: '#A86F45', rambut: '#141414', topi: 'pet'});
export const lewat = (f: number) => ({kereta: [{jalur: 1 as const, front: f}], lampu: lampuKereta(f)});

// Ratna: a long batik skirt over the legs when standing
export const Ratna: React.FC<{s: ShotIn; pose: string; expr: string; p: V3; ry: number; children?: React.ReactNode; tilt?: number}> =
  ({s, pose, expr, p, ry, children, tilt}) => (
    <Wanita hero={ratnaOf(s)} pose={pose} expr={expr} p={p} ry={ry} tl={s.tl} rok="#6d4c41" motif="#e0b25a" tilt={tilt}>{children}</Wanita>
  );

// ------------------------------------------------------------------ letters drawn from strokes (no images, no fonts)
// glyph space: 1 high, 0.6 wide, origin at the bottom left
type Stroke = {seg?: [number, number, number, number]; arc?: [number, number, number, number, number]; dot?: [number, number]; o?: [number, number, number]};
const GLYPH: Record<string, Stroke[]> = {
  S: [{arc: [0.3, 0.74, 0.23, 0.55, 4.16]}, {arc: [0.3, 0.27, 0.25, 3.69, 4.16]}],
  '3': [{arc: [0.3, 0.74, 0.23, -1.571, 4.36]}, {arc: [0.3, 0.27, 0.25, 3.49, 4.36]}],
  '5': [{seg: [0.08, 0.97, 0.55, 0.97]}, {seg: [0.08, 0.97, 0.08, 0.5]}, {arc: [0.3, 0.3, 0.27, -2.62, 5.06]}],
  '2': [{arc: [0.3, 0.72, 0.24, -0.52, 3.66]}, {seg: [0.508, 0.6, 0.06, 0.03]}, {seg: [0.06, 0.03, 0.56, 0.03]}],
  '0': [{o: [0.3, 0.5, 0.45]}],
  '?': [{arc: [0.3, 0.72, 0.22, -1.571, 5.06]}, {seg: [0.3, 0.5, 0.3, 0.3]}, {dot: [0.3, 0.07]}],
};
export const Teks: React.FC<{t: string; h: number; c?: string; e?: number; tebal?: number}> = ({t, h, c = '#ffffff', e = 0.35, tebal = 0.14}) => {
  const mat = <meshStandardMaterial color={c} emissive={c} emissiveIntensity={e} roughness={0.5} />;
  const w = 0.6 + 0.22, total = t.length * w - 0.22;
  return (
    <group scale={h} position={[-total * h / 2, -h / 2, 0]}>
      {t.split('').map((ch, i) => (
        <group key={i} position={[i * w, 0, 0]}>
          {(GLYPH[ch] ?? []).map((k, j) => {
            if (k.seg) {
              const [x1, y1, x2, y2] = k.seg, L = Math.hypot(x2 - x1, y2 - y1);
              return <mesh key={j} position={[(x1 + x2) / 2, (y1 + y2) / 2, 0]} rotation={[0, 0, Math.atan2(y2 - y1, x2 - x1)]}><boxGeometry args={[L + tebal, tebal, tebal * 0.4]} />{mat}</mesh>;
            }
            if (k.arc) {
              const [x, y, r, a, l] = k.arc;
              return <mesh key={j} position={[x, y, 0]} rotation={[0, 0, a]} scale={[1, 1, 0.4]}><torusGeometry args={[r, tebal / 2, 6, 28, l]} />{mat}</mesh>;
            }
            if (k.dot) return <mesh key={j} position={[k.dot[0], k.dot[1], 0]} scale={[1, 1, 0.4]}><sphereGeometry args={[tebal * 0.7, 10, 8]} />{mat}</mesh>;
            if (k.o) return <mesh key={j} position={[k.o[0], k.o[1], 0]} scale={[0.6, 1, 0.4]}><torusGeometry args={[k.o[2], tebal / 1.6, 6, 32]} />{mat}</mesh>;
            return null;
          })}
        </group>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ the S35 board: black, white letters and border
export const PapanS35: React.FC<{getar?: number; tl?: number}> = ({getar = 0, tl = 0}) => {
  const g = getar * Math.sin(tl * 47), g2 = getar * Math.sin(tl * 61 + 1);
  return (
    <group rotation={[g * 0.02, 0, g2 * 0.025]}>
      <mesh position={[0, 1.1, 0]} castShadow><cylinderGeometry args={[0.045, 0.055, 2.2, 10]} /><meshStandardMaterial color="#9aa1a8" metalness={0.6} roughness={0.4} /></mesh>
      <Box p={[0, 0.06, 0]} s={[0.4, 0.12, 0.4]} c="#a39d92" r={1} />
      <group position={[0, PAPAN_Y, 0.06]}>
        <Box p={[0, 0, -0.045]} s={[0.94, 0.62, 0.02]} c="#4a5056" m={0.4} r={0.5} />
        <Box p={[0, 0, -0.02]} s={[0.92, 0.6, 0.03]} c="#f4f4f4" r={0.5} />
        <Box p={[0, 0, 0]} s={[0.84, 0.52, 0.03]} c="#0d0d0d" r={0.5} />
        <group position={[0, 0, 0.02]}><Teks t="S35" h={0.33} /></group>
        {/* the brackets behind */}
        {[0.16, -0.16].map((y) => <Box key={y} p={[0, y, -0.06]} s={[0.12, 0.05, 0.08]} c="#6f767c" m={0.5} />)}
      </group>
    </group>
  );
};
export const Papan: React.FC<{getar?: number; tl?: number; p?: V3; ry?: number}> = ({getar, tl, p = PAPAN, ry = PAPAN_RY}) => (
  <group position={p} rotation={[0, ry, 0]}><PapanS35 getar={getar} tl={tl} /></group>
);

// sound rings spreading from p along the direction ry (a horn's blast): k strength 0-1
export const Gelombang: React.FC<{p: V3; ry?: number; rx?: number; tl: number; k?: number; c?: string; besar?: number}> = ({p, ry = 0, rx = 0, tl, k = 1, c = '#fff6d0', besar = 3}) => (
  <group position={p} rotation={[rx, ry, 0]}>
    {[0, 1, 2, 3].map((i) => {
      const ph = (tl * 1.6 + i / 4) % 1;
      return (
        <mesh key={i} position={[0, 0, ph * besar * 0.8]} scale={0.25 + ph * besar}>
          <torusGeometry args={[1, 0.035, 6, 40]} /><meshBasicMaterial color={c} transparent opacity={0.75 * (1 - ph) * k} depthWrite={false} toneMapped={false} />
        </mesh>
      );
    })}
  </group>
);
// the twin horn trumpets on the locomotive's cab roof (front s on path1), facing ahead (-z)
export const Terompet: React.FC<{f: number}> = ({f}) => (
  <group position={[0.35, 4.32, -f + 2.6]}>
    <Box p={[0, -0.08, 0.1]} s={[0.35, 0.1, 0.4]} c="#2b2f33" m={0.4} />
    {[0.11, -0.11].map((x, i) => (
      <group key={x} position={[x, 0.08, -0.05 - i * 0.12]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh><cylinderGeometry args={[0.035, 0.035, 0.5, 10]} /><meshStandardMaterial color="#c9ccd0" metalness={0.8} roughness={0.25} /></mesh>
        <mesh position={[0, 0.3 + i * 0.05, 0]}><cylinderGeometry args={[0.13, 0.035, 0.22, 16, 1, true]} /><meshStandardMaterial color="#d9dcdf" metalness={0.8} roughness={0.25} side={2} /></mesh>
      </group>
    ))}
  </group>
);

// ------------------------------------------------------------------ skies
const SKY: Record<string, [string, string, string]> = {sore: ['#ffcf8f', '#f3b07a', '#86a7d4'], senja: ['#ff9f6e', '#c76d9e', '#3b346e']};
export const Langit: React.FC<{jenis?: 'sore' | 'senja'}> = ({jenis = 'sore'}) => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(900, 32, 16), pos = g.attributes.position, col: number[] = [];
    const [a, b, t] = SKY[jenis].map((x) => new THREE.Color(x)), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const k = Math.max(pos.getY(i) / 900, 0);
      if (k < 0.2) c.copy(a).lerp(b, k / 0.2); else c.copy(b).lerp(t, Math.min((k - 0.2) / 0.55, 1));
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, [jenis]);
  const senja = jenis === 'senja';
  return (
    <group>
      <mesh geometry={geo}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
      <mesh position={[-700, senja ? 25 : 120, -260]}><sphereGeometry args={[senja ? 30 : 22, 20, 14]} /><meshBasicMaterial color={senja ? '#ffd0a0' : '#fff3cf'} fog={false} toneMapped={false} /></mesh>
      <directionalLight position={[-700, senja ? 60 : 160, -260]} intensity={senja ? 1.2 : 1.4} color={senja ? '#ff9a70' : '#ffb870'} />
      <hemisphereLight args={[senja ? '#c48ab8' : '#ffc890', '#5a4a3a', senja ? 0.45 : 0.35]} />
    </group>
  );
};

// ------------------------------------------------------------------ the batik and the sewing machine
// a batik cloth lying flat (x along its width, z its length), a parang motif and dots; jahit: the seam (0-1 grown)
export const Batik: React.FC<{w?: number; l?: number; c?: string}> = ({w = 0.62, l = 0.95, c = '#7a4520'}) => (
  <group>
    <Box p={[0, 0.003, 0]} s={[w, 0.006, l]} c={c} r={0.95} shadow={false} />
    {/* a kawung motif: groups of four cream petals round a dark dot */}
    {Array.from({length: 24}, (_, i) => {
      const gx = -w / 2 + 0.08 + (i % 4) * (w - 0.16) / 3, gz = -l / 2 + 0.09 + Math.floor(i / 4) * (l - 0.18) / 5;
      return (
        <group key={i} position={[gx, 0.0065, gz]} rotation={[-Math.PI / 2, 0, 0]}>
          {[0, 1, 2, 3].map((k) => (
            <mesh key={k} position={[Math.cos(k * Math.PI / 2 + Math.PI / 4) * 0.03, Math.sin(k * Math.PI / 2 + Math.PI / 4) * 0.03, 0]} rotation={[0, 0, k * Math.PI / 2 + Math.PI / 4]} scale={[1, 0.55, 1]}>
              <circleGeometry args={[0.03, 12]} /><meshStandardMaterial color={k % 2 ? '#e7cf96' : '#d9b46a'} roughness={0.9} /></mesh>
          ))}
          <mesh position={[0, 0, 0.001]}><circleGeometry args={[0.009, 8]} /><meshStandardMaterial color="#2e1a0c" roughness={0.9} /></mesh>
        </group>
      );
    })}
    <Box p={[0, 0.004, l / 2 - 0.02]} s={[w, 0.007, 0.03]} c="#3b2212" shadow={false} />
    <Box p={[0, 0.004, -l / 2 + 0.02]} s={[w, 0.007, 0.03]} c="#3b2212" shadow={false} />
  </group>
);
// the seam as stitches along a path on the cloth (in the cloth's frame): straight along -x, then veering off (+z)
// after `belok` of its length; n = how much is sewn (0-1)
export const jahitanAt = (k: number, belok: number): [number, number] => {
  const x = 0.26 - k * 0.5;
  return [x, k < belok ? 0 : (k - belok) ** 1.3 * 1.1];
};
export const Jahitan: React.FC<{n: number; belok?: number; c?: string}> = ({n, belok = 0.55, c = '#fafafa'}) => (
  <group>
    {Array.from({length: Math.floor(n * 40)}, (_, i) => {
      const k = i / 40, [x, z] = jahitanAt(k, belok), [x2, z2] = jahitanAt(k + 0.012, belok);
      return <Box key={i} p={[(x + x2) / 2, 0.011, (z + z2) / 2]} s={[0.008, 0.004, 0.006]} rot={[0, -Math.atan2(z2 - z, x2 - x), 0]} c={c} e={c} ei={0.25} shadow={false} />;
    })}
  </group>
);
// the old black sewing machine (its operator on +x facing -x; the needle at +z, the hand wheel at -z); jarum: the
// needle bar's travel (0-1), putus: the thread snapped (0 = whole), roda: the wheel's angle
export const Mesin: React.FC<{jarum?: number; putus?: number; roda?: number; tl?: number}> = ({jarum = 0, putus = 0, roda = 0, tl = 0}) => {
  const ny = 0.064 + 0.04 * jarum, gold = '#d8b24a';  // the needle's tip
  const spool: V3 = [0, 0.47, -0.06], guide: V3 = [0.06, 0.36, 0.22], eye: V3 = [0.0, ny + 0.03, 0.2];
  const sway = Math.sin(tl * 5) * 0.03;
  return (
    <group>
      <Box p={[0, 0.03, 0]} s={[0.22, 0.06, 0.5]} c="#141414" m={0.3} r={0.3} />
      <Box p={[0.005, 0.062, 0.2]} s={[0.12, 0.004, 0.1]} c="#c8ccd0" m={0.8} r={0.25} shadow={false} />
      <Box p={[0, 0.21, -0.16]} s={[0.13, 0.32, 0.11]} c="#141414" m={0.3} r={0.3} />
      <Box p={[0, 0.34, 0.03]} s={[0.12, 0.11, 0.42]} c="#141414" m={0.3} r={0.3} />
      <Box p={[0, 0.25, 0.2]} s={[0.12, 0.2, 0.09]} c="#141414" m={0.3} r={0.3} />
      {/* gold decals on the front (+x) */}
      {[0.31, 0.37].map((y) => <Box key={y} p={[0.062, y, 0.03]} s={[0.004, 0.012, 0.34]} c={gold} m={0.7} r={0.3} shadow={false} />)}
      <Box p={[0.062, 0.2, -0.16]} s={[0.004, 0.2, 0.012]} c={gold} m={0.7} r={0.3} shadow={false} />
      {/* the hand wheel */}
      <group position={[0, 0.33, -0.235]} rotation={[0, 0, 0]}>
        <group rotation={[roda, 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.075, 0.075, 0.035, 20]} /><meshStandardMaterial color="#9aa0a6" metalness={0.8} roughness={0.3} /></mesh>
          <Box p={[0, 0.05, -0.02]} s={[0.02, 0.03, 0.01]} c="#222" shadow={false} />
        </group>
      </group>
      {/* the needle bar and needle */}
      <mesh position={[0, (ny + 0.04 + 0.16) / 2, 0.2]}><cylinderGeometry args={[0.008, 0.008, 0.12 - ny, 8]} /><meshStandardMaterial color="#cfd3d6" metalness={0.9} roughness={0.2} /></mesh>
      <mesh position={[0, ny + 0.02, 0.2]}><cylinderGeometry args={[0.0022, 0.0012, 0.04, 6]} /><meshStandardMaterial color="#eef0f2" metalness={0.9} roughness={0.15} /></mesh>
      <mesh position={[0.012, 0.115, 0.2]}><cylinderGeometry args={[0.005, 0.005, 0.09, 6]} /><meshStandardMaterial color="#b0b4b8" metalness={0.8} roughness={0.3} /></mesh>
      <Box p={[0.012, 0.07, 0.2]} s={[0.035, 0.008, 0.022]} c="#b0b4b8" m={0.8} shadow={false} />
      {/* the spool of white thread on its pin */}
      <mesh position={spool}><cylinderGeometry args={[0.022, 0.022, 0.05, 12]} /><meshStandardMaterial color="#f4f1ea" roughness={0.8} /></mesh>
      <mesh position={[0, 0.405, -0.06]}><cylinderGeometry args={[0.004, 0.004, 0.06, 6]} /><meshStandardMaterial color="#888" /></mesh>
      {/* the thread: spool, guide, needle's eye; snapped, its end dangling from the guide */}
      <Rod a={spool} b={guide} r={0.003} c="#ffffff" />
      {putus <= 0 ? <Rod a={guide} b={eye} r={0.003} c="#ffffff" /> : (
        <>
          <Rod a={guide} b={[guide[0] + 0.02 + sway, guide[1] - 0.1 * putus, guide[2] + 0.01]} r={0.003} c="#ffffff" />
          <Rod a={eye} b={[eye[0] + 0.03 - sway, eye[1] - 0.03 - 0.06 * putus, eye[2] - 0.02]} r={0.003} c="#ffffff" />
        </>
      )}
    </group>
  );
};
// a drinking glass (some water) and a pair of scissors lying on the table, jittering when getar > 0
export const GelasGunting: React.FC<{getar: number; tl: number}> = ({getar, tl}) => {
  const j = (k: number) => getar * 0.006 * Math.sin(tl * 70 + k);
  return (
    <group>
      <group position={[j(1), Math.abs(j(2)) * 0.5, j(3)]}>
        <mesh position={[0, 0.06, 0]}><cylinderGeometry args={[0.035, 0.03, 0.12, 16, 1, true]} /><meshStandardMaterial color="#dfeef5" transparent opacity={0.35} roughness={0.05} side={2} /></mesh>
        <mesh position={[0, 0.04, 0]}><cylinderGeometry args={[0.031, 0.029, 0.07, 16]} /><meshStandardMaterial color="#c98a3a" transparent opacity={0.7} roughness={0.1} /></mesh>
        <mesh position={[0, 0.075 + getar * 0.004 * Math.sin(tl * 90), 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.031, 16]} /><meshStandardMaterial color="#e0a050" roughness={0.05} /></mesh>
      </group>
      <group position={[0.12 + j(4), 0.006, 0.12 + j(5)]} rotation={[0, 0.6 + getar * 0.05 * Math.sin(tl * 55), 0]}>
        {[0.22, -0.22].map((a) => <Box key={a} p={[0, 0, 0.05]} s={[0.012, 0.006, 0.11]} rot={[0, a, 0]} c="#c9ccd0" m={0.9} r={0.2} shadow={false} />)}
        {[0.025, -0.025].map((x) => <mesh key={x} position={[x, 0, -0.035]} rotation={[-Math.PI / 2, 0, 0]}><torusGeometry args={[0.02, 0.006, 6, 14]} /><meshStandardMaterial color="#d22" roughness={0.5} /></mesh>)}
      </group>
    </group>
  );
};
// a paper calendar: red header, the grid faint, and n tally marks (groups of five) drawn big in marker; the last
// one partly drawn when n is fractional; lingkar: the count circled in red
export const Kalender: React.FC<{n: number; lingkar?: number}> = ({n, lingkar = 0}) => {
  const W = 0.46, H = 0.62, ink = '#18244a';
  const marks: React.ReactNode[] = [];
  for (let i = 0; i < Math.ceil(n); i++) {
    const g = Math.floor(i / 5), j = i % 5, k = Math.min(n - i, 1);
    const gx = -0.15 + (g % 2) * 0.2, gy = 0.1 - Math.floor(g / 2) * 0.155;
    if (j < 4) {
      const L = 0.11 * k;
      marks.push(<Box key={i} p={[gx + j * 0.032, gy + 0.055 - L / 2, 0.004]} s={[0.011, L, 0.003]} c={ink} shadow={false} />);
    } else {
      const L = 0.16 * k, a = 0.75;
      marks.push(<Box key={i} p={[gx - 0.02 + Math.cos(a) * L / 2 + 0.0, gy - 0.005 + Math.sin(a) * L / 2, 0.005]} s={[L, 0.011, 0.003]} rot={[0, 0, a]} c={ink} shadow={false} />);
    }
  }
  return (
    <group>
      <Box p={[0, 0, 0]} s={[W, H, 0.004]} c="#fbf8f0" r={0.9} />
      <Box p={[0, H / 2 - 0.06, 0.003]} s={[W, 0.12, 0.003]} c="#c62828" shadow={false} />
      {[-0.12, -0.04, 0.04, 0.12].map((x) => <Box key={x} p={[x, H / 2 - 0.06, 0.006]} s={[0.05, 0.02, 0.002]} c="#ffffff" shadow={false} />)}
      {Array.from({length: 6}, (_, r) => <Box key={`r${r}`} p={[0, 0.17 - r * 0.075, 0.003]} s={[W - 0.04, 0.002, 0.002]} c="#d9d2c0" shadow={false} />)}
      {Array.from({length: 6}, (_, c) => <Box key={`c${c}`} p={[-0.17 + c * 0.068, -0.03, 0.003]} s={[0.002, 0.4, 0.002]} c="#d9d2c0" shadow={false} />)}
      <mesh position={[0, H / 2 + 0.03, 0.01]}><sphereGeometry args={[0.012, 8, 6]} /><meshStandardMaterial color="#555" /></mesh>
      {marks}
      {lingkar > 0 && (
        <group position={[0.12, -0.24, 0.006]}>
          <group scale={0.08}><Teks t="20" h={1} c="#d32f2f" e={0.2} tebal={0.18} /></group>
          <mesh scale={[1.25, 1, 1]}><torusGeometry args={[0.065, 0.006, 6, 30, Math.PI * 2 * lingkar]} /><meshStandardMaterial color="#d32f2f" /></mesh>
        </group>
      )}
    </group>
  );
};
// a marker pen (its tip at the origin, pointing along +z... laid along the given direction by the caller)
export const Spidol: React.FC = () => (
  <group>
    <mesh position={[0, 0, -0.06]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.011, 0.011, 0.11, 10]} /><meshStandardMaterial color="#f4f4f4" roughness={0.5} /></mesh>
    <mesh position={[0, 0, -0.125]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.012, 0.012, 0.03, 10]} /><meshStandardMaterial color="#1a2a6a" roughness={0.5} /></mesh>
    <mesh position={[0, 0, 0.0]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.008, 0.02, 8]} /><meshStandardMaterial color="#1a2a6a" /></mesh>
  </group>
);

// ------------------------------------------------------------------ the house
// the window's curtains, lifted by the wind (angin 0-1)
const Gorden: React.FC<{tl: number; angin: number}> = ({tl, angin}) => (
  <group>
    {[-1].map((side) => Array.from({length: 6}, (_, k) => {
      // each strip billows into the room and back, the inner ones most
      const z = WZ + side * (WW / 2 + 0.12 - k * 0.06), w = (0.5 + 0.5 * Math.sin(tl * 3.2 + k * 0.7 + side)) * angin * (1 - k * 0.1);
      return <Box key={`${side}${k}`} p={[HX + 0.17 + w * 0.22, (WY1 + WY2) / 2 + 0.1, z]} s={[0.02, WY2 - WY1 + 0.3, 0.065]}
        rot={[0, side * w * 0.5, 0]} c={k % 2 ? '#e7c35a' : '#dcb64c'} r={0.95} />;
    }))}
    <Box p={[HX + 0.18, WY2 + 0.18, WZ]} s={[0.02, 0.02, WW + 0.5]} c="#555" m={0.5} />
  </group>
);
// ikut: the cloth slides so the seam's end stays under the needle (as it is fed through)
export type MejaOpts = {getar?: number; tl?: number; jarum?: number; putus?: number; jahit?: number; belok?: number; ikut?: boolean};
export type KalOpts = {n?: number; lingkar?: number};
export const RumahRatna: React.FC<{tl: number; angin?: number; lampu?: boolean; jendela?: boolean; meja?: MejaOpts; kal?: KalOpts}> = ({tl, angin = 0.5, lampu, jendela = true, meja, kal}) => {
  const W = HX2 - HX, D = HZ2 - HZ1, xc = (HX + HX2) / 2, zc = (HZ1 + HZ2) / 2;
  const w1 = WZ - WW / 2, w2 = WZ + WW / 2, th = Math.atan2(1.2, D / 2 + 0.4), slab = Math.hypot(D / 2 + 0.4, 1.2);
  return (
    <group>
      <Box p={[xc, HF / 2, zc]} s={[W + 0.3, HF, D + 0.3]} c="#9a9286" r={1} />
      <Box p={[xc, HF + 0.005, zc]} s={[W - 0.2, 0.01, D - 0.2]} c="#c9b394" r={0.6} shadow={false} />
      {/* the west wall around the window */}
      <Box p={[HX, (HF + WY1) / 2, zc]} s={[0.15, WY1 - HF, D]} c={DIND} r={0.95} />
      <Box p={[HX, (WY2 + HH) / 2, zc]} s={[0.15, HH - WY2, D]} c={DIND} r={0.95} />
      <Box p={[HX, (WY1 + WY2) / 2, (HZ1 + w1) / 2]} s={[0.15, WY2 - WY1, w1 - HZ1]} c={DIND} r={0.95} />
      <Box p={[HX, (WY1 + WY2) / 2, (w2 + HZ2) / 2]} s={[0.15, WY2 - WY1, HZ2 - w2]} c={DIND} r={0.95} />
      <Box p={[HX2, (HF + HH) / 2, zc]} s={[0.15, HH - HF, D]} c={DIND} r={0.95} />
      <Box p={[xc, (HF + HH) / 2, HZ2]} s={[W, HH - HF, 0.15]} c={DIND} r={0.95} />
      {/* the south wall with its door onto the terrace (x 9.6-10.5) and a small window */}
      <Box p={[(HX + 9.6) / 2, (HF + HH) / 2, HZ1]} s={[9.6 - HX, HH - HF, 0.15]} c={DIND} r={0.95} />
      <Box p={[(10.5 + HX2) / 2, (HF + HH) / 2, HZ1]} s={[HX2 - 10.5, HH - HF, 0.15]} c={DIND} r={0.95} />
      <Box p={[10.05, (2.4 + HH) / 2, HZ1]} s={[0.9, HH - 2.4, 0.15]} c={DIND} r={0.95} />
      <Box p={[10.55, 1.35, HZ1 - 0.35]} s={[0.05, 2.1, 0.8]} c="#6b4a2c" r={0.8} />
      <Box p={[7.8, 1.75, HZ1 - 0.08]} s={[1.0, 0.8, 0.04]} c="#2c3a46" r={0.3} />
      {[7.55, 7.8, 8.05].map((x) => <Box key={x} p={[x, 1.75, HZ1 - 0.11]} s={[0.025, 0.8, 0.025]} c="#222" shadow={false} />)}
      <Box p={[7.8, 1.33, HZ1 - 0.12]} s={[1.2, 0.06, 0.12]} c={KAYU} />
      {/* a ceiling, the gable roof over it (ridge along x), the gable ends */}
      <Box p={[xc, HH + 0.04, zc]} s={[W, 0.08, D]} c="#ece6d6" r={0.9} />
      {[1, -1].map((k) => <Box key={k} p={[xc, HH + 0.62, zc + k * (D / 4 + 0.2)]} s={[W + 0.7, 0.12, slab]} rot={[k * th, 0, 0]} c="#a5482a" r={0.85} />)}
      {[1, -1].map((k) => (
        <mesh key={`g${k}`} position={[xc + k * (W / 2 - 0.08), HH + 0.4, zc]} rotation={[0, 0, Math.PI / 2]} scale={[0.8, 0.15, D / 1.732]}>
          <cylinderGeometry args={[1, 1, 1, 3]} /><meshStandardMaterial color={DIND} roughness={0.95} />
        </mesh>
      ))}
      {/* the terrace: a tiled slab, a lean-to roof on two wooden posts, a step */}
      <Box p={[xc, HF / 2, HZ1 - 1.45]} s={[W + 0.3, HF, 2.9]} c="#b9a68a" r={0.7} />
      <Box p={[xc, 0.08, HZ1 - 3.05]} s={[2.2, 0.16, 0.4]} c="#9a9286" r={1} />
      {[HX + 0.25, HX2 - 0.25].map((x) => <Box key={x} p={[x, (HF + 2.6) / 2, HZ1 - 2.7]} s={[0.12, 2.6 - HF, 0.12]} c={KAYU} />)}
      <Box p={[xc, 2.62, HZ1 - 2.7]} s={[W + 0.2, 0.12, 0.12]} c={KAYU} />
      <Box p={[xc, 2.78, HZ1 - 1.4]} s={[W + 0.6, 0.06, 3.2]} rot={[-0.16, 0, 0]} c="#8f9aa3" m={0.4} r={0.5} />
      {jendela && <Jendela />}
      <Gorden tl={tl} angin={angin} />
      <Meja tl={tl} {...meja} />
      <group position={KAL} rotation={[0, Math.PI / 2, 0]}><Kalender n={kal?.n ?? 20} lingkar={kal?.lingkar ?? 0} /></group>
      {/* inside: a warm lamp, and (lampu) the bulb lit at dusk */}
      <pointLight position={[8.6, 2.6, -96.6]} intensity={lampu ? 10 : 6} distance={9} color="#ffe2b8" />
      <pointLight position={[7.6, 1.9, WZ + 0.4]} intensity={3} distance={3.2} color="#fff4e0" />
      <mesh position={[8.6, HH - 0.12, -96.6]}><sphereGeometry args={[0.07, 10, 8]} /><meshStandardMaterial color="#fff4d0" emissive="#ffd890" emissiveIntensity={lampu ? 3 : 0.3} /></mesh>
      {/* a shelf of folded cloth on the north wall, a wardrobe in the corner */}
      <Box p={[9.2, 1.9, HZ2 - 0.2]} s={[1.4, 0.04, 0.28]} c={KAYU} />
      {['#c0392b', '#2e86c1', '#f1c40f', '#7d3c98'].map((c, i) => <Box key={c} p={[8.7 + i * 0.32, 1.98, HZ2 - 0.2]} s={[0.28, 0.12, 0.24]} c={c} r={0.95} />)}
      <Box p={[11.4, 1.2, HZ2 - 0.5]} s={[1.0, 1.8, 0.7]} c="#8a5a36" r={0.8} />
    </group>
  );
};
// the window: wooden frame, the iron bars (teralis) outside, open shutters folded against the wall
const Jendela: React.FC = () => {
  const yc = (WY1 + WY2) / 2, h = WY2 - WY1;
  return (
    <group>
      {[WY1, WY2].map((y) => <Box key={y} p={[HX, y, WZ]} s={[0.2, 0.08, WW + 0.1]} c={KAYU} r={0.75} />)}
      {[1, -1].map((k) => <Box key={k} p={[HX, yc, WZ + k * (WW / 2 + 0.02)]} s={[0.2, h, 0.08]} c={KAYU} r={0.75} />)}
      <Box p={[HX + 0.12, WY1 - 0.02, WZ]} s={[0.2, 0.05, WW + 0.25]} c="#6b4a2c" />
      {[-0.66, -0.33, 0, 0.33, 0.66].map((dz) => (
        <mesh key={dz} position={[HX - 0.1, yc, WZ + dz]}><cylinderGeometry args={[0.011, 0.011, h, 6]} /><meshStandardMaterial color="#1d1f22" metalness={0.5} roughness={0.5} /></mesh>
      ))}
      {[WY1 + 0.35, WY2 - 0.35].map((y) => <Box key={y} p={[HX - 0.1, y, WZ]} s={[0.014, 0.022, WW]} c="#1d1f22" m={0.5} r={0.5} shadow={false} />)}
      {[1, -1].map((k) => <Box key={`s${k}`} p={[HX - 0.1, yc, WZ + k * (WW / 2 + 0.5)]} s={[0.04, h, 0.85]} c="#5f8f6a" r={0.8} />)}
    </group>
  );
};
// the sewing table under the window: machine, the batik on it, the glass and scissors, the stool
export const Meja: React.FC<MejaOpts> =
  ({getar = 0, tl = 0, jarum = 0, putus = 0, jahit = 1, belok = 0.55, ikut}) => {
    const [jx, jz] = jahitanAt(jahit, belok);
    const kain: V3 = ikut ? [MESIN[0] - jx + 0.13, MEJA_Y + 0.004, MESIN[2] + 0.2 - jz] : [6.55, MEJA_Y + 0.004, WZ + 0.1];
    return (
    <group>
      <Box p={[6.48, MEJA_Y - 0.02, WZ]} s={[0.72, 0.04, 1.5]} c="#8a5a36" r={0.7} />
      {[[6.2, -0.68], [6.76, -0.68], [6.2, 0.68], [6.76, 0.68]].map(([x, dz], i) => <Box key={i} p={[x, (HF + MEJA_Y) / 2, WZ + dz]} s={[0.05, MEJA_Y - HF, 0.05]} c="#6b4a2c" />)}
      <group position={MESIN}><Mesin jarum={jarum} putus={putus} tl={tl} roda={tl * 6} /></group>
      <group position={kain}>
        <Batik />
        <group position={[-0.13, 0, 0.0]}><Jahitan n={jahit} belok={belok} /></group>
      </group>
      <group position={[6.6, MEJA_Y, WZ - 0.58]}><GelasGunting getar={getar} tl={tl} /></group>
      {/* the stool */}
      <Box p={[JAHIT[0] + 0.05, HF + 0.44, JAHIT[2]]} s={[0.42, 0.05, 0.42]} c="#7a5232" />
      {[[0.17, 0.17], [-0.17, 0.17], [0.17, -0.17], [-0.17, -0.17]].map(([dx, dz], i) => <Box key={i} p={[JAHIT[0] + 0.05 + dx, HF + 0.21, JAHIT[2] + dz]} s={[0.04, 0.42, 0.04]} c="#6b4a2c" />)}
    </group>
    );
  };

// ------------------------------------------------------------------ outside: neighbours, the strip by the line, bamboo, footpath
export const Tetangga: React.FC = () => (
  <group>
    {[[-84, '#e9dcc3'], [-75.5, '#f3e3a8']].map(([z, c]) => (
      <group key={z as number}>
        <Box p={[9.3, 1.5, z as number]} s={[6.4, 3, 6.6]} c={c as string} r={0.95} />
        {[1, -1].map((k) => <Box key={k} p={[9.3, 3.55, (z as number) + k * 1.9]} s={[7, 0.12, 4.2]} rot={[k * 0.5, 0, 0]} c="#8a5a3c" r={0.85} />)}
        <Box p={[6.08, 1.7, (z as number) + 1.2]} s={[0.04, 0.9, 1.1]} c="#2c3a46" r={0.3} />
        <Box p={[6.08, 1.0, (z as number) - 1.8]} s={[0.04, 2.0, 0.85]} c="#6b4a2c" r={0.8} />
      </group>
    ))}
  </group>
);
// the bamboo clumps hiding the line: culms leaning out, leaf sprays; getar: shaking (the horn's blast)
export const RUMPUN: {p: V3; n: number; h: number; lean: number}[] = [
  {p: [3.9, 0, -119.5], n: 12, h: 9.5, lean: -0.5}, {p: [6.3, 0, -123], n: 11, h: 10.5, lean: -0.3}, {p: [3.6, 0, -128.5], n: 13, h: 11, lean: -0.55},
  {p: [6.0, 0, -132], n: 12, h: 10, lean: -0.35}, {p: [3.4, 0, -137], n: 12, h: 10.5, lean: -0.5}, {p: [5.8, 0, -141], n: 10, h: 9, lean: -0.3},
  {p: [-8.6, 0, -121], n: 11, h: 10, lean: 0.45}, {p: [-8.2, 0, -130], n: 12, h: 11, lean: 0.5}, {p: [-8.8, 0, -139], n: 11, h: 9.5, lean: 0.45},
];
const DAUN = ['#4f8a2c', '#6aa33a', '#3f7a26', '#7fb04a'];
export const Bambu: React.FC<{tl: number; getar?: number; rumpun?: typeof RUMPUN}> = ({tl, getar = 0, rumpun = RUMPUN}) => (
  <group>
    {rumpun.map((r, ci) => (
      <group key={ci} position={r.p}>
        {Array.from({length: r.n}, (_, i) => {
          const a = rand(ci * 31 + i) * Math.PI * 2, d = 0.15 + rand(ci * 17 + i) * 0.55, h = r.h * (0.7 + rand(ci * 7 + i) * 0.35);
          const base: V3 = [Math.cos(a) * d, 0, Math.sin(a) * d];
          const tx = base[0] * 3.5 + r.lean * h * 0.45, tz = base[2] * 3 + (rand(ci + i * 3) - 0.5) * 2.5;
          const sw = Math.sin(tl * 1.3 + i) * 0.15 + getar * 0.25 * Math.sin(tl * 38 + i * 2);
          const tip: V3 = [tx + sw, h, tz];
          const c = i % 3 ? '#8fae4a' : '#b5b850';
          return (
            <group key={i}>
              <Rod a={base} b={tip} r={0.055 - (i % 3) * 0.008} c={c} ro={0.5} />
              {[0.45, 0.62, 0.78, 0.92].map((k, j) => {
                const p: V3 = [base[0] + (tip[0] - base[0]) * k, h * k, base[2] + (tip[2] - base[2]) * k];
                const sh = getar * 0.12 * Math.sin(tl * 45 + i + j * 2);
                return (
                  <mesh key={j} position={[p[0] + sh + (rand(i * 5 + j) - 0.5) * 0.8, p[1] + sh * 0.5, p[2] + (rand(i * 9 + j) - 0.5) * 0.8]}
                    rotation={[rand(j + i) * 2 + sh * 3, rand(i * 3 + j) * 3, sh * 2]} scale={[1.3, 0.45, 0.9]}>
                    <icosahedronGeometry args={[0.55 + k * 0.45, 0]} /><meshStandardMaterial color={DAUN[(i + j + ci) % 4]} roughness={0.9} flatShading />
                  </mesh>
                );
              })}
            </group>
          );
        })}
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[1.4, 16]} /><meshStandardMaterial color="#8a7a4a" roughness={1} /></mesh>
      </group>
    ))}
  </group>
);
// the earthen footpath along x over both tracks at FZ, planks between the rails, weeds; no gates, no keeper
export const Setapak: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6, 0.035, FZ]} receiveShadow><planeGeometry args={[22, 1.5]} /><meshStandardMaterial color="#8d6c46" roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-12, 0.035, FZ]} receiveShadow><planeGeometry args={[10, 1.4]} /><meshStandardMaterial color="#8d6c46" roughness={1} /></mesh>
    {[0, JALUR2].map((x) => [-0.42, 0, 0.42].map((dz) => <Box key={`${x}${dz}`} p={[x, 0.45, FZ + dz]} s={[1.32, 0.06, 0.36]} c={dz ? '#7a6044' : '#6e563c'} r={1} />))}
    {[1, 2.4, -7, -2.3].map((x) => <Box key={x} p={[x, 0.2, FZ]} s={[1.5, 0.4, 1.5]} rot={[0, 0, x > 0 ? 0.18 : -0.18]} c="#86684a" r={1} />)}
    {Array.from({length: 60}, (_, i) => {
      const x = 15 - rand(i + 3) * 30, z = FZ + (i % 2 ? 1 : -1) * (0.85 + rand(i + 7) * 2.4);
      if (Math.abs(x) < 1.6 || Math.abs(x - JALUR2) < 1.6) return null;
      return <mesh key={i} position={[x, 0.15, z]} scale={[1, 0.3 + rand(i + 11) * 0.4, 1]}><coneGeometry args={[0.18, 1, 5]} /><meshStandardMaterial color={DAUN[i % 4]} roughness={1} /></mesh>;
    })}
  </group>
);
// the strip of bare earth between the houses and the line, a few weeds and a low wooden fence by the track
export const Halaman: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6.5, 0.02, -100]} receiveShadow><planeGeometry args={[9, 50]} /><meshStandardMaterial color="#8a7a56" roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[11, 0.03, -110]} receiveShadow><planeGeometry args={[14, 12]} /><meshStandardMaterial color="#7c8a4a" roughness={1} /></mesh>
    {Array.from({length: 40}, (_, i) => (
      <mesh key={i} position={[3 + rand(i + 1) * 8, 0.12, -114 + rand(i + 2) * 40]} scale={[1, 0.25 + rand(i) * 0.3, 1]}><coneGeometry args={[0.16, 1, 5]} /><meshStandardMaterial color={DAUN[i % 4]} roughness={1} /></mesh>
    )).filter((_, i) => { const x = 3 + rand(i + 1) * 8, z = -114 + rand(i + 2) * 40; return !(x > 5.8 && x < 12.4 && z > -103.2 && z < -91.8); })}
    {/* a banana tree and a water jar by the house */}
    <mesh position={[12.9, 1.2, -103.5]}><cylinderGeometry args={[0.12, 0.16, 2.4, 8]} /><meshStandardMaterial color="#7a8a4a" roughness={0.9} /></mesh>
    {[0, 1.3, 2.5, 3.8, 5].map((a) => <Box key={a} p={[12.9 + Math.cos(a) * 0.6, 2.4, -103.5 + Math.sin(a) * 0.6]} s={[1.3, 0.04, 0.35]} rot={[0, -a, 0.4]} c="#5f9a34" r={0.9} />)}
    <mesh position={[12.6, 0.3, -99]}><cylinderGeometry args={[0.28, 0.22, 0.6, 14]} /><meshStandardMaterial color="#a0522d" roughness={0.9} /></mesh>
  </group>
);
export const Tempat: React.FC<{tl: number; angin?: number; lampu?: boolean; getar?: number; bambu?: boolean; setapak?: boolean; meja?: MejaOpts; kal?: KalOpts}> =
  ({tl, angin, lampu, getar = 0, bambu = true, setapak = true, meja, kal}) => (
    <group>
      <RumahRatna tl={tl} angin={angin} lampu={lampu} meja={meja} kal={kal} />
      <Tetangga />
      <Halaman />
      <Papan getar={getar} tl={tl} />
      {bambu && <Bambu tl={tl} getar={getar} />}
      {setapak && <Setapak />}
    </group>
  );

// ------------------------------------------------------------------ the cilok cart and Yanto's headset
// a blue cilok cart (front towards -x, the push handle at +x), a glass case with a steaming pot, a small umbrella
export const Gerobak: React.FC<{tl: number; roda?: number}> = ({tl, roda = 0}) => (
  <group>
    <Box p={[0, 0.78, 0]} s={[1.15, 0.55, 0.62]} c="#1e6fd9" r={0.45} />
    <Box p={[-0.58, 0.78, 0]} s={[0.02, 0.4, 0.5]} c="#f4f4f4" r={0.6} />
    <Box p={[-0.59, 0.78, 0]} s={[0.02, 0.1, 0.5]} c="#e53935" r={0.6} shadow={false} />
    <Box p={[0, 1.07, 0]} s={[1.2, 0.04, 0.66]} c="#f2f2f2" r={0.5} />
    <Box p={[-0.1, 1.28, 0]} s={[0.85, 0.38, 0.5]} c="#dff1f8" r={0.05} />
    <mesh position={[0.2, 1.25, 0]}><cylinderGeometry args={[0.15, 0.15, 0.3, 16]} /><meshStandardMaterial color="#c9ccd0" metalness={0.8} roughness={0.25} /></mesh>
    {[0, 1, 2].map((i) => <mesh key={i} position={[-0.25 + i * 0.12, 1.18, 0.05 * (i - 1)]}><sphereGeometry args={[0.04, 8, 6]} /><meshStandardMaterial color="#e8dcc0" roughness={0.8} /></mesh>)}
    {[0, 1, 2].map((i) => {
      const ph = (tl * 0.7 + i / 3) % 1;
      return <mesh key={`u${i}`} position={[0.2 + Math.sin(tl * 2 + i) * 0.05, 1.5 + ph * 0.5, 0]} scale={0.06 + ph * 0.12}><sphereGeometry args={[1, 8, 6]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.35 * (1 - ph)} depthWrite={false} /></mesh>;
    })}
    {/* the umbrella */}
    <mesh position={[0.45, 1.75, 0]}><cylinderGeometry args={[0.015, 0.015, 1.4, 6]} /><meshStandardMaterial color="#666" metalness={0.5} /></mesh>
    <mesh position={[0.45, 2.48, 0]}><coneGeometry args={[0.6, 0.3, 8, 1, true]} /><meshStandardMaterial color="#f4511e" roughness={0.7} side={2} /></mesh>
    <mesh position={[0.45, 2.49, 0]} rotation={[0, Math.PI / 8, 0]} scale={[1.01, 1, 1.01]}><coneGeometry args={[0.6, 0.3, 8, 1, true, 0, Math.PI / 4]} /><meshStandardMaterial color="#fdd835" roughness={0.7} side={2} /></mesh>
    <mesh position={[0.45, 2.49, 0]} rotation={[0, Math.PI / 8 + Math.PI, 0]} scale={[1.01, 1, 1.01]}><coneGeometry args={[0.6, 0.3, 8, 1, true, 0, Math.PI / 4]} /><meshStandardMaterial color="#fdd835" roughness={0.7} side={2} /></mesh>
    {/* the wheels, a front stand, the handle */}
    {/* roda > 0 rolls the cart forward (-x); the tyre stands upright in the xy plane, its axle along z */}
    {[0.34, -0.34].map((z) => (
      <group key={z} position={[-0.1, 0.3, z]} rotation={[0, 0, roda]}>
        <mesh><torusGeometry args={[0.27, 0.03, 6, 20]} /><meshStandardMaterial color="#1b1b1b" roughness={0.8} /></mesh>
        {[0, 1, 2].map((k) => <Box key={k} p={[0, 0, 0]} s={[0.5, 0.012, 0.012]} rot={[0, 0, k * 1.05]} c="#aaa" shadow={false} />)}
      </group>
    ))}
    <Box p={[-0.5, 0.25, 0]} s={[0.04, 0.5, 0.04]} c="#333" />
    {[0.26, -0.26].map((z) => <Rod key={z} a={[0.55, 0.95, z]} b={[0.98, 1.04, z]} r={0.018} c="#555" m={0.5} />)}
    <Rod a={[0.98, 1.04, -0.3]} b={[0.98, 1.04, 0.3]} r={0.022} c="#222" />
  </group>
);
// big over-ear headphones on a head (in the person's frame, head centre hc); leher = slipped down round the neck
export const Headset: React.FC<{hc: V3; leher?: number}> = ({hc, leher = 0}) => {
  const y = mix(hc[1] + 0.0, hc[1] - 0.3, leher), z = mix(hc[2], hc[2] + 0.05, leher), r = mix(0.28, 0.2, leher), tilt = mix(0, -1.35, leher);
  return (
    <group position={[hc[0], y, z]} rotation={[tilt, 0, 0]}>
      <mesh rotation={[0, 0, 0]}><torusGeometry args={[r, 0.028, 8, 24, Math.PI]} /><meshStandardMaterial color="#1b1b1b" roughness={0.4} /></mesh>
      {[1, -1].map((k) => (
        <group key={k} position={[k * r, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
          <mesh><cylinderGeometry args={[0.11, 0.11, 0.08, 16]} /><meshStandardMaterial color="#d32f2f" roughness={0.35} metalness={0.2} /></mesh>
          <mesh position={[0, -k * 0.045, 0]}><cylinderGeometry args={[0.085, 0.085, 0.02, 16]} /><meshStandardMaterial color="#111" /></mesh>
        </group>
      ))}
    </group>
  );
};
// Yanto (cap, headset), drawn by the shot; goyang: swaying to the music (the body from the waist), leher: the headset
// round his neck; lompat: a startled hop
export const Yanto: React.FC<{s: ShotIn; pose: string; expr: string; p: V3; ry: number; goyang?: number; leher?: number; lompat?: number; tilt?: number; u?: number}> =
  ({s, pose, expr, p, ry, goyang = 0, leher = 0, lompat = 0, tilt = 0, u = 0}) => {
    const f = Math.round(s.tl * 30), sw = goyang * Math.sin(s.tl * 9.5) * 0.12, nod = goyang * Math.max(Math.sin(s.tl * 19), 0) * 0.08;
    const hc = kepala(pose, f);
    return (
      <group position={[p[0], p[1] + lompat, p[2]]} rotation={[0, ry, 0]}>
        <group position={[0, 0.85, 0]} rotation={[tilt + nod, 0, sw]}>
          <group position={[0, -0.85, 0]}>
            <Warga hero={yantoOf(s)} pose={pose} expr={expr} frame={f} u={u} />
            <Headset hc={[hc[0], hc[1] + 0.03, hc[2]]} leher={leher} />
          </group>
        </group>
      </group>
    );
  };
export {Orang, cl, mix, mixV, tangan, kepala};

// ------------------------------------------------------------------ the shot
export const papan_s35_belakang_rumah = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    // the train: the nose passes the board ~0.65 s in; the board trembles while it runs past
    const f = 76 + 24 * tl, by = PAPAN[2], near = cl(1 - Math.abs(-f - by) / 60);
    const getar = f > 92 ? 1 : 0;
    return {
      cam: mixV([5.9, 0.5, -103.4], [5.6, 0.6, -104.0], u), at: mixV([0.4, 2.0, -107.6], [0.4, 2.05, -108.8], u), fov: 50, shake: 0.006 * getar, ...lewat(f),
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} getar={getar} />
          <Terompet f={f} />
          {near > 0.1 && <Gelombang p={[0.35, 4.6, -f + 1.5]} ry={Math.PI} tl={tl} k={near} besar={2.5} />}
        </group>
      ),
    };
  }
  // beat 1: inside the sewing room, the lens creeping towards the barred window, the board outside beyond the bars
  return {
    cam: mixV([7.3, 1.9, -95.3], [7.0, 1.85, -95.95], u), at: mixV([2.6, 0.55, -106], [2.5, 0.6, -106], u), fov: mix(46, 40, u),
    benda: (
      <group>
        <Langit />
        <Tempat tl={tl} angin={0.9} />
      </group>
    ),
  };
};
