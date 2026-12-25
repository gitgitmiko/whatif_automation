import {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {V3} from '../core';
import {RAKIT_GEDUNG} from './gedung';
import {Bahan, Rakit, bahan} from './rakit';
import {RAKIT_RUMAH} from './rumah';
import {RAKIT_UMUM} from './umum';

// Houses, tall buildings and public ones (mosques, a school, a market, a minimarket, Monas). L across the front, D front to back, H the top; warna: wall colours a copy may have.
type Data = {label: string; L: number; D: number; H: number; warna: string[]};
const TEMBOK = ['#f1e6cc', '#cfe3d6', '#f4ddc0', '#cfdeea', '#f0d4cf', '#f3e59a', '#e8e6de', '#bfe0dc'];
export const RUMAH = {
  joglo: {label: 'Rumah joglo', L: 8.4, D: 7.6, H: 5.9, warna: ['#f2d34a', '#efe2c0', '#9fc9a8']}, kampung: {label: 'Rumah kampung Jawa', L: 6.6, D: 7, H: 5.4, warna: ['#a9c8dc', '#d9cfb8', '#b9d4b4']},
  betawi: {label: 'Rumah Betawi', L: 7.4, D: 7.4, H: 5.8, warna: ['#ffffff']}, tembokan: {label: 'Rumah tembok kampung', L: 8, D: 6.8, H: 4.8, warna: TEMBOK},
  perumahan: {label: 'Rumah perumahan', L: 6.8, D: 8.4, H: 5.2, warna: ['#f7f6f1', '#ece6d8', '#e2e6e6', '#f3e9d4']}, tingkat: {label: 'Rumah tingkat', L: 7.6, D: 8.2, H: 7.9, warna: TEMBOK}, kontrakan: {label: 'Kontrakan petak', L: 11.6, D: 6.8, H: 3.8, warna: ['#e8efe6', '#f4ecd6', '#dfe9f0']},
} satisfies Record<string, Data>;
export const GEDUNG = {
  ruko: {label: 'Ruko tiga lantai', L: 10, D: 6.2, H: 11, warna: ['#f7f4ec', '#f4dcc0', '#d6e6ef', '#e6efd6']}, rusun: {label: 'Rumah susun', L: 24, D: 14, H: 20.8, warna: ['#e08a86', '#7fb0a0', '#e0a04a', '#7f9ec4']}, apartemen: {label: 'Apartemen', L: 25, D: 18, H: 90, warna: ['#3f9a3f', '#f0a51e', '#2456b0', '#d8262c']},
  beton: {label: 'Gedung perkantoran lama', L: 24, D: 21, H: 97, warna: ['#ffffff']}, pena: {label: 'Menara pena', L: 24, D: 22, H: 140, warna: ['#ffffff']}, lengkung: {label: 'Menara kaca lengkung', L: 24, D: 22, H: 122, warna: ['#ffffff']},
  mahkota: {label: 'Menara bermahkota', L: 25, D: 25, H: 133, warna: ['#ffffff']}, gelap: {label: 'Menara gelap', L: 22, D: 22, H: 110, warna: ['#ffffff']}, kembar: {label: 'Menara kembar', L: 27, D: 21, H: 125, warna: ['#ffffff']},
} satisfies Record<string, Data>;
export const UMUM = {
  masjid_tumpang: {label: 'Masjid atap tumpang', L: 19, D: 19, H: 12.5, warna: ['#f6f2e6']}, masjid_kubah: {label: 'Masjid berkubah', L: 21, D: 19, H: 23, warna: ['#f4f1e6', '#dcebd8', '#f3e6c8']}, sekolah: {label: 'Sekolah dasar', L: 27, D: 22, H: 7.5, warna: ['#f4ead0', '#cfe6d8', '#f7dfae']},
  pasar: {label: 'Pasar tradisional', L: 27, D: 19, H: 7, warna: ['#dfe7e2']}, minimarket: {label: 'Minimarket', L: 11, D: 11.5, H: 5, warna: ['#f4f4f0']}, monas: {label: 'Monas', L: 40, D: 40, H: 67, warna: ['#ffffff']},
} satisfies Record<string, Data>;
export const BANGUNAN = {...RUMAH, ...GEDUNG, ...UMUM};
export type JenisRumah = keyof typeof RUMAH;
export type JenisGedung = keyof typeof GEDUNG;
export type JenisUmum = keyof typeof UMUM;
export type JenisBangunan = keyof typeof BANGUNAN;
export const JENIS_BANGUNAN = Object.keys(BANGUNAN) as JenisBangunan[];

type Bagian_ = {bahan: Bahan; geo: THREE.BufferGeometry};
const JADI = new Map<string, Bagian_[]>();
const jadikan = (id: string, buat: (r: Rakit) => void) => { let b = JADI.get(id); if (!b) { const r = new Rakit(); buat(r); JADI.set(id, b = r.hasil()); } return b; };
const bentuk = (j: JenisBangunan) => jadikan(j, {...RAKIT_RUMAH, ...RAKIT_GEDUNG, ...RAKIT_UMUM}[j]);
export type Letak = {p: V3; ry?: number; c?: string};  // c: the wall colour of this copy

const Bagian: React.FC<{b: Bagian_; di: Letak[]; warna: string}> = ({b, di, warna}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), o = ref.current!;
    di.forEach((x, i) => { o.setMatrixAt(i, m.compose(new THREE.Vector3(...x.p), q.setFromEuler(new THREE.Euler(0, x.ry ?? 0, 0)), s)); if (b.bahan === 'dinding') o.setColorAt(i, new THREE.Color(x.c ?? warna)); });
    o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; o.computeBoundingSphere();
  }, [b, di, warna]);
  return <instancedMesh ref={ref} args={[b.geo, bahan(b.bahan), di.length]} castShadow receiveShadow dispose={null} />;
};
// many copies of one kind, at the cost of one
export const BanyakBangunan: React.FC<{jenis: JenisBangunan; di: Letak[]}> = ({jenis, di}) => <>{di.length > 0 && bentuk(jenis).map((b) => <Bagian key={`${jenis}${b.bahan}${di.length}`} b={b} di={di} warna={BANGUNAN[jenis].warna[0]} />)}</>;
const SATU: Letak[] = [{p: [0, 0, 0]}];
// anything else put together with Rakit (rooms); id names it: the same id is the same thing
export const Rakitan: React.FC<{id: string; buat: (r: Rakit) => void; di?: Letak[]}> = ({id, buat, di = SATU}) => <>{jadikan(id, buat).map((b) => <Bagian key={`${id}${b.bahan}${di.length}`} b={b} di={di} warna="#ffffff" />)}</>;
export const Bangunan: React.FC<{jenis: JenisBangunan; position?: V3; rotationY?: number; c?: string}> = ({jenis, position = [0, 0, 0], rotationY = 0, c}) => {
  const di = useMemo(() => [{p: [0, 0, 0] as V3, c}], [c]);
  return <group position={position} rotation={[0, rotationY, 0]}><BanyakBangunan jenis={jenis} di={di} /></group>;
};
