import {useMemo} from 'react';
import * as THREE from 'three';
import {V3} from './core';
import {poseAt} from './person';

// A semi-realistic railway worker: real proportions (1.72 m, a head about 1/7.5 of the height), a modelled face with no
// cartoon eyes, a navy work shirt under an orange high-visibility vest with reflective bands, a white helmet, boots.
// Feet at the origin, facing +Z. Takes the same poses as Person (kit3d/person.tsx), so scenes drive it the same way.

// Clothes for anyone who is not a railway worker (no vest, no helmet): shirt, trousers, skin, hair, and optionally a
// hijab (its colour), a farmer's caping or a peci. Leave baju out for the worker; kerja: true keeps vest and helmet.
export type Baju = {baju?: string; celana?: string; kulit?: string; rambut?: string; kerja?: boolean; hijab?: string; topi?: 'caping' | 'peci'};

export const REAL = {shoulderY: 1.42, shoulderX: 0.2, upper: 0.3, fore: 0.26, hand: 0.06, hipY: 0.93, thigh: 0.43, shin: 0.42};

const skinMat = () => new THREE.MeshStandardMaterial({color: '#b98563', roughness: 0.55});
const cloth = (c: string, r = 0.85) => new THREE.MeshStandardMaterial({color: c, roughness: r});

// A smooth limb segment hanging down -Y from its joint: a capsule with slightly different radii at the two ends.
const Seg: React.FC<{len: number; r0: number; r1: number; mat: THREE.Material}> = ({len, r0, r1, mat}) => (
  <group>
    <mesh position={[0, -len / 2, 0]} castShadow material={mat}><cylinderGeometry args={[r1, r0, len, 14]} /></mesh>
    <mesh position={[0, 0, 0]} castShadow material={mat}><sphereGeometry args={[r0, 14, 10]} /></mesh>
    <mesh position={[0, -len, 0]} castShadow material={mat}><sphereGeometry args={[r1, 14, 10]} /></mesh>
  </group>
);

