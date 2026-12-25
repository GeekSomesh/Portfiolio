// The way through the town: one curve for the camera, one for the boat. route(stops)(u, out) fills `out` for a position u,
// where whole numbers are stops and fractions are the way between them.
import * as THREE from 'three';
import { lerp, smooth } from './math.js';

const near = (a, b) => { while (b - a > Math.PI) b -= 2 * Math.PI; while (a - b > Math.PI) b += 2 * Math.PI; return b; };
// A curve through all points, walked at even speed on every leg
function legs(points, marks) {
  const c = new THREE.CatmullRomCurve3(points, false, 'centripetal'), N = 48, end = points.length - 1, tab = marks.slice(1).map((m, i) => { const a = marks[i], len = [0]; let p = c.getPoint(a / end), s = 0; for (let k = 1; k <= N; k++) { const q = c.getPoint((a + ((m - a) * k) / N) / end); s += q.distanceTo(p); p = q; len.push(s); } return { a, m, len }; });
  return (i, k, out) => { const { a, m, len } = tab[i], want = k * len[N]; let j = 0; while (j < N - 1 && len[j + 1] < want) j++; const f = (want - len[j]) / (len[j + 1] - len[j] || 1); return c.getPoint((a + (m - a) * ((j + f) / N)) / end, out); };
}
// `home`: points the boat passes from the last stop round to the first; the camera stands at the same place in both
export function route(stops, home = []) {
  const V = (p) => new THREE.Vector3(...p), cam = [], cm = [], sea = [], bm = []; let yaw = 0, head = stops[0].boat[2];
  const turn = stops.map((s) => { const d = V(s.to).sub(V(s.at)); yaw = s.yaw ?? near(yaw, Math.atan2(d.x, -d.z)); return [yaw, Math.atan2(d.y, Math.hypot(d.x, d.z))]; }), heads = stops.map((s) => (head = near(head, s.boat[2]))); heads.push(stops[0].boat[2] - 2 * Math.PI);
  stops.forEach((s) => { for (const v of s.via || []) cam.push(V(v)); cm.push(cam.length); cam.push(V(s.at)); for (const v of s.bvia || []) sea.push(V([v[0], 0, v[1]])); bm.push(sea.length); sea.push(V([s.boat[0], 0, s.boat[1]])); });
  for (const v of home) sea.push(V([v[0], 0, v[1]])); bm.push(sea.length); sea.push(V([stops[0].boat[0], 0, stops[0].boat[1]]));
  const path = stops.length > 1 && legs(cam, cm), sail = stops.length > 1 && legs(sea, bm), at = new THREE.Vector3(), look = new THREE.Vector3(), b = new THREE.Vector3(), b2 = new THREE.Vector3();
  return (u, out) => {
    const i = Math.max(0, Math.min(stops.length - 2, Math.floor(u))), x = Math.min(1, u - i), k = smooth(0.02, 0.98, x), A = stops[i], B = stops[i + 1] || A; path(i, k, at); const j = Math.max(0, Math.min(stops.length - 1, Math.floor(u))), z = Math.min(1, u - j), C = stops[j], D = stops[j + 1] || stops[0]; sail(j, smooth(0, 1, z), b);
    const yw = lerp(turn[i][0], turn[i + 1][0], k), pt = lerp(turn[i][1], turn[i + 1][1], k); look.set(Math.sin(yw) * Math.cos(pt), Math.sin(pt), -Math.cos(yw) * Math.cos(pt)).multiplyScalar(20);
    for (const q of ['fov', 't', 'm', 'lf', 'lx', 'ly']) out[q] = lerp(A[q], B[q], k);
    // The dim side fades out on the way and comes back on the side of the next words
    const first = x < 0.5; out.side = (first ? A : B).side === 'r' ? 1 : -1; out.dim = (first ? A : B).dim; out.band = (first ? A : B).band; out.veil = first ? A.veil * smooth(0.42, 0.12, x) : B.veil * smooth(0.55, 0.88, x);
    { const K = (first ? A : B).key || [0, 5, 0, 0]; out.key = [K[0], K[1], K[2], K[3] * (first ? smooth(0.5, 0.1, x) : smooth(0.5, 0.9, x))]; }
    let h = lerp(heads[j], heads[j + 1], smooth(0.02, 0.98, z)); if (z > 0.002 && z < 0.998) { sail(j, Math.min(1, smooth(0, 1, z) + 0.02), b2); b2.sub(b); if (b2.lengthSq() > 1e-6) h = lerp(h, near(h, Math.atan2(-b2.z, b2.x)), smooth(0, 0.3, z) * smooth(1, 0.7, z)); }
    out.at = at; out.look = look; out.stop = u; out.boat = [b.x, b.z, h, lerp(C.boat[3], D.boat[3], z)]; return out;
  };
}
