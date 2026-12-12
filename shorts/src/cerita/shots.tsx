import {V3, brake} from '../kit3d/core';
import {Hero3D} from '../kit3d/person';
import {GERBONG, Payung, RUANG} from './ruang';

// The shot vocabulary of a story (cerita.py JENIS mirrors these keys). Each takes where the line is (u 0-1 through it,
// tl seconds into it, T its length) and the script's options, and says for this frame: the camera (always moving),
// the trains (path1 runs towards -z, a front s sits at z = -s; path2 towards +z, z = +s), the 3D characters, and
// whether the frame is on a close-up stage instead of the world. Places follow DuniaKereta's fixed layout: platform 1
// is x 1.75-9 (top at y = 1), the station z 140-300, the level crossing z = 0, the rice fields z < -40.
export type Opsi = Record<string, any>;
export type ShotIn = {u: number; tl: number; T: number; opsi: Opsi; tokoh: Record<string, Hero3D>};
export type Orang = {hero: Hero3D; expr: string; pose: string; p: V3; ry: number; scale?: number};
// a motorbike (front towards +x unless turned), its rider seated on it; rusak = knocked over
export type Motor = {p: V3; ry: number; rider?: Orang; rusak?: boolean};
export type ShotOut = {cam: V3; at: V3; fov: number; kereta?: {jalur: 1 | 2; front: number}[]; orang?: Orang[];
  stage?: 'roda' | 'kabin' | 'gerbong' | 'ruang'; mode?: string; shake?: number; garis?: boolean; set?: boolean;
  ruang?: string; malam?: boolean; datar?: boolean;  // datar: a flat board (kalender, kartu, angka), no 3D
  palang?: number; motor?: Motor[]; lampu?: V3;
  benda?: React.ReactNode};  // benda: any extra three.js objects a shot draws in the world (nightly shots use it)

export const RODA: V3 = [6000, 0, 0];   // the wheel-on-a-wet-rail close-up stage, far from the world
export const KABIN: V3 = [0, 0, 440];   // the driver's cab, on track 1 north of the station, facing south
export const GARIS_Z = 150;             // the stop mark on platform 1: a front at s = -150

export const FACE = -Math.PI / 2;  // a Person faces +z; this turns them to face -x (from platform 1 towards the track)
export const PENUMPANG: Hero3D[] = [
  {seragam: '#d64545', rambut: '#1b1714', kulit: '#c68a5a', topi: 'none'}, {seragam: '#3a7bd5', rambut: '#2a2018', kulit: '#a8714a', topi: 'none'},
  {seragam: '#f2c14e', rambut: '#111', kulit: '#d29a6a', topi: 'none'}, {seragam: '#4caf7a', rambut: '#3b2a1e', kulit: '#b97f52', topi: 'none'},
  {seragam: '#8e5bd6', rambut: '#151515', kulit: '#c68a5a', topi: 'none'},
];
export const ZP = 211;  // where on platform 1 the characters stand
// The level crossing (road along x at z = 0, the east gate's arm at x = 3.9 over z 0-4.4): riders wait on their bikes
// just east of the arm, in front of the queueing cars, facing west (-x). Each character's lane z is its tokoh's `kursi`.
export const XM = 4.9;
export const kursi = (s: ShotIn, nama: string) => ((s.tokoh[nama] as Hero3D & {kursi?: number})?.kursi ?? 2.3);
export const naik = (hero: Hero3D, expr: string, x: number, z: number, pose = 'menyetir'): Motor =>
  ({p: [x, 0.02, z], ry: Math.PI, rider: {hero, expr, pose, p: [x + 0.15, 0.25, z], ry: FACE}});
export const geram = (expr: string): Motor[] => [6.9, 8.8, 10.7].map((x, i) => naik(PENUMPANG[i + 1], expr, x, 3.7 - (i % 2) * 0.3));
export const lampuKereta = (front: number): V3 => [0, 2.4, -front];

