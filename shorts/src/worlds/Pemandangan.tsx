import {AbsoluteFill} from 'remotion';
import type {PropSpec} from '../kit3d/props';
import {Opsi, WorldShot} from './index';

// One shot of a 3D world with nothing on top (no title, captions or vignette text): channel art, thumbnails.
export type PemandanganProps = {world: string; shot: string; latar?: string; opsi?: Opsi; props?: PropSpec[]};

export const Pemandangan: React.FC<PemandanganProps> = ({world, shot, latar, opsi, props}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <WorldShot world={world} shot={shot} frames={240} lead={0} night={false} latar={latar} opsi={opsi} props={props} />
  </AbsoluteFill>
);
