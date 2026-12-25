// Six letters as buildings. Each one sits at its own distance and is scaled by that distance,
// so from the first camera position they line up as flat type, and from anywhere else they do not.
import * as THREE from 'three';
import { toCreasedNormals, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import letters from './letters.json';
import { seeded } from '../shared/math.js';

export const CAP = 8.4, D0 = 50, EYE = 0.5, FAR = 112;
const v2 = (x, y) => new THREE.Vector2(x, y), word = 'SOMESH', gap = -0.012;

function outline(ops) {
  const out = []; let c = null;
  for (const [op, a] of ops) {
    if (op === 'moveTo') out.push((c = [v2(...a[0])]));
    else if (op === 'lineTo') c.push(v2(...a[0]));
    else if (op === 'qCurveTo') for (let i = 0; i < a.length - 1; i++) {
      const p = c.at(-1), q = a[i], e = i < a.length - 2 ? [(q[0] + a[i + 1][0]) / 2, (q[1] + a[i + 1][1]) / 2] : a.at(-1);
      for (let j = 1; j <= 7; j++) { const t = j / 7, u = 1 - t; c.push(v2(u * u * p.x + 2 * u * t * q[0] + t * t * e[0], u * u * p.y + 2 * u * t * q[1] + t * t * e[1])); }
    }
  }
  for (const k of out) if (k[0].distanceTo(k.at(-1)) < 1e-4) k.pop();
  return out;
}
// Keeps the part of a polygon on one side of a vertical line.
function cut(poly, x, left) {
  const inn = (p) => (left ? p.x <= x : p.x >= x), out = [];
  poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; if (inn(p)) out.push(p); if (inn(p) !== inn(q)) { const t = (x - p.x) / (q.x - p.x); out.push(v2(x, p.y + (q.y - p.y) * t)); } });
  return out;
}
// Half of a ring, from its outer and inner outlines. `past` carries it a little over the centre line, along
// the real curve, so that two halves at different depths still close at the back.
function half([outer, inner], left, past = 0) {
  const arc = (c, down) => {
    const n = c.length, top = c.reduce((m, p, i) => (p.y > c[m].y ? i : m), 0), bot = c.reduce((m, p, i) => (p.y < c[m].y ? i : m), 0), from = down ? top : bot, to = down ? bot : top;
    for (const s of [1, -1]) {
      const pts = []; for (let i = from; ; i = (i + s + n) % n) { pts.push(c[i]); if (i === to) break; }
      const mid = pts[pts.length >> 1]; if (left ? mid.x > c[top].x : mid.x < c[top].x) continue;
      const over = (at, step) => { const out = []; for (let i = at; past; ) { const p = c[i], q = c[(i + step + n) % n], run = Math.abs(q.x - c[at].x); if (run >= past) { const t = (past - Math.abs(p.x - c[at].x)) / (run - Math.abs(p.x - c[at].x)); out.push(v2(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t)); break; } out.push(q); i = (i + step + n) % n; } return out; };
      return [...over(from, -s).reverse(), ...pts, ...over(to, s)];
    }
  };
  return [...arc(outer, true), ...arc(inner, false)];
}

export function plan() {
  const o = Object.fromEntries(Object.entries(letters).map(([k, v]) => [k, outline(v.ops)])), W = [...word].reduce((s, c) => s + letters[c].adv + gap, 0);
  let pen = -W / 2; const at = [...word].map((c) => { const x = pen; pen += letters[c].adv + gap; return x; });
  const M = o.M[0], H = o.H[0];
  // [letter, outline, distance, building depth, solid stem to hide a ramp behind]
  return [
    [0, o.S[0], 60, 13], [1, half(o.O, true), 76, 11.7], [1, half(o.O, false, 0.055), 52, 8],
    [2, cut(M, 0.317, true), 90, 9, [0.0805, 0.313]], [2, cut(cut(M, 0.3085, false), 0.8045, true).filter((p) => p.y > 0.62 || (p.x > 0.3205 && p.x < 0.7925)), 66, 7], [2, cut(M, 0.796, false), 104, 10],
    [3, o.E[0], 56, 10, [0.0805, 0.31]], [4, o.S[0], 82, 14], [5, cut(H, 0.5572, true), 63, 9, [0.0798, 0.3255]], [5, cut(H, 0.5572, false), 112, 11, [0.5572, 0.8025]]
  ].map(([i, poly, d, L, stem]) => {
    const k = d / D0, base = EYE * (1 - d / FAR), X = (x) => (at[i] + x) * CAP * k;
    return { i, d, k, L, base, stem: stem && [X(stem[0]), X(stem[1])], top: base + CAP * k * 1.0022, poly: poly.map((p) => v2(X(p.x), base + p.y * CAP * k)) };
  });
}

