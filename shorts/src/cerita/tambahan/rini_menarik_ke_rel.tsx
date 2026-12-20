import {Box, V3, smooth} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {cl, mix, mixV, tangan} from './gang_cor';
import {FZ, JALUR2, Kampung, SumiO, Tas, Wanita, exOf, rini, sumi, toW} from './jamu_gendong_gang';
import {tinggiSetapak} from './jalan_setapak_rel';

// The end of the footpath at the rails (jamu_gendong_gang's kampung), a clear morning, the double line running dead
// straight south past the official crossing into a thin haze. A train is coming north on track 2, still very far.
// beat 1: Rini hurrying up the gang to Bu Sumi with a glance at her watch (tracking beside her); 2: close on their
// hands as Rini tugs her towards the planks and Bu Sumi leans back; 3: through Rini's eyes, down the rails: one small
// light at the far end, like a star; 4: a long lens low by the line: the far train shimmering in the hot air,
// seeming to crawl.

export const SP: V3 = [3.75, 0.036, FZ + 0.1];   // where Bu Sumi stands, at the footpath's end
// the far train on track 2 at time tl into a line, given where its front was at the line's start
export const kereta2 = (f0: number, tl: number, v = 19) => f0 + v * tl;
export const lampu2 = (f: number): V3 => [JALUR2, 2.45, f];
// a headlight seen from very far: a soft glow and four rays, sized for distance d
export const Bintang: React.FC<{p: V3; d: number; k?: number; tl: number}> = ({p, d, k = 1, tl}) => {
  const r = d * 0.0045 * k, tw = 1 + 0.12 * Math.sin(tl * 11);
  const m = (o: number) => <meshBasicMaterial color="#fff4cf" transparent opacity={o} toneMapped={false} fog={false} depthWrite={false} blending={2} />;
  return (
    <group position={p}>
      <mesh scale={r * 2.4 * tw}><sphereGeometry args={[1, 14, 10]} />{m(0.22)}</mesh>
      <mesh scale={r * 1.1}><sphereGeometry args={[1, 14, 10]} />{m(0.9)}</mesh>
      {[0, Math.PI / 2, Math.PI / 4, -Math.PI / 4].map((a, i) => (
        <mesh key={a} rotation={[0, 0, a]}><boxGeometry args={[r * (i < 2 ? 9 : 5) * tw, r * 0.22, r * 0.1]} />{m(i < 2 ? 0.7 : 0.4)}</mesh>
      ))}
    </group>
  );
};
// bands of hot air over the line: faint shimmering sheets between the camera and the train
export const Fatamorgana: React.FC<{tl: number; z1: number; z2: number; x?: number}> = ({tl, z1, z2, x = JALUR2 / 2}) => (
  <group>
    {Array.from({length: 9}, (_, i) => {
      const z = z1 + (z2 - z1) * (i / 8);
      return (
        <mesh key={i} position={[x, 0.9 + 0.35 * Math.sin(tl * 6 + i * 1.7), z]}>
          <planeGeometry args={[14, 0.6 + 0.2 * Math.sin(tl * 4 + i)]} />
          <meshBasicMaterial color="#f6efe0" transparent opacity={0.07 + 0.04 * Math.sin(tl * 9 + i * 2.3)} depthWrite={false} fog={false} />
        </mesh>
      );
    })}
  </group>
);
// Rini's watch on her left wrist and the shopping bag in her right hand, for a pose (children of her Orang)
export const JamTangan: React.FC<{pose: string; f: number}> = ({pose, f}) => {
  const h = tangan(pose, f, 1);
  return <Box p={[h[0], h[1] + 0.08, h[2] - 0.03]} s={[0.1, 0.06, 0.1]} c="#e8e8e8" m={0.6} r={0.3} />;
};

