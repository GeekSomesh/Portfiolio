// The way in: from the close-up of the Moon to the first view. The camera starts far behind the first position, on the line that
// leads through the middle of the O, and looks through a long lens. While it flies forward the lens opens, and the pieces of the ten
// temples slide together into the name.
import * as THREE from 'three';
import { by, place, CAP, EYE, moonSeat } from './plan.js';
import { closeup, DISC } from './opening.js';
import { clamp, lerp, smooth } from './math.js';

const o = place(by.moon, 0.5 * CAP, 0.5 * CAP, 0), away = Math.hypot(o.x, o.z), BACK = 60;
export const START = new THREE.Vector3((-o.x / away) * BACK, EYE + 0.1, (-o.z / away) * BACK);
const dir = new THREE.Vector3();

// What the lens has to do so that the Moon stands where closeup() says and the point `foot` of the world lies under it
export function near(w, h, foot, still) {
  const q = closeup(w, h); if (still) { q.d = w / still[0] / 2; q.y = (h * still[1]) / (still[1] + still[2]); q.foot = q.y + q.d * 0.245; }
  const T = (DISC * h) / q.d, k = (2 * T) / h, a = foot.clone().sub(START), fx = a.x / -a.z, fy = a.y / -a.z;
  const x = fx, y = fy + (q.foot - h / 2) * k;                           // the point of the picture plane in the middle of the window
  return { T, x, y, moon: dir.set(x + (q.x - w / 2) * k, y + (h / 2 - q.y) * k, -1).normalize().clone() };
}
// k from 0, the close-up, to 1, the first view. `to` is the lens of the first view, `out` takes the lens and the position for this moment
// `up`: how far the lens follows him upwards while he leaps
export function fly(k, from, to, aspect, up, out) {
  const T1 = Math.tan((to.lf * Math.PI) / 360), T = Math.exp(lerp(Math.log(from.T), Math.log(T1), k)), f = (T - from.T) / (T1 - from.T), x1 = -to.lx * T1 * aspect, y1 = -to.ly * T1, x = lerp(from.x, x1, f), y = lerp(from.y, y1, f) + up;
  out.lf = (Math.atan(T) * 360) / Math.PI; out.lx = -x / (T * aspect); out.ly = -y / T; return out;
}
export { clamp, smooth, moonSeat };
