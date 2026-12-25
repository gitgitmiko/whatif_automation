import {useContext} from 'react';
import {Hero3D} from '../person';
import {V3} from '../core';
import {Bicara, samaOrang} from './bicara';
import {NamaPemeran, PEMERAN, rupaWarna} from './pemeran';
import {Tokoh, TokohProps} from './tokoh';

// A person of a story: Person's call (kit3d/person.tsx) drawn with the new cast. hero.pemeran picks who it is
// (pemeran.tsx); without it the hat and the colours decide. topi 'pet' = a brown cloth cap, 'helm' = a motorcycle helmet. helm: a motorcycle helmet, for anyone riding.
const siapaDari = (h: Hero3D): NamaPemeran => {
  if (h.pemeran && h.pemeran in PEMERAN) return h.pemeran as NamaPemeran;
  return h.topi === 'masinis' ? 'masinis' : h.hijab ? 'ibu' : h.topi === 'perawat' ? 'gadis' : 'pemuda';
};
const HELM = ['#d5dbe0', '#23262b', '#b3282d', '#2a5fa8', '#e8e4d8'];
export const helmDari = (h: Hero3D) => HELM[[...(h.seragam ?? 'x')].reduce((s, c) => s + c.charCodeAt(0), 0) % HELM.length];
export const Warga: React.FC<Omit<TokohProps, 'topi'> & {hero?: Hero3D; helm?: string; position?: V3}> = ({hero = {}, helm, ...p}) => {
  const {seragam, celana, kulit, rambut, hijab} = hero, siapa = siapaDari(hero), b = useContext(Bicara);
  return <Tokoh ucap={b && samaOrang(b.hero, hero) ? b.mulut : undefined} rupa={rupaWarna(siapa, {seragam, celana, kulit, rambut, hijab, topi: hero.peci ? 'peci' : hero.topi === 'pet' && siapa !== 'ibu' ? 'kain' : undefined,
    helm: siapa === 'ojol' ? undefined : helm ?? (hero.topi === 'helm' ? helmDari(hero) : undefined)})} {...p} />;
};