const Head: React.FC<{m: ReturnType<typeof useMats>; pitch: number; yaw: number; b?: Baju}> = ({m, pitch, yaw, b}) => (
  <group position={[0, 1.555, 0]} rotation={[pitch, yaw, 0]}>
    {/* skull and jaw: an egg a little narrower than deep, the jaw tapering forward */}
    <mesh position={[0, 0.1, 0]} scale={[0.085, 0.112, 0.1]} castShadow material={m.skin}><sphereGeometry args={[1, 24, 18]} /></mesh>
    <mesh position={[0, 0.035, 0.025]} scale={[0.07, 0.06, 0.075]} material={m.skin}><sphereGeometry args={[1, 18, 12]} /></mesh>
    {/* nose, brow ridge, ears */}
    <mesh position={[0, 0.085, 0.1]} rotation={[0.35, 0, 0]} scale={[0.016, 0.03, 0.022]} material={m.skin}><sphereGeometry args={[1, 10, 8]} /></mesh>
    <mesh position={[0, 0.125, 0.082]} scale={[0.07, 0.014, 0.025]} material={m.skin}><sphereGeometry args={[1, 14, 8]} /></mesh>
    {[1, -1].map((s) => (
      <group key={s}>
        <mesh position={[s * 0.084, 0.09, -0.005]} scale={[0.012, 0.03, 0.02]} material={m.skin}><sphereGeometry args={[1, 10, 8]} /></mesh>
        {/* eyes set under the brow: small, dark, with a lid line */}
        <mesh position={[s * 0.032, 0.104, 0.086]} scale={[0.012, 0.007, 0.006]} material={m.eye}><sphereGeometry args={[1, 10, 8]} /></mesh>
        <mesh position={[s * 0.032, 0.124, 0.09]} rotation={[0, 0, s * -0.12]} scale={[0.02, 0.0045, 0.006]} material={m.hair}><sphereGeometry args={[1, 10, 6]} /></mesh>
      </group>
    ))}
    {/* mouth line and a short moustache */}
    <mesh position={[0, 0.042, 0.092]} scale={[0.02, 0.003, 0.004]} material={m.lip}><sphereGeometry args={[1, 10, 6]} /></mesh>
    <mesh position={[0, 0.058, 0.094]} scale={[0.024, 0.006, 0.006]} material={m.hair}><sphereGeometry args={[1, 10, 6]} /></mesh>
    {/* hair showing under the helmet at the back and sides */}
    <mesh position={[0, 0.12, -0.02]} scale={[0.088, 0.07, 0.095]} material={m.hair}><sphereGeometry args={[1, 18, 12, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.45]} /></mesh>
    {b && !b.kerja && !b.hijab && <mesh position={[0, 0.125, -0.01]} scale={[0.09, 0.085, 0.1]} material={m.hair}><sphereGeometry args={[1, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} /></mesh>}
    {b?.hijab && (
      <group>
        <mesh position={[0, 0.1, -0.005]} scale={[0.1, 0.125, 0.11]} castShadow material={m.hijab}><sphereGeometry args={[1, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62]} /></mesh>
        <mesh position={[0, -0.04, -0.01]} castShadow material={m.hijab}><cylinderGeometry args={[0.1, 0.2, 0.2, 18]} /></mesh>
      </group>
    )}
    {b?.topi === 'caping' && <mesh position={[0, 0.25, 0]} castShadow material={m.caping}><coneGeometry args={[0.3, 0.16, 20]} /></mesh>}
    {b?.topi === 'peci' && <mesh position={[0, 0.2, -0.005]} material={m.peci}><cylinderGeometry args={[0.088, 0.09, 0.07, 18]} /></mesh>}
    {/* safety helmet: shell, peak, ridge */}
    {(!b || (b.kerja && !b.topi)) && <group position={[0, 0.165, 0]}>
      <mesh scale={[0.105, 0.085, 0.12]} castShadow material={m.helmet}><sphereGeometry args={[1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} /></mesh>
      <mesh position={[0, 0.003, 0.11]} rotation={[-0.15, 0, 0]} scale={[0.09, 0.008, 0.05]} material={m.helmet}><sphereGeometry args={[1, 16, 8]} /></mesh>
      <mesh position={[0, 0.07, 0]} scale={[0.018, 0.018, 0.11]} material={m.helmet}><sphereGeometry args={[1, 10, 8]} /></mesh>
    </group>}
  </group>
);

const useMats = (b?: Baju) => useMemo(() => {
  const skin = b?.kulit ? cloth(b.kulit, 0.55) : skinMat();
  return {
  skin, shirt: cloth(b?.baju ?? '#1f2f4f'), pants: cloth(b?.celana ?? '#262b33'), boot: cloth('#141414', 0.6),
  vest: new THREE.MeshStandardMaterial({color: '#ff6a00', roughness: 0.7, emissive: '#ff4a00', emissiveIntensity: 0.12}),
  band: new THREE.MeshStandardMaterial({color: '#d9dde0', roughness: 0.25, metalness: 0.6}),
  helmet: new THREE.MeshStandardMaterial({color: '#f2f2ee', roughness: 0.35}),
  hair: cloth(b?.rambut ?? '#1b1714', 0.9), hijab: cloth(b?.hijab ?? '#fff', 0.9), caping: cloth('#c9a86a', 0.95), peci: cloth('#111', 0.7), eye: new THREE.MeshStandardMaterial({color: '#1a1410', roughness: 0.2}), lip: cloth('#7a4a3a', 0.6),
  glove: b && !b.kerja ? skin : cloth('#3a3226', 0.8),
  };
}, [b]);

const Arm: React.FC<{side: 1 | -1; sh: [number, number]; el: number; m: ReturnType<typeof useMats>}> = ({side, sh, el, m}) => (
  <group position={[side * REAL.shoulderX, REAL.shoulderY, 0]} rotation={[sh[0], 0, side * sh[1]]}>
    <Seg len={REAL.upper} r0={0.052} r1={0.042} mat={m.shirt} />
    <group position={[0, -REAL.upper, 0]} rotation={[el, 0, 0]}>
      <Seg len={REAL.fore} r0={0.04} r1={0.032} mat={m.shirt} />
      {/* work glove: palm and a thumb */}
      <mesh position={[0, -REAL.fore - 0.05, 0.005]} scale={[0.038, 0.06, 0.022]} castShadow material={m.glove}><sphereGeometry args={[1, 12, 10]} /></mesh>
      <mesh position={[side * -0.03, -REAL.fore - 0.03, 0.02]} rotation={[0.4, 0, side * 0.5]} scale={[0.012, 0.03, 0.012]} material={m.glove}><sphereGeometry args={[1, 8, 6]} /></mesh>
    </group>
  </group>
);

const Leg: React.FC<{side: 1 | -1; hip: number; knee: number; m: ReturnType<typeof useMats>}> = ({side, hip, knee, m}) => (
  <group position={[side * 0.095, REAL.hipY, 0]} rotation={[hip, 0, 0]}>
    <Seg len={REAL.thigh} r0={0.085} r1={0.06} mat={m.pants} />
    <group position={[0, -REAL.thigh, 0]} rotation={[knee, 0, 0]}>
      <Seg len={REAL.shin} r0={0.056} r1={0.045} mat={m.pants} />
      {/* boot: shaft over the ankle, then the foot */}
      <mesh position={[0, -REAL.shin + 0.04, 0]} castShadow material={m.boot}><cylinderGeometry args={[0.055, 0.058, 0.14, 12]} /></mesh>
      <mesh position={[0, -REAL.shin - 0.035, 0.05]} scale={[0.055, 0.045, 0.135]} castShadow material={m.boot}><sphereGeometry args={[1, 14, 10]} /></mesh>
    </group>
  </group>
);

export const PersonReal: React.FC<{pose?: string; frame: number; u?: number; position?: V3; rotationY?: number; baju?: Baju}> =
  ({pose = 'berdiri', frame, u = 0, position = [0, 0, 0], rotationY = 0, baju}) => {
    const p = poseAt(pose, frame, u), m = useMats(baju), worker = !baju || baju.kerja;
    const breath = 1 + Math.sin(frame * 0.12) * 0.008;
    return (
      <group position={position} rotation={[0, rotationY, 0]}>
        <group position={[0, p.y ?? 0, 0]}>
          <Leg side={1} hip={p.hip[0]} knee={p.knee[0]} m={m} />
          <Leg side={-1} hip={p.hip[1]} knee={p.knee[1]} m={m} />
          {/* pelvis and belt */}
          <mesh position={[0, REAL.hipY + 0.02, 0]} scale={[0.17, 0.08, 0.11]} castShadow material={m.pants}><sphereGeometry args={[1, 16, 10]} /></mesh>
          <mesh position={[0, REAL.hipY + 0.08, 0]} material={m.boot}><cylinderGeometry args={[0.158, 0.158, 0.035, 18]} /></mesh>
          <group position={[0, REAL.hipY, 0]} rotation={[p.lean ?? 0, 0, 0]}>
            <group position={[0, -REAL.hipY, 0]}>
              {/* torso: tapering from the chest to the waist, shirt under an open vest */}
              <group scale={[1, breath, 1]}>
                <mesh position={[0, 1.2, 0]} scale={[1, 1, 0.62]} castShadow material={m.shirt}><cylinderGeometry args={[0.195, 0.155, 0.5, 18]} /></mesh>
                <mesh position={[0, 1.41, 0]} scale={[0.2, 0.06, 0.12]} castShadow material={m.shirt}><sphereGeometry args={[1, 18, 10]} /></mesh>
                {worker && <mesh position={[0, 1.2, 0]} scale={[1.04, 0.96, 0.66]} castShadow material={m.vest}><cylinderGeometry args={[0.195, 0.158, 0.48, 18, 1, true]} /></mesh>}
                {worker && [1.1, 1.26].map((y) => (
                  <mesh key={y} position={[0, y, 0]} scale={[1.06, 1, 0.68]} material={m.band}><cylinderGeometry args={[0.19 - (1.26 - y) * 0.2, 0.19 - (1.26 - y) * 0.2, 0.035, 18, 1, true]} /></mesh>
                ))}
                {/* collar */}
                <mesh position={[0, 1.455, 0]} material={m.shirt}><cylinderGeometry args={[0.07, 0.085, 0.05, 14]} /></mesh>
              </group>
              <mesh position={[0, 1.5, 0]} material={m.skin}><cylinderGeometry args={[0.048, 0.055, 0.1, 12]} /></mesh>
              <Arm side={1} sh={p.sh[0]} el={p.el[0]} m={m} />
              <Arm side={-1} sh={p.sh[1]} el={p.el[1]} m={m} />
              <Head m={m} pitch={p.pitch ?? 0} yaw={p.yaw ?? 0} b={baju} />
            </group>
          </group>
        </group>
      </group>
    );
  };
