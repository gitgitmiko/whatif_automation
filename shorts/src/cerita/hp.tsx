import {AbsoluteFill, interpolate, spring, useCurrentFrame} from 'remotion';
import {clamp} from '../kit3d/core';

export type Pesan = {nama: string; teks: string};
const SANS = 'Montserrat';
const WARNA = ['#e85d3a', '#2f7de1', '#2aa36b', '#c23fb3', '#d1a21a', '#6a4fd8'];

// A phone held up in front of the (blurred) world: "video" = a viral clip with hearts and a view count, comments
// below; "grup" = a passenger group chat, one message highlighted yellow (sorot). Slides up on the line's first frame.
export const Hp: React.FC<{mode: string; judul?: string; angka?: string; pesan: Pesan[]; sorot?: number}> = ({mode, judul = '', angka = '', pesan, sorot}) => {
  const frame = useCurrentFrame();
  const p = spring({frame, fps: 30, config: {damping: 14, stiffness: 120}});
  const W = 640, H = 1160;
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', transform: `translateY(${(1 - p) * 900}px) rotate(${(1 - p) * 6 - 1.5}deg)`}}>
      <div style={{width: W, height: H, borderRadius: 70, background: '#0d0f14', padding: 22, boxSizing: 'border-box',
        boxShadow: '0 40px 90px rgba(0,0,0,.6)', marginTop: -120}}>
        <div style={{width: '100%', height: '100%', borderRadius: 52, overflow: 'hidden', background: mode === 'video' ? '#000' : '#e9e3d8',
          display: 'flex', flexDirection: 'column', fontFamily: SANS}}>
          <div style={{background: '#1f3f6b', color: 'white', fontWeight: 800, fontSize: 34, padding: '34px 30px 20px'}}>
            {mode === 'grup' ? `👥 ${judul}` : judul}</div>
          {mode === 'video' ? <Video frame={frame} angka={angka} pesan={pesan} /> : (
            <div style={{padding: 22, display: 'flex', flexDirection: 'column', gap: 18}}>
              {pesan.map((m, i) => {
                const show = interpolate(frame, [6 + i * 7, 12 + i * 7], [0, 1], clamp);
                const hi = sorot === i;
                return (
                  <div key={i} style={{opacity: show, transform: `translateY(${(1 - show) * 30}px) scale(${hi ? 1.06 : 1})`,
                    transformOrigin: 'left center', alignSelf: 'flex-start', maxWidth: '88%', background: hi ? '#fff6c2' : 'white',
                    border: hi ? '5px solid #ffd21f' : '5px solid transparent', borderRadius: 26, padding: '14px 22px',
                    boxShadow: '0 3px 8px rgba(0,0,0,.12)'}}>
                    <div style={{fontWeight: 800, fontSize: 26, color: WARNA[i % WARNA.length]}}>{m.nama}</div>
                    <div style={{fontWeight: 600, fontSize: 34, color: '#16181d', lineHeight: 1.25}}>{m.teks}</div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Video: React.FC<{frame: number; angka: string; pesan: Pesan[]}> = ({frame, angka, pesan}) => (
  <div style={{flex: 1, display: 'flex', flexDirection: 'column'}}>
    {/* the clip: a train gliding into a platform over green fields */}
    <div style={{position: 'relative', height: 560, background: 'linear-gradient(#7cc4f5 0%, #bfe4fb 55%, #4fa84a 56%, #3d8f3a 100%)', overflow: 'hidden'}}>
      <div style={{position: 'absolute', top: 330, left: 0, right: 0, height: 16, background: '#5b5b5b'}} />
      <div style={{position: 'absolute', top: 262, left: interpolate(frame, [0, 60], [-420, 90], clamp), width: 420, height: 74,
        borderRadius: '40px 10px 10px 10px', background: 'linear-gradient(#f4f4f4, #d9dde3)', borderBottom: '14px solid #1f3f6b'}} />
      {Array.from({length: 7}, (_, i) => {
        const f = frame - i * 6;
        return f > 0 && <div key={i} style={{position: 'absolute', right: 40 + (i % 3) * 22, top: 470 - f * 5, fontSize: 54,
          opacity: interpolate(f, [0, 40], [1, 0], clamp)}}>❤️</div>;
      })}
      <div style={{position: 'absolute', right: 26, bottom: 18, color: 'white', fontWeight: 800, fontSize: 40,
        textShadow: '0 2px 6px rgba(0,0,0,.6)'}}>▶ {angka}</div>
    </div>
    <div style={{padding: 24, display: 'flex', flexDirection: 'column', gap: 14}}>
      {pesan.map((m, i) => (
        <div key={i} style={{color: 'white', fontWeight: 600, fontSize: 32, opacity: interpolate(frame, [10 + i * 8, 16 + i * 8], [0, 1], clamp)}}>
          <span style={{color: '#9fb4d0', fontWeight: 800}}>{m.nama || `@penumpang${i + 1}`} </span>{m.teks}</div>
      ))}
    </div>
  </div>
);
