import * as THREE from 'three';
import {ShotIn, ShotOut} from '../shots';
import {EKOR, KeretaBarang, Kontrakan, Latar, PANJANG, StasiunKecil, depanUntuk} from './kamar_kontrakan_jendela_rel';

// a soft patch of night (alpha in the texture): clear at the plane's -z (south) end, nearly black from the train's end
// northwards, its sides faded
let GELAP: THREE.Texture | null = null;
const gelapTex = () => {
  if (GELAP) return GELAP;
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d')!, img = g.createImageData(64, 256);
  // a long, gentle ramp along the line only: the plane is far wider and longer than the frame, so no edge ever shows
  for (let y = 0; y < 256; y++) for (let x = 0; x < 64; x++) {
    const v = y / 255, a = Math.min(Math.max(v / 0.16, 0), 1);
    img.data.set([255, 255, 255, Math.round(255 * 0.9 * a * a * (3 - 2 * a))], (y * 64 + x) * 4);
  }
  g.putImageData(img, 0, 0);
  GELAP = new THREE.CanvasTexture(c);
  return GELAP;
};
// Seen from above. 1: a night drone straight over the line: the whole container train, locomotive to last wagon, the
// two red lamps on its end, the end plain to see. 2: the same drone, but the end is dark and melts into the night: no
// telling where the train stops. 3: by day (an insert): behind the last wagon on the straight, two round red boards
// edged in white on its end, left and right.
export const hitung_gerbong_lengkap = (s: ShotIn): ShotOut => {
  const frame = Math.round(s.tl * 30), beat = s.opsi.beat ?? 1, front = depanUntuk(EKOR), mid = EKOR - PANJANG / 2 + 20;
  if (beat === 3) {
    return {cam: [0.12, 1.9, EKOR + 12.5 - 3 * s.u], at: [0, 2.55, EKOR - 3], fov: 40, benda: (
      <group><Kontrakan frame={frame} lampuKamar={0} /><StasiunKecil /><KeretaBarang front={front} frame={frame} buntut="papan" /></group>)};
  }
  if (beat === 2) {
    // the end under a deepening dark, strip by strip
    return {cam: [-0.3 + 3 * s.u, 232 - 6 * s.u, mid + 2.5], at: [0, 0, mid - 1], fov: 46, benda: (
      <group>
        <Latar frame={frame} terang={5} gelap />
        <KeretaBarang front={front} frame={frame} buntut="kosong" lampu besar={6} />
        <mesh position={[0, 9, EKOR + 155]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={6}>
          <planeGeometry args={[400, 400]} /><meshBasicMaterial map={gelapTex()} color="#020308" transparent depthWrite={false} fog={false} />
        </mesh>
      </group>)};
  }
  return {cam: [0.3, 238 - 10 * s.u, mid + 2.5], at: [0, 0, mid - 1], fov: 46, benda: (
    <group>
      <Latar frame={frame} terang={5} />
      <KeretaBarang front={front} frame={frame} buntut="nyala" lampu besar={20 + 3 * Math.sin(frame * 0.3)} />
    </group>)};
};
