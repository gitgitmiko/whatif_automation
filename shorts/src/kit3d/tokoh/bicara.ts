import {createContext} from 'react';
import {Hero3D} from '../person';

// Lip movement for the person who speaks a story's line: the letters give the mouth's shape (Indonesian is read as it
// is written), the loudness of the voice how far it opens. The story puts the speaker in Bicara, Warga finds itself in it.
export type Ucapan = {hero: Hero3D; mulut: [lebar: number, buka: number]};  // half width and opening of the mouth, metres
export const Bicara = createContext<Ucapan | null>(null);
export const samaOrang = (a: Hero3D, b: Hero3D) => a === b || (a.pemeran === b.pemeran && a.seragam === b.seragam && a.hijab === b.hijab && a.kulit === b.kulit);

const BENTUK: Record<string, [number, number]> = {a: [0.045, 0.05], e: [0.049, 0.031], i: [0.053, 0.019], o: [0.031, 0.043], u: [0.024, 0.025], m: [0.04, 0], b: [0.04, 0], p: [0.04, 0], f: [0.043, 0.006], v: [0.043, 0.006], w: [0.026, 0.014]};
const LAIN: [number, number] = [0.042, 0.015];  // the other consonants: teeth nearly together
const bunyi = (teks: string) => [...teks.toLowerCase().replace(/[^a-z]/g, '').replace(/ng|ny/g, 'n')].map((h) => ({b: BENTUK[h] ?? LAIN, n: 'aeiou'.includes(h) ? 1.7 : 0.7}));
// keras: the voice's loudness (0-1) at 30 frames a second from the line's start; without it (stills, samples) the words
// are spread over the line. tl, T: seconds into the line and its length
export const mulutPada = (teks: string, keras: number[] | undefined, tl: number, T: number): [number, number] => {
  const B = bunyi(teks), total = B.reduce((s, x) => s + x.n, 0);
  const k = keras?.length ? keras : Array.from({length: Math.max(Math.round(T * 30), 1)}, (_, i) => (i < T * 27 ? 0.8 : 0));
  const bersuara = k.reduce((s, v) => s + (v > 0 ? 1 : 0), 0) || 1;
  const di = (f: number): [number, number] => {
    const i = Math.min(Math.max(f, 0), k.length - 1), kini = k[i];
    let q = (k.slice(0, i + 1).reduce((s, v) => s + (v > 0 ? 1 : 0), 0) / bersuara) * total, j = 0;
    while (j + 1 < B.length && q > B[j].n) q -= B[j++].n;
    const [w, b] = B[j]?.b ?? LAIN;
    return [w, kini > 0 ? b * (0.4 + 0.6 * kini) : 0];
  };
  const f = Math.round(tl * 30), [a, b, c] = [di(f - 1), di(f), di(f + 1)];
  return [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4];
};
