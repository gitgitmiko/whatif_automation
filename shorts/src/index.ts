import './font';
import {registerRoot} from 'remotion';
import {Root} from './Root';

// Every painted texture (liveries, clothes, shelves) comes from a 2D canvas, which Chrome would keep on the graphics card
// a second time beside the texture itself. Kept in main memory instead: about 0.8 GB less there for each render tab.
const asli = HTMLCanvasElement.prototype.getContext as (jenis: string, o?: object) => unknown;
HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, jenis: string, o?: object) {
  return asli.call(this, jenis, jenis === '2d' ? {willReadFrequently: true, ...o} : o);
} as typeof HTMLCanvasElement.prototype.getContext;

registerRoot(Root);
