import {useMemo} from 'react';
import * as THREE from 'three';
import {Box, V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Rod, tangan} from './gang_cor';
import {Darto, F_STOP, Lokal, MOTOR_X, MOTOR_Z, Stasiun, W, darto, mixV, sm, sore} from './pangkalan_ojek_stasiun';

// At the ojek stand, on the seat of Pak Darto's bike (pangkalan_ojek_stasiun's place). beat 1: over his shoulder as he
// stands bent over the seat writing on the back of a crumpled petrol receipt, the waiting train faint across the road;
// 2: close on the receipt: in his blue biro "Senin 12 mnt", "Selasa 12 mnt" circled, his finger tapping the numbers.

// a point in a body's own frame (facing +z) turned by ry and moved to p
export const keDunia = (p: V3, ry: number, l: V3): V3 =>
  [p[0] + l[0] * Math.cos(ry) + l[2] * Math.sin(ry), p[1] + l[1], p[2] - l[0] * Math.sin(ry) + l[2] * Math.cos(ry)];

const KERTAS = '#f3eedf';
const notaTex = (lengkap: boolean) => {
  const cv = document.createElement('canvas');
  cv.width = 384; cv.height = 576;
  const g = cv.getContext('2d')!;
  g.fillStyle = KERTAS; g.fillRect(0, 0, 384, 576);
  // the print showing through from the front, mirrored and faint
  g.save(); g.translate(384, 0); g.scale(-1, 1); g.fillStyle = 'rgba(90,90,90,0.16)'; g.font = 'bold 30px monospace'; g.textAlign = 'center';
  ['SPBU 34.4XX', '--------------', 'PERTALITE', '2,00 L', 'Rp 20.000', '--------------', 'TERIMA KASIH'].forEach((t, i) => g.fillText(t, 192, 60 + i * 40));
  g.restore();
  // creases
  g.strokeStyle = 'rgba(120,110,90,0.25)'; g.lineWidth = 2;
  [[0, 150, 384, 190], [40, 0, 120, 576], [0, 420, 384, 380], [300, 0, 260, 576]].forEach(([a, b, c, d]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); });
  g.fillStyle = '#1d3f9a'; g.font = 'italic bold 58px "Comic Sans MS", "Segoe Print", cursive, sans-serif'; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.save(); g.translate(28, 330); g.rotate(-0.04); g.fillText('Senin 12 mnt', 0, 0); g.restore();
  if (lengkap) {
    g.save(); g.translate(22, 445); g.rotate(-0.02); g.fillText('Selasa 12 mnt', 0, 0); g.restore();
    g.strokeStyle = '#c0262b'; g.lineWidth = 6;
    g.beginPath(); g.ellipse(292, 440, 86, 44, -0.05, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.ellipse(268, 326, 80, 40, -0.06, 0.3, Math.PI * 1.9); g.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
// the receipt lying flat, its top towards -z; tulis = how much of the first line is written (0-1)
export const NOTA_W = 0.12, NOTA_H = 0.18;
export const Nota: React.FC<{lengkap?: boolean; tulis?: number}> = ({lengkap = false, tulis = 1}) => {
  const tex = useMemo(() => notaTex(lengkap), [lengkap]);
  // the first line sits at 330/576 of the height, x 28-330 of 384
  const ly = NOTA_H * (330 / 576 - 0.5), x0 = NOTA_W * (28 / 384 - 0.5), x1 = NOTA_W * (345 / 384 - 0.5), xw = x0 + (x1 - x0) * tulis;
  return (
    <group rotation={[0, 0, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} receiveShadow>
        <planeGeometry args={[NOTA_W, NOTA_H, 6, 8]} /><meshStandardMaterial map={tex} roughness={0.9} />
      </mesh>
      {tulis < 1 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(xw + x1 + 0.004) / 2, 0.0028, ly]}>
          <planeGeometry args={[x1 + 0.004 - xw, 0.028]} /><meshStandardMaterial color={KERTAS} roughness={0.9} />
        </mesh>
      )}
    </group>
  );
};
export const notaTulisX = (tulis: number) => NOTA_W * (28 / 384 - 0.5) + NOTA_W * (317 / 384) * tulis;
export const NOTA_LINE1 = NOTA_H * (330 / 576 - 0.5), NOTA_LINE2 = NOTA_H * (445 / 576 - 0.5);

