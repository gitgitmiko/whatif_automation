import * as THREE from 'three';
import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Diri} from './kardus_keripik_gembung';
import {BagianBelakang, BagianDepan, L, O, Panggung, SelangGantung, XB, XF, fr, rY, sekali, tarno} from './sawah_gerbong_copot';
import {mix, pose, sm} from './tikungan_rel_kampung';

// The banana garden at the kampung's edge, looking up at the climb from a safe distance.
// beat 1: the leaves part and Pak Tarno's face comes out, his hat askew; 2: what he sees between the leaves: three
// wagons standing dead still, zooming to wheels that do not turn; 3: up and to the right along the rails, over the empty
// gap to the front part, which stands still too.

// a banana leaf from its stalk (the origin) up +y, its face towards +z, bending over at the tip
const daunGeo = () => sekali('daun', () => {
  const pos: number[] = [], col: number[] = [], idx: number[] = [], n = 26, m = 6, A = new THREE.Color('#4c8f2a'), B = new THREE.Color('#86bd45');
  for (let j = 0; j <= n; j++) for (let i = 0; i <= m; i++) {
    const v = j / n, q = (i / m) * 2 - 1, w = 0.27 * Math.pow(Math.sin(Math.PI * Math.min(0.06 + v * 0.94, 1)), 0.55) * (1 - 0.1 * (j % 5 === 4 ? Math.abs(q) : 0));
    pos.push(q * w, v * 1.75 - 0.28 * v ** 3, 0.42 * v * v - Math.abs(q) * 0.075 - 0.012 * Math.sin(v * 60) * Math.abs(q)); const c = B.clone().lerp(A, 0.25 + 0.65 * Math.abs(q) + 0.1 * (j % 2)); if (i === m / 2) c.set('#c8dc7a'); col.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) { const a = j * (m + 1) + i, b = a + 1, c = a + m + 1, d = c + 1; idx.push(a, b, d, a, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
});
const Daun: React.FC<{p: V3; r: V3; s?: number}> = ({p, r, s = 1}) => <mesh geometry={daunGeo()} position={p} rotation={r} scale={s} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={0.6} side={THREE.DoubleSide} /></mesh>;
const T: V3 = [-32.2, 0, 33.4], RY = 2.36, S = Math.sin(RY), C = Math.cos(RY);
// a point in his own frame (facing the climb) on the stage
const di = ([x, y, z]: V3): V3 => [T[0] + x * C + z * S, y, T[2] - x * S + z * C];

export const intip_pohon_pisang = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, o = s.opsi, beat = o.beat ?? 1, frame = fr(s), hero = (o.tokoh && s.tokoh[o.tokoh]) || tarno(s);
  const kereta = <><BagianBelakang hidung={XB} frame={0} /><BagianDepan ekor={XF} frame={0} /><SelangGantung x={XB} arah={1} ayun={0} /><SelangGantung x={XF} arah={-1} ayun={0} /></>;
  if (beat === 2) {
    // the leaves frame the picture: placed before the lens in its own frame, drawn smaller as the lens narrows
    const g = 0.03 * Math.sin(tl * 1.7), c = di([0, 1.62, 0.35]), z = sm(u), at: V3 = [mix(2, 4.7, z), mix(8.5, 6.2, z), 0], fov = mix(36, 9.5, z), k = Math.tan((fov * Math.PI) / 360) / Math.tan(Math.PI / 10), w = 0.3 + 0.06 * z;
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(...c), new THREE.Vector3(...at), new THREE.Vector3(0, 1, 0)));
    return {cam: L(c), at: L(at), fov, dalam: true,
      benda: <group position={O}><Panggung tanpa={[0, 1]} />{kereta}<group position={c} quaternion={q} scale={[k, k, 1]}>
        <Daun p={[-w, -0.55, -1.25]} r={[0, 0, 0.06 + g]} s={0.65} /><Daun p={[w, -0.5, -1.3]} r={[0, 0, -0.08 - g]} s={0.65} /><Daun p={[0.34, 0.5, -1.35]} r={[0, 0, 1.75 + g]} s={0.42} /></group></group>};
  }
  if (beat === 3) {
    // it lingers on the gap, then hurries on up to the locomotive
    const k = sm(u), x = mix(12, 29, sm(u / 0.55)) + 68 * sm((u - 0.48) / 0.52);
    return {cam: L([x - 9, mix(6.5, 15, k), mix(29, 33, k)]), at: L([x, rY(x) + 3.2, 0]), fov: 48, dalam: true, benda: <group position={O}><Panggung />{kereta}</group>};
  }
  const b = sm((u - 0.02) / 0.32), g = 0.02 * Math.sin(tl * 5), muncul = mix(0.3, 0, sm((u - 0.08) / 0.3)), d: Diri = {hero, at: [0, 0, 0], ry: 0};
  const p = pose('berdiri', tl, {lean: 0.2, pitch: -0.12, yaw: 0.16 * Math.sin(tl * 2.2), sh: [[-1.25, 0.55], [-1.25, 0.55]], el: [-1.1, -1.1]});
  return {cam: L(di([0.28 - 0.2 * u, 1.58, 2.4 - 0.3 * u])), at: L(di([0.19, 1.2, 0.3])), fov: 38, dalam: true,
    benda: (
      <group position={O}><Panggung tanpa={[1]} />
        <group position={T} rotation={[0, RY, 0]}>
          <group position={[muncul, 0, 0]} rotation={[0, 0, -0.13]}><Badan d={d} p={p} expr={o.expr ?? 'takut'} tl={tl} /></group>
          <Daun p={[0.51, 0.45, 0.76]} r={[0.05, 0, mix(0.34, -0.17, b) + g]} /><Daun p={[-0.11, 0.45, 0.8]} r={[0.05, 0, mix(-0.34, 0.17, b) - g]} />
          <Daun p={[0.7, 0.2, 0.5]} r={[0, 0.3, -0.35 + g]} s={1.15} /><Daun p={[-0.72, 0.25, 0.5]} r={[0, -0.3, 0.38 - g]} s={1.15} /><Daun p={[0.15, 2.5, -0.1]} r={[0.5, 0.2, -1.9]} s={0.85} /><Daun p={[-0.2, 2.55, -0.1]} r={[0.5, -0.2, 1.8]} s={0.85} />
        </group>
      </group>
    )};
};
