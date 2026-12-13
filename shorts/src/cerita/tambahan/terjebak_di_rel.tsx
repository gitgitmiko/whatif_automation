import {smooth} from '../../kit3d/core';
import {Motor, PENUMPANG, ShotIn, ShotOut, kursi} from '../shots';
import {DEK, LampuMati, PALANG_BUKA, antrean, pengendara} from './seberang_macet';

// The level crossing, a low drone from the north side: the far side is jammed, and the character has ridden on anyway
// and stopped right on track 1, his front wheel against the last car's bumper, another bike tight behind him. naik:
// the gates still open and dark, he glances about; turun: the red lights start blinking and both arms come slowly down,
// shutting him in on the rails, and he looks left and right. The camera drifts in on him the whole line.
const cl = (x: number) => Math.min(Math.max(x, 0), 1);

export const terjebak_di_rel = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, tk = o.tokoh ?? 'kurir';
  const hero = s.tokoh[tk] ?? PENUMPANG[1], z = kursi(s, tk), turun = o.palang === 'turun';
  // the arms: from upright to down over most of the line, starting a beat in
  const down = turun ? smooth(cl((tl - 0.25) / Math.max(s.T * 0.85, 1))) : 0;
  const palang = Math.max(PALANG_BUKA, down);
  // his head (whole upper body on the bike) turning left and right; a calm glance when nothing is happening yet
  const look = turun ? 0.55 * Math.sin(tl * 2.8) : 0.18 * Math.sin(tl * 1.3);
  const me = pengendara(hero, o.expr ?? 'biasa', 0.1, DEK, z, 'menyetir', -Math.PI / 2 + look);
  const motor: Motor[] = [me, pengendara(PENUMPANG[2], turun ? 'takut' : 'biasa', 2.05, DEK, z - 0.25)];
  const blink = Math.floor(tl * 2.5) % 2 === 0;
  return {
    // north-west of him, low: the queue's last car in front, him and the bike behind, the east arm beyond them
    cam: [-6.5 + 1.3 * u, 3.6 - 0.6 * u, 8.6 - 1.6 * u], at: [0.4, -0.1, 2.2], fov: 54, palang, motor,
    benda: (
      <group>
        {!turun && <LampuMati />}
        {antrean(-0.95, 1.9, 6)}
        {turun && <pointLight position={[2.6, 3.0, 4.4]} color="#ff2a1a" intensity={blink ? 30 : 3} distance={10} />}
      </group>
    ),
  };
};
