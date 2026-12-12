import {useMemo} from 'react';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {V3} from '../kit3d/core';
import {useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Naskah} from '../mekanisme/dunia';
import * as pasir from '../mekanisme/PasirLokomotif';
import * as rem from '../mekanisme/Rem';
import * as palang from '../mekanisme/PalangPerlintasan';
import pasirContoh from '../mekanisme/pasir_lokomotif-contoh.json';
import remContoh from '../mekanisme/rem-contoh.json';
import palangContoh from '../mekanisme/palang_perlintasan-contoh.json';

// Built mechanism sets a story can cut to: the set's own Scene (its cameras, light, stage and world) drawn at a time
// of its own sample script, so a story shot "beat k" shows exactly what the set shows on its line k.
// A set joins by exporting `timeline` and `Scene` and getting a line here (and in cerita.py SETS_PY).
// panggung: per stage beat, the point the set's own camera looks at and where that camera stands (world coordinates,
// copied from the set's shot list). A story keeps the subject but films it from its own side (Cam below).
type Kamera = {at: V3; cam: V3; fov: number};
type SetEntry = {Scene: React.FC<{frame: number; t: number; tl: any; rintangan?: string}>; timeline: (n: Naskah) => any; contoh: Naskah;
  panggung: Record<number, Kamera>};
const S = 3000;  // the three sets' stages stand at x = 3000
export const SETS: Record<string, SetEntry> = {
  pasir_lokomotif: {Scene: pasir.Scene, timeline: pasir.timeline, contoh: pasirContoh as Naskah, panggung: {2: {at: [S, -0.1, -0.2], cam: [S - 3.0, 0.6, -3.4], fov: 36}, 3: {at: [S - 0.3, 1.55, -0.9], cam: [S - 7.4, 2.6, -7.0], fov: 42}, 4: {at: [S - 0.4, 0.2, -0.3], cam: [S - 6.6, 1.0, -5.6], fov: 38}}},
  rem: {Scene: rem.Scene, timeline: rem.timeline, contoh: remContoh as Naskah, panggung: {3: {at: [S, 0.75, 0.25], cam: [S + 4.2, 2.2, 5.8], fov: 30}, 4: {at: [S + 0.55, 0.9, 0.5], cam: [S + 2.6, 1.6, 3.6], fov: 30}}},
  palang_perlintasan: {Scene: palang.Scene, timeline: palang.timeline, contoh: palangContoh as Naskah, panggung: {2: {at: [S, 0.8, -4.0], cam: [S + 2.8, 5.2, 4.6], fov: 48}, 3: {at: [S, 0.5, 0.8], cam: [S + 3.4, 2.4, 6.4], fov: 44}}},
};

// u: seconds since the story line started; dari: where in the set's beat to start (default just after its cut)
export const SetShot: React.FC<{set: string; beat: number; dari?: number; u: number}> = ({set, beat, dari = 0.3, u}) => {
  const {width, height, fps} = useVideoConfig();
  const s = SETS[set];
  const tl = useMemo(() => s.timeline(s.contoh), [s]);
  const t = s.contoh.lines[beat - 1].at + dari + u;
  return (
    <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 40, position: [0, 20, 10]}}>
      <s.Scene frame={Math.round(t * fps)} t={t} tl={tl} rintangan={s.contoh.rintangan} />
      <Cam k={s.panggung[beat]} u={u} />
    </ThreeCanvas>
  );
};

// Rendered after the set's Scene, so its camera wins: the same subject from about a quarter turn round (the side the
// set never shows), a little closer, orbiting slowly through the line.
const Cam: React.FC<{k: Kamera; u: number}> = ({k, u}) => {
  const {camera} = useThree();
  const c = camera as THREE.PerspectiveCamera;
  const dx = k.cam[0] - k.at[0], dz = k.cam[2] - k.at[2];
  const a = Math.atan2(dz, dx) - 1.6 - 0.12 * u, r = Math.hypot(dx, dz) * 0.85;
  c.position.set(k.at[0] + r * Math.cos(a), k.cam[1] * 0.9 + 0.1, k.at[2] + r * Math.sin(a));
  c.lookAt(...k.at);
  c.fov = k.fov + 4;
  c.updateProjectionMatrix();
  return null;
};
