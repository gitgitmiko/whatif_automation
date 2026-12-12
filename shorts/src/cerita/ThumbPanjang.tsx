import {AbsoluteFill, Img, staticFile} from 'remotion';

// The long-form thumbnail (1280x720): a frame of the video with the main character on the right, big words on the
// left (white then yellow), a small red label and a calendar sticker. Our own label words come from the script.
export type ThumbPanjangProps = {src: string; atas: string; bawah: string; label: string; hari?: number};

export const ThumbPanjang: React.FC<ThumbPanjangProps> = ({src, atas, bawah, label, hari}) => {
  const stroke = (w: number) => ({WebkitTextStroke: `${w}px #111`, paintOrder: 'stroke fill' as const});
  return (
    <AbsoluteFill style={{background: '#222', fontFamily: 'Montserrat'}}>
      <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: '62% 50%'}} />
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(0,0,0,.72) 0%, rgba(0,0,0,.45) 42%, rgba(0,0,0,0) 62%)'}} />
      <div style={{position: 'absolute', left: 56, top: 70, width: 700}}>
        <div style={{fontWeight: 900, fontSize: 112, color: '#fff', lineHeight: 1.0, textTransform: 'uppercase', ...stroke(10),
          textShadow: '0 8px 24px rgba(0,0,0,.6)'}}>{atas}</div>
        <div style={{fontWeight: 900, fontSize: 104, color: '#ffd21f', lineHeight: 1.02, marginTop: 10, textTransform: 'uppercase', ...stroke(10),
          textShadow: '0 8px 24px rgba(0,0,0,.6)'}}>{bawah}</div>
        <div style={{display: 'inline-block', marginTop: 34, background: '#d62828', color: '#fff', fontWeight: 900, fontSize: 40, padding: '10px 26px',
          borderRadius: 14, transform: 'rotate(-3deg)', boxShadow: '0 8px 0 #8b1414, 0 14px 28px rgba(0,0,0,.45)', textTransform: 'uppercase'}}>{label}</div>
      </div>
      {hari !== undefined && (
        <div style={{position: 'absolute', right: 46, top: 40, width: 200, borderRadius: 18, overflow: 'hidden', background: '#fffdf8',
          transform: 'rotate(6deg)', boxShadow: '0 14px 30px rgba(0,0,0,.45)', textAlign: 'center'}}>
          <div style={{background: '#e8a317', color: '#fff', fontWeight: 900, fontSize: 30, padding: '8px 0'}}>HARI KE-</div>
          <div style={{fontWeight: 900, fontSize: 96, color: '#1d1d1f', lineHeight: 1.1}}>{hari}</div>
        </div>
      )}
    </AbsoluteFill>
  );
};
