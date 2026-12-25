import {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {V3} from '../core';
import {Letak, Rakitan} from '../bangunan';
import {Rakit} from '../bangunan/rakit';
import {NamaPemeran, Pemeran} from '../tokoh/pemeran';
import {JenisKereta} from '../kereta/armada';
import {Halaman, Jalan, Perlintasan, Peron} from './luar';
import {BARIS_EKO, BARIS_EKS, KRL, ekonomi, eksekutif, krl} from './kereta';
import {dapur, kamar, ruang_tamu} from './rumah';
import {KURSI_TUNGGU, MEJA_KELAS, kantor, kelas, tunggu} from './umum';
import {angkot, pos_jaga, puskesmas} from './tambahan';

// Rooms to set a story in. Everything is in the room's own frame: y = 0 its floor, its middle at the origin. tempat:
// where people stand or sit (feet, turn, pose); kamera: views that work in an upright picture. Walls, floor and
// ceiling show only from inside, so a camera may stand outside and look in.
export type Tempat = {p: V3; ry: number; pose: string};
export type Kamera = {cam: V3; at: V3; fov: number};
type Data = {label: string; w: number; d: number; h: number; buat: (r: Rakit) => void; luar: 'jalan' | 'jalan_raya' | 'halaman' | 'peron' | 'perlintasan'; tempat: Record<string, Tempat>; kamera: Record<string, Kamera>; lampu: [V3, number][]};
const T = (x: number, y: number, z: number, ry: number, pose = 'berdiri'): Tempat => ({p: [x, y, z], ry, pose});
const K = (cam: V3, at: V3, fov: number): Kamera => ({cam, at, fov});
const U = Math.PI, B = Math.PI / 2;
const kursiKereta = (X: number[], hadap: (i: number) => 1 | -1, y: number) => Object.fromEntries(X.flatMap((x, i) => [['A', -1.08], ['B', -0.56], ['C', 0.56], ['D', 1.08]].map(([n, z]) => [`${i + 1}${n}`, T(x + hadap(i) * 0.03, y, z as number, hadap(i) * B, 'duduk')])));
const lampuKereta: [V3, number][] = [[[-6, 1.95, 0], 5], [[-2, 1.95, 0], 5], [[2, 1.95, 0], 5], [[6, 1.95, 0], 5]];
export const RUANG = {
  krl: {label: 'Dalam KRL', w: 19, d: 2.72, h: 2.28, buat: krl, luar: 'jalan', lampu: lampuKereta,
    tempat: {...Object.fromEntries([-1.14, -0.23, 0.69, 3.78, 4.7, 5.62].flatMap((x, i) => [[`kiri${i + 1}`, T(x, 0.01, -1.05, 0, 'duduk')], [`kanan${i + 1}`, T(x, 0.01, 1.05, U, 'duduk')]])), prioritas1: T(8.45, 0.01, 1.05, U, 'duduk'), prioritas2: T(8.45, 0.01, -1.05, 0, 'duduk'),
      berdiri1: T(-0.7, 0, 0.42, U), berdiri2: T(1.5, 0, -0.4, 0), berdiri3: T(4.3, 0, 0.42, U), berdiri4: T(-3.0, 0, 0.1, B), pintu: T(2.45, 0, 0.8, 0), pintu_dalam: T(2.45, 0, 0.55, U)},
    kamera: {lorong: K([-5.6, 1.6, 0.1], [2.5, 1.1, 0], 56), bangku: K([-0.25, 1.36, -1.2], [-0.25, 1.0, 1.05], 66), wajah: K([0.0, 1.22, -0.35], [-0.23, 1.12, 1.05], 44), pintu: K([0.4, 1.5, -0.75], [2.55, 1.15, 1.2], 58)}},
  gerbong_ekonomi: {label: 'Kereta ekonomi', w: 17.6, d: 2.84, h: 2.42, buat: ekonomi, luar: 'jalan', lampu: lampuKereta,
    tempat: {...kursiKereta(BARIS_EKO, (i) => (i % 2 ? -1 : 1), 0), lorong1: T(-2.0, 0, 0, B), lorong2: T(3.6, 0, 0, -B)},
    kamera: {lorong: K([-5.4, 1.75, 0], [3, 1.05, 0], 56), hadapan: K([0.22, 1.35, -2.1], [0.22, 0.98, 1.0], 58), wajah: K([0.45, 1.28, 0.12], [-0.52, 1.14, 0.62], 52), jendela: K([-0.1, 1.3, -0.1], [0.3, 1.15, 1.42], 58)}},
  gerbong_eksekutif: {label: 'Kereta eksekutif', w: 17.6, d: 2.84, h: 2.42, buat: eksekutif, luar: 'jalan', lampu: lampuKereta,
    tempat: {...kursiKereta(BARIS_EKS, () => 1, 0.04), lorong1: T(-1.5, 0, 0, B), lorong2: T(4.0, 0, 0, -B)},
    kamera: {lorong: K([-6.2, 1.8, 0], [3, 1.1, 0], 56), depan: K([5.2, 1.75, 0], [-3, 0.95, 0], 56), wajah: K([0.8, 1.3, 0.02], [0.13, 1.17, 0.72], 52), jendela: K([0.72, 1.36, -0.2], [0.28, 1.12, 1.3], 60)}},
  ruang_tamu: {label: 'Ruang tamu', w: 5, d: 4.4, h: 2.9, buat: ruang_tamu, luar: 'halaman', lampu: [[[0, 2.6, 0], 9]],
    tempat: {sofa1: T(-1.97, 0.01, -0.97, B, 'duduk'), sofa2: T(-1.97, 0.01, -0.35, B, 'duduk'), sofa3: T(-1.97, 0.01, 0.27, B, 'duduk'), kursi_belakang1: T(-0.35, 0.01, -1.62, 0, 'duduk'), kursi_belakang2: T(0.5, 0.01, -1.62, 0, 'duduk'), kursi_kanan: T(1.02, 0.01, 0.3, -B, 'duduk'), pintu: T(1.5, 0, 1.55, U), tengah: T(0.45, 0, 1.0, U)},
    kamera: {lebar: K([0.75, 1.72, 2.12], [-1.05, 0.85, -1.2], 68), sofa: K([0.75, 1.25, -0.2], [-1.95, 0.95, -0.35], 52), pintu: K([-1.2, 1.5, -1.6], [1.4, 1.05, 1.9], 56), dinding: K([0.35, 1.45, 2.0], [0.05, 1.2, -2.2], 58)}},
  dapur: {label: 'Dapur', w: 4, d: 3.4, h: 2.8, buat: dapur, luar: 'halaman', lampu: [[[0, 2.5, 0.1], 8]],
    tempat: {kompor: T(-1.15, 0, -0.78, U), wastafel: T(0.35, 0, -0.78, U), meja_kiri: T(-1.05, 0, 0.6, -B), makan1: T(0.2, 0.01, 1.13, U, 'duduk'), makan2: T(0.95, 0.01, 1.13, U, 'duduk'), tengah: T(-0.5, 0, 0.5, 0)},
    kamera: {lebar: K([1.75, 1.75, 1.6], [-0.75, 0.95, -1.15], 66), kompor: K([0.45, 1.5, 0.35], [-1.2, 1.12, -1.3], 52), meja: K([0.55, 1.45, -1.0], [0.55, 0.85, 1.1], 56), jendela: K([0.0, 1.5, 1.2], [0, 1.35, -1.7], 52)}},
  kamar: {label: 'Kamar tidur', w: 3.8, d: 3.4, h: 2.8, buat: kamar, luar: 'halaman', lampu: [[[0, 2.5, 0.1], 7]],
    tempat: {tepi_kasur: T(-0.5, 0.1, -0.48, 0, 'duduk'), kursi_belajar: T(0.98, 0.0, 0.55, B, 'duduk'), jendela: T(-1.25, 0, 0.1, -B), tengah: T(0.1, 0, 0.5, U), pintu: T(1.15, 0, 1.2, U)},
    kamera: {lebar: K([1.75, 1.75, 1.6], [-0.75, 0.6, -0.95], 66), kasur: K([0.3, 1.3, 1.3], [-0.45, 0.75, -0.9], 56), meja: K([-0.7, 1.35, 0.95], [1.35, 0.95, 0.5], 52), jendela: K([0.9, 1.45, 0.3], [-1.9, 1.25, -0.3], 52)}},
  ruang_kelas: {label: 'Ruang kelas SD', w: 7, d: 6.4, h: 3.1, buat: kelas, luar: 'halaman', lampu: [[[-1.6, 2.8, 0.2], 10], [[1.6, 2.8, 0.2], 10]],
    tempat: {guru: T(0.75, 0.16, -2.35, 0), papan: T(-1.0, 0.16, -2.65, 0.3), meja_guru: T(-2.2, 0.17, -2.77, 0, 'duduk'), maju: T(1.5, 0, -1.65, -0.5), pintu: T(2.9, 0, -2.3, -B), ...Object.fromEntries(MEJA_KELAS.flatMap(([x, , z], i) => [[`murid${i * 2 + 1}`, T(x - 0.29, -0.02, z + 0.43, U, 'duduk')], [`murid${i * 2 + 2}`, T(x + 0.29, -0.02, z + 0.43, U, 'duduk')]]))},
    kamera: {belakang: K([1.25, 2.05, 3.05], [-0.4, 1.2, -2.8], 60), murid: K([0.5, 1.7, -2.75], [-0.1, 0.75, 1.2], 60), guru: K([-0.4, 1.35, 0.3], [0.7, 1.35, -2.6], 48), dinding: K([-0.6, 1.6, -1.2], [0.5, 1.6, 3.2], 56)}},
  ruang_tunggu: {label: 'Ruang tunggu stasiun', w: 11, d: 7, h: 3.8, buat: tunggu, luar: 'peron', lampu: [[[-3, 3.4, 0], 14], [[2.5, 3.4, 0], 14]],
    tempat: {...Object.fromEntries(KURSI_TUNGGU.flatMap(([x, , z], i) => [0, 1, 2, 3].map((k) => [`kursi${i * 4 + k + 1}`, T(x - 0.84 + k * 0.56, 0, z, U, 'duduk')]))), loket1: T(-3.9, 0, -2.75, U), loket2: T(-2.3, 0, -2.75, U), antre1: T(-3.9, 0, -2.0, U), petugas1: T(-3.9, 0, -4.35, 0), petugas2: T(-2.3, 0, -4.35, 0), gerbang: T(2.62, 0, -1.7, U), mesin: T(4.45, 0, 0.55, B), masuk: T(1.0, 0, 2.6, U)},
    kamera: {lebar: K([3.6, 2.1, 2.9], [-2.2, 1.5, -2.9], 60), loket: K([-1.9, 1.6, -0.6], [-3.5, 1.45, -3.5], 58), kursi: K([-0.9, 1.45, -2.6], [-1.3, 0.9, 0.9], 58), gerbang: K([2.2, 1.7, 1.4], [2.9, 1.4, -3.4], 56)}},
  kantor: {label: 'Kantor kelurahan', w: 7, d: 5.4, h: 3, buat: kantor, luar: 'halaman', lampu: [[[-1.8, 2.7, -0.3], 9], [[1.4, 2.7, -0.3], 9]],
    tempat: {petugas1: T(-2.3, 0.02, -1.1, 0, 'duduk'), petugas2: T(-0.7, 0.02, -1.1, 0, 'duduk'), petugas3: T(0.9, 0.02, -1.1, 0, 'duduk'), warga1: T(-2.3, 0, 0.95, U), warga2: T(-0.7, 0, 0.95, U), warga3: T(0.9, 0, 0.95, U), tunggu1: T(-2.75, 0, 2.06, U, 'duduk'), tunggu2: T(-2.13, 0, 2.06, U, 'duduk'), tunggu3: T(-1.51, 0, 2.06, U, 'duduk'), tunggu4: T(-0.89, 0, 2.06, U, 'duduk'), pintu: T(2.2, 0, 2.0, U)},
    kamera: {lebar: K([3.2, 1.9, 2.5], [-1.0, 1.1, -1.3], 64), pelayanan: K([0.5, 1.6, 2.5], [-0.8, 1.2, -1.2], 54), petugas: K([-0.2, 1.45, 1.2], [-0.75, 1.1, -1.2], 48), tunggu: K([-1.5, 1.6, 0.6], [-1.85, 0.85, 2.15], 66)}},
  angkot: {label: 'Dalam angkot', w: 3.65, d: 1.72, h: 1.66, buat: angkot, luar: 'jalan_raya', lampu: [[[-0.8, 1.45, 0], 1.2]],
    tempat: {...Object.fromEntries([-1.62, -1.16, -0.7, -0.24, 0.22].map((x, i) => [`kanan${i + 1}`, T(x, 0.005, 0.62, U, 'duduk')])), ...Object.fromEntries([-1.62, -1.2, -0.8].map((x, i) => [`kiri${i + 1}`, T(x, 0.005, -0.62, 0, 'duduk')])), bangku_kecil: T(0.5, -0.02, -0.36, -B, 'duduk'), supir: T(0.93, -0.01, 0.42, B, 'duduk'), depan: T(0.93, -0.01, -0.42, B, 'duduk')},
    kamera: {lebar: K([-2.3, 1.4, 0], [1.0, 0.72, 0], 64), penumpang: K([-0.06, 1.32, -1.0], [-0.42, 0.95, 0.75], 64), wajah: K([-0.15, 1.2, -0.35], [-0.72, 1.08, 0.6], 56), supir: K([2.35, 1.3, -0.1], [0.6, 1.0, 0.25], 52), pintu: K([-1.35, 1.5, 0.22], [0.2, 0.8, -0.75], 62)}},
  pos_palang: {label: 'Pos penjaga palang', w: 3.4, d: 2.9, h: 2.7, buat: pos_jaga, luar: 'perlintasan', lampu: [[[0, 2.4, 0], 6]],
    tempat: {petugas: T(-0.35, 0, 0.32, 0, 'duduk'), meja: T(0.62, 0, 0.35, B, 'duduk'), berdiri: T(-1.2, 0, 0.7, 0), tengah: T(0.15, 0, -0.6, 0), pintu: T(-0.92, 0, -1.0, 0)},
    kamera: {lebar: K([-0.1, 1.85, -1.36], [0.22, 1.12, 1.2], 72), jendela: K([-0.35, 1.68, -0.95], [1.75, 1.25, 4], 60), petugas: K([-0.8, 1.6, 2.0], [-0.3, 1.08, 0.1], 54), meja: K([-0.7, 1.55, -0.5], [1.3, 0.95, 0.4], 56), dinding: K([0.7, 1.6, 1.7], [0.72, 1.5, -1.4], 64)}},
  puskesmas: {label: 'Puskesmas', w: 7.4, d: 5.6, h: 3, buat: puskesmas, luar: 'halaman', lampu: [[[-1.8, 2.6, 0.1], 5.5], [[1.8, 2.6, 0.1], 5.5]],
    tempat: {petugas: T(-2.45, 0, -1.75, 0), daftar: T(-2.3, 0, -0.45, U), ...Object.fromEntries([0, 1, 2, 3].map((i) => [`tunggu${i + 1}`, T(-3.25, 0.01, -0.05 + i * 0.62, B, 'duduk')])), dokter: T(0.75, 0.02, -1.95, 0, 'duduk'), pasien: T(0.75, 0.02, -0.55, U, 'duduk'), pengantar: T(1.72, 0, -1.15, -B), kasur: T(2.75, 0.77, -1.5, 0, 'berbaring'), timbangan: T(1.45, 0.09, 0.75, -0.4), pintu: T(-1.6, 0, 2.2, U)},
    kamera: {lebar: K([1.5, 1.95, 2.7], [-1.25, 1.25, -1.6], 68), periksa: K([2.0, 1.55, 1.1], [0.95, 0.95, -1.7], 58), dokter: K([0.2, 1.35, 0.1], [0.75, 1.1, -1.95], 48), daftar: K([-0.7, 1.6, 1.4], [-2.5, 1.2, -1.6], 58), tunggu: K([-0.9, 1.5, 1.0], [-3.5, 0.95, 0.9], 60), kasur: K([1.35, 1.5, 0.2], [2.8, 0.85, -1.7], 58)}},
} satisfies Record<string, Data>;
export type JenisRuang = keyof typeof RUANG;
export const JENIS_RUANG = Object.keys(RUANG) as JenisRuang[];

// Where a room stands unless told otherwise: far from the railway world, out of its sight.
export const PANGGUNG: V3 = [3000, 0, 3000];
export const diRuang = ([x, y, z]: V3): V3 => [PANGGUNG[0] + x, PANGGUNG[1] + y, PANGGUNG[2] + z];
export const tempatRuang = (jenis: JenisRuang, nama: string): Tempat => { const t = (RUANG[jenis] as Data).tempat[nama]; if (!t) throw new Error(`${jenis} has no place ${nama}`); return {...t, p: diRuang(t.p)}; };
export const kameraRuang = (jenis: JenisRuang, nama: string): Kamera => { const k = (RUANG[jenis] as Data).kamera[nama]; if (!k) throw new Error(`${jenis} has no view ${nama}`); return {cam: diRuang(k.cam), at: diRuang(k.at), fov: k.fov}; };

// ------------------------------------------------------------------ what moves in the commuter coach
const daunPintu = (r: Rakit) => { const w = KRL.pw / 2; r.kotak([0, 0.95, 0], [w - 0.01, 1.9, 0.035], '#c4cacd'); r.kotak([0, 1.32, 0], [w - 0.16, 0.86, 0.045], '#4f6675', {b: 'kaca'}); for (const s of [-1, 1]) r.kotak([s * (w / 2 - 0.012), 0.95, 0], [0.018, 1.9, 0.05], '#3a3f45'); r.kotak([0, 0.62, 0.022], [w - 0.2, 0.16, 0.004], '#f2c21f'); };
const Pintu: React.FC<{buka: number; sisi: 1 | -1}> = ({buka, sisi}) => {
  const di = useMemo(() => [1, -1].flatMap((s) => KRL.pintu.flatMap((x) => [-1, 1].map((k): Letak => ({p: [x + k * (KRL.pw / 4 + (s === sisi ? buka : 0) * 0.62), 0, s * (KRL.hw + 0.035)], ry: s > 0 ? U : 0})))), [buka, sisi]);
  return <Rakitan id="daun-krl" buat={daunPintu} di={di} />;
};
const GANTUNG = [-1, 1].flatMap((s) => [-6.2, -5.7, -5.2, -4.7, -4.2, -3.7, -1.35, -0.85, -0.35, 0.15, 0.65, 1.15, 3.6, 4.1, 4.6, 5.1, 5.6, 6.1].map((x) => [x, 1.93, s * (KRL.hw - 0.54)] as V3));
const Pegangan: React.FC<{ayun: number}> = ({ayun}) => {
  const tali = useRef<THREE.InstancedMesh>(null), ring = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => { GANTUNG.forEach(([x, y, z], i) => { const a = 0.13 * Math.sin(ayun * 0.42 + i * 0.35) + 0.04 * Math.sin(ayun * 1.3 + i), m = new THREE.Matrix4().makeRotationZ(a).setPosition(x, y, z); tali.current!.setMatrixAt(i, m); ring.current!.setMatrixAt(i, m); }); for (const r of [tali, ring]) { r.current!.instanceMatrix.needsUpdate = true; r.current!.computeBoundingSphere(); } }, [ayun]);
  const g = useMemo(() => { const t = new THREE.BoxGeometry(0.03, 0.2, 0.008); t.translate(0, -0.1, 0); const r = new THREE.TorusGeometry(0.075, 0.011, 7, 3); r.rotateZ(Math.PI / 2); r.translate(0, -0.27, 0); return {t, r}; }, []);
  return <><instancedMesh ref={tali} args={[g.t, undefined, GANTUNG.length]}><meshStandardMaterial color="#e8e4d8" roughness={0.8} /></instancedMesh><instancedMesh ref={ring} args={[g.r, undefined, GANTUNG.length]}><meshStandardMaterial color="#23272d" roughness={0.4} /></instancedMesh></>;
};

