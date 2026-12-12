import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {clamp} from '../kit3d/core';

// Flat explainer boards on a plain wall (the long-form recipe): a calendar page "HARI KE-n" between chapters, a card
// with a coloured title, 1-3 short points and an optional conclusion, and one big number with its label. They fill
// the frame (no 3D behind them), sized from the frame width so they work in 16:9 and 9:16.
const SANS = 'Montserrat';
const Dinding: React.FC<{children: React.ReactNode}> = ({children}) => (
  <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 40%, #f3ead8 0%, #e3d4b8 70%, #cdbb98 100%)', alignItems: 'center',
    justifyContent: 'center', fontFamily: SANS}}>{children}</AbsoluteFill>
);
const masuk = (frame: number) => spring({frame, fps: 30, config: {damping: 14, stiffness: 140}});

export const Kalender: React.FC<{hari: number; sub?: string}> = ({hari, sub}) => {
  const frame = useCurrentFrame(), {width} = useVideoConfig(), k = width / 1080, p = masuk(frame);
  return (
    <Dinding>
      <div style={{width: 520 * k, borderRadius: 28 * k, overflow: 'hidden', background: '#fffdf8', boxShadow: `0 ${22 * k}px ${60 * k}px rgba(60,40,10,.35)`,
        transform: `translateY(${(1 - p) * 120 * k}px) rotate(${(1 - p) * -6}deg)`, opacity: Math.min(p * 2, 1), marginTop: -120 * k}}>
        <div style={{background: '#e8a317', color: 'white', fontWeight: 900, fontSize: 64 * k, padding: `${22 * k}px 0`, textAlign: 'center', letterSpacing: 2}}>HARI KE-</div>
        <div style={{fontWeight: 900, fontSize: 260 * k, color: '#1d1d1f', textAlign: 'center', lineHeight: 1.15}}>{hari}</div>
        {sub && <div style={{fontWeight: 700, fontSize: 34 * k, color: '#6b6457', textAlign: 'center', paddingBottom: 28 * k, textTransform: 'uppercase'}}>{sub}</div>}
      </div>
    </Dinding>
  );
};

export const Kartu: React.FC<{judul: string; poin: string[]; kesimpulan?: string}> = ({judul, poin, kesimpulan}) => {
  const {width, height} = useVideoConfig(), lebar = width > height;
  const frame = useCurrentFrame(), k = Math.min(width / 1080, height / 1080) * (lebar ? 1.35 : 1), p = masuk(frame);
  return (
    <Dinding>
      <div style={{width: (lebar ? 1300 / 1.35 : 900) * k, background: '#fffdf8', borderRadius: 24 * k, padding: `${40 * k}px ${48 * k}px`,
        boxShadow: `0 ${20 * k}px ${60 * k}px rgba(60,40,10,.3)`, transform: `scale(${0.92 + 0.08 * p})`, opacity: Math.min(p * 2, 1), marginTop: lebar ? -80 * k : -260 * k}}>
        <div style={{display: 'inline-block', background: '#c0392b', color: 'white', fontWeight: 900, fontSize: 52 * k, padding: `${10 * k}px ${28 * k}px`,
          borderRadius: 14 * k, textTransform: 'uppercase'}}>{judul}</div>
        <div style={{display: 'flex', flexDirection: lebar ? 'row' : 'column', gap: 28 * k, marginTop: 34 * k}}>
          {poin.map((x, i) => {
            const show = interpolate(frame, [8 + i * 10, 16 + i * 10], [0, 1], clamp);
            return (
              <div key={i} style={{flex: 1, opacity: show, transform: `translateY(${(1 - show) * 24 * k}px)`, background: '#f6efe1', borderRadius: 18 * k,
                padding: `${24 * k}px ${26 * k}px`, border: `${4 * k}px solid #e8a317`}}>
                <div style={{fontWeight: 900, fontSize: 40 * k, color: '#e8a317'}}>{i + 1}</div>
                <div style={{fontWeight: 800, fontSize: 44 * k, color: '#1d1d1f', lineHeight: 1.2}}>{x}</div>
              </div>
            );
          })}
        </div>
        {kesimpulan && (
          <div style={{marginTop: 32 * k, fontWeight: 900, fontSize: 50 * k, color: '#1f6f8b', opacity: interpolate(frame, [12 + poin.length * 10, 22 + poin.length * 10], [0, 1], clamp)}}>
            {kesimpulan}</div>
        )}
      </div>
    </Dinding>
  );
};

export const Angka: React.FC<{nilai: string; label: string; naik?: boolean}> = ({nilai, label, naik}) => {
  const frame = useCurrentFrame(), {width, height} = useVideoConfig(), k = Math.min(width / 1080, height / 1080), p = masuk(frame);
  const warna = naik === undefined ? '#1d1d1f' : naik ? '#c0392b' : '#1e8e4f';
  return (
    <Dinding>
      <div style={{textAlign: 'center', transform: `scale(${0.8 + 0.2 * p})`, opacity: Math.min(p * 2, 1), marginTop: -160 * k}}>
        <div style={{display: 'inline-block', background: '#1d1d1f', color: '#7dff9a', fontFamily: 'monospace', fontWeight: 700, fontSize: 210 * k,
          padding: `${18 * k}px ${54 * k}px`, borderRadius: 26 * k, boxShadow: `0 ${18 * k}px ${50 * k}px rgba(0,0,0,.35)`}}>
          <span style={{color: naik === undefined ? '#7dff9a' : warna === '#c0392b' ? '#ff8a7a' : '#7dff9a'}}>{nilai}</span>
        </div>
        <div style={{marginTop: 26 * k, fontWeight: 900, fontSize: 58 * k, color: warna, textTransform: 'uppercase'}}>
          {naik === undefined ? '' : naik ? '▲ ' : '▼ '}{label}</div>
      </div>
    </Dinding>
  );
};