export const crowd = (expr: string, s: ShotIn): Orang[] => [
  ...PENUMPANG.map((hero, i) => ({hero, expr, pose: i % 2 ? 'menunjuk' : 'berdiri', ry: FACE + (i - 2) * 0.12,
    p: [4.6 + (i % 2) * 0.8, 1, ZP - 1.3 + i * 0.65] as V3})),
  ...(s.opsi.tokoh ? [{hero: s.tokoh[s.opsi.tokoh], expr: 'datar', pose: 'berdiri', ry: FACE, p: [7.2, 1, ZP] as V3}] : []),
];

export const SHOTS: Record<string, (s: ShotIn) => ShotOut> = {
  // passengers on platform 1 looking at the camera (angry, relieved...), the station hall behind them
  peron: (s) => ({cam: [-1.6 + 0.8 * s.u, 2.6, ZP + 0.4 - 0.8 * s.u], at: [5.5, 1.75, ZP], fov: 40, orang: crowd(s.opsi.expr ?? 'biasa', s)}),
  // two named characters side by side; geser: the camera slides from the left one to the right one
  dua_tokoh: (s) => {
    if (s.opsi.tempat === 'perlintasan') return duaPerlintasan(s);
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
  wajah: (s) => s.opsi.tempat === 'perlintasan' ? wajahPerlintasan(s) : ({cam: [2.5 + 0.3 * s.u, 2.5, ZP + 0.4 - 0.3 * s.u], at: [5, 2.3, ZP], fov: s.opsi.dekat ? 24 : 32,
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
  // the level crossing with the gates down: depan = from between the tracks at the waiting riders' faces (the angry
  // ones behind), antre = from behind the queue towards the gate and the tracks, rel = up the empty line from the road
  perlintasan: (s) => {
    const m = s.opsi.mode ?? 'antre', tk = s.opsi.tokoh;
    const motor = m === 'rel' ? [] : [...(tk ? [naik(s.tokoh[tk], s.opsi.expr_tokoh ?? 'datar', XM, kursi(s, tk))] : []), ...geram(s.opsi.expr ?? 'biasa')];
    if (m === 'depan') return {cam: [1.6, 1.5, 0.9 + 0.3 * s.u], at: [5.5, 1.35, 2.2], fov: 44, palang: 1, motor};
    if (m === 'rel') {
      // jauh: a train far up the line, its headlight already on
      const f = -170 + 10 * s.tl;
      return {cam: [1.3, 1.7, -1.5], at: [0, 1.4, 160], fov: 38, palang: 1, motor,
        ...(s.opsi.jauh ? {kereta: [{jalur: 1 as const, front: f}], lampu: lampuKereta(f)} : {})};
    }
    return {cam: [17 - 2 * s.u, 2.6, 4.0], at: [1.5, 1.4, 1.8], fov: 36, palang: 1, motor};
  },
  // a rider ducks under the arm and across the tracks: lolos = through, nyangkut = the front wheel stops in the rail
  // gap of track 1 (x = 0.3); atas = seen from above, dekat = low at the wheel
  nerobos: (s) => {
    const tk = s.opsi.tokoh, z = kursi(s, tk), stuck = s.opsi.mode === 'nyangkut';
    const k = Math.min(s.tl / 1.2, 1), x = stuck ? XM - 4.6 * k * (2 - k) : XM - 8 * s.tl;
    const motor = [naik(s.tokoh[tk], stuck && k >= 1 ? 'kaget' : 'senang', x, z)];
    if (s.opsi.dekat) return {cam: [2.4, 0.6, z - 3.6], at: [0.4, 0.5, z], fov: 46, palang: 1, motor};
    if (s.opsi.atas) return {cam: [10, 9, 12], at: [x, 0.5, z], fov: 50, palang: 1, motor};
    return {cam: [1.5 + 0.3 * s.u, 1.5, z + 7], at: [x, 1.0, z], fov: 42, palang: 1, motor};
  },
  // the bike stuck on track 1 and what follows: mati = the rider tugging at it; datang = a train's light far up the line;
  // lompat = the rider running clear as the train bears down; terseret = after: the train stopped beyond the crossing,
  // the bike knocked over in front of it, the rider safe at the roadside
  motor_rel: (s) => {
    const z = kursi(s, s.opsi.tokoh ?? 'anak'), hero = s.tokoh[s.opsi.tokoh ?? 'anak'], m = s.opsi.mode ?? 'mati';
    const bike: Motor = {p: [0.3, 0.02, z], ry: Math.PI};
    if (m === 'datang') {
      const f = -230 + 15 * s.tl;
      return {cam: [2.4, 1.2, z - 7], at: [0.2, 1.6, z + 40], fov: 40, palang: 1, motor: [bike], kereta: [{jalur: 1, front: f}], lampu: lampuKereta(f),
        orang: [{hero, expr: 'kaget', pose: 'panik', p: [1.6, 0, z + 0.8], ry: 0}]};
    }
    if (m === 'lompat') {
      const f = -48 + 12 * s.tl;
      return {cam: [9, 3.2, z - 9], at: [0.5, 1.6, z + 10], fov: 50, palang: 1, motor: [bike], kereta: [{jalur: 1, front: f}], lampu: lampuKereta(f),
        orang: [{hero, expr: 'takut', pose: 'lari', p: [1.6 + 3 * s.tl, 0, z], ry: Math.PI / 2}]};
    }
    if (m === 'terseret') return {cam: [4, 1.8, -64], at: [0.4, 0.8, -54], fov: 50, palang: 1, kereta: [{jalur: 1, front: 52}],
      motor: [{p: [0.5, 0.02, -55.5], ry: 0.6, rusak: true}], orang: [{hero, expr: 'takut', pose: 'panik', p: [6.5, 0, 4.0], ry: FACE}]};
    return {cam: [3.0, 1.3, z - 6], at: [0.3, 0.9, z + 2], fov: 44, palang: 1, motor: [bike],
      orang: [{hero, expr: 'takut', pose: 'menarik', p: [1.4, 0, z], ry: FACE}]};
  },
  // the world behind a comparison graphic (blurred by the composition, which draws the bars): up the line in the rain
  banding: (s) => ({cam: [1.3, 1.7, -1.5 + 0.5 * s.u], at: [0, 1.4, 160], fov: 38, palang: 1}),
  // inside a KRL car rolling through the suburbs (padat: sepi | sedang | penuh); tokoh stands holding a pole, facing us
  gerbong: (s) => ({cam: [GERBONG[0] - 8.8 + 1.0 * s.u, 3.05, 0.55], at: [GERBONG[0] + 4, 2.35, -0.2], fov: 54, stage: 'gerbong', mode: s.opsi.padat ?? 'sedang',
    shake: 0.008, orang: s.opsi.tokoh ? [{hero: s.tokoh[s.opsi.tokoh], expr: s.opsi.expr ?? 'biasa', pose: 'memegang', p: [GERBONG[0] - 5.2, 1.25, 0.25], ry: FACE}] : []}),
  // a simple home (jam malam: night outside the window); tokoh with an expression and a pose
  rumah: (s) => ruang(s, 'rumah'),
  // an ordinary office with desks and monitors; teman: a second character at the next desk
  kantor_biasa: (s) => ruang(s, 'kantor_biasa'),
  // a doctor's room: tokoh is the doctor at the desk, pasien faces them
  klinik: (s) => ruang(s, 'klinik'),
  // walking along the pavement past the shophouses towards the station; payung: under an umbrella (rain)
  trotoar: (s) => {
    const x = 46 - 1.3 * s.tl, z = 3.5, hero = s.tokoh[s.opsi.tokoh];  // the asphalt's edge (the road is 8 m wide)
    return {cam: [x - 3.2 + 0.4 * s.u, 1.6, 6.6], at: [x, 1.3, z], fov: 42, orang: hero ? [{hero, expr: s.opsi.expr ?? 'biasa', pose: 'berjalan', p: [x, 0.02, z], ry: FACE}] : [],
      benda: s.opsi.payung ? <group position={[x - 0.15, 1.75, z]}><Payung /></group> : undefined};
  },
  // flat boards (papan.tsx), drawn by the composition instead of the 3D world
  kalender: () => ({cam: [0, 10, 0], at: [0, 0, 1], fov: 40, datar: true}),
  kartu: () => ({cam: [0, 10, 0], at: [0, 0, 1], fov: 40, datar: true}),
  angka: () => ({cam: [0, 10, 0], at: [0, 0, 1], fov: 40, datar: true}),
  // the world behind a phone (the composition blurs it and draws the phone)
  hp: (s) => ({cam: [2.6, 2.5, ZP], at: [6, 2.3, ZP], fov: 44, orang: crowd(s.opsi.mode === 'video' ? 'senang' : 'marah', {...s, opsi: {}})}),
  // a built set's own shot (drawn by SetShot; the camera here is unused)
  set: () => ({cam: [0, 10, 0], at: [0, 0, 1], fov: 40, set: true}),
};


// a face at the crossing: seated on the bike in front of the arm, or (pose given) standing at the roadside
const wajahPerlintasan = (s: ShotIn): ShotOut => {
  const tk = s.opsi.tokoh, fov = s.opsi.dekat ? 24 : 32;
  if (s.opsi.pose) return {cam: [4.8 + 0.2 * s.u, 1.5, 4.9], at: [6.5, 1.4, 4.6], fov, palang: 1,
    orang: [{hero: s.tokoh[tk], expr: s.opsi.expr ?? 'biasa', pose: s.opsi.pose, p: [6.5, 0, 4.6], ry: FACE}]};
  const z = kursi(s, tk), x = s.opsi.x ?? XM;  // x: a rider further back in the queue
  return {cam: [x - 1.7 + 0.3 * s.u, 1.5, z + 0.35 - 0.3 * s.u], at: [x, 1.38, z], fov, palang: 1,
    motor: [naik(s.tokoh[tk], s.opsi.expr ?? 'biasa', x, z), ...geram('biasa').filter((m) => Math.hypot(m.p[0] - x, m.p[2] - z) > 1)]};
};
// two riders side by side at the crossing; geser: from the left one to the right one
const duaPerlintasan = (s: ShotIn): ShotOut => {
  const o = s.opsi, zl = kursi(s, o.kiri), zr = kursi(s, o.kanan);
  const motor = [naik(s.tokoh[o.kiri], o.expr_kiri ?? 'biasa', XM, zl), naik(s.tokoh[o.kanan], o.expr_kanan ?? 'biasa', XM, zr)];
  if (o.geser) { const z = s.u < 0.5 ? zl : zr; return {cam: [XM - 1.9, 1.5, z], at: [XM, 1.35, z], fov: 28, palang: 1, motor}; }
  const mid = (zl + zr) / 2;
  return {cam: [XM - 5.2 + 0.5 * s.u, 1.55, mid], at: [XM, 1.45, mid], fov: 34, palang: 1, motor};
};

// a room on its own stage: the main character in front, facing us, a slow push in; kantor_biasa may seat a colleague,
// klinik puts a patient across the desk
const ruang = (s: ShotIn, jenis: string): ShotOut => {
  const o = s.opsi, hero = s.tokoh[o.tokoh], X = RUANG[0];
  const orang: Orang[] = hero ? [{hero, expr: o.expr ?? 'biasa', pose: o.pose ?? 'berdiri', p: [X - 0.9, 0, jenis === 'klinik' ? -0.9 : -0.4], ry: jenis === 'klinik' ? 0.35 : 0.15}] : [];
  if (o.teman && s.tokoh[o.teman]) orang.push({hero: s.tokoh[o.teman], expr: o.expr_teman ?? 'senang', pose: 'berdiri', p: [X + 1.1, 0, -0.6], ry: -0.4});
  if (o.pasien && s.tokoh[o.pasien]) orang.push({hero: s.tokoh[o.pasien], expr: o.expr_pasien ?? 'biasa', pose: 'berdiri', p: [X + 0.7, 0, -0.2], ry: -1.2});
  return {cam: [X - 0.2 - 0.3 * s.u, 1.6, 3.7 - 0.5 * s.u], at: [X - 0.3, 1.25, -1], fov: 44, stage: 'ruang', ruang: jenis, malam: o.jam === 'malam', orang};
};
