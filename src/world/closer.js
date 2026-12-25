// A closer look at one temple of the town. From the list the view swings over to it; a temple under the pointer
// comes closer right where it stands, so it never slips away from the pointer.
import * as THREE from 'three';
import { CAP } from './opening.js';
import { pieces, by, place } from './plan.js';

const V = () => new THREE.Vector3(), o = V(), d = V(), a = V(), b = V();
// Each temple as two plain boxes in its own units, walls (a little generous) and terrace: x from, x to, y from, y to, z from, z to
const solids = pieces.map((p) => ({ p, back: p.m.clone().invert(), boxes: [[p.body[0] - 0.3, p.body[1] + 0.3, 0, CAP + 0.4, -p.deep, 0.1], [p.foot[0] - 1.3, p.foot[1] + 1.3, -0.4, 0.1, -p.deep - 0.9, 2.7]] }));
const enter = (from, way, box) => { let s = 0, e = Infinity; for (let i = 0; i < 3; i++) { const u = from.getComponent(i), v = way.getComponent(i) || 1e-9, p = (box[i * 2] - u) / v, q = (box[i * 2 + 1] - u) / v; s = Math.max(s, Math.min(p, q)); e = Math.min(e, Math.max(p, q)); } return s < e ? s : Infinity; };
// The temple this camera sees at a point of the picture (x and y from -1 to 1)
export function templeAt(x, y, cam) {
  let best = null, near = Infinity; o.setFromMatrixPosition(cam.matrixWorld); d.set(x, y, 0.5).unproject(cam);
  for (const { p, back, boxes } of solids) { a.copy(o).applyMatrix4(back); b.copy(d).applyMatrix4(back).sub(a); for (const q of boxes) { const t = enter(a, b, q); if (t < near) { near = t; best = p.id; } } }
  return best;
}

// `base` is the view without any of this: at, look (length 1) and its lens. What comes out is added to it: move, turn, and x, y for the picture.
export function closer(base, lens) {
  const view = () => ({ a: 0, move: V(), turn: V(), x: 0, y: 0 }), to = view(), mid = view(), now = view(), cam = new THREE.PerspectiveCamera(36, 1, 0.2, 2400);
  const ease = (q, r, k) => { q.move.lerp(r.move, k); q.turn.lerp(r.turn, k); for (const i of ['a', 'x', 'y']) q[i] += (r[i] - q[i]) * k; };
  return {
    now,
    // Whether the view is still on its way
    moving: () => Math.abs(to.a - now.a) + Math.abs(to.x - now.x) + Math.abs(to.y - now.y) > 0.002 || to.move.distanceTo(now.move) > 0.02 || to.turn.distanceTo(now.turn) > 0.0005,
    // `room` is the part of the picture the temple has to stay in: left, right, bottom, top from -1 to 1
    aim(id, here, room) {
      to.x = to.y = to.a = 0; to.move.set(0, 0, 0); to.turn.set(0, 0, 0); if (!id) return;
      const p = by[id], x = (p.body[0] + p.body[1]) / 2; to.a = 1;
      if (here) to.move.copy(place(p, x, CAP * 0.42, -p.deep * 0.3)).sub(base.at).multiplyScalar(0.28);
      else { const h = place(p, x, CAP * 0.42, 0); to.move.set(h.x * 0.8, 17 * p.k, h.z + 27 * p.k).sub(base.at).multiplyScalar(0.62); to.turn.copy(h).sub(base.at).sub(to.move).normalize().sub(base.look).multiplyScalar(0.62); }
      cam.position.copy(base.at).add(to.move); cam.lookAt(a.copy(base.look).add(to.turn).add(cam.position)); lens(cam, base);
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [k, l, m, n, e, f] of solids.find((s) => s.p === p).boxes) for (const i of [k, l]) for (const j of [m, n]) for (const q of [e, f]) { a.copy(place(p, i, j, q)).project(cam); x0 = Math.min(x0, a.x); x1 = Math.max(x1, a.x); y0 = Math.min(y0, a.y); y1 = Math.max(y1, a.y); }
      const fit = (from, end, lo, hi) => (end - from > hi - lo ? (lo + hi - from - end) / 2 : Math.max(lo - from, Math.min(0, hi - end))); to.x = fit(x0, x1, room[0], room[1]); to.y = fit(y0, y1, room[2], room[3]);
    },
    // Two eased steps in a row, so the view starts as softly as it stops
    step(dt, cut) { const k = cut ? 1 : 1 - Math.exp(-5.2 * dt); ease(mid, to, k); ease(now, mid, k); }
  };
}
