import {V3, smooth} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {Ember, Gang, JEMUR_Z, Orang, RZ, UZ, cl, mix, mixV, ratmi, tangan, udin} from './gang_cor';

// Bu Ratmi's terrace in the gang (gang_cor's set), her washing on the line. beat 1: she stops hanging the washing and
// turns to Udin out in the gang, serious (medium, from inside the terrace); 2: close on her shaking her head and
// pointing one finger at the line; 3: over her shoulder, Udin laughing and holding up his empty bucket, then setting off
// across the gang towards the stone bank.

const RP: V3 = [7.25, 0.25, RZ + 0.55];   // where she stands, just south of the washing line
const UP: V3 = [4.75, 0.03, UZ + 0.4];    // where Udin is
const KE_UDIN = Math.atan2(UP[0] - RP[0], UP[2] - RP[2]);

export const ratmi_geleng = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1, R = ratmi(s), U = udin(s);
  const ex = (who: 'r' | 'u', d: string) => (o.tokoh && (who === 'r') === /ratmi/i.test(o.tokoh) ? o.expr ?? d : d);
  const papan: V3 = [5.75, 0.03, UZ + 2.15];
  if (beat === 2) {
    // facing the line, her finger out at it, head shaking hard
    const ry = -1.3 + 0.3 * Math.sin(tl * 13);
    return {
      cam: mixV([5.15, 1.7, RZ + 2.3], [5.35, 1.68, RZ + 2.1], u), at: [7.1, 1.35, RZ + 0.6], fov: 32,
      benda: (
        <group>
          <Gang tl={tl} cor={1} papan={papan} />
          <Orang hero={R} pose="menunjuk" expr={ex('r', 'marah')} p={RP} ry={ry} tl={tl} />
        </group>
      ),
    };
  }
  if (beat === 3) {
    // Udin faces her laughing with the bucket held up over his head, then turns and walks off to the stone (-x)
    const go = u > 0.62, k = cl((u - 0.62) / 0.38);
    const pose = go ? 'berjalan' : 'mengangkat', f = Math.round(tl * 30), h = tangan('mengangkat', f, 1);
    const up: V3 = go ? [UP[0] - 1.1 * k, 0.03, UP[2] + 0.2 * k] : UP;
    const ry = go ? mix(2.5, -1.45, smooth(cl(k * 3))) : Math.atan2(RP[0] - UP[0], RP[2] - UP[2]);
    return {
      cam: mixV([RP[0] + 0.05, 2.0, RP[2] - 1.5], [RP[0], 1.98, RP[2] - 1.3], u), at: [mix(5.75, 4.75, k), 1.2, UP[2] + 0.15], fov: 50,
      benda: (
        <group>
          {/* (the washing taken in: from here it would hide him) */}
          <Gang tl={tl} cor={1} papan={papan} jemuran={false} />
          <Orang hero={R} pose="berdiri" expr="marah" p={RP} ry={KE_UDIN} tl={tl} />
          <Orang hero={U} pose={pose} expr={ex('u', 'senang')} p={up} ry={ry} tl={tl}>
            {go ? <group position={[0.3, 0.25, 0.1]}><Ember /></group>
              : <group position={[0, Math.max(h[1], 2.05), Math.min(h[2], 0.15)]} rotation={[0.2, 0, 0]}><Ember /></group>}
          </Orang>
        </group>
      ),
    };
  }
  // beat 1: arms up at the line hanging a cloth, then they drop and she turns towards Udin
  const turn = smooth(cl((u - 0.25) / 0.35));
  return {
    cam: mixV([8.0, 1.72, JEMUR_Z + 2.5], [7.95, 1.7, JEMUR_Z + 2.1], u), at: [7.15, 1.2, RP[2]], fov: 38,
    benda: (
      <group>
        <Gang tl={tl} cor={0.6} papan={papan} />
        <Orang hero={R} pose={turn < 0.4 ? 'mengangkat' : 'berdiri'} expr={turn < 0.4 ? 'biasa' : ex('r', 'marah')} p={RP} ry={mix(0.05, KE_UDIN, turn)} tl={tl} />
        <Orang hero={U} pose="memeriksa" expr="fokus" p={UP} ry={Math.PI} tl={tl} />
      </group>
    ),
  };
};
