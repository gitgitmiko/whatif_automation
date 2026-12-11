import {V3, brake} from '../kit3d/core';
import {Hero3D} from '../kit3d/person';

// The shot vocabulary of a story (cerita.py JENIS mirrors these keys). Each takes where the line is (u 0-1 through it,
// tl seconds into it, T its length) and the script's options, and says for this frame: the camera (always moving),
// the trains (path1 runs towards -z, a front s sits at z = -s; path2 towards +z, z = +s), the 3D characters, and
// whether the frame is on a close-up stage instead of the world. Places follow DuniaKereta's fixed layout: platform 1
// is x 1.75-9 (top at y = 1), the station z 140-300, the level crossing z = 0, the rice fields z < -40.
export type Opsi = Record<string, any>;
export type ShotIn = {u: number; tl: number; T: number; opsi: Opsi; tokoh: Record<string, Hero3D>};
export type Orang = {hero: Hero3D; expr: string; pose: string; p: V3; ry: number; scale?: number};
export type ShotOut = {cam: V3; at: V3; fov: number; kereta?: {jalur: 1 | 2; front: number}[]; orang?: Orang[];
  stage?: 'roda' | 'kabin'; mode?: string; shake?: number; garis?: boolean; set?: boolean};

export const RODA: V3 = [6000, 0, 0];   // the wheel-on-a-wet-rail close-up stage, far from the world
export const KABIN: V3 = [0, 0, 440];   // the driver's cab, on track 1 north of the station, facing south
export const GARIS_Z = 150;             // the stop mark on platform 1: a front at s = -150

const FACE = -Math.PI / 2;  // a Person faces +z; this turns them to face -x (from platform 1 towards the track)
const PENUMPANG: Hero3D[] = [
  {seragam: '#d64545', rambut: '#1b1714', kulit: '#c68a5a', topi: 'none'}, {seragam: '#3a7bd5', rambut: '#2a2018', kulit: '#a8714a', topi: 'none'},
  {seragam: '#f2c14e', rambut: '#111', kulit: '#d29a6a', topi: 'none'}, {seragam: '#4caf7a', rambut: '#3b2a1e', kulit: '#b97f52', topi: 'none'},
  {seragam: '#8e5bd6', rambut: '#151515', kulit: '#c68a5a', topi: 'none'},
];
const ZP = 211;  // where on platform 1 the characters stand

const crowd = (expr: string, s: ShotIn): Orang[] => [
  ...PENUMPANG.map((hero, i) => ({hero, expr, pose: i % 2 ? 'menunjuk' : 'berdiri', ry: FACE + (i - 2) * 0.12,
    p: [4.6 + (i % 2) * 0.8, 1, ZP - 1.3 + i * 0.65] as V3})),
  ...(s.opsi.tokoh ? [{hero: s.tokoh[s.opsi.tokoh], expr: 'datar', pose: 'berdiri', ry: FACE, p: [7.2, 1, ZP] as V3}] : []),
];