export const rini_menarik_ke_rel = (s: ShotIn): ShotOut => {
  const o = s.opsi, u = s.u, tl = s.tl, beat = o.beat ?? 1, R = rini(s), f = Math.round(tl * 30);
  const ex = exOf(s, /rini/i, 'fokus');
  if (beat === 2) {
    // face to face, both hands joined: Rini (facing +x) leaning back hauling, Bu Sumi (facing -x) leaning back resisting
    const sway = 0.12 * Math.sin(tl * 5.5), Rx = 2.55 + sway, ry = Math.PI / 2;
    const tr = tangan('menarik', 0, -1), ts = tangan('memegang', f, 1);
    const Sx = Rx + tr[2] + ts[2] + 0.04;
    const RP: V3 = [Rx, tinggiSetapak(Rx), FZ], SPx: V3 = [Sx, 0.036, FZ];
    const grip = [toW(RP, ry, tr), toW(RP, ry, tangan('menarik', 0, 1))];
    return {
      // over Rini's shoulder: the joined hands in the middle, Bu Sumi's face above them, leaning back
      cam: mixV([Rx - 0.55, 1.1, FZ - 1.85], [Rx - 0.4, 1.1, FZ - 1.65], u), at: [(Rx + 2 * Sx) / 3, 1.17, FZ + 0.1], fov: 46, palang: 1,
      benda: (
        <group>
          <Kampung tl={tl} />
          <Wanita hero={R} pose="menarik" expr={exOf(s, /rini/i, 'senang')} p={RP} ry={ry} tl={tl} />
          <SumiO s={s} pose="memegang" expr="takut" p={SPx} ry={-Math.PI / 2} />
          {/* the joined hands */}
          {grip.map((g, i) => (
            <mesh key={i} position={[g[0] + 0.05, g[1], g[2]]} scale={[1.3, 0.9, 1]}><sphereGeometry args={[0.075, 10, 8]} /><meshStandardMaterial color={sumi(s).kulit ?? '#b07a50'} roughness={0.7} /></mesh>
          ))}
        </group>
      ),
    };
  }
  if (beat === 3) {
    // her eyes: from the end of the path down the straight double line, the gates far off, one tiny light beyond
    // (not further than ~-560: beyond that track 2 runs into the foot of the southern mountain)
    const fr = kereta2(-520, tl, 19), L = lampu2(fr), cam: V3 = [2.0 - 0.15 * u, 1.62 + 0.02 * Math.sin(tl * 2), FZ - 0.4 - 0.4 * u];
    return {
      // (aimed low, so the far end of the line sits high in the frame, clear of the captions)
      cam, at: [JALUR2 + 0.8, -60, fr + 40], fov: 30, palang: 1, kereta: [{jalur: 2, front: fr}], lampu: L,
      benda: (
        <group>
          <Kampung tl={tl} />
          <Bintang p={L} d={Math.hypot(L[0] - cam[0], L[2] - cam[2])} tl={tl} k={2.4} />
        </group>
      ),
    };
  }
  if (beat === 4) {
    // the long lens, low beside track 2: the train far off, wobbling in the heat, barely growing
    const fr = kereta2(-420, tl, 19), cam: V3 = [JALUR2 + 2.0, 1.5, FZ - 6 - 0.6 * u];
    return {
      cam, at: [JALUR2 + 0.15 * Math.sin(tl * 7), -7.5 + 0.22 * Math.sin(tl * 11) + 0.12 * Math.sin(tl * 17), fr + 10], fov: 5.5, palang: 1,
      kereta: [{jalur: 2, front: fr}], lampu: lampu2(fr),
      benda: (
        <group>
          <Kampung tl={tl} />
          <Fatamorgana tl={tl} z1={fr + 60} z2={fr + 260} />
          <Bintang p={lampu2(fr)} d={Math.abs(fr - cam[2])} tl={tl} k={0.16} />
        </group>
      ),
    };
  }
  // beat 1: hurrying north up the gang to Bu Sumi; slowing at the end and lifting her wrist to the watch
  const k = smooth(cl(u / 0.8)), z = mix(FZ - 6.5, FZ - 0.9, k), x = mix(4.9, 4.35, k);
  const pose = u < 0.62 ? 'berjalan' : 'menghitung';
  const P: V3 = [x, 0.036, z];
  return {
    cam: [7.9, 1.45, z + 0.35], at: [x - 0.2, 0.9, z + 0.15], fov: 46, palang: 1,
    benda: (
      <group>
        <Kampung tl={tl} />
        <Wanita hero={R} pose={pose} expr={ex} p={P} ry={u < 0.62 ? 0 : -0.5} tl={tl * 1.4}>
          <JamTangan pose={pose} f={Math.round(tl * 1.4 * 30)} />
          <group position={[-0.34, 0.42, 0.05]}><Tas /></group>
        </Wanita>
        <SumiO s={s} pose="berdiri" expr="biasa" p={SP} ry={Math.PI + 0.4} />
      </group>
    ),
  };
};
