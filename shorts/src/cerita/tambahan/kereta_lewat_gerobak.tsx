import {V3, rand} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {FZ, Langit, Ratna, Tempat, cl, lewat, mix, mixV, tangan} from './papan_s35_belakang_rumah';
import {YantoGerobak} from './gerobak_cilok_headset';
import {Teh} from './teras_tikungan_bambu';

// Just past the bamboo (papan_s35_belakang_rumah's place). beat 1: behind Yanto, standing well back with his cart:
// the train comes out of the bend and roars across the footpath in front of him, dust and leaves flying; 2: in front,
// the train gone: Yanto bent over by his cart, hands on his knees, safe; 3: from the footpath, a long lens up to the
// terrace: Ratna on her feet, mouth open, her glass of tea stopped half way.

const YX = 8.4;
// dust and dry leaves thrown off the line at the footpath (strength k)
export const DebuRel: React.FC<{tl: number; k: number}> = ({tl, k}) => (
  <group>
    {Array.from({length: 46}, (_, i) => {
      const ph = (tl * 0.9 + rand(i + 11)) % 1, daun = i % 3 === 0;
      const p: V3 = [1.6 + ph * 5 + rand(i) * 0.8, 0.2 + rand(i + 2) * 1.8 + Math.sin(tl * 3 + i) * 0.2 + ph * 0.6, FZ - 3 + rand(i + 4) * 6];
      return daun ? (
        <mesh key={i} position={p} rotation={[tl * 6 + i, tl * 4 + i * 2, i]}><planeGeometry args={[0.18, 0.06]} />
          <meshStandardMaterial color={['#7aa83a', '#c9a24a', '#5d8f2f'][i % 3]} side={2} roughness={0.9} /></mesh>
      ) : (
        <mesh key={i} position={p} scale={0.15 + ph * 0.5}><sphereGeometry args={[1, 8, 6]} />
          <meshBasicMaterial color="#cdb48a" transparent opacity={0.5 * (1 - ph) * k} depthWrite={false} /></mesh>
      );
    })}
  </group>
);

export const kereta_lewat_gerobak = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    // the tail running off south, Yanto bent double by the cart, getting his breath
    const f = 300 + 26 * tl;
    return {
      cam: mixV([6.0, 1.25, FZ - 2.5], [6.25, 1.22, FZ - 2.3], u), at: [YX - 0.4, 0.95, FZ], fov: 46, ...lewat(f),
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} />
          <YantoGerobak s={s} x={YX} expr="lega" pose="memeriksa" leher={1} lompat={-0.04 + 0.015 * Math.sin(tl * 4)} />
          <DebuRel tl={tl} k={0.25} />
          <pointLight position={[6.6, 1.8, FZ - 1.8]} intensity={2} distance={4} color="#ffd8a8" />
        </group>
      ),
    };
  }
  if (beat === 3) {
    // a long lens from the footpath up to the terrace, pushing in on her face
    const p: V3 = [8.0, 0.3, -102.1], h = tangan('menelepon', Math.round(tl * 30), 1);
    return {
      cam: mixV([10.6, 1.55, -116], [10.4, 1.6, -114.5], u), at: [8.0, 0.75, -102.1], fov: mix(18, 14, u),
      benda: (
        <group>
          <Langit />
          <Tempat tl={tl} />
          <Ratna s={s} pose="menelepon" expr="kaget" p={p} ry={Math.PI - 0.15}>
            <group position={[h[0] - 0.02, h[1] - 0.2, h[2] + 0.12]}><Teh tl={tl} uap={false} /></group>
          </Ratna>
          <pointLight position={[8.4, 1.9, -103.4]} intensity={2.5} distance={4} color="#ffcf9a" />
        </group>
      ),
    };
  }
  // beat 1: behind him, the train bursting out of the bend across the path
  const f = 140 + 26 * tl, k = cl(1 - Math.abs(-f - FZ) / 160);
  return {
    cam: mixV([11.4, 1.9, FZ + 1.2], [11.1, 1.85, FZ + 0.9], u), at: [1.0, 2.1, FZ - 1.5], fov: 48, shake: 0.012, ...lewat(f),
    benda: (
      <group>
        <Langit />
        <Tempat tl={tl} getar={1} />
        <YantoGerobak s={s} x={YX} expr="takut" pose="berdiri" leher={1} />
        <DebuRel tl={tl} k={mix(0.6, 1, k)} />
      </group>
    ),
  };
};