function edgeDistance(poly, x, y) {
  let inside = false, best = 1e9;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j]; if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1))); best = Math.min(best, Math.hypot(x - a.x - t * dx, y - a.y - t * dy));
  }
  return inside ? best : -best;
}

export function city(pieces) {
  const rnd = seeded(12), solid = [], win = [], doors = []; let lean = null;
  const add = (g) => { if (lean) g.applyMatrix4(lean); const c = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(c.attributes)) if (n !== 'position' && n !== 'normal') c.deleteAttribute(n); solid.push(c); };
  const box = (x0, x1, y0, y1, z0, z1) => add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  for (const p of pieces) {
    const span = p.poly.map((q) => q.x), sl = ((Math.min(...span) + Math.max(...span)) / 2 / p.d) * ([1, 2].includes(p.i) ? 0.97 : 0.86); p.slant = sl; lean = new THREE.Matrix4().set(1, 0, -sl, -sl * p.d, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
    const b = 0.045 * p.k, g = new THREE.ExtrudeGeometry(new THREE.Shape(p.poly), { depth: p.L - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 1 });
    add(toCreasedNormals(g.translate(0, 0, -p.d - p.L + b), 0.42));
    // Plinth, only as tall as it needs to be to bring the baseline into line
    const low = p.poly.filter((q) => q.y < p.base + 0.5), x0 = Math.min(...low.map((q) => q.x)), x1 = Math.max(...low.map((q) => q.x));
    if (p.base > 0.03) { box(x0 - 1.1, x1 + 1.1, -0.1, p.base * 0.5, -p.d - p.L - 1.5, -p.d + 1.5); box(x0 - 0.6, x1 + 0.6, -0.1, p.base, -p.d - p.L - 0.9, -p.d + 0.9); }
    // Niches on the front, in vertical runs like stair towers
    const xs = p.poly.map((q) => q.x), lo = Math.min(...xs), hi = Math.max(...xs);
    for (let x = lo + 0.75; x < hi; x += 1.12) { const run = rnd(); if (run < 0.42) continue; const shift = rnd() * 0.6; for (let y = p.base + 2.1 + shift; y < p.top - 0.7; y += 1.5) if (edgeDistance(p.poly, x, y) > 0.52 && rnd() > 0.2) win.push({ x, y, z: -p.d + 0.012, ry: 0, lit: rnd() < 0.5 ? 0.45 + rnd() * 0.55 : 0 }); }
    // Niches along straight side walls
    p.poly.forEach((a, i) => {
      const q = p.poly[(i + 1) % p.poly.length], h = Math.abs(q.y - a.y); if (h < 2.4 || Math.abs(q.x - a.x) > h * 0.12) return;
      const y0 = Math.min(a.y, q.y), mx = (y) => a.x + ((q.x - a.x) * (y - a.y)) / (q.y - a.y), out = edgeDistance(p.poly, mx(y0 + h / 2) + 0.05, y0 + h / 2) > 0 ? -1 : 1;
      for (let z = -p.d - 1.2; z > -p.d - p.L + 0.9; z -= 1.3) { if (rnd() < 0.35) continue; for (let y = y0 + 1.9; y < y0 + h - 0.7; y += 1.5) if (rnd() > 0.22) win.push({ x: mx(y) + out * 0.014 - (z + p.d) * sl, y, z, ry: (out * Math.PI) / 2 - Math.atan(sl), lit: rnd() < 0.42 ? 0.4 + rnd() * 0.6 : 0 }); }
    });
    if (x1 - x0 > 1.6) doors.push({ x: x0 + Math.min(1.5, (x1 - x0) / 2), y: p.base + 0.78, z: -p.d + 0.014, ry: 0, lit: 1, big: true });
  }
  // Stair ramps, after the great sundial at Jantar Mantar. Each runs straight back from a stem along
  // the first sight line, so the letter hides it until the camera moves.
  const ramps = []; lean = null;
  for (const [p, len, rise] of pieces.filter((q) => q.stem).map((q) => [q, [30, 24, 20, 26][q.i % 4], 0.93])) {
    const [xa, xb] = p.stem, w = (xb - xa) * 0.82, xm = (xa + xb) / 2, h = (p.top - p.base) * rise, n = Math.round(h / 0.17), z0 = -p.d - p.L + 0.2, xb0 = xm + p.slant * p.L, turn = Math.atan2(xb0, p.d + p.L);
    const place = (g) => add(g.rotateY(-turn).translate(xb0, 0, z0));
    const steps = new THREE.Shape(); steps.moveTo(-len, 0); for (let i = 0; i < n; i++) { const a = -len + (len * i) / n, y = (h * (i + 1)) / n; steps.lineTo(a, y); steps.lineTo(a + len / n, y); } steps.lineTo(0, 0);
    const wall = new THREE.Shape(); wall.moveTo(-len - 0.4, 0); wall.lineTo(-len - 0.4, 0.55); wall.lineTo(-len, 0.62); wall.lineTo(0, h + 0.6); wall.lineTo(0, 0);
    for (let a = -len * 0.7; a < -2.2; a += len * 0.215) {                 // arches through the ramp, larger toward the building
      const hh = ((a + len) / len) * h * 0.6, r = Math.min(1.5, hh * 0.32);
      for (const s of [steps, wall]) { const hole = new THREE.Path(); hole.moveTo(a - r, 0.02); hole.lineTo(a - r, hh - r * 1.35); hole.quadraticCurveTo(a - r * 0.92, hh - r * 0.35, a, hh); hole.quadraticCurveTo(a + r * 0.92, hh - r * 0.35, a + r, hh - r * 1.35); hole.lineTo(a + r, 0.02); hole.closePath(); s.holes.push(hole); }
    }
    const slab = (shape, width, x) => new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false, curveSegments: 8 }).translate(0, 0, -width / 2).rotateY(-Math.PI / 2).translate(x, 0, 0);
    // shape-x runs away from the building: map it onto -z
    for (const g of [slab(steps, w - 0.44, 0), slab(wall, 0.22, -w / 2 + 0.11), slab(wall, 0.22, w / 2 - 0.11)]) place(toCreasedNormals(g, 0.4));
    ramps.push({ p, len, h, xm: xb0, z0, turn });
  }
  return { geometry: mergeGeometries(solid), win: [...win, ...doors], ramps };
}

