import {AbsoluteFill, Img, staticFile} from 'remotion';

// The thumbnail of a mechanism Short: the hook's frame with 2-4 words in big type (mekanisme.thumbnail renders it).
export const Thumb: React.FC<{src: string; text: string}> = ({src, text}) => {
  const words = text.toUpperCase().split(/\s+/).filter(Boolean), half = Math.ceil(words.length / 2);
  const lines = words.length > 2 ? [words.slice(0, half).join(' '), words.slice(half).join(' ')] : [words.join(' ')];
  return (
    <AbsoluteFill>
      {src && <Img src={staticFile(src)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />}
      <AbsoluteFill style={{top: 230, alignItems: 'center', justifyContent: 'flex-start'}}>
        {lines.map((l, i) => (
          <div key={i} style={{fontFamily: 'Anton', fontSize: 150, lineHeight: 1.12, color: i ? '#FFD400' : 'white', textAlign: 'center',
            padding: '0 50px', WebkitTextStroke: '14px #000', paintOrder: 'stroke fill', textShadow: '0 10px 0 rgba(0,0,0,.5)'}}>{l}</div>
        ))}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
