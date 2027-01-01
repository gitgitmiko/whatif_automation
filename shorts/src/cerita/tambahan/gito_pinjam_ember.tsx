import {Many, V3, rand} from '../../kit3d/core';
import {Pipa} from '../../kit3d/kendaraan/bodi';
import {Pose} from '../../kit3d/person';
import {ShotIn, ShotOut} from '../shots';
import {Api, EmberDua, Hangus, Jinjing, Kepul, P, Panggung, Tumpah, Tumpukan, adegan, apiTumpukan, gito, kolom, peganganDua, siraman, wiryo} from './ember_padamkan_sampah';
import {Badan, Diri, capai, tanganDi} from './kardus_keripik_gembung';
import {mix, mixV, pose, sm} from './tikungan_rel_kampung';

// Pak Gito makes up for it.
// beat 1: his head bowed before Pak Wiryo on the scorched ground; 2: his face, both hands out towards the bucket (he
// speaks); 3: the next afternoon from over the roof, a thread of smoke, Pak Wiryo looking up from his broom; 4: Pak Gito
// runs past him with a full bucket, then the story's opening picture again: the water, the small fire gone.

// a palm-rib broom from the grip a to the ground at b
const Sapu: React.FC<{a: V3; b: V3}> = ({a, b}) => {
  const ikat = mixV(a, b, 0.42);
  return (
    <group>
      <Pipa a={a} b={ikat} r={0.019} c="#a8743f" m={0} /><Pipa a={mixV(a, b, 0.4)} b={mixV(a, b, 0.48)} r={0.036} c="#c0392b" m={0} />
      {Array.from({length: 22}, (_, i) => <Pipa key={i} a={ikat} b={[b[0] + (rand(i) - 0.5) * 0.34, b[1] + 0.02 + rand(i + 9) * 0.05, b[2] + (rand(i + 20) - 0.5) * 0.26]} r={0.0055} c={i % 2 ? '#c9a35a' : '#a98245'} m={0} />)}
    </group>
  );
};
const HITAM: [number, number, number][] = [[0.1, 6.5, 1.5], [1.3, 7.1, 1.3], [-0.9, 7.2, 0.9]];

