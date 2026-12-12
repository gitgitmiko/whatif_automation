import {useMemo} from 'react';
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
type SetEntry = {Scene: React.FC<{frame: number; t: number; tl: any; rintangan?: string}>; timeline: (n: Naskah) => any; contoh: Naskah};
export const SETS: Record<string, SetEntry> = {
  pasir_lokomotif: {Scene: pasir.Scene, timeline: pasir.timeline, contoh: pasirContoh as Naskah},
  rem: {Scene: rem.Scene, timeline: rem.timeline, contoh: remContoh as Naskah},
  palang_perlintasan: {Scene: palang.Scene, timeline: palang.timeline, contoh: palangContoh as Naskah},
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
    </ThreeCanvas>
  );
};
