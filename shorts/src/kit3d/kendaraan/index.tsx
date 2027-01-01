import {Pose} from '../person';
import {V3} from '../core';
import {NamaPemeran, Pemeran} from '../tokoh/pemeran';
import {Andong, Becak, GerobakBakso, GerobakKayu, MotorBebek, MotorMatic, Onthel} from './jalanan';
import {Angkot, Bajaj, BusAntarkota, BusKota, K, MobilKota, Mpv, Pikap, Taksi, TrukBak, TrukBoks, TrukSampah, TrukTangki} from './mobil';

// Every road vehicle of the world. c: the paint colour (where it may vary); L: length in metres; naik: where the rider
// or driver of an open vehicle sits (x, y) and how far apart the hands are from the body's middle.
type Data = {label: string; L: number; Gambar: React.FC<K>; naik?: {x: number; y: number; sendi: Partial<Pose>}};
const motor: Partial<Pose> = {sh: [[-0.74, 0.16], [-0.74, 0.16]], el: [-0.5, -0.5], hip: [-1.32, -1.32], knee: [1.32, 1.32], lean: 0.02, y: -0.3};
const kayuh = (jarak: number): Partial<Pose> => { const a = -jarak / 0.7, k = (s: number) => 0.28 * Math.sin(a + (s > 0 ? 0 : Math.PI)); return {sh: [[-0.72, 0.16], [-0.72, 0.16]], el: [-0.42, -0.42], hip: [-1.02 - k(1), -1.02 - k(-1)], knee: [1.05 + k(1) * 1.3, 1.05 + k(-1) * 1.3], lean: 0.12, y: -0.12}; };
export const KENDARAAN = {
  mpv: {label: 'Mobil keluarga', L: 4.2, Gambar: Mpv}, mobil_kota: {label: 'Mobil kota', L: 3.8, Gambar: MobilKota}, taksi: {label: 'Taksi', L: 4.2, Gambar: Taksi},
  angkot: {label: 'Angkot', L: 4, Gambar: Angkot}, pikap: {label: 'Pikap', L: 4.1, Gambar: Pikap}, pikap_gas: {label: 'Pikap gas melon', L: 4.1, Gambar: (p) => <Pikap {...p} gas />}, bajaj: {label: 'Bajaj', L: 2.7, Gambar: Bajaj},
  bus_kota: {label: 'Bus kota', L: 12, Gambar: BusKota}, bus_antarkota: {label: 'Bus antarkota', L: 12, Gambar: BusAntarkota},
  truk_bak: {label: 'Truk bak kuning', L: 6.1, Gambar: TrukBak}, truk_boks: {label: 'Truk boks', L: 6.1, Gambar: TrukBoks}, truk_sampah: {label: 'Truk sampah', L: 6.1, Gambar: TrukSampah}, truk_tangki: {label: 'Truk tangki BBM', L: 6.4, Gambar: TrukTangki},
  motor_matic: {label: 'Motor matic', L: 1.9, Gambar: MotorMatic, naik: {x: -0.2, y: 0.37, sendi: motor}}, motor_bebek: {label: 'Motor bebek', L: 1.95, Gambar: MotorBebek, naik: {x: -0.2, y: 0.34, sendi: motor}},
  onthel: {label: 'Sepeda onthel', L: 1.85, Gambar: Onthel, naik: {x: -0.25, y: 0.38, sendi: {}}}, becak: {label: 'Becak', L: 2.4, Gambar: Becak, naik: {x: -0.66, y: 0.4, sendi: {}}},
  gerobak_bakso: {label: 'Gerobak bakso', L: 2, Gambar: GerobakBakso}, gerobak_kayu: {label: 'Gerobak nasi goreng', L: 2, Gambar: GerobakKayu}, andong: {label: 'Andong', L: 4.6, Gambar: Andong},
} satisfies Record<string, Data>;
export type JenisKendaraan = keyof typeof KENDARAAN;
export const JENIS_KENDARAAN = Object.keys(KENDARAAN) as JenisKendaraan[];

export type KendaraanProps = {jenis: JenisKendaraan; jarak?: number; c?: string; lit?: boolean; position?: V3; rotationY?: number;
  siapa?: NamaPemeran; expr?: string; frame?: number; standar?: boolean};  // siapa: the one riding it (motorcycles, bicycle, becak); standar: side stand down, only for a parked motorcycle nobody holds
// jarak: metres driven so far, which turns the wheels (and walks the horse). The front looks towards +x, y = 0 is the road.
export const Kendaraan: React.FC<KendaraanProps> = ({jenis, jarak = 0, c, lit = false, position, rotationY = 0, siapa, expr, frame = 0, standar}) => {
  const {Gambar, naik}: Data = KENDARAAN[jenis], kayuhan = jenis === 'onthel' || jenis === 'becak';
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Gambar key={jenis} c={c} jarak={jarak} lit={lit} standar={standar} />
      {siapa && naik && <Pemeran siapa={siapa} expr={expr} frame={frame} bawa={false} position={[naik.x, naik.y, 0]} rotationY={Math.PI / 2} sendi={kayuhan ? kayuh(jarak) : naik.sendi} />}
    </group>
  );
};
