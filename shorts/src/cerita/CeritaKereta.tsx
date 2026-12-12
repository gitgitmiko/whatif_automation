import {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Box, clamp} from '../kit3d/core';
import {PROPS} from '../kit3d/props';
import {Hero3D, Person} from '../kit3d/person';
import {Sky, Train, viewsOf} from '../mekanisme/dunia';
import {DuniaKereta, path1, path2, trainLen} from '../mekanisme/duniaKereta';
import {Banding} from './banding';
import {Hp} from './hp';
import {Kabin, Roda} from './panggung';
import {Angka, Kalender, Kartu} from './papan';
import {Gerbong, Ruang} from './ruang';
import {Rain} from './rain';
import {SetShot} from './sets';
import {GARIS_Z, Opsi, Orang, SHOTS, ShotIn, ShotOut} from './shots';
import {TAMBAHAN} from './tambahan';

// A story Short in the pilot format: one shot per sentence (shots.tsx), captions two or three words at a time with one
// yellow word, rain and a darker sky on the rainy lines, phone screens, and a built set's stage for the mechanism.
// Props come from cerita.py (the take's timings) or cerita.sample (even timings for stills).
export type Baris = {text: string; at: number; words: {w: string; s: number}[]; shot: Opsi & {jenis: string};
  cuaca: 'cerah' | 'gerimis' | 'deras'; sfx?: string; kuning?: string[]};
// lebar: the long-form 16:9 cut (captions at the bottom, crossfades between shots, a music bed `musik` under the voice)
export type Cerita = {voice: string; length: number; mekanisme: string; tokoh: Record<string, Hero3D>; lines: Baris[]; lebar?: boolean; musik?: string; tanpaTeks?: boolean};  // tanpaTeks: no captions (thumbnail frames)

const CARS = 5, LEN = trainLen(CARS);
const ALL = {...SHOTS, ...TAMBAHAN};
const shotOf = (jenis: string, s: ShotIn): ShotOut => (ALL[jenis] ?? SHOTS.langit)(s);
const LIGHT = {
  cerah: {fog: '#d4e2ec', near: 150, far: 1400, hemi: 1.0, amb: 0.9, sun: 3.4, tint: 0},
  gerimis: {fog: '#a7b2bd', near: 60, far: 700, hemi: 0.75, amb: 0.6, sun: 1.6, tint: 0.16},
  deras: {fog: '#5f6b78', near: 25, far: 380, hemi: 0.55, amb: 0.45, sun: 0.7, tint: 0.34},
};

const lineAt = (c: Cerita, t: number) => {
  let i = 0;
  while (i + 1 < c.lines.length && t >= c.lines[i + 1].at) i++;
  return i;
};
const endOf = (c: Cerita, i: number) => c.lines[i + 1]?.at ?? c.length;
const shotAt = (c: Cerita, t: number): ShotOut & {i: number; tl: number} => {
  const i = lineAt(c, t), l = c.lines[i], T = Math.max(endOf(c, i) - l.at, 0.1), tl = Math.max(t - l.at, 0);
  return {...shotOf(l.shot.jenis, {u: Math.min(tl / T, 1), tl, T, opsi: l.shot, tokoh: c.tokoh}), i, tl};
};

