import {V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {TF, WZ, mix, mixV, unitZ} from './gang_cor';
import {IBU, Kampung, SumiO, Tas, Wanita, exOf, hadap, narti} from './jamu_gendong_gang';
import {Penanda, diRute} from './jalan_memutar';
import {Bangku} from './warung_ibu_ibu';

// The next morning in the gang (jamu_gendong_gang's kampung), soft light. beat 1: from the gang's south mouth, the
// gang busy with women coming out of their houses with shopping bags, Bu Narti's warung on the left; 2: Bu Narti and
// the women who laughed waiting in front of the warung - not laughing, waving to Bu Sumi as she comes (over Bu Sumi's
// shoulder); 3: a high drone: the women walking in single file the long way round to the gated crossing, Bu Sumi and
// her basket at the head, the footpath over the rails empty.

export const antre_memutar_bareng = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1, N = narti(s);
  if (beat === 2) {
    // Bu Sumi coming south down the gang towards them; they wave her over
    const SZ0 = 68.2 - 0.6 * tl, S: V3 = [4.75, 0.03, SZ0];
    const grup: {h: typeof N; p: V3; pose: string}[] = [
      {h: N, p: [5.2, 0.03, WZ - 1.2], pose: 'melambai'},
      {h: IBU[0], p: [5.85, 0.03, WZ - 2.0], pose: 'melambai'},
      {h: IBU[2], p: [4.55, 0.03, WZ - 2.3], pose: 'berdiri'},
      {h: IBU[4], p: [6.25, 0.03, WZ - 0.9], pose: 'melambai'},
    ];
    return {
      cam: mixV([4.05, 1.95, SZ0 + 2.2], [4.0, 1.9, SZ0 + 1.9], u), at: [5.3, 0.75, WZ - 2.2], fov: 42,
      benda: (
        <group>
          <Kampung tl={tl} />
          <Bangku />
          <SumiO s={s} pose="berjalan" expr="senang" p={S} ry={Math.PI + 0.12} />
          {grup.map((g, i) => (
            <Wanita key={i} hero={g.h} pose={g.pose} expr={i === 0 ? exOf(s, /narti/i, 'lega') : 'lega'} p={g.p} ry={hadap(g.p, S)} tl={tl + i * 0.5} rok={i === 0 ? g.h.seragam : g.h.celana}>
              <group position={[-0.34, 0.42, 0.05]}><Tas c={['#c99a52', '#d65a7a', '#3f9a6e', '#e7a531'][i]} /></group>
            </Wanita>
          ))}
        </group>
      ),
    };
  }
  if (beat === 3) {
    // single file along the route, Bu Sumi in front; drawn a little larger than life to read from up here
    const d0 = 50 + 16 * u, n = 8;
    return {
      cam: mixV([-26, 38, -18], [-24, 40, -15], u), at: mixV([2.5, 0, 25], [2.5, 0, 23], u), fov: 56, palang: 0,
      benda: (
        <group>
          <Kampung tl={tl} />
          <Penanda p={diRute(d0).p} />
          {Array.from({length: n}, (_, i) => {
            const r = diRute(d0 - i * 1.7), h = i === 0 ? null : i === 1 ? N : IBU[(i - 2) % IBU.length];
            return (
              <group key={i} position={r.p} scale={1.5}>
                {h ? <Wanita hero={h} pose="berjalan" expr="biasa" p={[0, 0, 0]} ry={r.ry} tl={tl + i * 0.35} rok={i === 1 ? h.seragam : h.celana} />
                  : <SumiO s={s} pose="berjalan" expr={exOf(s, /sumi/i, 'senang')} p={[0, 0, 0]} ry={r.ry} />}
              </group>
            );
          })}
        </group>
      ),
    };
  }
  // beat 1: from the gang's south mouth: women stepping off their terraces with bags, heading out
  const out = [
    {h: IBU[1], z: unitZ(1) + 0.6, x0: 7.2, t0: 0.0},
    {h: IBU[3], z: unitZ(2) - 0.8, x0: 7.0, t0: 0.4},
    {h: IBU[5], z: unitZ(3) + 0.5, x0: 6.0, t0: -0.5},
    {h: IBU[0], z: unitZ(4) - 0.4, x0: 7.4, t0: 0.9},
    {h: IBU[2], z: unitZ(5) + 0.3, x0: 5.6, t0: -1.2},
    {h: IBU[4], z: unitZ(6) - 2.6, x0: 5.0, t0: -1.8},
  ];
  return {
    cam: mixV([4.5, 1.55, 32.5], [4.7, 1.6, 34.0], u), at: [5.5, 0.45, 47], fov: 44,
    benda: (
      <group>
        <Kampung tl={tl} />
        <Bangku />
        {out.map((w, i) => {
          // off the terrace westwards into the gang, then turning south down it
          const t = tl + w.t0, step = Math.min(Math.max(t, 0), 0.8);
          const x = mix(w.x0, Math.min(w.x0, 5.2), step / 0.8), z = w.z - Math.max(t - 0.8, 0) * 1.0;
          const ry = t < 0.8 ? -Math.PI / 2 - 0.6 : Math.PI + 0.15;
          const y = x > 6.5 ? TF : 0.03;
          return (
            <Wanita key={i} hero={w.h} pose="berjalan" expr="senang" p={[x, y, z]} ry={ry} tl={tl + i * 0.3} rok={w.h.celana}>
              <group position={[-0.34, 0.42, 0.05]}><Tas c={['#c99a52', '#3f9a6e', '#d65a7a'][i % 3]} /></group>
            </Wanita>
          );
        })}
      </group>
    ),
  };
};
