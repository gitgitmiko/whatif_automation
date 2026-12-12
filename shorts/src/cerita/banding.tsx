import {AbsoluteFill, interpolate, spring, useCurrentFrame} from 'remotion';
import {clamp} from '../kit3d/core';

export type Item = {ikon?: string; label: string; teks?: string; panjang: number};

// A plain comparison over the blurred world: one bar per item growing to its share (panjang 0-1) of the longest,
// the icon riding at the bar's tip, the value under it. The short one lands first, the long one keeps going.
export const Banding: React.FC<{judul?: string; item: Item[]}> = ({judul, item}) => {
  const frame = useCurrentFrame();
  const W = 880;
  return (
    <AbsoluteFill style={{alignItems: 'center', fontFamily: 'Montserrat'}}>
      <div style={{width: W, background: 'rgba(12,16,24,.82)', borderRadius: 40, padding: '48px 44px', marginTop: 160,
        opacity: interpolate(frame, [0, 6], [0, 1], clamp)}}>
        {judul && <div style={{color: '#ffd21f', fontWeight: 900, fontSize: 56, marginBottom: 36}}>{judul}</div>}
        {item.map((it, i) => {
          const grow = spring({frame: frame - 4 - i * 6, fps: 30, config: {damping: 200}, durationInFrames: i ? 40 : 14});
          const len = Math.max(it.panjang * grow, 0.02) * (W - 230);
          return (
            <div key={i} style={{marginBottom: i < item.length - 1 ? 34 : 0}}>
              <div style={{color: 'white', fontWeight: 800, fontSize: 46, marginBottom: 14}}>{it.label}</div>
              <div style={{position: 'relative', height: 64}}>
                <div style={{position: 'absolute', left: 0, top: 8, height: 48, width: len, borderRadius: 24,
                  background: i ? 'linear-gradient(90deg,#ff7a1a,#ff3b30)' : 'linear-gradient(90deg,#4caf7a,#8be0a4)'}} />
                {it.ikon && <div style={{position: 'absolute', left: len - 10, top: -22, fontSize: 84}}>{it.ikon}</div>}
              </div>
              {it.teks && <div style={{color: '#cfd8e3', fontWeight: 700, fontSize: 40, marginTop: 10,
                opacity: interpolate(grow, [0.7, 1], [0, 1], clamp)}}>{it.teks}</div>}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