export const SHOTS: Record<string, (s: ShotIn) => ShotOut> = {
  // passengers on platform 1 looking at the camera (angry, relieved...), the station hall behind them
  peron: (s) => ({cam: [-1.6 + 0.8 * s.u, 2.6, ZP + 0.4 - 0.8 * s.u], at: [5.5, 1.75, ZP], fov: 40, orang: crowd(s.opsi.expr ?? 'biasa', s)}),
  // two named characters side by side; geser: the camera slides from the left one to the right one
  dua_tokoh: (s) => {
    const o = s.opsi, zl = ZP - 0.45, zr = ZP + 0.45;
    const orang: Orang[] = [
      {hero: s.tokoh[o.kiri], expr: o.expr_kiri ?? 'biasa', pose: o.pose_kiri ?? 'berdiri', p: [5, 1, zl], ry: FACE + 0.25},
      {hero: s.tokoh[o.kanan], expr: o.expr_kanan ?? 'biasa', pose: o.pose_kanan ?? 'berdiri', p: [5, 1, zr], ry: FACE - 0.25},
    ];
    return o.geser
      ? {cam: [1.6, 2.5, s.u < 0.5 ? zl : zr], at: [5, 2.3, s.u < 0.5 ? zl : zr], fov: 26, orang}
      : {cam: [-1.8 + 0.6 * s.u, 2.5, ZP], at: [5, 1.85, ZP], fov: 34, orang};
  },
  // one face, close; dekat: closer still
  wajah: (s) => ({cam: [2.5 + 0.3 * s.u, 2.5, ZP + 0.4 - 0.3 * s.u], at: [5, 2.3, ZP], fov: s.opsi.dekat ? 24 : 32,
    orang: [{hero: s.tokoh[s.opsi.tokoh], expr: s.opsi.expr ?? 'biasa', pose: 'berdiri', p: [5, 1, ZP], ry: FACE}]}),
  // the driver at the controls, seen from beside the windscreen; a shock shakes the camera
  kabin: (s) => ({cam: [KABIN[0] + 1.05, 3.35 - 0.05 * s.u, KABIN[2] - 1.0 + 0.15 * s.u], at: [KABIN[0] - 0.35, 2.9, KABIN[2] + 0.3], fov: 50,
    stage: 'kabin', shake: s.opsi.expr === 'kaget' ? 0.04 : 0,
    orang: [{hero: s.tokoh[s.opsi.tokoh], expr: s.opsi.expr ?? 'fokus', pose: 'menyetir', p: [KABIN[0] - 0.35, 1.7, KABIN[2] + 0.2], ry: Math.PI}]}),
  // low beside track 1 south of the crossing: a train rushes past; rem: it is braking hard
  lewat: (s) => ({cam: [-2.3, 1.4, -30 - 2 * s.u], at: [0.3, 2.4, 10], fov: 46,
    kereta: [{jalur: 1, front: s.opsi.rem ? -35 + brake(0, 50, s.tl, 3.2) : -42 + 32 * s.tl}]}),
  // the south end of platform 1 looking north: pas = stops at the mark, kebablasan = slides past the platform's end,
  // ngerem_jauh = braking already far out up the line
  masuk_peron: (s) => {
    const m = s.opsi.mode ?? 'pas';
    if (m === 'kebablasan') {
      const f = brake(-235, 205, s.tl, s.T * 1.05);
      return {cam: [5.2, 2.8, 146 - 3 * s.u], at: [0, 2.2, Math.max(-f, 60)], fov: 50, kereta: [{jalur: 1, front: f}]};
    }
    if (m === 'ngerem_jauh') return {cam: [-2.3, 6.0, 138], at: [0, 2.5, 430], fov: 24, kereta: [{jalur: 1, front: brake(-470, 50, s.tl, s.T * 2.5)}]};
    return {cam: [4.2, 2.7, 141 + 2 * s.u], at: [0.4, 2.2, 205], fov: 46, garis: !!s.opsi.garis,
      kereta: [{jalur: 1, front: brake(-GARIS_Z - 120, 120, s.tl, s.T * 0.95)}]};
  },
  // from the rice fields, the side of a train crawling past (pelan) or running
  samping: (s) => ({cam: [14, 3.0, -112 + 2 * s.u], at: [0, 2.6, -108], fov: 44, kereta: [{jalur: 1, front: (s.opsi.pelan ? 103 : 90) + (s.opsi.pelan ? 4 : 16) * s.tl}]}),
  // low between the rails of track 1, gliding south towards the station's lights
  rel_rendah: (s) => ({cam: [0, 0.95, 560 - 8 * s.tl], at: [0.2, 0.7, 330], fov: 40}),
  // drone over the north throat: one train from the north on track 1, one from the south on track 2
  dua_kereta: (s) => ({cam: [25, 35, 470 - 10 * s.u], at: [-2, 0, 230], fov: 46,
    kereta: [{jalur: 1, front: -300 + 12 * s.tl}, {jalur: 2, front: 140 + 12 * s.tl}]}),
  // up at the sky over the station roof
  langit: (s) => ({cam: [12, 3.0, 118 + 2 * s.u], at: [0, 20 + 4 * s.u, 260], fov: 56}),
  // the wheel on the wet rail, close: berputar (slipping), terkunci (locked, sliding), pasir (sand blown into the nip)
  roda: (s) => ({cam: [RODA[0] + 2.8 - 0.3 * s.u, 0.95, RODA[2] + 2.3 - 0.2 * s.u], at: [RODA[0], 0.65, RODA[2] - 0.1], fov: 36,
    stage: 'roda', mode: s.opsi.mode ?? 'berputar'}),
  // under the locomotive: the bogie, the sandbox and something blowing out (unexplained yet)
  kolong: (s) => ({cam: [RODA[0] + 3.4 - 0.4 * s.u, 0.4, RODA[2] + 3.2], at: [RODA[0], 0.75, RODA[2] - 0.6], fov: 44, stage: 'roda', mode: 'pasir'}),
  // the world behind a phone (the composition blurs it and draws the phone)
  hp: (s) => ({cam: [2.6, 2.5, ZP], at: [6, 2.3, ZP], fov: 44, orang: crowd(s.opsi.mode === 'video' ? 'senang' : 'marah', {...s, opsi: {}})}),
  // a built set's own shot (drawn by SetShot; the camera here is unused)
  set: () => ({cam: [0, 10, 0], at: [0, 0, 1], fov: 40, set: true}),
};

export const shotOf = (jenis: string, s: ShotIn): ShotOut => (SHOTS[jenis] ?? SHOTS.langit)(s);
