import {Box, V3} from '../core';
import {NamaPemeran, Pemeran} from '../tokoh/pemeran';
import {Angkringan, Kampung, Kios, Madura, Padang, PecelLele, W, Warkop, Warteg} from './warung';

// Every warung of the world. L across the front, D front to back, H the top; penjual and pembeli: where the seller and
// the customers stand or sit (feet), in the warung's own frame, its front towards +z.
export type Tempat = {p: V3; ry: number; pose: 'berdiri' | 'duduk'};
const T = (x: number, y: number, z: number, ry: number, pose: Tempat['pose'] = 'berdiri'): Tempat => ({p: [x, y, z], ry, pose});
type Data = {label: string; L: number; D: number; H: number; c: string; atap: string; Gambar: React.FC<W>; penjual: Tempat; siapa: NamaPemeran; pembeli: Tempat[]};
const U = Math.PI;  // turned towards the counter
export const WARUNG = {
  warkop: {label: 'Warung kopi', L: 4.9, D: 4.6, H: 3, c: '#5fae9a', atap: '#8d9b8f', Gambar: Warkop, siapa: 'bapak_kampung', penjual: T(0.4, 0.1, 0.4, 0), pembeli: [T(-0.9, 0, 1.8, U, 'duduk'), T(0.1, 0, 1.8, U, 'duduk'), T(1.65, 0, 1.88, U + 0.5, 'duduk')]},
  warung_madura: {label: 'Warung Madura', L: 4.8, D: 4.4, H: 3.4, c: '#ece6d6', atap: '#c9c3b4', Gambar: Madura, siapa: 'pemuda', penjual: T(0.6, 0.1, 0.35, 0), pembeli: [T(0.5, 0, 2.5, U), T(-0.5, 0, 2.6, U - 0.3)]},
  warteg: {label: 'Warung Tegal', L: 4.9, D: 4, H: 3.1, c: '#8cc6df', atap: '#a8693f', Gambar: Warteg, siapa: 'ibu', penjual: T(0.2, 0.1, -0.6, 0), pembeli: [T(-0.75, 0.08, 1.14, U, 'duduk'), T(0.6, 0.08, 1.14, U, 'duduk')]},
  warung_padang: {label: 'Rumah makan Padang', L: 6.6, D: 5.6, H: 6, c: '#f0b52c', atap: '#8f3b22', Gambar: Padang, siapa: 'bapak', penjual: T(-1.7, 0.1, 1.2, 0), pembeli: [T(1.3, 0.1, 0.6, 0, 'duduk'), T(2.1, 0.1, 1.8, U, 'duduk'), T(0.1, 0, 3.3, U)]},
  warung_kampung: {label: 'Warung kampung', L: 4.4, D: 3.6, H: 3.4, c: '#c9a468', atap: '#93503a', Gambar: Kampung, siapa: 'nenek', penjual: T(0.1, 0.18, 0.55, 0), pembeli: [T(0.3, 0, 1.95, U), T(-2.05, 0, 0.45, -U / 2, 'duduk'), T(-2.05, 0, 1.1, -U / 2, 'duduk')]},
  angkringan: {label: 'Angkringan', L: 3.5, D: 3, H: 2.6, c: '#7a4a28', atap: '#2a62b8', Gambar: Angkringan, siapa: 'bapak', penjual: T(0.3, 0, -0.95, 0), pembeli: [T(-0.6, 0, 1.0, U, 'duduk'), T(0.4, 0, 1.0, U, 'duduk'), T(-1.45, 0, 0, U / 2, 'duduk')]},
  pecel_lele: {label: 'Tenda pecel lele', L: 4.9, D: 3.9, H: 2.9, c: '#fbf8ee', atap: '#e8702a', Gambar: PecelLele, siapa: 'pemuda', penjual: T(1.65, 0, 0.5, 0), pembeli: [T(-1.4, 0, 0.88, U, 'duduk'), T(-0.4, 0, -0.55, 0, 'duduk'), T(-1.6, 0, -0.55, 0, 'duduk')]},
  kios: {label: 'Kios', L: 2.7, D: 1.8, H: 2.6, c: '#c0262c', atap: '#d9dcdc', Gambar: Kios, siapa: 'ibu_pedagang', penjual: T(-1.55, 0, 0.58, 0.4, 'duduk'), pembeli: [T(0.4, 0, 1.15, U)]},
} satisfies Record<string, Data>;
export type JenisWarung = keyof typeof WARUNG;
export const JENIS_WARUNG = Object.keys(WARUNG) as JenisWarung[];

export type WarungProps = {jenis: JenisWarung; position?: V3; rotationY?: number;
  nama?: string;                        // what the sign says; without it the usual made-up name
  penjual?: NamaPemeran | false;        // who sells (false: nobody)
  pembeli?: NamaPemeran[];              // customers, on the places of WARUNG[jenis].pembeli in order
  lit?: boolean; frame?: number; jauh?: boolean};  // lit: lamps on, for the evening; jauh: only its bulk, for the distance
const Orang: React.FC<{siapa: NamaPemeran; t: Tempat; frame: number}> = ({siapa, t, frame}) => <Pemeran siapa={siapa} pose={t.pose} expr="senang" bawa={false} frame={frame} position={t.p} rotationY={t.ry} />;
export const Warung: React.FC<WarungProps> = ({jenis, position, rotationY = 0, nama, penjual, pembeli = [], lit = false, frame = 0, jauh}) => {
  const w: Data = WARUNG[jenis];
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {jauh ? <><Box p={[0, w.H * 0.4, -0.2]} s={[w.L * 0.9, w.H * 0.8, w.D * 0.7]} c={w.c} r={0.9} /><Box p={[0, w.H * 0.84, 0]} s={[w.L, 0.18, w.D * 0.9]} c={w.atap} r={0.8} /></> : <w.Gambar key={jenis} nama={nama} lit={lit} />}
      {!jauh && penjual !== false && <Orang siapa={penjual ?? w.siapa} t={w.penjual} frame={frame} />}
      {!jauh && pembeli.slice(0, w.pembeli.length).map((s, i) => <Orang key={i} siapa={s} t={w.pembeli[i]} frame={frame + i * 17} />)}
    </group>
  );
};
