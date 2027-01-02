import {useLayoutEffect, useRef} from 'react';
import * as THREE from 'three';
import {ShotIn, ShotOut} from '../shots';
import {DEK, Krl, Tempat, ZP, adegan, salim} from './jembatan_kabel_zigzag';
import {Badan, Diri, capai} from './kardus_keripik_gembung';
import {mix, pose} from './tikungan_rel_kampung';

// Closes both hands of the person inside round a level rail in front of them: palm down, fingers over the rail and round
// its far side, the thumb below. The cast has no such grip of its own, so the hand's joints are turned after every render.
const Genggam: React.FC<{children: React.ReactNode}> = ({children}) => {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const akar = ref.current!, tangan: THREE.Object3D[] = [];
    akar.updateWorldMatrix(true, true);
    akar.traverse((o) => { if (Math.abs(o.position.y + 0.24) < 1e-6 && o.children.length === 1 && o.children[0].children.length === 7) tangan.push(o.children[0]); });
    // fingers (-y) forward and a little down, palm (+z) down
    const mau = akar.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.12, Math.PI, 0)));
    for (const t of tangan) {
      t.quaternion.copy(t.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(mau));
      t.children.slice(2, 6).forEach((j) => { j.rotation.x = -1.05; j.children[1].rotation.x = -1.5; });
      t.children[6].rotation.x = -1.2; t.children[6].children[1].rotation.x = -0.7;
    }
  });
  return <group ref={ref}>{children}</group>;
};

// Pak Salim on the bridge as the train comes, safe behind the fence.
// beat 1: from outside the fence, close on both hands clamped on the rail, his frightened face over them; 2: low from
// outside the fence up at his tense face (he speaks), the train's lights sweeping over it.
export const cengkeram_pagar_jembatan = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'takut', hero = s.tokoh[s.opsi.tokoh] ?? salim(s), getar = 0.004 * Math.sin(tl * 31);
  const X = beat === 2 ? -0.571 : 0.632, RY = DEK + 1.3;  // RY: the knuckles, just over the rail's top
  const angin = Math.sin(tl * 9) * 0.5 + Math.sin(tl * 14.3) * 0.5, d: Diri = {hero, at: [X,DEK, (beat === 2 ? 0.68 : 0.72) + 0.008 * Math.sin(tl * 4)], ry: 0};
  const p0 = pose('berdiri', tl, {lean: beat === 2 ? 0.14 : 0.1,pitch: beat === 2 ? -0.02 : 0.14, yaw: beat === 2 ? 0.16 * Math.sin(tl * 2.1) : 0.1, sh: [[0, 0.34 + 0.07 * angin], [0, 0.34 - 0.07 * angin]]});
  const p = capai(d, capai(d, p0, 1, [X + 0.18 + getar, RY, ZP + 0.01]), -1, [X - 0.18 + getar, RY, ZP + 0.01]);
  const orang = <Genggam><Badan d={d} p={p} expr={expr} tl={tl} /></Genggam>;
  if (beat === 2) {
    const lx = mix(1.5, -2.3, u);
    return adegan([X + 0.26 - 0.3 * u, DEK + 1.17, 2.55 - 0.1 * u], [X,DEK + 1.44, 0.75], 36, (
      <><Tempat tl={tl} /><Krl p={mix(75, 48, u)} tl={tl} lit />{orang}
        <pointLight position={[X + lx, DEK + 1.2, 2.5]} intensity={9 * Math.exp(-((lx + 0.3) ** 2))} distance={6} color="#fff3c4" /></>
    ), 8);
  }
  return adegan([X + 0.4 - 0.1 * u, DEK + 1.5, 2.5 - 0.1 * u], [X - 0.01, DEK + 1.28, 1.0], 42, <><Tempat tl={tl} /><Krl p={mix(60, 43, u)} tl={tl} lit />{orang}</>, 7, {shake: 0.002});
};