const Scene: React.FC<{c: Cerita; frame: number; t: number}> = ({c, frame, t}) => {
  const s = shotAt(c, t), l = c.lines[s.i], L = LIGHT[l.cuaca];
  const views = useMemo(() => viewsOf((u) => {
    const o = shotAt(c, u);
    return {cam: o.cam, at: o.at, stage: !!(o.stage === 'roda' || o.set)};
  }, c.length), [c]);
  const {camera} = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const sh = s.shake ? [Math.sin(frame * 1.9) * s.shake, Math.cos(frame * 2.3) * s.shake, 0] : [0, 0, 0];
  cam.position.set(s.cam[0] + sh[0], s.cam[1] + sh[1], s.cam[2]);
  cam.lookAt(...s.at);
  cam.fov = s.fov; cam.near = 0.05; cam.far = 3000;
  cam.updateProjectionMatrix();
  const f = s.at, S = s.stage ? 12 : 60;
  const kereta = (s.kereta ?? []).map((k) => ({jalur: k.jalur, len: LEN, front: () => k.front}));
  return (
    <>
      <Sky />
      <fog attach="fog" args={[L.fog, L.near, L.far]} />
      <hemisphereLight args={['#dbe8ff', '#b3a990', L.hemi]} />
      <ambientLight intensity={L.amb} color="#fff8ee" />
      <directionalLight position={[f[0] - 60, 70, f[2] + 45]} target-position={f} intensity={L.sun} color="#fff1dc" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-S} shadow-camera-right={S} shadow-camera-top={S} shadow-camera-bottom={-S}
        shadow-camera-far={600} shadow-camera-bias={-0.0002} shadow-normalBias={0.02} />
      {s.stage === 'gerbong' && <Gerbong frame={frame} padat={s.mode} />}
      {s.stage === 'ruang' && <Ruang jenis={s.ruang ?? 'rumah'} malam={s.malam} />}
      {(s.stage === 'gerbong' || s.stage === 'ruang') && (s.orang ?? []).map((o: Orang, i) =>
        <Person key={i} hero={o.hero} pose={o.pose} expr={o.expr} frame={frame + i * 11} position={o.p} rotationY={o.ry} scale={o.scale} />)}
      {s.stage === 'gerbong' || s.stage === 'ruang' ? null : s.stage === 'roda' ? <Roda mode={s.mode ?? 'berputar'} frame={Math.round(s.tl * 30)} /> : (
        <DuniaKereta frame={frame} t={t} kereta={kereta} views={views} palangAt={() => s.palang ?? 0}>
          {kereta.map((k, i) => <Train key={i} path={k.jalur === 1 ? path1 : path2} front={k.front()} frame={frame} cars={CARS} />)}
          {s.stage === 'kabin' && <Kabin frame={frame} />}
          {s.garis && <Box p={[3.2, 1.01, GARIS_Z]} s={[2.6, 0.02, 0.3]} c="#ffd21f" e="#ffd21f" ei={0.4} shadow={false} />}
          {[...(s.orang ?? []), ...(s.motor ?? []).flatMap((m) => (m.rider ? [m.rider] : []))].map((o: Orang, i) =>
            <Person key={i} hero={o.hero} pose={o.pose} expr={o.expr} frame={frame + i * 11} position={o.p} rotationY={o.ry} scale={o.scale} />)}
          {(s.motor ?? []).map((m, i) => (
            <group key={`m${i}`} position={m.p} rotation={[m.rusak ? Math.PI / 2 : 0, m.ry, 0]}><PROPS.motor frame={frame} /></group>
          ))}
          {s.benda}
          {s.lampu && (
            <group position={s.lampu}>
              <mesh><sphereGeometry args={[0.35, 12, 10]} /><meshBasicMaterial color="#fff6d8" toneMapped={false} fog={false} /></mesh>
              <pointLight intensity={400} distance={70} color="#fff2c8" />
            </group>
          )}
        </DuniaKereta>
      )}
      {l.cuaca !== 'cerah' && s.stage !== 'kabin' && s.stage !== 'gerbong' && s.stage !== 'ruang' && <Rain at={s.cam} frame={frame} heavy={l.cuaca === 'deras'} />}
    </>
  );
};

// ------------------------------------------------------------------ captions: 2-3 words, one of them yellow
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9-]/g, '');
const sizes = (n: number): number[] => (n <= 3 ? [n] : n === 4 ? [2, 2] : [3, ...sizes(n - 3)]);
const Captions: React.FC<{words: {w: string; s: number}[]; kuning?: string[]; frames: number; lebar?: boolean}> = ({words, kuning = [], frames, lebar}) => {
  const frame = useCurrentFrame();
  const groups: {w: string; s: number}[][] = [];
  let k = 0;
  for (const n of sizes(words.length)) { groups.push(words.slice(k, k + n)); k += n; }
  const gi = groups.reduce((acc, g, i) => (g[0].s <= frame ? i : acc), 0), g = groups[gi];
  if (!g || frame > frames) return null;
  const want = new Set(kuning.map(norm));
  const hit = g.findIndex((w) => want.has(norm(w.w)));
  const yellow = hit >= 0 ? hit : g.reduce((b, w, i) => (norm(w.w).length > norm(g[b].w).length ? i : b), 0);
  const pop = interpolate(frame - g[0].s, [0, 4], [0.86, 1], clamp);
  return (
    <div style={{position: 'absolute', top: lebar ? 925 : 820, width: '100%', textAlign: 'center', padding: '0 70px', boxSizing: 'border-box'}}>
      <span style={{display: 'inline-block', transform: `scale(${pop})`, fontFamily: 'Montserrat', fontWeight: 900, fontSize: lebar ? 52 : 82,
        lineHeight: 1.15, WebkitTextStroke: lebar ? '8px #111' : '12px #111', paintOrder: 'stroke fill', textShadow: '0 6px 18px rgba(0,0,0,.45)'}}>
        {g.map((w, i) => <span key={i} style={{color: i === yellow ? '#ffd21f' : '#ffffff'}}>{(i ? ' ' : '') + w.w.replace(/[,;:]$/, '')}</span>)}
      </span>
    </div>
  );
};

