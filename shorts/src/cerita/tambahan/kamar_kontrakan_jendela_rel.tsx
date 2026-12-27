import {useLayoutEffect, useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, V3} from '../../kit3d/core';
import {Bangunan} from '../../kit3d/bangunan';
import {JenisKereta, KeretaIndonesia, panjangKereta} from '../../kit3d/kereta/armada';
import {poseAt, Pose} from '../../kit3d/person';
import {Ruang} from '../../kit3d/ruang';
import {PEMERAN} from '../../kit3d/tokoh/pemeran';
import {Warga} from '../../kit3d/tokoh/warga';
import {path1} from '../../mekanisme/duniaKereta';
import {ShotIn, ShotOut} from '../shots';

// The night of the tail lamps (also the shared pieces of the shots after it): a row of rented rooms (kontrakan petak)
// east of track 1 at z -30..-95, their backs to the line, and the hero's room among them (Ruang kamar standing in the
// world, its window looking straight at the track); a small station further south (platform x 1.75-6.9, z -165..-103,
// top 0.45; its little building with steps, an iron fence along the platform's back); a container train on track 1
// whose last wagon carries two red battery lanterns, or none, or (by day) two red boards.

// ------------------------------------------------------------------ night
// Dims the world's sun, sky and ambient light while mounted (put back when the shot ends), darkens the fog, and hangs a
// night sky with stars inside the day's. terang: how much moonlight.
export const Malam: React.FC<{terang?: number}> = ({terang = 1}) => {
  const {scene} = useThree();
  useLayoutEffect(() => {
    const simpan: {l: THREE.Light; i: number; c: THREE.Color}[] = [];
    scene.traverse((o) => {
      if (o instanceof THREE.DirectionalLight || o instanceof THREE.HemisphereLight || o instanceof THREE.AmbientLight) {
        simpan.push({l: o, i: o.intensity, c: o.color.clone()});
        const k = o instanceof THREE.DirectionalLight ? 0.05 : o instanceof THREE.HemisphereLight ? 0.16 : 0.12;
        o.intensity = o.intensity * k * terang;
        o.color.set(o instanceof THREE.DirectionalLight ? '#9fb6ff' : '#b8c8ff');
      }
    });
    const fog = scene.fog as THREE.Fog | null, kabut = fog ? {c: fog.color.clone(), near: fog.near, far: fog.far} : null;
    if (fog) { fog.color.set('#0a1020'); fog.near = 60; fog.far = 650; }
    return () => {
      for (const s of simpan) { s.l.intensity = s.i; s.l.color.copy(s.c); }
      if (fog && kabut) { fog.color.copy(kabut.c); fog.near = kabut.near; fog.far = kabut.far; }
    };
  }, [scene, terang]);
  const langit = useMemo(() => {
    const g = new THREE.SphereGeometry(985, 32, 16), pos = g.attributes.position, col: number[] = [];
    const atas = new THREE.Color('#03050c'), cakrawala = new THREE.Color('#1b2744'), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) { c.copy(cakrawala).lerp(atas, Math.pow(Math.max(pos.getY(i) / 985, 0), 0.45)); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const b = new THREE.BufferGeometry(), p: number[] = [];
    for (let i = 0; i < 420; i++) {
      const a = Math.sin(i * 12.9898) * 43758.5453, u = a - Math.floor(a), v = (Math.sin(i * 78.233) * 12345.678) % 1, th = u * Math.PI * 2, ph = 0.08 + Math.abs(v) * 1.35;
      p.push(Math.cos(th) * Math.cos(ph) * 960, Math.sin(ph) * 960, Math.sin(th) * Math.cos(ph) * 960);
    }
    b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    return {g, b};
  }, []);
  return (
    <group>
      <mesh geometry={langit.g}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} /></mesh>
      <points geometry={langit.b}><pointsMaterial color="#dfe8ff" size={1.6} sizeAttenuation={false} fog={false} transparent opacity={0.8} /></points>
      <mesh position={[-420, 520, -700]}><sphereGeometry args={[16, 20, 14]} /><meshBasicMaterial color="#f4f1e0" fog={false} toneMapped={false} /></mesh>
    </group>
  );
};

