import {useMemo} from 'react';
import * as THREE from 'three';
import {rand} from '../kit3d/core';

// An Indonesian pavement along both sides of a road: a black-and-white kerb, concrete paving blocks and the yellow
// guiding strip for the blind. The road is a polyline [x, z]; corners are mitred.
export const TINGGI = 0.13, LEBAR = 3.4;  // metres
export type Bentuk = {titik: [number, number][]; tepi: number;  // the road's centre line; half the road's width
  lebar?: number; tinggi?: (x: number, z: number) => number; putus?: (x: number, z: number) => boolean};  // height at a place; where there is none

const kanvas = (w: number, h: number, f: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
};
// across: u 0 (road side) - 1; along: v, one tile = 2 m
const paving = () => kanvas(512, 320, (g) => {
  g.fillStyle = '#8d8a84'; g.fillRect(0, 0, 512, 320);
  for (let y = 0; y < 10; y++) for (let x = -1; x < 16; x++) {
    const v = rand(((x + 16) % 16) * 7 + y * 31), merah = ((x + 16) % 16) % 8 === 7 || ((x + 16) % 16) === 0;
    g.fillStyle = merah ? `rgb(${168 + v * 22},${98 + v * 16},${80 + v * 14})` : `rgb(${176 + v * 26},${172 + v * 26},${164 + v * 24})`;
    g.fillRect(x * 32 + (y % 2) * 16 + 1.5, y * 32 + 1.5, 29, 29);
  }
  // the guiding strip: bars along the way to walk
  g.fillStyle = '#e3b21c'; g.fillRect(226, 0, 60, 320);
  for (let y = 0; y < 5; y++) for (let k = 0; k < 4; k++) { g.fillStyle = '#c99710'; g.fillRect(232 + k * 13.5, y * 64 + 5, 8, 54); }
  g.fillStyle = 'rgba(0,0,0,0.2)'; for (let y = 0; y <= 5; y++) g.fillRect(226, y * 64 - 1, 60, 2);
});
const belang = () => kanvas(64, 16, (g) => { g.fillStyle = '#efeeea'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#1f2022'; g.fillRect(0, 0, 32, 16); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(31, 0, 1.5, 16); g.fillRect(63, 0, 1, 16); });
let bahan: {paving: THREE.Material; belang: THREE.Material; beton: THREE.Material} | undefined;
const buatBahan = () => bahan ??= {paving: new THREE.MeshStandardMaterial({map: paving(), roughness: 0.95, side: THREE.DoubleSide}), belang: new THREE.MeshStandardMaterial({map: belang(), roughness: 0.8, side: THREE.DoubleSide}), beton: new THREE.MeshStandardMaterial({color: '#a29e96', roughness: 1, side: THREE.DoubleSide})};

// strips between two lines beside the road, each line a distance from its centre and a height (0 = the road, 1 = the top)
type Garis = {d: number; h: 0 | 1};
const LANGKAH = 2;
const strip = (b: Bentuk, sisi: 1 | -1, garis: [Garis, Garis][], uvU: boolean) => {
  const {titik, tinggi = () => TINGGI, putus} = b, P: {x: number; z: number; nx: number; nz: number; s: number}[] = [];
  const arah = titik.slice(1).map((q, i) => { const p = titik[i], L = Math.hypot(q[0] - p[0], q[1] - p[1]); return {dx: (q[0] - p[0]) / L, dz: (q[1] - p[1]) / L, L}; });
  let jarak = 0;
  arah.forEach((a, i) => {
    const n = Math.max(Math.ceil(a.L / LANGKAH), 1);
    for (let k = i ? 1 : 0; k <= n; k++) {
      let nx = -a.dz * sisi, nz = a.dx * sisi;
      if (k === n && arah[i + 1]) { // the corner: along the bisector, longer by the angle
        const c = arah[i + 1], mx = nx - c.dz * sisi, mz = nz + c.dx * sisi, l = 2 / (mx * mx + mz * mz); nx = mx * l; nz = mz * l;
      }
      P.push({x: titik[i][0] + (a.dx * a.L * k) / n, z: titik[i][1] + (a.dz * a.L * k) / n, nx, nz, s: jarak + (a.L * k) / n});
    }
    jarak += a.L;
  });
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (const [A, B] of garis) for (let i = 0; i + 1 < P.length; i++) {
    const p = P[i], q = P[i + 1], tengah = (A.d + B.d) / 2, cx = (p.x + q.x) / 2 + ((p.nx + q.nx) / 2) * tengah, cz = (p.z + q.z) / 2 + ((p.nz + q.nz) / 2) * tengah;
    if (putus?.(cx, cz)) continue;
    const at = (o: typeof p, g: Garis) => { const x = o.x + o.nx * g.d, z = o.z + o.nz * g.d; return [x, g.h ? 0.045 + tinggi(x, z) : 0.03, z]; }, m = pos.length / 3;
    pos.push(...at(p, A), ...at(p, B), ...at(q, B), ...at(q, A));
    uv.push(...(uvU ? [0, p.s / 2, 1, p.s / 2, 1, q.s / 2, 0, q.s / 2] : [p.s / 2, 0, p.s / 2, 1, q.s / 2, 1, q.s / 2, 0]));
    idx.push(...(sisi > 0 ? [m, m + 2, m + 1, m, m + 3, m + 2] : [m, m + 1, m + 2, m, m + 2, m + 3]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
// jalan must stay the same object between frames (a module constant)
export const Trotoar: React.FC<{jalan: Bentuk}> = ({jalan}) => {
  const m = buatBahan(), sisi = useMemo(() => ([1, -1] as const).map((s) => {
    const t = jalan.tepi, w = jalan.lebar ?? LEBAR, k = 0.2;
    return {kanstin: strip(jalan, s, [[{d: t, h: 0}, {d: t, h: 1}], [{d: t, h: 1}, {d: t + k, h: 1}]], false), lantai: strip(jalan, s, [[{d: t + k, h: 1}, {d: t + w, h: 1}]], true), luar: strip(jalan, s, [[{d: t + w, h: 1}, {d: t + w, h: 0}]], false)};
  }), [jalan]);
  return <>{sisi.map((g, i) => <group key={i}><mesh geometry={g.kanstin} material={m.belang} receiveShadow castShadow /><mesh geometry={g.lantai} material={m.paving} receiveShadow /><mesh geometry={g.luar} material={m.beton} /></group>)}</>;
};
