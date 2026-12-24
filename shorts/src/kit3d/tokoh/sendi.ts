import {V3} from '../core';
import {poseAt} from '../person';

// Where a pose puts the parts of the new body (tokoh.tsx), in the person's own frame: feet at the origin, facing +z,
// scale 1 (a short character needs the result times its `tinggi`). For things a shot lays in a hand or on a head.
const condong = ([x, y, z]: V3, l: number, dy: number): V3 => [x, 0.82 + (y - 0.82) * Math.cos(l) - z * Math.sin(l) + dy, (y - 0.82) * Math.sin(l) + z * Math.cos(l)];
// the palm; side 1 = the left hand (+x)
export const tanganTokoh = (pose: string, f: number, side: 1 | -1 = 1): V3 => {
  const p = poseAt(pose, f), k = side === 1 ? 0 : 1, [a, b, e] = pose === 'menelepon' && side === 1 ? [-1.6, 0.34, -2.2] : [p.sh[k][0], p.sh[k][1], p.el[k]];
  const y = -0.255 - 0.29 * Math.cos(e), z = -0.29 * Math.sin(e), t = side * (b + 0.06), y1 = y * Math.cos(t);
  return condong([side * 0.18 - y * Math.sin(t), 1.222 + y1 * Math.cos(a) - z * Math.sin(a), -0.004 + y1 * Math.sin(a) + z * Math.cos(a)], p.lean ?? 0, p.y ?? 0);
};
// the middle of the head (its radius is about 0.17, the crown 0.19 above)
export const kepalaTokoh = (pose: string, f: number): V3 => { const p = poseAt(pose, f); return condong([0, 1.525, 0.004], p.lean ?? 0, p.y ?? 0); };
