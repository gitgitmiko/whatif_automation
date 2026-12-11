import {useLayoutEffect, useMemo, useRef} from 'react';
import * as THREE from 'three';
import {V3, rand} from '../kit3d/core';

// Rain falling in a box around the camera (one instanced draw). Deterministic: the drop heights come from the frame.
export const Rain: React.FC<{at: V3; frame: number; heavy: boolean}> = ({at, frame, heavy}) => {
  const n = heavy ? 900 : 300, BOX = 14, H = 12;
  const ref = useRef<THREE.InstancedMesh>(null);
  const seeds = useMemo(() => Array.from({length: 900}, (_, i) => [rand(i) - 0.5, rand(i + 0.3), rand(i + 0.7) - 0.5] as V3), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0.06));
    for (let i = 0; i < n; i++) {
      const [sx, sy, sz] = seeds[i];
      const y = H - ((H * sy + frame * (heavy ? 0.75 : 0.5)) % H);
      m.compose(new THREE.Vector3(at[0] + sx * BOX * 2, at[1] - 3 + y, at[2] + sz * BOX * 2), q, new THREE.Vector3(1, 1, 1));
      ref.current!.setMatrixAt(i, m);
    }
    ref.current!.count = n;
    ref.current!.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, 900]} frustumCulled={false}>
      <boxGeometry args={[0.012, heavy ? 0.7 : 0.45, 0.012]} />
      <meshBasicMaterial color="#d6e2ee" transparent opacity={heavy ? 0.5 : 0.35} depthWrite={false} />
    </instancedMesh>
  );
};
