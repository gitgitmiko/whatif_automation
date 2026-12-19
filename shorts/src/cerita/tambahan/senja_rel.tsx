import {useMemo} from 'react';
import * as THREE from 'three';
import {V3, smooth} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Ember, GW, Gang, Papan, UZ, mixV} from './gang_cor';
import {AIR} from './gang_banjir';

// The gang and the line at dusk, the rain gone, an orange sky (gang_cor's set). beat 1: a drone high over the gang
// still under water, the water mirroring the sky, the line beside it wet and gleaming with no water standing on it;
// 2: coming slowly down to the stone, Udin's empty bucket lying at the gang's edge in front of it, stopping close on
// the sharp stones.

// an orange evening sky dome inside the world's, a low sun in the west
export const LangitSenja: React.FC = () => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(900, 32, 16), pos = g.attributes.position, col: number[] = [];
    const hor = new THREE.Color('#ffb36b'), mid = new THREE.Color('#f08a5d'), top = new THREE.Color('#5b5f9a'), c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const k = Math.max(pos.getY(i) / 900, 0);
      if (k < 0.25) c.copy(hor).lerp(mid, k / 0.25); else c.copy(mid).lerp(top, Math.min((k - 0.25) / 0.6, 1));
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return g;
  }, []);
  return (
    <group>
      <mesh geometry={geo}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
      <mesh position={[-700, 70, 160]}><sphereGeometry args={[26, 20, 14]} /><meshBasicMaterial color="#fff0c0" fog={false} toneMapped={false} /></mesh>
      <directionalLight position={[-700, 70, 160]} intensity={1.6} color="#ffad66" />
      <hemisphereLight args={['#ffb27a', '#5a4a6a', 0.5]} />
    </group>
  );
};

export const senja_rel = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1;
  const bucket: V3 = [GW - 0.25, 0.24, UZ + 1.1];
  const set = (
    <group>
      <LangitSenja />
      <Gang tl={tl} cor={1} papan={null} basah air={AIR - 0.05} senja />
      <group position={[6.1, AIR - 0.06, 51.5]} rotation={[0, 0.8, 0]}><Papan adukan={0.1} basah /></group>
      {/* the empty bucket on its side at the foot of the bank */}
      <group position={bucket} rotation={[0, 0.6, Math.PI / 2]}><Ember /></group>
    </group>
  );
  if (beat === 2) {
    const k = smooth(u);
    return {
      cam: mixV([GW + 2.6, 2.9, UZ - 1.6], [GW + 0.55, 0.52, UZ + 0.55], k),
      at: mixV([GW - 0.4, 0.2, UZ + 1.4], [1.7, 0.3, UZ + 1.6], k), fov: 44,
      benda: set,
    };
  }
  return {
    cam: mixV([8.5, 9.5, UZ - 15], [8.2, 10, UZ - 13.5], u), at: [1.8, 2.2, UZ + 14], fov: 54,
    benda: set,
  };
};
