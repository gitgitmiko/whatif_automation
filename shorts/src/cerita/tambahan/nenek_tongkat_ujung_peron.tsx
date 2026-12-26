import {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {Box, V3, rand} from '../../kit3d/core';
import {Hero3D} from '../../kit3d/person';
import {BanyakBangunan} from '../../kit3d/bangunan';
import {NamaPemeran} from '../../kit3d/tokoh/pemeran';
import {Warga} from '../../kit3d/tokoh/warga';
import {Path, TOP, Trees, makeTextures} from '../../mekanisme/dunia';
import {Train} from '../kereta';
import {PENUMPANG, ShotIn, ShotOut} from '../shots';

// A KRL station whose single platform is CURVED for most of its length and straight at its far end, built as its own
// stage out over the sea west of the shared world (that world's platforms are straight): a sky dome and a ground disc
// hide the rest. Exported for the other shots of the same story (the grandmother who always walks to the straight end).
// Local frame (W() moves it into the world): the line runs towards +z; for s >= 0 it is straight along x = 0, for
// s < 0 it bends round a circle of radius R about (-R, 0). The platform lies on the OUTSIDE of the bend (+x side), its
// edge at off = tepi(s) from the track centre. Each KRL car is straight and sits on its two bogies on the curve, so
// its middle doors stand back from the curved edge (a gap of about 45 cm) while on the straight the gap is 5 cm.
// Places are (s, off): off grows from the track centre towards the platform's back.

export const OX = -900, OZ = 660;
export const W = (p: V3): V3 => [p[0] + OX, p[1], p[2] + OZ];
export const R = 110;
export const YR = TOP + 0.146;   // the rail head (a train unit's origin)
export const YP = 1.6;           // the platform's top
export const LEBAR = 7;          // the platform's width
export const S1 = -104, S2 = 44; // the platform's two ends
export const cl = (x: number) => Math.min(Math.max(x, 0), 1);
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const sm = (x: number) => { const k = cl(x); return k * k * (3 - 2 * k); };
export const rangka = (s: number) => {
  if (s >= 0) return {x: 0, z: s, nx: 1, nz: 0, tx: 0, tz: 1};
  const a = s / R;
  return {x: -R + R * Math.cos(a), z: R * Math.sin(a), nx: Math.cos(a), nz: Math.sin(a), tx: -Math.sin(a), tz: Math.cos(a)};
};
export const Q = (s: number, off: number, y = 0): V3 => { const f = rangka(s); return [f.x + f.nx * off, y, f.z + f.nz * off]; };
export const QW = (s: number, off: number, y = 0): V3 => W(Q(s, off, y));
export const jalur: Path = (s) => { const f = rangka(s); return {x: f.x, z: f.z, yaw: 0}; };
// the platform edge's distance from the track centre: wide enough on the curve for the cars' overhanging ends
export const tepi = (s: number) => mix(1.68, 1.45, sm((s + 6) / 8));
// a point on the platform: o metres in from its edge
export const P = (s: number, o: number, y = YP): V3 => Q(s, tepi(s) + o, y);
export const PW = (s: number, o: number, y = YP): V3 => W(P(s, o, y));
export const hadap = (dx: number, dz: number) => Math.atan2(dx, dz);
export const ryTangen = (s: number) => { const f = rangka(s); return hadap(f.tx, f.tz); };   // facing along the line, +s
export const ryKeRel = (s: number) => { const f = rangka(s); return hadap(-f.nx, -f.nz); };  // facing the track
export const dariLokal = (p: V3, ry: number, l: V3): V3 => [p[0] + l[0] * Math.cos(ry) + l[2] * Math.sin(ry), p[1] + l[1], p[2] - l[0] * Math.sin(ry) + l[2] * Math.cos(ry)];
export const tambah = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mixV = (a: V3, b: V3, k: number): V3 => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

// ------------------------------------------------------------------ the train (KRL seri 205: 20 m units, bogies 3.1 m in)
export const MOBIL = 6, L_UNIT = 20, POROS = 3.1, SELA = 0.7, HW = 1.4, AMBANG = 1.12;
export const F_HENTI = 38;       // where its nose stops, near the straight end
export type Unit = {p: V3; ry: number; balik: boolean};
export const posisiUnit = (front: number): Unit[] => Array.from({length: MOBIL}, (_, i) => {
  const f = front - i * (L_UNIT + SELA), a = jalur(f - POROS), b = jalur(f - L_UNIT + POROS);
  const yaw = Math.atan2(a.x - b.x, b.z - a.z), balik = i === MOBIL - 1;
  return {p: [(a.x + b.x) / 2, YR, (a.z + b.z) / 2], ry: Math.PI / 2 - yaw, balik};
});
// a door on the platform side of unit i (local x d along it), at the sill: stage coordinates
export const PINTU = [-7.35, -2.45, 2.45, 7.35];
export const diUnit = (u: Unit, l: V3): V3 => dariLokal(u.p, u.ry, u.balik ? [-l[0], l[1], -l[2]] : l);
export const sisiPeron = (u: Unit) => (u.balik ? HW : -HW);  // the platform side, in the unit's own frame
export const pintuDi = (front: number, i: number, d: number, y = AMBANG, dz = 0): V3 => { const u = posisiUnit(front)[i]; return diUnit(u, [d, y, sisiPeron(u) * (1 + dz / HW)]); };
// Raka's door: the middle door of the fourth car, in the middle of the bend (the widest gap); the grandmother's: the
// front door of the first car, on the straight
export const RAKA_I = 3, RAKA_D = 2.45, NENEK_I = 0, NENEK_D = 6.45;
const sDari = (p: V3) => {
  // the s of the point of the line nearest p
  if (p[2] >= 0) return p[2];
  return Math.atan2(p[2], p[0] + R) * R;
};
export const S_RAKA = sDari(pintuDi(F_HENTI, RAKA_I, RAKA_D));
export const S_NENEK = sDari(pintuDi(F_HENTI, NENEK_I, NENEK_D));
export const S_TANGGA = S_RAKA - 6;   // the foot of the stairs up to the footbridge
// the gap at a door: from the car's side at the sill out to the platform edge
export const celahDi = (i: number, d: number) => {
  const q = pintuDi(F_HENTI, i, d), s = sDari(q), e = Q(s, tepi(s));
  const f = rangka(s);
  return (e[0] - q[0]) * f.nx + (e[2] - q[2]) * f.nz;
};

// the doors of a stopped train standing open on the platform side, seen from outside: the two leaves slid back and
// the lit doorway between them (the unit's own body paints them shut). k: 0 shut .. 1 open
export const PintuBuka: React.FC<{front: number; i: number; d: number; k: number}> = ({front, i, d, k}) => {
  const u = posisiUnit(front)[i], g = 0.65 * k, z = u.balik ? 1 : -1;
  const isi = useMemo(() => kanvas(256, 384, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 384); gr.addColorStop(0, '#f4f1e6'); gr.addColorStop(0.55, '#d9d4c4'); gr.addColorStop(1, '#7a5a44');
    c.fillStyle = gr; c.fillRect(0, 0, 256, 384);
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 20);
    c.fillStyle = '#2f74c4'; c.fillRect(0, 250, 256, 46); c.fillStyle = '#25598f'; c.fillRect(0, 290, 256, 10);
    c.fillStyle = '#c9ced1'; c.fillRect(120, 0, 12, 384); c.fillRect(0, 110, 256, 8);
    c.fillStyle = '#a8704f'; c.fillRect(0, 330, 256, 54); c.fillStyle = '#f2c21f'; c.fillRect(0, 366, 256, 18);
  }, [1, 1]), []);
  return (
    <group position={u.p} rotation={[0, u.ry + (u.balik ? Math.PI : 0), 0]}>
      <mesh position={[d, AMBANG + 0.95, z * (HW + 0.012)]} rotation={[0, z > 0 ? 0 : Math.PI, 0]}>
        <planeGeometry args={[1.3 * k + 0.001, 1.9]} /><meshBasicMaterial map={isi} toneMapped={false} />
      </mesh>
      {[-1, 1].map((sd) => (
        <group key={sd} position={[d + sd * (0.325 + g), AMBANG + 0.97, z * (HW + 0.03)]}>
          <Box p={[0, 0, 0]} s={[0.65, 1.94, 0.03]} c="#c4c8ca" m={0.5} r={0.35} />
          <Box p={[sd * -0.06, 0.45, z * 0.017]} s={[0.4, 0.75, 0.005]} c="#1e2a36" m={0.3} r={0.1} shadow={false} />
        </group>
      ))}
      {/* the aluminium sill plate */}
      <Box p={[d, AMBANG - 0.01, z * (HW - 0.02)]} s={[1.32, 0.03, 0.1]} c="#b9bfc3" m={0.7} r={0.3} />
    </group>
  );
};

