import {useMemo} from 'react';
import * as THREE from 'three';
import {Box, V3} from '../../kit3d/core';
import {UnitKereta} from '../../kit3d/kereta/armada';
import {ShotIn, ShotOut} from '../shots';
import {P, Peron, W, YP, cl, dariLokal, kanvas, mix, ryKeRel, sm} from './nenek_tongkat_ujung_peron';

// A plain wooden table at the back of the platform by the fence (nenek_tongkat_ujung_peron's stage), explained the way
// a school lesson would be. beat 1: from above the table: a small model of a straight KRL car is set down, and turns
// into a long plastic ruler; 2: a round plate is set beside it, its curved rim lit up as "the platform"; 3: the ruler is
// pushed against the plate's rim, low and close: away from the one point where they touch, a gap opens between them.
const SM = 9, MEJA: V3 = P(SM, 5.75), RY = ryKeRel(SM) + Math.PI, TINGGI = 0.76;
const di = (l: V3): V3 => dariLokal(MEJA, RY, l);
const RP = 0.15, PIRING: V3 = [0.06, TINGGI, 0.12];   // the plate: its radius and its centre (table frame)
const PANJANG = 0.46, LEBAR_P = 0.045;

const Penggaris: React.FC = () => {
  const t = useMemo(() => kanvas(512, 64, (g) => {
    g.fillStyle = 'rgba(190,225,255,1)'; g.fillRect(0, 0, 512, 64);
    g.fillStyle = '#1b3a5a';
    for (let i = 0; i <= 46; i++) { const x = 6 + i * 10.85, h = i % 10 === 0 ? 26 : i % 5 === 0 ? 18 : 11; g.fillRect(x, 0, 2, h); if (i % 10 === 0) { g.font = 'bold 16px sans-serif'; g.fillText(String(i / 10 * 10), x + 3, 46); } }
  }, [1, 1]), []);
  return (
    <mesh castShadow><boxGeometry args={[PANJANG, 0.004, LEBAR_P]} /><meshStandardMaterial map={t} transparent opacity={0.85} roughness={0.15} metalness={0.05} /></mesh>
  );
};
const Piring: React.FC<{sorot: number}> = ({sorot}) => (
  <group>
    <mesh position={[0, 0.008, 0]} castShadow receiveShadow><cylinderGeometry args={[RP * 0.72, RP * 0.6, 0.016, 40]} /><meshStandardMaterial color="#f7f6f2" roughness={0.25} /></mesh>
    <mesh position={[0, 0.019, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[RP * 0.72, RP, 48]} /><meshStandardMaterial color="#f2f1ec" roughness={0.25} side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[RP, 0.006, 8, 64]} /><meshStandardMaterial color="#3f7fd0" roughness={0.3} emissive="#ffd21f" emissiveIntensity={sorot * 1.6} toneMapped={sorot < 0.1} /></mesh>
  </group>
);
// the gaps between the straight edge and the rim, filled red, on both sides of the touching point
const Celah: React.FC<{z0: number; op: number}> = ({z0, op}) => {
  const g = useMemo(() => {
    const sh = new THREE.Shape(), N = 24, X = RP * 0.98;
    sh.moveTo(0, 0);
    for (let i = 0; i <= N; i++) { const x = (i / N) * X; sh.lineTo(x, RP - Math.sqrt(RP * RP - x * x)); }
    sh.lineTo(X, 0);
    sh.closePath();
    return new THREE.ShapeGeometry(sh);
  }, []);
  return (
    <group position={[PIRING[0], TINGGI + 0.006, z0]}>
      {[1, -1].map((s) => <mesh key={s} geometry={g} rotation={[Math.PI / 2, 0, 0]} scale={[s, 1, 1]}><meshBasicMaterial color="#ff3b30" transparent opacity={op} side={THREE.DoubleSide} toneMapped={false} /></mesh>)}
    </group>
  );
};
const Meja: React.FC = () => (
  <group>
    <Box p={[0, TINGGI - 0.02, 0]} s={[1.2, 0.04, 0.75]} c="#9a6a3e" r={0.7} />
    {[[-0.55, -0.32], [0.55, -0.32], [-0.55, 0.32], [0.55, 0.32]].map(([x, z]) => <Box key={`${x}${z}`} p={[x, (TINGGI - 0.04) / 2, z]} s={[0.05, TINGGI - 0.04, 0.05]} c="#7a5230" />)}
  </group>
);

export const penggaris_piring = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  const isi = (n: React.ReactNode) => <Peron><group position={MEJA} rotation={[0, RY, 0]}><Meja />{n}</group></Peron>;
  if (beat === 2) {
    const turun = sm(u / 0.35), sorot = sm((u - 0.4) / 0.2) * (0.75 + 0.25 * Math.sin(tl * 9));
    const cam = di([0.55 - 0.15 * u, TINGGI + 0.62, -0.42]), at = di([0.02, TINGGI, 0.2]);
    return {
      cam: W(cam), at: W(at), fov: 40,
      benda: isi(<>
        <group position={[-0.02, TINGGI + 0.002, -0.07]}><Penggaris /></group>
        <group position={[PIRING[0], TINGGI + 0.3 * (1 - turun), PIRING[2]]}><Piring sorot={sorot} /></group>
      </>),
    };
  }
  if (beat === 3) {
    // the ruler slides up to the rim; low at the table's level, looking along it
    const k = sm(u / 0.4), z = mix(-0.07, PIRING[2] - RP - LEBAR_P / 2, k), op = sm((u - 0.45) / 0.2) * (0.6 + 0.25 * Math.sin(tl * 10));
    const cam = di([0.42 - 0.04 * u, TINGGI + 0.07, PIRING[2] - RP - 0.2]), at = di([PIRING[0] + 0.02, TINGGI + 0.045, PIRING[2] - RP + 0.02]);
    return {
      cam: W(cam), at: W(at), fov: 38,
      benda: isi(<>
        <group position={[PIRING[0], TINGGI + 0.002, z]}><Penggaris /></group>
        <group position={PIRING}><Piring sorot={0.4} /></group>
        {k > 0.98 && <Celah z0={z + LEBAR_P / 2} op={op} />}
      </>),
    };
  }
  // beat 1: from above: the toy car set down, then it becomes the ruler
  const taruh = sm(u / 0.25), jadi = sm((u - 0.42) / 0.22);
  const cam = di([-0.62 + 0.08 * u, TINGGI + 1.05 - 0.12 * u, -0.07]), at = di([0.02, TINGGI, -0.07]);
  return {
    cam: W(cam), at: W(at), fov: 40,
    benda: isi(<>
      {jadi < 1 && (
        <group position={[-0.02, TINGGI + 0.015 + 0.15 * (1 - taruh), -0.07]} scale={[0.022, 0.022 * (1 - jadi) + 0.0005, 0.022 * (1 - jadi) + 0.0005]}>
          <UnitKereta nama="jr205_tengah" frame={frame} />
        </group>
      )}
      {jadi > 0 && <group position={[-0.02, TINGGI + 0.002, -0.07]} scale={[1, 1, Math.max(jadi, 0.01)]}><Penggaris /></group>}
      {jadi > 0 && jadi < 1 && (
        <mesh position={[-0.02, TINGGI + 0.03, -0.07]} rotation={[-Math.PI / 2, 0, 0]} scale={0.2 + 0.4 * jadi}>
          <ringGeometry args={[0.55, 0.62, 40]} /><meshBasicMaterial color="#fff6b0" transparent opacity={cl(1 - jadi)} toneMapped={false} />
        </mesh>
      )}
    </>),
  };
};