export const gito_pinjam_ember = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, expr = s.opsi.expr ?? 'senang';
  if (beat === 2) {
    const W: Diri = {hero: wiryo(s), at: [-0.2, 0, 5.85], ry: 0.4}, c: V3 = [0.02, 0.98, 0.46], pw = peganganDua(pose('berdiri', tl, {yaw: 0.22, pitch: 0.04 + 0.03 * Math.sin(tl * 3)}), c, 0);
    const G: Diri = {hero: gito(s), at: [0.56, 0, 6.35], ry: -0.34}, g = 0.015 * Math.sin(tl * 7), k = sm(u / 0.3), p0 = pose('berdiri', tl, {lean: 0.08, yaw: 0.06, pitch: 0.06 + 0.05 * Math.sin(tl * 4.3)});
    const pg = capai(G, capai(G, p0, 1, [mix(0.66, 0.44, k), mix(0.85, 1.0, k) + g, mix(6.5, 6.78, k)]), -1, [mix(0.36, 0.14, k), mix(0.85, 1.0, k) - g, mix(6.5, 6.64, k)]);
    return adegan([0.3 - 0.08 * u, 1.46, 9.15 - 0.2 * u], [0.2, 1.27, 6.4], 40, (
      <>
        <Panggung tl={tl} tumpukan="basah" kosong={[[-3, 4, 7.6, 10]]} /><Hangus di={HITAM} /><Badan d={W} p={pw} expr="senang" tl={tl} /><EmberDua d={W} c={c} miring={0} /><Badan d={G} p={pg} expr={expr} tl={tl} />
      </>
    ));
  }
  if (beat === 3) {
    const k = sm((u - 0.3) / 0.16), d: Diri = {hero: wiryo(s), at: [0.35, 0, 8.3], ry: mix(-1.2, 2.55, k)}, g = Math.sin(tl * 6) * (1 - k), di = (x: number, y: number, z: number): V3 => [d.at[0] + x * Math.cos(d.ry) + z * Math.sin(d.ry), y, d.at[2] - x * Math.sin(d.ry) + z * Math.cos(d.ry)];
    const a = di(0.08, 1.28, 0.24), b = di(-0.1 + 0.28 * g, 0, 0.75), p = capai(d, capai(d, pose('berdiri', tl, {lean: 0.16 * (1 - k), pitch: 0.2 * (1 - k)}), 1, mixV(a, b, 0.06)), -1, mixV(a, b, 0.3));
    return adegan([5.4 - 0.9 * u, 8.6, -3.2], [1.6 - 0.1 * u, 0.3, 6.1], 40, (
      <>
        <Panggung tl={tl} tumpukan={false} kosong={[[-3, 4, 7.6, 10]]} /><Tumpukan p={P} s={0.75} kardus={false} /><Api di={apiTumpukan([P[0], -0.05, P[2]], 0.45, 5)} tl={tl} />
        <Kepul b={kolom([P[0], 0.35, P[2]], tl, {h: 5, r: 0.28, o: 0.75, n: 26, c: [0.1, 0.08]})} /><Badan d={d} p={p} expr={k > 0.5 ? expr : 'biasa'} tl={tl} /><Sapu a={a} b={b} />
      </>
    ));
  }
  if (beat === 4) {
    if (u >= 0.5) return siraman((u - 0.5) * s.T, (u - 0.5) * 2, gito(s), wiryo(s), 'senang', false);
    const k = u / 0.5, d: Diri = {hero: gito(s), at: [mix(-3.4, 1.0, k), 0, mix(6.0, 6.7, k)], ry: Math.PI / 2 - 0.16}, p0 = pose('lari', tl, {lean: 0.16}), p: Pose = {...p0, sh: [p0.sh[0], [0.05 + 0.1 * Math.sin(tl * 13), 0.34]], el: [p0.el[0], -0.1]}, h = tanganDi(d, p, -1);
    const W: Diri = {hero: wiryo(s), at: [-0.75, 0, 4.7], ry: 0.5}, a: V3 = [-0.42, 1.25, 5.0], b: V3 = [-0.2, 0, 5.15], pw = capai(W, pose('berdiri', tl, {yaw: mix(-0.6, 0.5, k)}), 1, mixV(a, b, 0.12));
    return adegan([2.9 + 0.2 * k, 1.25, 9.2 - 0.2 * k], [mix(-0.9, 0.35, k), 1.02, 5.8], 48, (
      <>
        <Panggung tl={tl} tumpukan={false} kosong={[[-5, 6, 7.6, 10]]} /><Badan d={W} p={pw} expr="senang" tl={tl} /><Sapu a={a} b={b} />
        <Badan d={d} p={p} expr={expr} tl={tl} nama="lari" /><Jinjing d={d} p={p} isi={0.9} ayun={0.22 * Math.sin(tl * 13)} /><Tumpah p={[h[0], h[1] - 0.16, h[2]]} tl={tl} mundur={[-1.6, 0, 0]} />
      </>
    ));
  }
  const W: Diri = {hero: wiryo(s), at: [-0.52, 0, 6.3], ry: 0.95}, pw = pose('berdiri', tl, {yaw: 0.15, pitch: 0.1, sh: [[0, 0.12], [0.02, 0.2]]}), G: Diri = {hero: gito(s), at: [0.55, 0, 6.25], ry: -0.75}, turun = sm((u + 0.1) / 0.35);
  const p0 = pose('berdiri', tl, {pitch: mix(0.05, 0.5, turun), lean: mix(0.02, 0.14, turun), yaw: 0.1}), f = [Math.sin(G.ry), Math.cos(G.ry)], jari: V3 = [G.at[0] + f[0] * 0.3, 0.86, G.at[2] + f[1] * 0.3], pg = capai(G, capai(G, p0, 1, [jari[0] + 0.05, jari[1], jari[2] + 0.04]), -1, [jari[0] - 0.04, jari[1] - 0.02, jari[2] - 0.05]);
  return adegan([0.25 - 0.35 * u, 0.98, 9.75 - 0.3 * u], [0.02, 1.0, 6.3], 42, (
    <>
      <Panggung tl={tl} tumpukan="basah" kosong={[[-4, 5, 7.6, 10]]} /><Hangus di={HITAM} /><Many at={Array.from({length: 60}, (_, i) => ({p: [(rand(i) - 0.5) * 3.6, 0.04, 6 + rand(i + 70) * 1.9] as V3, ry: i}))}><coneGeometry args={[0.012, 0.11, 4]} /><meshStandardMaterial color="#15120f" /></Many>
      <Badan d={W} p={pw} expr="biasa" tl={tl} /><Jinjing d={W} p={pw} /><Badan d={G} p={pg} expr={expr} tl={tl} />
    </>
  ));
};