// ------------------------------------------------------------------ textures and strips along the line
export const kanvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number]) => {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
const ubinTex = () => kanvas(256, 256, (g) => {
  g.fillStyle = '#c9c4ba'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 196 + rand(i * 4 + j) * 18; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,85,80,${0.05 + rand(i + 50) * 0.08})`; g.fillRect(rand(i + 1) * 256, rand(i + 2) * 256, 2, 2); }
}, [1, 1]);
const taktilTex = () => kanvas(128, 128, (g) => {
  g.fillStyle = '#e8b81a'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#c99a0c';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(16 + i * 32, 16 + j * 32, 9, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,240,170,0.7)';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(13 + i * 32, 13 + j * 32, 3.5, 0, 7); g.fill(); }
}, [1, 1]);
// a strip along the line: cross-section points (off, y) at each s, uv in metres (u across, v along)
export const pita = (s1: number, s2: number, ds: number, prof: (s: number) => [number, number][], k = 0.5) => {
  const n = Math.ceil((s2 - s1) / ds) + 1, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let m = 0;
  for (let i = 0; i < n; i++) {
    const s = s1 + ((s2 - s1) * i) / (n - 1), pr = prof(s);
    m = pr.length;
    let acc = 0;
    pr.forEach(([o, y], j) => {
      if (j) acc += Math.hypot(o - pr[j - 1][0], y - pr[j - 1][1]);
      pos.push(...Q(s, o, y)); uv.push(acc * k, s * k);
    });
  }
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + 1, c = a + m, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const Inst: React.FC<{m: THREE.Matrix4[]; children: React.ReactNode; shadow?: boolean}> = ({m, children, shadow = true}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    m.forEach((x, i) => ref.current!.setMatrixAt(i, x));
    ref.current!.instanceMatrix.needsUpdate = true;
    ref.current!.computeBoundingSphere();
  }, [m]);
  return <instancedMesh ref={ref} args={[undefined, undefined, m.length]} castShadow={shadow} receiveShadow frustumCulled={false}>{children}</instancedMesh>;
};
// a straight piece from a to b (its box's z along it), w x h across
const batang = (a: V3, b: V3, w: number, h: number) => {
  const o = new THREE.Object3D();
  o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  o.lookAt(b[0], b[1], b[2]);
  o.scale.set(w, h, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + 0.01);
  o.updateMatrix();
  return o.matrix.clone();
};
const kotakDi = (s: number, off: number, y: number, sc: V3, ry = 0) => {
  const o = new THREE.Object3D();
  o.position.set(...Q(s, off, y)); o.rotation.set(0, ryTangen(s) + ry, 0); o.scale.set(...sc); o.updateMatrix();
  return o.matrix.clone();
};

// ------------------------------------------------------------------ the stage
const ATAP_Y = YP + 3.4, A1 = 1.4, A2 = 4.6, TIANG = 3.0;   // the canopy: its height, its span in from the edge, the columns
const KAWAT_Y = 5.5, PENGGANTUNG_Y = 6.8;
// the floor marks where the doors of the stopped train will be: a green box with arrows in from both sides
const tandaTex = () => kanvas(256, 160, (g) => {
  g.fillStyle = '#1f9a55'; g.fillRect(0, 0, 256, 160);
  g.strokeStyle = '#ffffff'; g.lineWidth = 10; g.strokeRect(8, 8, 240, 144);
  g.fillStyle = '#ffffff';
  for (const s of [-1, 1]) { const x = 128 + s * 70; g.beginPath(); g.moveTo(x + s * 34, 50); g.lineTo(x - s * 10, 80); g.lineTo(x + s * 34, 110); g.closePath(); g.fill(); g.fillRect(Math.min(x + s * 34, x + s * 64), 70, 30, 20); }
  g.fillStyle = '#ffffff'; g.fillRect(118, 30, 20, 100);
}, [1, 1]);
export type Gaya = {senja?: boolean; london?: boolean; lampu?: number; tanpaTangga?: boolean};
const Statis: React.FC<{gaya: Gaya}> = ({gaya}) => {
  const T = useMemo(() => {
    const m = makeTextures();
    const rumput = m.grass.clone(); rumput.repeat.set(70, 70); rumput.needsUpdate = true;
    const balas = m.ballast.clone(); balas.repeat.set(1, 1); balas.needsUpdate = true;
    return {rumput, balas, ubin: ubinTex(), taktil: taktilTex(), tanda: tandaTex()};
  }, []);
  const geo = useMemo(() => {
    const A = -230, B = 150;
    return {
      balas: pita(A, B, 1.5, () => [[-2.6, 0.0], [-1.7, 0.3], [1.7, 0.3], [2.6, 0.0]], 0.6),
      atas: pita(S1, S2, 1, (s) => [[tepi(s), YP], [tepi(s) + LEBAR, YP]], 0.5),
      muka: pita(S1, S2, 1, (s) => [[tepi(s) + 0.06, YP - 0.12], [tepi(s), YP - 0.12], [tepi(s), YP]].reverse() as [number, number][], 0.5),
      dinding: pita(S1, S2, 1, (s) => [[tepi(s) + 0.25, 0.2], [tepi(s) + 0.25, YP - 0.12], [tepi(s) + 0.06, YP - 0.12]], 0.5),
      belakang: pita(S1, S2, 1, (s) => [[tepi(s) + LEBAR, YP], [tepi(s) + LEBAR, 0]], 0.5),
      putih: pita(S1, S2, 1, (s) => [[tepi(s), YP + 0.004], [tepi(s) + 0.08, YP + 0.004]], 1),
      garis: pita(S1, S2, 1, (s) => [[tepi(s) + 0.52, YP + 0.005], [tepi(s) + 0.64, YP + 0.005]], 1),
      taktil: pita(S1, S2, 1, (s) => [[tepi(s) + 0.64, YP + 0.006], [tepi(s) + 0.94, YP + 0.006]], 3.33),
      atap: pita(S1 + 2, S2 - 2, 1, (s) => [[tepi(s) + A1, ATAP_Y + 0.1], [tepi(s) + (A1 + A2) / 2, ATAP_Y + 0.35], [tepi(s) + A2, ATAP_Y + 0.1]], 0.5),
      plafon: pita(S1 + 2, S2 - 2, 1, (s) => [[tepi(s) + A2, ATAP_Y], [tepi(s) + A1, ATAP_Y]], 0.5),
    };
  }, []);
  const L = useMemo(() => {
    const r = (i: number) => rand(i * 31 + 7070);
    const tidur: THREE.Matrix4[] = [], kepala: THREE.Matrix4[] = [], badan: THREE.Matrix4[] = [];
    for (let s = -230; s < 150; s += 0.65) tidur.push(kotakDi(s, 0, TOP - 0.08, [2.4, 1, 1], Math.PI / 2));
    for (const o of [-0.75, 0.75]) for (let s = -230; s < 150; s += 2) {
      kepala.push(batang(Q(s, o, YR - 0.016), Q(s + 2, o, YR - 0.016), 0.072, 0.032));
      badan.push(batang(Q(s, o, YR - 0.09), Q(s + 2, o, YR - 0.09), 0.035, 0.12));
      badan.push(batang(Q(s, o, TOP + 0.01), Q(s + 2, o, TOP + 0.01), 0.15, 0.02));
    }
    // overhead line: masts on the inside of the bend every 45 m, the contact wire in short chords
    const tiangL: THREE.Matrix4[] = [], kawat: THREE.Matrix4[] = [];
    for (let s = -225; s < 150; s += 45) {
      tiangL.push(batang(Q(s, -3.2, 0), Q(s, -3.2, 7.3), 0.3, 0.3));
      tiangL.push(batang(Q(s, -3.4, PENGGANTUNG_Y + 0.15), Q(s, 0.3, PENGGANTUNG_Y + 0.15), 0.12, 0.12));
      tiangL.push(batang(Q(s, -3.2, KAWAT_Y + 0.05), Q(s, 0, KAWAT_Y + 0.05), 0.07, 0.07));
    }
    for (let s = -230; s < 150; s += 5) for (const y of [KAWAT_Y, PENGGANTUNG_Y]) kawat.push(batang(Q(s, 0, y), Q(s + 5, 0, y), 0.03, 0.03));
    // the canopy's columns, its lamps, the fence along the back
    const tiang: THREE.Matrix4[] = [], lampu: THREE.Matrix4[] = [], pagar: THREE.Matrix4[] = [];
    for (let s = S1 + 4; s < S2 - 2; s += 9) {
      tiang.push(kotakDi(s, tepi(s) + TIANG, YP + (ATAP_Y - YP) / 2, [0.28, ATAP_Y - YP, 0.28]));
      lampu.push(kotakDi(s + 4.5, tepi(s + 4.5) + TIANG - 1.0, ATAP_Y - 0.08, [0.14, 0.06, 1.5]));
    }
    for (let s = S1; s < S2 - 1.5; s += 2.5) {
      pagar.push(batang(P(s, LEBAR - 0.1, YP), P(s, LEBAR - 0.1, YP + 1.1), 0.05, 0.05));
      for (const y of [0.5, 1.05]) pagar.push(batang(P(s, LEBAR - 0.1, YP + y), P(s + 2.5, LEBAR - 0.1, YP + y), 0.04, 0.04));
    }
    // the kampung behind the platform and inside the bend, trees between
    const rumah: Record<string, {p: V3; ry: number; c: string}[]> = {tembokan: [], kampung: [], kontrakan: [], tingkat: []};
    const JENIS = ['tembokan', 'kampung', 'tembokan', 'kontrakan', 'tingkat'], WARNA = ['#f1e3c6', '#d8e4d2', '#f3d9b0', '#cfdde8', '#ecd2cc', '#f2eaa8'];
    let i = 0;
    for (let s = -200; s < 120; s += 11, i++) {
      rumah[JENIS[i % JENIS.length]].push({p: Q(s, tepi(s) + LEBAR + 9 + r(i) * 3), ry: ryKeRel(s) + (r(i + 40) - 0.5) * 0.2, c: WARNA[i % WARNA.length]});
      if (i % 2 === 0) rumah[JENIS[(i + 2) % JENIS.length]].push({p: Q(s + 4, -16 - r(i + 80) * 6), ry: hadap(rangka(s).nx, rangka(s).nz) + (r(i + 90) - 0.5) * 0.3, c: WARNA[(i + 3) % WARNA.length]});
    }
    const pohon: {p: V3; s: V3}[] = [];
    for (let k = 0; k < 140; k++) {
      const s = -220 + r(k + 300) * 360, o = k % 2 ? tepi(s) + LEBAR + 18 + r(k + 400) * 40 : -24 - r(k + 500) * 45, h = 5 + r(k + 600) * 6, q = Q(s, o);
      pohon.push({p: [q[0], h, q[2]], s: [2.8 + r(k + 700) * 2, 2.4 + r(k + 800), 2.8 + r(k + 900) * 2]});
    }
    for (let k = 0; k < 120; k++) {
      const a = r(k + 2000) * Math.PI * 2, d = 250 + r(k + 2100) * 100, h = 6 + r(k + 2200) * 6;
      pohon.push({p: [-40 + Math.cos(a) * d, h, -40 + Math.sin(a) * d], s: [4 + r(k + 2300) * 3, 3.2 + r(k + 2400), 4 + r(k + 2500) * 3]});
    }
    return {tidur, kepala, badan, tiangL, kawat, tiang, lampu, pagar, rumah, pohon};
  }, []);
  // the floor marks at the doors of the stopped train
  const tanda = useMemo(() => posisiUnit(F_HENTI).flatMap((u, i) => PINTU.map((d) => ((i === 0 || u.balik) && d === 7.35 ? 6.45 : d))
    .map((d) => { const q = diUnit(u, [d, 0, sisiPeron(u)]), s = sDari(q); return {s, p: P(s, 1.12, YP + 0.007), ry: ryTangen(s)}; })), []);
  const langit = useMemo(() => {
    const g = new THREE.SphereGeometry(385, 40, 20), pos = g.attributes.position, col: number[] = [];
    const senja = !!gaya.senja;
    const top = new THREE.Color(senja ? '#3b4f86' : '#4f8fd6'), mid = new THREE.Color(senja ? '#c97a6a' : '#9cc4e6'), hor = new THREE.Color(senja ? '#ffb46a' : '#f3dcb8'), glow = new THREE.Color(senja ? '#ffd890' : '#fff4d6');
    const sun = new THREE.Vector3(-0.6, senja ? 0.12 : 0.45, 0.45).normalize();
    const c = new THREE.Color(), v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).normalize();
      const e = Math.max(v.y, 0);
      c.copy(hor).lerp(mid, Math.min(e / 0.2, 1));
      if (e > 0.2) c.lerp(top, Math.min((e - 0.2) / 0.6, 1));
      c.lerp(glow, Math.pow(Math.max(v.dot(sun), 0), senja ? 6 : 10) * 0.8);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, [gaya.senja]);
  const AWAN = useMemo(() => Array.from({length: 14}, (_, k) => ({a: rand(k + 70) * 6.28, e: 0.1 + rand(k + 80) * 0.25, s: 18 + rand(k + 90) * 22})), []);
  const lit = gaya.lampu ?? (gaya.senja ? 1 : 0.15);
  return (
    <group>
      <group position={[-40, 0, -40]}>
        <mesh geometry={langit}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} /></mesh>
        {AWAN.map((w, k) => (
          <group key={k} position={[Math.cos(w.a) * 340 * Math.cos(w.e), 340 * Math.sin(w.e), Math.sin(w.a) * 340 * Math.cos(w.e)]}>
            {[0, 1, 2].map((j) => <mesh key={j} position={[(j - 1) * w.s * 0.6, (j % 2) * w.s * 0.15, 0]} scale={[w.s, w.s * 0.4, w.s * 0.6]}><sphereGeometry args={[1, 12, 8]} /><meshBasicMaterial color={gaya.senja ? '#ffd2b0' : '#ffffff'} transparent opacity={0.85} fog={false} /></mesh>)}
          </group>
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow><circleGeometry args={[384, 64]} /><meshStandardMaterial map={T.rumput} color="#b9c88f" roughness={1} /></mesh>
      </group>
      {gaya.senja && <><ambientLight intensity={0.25} color="#ff9a5a" /><directionalLight position={W([-200, 40, 120])} intensity={1.2} color="#ffb070" /></>}
      {/* the line */}
      <mesh geometry={geo.balas} receiveShadow><meshStandardMaterial map={T.balas} bumpMap={T.balas} bumpScale={2} color="#a9a39a" roughness={1} side={THREE.DoubleSide} /></mesh>
      <Inst m={L.tidur}><boxGeometry args={[1, 0.16, 0.26]} /><meshStandardMaterial color="#9d9a92" roughness={0.9} /></Inst>
      <Inst m={L.badan}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#5b5047" metalness={0.5} roughness={0.6} /></Inst>
      <Inst m={L.kepala}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#d6d9dc" metalness={0.9} roughness={0.22} /></Inst>
      <Inst m={L.tiangL}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#8d949b" metalness={0.6} roughness={0.45} /></Inst>
      <Inst m={L.kawat} shadow={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#4a3f35" metalness={0.7} roughness={0.4} /></Inst>
      {/* the platform: tiled top, a white edge, the yellow line and the tactile strip, the edge's face and the wall under it */}
      <mesh geometry={geo.atas} receiveShadow><meshStandardMaterial map={T.ubin} roughness={0.8} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.muka} receiveShadow castShadow><meshStandardMaterial color="#bdb8ae" roughness={0.9} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.dinding} receiveShadow castShadow><meshStandardMaterial color="#6e6a63" roughness={1} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.belakang} receiveShadow><meshStandardMaterial color="#a8a298" roughness={1} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.putih}><meshStandardMaterial color="#f2f0ea" roughness={0.6} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.garis}><meshStandardMaterial color="#f2c214" roughness={0.6} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.taktil}><meshStandardMaterial map={T.taktil} roughness={0.7} side={THREE.DoubleSide} /></mesh>
      {[S1, S2].map((s, i) => <mesh key={s} position={P(s, LEBAR / 2 - 0.05, YP / 2)} rotation={[0, ryTangen(s), 0]}><boxGeometry args={[LEBAR + 0.1, YP, 0.3]} /><meshStandardMaterial color={i ? '#a8a298' : '#a8a298'} roughness={1} /></mesh>)}
      {tanda.map((t, i) => <mesh key={i} position={t.p} rotation={[-Math.PI / 2, 0, t.ry + Math.PI / 2]}><planeGeometry args={[1.0, 1.5]} /><meshStandardMaterial map={T.tanda} roughness={0.6} /></mesh>)}
      {/* the canopy */}
      <Inst m={L.tiang}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#2f5d8a" metalness={0.4} roughness={0.5} /></Inst>
      <mesh geometry={geo.atap} castShadow receiveShadow><meshStandardMaterial color="#9b2d20" roughness={0.7} side={THREE.DoubleSide} /></mesh>
      <mesh geometry={geo.plafon} receiveShadow><meshStandardMaterial color="#e7e3da" roughness={0.8} side={THREE.DoubleSide} /></mesh>
      <Inst m={L.lampu} shadow={false}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#fffaf0" emissive="#fff2cc" emissiveIntensity={0.2 + 2.2 * lit} toneMapped={lit < 0.5} /></Inst>
      {lit > 0.5 && [-80, -55, -30, -5, 20].map((s) => <pointLight key={s} position={P(s, TIANG - 1, ATAP_Y - 0.4)} intensity={30 * lit} distance={16} decay={1.6} color="#ffe6b8" />)}
      <Inst m={L.pagar}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#3a6b8f" metalness={0.4} roughness={0.5} /></Inst>
      {!gaya.tanpaTangga && <Tangga />}
      {Object.entries(L.rumah).map(([j, di]) => <BanyakBangunan key={j} jenis={j as 'tembokan'} di={di} />)}
      <Trees layout={L.pohon} />
    </group>
  );
};
// the stairs up to the footbridge: they rise from S_TANGGA backwards (towards -s) along the back of the platform
export const TANGGA_O = 4.9;  // the flight's middle, in from the edge
const Tangga: React.FC = () => {
  const n = 26, naik = 0.24, run = 0.3, w = 1.8;
  const anak = useMemo(() => Array.from({length: n}, (_, k) => { const s = S_TANGGA - k * run; return kotakDi(s, tepi(s) + TANGGA_O, YP + naik * (k + 0.5), [w, naik, run + 0.02]); }), []);
  const sTop = S_TANGGA - n * run, yTop = YP + naik * n;
  const pegangan = useMemo(() => [-w / 2 - 0.05, w / 2 + 0.05].flatMap((dz) => [batang(Q(S_TANGGA + 0.3, tepi(S_TANGGA) + TANGGA_O + dz, YP + 1.0), Q(sTop, tepi(sTop) + TANGGA_O + dz, yTop + 1.0), 0.05, 0.05)]), []);
  const sisi = useMemo(() => [-w / 2 - 0.08, w / 2 + 0.08].map((dz) => batang(Q(S_TANGGA, tepi(S_TANGGA) + TANGGA_O + dz, YP + 0.2), Q(sTop, tepi(sTop) + TANGGA_O + dz, yTop + 0.1), 0.1, 0.5)), []);
  const sb = sTop - 1.5, f = rangka(sb);
  return (
    <group>
      <Inst m={anak}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#cfcac0" roughness={0.9} /></Inst>
      <Inst m={sisi}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#9fa5ab" roughness={0.8} /></Inst>
      <Inst m={pegangan}><boxGeometry args={[1, 1, 1]} /><meshStandardMaterial color="#d9dee0" metalness={0.6} roughness={0.3} /></Inst>
      {/* the landing and the covered bridge across the line */}
      <mesh position={P(sb, TANGGA_O, yTop - 0.15)} rotation={[0, ryTangen(sb), 0]} castShadow><boxGeometry args={[2.6, 0.3, 3]} /><meshStandardMaterial color="#cfcac0" roughness={0.9} /></mesh>
      <group position={Q(sb, (tepi(sb) + TANGGA_O - 12) / 2, yTop)} rotation={[0, hadap(f.nx, f.nz), 0]}>
        <Box p={[0, -0.15, 0]} s={[2.8, 0.3, tepi(sb) + TANGGA_O + 12]} c="#cfcac0" r={0.9} />
        {[-1.35, 1.35].map((x) => <Box key={x} p={[x, 0.6, 0]} s={[0.08, 1.2, tepi(sb) + TANGGA_O + 12]} c="#9fb4c8" m={0.3} r={0.25} />)}
        <Box p={[0, 2.6, 0]} s={[3.2, 0.2, tepi(sb) + TANGGA_O + 12.4]} c="#2f5d8a" r={0.6} />
        {[-1.4, 1.4].flatMap((x) => [-6, 0, 6].map((z) => <Box key={`${x}${z}`} p={[x, 1.3, z]} s={[0.12, 2.6, 0.12]} c="#2f5d8a" />))}
      </group>
      <mesh position={Q(sb, -12.5, yTop / 2)} rotation={[0, ryTangen(sb), 0]} castShadow><boxGeometry args={[3, yTop, 3]} /><meshStandardMaterial color="#d9d6cf" roughness={0.9} /></mesh>
    </group>
  );
};
// the stage, everything a shot adds in stage coordinates
export const Peron: React.FC<{gaya?: Gaya; children?: React.ReactNode}> = ({gaya = {}, children}) => (
  <group position={W([0, 0, 0])}>
    <Statis gaya={gaya} />
    {children}
  </group>
);
// the story's train, stage coordinates
export const KRL: React.FC<{front: number; frame: number}> = ({front, frame}) => <Train path={jalur} front={front} frame={frame} cars={MOBIL - 2} />;

// ------------------------------------------------------------------ the people
export const tokohDari = (s: ShotIn, re: RegExp, i: number): Hero3D => {
  const k = Object.keys(s.tokoh).find((n) => re.test(n));
  return (k && s.tokoh[k]) || Object.values(s.tokoh)[i] || PENUMPANG[i];
};
export const nenek = (s: ShotIn) => tokohDari(s, /sumi|nek/i, 0);
export const raka = (s: ShotIn) => tokohDari(s, /raka/i, 1);
// the waiting crowd: s, how far in from the edge, who, the pose, a turn away from facing the track
type Penunggu = {s: number; o: number; h: Hero3D; pose: string; dr: number};
const LAIN: Hero3D[] = [...PENUMPANG, {pemeran: 'pekerja_kantoran', seragam: '#f4f4f0'}, {pemeran: 'gadis', seragam: '#e0a43a'}, {pemeran: 'ibu', seragam: '#3f8f6a', hijab: '#1f3f6b'},
  {pemeran: 'bapak', seragam: '#7a5a8f'}, {pemeran: 'anak_sd'}, {pemeran: 'pemuda', seragam: '#c2272d'}, {pemeran: 'pekerja_kantoran', seragam: '#9fc3e6'}, {pemeran: 'gadis', seragam: '#5aa7a0'}];
const POSE = ['berdiri', 'menelepon', 'berdiri', 'menoleh', 'berdiri', 'mengetik'];
export const PENUNGGU: Penunggu[] = (() => {
  const out: Penunggu[] = [];
  let i = 0;
  for (let s = -96; s < 12; s += 1.6, i++) {
    const r = (k: number) => rand(i * 13 + k * 7 + 901);
    if (Math.abs(s - S_RAKA) < 1.2) continue;        // Raka's own place at his door
    if (r(1) < (s > -60 && s < -10 ? 0.15 : 0.55)) continue;
    out.push({s: s + (r(2) - 0.5) * 0.8, o: 1.1 + r(3) * 2.4, h: LAIN[i % LAIN.length], pose: POSE[i % POSE.length], dr: (r(4) - 0.5) * 1.2});
    if (s > -60 && s < -10 && r(5) < 0.6) out.push({s: s + 0.6, o: 3.6 + r(6) * 1.0, h: LAIN[(i + 5) % LAIN.length], pose: POSE[(i + 2) % POSE.length], dr: (r(7) - 0.5) * 1.6});
  }
  return out;
})();
// the crowd drawn round a camera (stage coordinates): none closer than `dekat`, none further than `jauh`, none near
// the given places; marah: those within 5 m of `ke` turn to it, grumbling
// the distance on the ground from p to the segment a-b
export const keGaris = (p: V3, a: V3, b: V3) => {
  const dx = b[0] - a[0], dz = b[2] - a[2], k = cl(((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(a[0] + dx * k - p[0], a[2] + dz * k - p[2]);
};
export const Kerumunan: React.FC<{cam: V3; frame: number; dekat?: number; jauh?: number; kosong?: V3[]; ke?: V3; expr?: string; marah?: string; hanya?: (p: Penunggu) => boolean; lihat?: V3[]; tunjuk?: boolean}> =
  ({cam, frame, dekat = 1.2, jauh = 60, kosong = [], ke, expr = 'biasa', marah = 'marah', hanya, lihat: sasaran = [], tunjuk = true}) => (
    <group>
      {PENUNGGU.map((q, i) => {
        if (hanya && !hanya(q)) return null;
        const p = P(q.s, q.o), d = Math.hypot(p[0] - cam[0], p[2] - cam[2]);
        if (d < dekat || d > jauh || kosong.some((k) => Math.hypot(k[0] - p[0], k[2] - p[2]) < 0.75)) return null;
        if (sasaran.some((t) => keGaris(p, cam, t) < 0.7)) return null;  // nobody between the lens and what it looks at
        const dk = ke ? Math.hypot(ke[0] - p[0], ke[2] - p[2]) : 99, lihat = dk < 5.5;
        const ry = lihat ? hadap(ke![0] - p[0], ke![2] - p[2]) : ryKeRel(q.s) + q.dr;
        return <Warga key={i} hero={q.h} pose={lihat ? (tunjuk && i % 3 === 0 ? 'menunjuk' : 'menoleh') : q.pose} expr={lihat ? marah : expr} frame={frame + i * 13} position={p} rotationY={lihat && i % 3 !== 0 ? ry - 0.9 : ry} bawa={q.h.pemeran === 'anak_sd' ? false : undefined} />;
      })}
    </group>
  );
// a white canvas sneaker, its sole at the origin, toe towards +z (the one that comes off Raka's left foot)
export const Sepatu: React.FC = () => (
  <group>
    <mesh position={[0, 0.012, 0.05]} scale={[0.052, 0.012, 0.135]}><sphereGeometry args={[1, 16, 10]} /><meshStandardMaterial color="#f1efe9" roughness={0.7} /></mesh>
    <mesh position={[0, 0.045, 0.04]} scale={[0.046, 0.04, 0.12]} castShadow><sphereGeometry args={[1, 16, 12]} /><meshStandardMaterial color="#e9e7e1" roughness={0.75} /></mesh>
    <mesh position={[0, 0.07, -0.03]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.032, 16]} /><meshStandardMaterial color="#2a2a2a" roughness={0.9} /></mesh>
    {[0.02, 0.045, 0.07].map((z) => <Box key={z} p={[0, 0.082 - z * 0.25, z]} s={[0.05, 0.006, 0.008]} c="#c9c6bf" shadow={false} />)}
  </group>
);
// a dark sock over Raka's left shoe (standing poses only: the leg straight under the hip)
export const KausKaki: React.FC = () => (
  <mesh position={[0.084, 0.05, 0.058]} rotation={[0, 0.12, 0]} scale={[0.064, 0.058, 0.15]}><sphereGeometry args={[1, 18, 12]} /><meshStandardMaterial color="#f0c419" roughness={0.95} /></mesh>
);
// the grandmother walks slowly: her place and the frame her legs move to
export const NENEK_V = 0.45;
export const langkahNenek = (tl: number) => Math.round(tl * 30 * 0.55);
export type Pejalan = {hero: Hero3D; pose?: string; expr: string; p: V3; ry: number; frame: number; bawa?: boolean};
export const Jalan: React.FC<Pejalan> = ({hero, pose = 'berjalan', expr, p, ry, frame, bawa}) => <Warga hero={hero} pose={pose} expr={expr} frame={frame} position={p} rotationY={ry} bawa={bawa} />;

// ------------------------------------------------------------------ the shot
// Bright afternoon, a crowd waiting for the commuter train. Nek Sumi, bent over her stick, walks slowly along the
// platform towards its straight far end. beat 1: high under the canopy's edge, looking down as she threads between the
// waiting people, those near her turning round and grumbling; 2: low at her feet from behind, the stick tip tapping
// the tiles, the straight part of the platform ahead; 3: from the foot of the stairs, the green door mark only a few
// steps away while she grows small down at the straight end.
export const nenek_tongkat_ujung_peron = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30), hero = nenek(s), expr = s.opsi.expr ?? 'biasa';
  const fN = langkahNenek(tl);
  if (beat === 2) {
    // on the start of the straight, the camera low behind her and a little to the side, gliding with her
    const sN = -6 + NENEK_V * tl, o = 2.4, p = P(sN, o);
    const cam = P(sN - 2.0 + 0.15 * u, o - 0.35, YP + 0.38), at = P(sN + 2.5, o - 0.15, YP + 0.62);
    return {
      cam: W(cam), at: W(at), fov: 46,
      benda: (
        <Peron>
          <Jalan hero={hero} expr={expr} p={p} ry={ryTangen(sN)} frame={fN} />
          <Kerumunan cam={cam} frame={frame} dekat={2.5} hanya={(q) => q.o > 3.2 || q.s < sN - 3} />
        </Peron>
      ),
    };
  }
  if (beat === 3) {
    // from the foot of the stairs looking along the platform to its straight end: the door mark by the stairs, close;
    // she is far off now, small at the end
    const sN = 24 + NENEK_V * tl, p = P(sN, 2.0);
    const cam = P(S_TANGGA - 0.9 + 0.6 * u, 2.5 - 0.2 * u, YP + 1.6), at = mixV(P(S_RAKA, 1.1), tambah(p, [0, 5.5, 0]), 0.8);
    return {
      cam: W(cam), at: W(at), fov: 32,
      benda: (
        <Peron>
          <Jalan hero={hero} expr={expr} p={p} ry={ryTangen(sN)} frame={fN} />
          <Kerumunan cam={cam} frame={frame} dekat={2} hanya={(q) => q.o > 2.6 || Math.abs(q.s - S_RAKA) > 4} lihat={[p, P(S_RAKA, 1.1)]} />
          {/* the mark by the stairs glows a little, so the eye goes to it */}
          <mesh position={P(S_RAKA, 1.12, YP + 0.012)} rotation={[-Math.PI / 2, 0, ryTangen(S_RAKA)]}>
            <ringGeometry args={[0.95, 1.08 + 0.04 * Math.sin(tl * 8), 40]} /><meshBasicMaterial color="#9dffb8" transparent opacity={0.55 + 0.25 * Math.sin(tl * 8)} toneMapped={false} />
          </mesh>
        </Peron>
      ),
    };
  }
  // beat 1: from high under the canopy's edge, looking down at her coming along between the waiting people
  const sN = -44 + NENEK_V * tl, o = 2.5, p = P(sN, o);
  const cam = P(sN + 5.8 - 0.6 * u, -0.1, YP + 4.4 - 0.3 * u), at = P(sN - 5, o + 0.6, YP + 0.2);
  return {
    cam: W(cam), at: W(at), fov: 44,
    benda: (
      <Peron>
        <Jalan hero={hero} expr={expr} p={p} ry={ryTangen(sN)} frame={fN} />
        <Kerumunan cam={cam} frame={frame} dekat={1.5} kosong={[p, P(sN + 0.8, o), P(sN + 1.6, o)]} ke={p} />
      </Peron>
    ),
  };
};