// a soft glow round a light (a sprite: the same from every side)
let TEX: THREE.Texture | null = null;
const tekstur = () => {
  if (TEX) return TEX;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,0.75)'); r.addColorStop(0.45, 'rgba(255,255,255,0.18)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  TEX = new THREE.CanvasTexture(c);
  return TEX;
};
export const Cahaya: React.FC<{p: V3; c: string; s: number; o?: number}> = ({p, c, s, o = 1}) => (
  <sprite position={p} scale={[s, s, 1]} renderOrder={5}>
    <spriteMaterial map={tekstur()} color={c} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} fog={false} />
  </sprite>
);
// a lamp: its glowing bulb, the glow and a light
export const Lampu: React.FC<{p: V3; c?: string; i?: number; jarak?: number; s?: number}> = ({p, c = '#ffd08a', i = 40, jarak = 22, s = 1.6}) => (
  <group>
    <mesh position={p}><sphereGeometry args={[0.13, 12, 8]} /><meshBasicMaterial color={c} toneMapped={false} /></mesh>
    <Cahaya p={p} c={c} s={s} o={0.8} />
    {i > 0 && <pointLight position={[p[0], p[1] - 0.25, p[2]]} intensity={i} distance={jarak} decay={1.6} color={c} />}
  </group>
);
// a spotlight aimed at a point (headlight, torch)
export const Sorot: React.FC<{p: V3; ke: V3; c?: string; i: number; sudut?: number; jarak?: number}> = ({p, ke, c = '#fff1c8', i, sudut = 0.35, jarak = 40}) => {
  const l = useMemo(() => new THREE.SpotLight(), []);
  l.position.set(...p); l.target.position.set(...ke); l.color.set(c); l.intensity = i; l.angle = sudut; l.penumbra = 0.55; l.distance = jarak; l.decay = 1.4;
  l.target.updateMatrixWorld();
  return <><primitive object={l} /><primitive object={l.target} /></>;
};
// the visible cone of a beam in the night air, from p towards ke
export const Berkas: React.FC<{p: V3; ke: V3; r: number; o?: number; c?: string}> = ({p, ke, r, o = 0.14, c = '#fff3d0'}) => {
  const d = new THREE.Vector3(ke[0] - p[0], ke[1] - p[1], ke[2] - p[2]), L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
  return (
    <group position={p} quaternion={q}>
      {[1, 0.6].map((k, i) => (
        <mesh key={i} position={[0, -L / 2, 0]} renderOrder={4}>
          <coneGeometry args={[r * k, L, 24, 1, true]} />
          <meshBasicMaterial color={c} transparent opacity={o * (i ? 1.3 : 1)} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} fog={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

// ------------------------------------------------------------------ a character's right hand, worked out from the same
// joint chain the figure is drawn with (kit3d/tokoh/tokoh.tsx), for a thing held in it (bawa off)
export const tanganKanan = (siapa: string, pose: string, frame: number, sendi: Partial<Pose>, pos: V3, ry: number): {p: V3; d: V3} => {
  const r = (PEMERAN as Record<string, {tinggi?: number; bahu?: number; bungkuk?: number; gemuk?: number}>)[siapa] ?? {};
  const p = {...poseAt(pose, frame), ...sendi}, bk = r.bungkuk ?? 0, lebar = Math.max(r.gemuk ?? 0, 0) * 1.6, badanX = 0.18 * (r.bahu ?? 1);
  const [a, b] = p.sh[1], sh = [a - bk, b + (Math.abs(a) < 1 && b < 1 ? lebar : 0)], lean = (p.lean ?? 0) + bk, y0 = p.y ?? 0;
  const rot = (x: number, z = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, 0, z)), geser = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);
  const M = new THREE.Matrix4().makeTranslation(...pos).multiply(new THREE.Matrix4().makeRotationY(ry)).multiply(new THREE.Matrix4().makeScale(r.tinggi ?? 1, r.tinggi ?? 1, r.tinggi ?? 1))
    .multiply(geser(0, 0.82 + y0, 0)).multiply(rot(lean)).multiply(geser(-badanX, 0.402, -0.004)).multiply(rot(sh[0], -(sh[1] + 0.06))).multiply(geser(0, -0.255, 0)).multiply(rot(p.el[1])).multiply(geser(0, -0.305, 0));
  const v = new THREE.Vector3().setFromMatrixPosition(M), d = new THREE.Vector3(0, -1, 0).transformDirection(M);
  return {p: [v.x, v.y, v.z], d: [d.x, d.y, d.z]};
};

// ------------------------------------------------------------------ the train and its tail
export const JENIS: JenisKereta = 'peti_kemas';
export const N_GERBONG = 8;
export const PANJANG = panjangKereta(JENIS, N_GERBONG);
// the front (s along path1) that puts the tail of a train at world z
export const depanUntuk = (ekorZ: number, jenis: JenisKereta = JENIS, n = N_GERBONG) => panjangKereta(jenis, n) - ekorZ;
export const LAMPU_X = 1.05, LAMPU_Y = 1.85;  // the lantern brackets on a last vehicle's end, either side
// a battery tail lantern: red glass all round under a black cap, a wire handle; nyala = lit
export const Lentera: React.FC<{p: V3; nyala: number; besar?: number; cahaya?: boolean}> = ({p, nyala, besar = 1, cahaya = true}) => (
  <group position={p}>
    <mesh position={[0, 0, 0]}><cylinderGeometry args={[0.085, 0.085, 0.16, 16]} /><meshStandardMaterial color={nyala > 0 ? '#ff2a1a' : '#5a1410'} emissive="#ff1a0a" emissiveIntensity={nyala * 3} roughness={0.3} toneMapped={nyala <= 0} /></mesh>
    <mesh position={[0, 0.1, 0]}><cylinderGeometry args={[0.07, 0.095, 0.05, 16]} /><meshStandardMaterial color="#17181b" metalness={0.4} roughness={0.5} /></mesh>
    <mesh position={[0, -0.095, 0]}><cylinderGeometry args={[0.095, 0.095, 0.035, 16]} /><meshStandardMaterial color="#17181b" metalness={0.4} roughness={0.5} /></mesh>
    <mesh position={[0, 0.17, 0]}><torusGeometry args={[0.05, 0.007, 6, 14, Math.PI]} /><meshStandardMaterial color="#888d92" metalness={0.7} /></mesh>
    {nyala > 0 && cahaya && <>
      <Cahaya p={[0, 0, 0]} c="#ff2a14" s={1.1 * besar} o={nyala} />
      <Cahaya p={[0, 0, 0]} c="#ff6a50" s={0.35 * besar} o={nyala} />
      <pointLight intensity={1.4 * nyala} distance={5} decay={1.6} color="#ff2a14" />
    </>}
  </group>
);
// the two brackets on the end of the last vehicle (tail z, facing +z), and what hangs on them
export type Buntut = 'nyala' | 'mati' | 'kosong' | 'papan';
export const BuntutKereta: React.FC<{z: number; mode: Buntut; besar?: number; kanan?: Buntut}> = ({z, mode, besar = 1, kanan}) => (
  <group>
    {[-1, 1].map((sx) => {
      const m = sx > 0 && kanan ? kanan : mode, x = sx * LAMPU_X;
      return (
        <group key={sx}>
          <Box p={[x, LAMPU_Y - 0.2, z + 0.06]} s={[0.05, 0.42, 0.05]} c="#b5bcc3" m={0.5} r={0.35} />
          <Box p={[x, LAMPU_Y + 0.2, z + 0.1]} s={[0.05, 0.03, 0.14]} c="#b5bcc3" m={0.5} r={0.35} />
          <Box p={[x, LAMPU_Y - 0.13, z + 0.14]} s={[0.16, 0.02, 0.16]} c="#b5bcc3" m={0.5} r={0.35} />
          <mesh position={[x, LAMPU_Y + 0.17, z + 0.16]}><torusGeometry args={[0.025, 0.006, 6, 12, Math.PI]} /><meshStandardMaterial color="#b5bcc3" metalness={0.5} roughness={0.35} /></mesh>
          {m === 'papan' && <group position={[x, LAMPU_Y - 0.05, z + 0.12]}>
            <mesh><circleGeometry args={[0.24, 28]} /><meshStandardMaterial color="#f4f4f0" side={THREE.DoubleSide} /></mesh>
            <mesh position={[0, 0, 0.005]}><circleGeometry args={[0.19, 28]} /><meshStandardMaterial color="#d3191c" side={THREE.DoubleSide} /></mesh>
          </group>}
          {(m === 'nyala' || m === 'mati') && <Lentera p={[x, LAMPU_Y, z + 0.16]} nyala={m === 'nyala' ? 1 : 0} besar={besar} />}
        </group>
      );
    })}
  </group>
);
// the container train on track 1 (its nose at s = front), its tail as `buntut` says; lampu: the locomotive's headlight
export const KeretaBarang: React.FC<{front: number; frame: number; buntut: Buntut; lampu?: boolean; besar?: number; jenis?: JenisKereta; n?: number; kanan?: Buntut}> =
  ({front, frame, buntut, lampu, besar, jenis = JENIS, n = N_GERBONG, kanan}) => {
    const ekor = panjangKereta(jenis, n) - front, z = -front;
    return (
      <group>
        <KeretaIndonesia jenis={jenis} path={path1} front={front} frame={frame} n={n} />
        <BuntutKereta z={ekor} mode={buntut} besar={besar} kanan={kanan} />
        {lampu && <>
          <Cahaya p={[0, 3.35, z - 0.15]} c="#fff4d6" s={3.2} />
          <Cahaya p={[0, 3.35, z - 0.15]} c="#ffffff" s={0.8} />
          <Sorot p={[0, 3.3, z - 0.3]} ke={[2.2, 1.0, z - 28]} i={260} sudut={0.42} jarak={70} />
        </>}
      </group>
    );
  };
export const EKOR = -108;  // where the stopped train's tail stands: the north end of the small station's platform

// ------------------------------------------------------------------ the rented rooms and the hero's room
export const KAMAR_P: V3 = [9, 0, -50];  // the room's centre (Ruang kamar, its window wall at x 7.1)
export const diKamar = (x: number, y: number, z: number): V3 => [KAMAR_P[0] + x, KAMAR_P[1] + y, KAMAR_P[2] + z];
export const JENDELA = {x: 7.1, z: -50.3, y1: 0.95, y2: 2.1, w: 1.3};
const TEMBOK = '#e8efe6';
// the notebook of tallies: open, n marks (groups of five), tutup 0-1 the left half folding over the right
const Turus: React.FC<{n: number; tumbuh?: number}> = ({n, tumbuh = 1}) => (
  <group>
    {Array.from({length: n}, (_, i) => {
      const g = Math.floor(i / 5), k = i % 5, baris = Math.floor(g / 3), kol = g % 3, x0 = -0.05 + kol * 0.045, z0 = -0.075 + baris * 0.032;
      const akhir = i === n - 1 ? tumbuh : 1;
      return k < 4
        ? <Box key={i} p={[x0 + k * 0.008, 0.0015, z0]} s={[0.0025, 0.002, 0.022 * akhir]} c="#1a1a1e" shadow={false} />
        : <Box key={i} p={[x0 + 0.012, 0.0018, z0]} s={[0.0025, 0.002, 0.034 * akhir]} c="#1a1a1e" rot={[0, 0.9, 0]} shadow={false} />;
    })}
  </group>
);
export const BukuTurus: React.FC<{p: V3; ry: number; n: number; tumbuh?: number; tutup?: number}> = ({p, ry, n, tumbuh, tutup = 0}) => (
  <group position={p} rotation={[0, ry, 0]}>
    <Box p={[0.08, 0.004, 0]} s={[0.16, 0.008, 0.22]} c="#f6f3e8" shadow={false} />
    <group position={[0.08, 0.009, 0]}><Turus n={Math.max(n - 15, 0)} tumbuh={n > 15 ? tumbuh : 1} /></group>
    {/* the hinge sits just above the right page's tallies, so the folded half lands on top of it, cover up */}
    <group position={[0, 0.01, 0]} rotation={[0, 0, -tutup * Math.PI]}>
      <Box p={[-0.08, -0.006, 0]} s={[0.16, 0.008, 0.22]} c="#f6f3e8" shadow={false} />
      <Box p={[-0.08, -0.011, 0]} s={[0.165, 0.004, 0.225]} c="#2f5f9c" shadow={false} />
      <group position={[-0.08, -0.001, 0]}><Turus n={Math.min(n, 15)} tumbuh={n <= 15 ? tumbuh : 1} /></group>
    </group>
    <Box p={[0, 0.003, 0]} s={[0.012, 0.01, 0.222]} c="#c9c4b4" shadow={false} />
  </group>
);
// the desk under the window (room frame): a laptop facing the chair, the notebook, a pencil; geser: the pencil pushed aside
export const Meja: React.FC<{n: number; tumbuh?: number; tutup?: number; pensil?: number; layar?: number}> = ({n, tumbuh, tutup = 0, pensil = 0, layar = 1}) => (
  <group position={KAMAR_P}>
    <Box p={[-1.62, 0.72, -0.15]} s={[0.5, 0.035, 0.95]} c="#a8703f" />
    {[-1, 1].map((a) => [-1, 1].map((b) => <Box key={`${a}${b}`} p={[-1.62 + a * 0.21, 0.36, -0.15 + b * 0.43]} s={[0.04, 0.72, 0.04]} c="#8a5a32" />))}
    <Box p={[-1.0, 0.23, -0.1]} s={[0.36, 0.46, 0.36]} c="#2f6fb5" r={0.6} />
    {/* the laptop: base, the screen tilted back towards the chair, its glow */}
    <Box p={[-1.6, 0.748, -0.45]} s={[0.24, 0.018, 0.32]} c="#3a3d42" m={0.4} />
    <group position={[-1.72, 0.757, -0.45]} rotation={[0, 0, -0.32]}>
      <Box p={[0, 0.11, 0]} s={[0.014, 0.22, 0.32]} c="#2a2d31" m={0.4} />
      <mesh position={[0.008, 0.11, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.29, 0.19]} /><meshBasicMaterial color="#a9c8f0" toneMapped={false} transparent opacity={0.4 + 0.6 * layar} /></mesh>
    </group>
    {layar > 0 && <pointLight position={[-1.45, 0.95, -0.4]} intensity={2.2 * layar} distance={3.2} decay={1.5} color="#b4ccff" />}
    <BukuTurus p={[-1.58, 0.74, 0.12]} ry={Math.PI / 2} n={n} tumbuh={tumbuh} tutup={tutup} />
    <group position={[-1.5 + pensil * 0.08, 0.745, 0.12 + pensil * 0.08]} rotation={[0, 0.4 + pensil * 0.9, Math.PI / 2]}>
      <mesh><cylinderGeometry args={[0.004, 0.004, 0.16, 6]} /><meshStandardMaterial color="#f2c230" /></mesh>
      <mesh position={[0, 0.088, 0]}><coneGeometry args={[0.004, 0.016, 6]} /><meshStandardMaterial color="#e8c9a0" /></mesh>
    </group>
  </group>
);
// the outside of the hero's room (the room itself is seen only from inside): its back wall to the track with the window
// hole, a glass pane (kaca: reflections of what passes, 0-1), the side walls and the roof
const Kulit: React.FC<{pantul?: number; pantulGeser?: number}> = ({pantul = 0, pantulGeser = 0}) => {
  const x = JENDELA.x - 0.04, z0 = KAMAR_P[2], zj = JENDELA.z, w = JENDELA.w;
  return (
    <group>
      <Box p={[x, JENDELA.y1 / 2, z0]} s={[0.08, JENDELA.y1, 3.5]} c={TEMBOK} r={0.95} />
      <Box p={[x, (JENDELA.y2 + 3.0) / 2, z0]} s={[0.08, 3.0 - JENDELA.y2, 3.5]} c={TEMBOK} r={0.95} />
      <Box p={[x, (JENDELA.y1 + JENDELA.y2) / 2, (z0 - 1.75 + zj - w / 2) / 2]} s={[0.08, JENDELA.y2 - JENDELA.y1, zj - w / 2 - z0 + 1.75]} c={TEMBOK} r={0.95} />
      <Box p={[x, (JENDELA.y1 + JENDELA.y2) / 2, (z0 + 1.75 + zj + w / 2) / 2]} s={[0.08, JENDELA.y2 - JENDELA.y1, z0 + 1.75 - zj - w / 2]} c={TEMBOK} r={0.95} />
      <Box p={[x - 0.06, JENDELA.y1 - 0.03, zj]} s={[0.12, 0.06, w + 0.1]} c="#b9b4aa" />
      {[-1, 1].map((s) => <Box key={s} p={[KAMAR_P[0], 1.5, z0 + s * 1.76]} s={[3.9, 3.0, 0.06]} c={TEMBOK} r={0.95} />)}
      <Box p={[KAMAR_P[0] + 1.96, 1.5, z0]} s={[0.06, 3.0, 3.5]} c={TEMBOK} r={0.95} />
      <Box p={[KAMAR_P[0], 3.02, z0]} s={[4.2, 0.08, 3.7]} c="#8f969c" m={0.4} r={0.6} rot={[0, 0, -0.08]} />
      {/* the glass: faint, with the passing wagons sliding across it */}
      <mesh position={[JENDELA.x - 0.005, (JENDELA.y1 + JENDELA.y2) / 2, zj]} rotation={[0, -Math.PI / 2, 0]} renderOrder={3}>
        <planeGeometry args={[w, JENDELA.y2 - JENDELA.y1]} /><meshStandardMaterial color="#9fb4c8" transparent opacity={0.12} roughness={0.05} metalness={0.6} depthWrite={false} />
      </mesh>
      {pantul > 0 && Array.from({length: 6}, (_, i) => {
        // each wagon's reflection: a coloured band with a dark gap after it, sliding along the glass (one every 0.9 m)
        const zz = zj - w / 2 - 0.45 + ((((i * 0.9 - pantulGeser * 0.25) % 5.4) + 5.4) % 5.4);
        if (zz < zj - w / 2 + 0.2 || zz > zj + w / 2 - 0.2) return null;
        return (
          <mesh key={i} position={[JENDELA.x - 0.012, 1.6, zz]} rotation={[0, -Math.PI / 2, 0]} renderOrder={4}>
            <planeGeometry args={[0.36, 0.75]} /><meshBasicMaterial color={['#e0704f', '#5b9ae0', '#6fc08a', '#f0b050', '#a0a8b0'][i % 5]} transparent opacity={0.3 * pantul} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
};
// the neighbouring rented rooms, the alley along their backs, a low wall to the line and a street lamp
const KONTRAKAN_Z = [-30.6, -42.4, -57.6, -69.4, -81.2, -93];
export const LAMPU_JALAN: V3 = [3.7, 5.3, -46.5];
export const Kontrakan: React.FC<{frame: number; lampuKamar?: number; pantul?: number; pantulGeser?: number; lampuJalan?: number}> = ({frame, lampuKamar = 0.12, pantul, pantulGeser, lampuJalan = 1}) => (
  <group>
    <Ruang jenis="kamar" luar={false} position={KAMAR_P} frame={frame} lampu={lampuKamar} />
    <Kulit pantul={pantul} pantulGeser={pantulGeser} />
    {KONTRAKAN_Z.map((z, i) => <Bangunan key={z} jenis="kontrakan" position={[10.5, 0, z]} rotationY={Math.PI / 2} c={['#e8efe6', '#f4ecd6', '#dfe9f0'][i % 3]} />)}
    {/* the alley: a strip of old concrete, the low wall to the track */}
    <Box p={[5.75, 0.015, -62]} s={[2.7, 0.03, 70]} c="#5c5d5f" r={1} shadow={false} />
    <Box p={[4.3, 0.45, -62]} s={[0.2, 0.9, 70]} c="#9a9488" r={1} />
    {/* the street lamp over the wall */}
    <Box p={[4.6, 2.7, LAMPU_JALAN[2]]} s={[0.12, 5.4, 0.12]} c="#6f767d" m={0.5} />
    <Box p={[4.15, 5.35, LAMPU_JALAN[2]]} s={[1.0, 0.08, 0.08]} c="#6f767d" m={0.5} />
    <Lampu p={LAMPU_JALAN} c="#ffc27a" i={45 * lampuJalan} jarak={30} s={2.4} />
  </group>
);

// ------------------------------------------------------------------ the small station
export const PERON = {x1: 1.75, x2: 6.9, z1: -165, z2: -103, y: 0.45};
export const PAGAR_X = 7.3;
export const GEDUNG = {x1: 7.6, x2: 12.4, z1: -138, z2: -124, lantai: 1.05, pintuZ: -131};
export const LAMPU_PERON: V3[] = [[4.8, 3.4, -108], [4.8, 3.4, -125], [4.8, 3.4, -146]];
export const StasiunKecil: React.FC<{gelap?: boolean}> = ({gelap}) => {
  const {x1, x2, z1, z2, y} = PERON, G = GEDUNG;
  return (
    <group>
      <Box p={[(x1 + x2) / 2, y / 2, (z1 + z2) / 2]} s={[x2 - x1, y, z2 - z1]} c="#b3aea4" r={0.95} />
      <Box p={[x1 + 0.35, y + 0.004, (z1 + z2) / 2]} s={[0.22, 0.01, z2 - z1]} c="#f2c214" shadow={false} />
      {/* the little station building: plinth, walls, a door with its light, a window, a red tile roof, three steps */}
      <Box p={[(G.x1 + G.x2) / 2, G.lantai / 2, (G.z1 + G.z2) / 2]} s={[G.x2 - G.x1 + 0.2, G.lantai, G.z2 - G.z1 + 0.2]} c="#8e8a82" r={1} />
      <Box p={[(G.x1 + G.x2) / 2, G.lantai + 1.6, (G.z1 + G.z2) / 2]} s={[G.x2 - G.x1, 3.2, G.z2 - G.z1]} c="#f1ede2" r={0.9} />
      <Box p={[(G.x1 + G.x2) / 2, G.lantai + 0.25, (G.z1 + G.z2) / 2]} s={[G.x2 - G.x1 + 0.02, 0.5, G.z2 - G.z1 + 0.02]} c="#2f5d8a" r={0.9} />
      {[1, -1].map((s) => <Box key={s} p={[(G.x1 + G.x2) / 2 + s * 1.35, G.lantai + 3.75, (G.z1 + G.z2) / 2]} s={[3.2, 0.18, G.z2 - G.z1 + 1.6]} rot={[0, 0, -s * 0.5]} c="#a03a26" r={0.8} />)}
      <Box p={[G.x1 - 0.01, G.lantai + 1.05, G.pintuZ]} s={[0.04, 2.1, 1.0]} c="#4a3524" />
      <Box p={[G.x1 - 0.02, G.lantai + 1.05, G.pintuZ]} s={[0.03, 1.95, 0.86]} c="#ffd79a" e="#ffc67a" ei={1.2} shadow={false} />
      {[-135.2, -126.8].map((z) => <Box key={z} p={[G.x1 - 0.02, G.lantai + 1.5, z]} s={[0.04, 1.0, 1.4]} c={gelap ? '#2c3a46' : '#ffe2b0'} e="#ffcf8a" ei={gelap ? 0 : 0.8} shadow={false} />)}
      <Box p={[G.x1 - 0.2, G.lantai + 2.55, -131]} s={[0.08, 0.5, 2.6]} c="#1f3f6b" />
      <Box p={[G.x1 - 0.25, G.lantai + 2.55, -131]} s={[0.02, 0.08, 2.2]} c="#f4f4f0" shadow={false} />
      <Box p={[G.x1 - 0.9, G.lantai + 2.95, -131]} s={[1.8, 0.08, 3.2]} c="#a03a26" />
      {[0, 1, 2].map((k) => <Box key={k} p={[x2 + 0.12 + k * 0.23, (y + (k + 1) * 0.2) / 2, G.pintuZ]} s={[0.24, y + (k + 1) * 0.2, 1.4]} c="#a8a398" r={0.95} />)}
      <Lampu p={[G.x1 - 0.5, G.lantai + 2.7, G.pintuZ]} c="#ffd79a" i={18} jarak={9} s={1.0} />
      {/* lamp posts along the platform */}
      {LAMPU_PERON.map((p, i) => (
        <group key={i}>
          <Box p={[p[0], y + (p[1] - y) / 2, p[2]]} s={[0.1, p[1] - y, 0.1]} c="#2f5d8a" m={0.5} />
          <Box p={[p[0] - 0.3, p[1] + 0.05, p[2]]} s={[0.7, 0.06, 0.18]} c="#2f5d8a" m={0.5} />
          <Lampu p={[p[0] - 0.55, p[1] - 0.05, p[2]]} c="#fff0d0" i={gelap && i === 0 ? 0 : 55} jarak={20} s={1.8} />
        </group>
      ))}
      {[-160, -153].map((z) => <Box key={z} p={[6.2, y + 0.45, z]} s={[0.5, 0.08, 2.0]} c="#8a5a2b" />)}
      {/* the iron fence behind the platform, north of the building */}
      {(() => {
        const za = G.z2 + 0.6, zb = z2 + 0.3, n = Math.round((zb - za) / 0.16);
        return (
          <group>
            {[0.15, 1.2].map((h) => <Box key={h} p={[PAGAR_X, h, (za + zb) / 2]} s={[0.05, 0.05, zb - za]} c="#2e3a33" m={0.5} r={0.5} />)}
            {Array.from({length: n}, (_, i) => <Box key={i} p={[PAGAR_X, 0.66, za + (i + 0.5) * 0.16]} s={[0.022, 1.25, 0.022]} c="#2e3a33" m={0.5} r={0.5} shadow={false} />)}
            {[za, (za + zb) / 2, zb].map((z) => <Box key={z} p={[PAGAR_X, 0.7, z]} s={[0.08, 1.4, 0.08]} c="#2e3a33" m={0.5} />)}
          </group>
        );
      })()}
      <Box p={[(x2 + PAGAR_X) / 2, 0.02, (G.z2 + z2) / 2]} s={[PAGAR_X - x2 + 0.6, 0.04, z2 - G.z2]} c="#5f6064" shadow={false} />
      {/* a kampung lamp outside the fence */}
      <Box p={[8.9, 1.4, -112.5]} s={[0.08, 2.8, 0.08]} c="#6f767d" m={0.5} />
      <Lampu p={[8.9, 2.85, -112.5]} c="#ffcf90" i={14} jarak={9} s={1.0} />
    </group>
  );
};
// all of the night's places at once
export const Latar: React.FC<{frame: number; terang?: number; gelap?: boolean; lampuKamar?: number; pantul?: number; pantulGeser?: number; lampuJalan?: number}> = ({frame, terang, gelap, lampuKamar, pantul, pantulGeser, lampuJalan}) => (
  <group>
    <Malam terang={terang} />
    <Kontrakan frame={frame} lampuKamar={lampuKamar} pantul={pantul} pantulGeser={pantulGeser} lampuJalan={lampuJalan} />
    <StasiunKecil gelap={gelap} />
  </group>
);

// ------------------------------------------------------------------ the shot
// Night, in the hero's narrow room, the window straight onto the track. 1: from behind his shoulder: a long freight
// train sliding past the window, his pencil adds one more tally to the notebook, then he lifts his head to the window,
// frowning. 2: from the window sill, close on the last wagon going by, its two small red lamps lit left and right, then
// drawing away down the line.
const hero = (s: ShotIn) => s.tokoh[s.opsi.tokoh ?? 'Bayu'] ?? Object.values(s.tokoh)[0];
export const kamar_kontrakan_jendela_rel = (s: ShotIn): ShotOut => {
  const frame = Math.round(s.tl * 30), beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'fokus';
  if (beat === 2) {
    const ekor = -51.6 - 6.5 * s.tl, front = depanUntuk(ekor);
    const cam: V3 = [6.88 - 0.2 * s.u, 1.62, -50.65 - 0.2 * s.u];
    return {cam, at: [0.2, LAMPU_Y + 0.75, ekor - 0.5], fov: 32 + 8 * s.u, dalam: true, benda: (
      <group>
        <Latar frame={frame} />
        <Meja n={23} />
        <KeretaBarang front={front} frame={frame} buntut="nyala" besar={1.2} />
      </group>)};
  }
  // the middle of the train passes; a new tally at u 0.3; he looks up at the window from u 0.5
  const front = 112 + 6 * s.tl, k = Math.min(Math.max((s.u - 0.45) / 0.3, 0), 1), naik = k * k * (3 - 2 * k);
  const tumbuh = Math.min(Math.max((s.u - 0.15) / 0.2, 0), 1);
  const sendi: Partial<Pose> = {pitch: 0.5 - 0.55 * naik, yaw: -0.12 * naik, sh: [[-0.75, 0.1], [-0.95 + 0.06 * Math.sin(frame * 0.9) * (1 - naik), 0.05]], el: [-0.8, -0.7]};
  return {cam: diKamar(0.3 - 0.2 * s.u, 1.62, 0.62 - 0.1 * s.u), at: diKamar(-1.9, 1.2, -0.3), fov: 54 - 4 * s.u, dalam: true, benda: (
    <group>
      <Latar frame={frame} />
      <Meja n={23} tumbuh={tumbuh} />
      <Warga hero={hero(s)} pose="duduk" expr={expr} frame={frame} position={diKamar(-1.02, 0, -0.1)} rotationY={-Math.PI / 2} sendi={sendi} />
      <KeretaBarang front={front} frame={frame} buntut="nyala" />
    </group>)};
};