// The picture of the line playing at time t: a built set's stage, a flat board, or the 3D scene (blurred behind a phone
// or a comparison graphic), with the rainy-weather tint.
const Gambar: React.FC<{c: Cerita; t: number; frame: number}> = ({c, t, frame}) => {
  const {width, height} = useVideoConfig();
  const i = lineAt(c, t), l = c.lines[i], sh = l.shot, tint = LIGHT[l.cuaca].tint;
  const blur = sh.jenis === 'hp' || sh.jenis === 'banding';
  if (sh.jenis === 'set') return <SetShot set={sh.set ?? c.mekanisme} beat={sh.beat} dari={sh.dari} u={t - l.at} />;
  if (sh.jenis === 'kalender') return <Kalender hari={sh.hari} sub={sh.sub} />;
  if (sh.jenis === 'kartu') return <Kartu judul={sh.judul} poin={sh.poin ?? []} kesimpulan={sh.kesimpulan} />;
  if (sh.jenis === 'angka') return <Angka nilai={sh.nilai} label={sh.label} naik={sh.naik} />;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{filter: blur ? 'blur(10px) brightness(0.7)' : undefined}}>
        <ThreeCanvas width={width} height={height} shadows gl={{antialias: true, preserveDrawingBuffer: true}} camera={{fov: 45, position: [0, 20, 10]}}>
          <Scene c={c} frame={frame} t={t} />
        </ThreeCanvas>
      </AbsoluteFill>
      {tint > 0 && <AbsoluteFill style={{background: `rgba(18,26,38,${tint})`}} />}
    </AbsoluteFill>
  );
};
const FADE = 9;  // frames of crossfade between shots in the long-form cut

export const CeritaKereta: React.FC<Cerita> = (c) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps, i = lineAt(c, t), l = c.lines[i];
  const F = (s: number) => Math.round(s * fps);
  // the rain bed under each run of rainy lines
  const runs: {a: number; b: number}[] = [];
  c.lines.forEach((x, k) => {
    if (x.cuaca === 'cerah') return;
    const last = runs[runs.length - 1];
    if (last && last.b === k) last.b = k + 1; else runs.push({a: k, b: k + 1});
  });
  return (
    <AbsoluteFill style={{background: '#7d8794'}}>
      <Gambar c={c} t={t} frame={frame} />
      {/* long form: the previous shot, held at its last moment, fades out over the new one */}
      {c.lebar && i > 0 && frame - F(l.at) < FADE && (
        <AbsoluteFill style={{opacity: 1 - (frame - F(l.at)) / FADE}}>
          <Gambar c={c} t={l.at - 0.04} frame={F(l.at) - 1} />
        </AbsoluteFill>
      )}
      {c.lines.map((x, k) => {
        const a = F(x.at), n = Math.max(F(endOf(c, k)) - a, 1);
        return (
          <Sequence key={k} from={a} durationInFrames={n}>
            {x.sfx === 'guntur' && <AbsoluteFill style={{background: 'white', opacity: interpolate(frame - a, [0, 2, 5, 7, 12], [0, 0.85, 0.1, 0.6, 0], clamp)}} />}
            {x.shot.jenis === 'banding' && <Banding judul={x.shot.judul} item={x.shot.item} />}
            {x.shot.jenis === 'hp' && <Hp mode={x.shot.mode} judul={x.shot.judul} angka={x.shot.angka} pesan={x.shot.pesan} sorot={x.shot.sorot} />}
            {!c.tanpaTeks && <Captions words={x.words.map((w) => ({w: w.w, s: F(w.s) - a}))} kuning={x.kuning} frames={n} lebar={c.lebar} />}
            {x.sfx && x.sfx !== 'hujan' ? <Audio src={staticFile(`sfx/${x.sfx}.wav`)} volume={0.4} />
              : k > 0 && <Audio src={staticFile('sfx/whoosh.wav')} volume={0.15} />}
          </Sequence>
        );
      })}
      {runs.map((r) => (
        <Sequence key={r.a} from={F(c.lines[r.a].at)} durationInFrames={Math.max(F(endOf(c, r.b - 1)) - F(c.lines[r.a].at), 1)}>
          <Audio src={staticFile('sfx/hujan.wav')} volume={0.25} loop />
        </Sequence>
      ))}
      {c.voice && <Audio src={staticFile(c.voice)} />}
      {c.musik && <Audio src={staticFile(c.musik)} volume={0.07} loop />}
    </AbsoluteFill>
  );
};
