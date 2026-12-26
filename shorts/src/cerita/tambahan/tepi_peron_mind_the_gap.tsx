import {useMemo} from 'react';
import * as THREE from 'three';
import {V3, rand} from '../../kit3d/core';
import {KeretaIndonesia} from '../../kit3d/kereta/armada';
import {Pemeran} from '../../kit3d/tokoh/pemeran';
import {ShotIn, ShotOut} from '../shots';
import {F_HENTI, LEBAR, P, Q, R, YP, kanvas, jalur, pita, ryKeRel, ryTangen, tepi} from './nenek_tongkat_ujung_peron';

// A curved underground platform in London (no logos, no station name): the same bend as the story's station
// (nenek_tongkat_ujung_peron's line and edge), but deep in a tiled tube tunnel. beat 1: low at the curved edge, the
// big white words MIND THE GAP painted along it, and a straight train stopped beside it, a wide gap at its doors.
const OXL = -1700, OZL = 660;
const WL = (p: V3): V3 => [p[0] + OXL, p[1], p[2] + OZL];
const SA = -150, SB = 60, DIND = 5.0, VY = YP + 2.1;
const tegel = () => kanvas(256, 256, (g) => {
  g.fillStyle = '#9c9686'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const v = 222 + rand(i * 9 + j) * 18; g.fillStyle = `rgb(${v},${v - 6},${v - 22})`; g.fillRect(i * 32 + 1.5, j * 64 + 1.5, 29, 61); }
}, [1, 1]);
const tulisan = () => kanvas(1024, 128, (g) => {
  g.clearRect(0, 0, 1024, 128);
  g.fillStyle = '#ffffff'; g.font = 'bold 104px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('MIND THE GAP', 512, 68);
}, [1, 1]);
const Terowongan: React.FC = () => {
  const T = useMemo(() => ({tegel: tegel(), tulisan: tulisan()}), []);
  const geo = useMemo(() => {
    const busur = (s: number): [number, number][] => {
      const a = tepi(s) + DIND, b = -3.4, c = (a + b) / 2, r = (a - b) / 2;
      return [[a, YP], [a, VY], ...Array.from({length: 17}, (_, i) => { const t = (i / 16) * Math.PI; return [c + r * Math.cos(t), VY + r * 0.6 * Math.sin(t)] as [number, number]; }), [b, VY], [b, 0]];
    };
    return {
      busur: pita(SA, SB, 2, busur, 0.5),
      atas: pita(SA, SB, 1, (s) => [[tepi(s), YP], [tepi(s) + DIND, YP]], 0.5),
      muka: pita(SA, SB, 1, (s) => [[tepi(s) + 0.25, 0.15], [tepi(s) + 0.25, YP - 0.1], [tepi(s), YP - 0.1], [tepi(s), YP]], 0.5),
      garis: pita(SA, SB, 1, (s) => [[tepi(s) + 0.7, YP + 0.005], [tepi(s) + 0.8, YP + 0.005]], 1),
      putih: pita(SA, SB, 1, (s) => [[tepi(s), YP + 0.004], [tepi(s) + 0.09, YP + 0.004]], 1),
      pita: pita(SA, SB, 1, (s) => [[tepi(s) + DIND - 0.01, YP + 1.1], [tepi(s) + DIND - 0.01, YP + 1.45]], 1),
      lantai: pita(SA, SB, 2, () => [[-3.4, 0.02], [tepi(0) + 0.3, 0.02]], 0.5),
      rel: [-0.75, 0.75].map((o) => pita(SA, SB, 2, () => [[o - 0.036, 0.5], [o + 0.036, 0.5]], 1)),
    };
  }, []);
  const huruf = useMemo(() => Array.from({length: 30}, (_, i) => -80 + i * 4.5).map((s) => ({p: P(s, 0.33, YP + 0.008), ry: ryTangen(s)})), []);
  return (
    <group>
      <mesh geometry={geo.busur} receiveShadow castShadow><meshStandardMaterial map={T.tegel} roughness={0.35} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.pita}><meshStandardMaterial color="#8a1f26" roughness={0.4} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.atas} receiveShadow><meshStandardMaterial color="#5a5550" roughness={0.85} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.muka} receiveShadow><meshStandardMaterial color="#3e3b37" roughness={0.9} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.putih}><meshStandardMaterial color="#eeeeea" roughness={0.6} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.garis}><meshStandardMaterial color="#f2c214" roughness={0.6} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.lantai} receiveShadow><meshStandardMaterial color="#2a2826" roughness={1} side={THREE.DoubleSide} /></mesh>
      {huruf.map((h, i) => <mesh key={i} position={h.p} rotation={[-Math.PI / 2, 0, h.ry - Math.PI / 2]}><planeGeometry args={[3.0, 0.4]} /><meshBasicMaterial map={T.tulisan} transparent toneMapped={false} /></mesh>)}
      {/* the rails on concrete, the dark ends of the tunnel */}
      {geo.rel.map((g, k) => <mesh key={k} geometry={g}><meshStandardMaterial color="#c9ccd0" metalness={0.9} roughness={0.25} side={THREE.DoubleSide} /></mesh>)}
      {[SA, SB].map((s) => <mesh key={s} position={Q(s, (tepi(s) + DIND - 3.4) / 2, 3)} rotation={[0, ryTangen(s), 0]}><planeGeometry args={[14, 10]} /><meshBasicMaterial color="#050505" side={THREE.DoubleSide} /></mesh>)}
      {/* lamps along the top of the platform wall */}
      {Array.from({length: 14}, (_, k) => -90 + k * 9).map((s, i) => (
        <group key={s}>
          <mesh position={P(s, DIND - 0.5, VY + 0.9)} rotation={[0, ryTangen(s), 0]}><boxGeometry args={[0.12, 0.06, 1.6]} /><meshStandardMaterial color="#fffaf0" emissive="#fff2cc" emissiveIntensity={2.5} toneMapped={false} /></mesh>
          {i % 2 === 0 && <pointLight position={P(s, DIND - 1.5, VY + 0.6)} intensity={22} distance={14} decay={1.6} color="#fff0d0" />}
        </group>
      ))}
      <ambientLight intensity={0.15} color="#ffe2b8" />
    </group>
  );
};

export const tepi_peron_mind_the_gap = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, frame = Math.round(tl * 30), expr = s.opsi.expr ?? 'biasa';
  const sc = -42 + 1.0 * u, cam = P(sc, 1.05, YP + 0.95), at = P(sc + 7, -0.7, YP + 0.45);
  void R; void LEBAR;
  return {
    cam: WL(cam), at: WL(at), fov: 50, dalam: true,
    benda: (
      <group position={WL([0, 0, 0])}>
        <Terowongan />
        <KeretaIndonesia jenis="mrt" path={jalur} front={F_HENTI} frame={frame} n={4} />
        {/* a few people waiting back by the wall */}
        {([[-28, 3.4, 'pekerja_kantoran'], [-25, 3.9, 'gadis'], [-21.5, 3.2, 'bapak'], [-17, 3.7, 'pemuda']] as const).map(([sp, o, siapa], i) => (
          <Pemeran key={i} siapa={siapa} pose={i % 2 ? 'menelepon' : 'berdiri'} expr={expr} frame={frame + i * 11} position={P(sp, o)} rotationY={ryKeRel(sp) + 0.3} />
        ))}
      </group>
    ),
  };
};