// One figure, unit height: head, shoulders, arms held a little off the body, a knee-length kurta, and legs.
export function figure() {
  const part = (g, shade) => { const c = g.index ? g.toNonIndexed() : g; c.deleteAttribute('uv'); c.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(c.attributes.position.count * 3).fill(shade), 3)); return c; };
  const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const limb = (r0, r1, a, b, shade) => { const d = new THREE.Vector3().subVectors(b, a), g = new THREE.CapsuleGeometry(1, d.length(), 3, 9), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = Math.max(0, Math.min(1, q.getY(i) / d.length() + 0.5)), r = r0 + (r1 - r0) * t, cap = q.getY(i) > d.length() / 2 ? d.length() / 2 : q.getY(i) < -d.length() / 2 ? -d.length() / 2 : null; q.setXYZ(i, q.getX(i) * r, cap === null ? q.getY(i) : cap + (q.getY(i) - cap) * r, q.getZ(i) * r); } g.translate(0, d.length() / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1), d.clone().normalize())).translate(a.x, a.y, a.z); g.computeVertexNormals(); return part(g, shade); };
  const tunic = new THREE.LatheGeometry([[0.001, 0.30], [0.112, 0.30], [0.094, 0.44], [0.082, 0.56], [0.094, 0.68], [0.118, 0.765], [0.108, 0.80], [0.05, 0.828], [0.034, 0.842], [0.032, 0.87]].map(([r, y]) => v2(r, y)), 16).scale(1.1, 1, 0.6);
  return mergeGeometries([part(tunic, 1), limb(0.026, 0.05, V(-0.075, 0.03, 0.045), V(-0.05, 0.33), 0.32), limb(0.026, 0.05, V(0.07, 0.03, -0.05), V(0.05, 0.33), 0.32), limb(0.018, 0.033, V(-0.205, 0.45, 0.05), V(-0.128, 0.775), 0.92), limb(0.018, 0.033, V(0.2, 0.45, -0.03), V(0.128, 0.775), 0.92), limb(0.03, 0.026, V(-0.082, 0.012, 0.08), V(-0.072, 0.02, 0.02), 0.2), limb(0.03, 0.026, V(0.078, 0.012, -0.015), V(0.068, 0.02, -0.07), 0.2), part(new THREE.SphereGeometry(0.056, 16, 12).scale(0.88, 1.16, 1).translate(0, 0.932, 0.004), 0.2)]);
}
