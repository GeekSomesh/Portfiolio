// Unpacks the sculpted pieces made by tools/sculpt.mjs.
import * as THREE from 'three';
import coffin from './figures/coffin.bin?url';
import bull from './figures/bull.bin?url';
import guard from './figures/guard.bin?url';
import kneel from './figures/kneel.bin?url';
import man from './figures/man.bin?url';
import baboon from './figures/baboon.bin?url';
import dog from './figures/dog.bin?url';
import hawk from './figures/hawk.bin?url';
import eye from './figures/eye.bin?url';

const files = { coffin, bull, guard, kneel, man, baboon, dog, hawk, eye };
async function load(url) {
  const b = await (await fetch(url)).arrayBuffer(), h = new DataView(b), nv = h.getUint32(0, true), ni = h.getUint32(4, true), c = [8, 12, 16].map((o) => h.getFloat32(o, true)), e = h.getFloat32(20, true), nf = h.getUint32(24, true), q = new Int16Array(b.slice(28, 28 + nv * 6)), n = new Int8Array(b, 28 + nv * 6, nv * 4), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), K = new Float32Array(nv);
  for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) { P[i * 3 + k] = (q[i * 3 + k] / 32767) * e + c[k]; N[i * 3 + k] = n[i * 4 + k] / 127; }
  for (let i = 0; i < nv; i++) K[i] = n[i * 4 + 3] / 127;
  const at = 28 + nv * 10, solid = (index, P, N, K) => { const g = new THREE.BufferGeometry(); g.setAttribute('aTone', new THREE.BufferAttribute(K, 1)); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(index, 1)); return g; };
  // The far version keeps a tenth of the triangles and only the points they use
  const list = new Uint16Array(b.slice(at + ni * 2, at + (ni + nf) * 2)), map = new Map(); for (const v of list) if (!map.has(v)) map.set(v, map.size); const used = [...map.keys()], keep = (A, s) => Float32Array.from({ length: used.length * s }, (_, i) => A[used[(i / s) | 0] * s + (i % s)]);
  return [solid(new Uint16Array(b.slice(at, at + ni * 2)), P, N, K), solid(list.map((v) => map.get(v)), keep(P, 3), keep(N, 3), keep(K, 1))];
}
// Returns { near, far }, each with every sculpture by name
export const sculptures = async () => { const all = await Promise.all(Object.entries(files).map(async ([k, u]) => [k, ...(await load(u))])); return { near: Object.fromEntries(all.map(([k, a]) => [k, a])), far: Object.fromEntries(all.map(([k, , b]) => [k, b])) }; };
