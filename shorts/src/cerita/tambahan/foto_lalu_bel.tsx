import {Box, V3} from '../../kit3d/core';
import {ShotIn, ShotOut} from '../shots';
import {DT, HARJO_P,KeretaTikungan, P_REL, PALANG_P, Panggung, Q, RY_BIDIK, Sosok, W, XS, dariLokal, harjo, kepalaP, lampuDepan, mix, pose, raih, sm, tanganP} from './tikungan_rel_kampung';

// Pak Harjo photographs the bend, then the crossing at the road's end comes alive (tikungan_rel_kampung's stage).
// beat 1: over his right shoulder, the phone up in both hands, its screen framing the tilted bend, the shutter
// pressed (a white flash); 2: low beside the crossing's post: the two red lamps blinking in turn, the arm coming down;
// 3: from the roadside down the straight before the bend: the train's headlight appears and swells.

// the phone's camera screen, seen from behind: a bezel round a see-through view with the thirds grid, the shutter
// button and its flash; rekam = the red recording dot and time instead
export const LayarKamera: React.FC<{tekan?: number; rekam?: number}> = ({tekan = 0, rekam}) => {
  const W_ = 0.074, H_ = 0.156, flash = rekam === undefined ? Math.max(1 - Math.abs(tekan - 0.15) / 0.15, 0) : 0;
  return (
    <group>
      {[[0, H_ / 2, W_ + 0.008, 0.008], [0, -H_ / 2, W_ + 0.008, 0.008]].map(([x, y, w, h], i) => <Box key={i} p={[x, y, 0]} s={[w, h, 0.009]} c="#16181b" m={0.4} r={0.3} />)}
      {[W_ / 2, -W_ / 2].map((x) => <Box key={x} p={[x, 0, 0]} s={[0.008, H_ + 0.008, 0.009]} c="#16181b" m={0.4} r={0.3} />)}
      <mesh><planeGeometry args={[W_, H_]} /><meshBasicMaterial color={flash > 0 ? '#ffffff' : '#bfe0ff'} transparent opacity={0.22 + 0.7 * flash} side={2} depthWrite={false} /></mesh>
      {[-1, 1].map((k) => <Box key={`v${k}`} p={[(k * W_) / 6, 0, -0.001]} s={[0.0008, H_ * 0.8, 0.0005]} c="#ffffff" e="#ffffff" ei={0.6} shadow={false} />)}
      {[-1, 1].map((k) => <Box key={`h${k}`} p={[0, (k * H_) / 6, -0.001]} s={[W_ * 0.9, 0.0008, 0.0005]} c="#ffffff" e="#ffffff" ei={0.6} shadow={false} />)}
      {rekam === undefined ? (
        <group position={[0, -H_ / 2 + 0.017, -0.002]} scale={1 - 0.25 * Math.max(1 - Math.abs(tekan - 0.08) / 0.08, 0)}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.009, 0.009, 0.001, 20]} /><meshBasicMaterial color="#ffffff" /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.0006]}><torusGeometry args={[0.011, 0.0012, 6, 24]} /><meshBasicMaterial color="#ffffff" /></mesh>
        </group>
      ) : (
        <group position={[-W_ / 2 + 0.012, H_ / 2 - 0.012, -0.002]}>
          <mesh><circleGeometry args={[0.0045, 16]} /><meshBasicMaterial color="#ff2a2a" side={2} transparent opacity={Math.floor(rekam * 2) % 2 ? 0.35 : 1} /></mesh>
          <Box p={[0.016, 0, 0]} s={[0.02, 0.006, 0.0005]} c="#ffffff" e="#ffffff" ei={0.5} shadow={false} />
        </group>
      )}
    </group>
  );
};

