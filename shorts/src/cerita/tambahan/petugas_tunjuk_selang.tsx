import * as THREE from 'three';
import {V3} from '../../kit3d/core';
import {Selang} from '../../kit3d/kendaraan/bodi';
import {ShotIn, ShotOut} from '../shots';
import {Badan, Diri, capai, kepalaDi, tanganDi} from './kardus_keripik_gembung';
import {BagianBelakang, BagianDepan, L, O, Panggung, SelangGantung, XB, XF, YS, ZS, fr, mTangan, rY, seno, tanahY, tarno, titik, ujungSelang} from './sawah_gerbong_copot';
import {mix, mixV, pose, sm} from './tikungan_rel_kampung';

// Beside the loose end, the train at rest.
// beat 1: gliding along the three silent wagons, nobody about; 2: Mas Seno in his white helmet beside the loose end,
// pointing at the hose that hangs from it, Pak Tarno looking up from the foot of the bank; 3: close on Mas Seno, the
// torn hose in his hand, explaining; Pak Tarno gaping behind him.

const Y = rY(XB);
export const petugas_tunjuk_selang = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, o = s.opsi, beat = o.beat ?? 1, frame = fr(s), kereta = <><BagianBelakang hidung={XB} frame={0} /><BagianDepan ekor={XF} frame={0} /><SelangGantung x={XF} arah={-1} ayun={0} r={0.06} /></>;
  if (beat === 1) {
    const x = mix(-21, 6, u);
    return {cam: L([x, rY(x) + 2.1 - 0.3 * u, 8.2 - 1.4 * u]), at: L([x + 9, rY(x + 9) + 0.9, 0.6]), fov: 52, dalam: true, benda: <group position={O}><Panggung />{kereta}<SelangGantung x={XB} arah={1} ayun={0.06 * Math.sin(tl * 2)} r={0.06} /></group>};
  }
  if (beat === 3) {
    const d: Diri = {hero: seno(s), at: [21.0, Y - 0.3, 1.95], ry: 1.36}, H: V3 = [21.43, Y + 1.08 + 0.03 * Math.sin(tl * 4), 1.77];
    const p = capai(d, pose('berdiri', tl, {pitch: 0.02 + 0.05 * Math.sin(tl * 5), yaw: 0.08 * Math.sin(tl * 2.3)}), 1, H), h = tanganDi(d, p, 1), k = kepalaDi(d, p);
    // the hose lies across the palm, under the curled fingers; q: metres along it towards its loose end, the upper one
    const m = mTangan(d, p, 1), naik = titik(m, [1, 0, 0])[1] > titik(m, [-1, 0, 0])[1] ? 1 : -1, G = (q: number): V3 => titik(m, [naik * q, -0.066, 0.031]), g0 = G(0), g1 = G(1);
    const arah = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(g1[0] - g0[0], g1[1] - g0[1], g1[2] - g0[2]).normalize());
    const dT: Diri = {hero: tarno(s), at: [19.4, rY(19.4) - 0.5, 2.32], ry: 1.6};
    return {cam: L([23.15 - 0.15 * u, Y + 1.32, 2.42 - 0.12 * u]), at: L([k[0], k[1] - 0.12, k[2] - 0.02]), fov: 40, dalam: true,
      benda: <group position={O}><Panggung />{kereta}<Badan d={d} p={p} expr={o.expr ?? 'senang'} tl={tl} /><Badan d={dT} p={pose('berdiri', tl, {pitch: -0.08, lean: 0.08})} expr="kaget" tl={tl + 1} />
        <Selang p={[[XB - 0.2, Y + YS, ZS - 0.05], [XB + 0.12, Y + YS - 0.03, ZS + 0.02], [XB + 0.6, Y + 0.45, 0.98], mixV(G(-0.14), [h[0], h[1] - 0.3, h[2] - 0.1], 0.55), G(-0.06), G(0), G(0.06), G(0.1)]} r={0.021} c="#17181a" m={0} /><mesh position={G(0.12)} quaternion={arah} castShadow><cylinderGeometry args={[0.03, 0.03, 0.05, 18]} /><meshStandardMaterial color="#c9a13a" metalness={0.5} roughness={0.35} /></mesh></group>};
  }
  // beat 2: from the side; his right arm out to the hose
  const ayun = 0.12 * Math.sin(tl * 2.6), H = ujungSelang(XB, 1, ayun), d: Diri = {hero: seno(s), at: [21.75, Y - 0.32, 1.95], ry: 0.25, cermin: true};
  const p = capai(d, pose('menunjuk', tl, {yaw: 0.35 - 0.5 * sm((u - 0.45) / 0.3)}), 1, [mix(d.at[0], H[0], sm(u / 0.22)), mix(Y + 0.2, H[1] + 0.12, sm(u / 0.22)), H[2] + 0.2]);
  const dT: Diri = {hero: tarno(s), at: [21.05, tanahY(21.05, 4.6), 4.6], ry: 2.6};
  return {cam: L([23.6 - 0.5 * u, Y + 0.75, 9.3 - 0.4 * u]), at: L([20.75, Y - 0.32, 2]), fov: 40, dalam: true,
    benda: <group position={O}><Panggung />{kereta}<SelangGantung x={XB} arah={1} ayun={ayun} r={0.075} /><Badan d={d} p={p} expr="senang" tl={tl} nama="menunjuk" /><Badan d={dT} p={pose('berdiri', tl, {pitch: -0.25})} expr="kaget" tl={tl + 1} /></group>};
};