// a big simple hand (palm and pointing finger) for the close-up, the finger pointing to -z, its tip at the origin
export const Tangan: React.FC<{kulit: string; lengan: string}> = ({kulit, lengan}) => (
  <group>
    <mesh position={[0, 0.006, 0.045]} rotation={[Math.PI / 2, 0, 0]}><capsuleGeometry args={[0.009, 0.05, 4, 8]} /><meshStandardMaterial color={kulit} roughness={0.7} /></mesh>
    <mesh position={[0.012, 0.02, 0.115]} scale={[1, 0.55, 1]}><boxGeometry args={[0.075, 0.05, 0.09]} /><meshStandardMaterial color={kulit} roughness={0.7} /></mesh>
    {[0.028, 0.043].map((x) => <mesh key={x} position={[x, 0.012, 0.075]} rotation={[1.2, 0, 0]}><capsuleGeometry args={[0.0085, 0.03, 4, 8]} /><meshStandardMaterial color={kulit} roughness={0.7} /></mesh>)}
    <mesh position={[-0.024, 0.014, 0.1]} rotation={[Math.PI / 2, 0, 0.8]}><capsuleGeometry args={[0.009, 0.03, 4, 8]} /><meshStandardMaterial color={kulit} roughness={0.7} /></mesh>
    <mesh position={[0.012, 0.03, 0.24]} rotation={[Math.PI / 2 - 0.15, 0, 0]}><cylinderGeometry args={[0.042, 0.048, 0.18, 12]} /><meshStandardMaterial color={lengan} roughness={0.8} /></mesh>
  </group>
);

// where the receipt lies: on the middle bike's seat, turned so its top points away from him (west-north-west)
const D_DIR = {x: -0.86, z: 0.5};
export const NOTA_P: V3 = [MOTOR_X[1] - 0.02, 0.866,MOTOR_Z - 0.32];
export const NOTA_RY = Math.atan2(-D_DIR.x, -D_DIR.z);

export const catatan_nota = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  const notaW = (l: V3) => keDunia(NOTA_P, NOTA_RY, l);
  if (beat === 2) {
    // straight down on the receipt; the finger taps "12 mnt" on Tuesday's line
    const ketuk = Math.max(Math.sin(tl * 11), 0) ** 2 * 0.022;
    const tip = notaW([0.034, 0.004 + ketuk, NOTA_LINE2 + 0.002]);
    const cam = W(notaW([0.004, 0.36 - 0.04 * sm(u), 0.12 - 0.015 * u])), at = W(notaW([0.002, 0, -0.035]));
    const h = darto(s);
    return {
      cam, at, fov: 40,
      benda: (
        <group>
          <Stasiun tl={tl} />
          <Lokal front={F_STOP} frame={frame} />
          <group position={W(NOTA_P)} rotation={[0, NOTA_RY, 0]}><Nota lengkap /></group>
          <group position={W(tip)} rotation={[0, NOTA_RY + 1.25, 0]}><group rotation={[-0.25, 0, 0]}><Tangan kulit={h.kulit ?? '#a0704c'} lengan={h.seragam ?? '#3e5b3a'} /></group></group>
          {sore(cam)}
        </group>
      ),
    };
  }
  // beat 1: he stands at the seat, bent over, the biro in his hand moving along the line as the words appear
  const ry = Math.atan2(D_DIR.x, D_DIR.z), pose = 'mengetik';
  const tulis = sm((u - 0.08) / 0.8);
  // stand him so his left hand comes over the line being written
  const hand = tangan(pose, frame, 1);
  const nib = notaW([notaTulisX(tulis), 0.004, NOTA_LINE1 + 0.004 + Math.sin(tl * 26) * 0.003]);
  const P = keDunia([nib[0], 0, nib[2]], ry, [-hand[0], 0, -hand[2]]);
  const handW = keDunia(P, ry, hand);
  // from beside his right shoulder, high, looking down past his cheek at the hand and the receipt
  const cam = W(mixV(keDunia(P, ry, [-1.25, 2.15, 0.15]), keDunia(P, ry, [-1.1, 2.05, 0.3]), sm(u)));
  const at = W(mixV([nib[0], 0.86, nib[2]], [nib[0], 0.9, nib[2]], u));
  return {
    cam, at, fov: 46,
    benda: (
      <group>
        <Stasiun tl={tl} />
        <Lokal front={F_STOP} frame={frame} />
        <group position={W(NOTA_P)} rotation={[0, NOTA_RY, 0]}><Nota tulis={tulis} /></group>
        <group position={W([0, 0, 0])}>
          <Darto s={s} pose={pose} expr="fokus" p={P} ry={ry} tl={tl} />
          <Rod a={[nib[0], nib[1] + 0.002, nib[2]]} b={[handW[0] + 0.02, handW[1] + 0.07, handW[2] + 0.03]} r={0.0055} c="#1d3f9a" />
          <Box p={[nib[0], nib[1] + 0.003, nib[2]]} s={[0.006, 0.006, 0.006]} c="#111" shadow={false} />
        </group>
        {sore(cam)}
      </group>
    ),
  };
};
