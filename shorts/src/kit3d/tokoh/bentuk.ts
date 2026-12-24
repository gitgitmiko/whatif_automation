import * as THREE from 'three';
import {V3} from '../core';

// The surfaces the characters are made of.
// A smooth body of elliptical sections along y: [y, half width, half depth, z offset], splined between the rows.
export type Baris = [number, number, number, number?];
export const ambil = (rows: Baris[], t: number): [number, number, number, number] => {
  const f = Math.min(Math.max(t, 0), 1) * (rows.length - 1), i = Math.min(Math.floor(f), rows.length - 2), u = f - i;
  return [0, 1, 2, 3].map((k) => {
    const v = (j: number) => rows[Math.min(Math.max(j, 0), rows.length - 1)][k] ?? 0;
    const [a, b, c, d] = [v(i - 1), v(i), v(i + 1), v(i + 2)];
    const r = b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
    return k === 0 || k === 3 ? r : Math.max(r, 0.0005);
  }) as [number, number, number, number];
};
const kotakin = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
// where the front of such a body is at (x, y): eyes, mouth, badges and pockets are laid on it
export const muka = (rows: Baris[], e = 1) => (x: number, y: number) => {
  let a = 0, b = 1;
  for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (ambil(rows, m)[0] < y) a = m; else b = m; }
  const [, rx, rz, cz] = ambil(rows, a), c = Math.min(Math.abs(x / rx), 1) ** (1 / e);
  return cz + rz * Math.sqrt(1 - c * c) ** e;
};

export type P = (u: number, v: number) => V3;
// a grid over any P(u, v) with normals from its own slopes, so pieces that share an edge shade as one
export const lembar = (p: P, nu: number, nv: number, uv?: (q: V3) => [number, number]) => {
  const pos: number[] = [], nor: number[] = [], tex: number[] = [], idx: number[] = [], d = 1e-3;
  const vec = (a: V3, b: V3) => new THREE.Vector3(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, q = p(u, v), vv = Math.min(Math.max(v, 2e-3), 1 - 2e-3);
    const n = vec(p(u + d, vv), p(u - d, vv)).cross(vec(p(u, vv + d), p(u, vv - d))).normalize();
    pos.push(...q); nor.push(n.x, n.y, n.z); tex.push(...(uv ? uv(q) : [u, v] as [number, number]));
    if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); g.setIndex(idx);
  return g;
};
export const TAU = Math.PI * 2;
// the whole body, or an arc of it: a0/a1 in radians, the front is at PI/2 (a function: the arc may change with height)
export const lonjong = (rows: Baris[], o: {e?: number; a?: (y: number) => [number, number]; tebal?: number; helai?: number; nu?: number; nv?: number; uv?: (q: V3) => [number, number]} = {}) =>
  lembar((u, v) => {
    const [y, rx, rz, cz] = ambil(rows, v), [a0, a1] = o.a ? o.a(y) : [0, TAU], a = a1 - (a1 - a0) * u, e = o.e ?? 1, k = (o.tebal ?? 0) + (o.helai ? Math.sin(a * 34 + y * 30) * o.helai : 0);  // helai: strands of hair
    return [kotakin(Math.cos(a), e) * (rx + k), y, cz + kotakin(Math.sin(a), e) * (rz + k)];
  }, o.nu ?? 36, o.nv ?? 36, o.uv);
// a ribbon lying on a surface: between a lower and an upper line for s from -1 to 1
export const pita = (x: (s: number) => number, bawah: (s: number) => number, atas: (s: number) => number, z: (x: number, y: number) => number, angkat: number) =>
  lembar((u, v) => { const s = u * 2 - 1, y = bawah(s) + (atas(s) - bawah(s)) * v; return [x(s), y, z(x(s), y) + angkat]; }, 24, 4);


// A shape or a set of materials made once per key and shared by everyone who uses it: a crowd costs little more than one.
const gudang = new Map<string, unknown>();
export const sekali = <T,>(kunci: string, buat: () => T): T => { if (!gudang.has(kunci)) gudang.set(kunci, buat()); return gudang.get(kunci) as T; };
