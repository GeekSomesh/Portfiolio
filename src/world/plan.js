// The town plan. Ten temples, each at its own distance and scaled by that distance, so from the first
// camera position they line up as six flat letters, and from anywhere else they do not.
import * as THREE from 'three';
import S from './s-outline.json';
import { CAP, D0, GAP, W, WORD, TOTAL } from './opening.js';

export { CAP };
export const EYE = 0.5, FAR = 125;
const SX = 0.86;
export const RING = { c: 0.5, out: 0.515, in: 0.258 }, TOWER = { M: 0.33, E: 0.31, H: 0.36 };
let pen = -TOTAL / 2; const at = [...WORD].map((c) => { const x = pen; pen += W[c] + GAP; return x; });
const v2 = (x, y) => new THREE.Vector2(x, y), u = CAP;

// Everything below is in "piece units": the letter is 8.4 high whatever its distance.
const ring = (left) => { const p = [], n = 40, over = 0.16, a0 = Math.PI / 2 - (left ? over : -over), dir = left ? 1 : -1; for (let i = 0; i <= n; i++) { const a = a0 + dir * (Math.PI + 2 * over) * (i / n); p.push(v2((RING.c + RING.out * Math.cos(a)) * u, (0.5 + RING.out * Math.sin(a)) * u)); } for (let i = n; i >= 0; i--) { const a = a0 + dir * (Math.PI + 2 * over) * (i / n); p.push(v2((RING.c + RING.in * Math.cos(a)) * u, (0.5 + RING.in * Math.sin(a)) * u)); } return left ? p : p.reverse(); };
const sOutline = S.map(([x, y]) => v2(x * SX * u, y * u));
const vee = (() => { const m = W.M, t = TOWER.M - 0.045; return [[t, 1], [t, 0.5], [m / 2 - 0.09, 0], [m / 2 + 0.09, 0], [m - t, 0.5], [m - t, 1], [m / 2, 0.42]].map(([x, y]) => v2(x * u, y * u)); })();

// id, letter, distance, depth, shape
export const pieces = [
  { id: 'soren', i: 0, d: 60, L: 13, shape: 'S', poly: sOutline },
  { id: 'montas', i: 1, d: 76, L: 11.7, shape: 'O', poly: ring(true) },
  { id: 'moon', i: 1, d: 52, L: 8, shape: 'O', poly: ring(false) },
  { id: 'news', i: 2, d: 90, L: 9, shape: 'tower', span: [0, TOWER.M] },
  { id: 'brain', i: 2, d: 66, L: 7, shape: 'V', poly: vee },
  { id: 'series', i: 2, d: 104, L: 10, shape: 'tower', span: [W.M - TOWER.M, W.M] },
  { id: 'entity', i: 3, d: 56, L: 10, shape: 'E', span: [0, TOWER.E] },
  { id: 'cobol', i: 4, d: 82, L: 14, shape: 'S', poly: sOutline },
  { id: 'vox', i: 5, d: 63, L: 9, shape: 'H', span: [0, TOWER.H] },
  { id: 'core', i: 5, d: 112, L: 11, shape: 'tower', span: [W.H - TOWER.H, W.H] }
].map((p, n) => {
  const k = p.d / D0, base = EYE * (1 - p.d / FAR), x0 = at[p.i] * CAP * k, foot = { S: [0.02, W.S - 0.02], O: p.id === 'montas' ? [0.24, 0.52] : [0.48, 0.76], V: [W.M / 2 - 0.1, W.M / 2 + 0.1], E: [0, W.E] }[p.shape] || p.span;
  const body = { S: [0, W.S], O: p.id === 'montas' ? [0, 0.5] : [0.5, 1], V: [TOWER.M, W.M - TOWER.M], E: [0, W.E] }[p.shape] || p.span, mid = (x0 + ((body[0] + body[1]) / 2) * CAP * k) / p.d;
  const lean = mid * 0.9, m = new THREE.Matrix4().set(k, 0, -lean * k, x0, 0, k, 0, base, 0, 0, k, -p.d, 0, 0, 0, 1);
  return { ...p, n, k, base, lean, m, foot: foot.map((x) => x * u), body: body.map((x) => x * u), deep: p.L / k, top: base + CAP * k };
});
export const by = Object.fromEntries(pieces.map((p) => [p.id, p]));
// Piece units (x across, y up, z towards the viewer) to world
export const place = (p, x, y, z = 0) => new THREE.Vector3(x, y, z).applyMatrix4(p.m);
// The middle of the opening in the O as seen from the first position. The ring is deep, so its far edge hides the top of the hole.
export const moonSeat = (() => { const y = EYE * (1 - D0 / FAR) + 0.5 * CAP - EYE, r = RING.in * CAP, back = 76 / 87.7; return new THREE.Vector3((at[1] + RING.c + 0.012) * CAP, ((y + r) * back + (y - r)) / 2, -D0).normalize(); })();

export function edge(poly, x, y) {
  let inside = false, best = 1e9;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]; if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(x - a.x - t * dx, y - a.y - t * dy));
  }
  return inside ? best : -best;
}