export type RuangProps = {jenis: JenisRuang; frame?: number; position?: V3; rotationY?: number;
  jalan?: number;                          // coaches: metres travelled (v * seconds); the land passes, the straps swing
  pintu?: number; sisiPintu?: 1 | -1;      // krl: how far the doors on one side stand open (0-1); 1 = the +z side
  palang?: number; kereta?: number; jenisKereta?: JenisKereta;  // pos_palang: the gates (0 up, 1 down); x of the passing train's nose, going to +x (about -40 to 200)
  isi?: Record<string, NamaPemeran>;       // extras on named places: {kanan1: 'ibu', berdiri2: 'ojol'}
  luar?: boolean; lampu?: number};         // luar false: nothing outside (the room stands in the railway world); lampu: how bright the lamps are, 0-1
export const Ruang: React.FC<RuangProps> = ({jenis, frame = 0, position = PANGGUNG, rotationY = 0, jalan = 0, pintu = 0, sisiPintu = 1, palang = 0, kereta, jenisKereta = 'krl_205', isi = {}, luar = true, lampu = 1}) => {
  const r: Data = RUANG[jenis];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Rakitan key={jenis} id={`ruang-${jenis}`} buat={r.buat} />
      {jenis === 'krl' && <><Pintu buka={pintu} sisi={sisiPintu} /><Pegangan ayun={jalan} /></>}
      {luar && (r.luar === 'jalan' ? <Jalan jalan={jalan} /> : r.luar === 'jalan_raya' ? <Jalan jalan={jalan} turun={0.36} aspal /> : <><Halaman depan={r.luar === 'peron'} rel={r.luar === 'perlintasan'} />{r.luar === 'peron' && <Peron />}{r.luar === 'perlintasan' && <Perlintasan palang={palang} kereta={kereta} jenis={jenisKereta} frame={frame} />}</>)}
      {r.lampu.map(([p, i], k) => <pointLight key={k} position={p} intensity={i * lampu} distance={9} decay={1.7} color="#fff3dc" />)}
      {Object.entries(isi).map(([n, siapa], i) => { const t = r.tempat[n]; if (!t) throw new Error(`${jenis} has no place ${n}`); return <Pemeran key={n} siapa={siapa} pose={t.pose} bawa={false} topi={siapa !== 'anak_sd' || r.luar.startsWith('jalan')} frame={frame + i * 19} position={t.p} rotationY={t.ry} />; })}
    </group>
  );
};