// both hands holding the phone up before his eyes, out to his right so the lens over his shoulder sees past it
export const pegangHp = (tl: number, x = -0.3, y = 1.46, z = 0.4): {p: ReturnType<typeof pose>; mid: V3} => {
  let p = pose('berdiri', tl, {sh: [[-1.2, 0.05], [-1.2, 0.05]]});
  p = raih(p, -1, [x, y - 0.05, z]);
  p = raih(p, 1, [x + 0.06, y - 0.07, z - 0.02]);
  // the phone sits in the right palm as it ended up (its lower edge in the hand); the left hand cups beside it
  const b = tanganP(p, -1);
  return {p, mid: [b[0], b[1] + 0.07, b[2] + 0.03]};
};

export const foto_lalu_bel = (s: ShotIn): ShotOut => {
  const u = s.u, tl = s.tl, beat = s.opsi.beat ?? 1;
  if (beat === 2) {
    // low beside the post: the lamps blink in turn, the arm starts down
    const turun = sm((u - 0.25) / 0.75) * 0.75;
    const c: V3 = [PALANG_P[0] - 2.1 + 0.3 * u, 0.55, PALANG_P[2] + 1.5 - 0.2 * u];
    return {
      cam: W(c), at: W([PALANG_P[0] - 0.1, 1.75, PALANG_P[2] - 0.4]), fov: 50,
      benda: <Panggung tl={tl + 0.2} turun={0.02 + turun} />,
    };
  }
  if (beat === 3) {
    // down the straight from the road's edge: the gate already down, the headlight coming on fast
    const f = -160 + 25 * tl, lamp = lampuDepan(f);
    const L = W(lamp);
    return {
      cam: W(Q(-6 - 0.6 * u, 5.2, 1.7)), at: W(Q(-120, 0.6, -5.5)), fov: 22, lampu: L,
      benda: (
        <Panggung tl={tl} turun={1}>
          <KeretaTikungan front={f} frame={Math.round(tl * 30)} lit />
          <mesh position={lamp}><sphereGeometry args={[0.9 + 0.4 * u, 16, 12]} /><meshBasicMaterial color="#fff3c4" transparent opacity={0.55} depthWrite={false} toneMapped={false} /></mesh>        </Panggung>
      ),
    };
  }
  // beat 1: over his right shoulder, the phone framing the bend; the shutter at u ~ 0.6
  const {p, mid} = pegangHp(tl, -0.32, 1.57, 0.4);
  const ke = (l: V3) => W(dariLokal(HARJO_P, RY_BIDIK, l));
  // the lens on the line from the bend's middle through the phone's screen, so the screen frames the bend
  const Pl: V3 = [0, P_REL[1], DT], dd = [Pl[0] - mid[0], Pl[1] - mid[1], Pl[2] - mid[2]], dn = Math.hypot(dd[0], dd[1], dd[2]);
  const back = mix(0.72, 0.62, u), c: V3 = [mid[0] - (dd[0] / dn) * back, mid[1] - (dd[1] / dn) * back, mid[2] - (dd[2] / dn) * back];
  return {
    cam: ke(c), at: W(P_REL), fov: 34,
    benda: (
      <Panggung tl={tl}>
        <Sosok hero={harjo(s)} p={p} expr="fokus" at={HARJO_P} ry={RY_BIDIK} tl={tl}>
          <group position={mid} rotation={[0.03, Math.PI, 0]}>
            <LayarKamera tekan={u - 0.55} />
            {/* the right thumb coming onto the shutter button and pressing it */}
            <group position={[0.012 + 0.014 * (1 - sm((u - 0.35) / 0.2)), -0.061 + 0.02 * (1 - sm((u - 0.35) / 0.2)), -0.012 + 0.006 * Math.max(1 - Math.abs(u - 0.63) / 0.08, 0)]} rotation={[0, 0, 0.5]}>
              <mesh><capsuleGeometry args={[0.009, 0.03, 4, 10]} /><meshStandardMaterial color="#b07a55" roughness={0.7} /></mesh>
            </group>
            {/* the fingers wrapped round its sides */}
            {[-1, 1].map((k) => <Box key={k} p={[k * 0.041, -0.03, 0.006]} s={[0.014, 0.06, 0.02]} c="#b07a55" r={0.7} />)}
          </group>
        </Sosok>
      </Panggung>
    ),
  };
};
export const P_LIHAT = P_REL;
export const XS_ = XS;
