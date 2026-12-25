// Joins pieces into one geometry in which equal points are stored once. Built-in graphics then work out a fifth of the points per frame.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function weld(g) {
  if (g.index) return g;
  const names = Object.keys(g.attributes), list = names.map((k) => g.attributes[k]), n = list[0].count, S = list.reduce((a, b) => a + b.itemSize, 0), all = new Float32Array(n * S), D = new Uint32Array(all.buffer);
  let o = 0; for (const a of list) { const s = a.itemSize, A = a.array; for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) all[i * S + o + k] = A[i * s + k]; o += s; }
  let size = 1; while (size < n * 2) size *= 2; const slots = new Int32Array(size).fill(-1), index = new Uint32Array(n), first = new Uint32Array(n); let m = 0;
  for (let i = 0; i < n; i++) {
    const p = i * S; let h = 7; for (let k = 0; k < S; k++) { h = Math.imul(h ^ D[p + k], 0x9E3779B1); h ^= h >>> 15; } let q = h & (size - 1), j;
    while ((j = slots[q]) >= 0) { const r = first[j] * S; let k = 0; while (k < S && D[r + k] === D[p + k]) k++; if (k === S) break; q = (q + 1) & (size - 1); }
    if (j < 0) { slots[q] = j = m; first[m++] = i; } index[i] = j;
  }
  const out = new THREE.BufferGeometry(); list.forEach((a, t) => { const s = a.itemSize, B = new a.array.constructor(m * s); for (let i = 0; i < m; i++) for (let k = 0; k < s; k++) B[i * s + k] = a.array[first[i] * s + k]; out.setAttribute(names[t], new THREE.BufferAttribute(B, s, a.normalized)); });
  out.setIndex(new THREE.BufferAttribute(m < 65536 ? new Uint16Array(index) : index, 1)); return out;
}
export const join = (list) => weld(mergeGeometries(list));
