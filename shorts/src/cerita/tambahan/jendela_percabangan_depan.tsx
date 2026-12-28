import * as THREE from 'three';
import {Box, V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {EkonomiBerkamar, Panggung, diGerbong, gerbong} from './kereta_belok_cabang';
import {mix, sm} from './tikungan_rel_kampung';

// From a window of car 1 of the economy train (kereta_belok_cabang's stage), looking ahead along the train as it
// slows up track 1 towards the station: nobody leans out. The lens rides just outside the car's side (a straight train
// hides what lies ahead of it from a window), behind a pane of glass with its frame at the picture's edges.
// beat 1: slowing, the platform roofs and the station's name board coming into sight ahead; 2: a long lens on the
// line ahead splitting in two, one straight on, one curving right; 3: closer still, the container train standing on
// the straight track; 4: a medium-long lens down the line, the train's own locomotive still pointing straight at the
// container train's.

// a pane of glass just in front of the lens, square to it: faint reflections, the rubber and the frame showing at the
// left edge and the bottom of the picture (fov = the lens's vertical angle)
export const KacaDepan: React.FC<{cam: V3; at: V3; fov: number; tl: number}> = ({cam, at, fov, tl}) => {
  const d = 0.25, c = new THREE.Vector3(...cam), dir = new THREE.Vector3(...at).sub(c).normalize(), p = c.clone().addScaledVector(dir, d);
  const m = new THREE.Matrix4().lookAt(c, p, new THREE.Vector3(0, 1, 0)), q = new THREE.Quaternion().setFromRotationMatrix(m), e = new THREE.Euler().setFromQuaternion(q);
  const h = d * Math.tan((fov * Math.PI) / 360), w = h * (9 / 16), t = h * 0.14;
  return (
    <group position={[p.x, p.y, p.z]} rotation={[e.x, e.y, e.z]}>
      <mesh><planeGeometry args={[w * 2.2, h * 2.2]} /><meshBasicMaterial color="#d8ecf5" transparent opacity={0.07} depthWrite={false} /></mesh>
      {[0.25, 0.62].map((k, i) => <mesh key={i} position={[(-0.6 + k + 0.04 * Math.sin(tl * 0.7 + i)) * w * 2, h * 0.25, 0.0005]} rotation={[0, 0, 0.5]}><planeGeometry args={[w * 0.12, h * 3]} /><meshBasicMaterial color="#ffffff" transparent opacity={0.06} depthWrite={false} /></mesh>)}
      {/* the frame: a rubber edge, the coach's grey window band beyond it, left and bottom */}
      <mesh position={[-w * 0.97, 0, 0.001]}><planeGeometry args={[t * 0.5, h * 2.4]} /><meshBasicMaterial color="#1b1d20" /></mesh>
      <mesh position={[-w * 1.2, 0, 0.001]}><planeGeometry args={[w * 0.42, h * 2.4]} /><meshStandardMaterial color="#8b9196" roughness={0.6} /></mesh>
      <mesh position={[0, -h * 0.93, 0.001]}><planeGeometry args={[w * 2.4, t * 0.5]} /><meshBasicMaterial color="#1b1d20" /></mesh>
      <mesh position={[0, -h * 1.1, 0.001]}><planeGeometry args={[w * 2.4, h * 0.3]} /><meshStandardMaterial color="#c4c9cc" roughness={0.6} /></mesh>
    </group>
  );
};
// the lens beside car 1 at its fourth window (room x = 0.2), lifted and moved out from the side (east)
export const lensaJendela = (f: number, keluar = 2.7, naik = 2.05): V3 => diGerbong(gerbong(f), [0.35, naik, -keluar]);

export const jendela_percabangan_depan = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1, frame = Math.round(tl * 30);
  const stage = (f: number, extra?: React.ReactNode, geser = 0) => (
    <group><Panggung set={0} frame={frame} /><EkonomiBerkamar f={f} frame={frame} geser={geser}>{extra}</EkonomiBerkamar></group>
  );
  if (beat === 4) {
    // the lens just outside the window (like beats 1-3; from inside, the coach's own side hides everything ahead), a
    // medium-long lens down the line: the economy train's own locomotive (nudged out) in the foreground, the container
    // train's locomotive on the same straight track ahead, nose to nose with it
    const f = 50 + 3 * tl;
    // high in the window and aimed parallel to the track, just clear of the locomotive's roof and side; aimed low so
    // the container train's locomotive sits in the upper third, above the caption band. Nobody is put outside the
    // coach: the lens is Udin's own eye at the glass, the pane's frame at the picture's edges
    const cam = lensaJendela(f, 2.75, 3.2);
    const lihat: V3 = [cam[0] * 0.75, cam[1] - 6.0, 134], fov = mix(13, 11, sm(u));
    return {cam, at: lihat, fov, palang: 1,
      benda: <group>{stage(f, null, 0.75)}<KacaDepan cam={cam} at={lihat} fov={fov} tl={tl} /></group>};
  }
  if (beat === 3) {
    // the long lens closer on the container train standing on the straight track: the lens leans well out and up, so
    // past its locomotive the row of container wagons shows its east side and the boxes' tops, standing still
    const f = 32 + 3.4 * tl, cam = lensaJendela(f, 6.5, 4.6);
    const at: V3 = [0.9, -2.2, 172], fov = mix(10, 8.5, sm(u));
    return {cam, at, fov, palang: 1, benda: <group>{stage(f, null)}<KacaDepan cam={cam} at={at} fov={fov} tl={tl} /></group>};
  }
  if (beat === 2) {
    // the long lens on the line ahead splitting in two
    const f = 20 + 4 * tl, cam = lensaJendela(f, 2.6, 4.6);
    // high, so both legs show over our own locomotive's roof; aimed above the switch so it sits below the caption
    const at: V3 = [mix(-0.4, -1.1, u), 2.4, mix(86, 92, u)], fov = 10;
    return {cam, at, fov, palang: 1, benda: <group>{stage(f, null)}<KacaDepan cam={cam} at={at} fov={fov} tl={tl} /></group>};
  }
  // beat 1: slowing; ahead the platform roofs and the station's name board
  const f = 2 + mix(6, 4.5, u) * tl, cam = lensaJendela(f, 2.25, 2.0);
  const at: V3 = [4.6, -6, 150], fov = mix(24, 21, u);
  return {cam, at, fov, palang: 1, benda: <group>{stage(f, null)}<KacaDepan cam={cam} at={at} fov={fov} tl={tl} /></group>};
};
