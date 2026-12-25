// The Egyptian object that stands for each project, made at colossal size on the terrace of its temple.
import * as THREE from 'three';
import { join } from './weld.js';
import { by, place } from './plan.js';
import { limb, lathe } from './folk.js';
import { path } from './carve.js';
import { writing, uv } from './ink.js';
import { coffin, lacquer } from './coffin.js';
import { seeded } from './math.js';
import SIGNS from './signs.json';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
// Linear albedo, gloss 0..1, metal 0 or 1
const M = { faience: [[0.018, 0.235, 0.400], 0.72, 0], black: [[0.012, 0.012, 0.018], 0.62, 0], gold: [[0.86, 0.50, 0.135], 0.66, 1], dark: [[0.42, 0.24, 0.07], 0.45, 1], ebony: [[0.020, 0.014, 0.011], 0.55, 0], red: [[0.36, 0.055, 0.022], 0.62, 0], linen: [[0.70, 0.64, 0.53], 0.05, 0], granite: [[0.050, 0.050, 0.055], 0.42, 0], stone: [[0.50, 0.41, 0.29], 0.08, 0], calcite: [[0.78, 0.68, 0.50], 0.42, 0], mud: [[0.40, 0.285, 0.175], 0.03, 0], lime: [[0.66, 0.60, 0.49], 0.05, 0], rope: [[0.42, 0.32, 0.18], 0.06, 0], clay: [[0.21, 0.135, 0.085], 0.10, 0], reed: [[0.60, 0.46, 0.25], 0.10, 0], wood: [[0.24, 0.13, 0.062], 0.22, 0], bronze: [[0.52, 0.29, 0.12], 0.5, 1], lapis: [[0.022, 0.060, 0.22], 0.5, 0], grain: [[0.62, 0.40, 0.13], 0.05, 0], shade: [[0.012, 0.009, 0.007], 0, 0], jet: [[0.0115, 0.0115, 0.0135], 0.66, 0], pool: [[0.006, 0.016, 0.022], 0.98, 0] };

// The nilometer: where it stands and how high its marks are, top one first
export const GAUGE = { marks: [4.40, 3.72, 3.04, 2.36], o: new THREE.Matrix4().compose(V(-27.2, 0, -24.4), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), 0.95), V(0.82, 0.82, 0.82)) };
// Gives a geometry its material. `ink(x, y, z, nx, ny, nz)` returns [u, v, mode]; 1 paint, 2 relief, 3 sunk pale letters, 4 stamped.
function dress(g, m, ink) {
  const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'aTone'].includes(k)) q.deleteAttribute(k);
  const n = q.attributes.position.count, P = q.attributes.position, N = q.attributes.normal, T = q.attributes.aTone, col = new Float32Array(n * 3), mat = new Float32Array(n * 2), im = new Float32Array(n * 3), two = m.length === 2 && Array.isArray(m[1]) ? m : null, five = m.length === 5 ? m : null;
  for (let i = 0; i < n; i++) { const a = five ? five[Math.round(T.getX(i) * 5)] || five[0] : two ? (T && T.getX(i) > 0.5 ? two[1] : two[0]) : m; col.set(a[0], i * 3); mat[i * 2] = a[1]; mat[i * 2 + 1] = a[2]; const w = ink?.(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)); if (w) im.set(w, i * 3); }
  if (T) q.deleteAttribute('aTone'); q.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); q.setAttribute('aMat', new THREE.BufferAttribute(mat, 2)); q.setAttribute('aInk', new THREE.BufferAttribute(im, 3)); return q;
}
const box = (w, h, d, x, y, z, m, ink) => dress(new THREE.BoxGeometry(w, h, d).translate(x, y, z), m, ink), rod = (a, b, r, m, n = 8) => dress(limb(r, r, a, b, n), m), turn = (pts, m, n = 28) => dress(lathe(pts, n), m);
const twist = (g, along) => { const q = g.toNonIndexed(), u = q.attributes.uv; let i = 0; return dress(q, M.rope, () => { const v = [u.getX(i) * along, u.getY(i), 5]; i++; return v; }); };
const cord = (pts, r, n = 48) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p))); return twist(new THREE.TubeGeometry(c, n, r, 8), c.getLength() / (r * 7)); }, hoop = (R, r, n = 20) => twist(new THREE.TorusGeometry(R, r, 8, n), (6.2832 * R) / (r * 7));
// A rectangular block built up from [height, inset] steps, for shrines and plinths
function tiers(w, d, prof, m, sides = 1) {
  const pos = [], nor = [], tri = (A, B, C, D, n) => { for (const p of [A, B, C, A, C, D]) { pos.push(...p); nor.push(...n); } };
  for (let j = 0; j < prof.length - 1; j++) { const [y0, i0] = prof[j], [y1, i1] = prof[j + 1], l = Math.hypot(y1 - y0, i1 - i0) || 1, c = (y1 - y0) / l, s = (i1 - i0) / l; for (let q = 0; q < 4; q++) { const wide = q % 2 ? d : w, deep = q % 2 ? w : d, a = (q * Math.PI) / 2, R = (x, y, z) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)], h0 = wide / 2 - i0, h1 = wide / 2 - i1; tri(R(-h0, y0, deep / 2 - i0), R(h0, y0, deep / 2 - i0), R(h1, y1, deep / 2 - i1), R(-h1, y1, deep / 2 - i1), R(0, s, c)); } }
  const [y, i] = prof.at(-1), a = w / 2 - i, b = d / 2 - i; tri([-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b], [0, 1, 0]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return dress(g, m, sides === 1 ? null : sides);
}
// A sign as a flat shape, standing on y = 0 and centred on x
function shape(code, h) { const s = h / SIGNS[code].h, W = (SIGNS[code].w * s) / 2, sh = new THREE.Shape(); for (const [, op, a] of SIGNS[code].mass.matchAll(/([MLQZ])([^MLQZ]*)/g)) { const n = a.trim().split(/\s+/).map(Number), x = (i) => n[i] * s - W, y = (i) => h - n[i] * s; if (op === 'M') { if (sh.curves.length) break; sh.moveTo(x(0), y(1)); } else if (op === 'L') sh.lineTo(x(0), y(1)); else if (op === 'Q') sh.quadraticCurveTo(x(0), y(1), x(2), y(3)); } return sh; }
const slab = (sh, d, bevel, m, ink, seg = 6) => dress(new THREE.ExtrudeGeometry(sh, { depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: seg }).translate(0, 0, -d / 2 + bevel), m, ink);

const plume = (h) => (x, y, z, nx, ny, nz) => (Math.abs(nz) > 0.9 ? [...uv('plume', x / (h * SIGNS['13184'].w / SIGNS['13184'].h) + 0.5, y / h), 2] : null);

const kits = {
  // The same rule in three scripts on a broken slab of dark granite
  stele() {
    const w = 2.0, h = 2.96, r = seeded(12), raw = [[0.03, 0], [0.865, 0], [0.90, 0.030], [0.955, 0.070], [1, 0.135], [1, 0.845], [0.985, 0.900], [0.925, 0.945], [0.840, 0.968], [0.70, 0.990], [0.52, 1], [0.33, 0.990], [0.20, 0.962], [0.105, 0.925], [0.050, 0.878], [0, 0.820], [0, 0.03]], sh = new THREE.Shape(), rough = (i) => i > 4 && i < 15 || i === 1 || i === 2 || i === 3;
    raw.forEach(([x, y], i) => { const [X, Y] = raw[(i + 1) % raw.length], n = rough(i) ? 4 : 1; for (let k = 0; k < n; k++) { const t = k / n, j = rough(i) && k ? 0.012 : 0, px = (x + (X - x) * t - 0.5 + (r() - 0.5) * j) * w, py = (y + (Y - y) * t + (r() - 0.5) * j) * h; i || k ? sh.lineTo(px, py) : sh.moveTo(px, py); } });
    return [slab(sh, 0.40, 0.022, M.granite, (x, y, z, nx, ny, nz) => (nz > 0.9 ? [...uv('stele', x / w + 0.5, y / h), 3] : null)).translate(0, 0.34, 0), tiers(2.5, 1.0, [[0, 0], [0.14, 0], [0.16, 0.02], [0.16, 0.10], [0.32, 0.12], [0.34, 0.14]], M.stone)];
  },
  // The Apis bull in black stone and gold, a disc between his horns, on a stepped base
  bull(fig) {
    const over = (x, y, z, nx, ny) => { const a = Math.atan2(z, y - 0.715); return x > -0.50 && x < 0.335 && y > 0.60 && Math.abs(a) < 1.72 ? [...uv('cloth', (x + 0.50) / 0.835, 0.5 - a / 3.5), 1] : null; };
    return [dress(fig.bull.clone(), [M.jet, null, M.gold, null, M.lime], over).translate(-0.06, 0.40, 0), tiers(2.02, 0.86, [[0, 0], [0.16, 0], [0.17, 0.02], [0.17, 0.12], [0.38, 0.14], [0.40, 0.16]], M.granite)];
  },
  // The balance: a heart on one side, a feather on the other
  stand() {
    const g = [tiers(1.15, 0.72, [[0, 0], [0.08, 0], [0.09, 0.01], [0.09, 0.10], [0.17, 0.11], [0.18, 0.12], [0.18, 0.22], [0.26, 0.23]], M.gold)], post = [[0.001, 0.26], [0.15, 0.26], [0.13, 0.32], [0.060, 0.40], [0.044, 0.50], [0.038, 1.30], [0.036, 2.02], [0.046, 2.05], [0.036, 2.08], [0.040, 2.12], [0.075, 2.26], [0.118, 2.36], [0.122, 2.375], [0.05, 2.39], [0.034, 2.42], [0.030, 2.56], [0.001, 2.57]]; g.push(turn(post, M.gold, 26));
    for (let k = 0; k < 5; k++) g.push(turn([[0.040, 2.02 - k * 0.035 - 0.012], [0.049, 2.02 - k * 0.035], [0.040, 2.02 - k * 0.035 + 0.012]], k % 2 ? M.lapis : M.red, 20));
    g.push(slab(shape('13184', 0.52), 0.035, 0.008, M.linen, plume(0.52)).translate(0, 2.55, 0), dress(new THREE.CylinderGeometry(0.030, 0.030, 0.16, 16).rotateX(Math.PI / 2).translate(0, 2.47, 0.03), M.bronze)); return g;
  },
  beam() { const g = [], P = []; for (let i = 0; i <= 24; i++) { const x = (i / 24) * 2 - 1; P.push([x * 0.98, 0.018 * Math.cos(x * 1.5), 0]); } g.push(dress(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map((p) => V(...p))), 40, 0.026, 10), M.gold)); for (const s of [-1, 1]) g.push(dress(lathe([[0.001, 0], [0.028, 0.01], [0.034, 0.05], [0.066, 0.12], [0.060, 0.125], [0.001, 0.10]], 16).rotateZ(-s * Math.PI / 2).translate(s * 0.965, 0, 0), M.gold), dress(new THREE.TorusGeometry(0.026, 0.007, 8, 16).translate(s * 0.94, -0.04, 0), M.bronze)); g.push(cord([[0, 0, 0.055], [0.001, -0.10, 0.058], [0, -0.30, 0.055]], 0.0045, 8), turn([[0.001, -0.42], [0.020, -0.38], [0.026, -0.34], [0.012, -0.30], [0.001, -0.295]], M.gold, 14).translate(0, 0, 0.055), dress(new THREE.CylinderGeometry(0.05, 0.05, 0.10, 20).rotateX(Math.PI / 2), M.gold)); return g; },
  pan(what) { const g = [turn([[0.001, -1.142], [0.12, -1.138], [0.25, -1.110], [0.335, -1.062], [0.345, -1.050], [0.330, -1.052], [0.24, -1.098], [0.11, -1.124], [0.001, -1.128]], M.gold, 40)]; for (let k = 0; k < 4; k++) { const a = (k / 4) * 6.2832 + 0.6; g.push(rod(V(0, -0.02, 0), V(0.335 * Math.cos(a), -1.052, 0.335 * Math.sin(a)), 0.0052, M.rope, 5)); }
    if (what === 'heart') g.push(turn([[0.001, 0], [0.055, 0.004], [0.105, 0.050], [0.138, 0.125], [0.142, 0.180], [0.118, 0.232], [0.072, 0.258], [0.062, 0.285], [0.078, 0.318], [0.090, 0.330], [0.055, 0.335], [0.001, 0.322]], M.red, 34).translate(0, -1.128, 0), dress(limb(0.026, 0.020, V(-0.12, -0.925, 0), V(-0.185, -0.880, 0), 10), M.red), dress(limb(0.026, 0.020, V(0.12, -0.925, 0), V(0.185, -0.880, 0), 10), M.red));
    else g.push(slab(shape('13184', 0.62), 0.05, 0.014, M.linen, plume(0.62), 10).translate(0.02, -1.126, 0), box(0.10, 0.02, 0.08, -0.05, -1.118, 0, M.gold)); return g; },
  // The healed eye on a stepped plinth
  eye(fig) { const s = 1.72; return [dress(fig.eye.clone().scale(s, s, s).translate(0, 0.30 + 0.485 * s, 0), [M.faience, M.black]), tiers(1.25, 0.72, [[0, 0], [0.15, 0], [0.17, 0.02], [0.17, 0.12], [0.33, 0.14], [0.35, 0.16]], M.granite)]; },
  // Four jars, four sons of Horus
  jars(fig) { const g = []; ['man', 'baboon', 'dog', 'hawk'].forEach((n, i) => { const s = 1.55, x = (i - 1.5) * 0.92, r = (1.5 - i) * 0.10, body = turn([[0.001, 0], [0.128, 0], [0.136, 0.02], [0.150, 0.12], [0.186, 0.28], [0.210, 0.42], [0.206, 0.50], [0.172, 0.575], [0.128, 0.605], [0.122, 0.625], [0.001, 0.625]], M.calcite, 36), lid = dress(fig[n].clone(), n === 'baboon' ? [M.calcite, M.lapis] : [M.calcite, M.lapis]).translate(0, 0.615, 0); for (const q of [body, lid]) g.push(q.scale(s, s, s).rotateY(r).translate(x, 0.26, 0)); }); g.push(tiers(4.0, 0.95, [[0, 0], [0.24, 0], [0.26, 0.02]], M.stone)); return g; },
  // A water clock like the one from Karnak: a tapered bowl that drains through the night, with a scale inside for each month
  clock() {
    const g = [], r0 = 0.62, r1 = 1.0, H = 1.16, t = 0.085, y0 = 0.74, R = (v) => r0 + (r1 - r0) * v, n = 72;
    const wall = (inner) => { const q = new THREE.CylinderGeometry(R(1) - inner, R(0) - inner, H, n, 6, true).translate(0, y0 + H / 2, 0).toNonIndexed(); if (inner) { const P = q.attributes.position, N = q.attributes.normal; for (let i = 0; i < P.count; i += 3) { const a = [P, N].map((A) => [A.getX(i + 1), A.getY(i + 1), A.getZ(i + 1)]); [P, N].forEach((A, k) => { A.setXYZ(i + 1, A.getX(i + 2), A.getY(i + 2), A.getZ(i + 2)); A.setXYZ(i + 2, ...a[k]); }); } for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); } return q; };
    { const q = wall(0), P = q.attributes.position; let i = 0; g.push(dress(q, M.calcite, () => { const f = Math.floor(i / 3) * 3, mid = Math.atan2(P.getZ(f) + P.getZ(f + 1) + P.getZ(f + 2), P.getX(f) + P.getX(f + 1) + P.getX(f + 2)); let a = Math.atan2(P.getZ(i), P.getX(i)); a = mid + Math.atan2(Math.sin(a - mid), Math.cos(a - mid)); const u = ((mid / 6.28319 + 1) * 2) % 1, e = u + ((a - mid) / 6.28319) * 2, v = (P.getY(i) - y0) / H; i++; return [...uv('clock', Math.min(0.999, Math.max(0.001, e)), Math.min(0.998, Math.max(0.002, (v - 0.10) / 0.80))), 1]; })); }
    g.push(dress(wall(t), M.calcite), dress(new THREE.RingGeometry(R(1) - t, R(1), n).rotateX(-Math.PI / 2).translate(0, y0 + H, 0), M.calcite), dress(new THREE.CircleGeometry(R(0.70) - t, n).rotateX(-Math.PI / 2).translate(0, y0 + H * 0.70, 0), M.pool), dress(new THREE.CylinderGeometry(R(0), R(0) - 0.02, 0.05, n).translate(0, y0 - 0.02, 0), M.calcite));
    // Twelve scales, each a little shorter than the last, with a mark for every hour
    for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.28319, long = 0.84 + 0.14 * Math.cos(a), at = (v, off = 0.004) => { const q = R(v) - t - off; return V(q * Math.cos(a), y0 + H * v, q * Math.sin(a)); }; g.push(dress(limb(0.0085, 0.0085, at(1 - long * 0.9), at(0.985), 5), M.lapis)); for (let i = 0; i <= 12; i++) { const v = 0.985 - (i / 12) * long * 0.86; g.push(dress(new THREE.SphereGeometry(i % 3 ? 0.014 : 0.021, 6, 5).translate(...at(v, 0.002).toArray()), i % 3 ? M.lapis : M.red)); } }
    // The outlet, a thread of water and the jar that catches it
    g.push(rod(V(0, y0 + 0.055, r0 - 0.02), V(0, y0 + 0.045, r0 + 0.09), 0.026, M.gold, 10), rod(V(0, y0 + 0.045, r0 + 0.09), V(0, 0.44, r0 + 0.125), 0.0065, M.pool, 6), turn([[0.001, 0], [0.12, 0], [0.19, 0.09], [0.20, 0.17], [0.15, 0.235], [0.165, 0.26], [0.14, 0.26], [0.001, 0.20]], M.clay, 22).translate(0, 0.18, r0 + 0.13));
    g.push(tiers(1.62, 1.95, [[0, 0], [0.16, 0], [0.18, 0.02]], M.stone).translate(0, 0, 0.16), turn([[0.001, 0.18], [0.56, 0.18], [0.56, 0.24], [0.44, 0.34], [0.42, 0.52], [0.54, 0.66], [0.58, 0.72], [0.001, 0.72]], M.granite, 36)); return g;
  },
  // Limestone flakes with sketches and jottings
  shards() { const g = [], r = seeded(23), flake = (i, x, y, z, R, lean, turn, roll) => { const n = 7 + Math.floor(r() * 5), sh = new THREE.Shape(), a0 = r() * 6, wide = 0.95 + r() * 0.5, cut = r() * 6.28; for (let k = 0; k < n; k++) { const a = a0 + ((k + (r() - 0.5) * 0.7) / n) * 6.2832, q = R * (0.72 + r() * 0.42) * (Math.cos(a - cut) > 0.72 ? 0.70 : 1), X = Math.cos(a) * q * wide, Y = Math.sin(a) * q * 0.86; k ? sh.lineTo(X, Y) : sh.moveTo(X, Y); } sh.closePath(); g.push(slab(sh, 0.05 + R * 0.10, 0.016, M.lime, (X, Y, Z, nx, ny, nz) => (nz > 0.9 ? [...uv('shard' + (i % 8), Math.max(0.01, Math.min(0.99, X / (R * 2.3) + 0.5)), Math.max(0.01, Math.min(0.99, Y / (R * 2.3) + 0.5))), 1] : null), 2).rotateZ(roll).rotateX(-lean).rotateY(turn).translate(x, y, z)); };
    [[1, -1.95, 0.46, 0.55, 0.52, 0.30, 0.25, 0.12], [0, -0.85, 0.66, 0.30, 0.74, 0.22, 0.05, -0.06], [4, 0.10, 0.36, 0.74, 0.40, 0.42, -0.12, 0.25], [6, 0.98, 0.70, 0.26, 0.78, 0.20, -0.10, 0.05], [3, 2.02, 0.44, 0.52, 0.50, 0.34, -0.30, -0.16], [5, -1.42, 1.10, -0.10, 0.62, 0.14, 0.16, 0.10], [7, 1.75, 1.06, -0.12, 0.58, 0.12, -0.20, 0.14], [2, 0.12, 1.22, -0.16, 0.66, 0.12, 0.02, -0.12], [1, -0.32, 0.20, 1.02, 0.26, 1.05, 0.5, 0.4], [6, 1.45, 0.16, 1.00, 0.22, 1.20, -0.5, -0.3]].forEach((q) => flake(...q));
    g.push(tiers(5.0, 1.9, [[0, 0], [0.05, 0]], M.stone).translate(0, 0, 0.25), box(3.9, 1.15, 0.22, 0, 0.6, -0.42, M.stone)); return g; },
  // A nilometer: a gauge for the flood, marked in cubits and palms, with a stair going down into the water
  gauge() { const g = [], w = 1.15, h = 5.2, mark = (y, len, t) => g.push(box(len, t, 0.03, -w / 2 + len / 2 + 0.06, y, 0.335, M.shade)); g.push(tiers(w, 0.66, [[-1.2, 0], [h, 0.05]], M.stone), tiers(w, 0.66, [[h, -0.03], [h + 0.10, -0.03], [h + 0.10, 0.02], [h + 0.42, -0.10], [h + 0.54, -0.10]], M.stone));
    for (let c = 0; c <= 6; c++) { mark(0.35 + c * 0.72, 0.62, 0.030); if (c < 6) for (let p = 1; p < 7; p++) mark(0.35 + (c + p / 7) * 0.72, p % 7 ? 0.24 : 0.4, 0.014); }
    for (let c = 1; c <= 6; c++) for (let k = 0; k < c; k++) g.push(box(0.035, 0.17, 0.03, 0.12 + (k % 3) * 0.10, 0.35 + c * 0.72 + 0.16 - Math.floor(k / 3) * 0.22, 0.335 - 0.004 * c, M.shade));
    GAUGE.marks.forEach((y, i) => g.push(box(w + 0.02, 0.05, 0.70, 0, y, 0, i ? M.red : M.gold)));
    for (let k = 0; k < 9; k++) g.push(box(1.5, 0.24, 0.44, 1.38, -0.55 + k * 0.24, 1.2 - k * 0.40, M.stone)); g.push(box(0.34, 2.9, 4.4, 2.28, 0.1, -0.55, M.stone), box(0.42, 0.10, 4.5, 2.28, 1.58, -0.55, M.stone), box(1.9, 2.6, 1.6, 1.5, 0.30, -3.0, M.stone)); return g; },
  // Papyrus rolls in a chest, and one sheet drawn out across a table
  rolls() {
    const g = [], roll = (x, y, z, L, r, turnY = 0) => { g.push(dress(new THREE.CylinderGeometry(r, r, L, 18, 1).rotateZ(Math.PI / 2).rotateY(turnY).translate(x, y, z), M.reed)); for (const s of [-1, 1]) g.push(dress(new THREE.RingGeometry(r * 0.28, r * 1.0, 18).rotateY((s * Math.PI) / 2).translate((s * L) / 2 + s * 0.001, 0, 0).rotateY(turnY).translate(x, y, z), M.linen)); g.push(hoop(r + 0.004, 0.010).rotateY(Math.PI / 2 + turnY).translate(x, y, z)); };
    const y0 = 0.62, r = 0.135; g.push(tiers(2.3, 1.2, [[0, 0], [0.16, 0], [0.18, 0.02], [0.18, 0.10], [y0 - 0.10, 0.10], [y0 - 0.10, 0], [y0, 0]], M.wood)); [[-0.31, 0], [0, 0], [0.31, 0], [-0.155, 1], [0.155, 1], [0, 2]].forEach(([z, k], i) => roll((i % 2) * 0.05, y0 + r + k * r * 1.75, z, 1.9, r, 0));
    const S = 40, L = 3.2, D = 1.32, pos = [], ink = [], idx = [], X0 = 1.9; for (let i = 0; i <= S; i++) { const t = i / S, x = X0 + t * L, y = 0.98 + 0.025 * Math.sin(t * 9); for (const q of [0, 1]) { pos.push(x, y + (q ? 0.62 : 0), (q ? -0.55 : 0.55)); ink.push(...uv('ledger', 0.01 + t * 0.98, q), 1); } if (i < S) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const sheet = new THREE.BufferGeometry(); sheet.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sheet.setIndex(idx); sheet.computeVertexNormals(); const q = sheet.toNonIndexed(), map = idx.map((k) => ink.slice(k * 3, k * 3 + 3)); let c = 0; g.push(dress(q, M.reed, () => map[c++])); for (const x of [X0, X0 + L]) g.push(dress(new THREE.CylinderGeometry(0.11, 0.11, D * 0.96, 18).rotateX(Math.PI / 2 - Math.atan2(0.62, -1.1) + Math.PI).translate(x, 1.36, 0.0), M.reed));
    { const t = new THREE.BoxGeometry(L + 0.5, 0.10, D).rotateX(Math.atan2(0.62, 1.1)).translate(X0 + L / 2, 1.22, -0.03); g.push(dress(t, M.wood)); for (const s of [0.12, L - 0.12]) g.push(box(0.12, 1.42, 0.12, X0 + s, 0.71, -0.42, M.wood), box(0.12, 0.86, 0.12, X0 + s, 0.43, 0.40, M.wood)); } return g;
  }
};

export const LOOK = /* glsl */`
  varying vec3 vCol, vInk; varying vec2 vMat; varying vec3 vO; uniform sampler2D tInk; vec2 gx_, gy_;
  // Reads the drawings inside a branch. The slopes come from outside it: a plain read there makes Windows work out every branch for every pixel
  vec4 inky(vec2 p){ return textureGrad(tInk, p, gx_, gy_); }
  // What a smooth surface mirrors: the sky, the dark water, the lit walls near the horizon, and every flame
  vec3 shine(vec3 p, vec3 n, vec3 v, float g, float lit){
    vec3 r = reflect(-v, n); float e = exp2(2.5 + g * 7.5), up = abs(r.y); vec3 s = skyBase(normalize(vec3(r.x, up * .92 + .05, r.z))) * (r.y > 0. ? 1.7 : .9);
    s += uFireCol * (vF0.w + vF1.w) * (.050 * exp(-up * 3.) * (.4 + .6 * smoothstep(.4, -.8, r.z)) + .010);
    for (int i = 0; i < 4; i++) { vec4 f = i == 0 ? vF0 : i == 1 ? vF1 : i == 2 ? uBoat : uKey; vec3 l = f.xyz - p; float d = length(l), k = d / (vK * 2.5), a = i == 3 ? f.w * .7 / (1. + d * d * .06) : i == 2 ? f.w / (1. + d * d * .35) : f.w / (1. + k * sqrt(k) * 1.35), c = max(dot(r, l / d), 0.); s += (i == 3 ? vec3(2.35, 1.42, .86) : uFireCol) * a * (pow(c, e) * (.35 + e * .035) + pow(c, 5.) * .42); }
    return s + uMoonCol * lit * pow(max(dot(r, uMoon), 0.), e) * (.3 + e * .045);
  }`;
const SKIN = /* glsl */`
  vec3 V = normalize(cameraPosition - vW), alb = vCol; float gloss = vMat.x, metal = vMat.y, px = length(fwidth(vW)); PRE
  vec3 T = normalize(cross(vec3(0., 1., .0001), N)), B = cross(N, T); vec2 q = vec2(dot(vW, T), dot(vW, B)), slope = vec2(0.);
  vec4 n0 = texture2D(uNoise, q * .21 + .3), n1 = texture2D(uNoise, q * 1.13), n2 = texture2D(uNoise, q * 3.7); float soft = 1. - gloss;
  alb *= mix(vec3(1.), vec3(.74, .78, .84) + .5 * n1.r, metal * .35 + soft * .45); alb *= .90 + .20 * n0.g; gloss *= .82 + .36 * n1.g;
  slope += (n2.rg - .5) * (.05 + .22 * soft) + (n1.rg - .5) * (.04 + .10 * soft);
  float mode = floor(vInk.z + .5); gx_ = dFdx(vInk.xy); gy_ = dFdy(vInk.xy);
  if (mode > .5) {
    vec4 k = inky(vInk.xy); float hx = 0., hy = 0.; if (mode > 1.5 && mode < 4.5) { vec2 e = max((abs(gx_) + abs(gy_)) * .7, vec2(1.1 / 2048.)); hx = inky(vInk.xy + vec2(e.x, 0.)).a - inky(vInk.xy - vec2(e.x, 0.)).a; hy = inky(vInk.xy + vec2(0., e.y)).a - inky(vInk.xy - vec2(0., e.y)).a; }
    if (mode > 4.5) { float s = fract(vInk.x * 3. + vInk.y * 3.), g = abs(s - .5) * 2.; k = vec4(0.); slope = vec2((s - .5) * .9, 0.); alb *= mix(1.15, .38, smoothstep(.55, 1., g)) * (.75 + .5 * n2.g); }
    else if (mode < 1.5) { float w = .72 + .5 * n2.b; alb = alb * (1. - k.a * w) + k.rgb * w; }
    else if (mode < 2.5) { slope += vec2(hx, hy) * 1.15; alb *= 1. - .30 * k.a; }
    else if (mode < 3.5) { slope -= vec2(hx, hy) * .30; alb = alb * (1. - k.a) + k.rgb * (.80 + .3 * n1.b); gloss *= 1. - .85 * k.a; }
    else { slope -= vec2(hx, hy) * 1.0; alb *= 1. - .35 * k.a; }
  }
  EXTRA
  vec3 G = N; N = normalize(N - T * slope.x - B * slope.y); float lit = max(dot(N, uMoon), 0.); if (dot(G, uMoon) > -.05) lit *= moonlit(vW, G); else lit = 0.;
  float nv = max(dot(N, V), 0.), rim = pow(1. - nv, 5.); vec3 F0 = mix(vec3(.045), alb, metal), F = F0 + (1. - F0) * rim * gloss;
  vec3 E = dome(N) + uMoonCol * lit * .5 + fire(vF0, vK, vW, N) + fire(vF1, vK, vW, N) + lantern(vW, N) + lamp(vW, N) + disc(vW, N);
  float sit = mix(.55, 1., smoothstep(0., .22, vO.y)); c = alb * E * (1. - metal * .88) * sit; if (gloss + metal > .09) c += shine(vW, N, V, gloss, lit) * F * mix(.35 + .65 * gloss, 1., metal);`;

export const skin = (pre = '', extra = '') => SKIN.replace('PRE', () => pre).replace('EXTRA', () => extra);

// The materials come before the shapes, so that the graphics driver can start on them
export function finishes(make) {
  const tInk = { value: null }, uniforms = { tInk }, attrs = 'attribute vec3 aCol, aInk; attribute vec2 aMat; varying vec3 vCol, vInk, vO; varying vec2 vMat;';
  const still = make({ attrs: attrs + 'attribute float aHome;', move: 'home = aHome; vCol = aCol; vMat = aMat; vInk = aInk; vO = vec3(0., aInk.z > 9. ? 0. : 1., 0.);', head: LOOK, surface: skin(), uniforms });
  const moving = make({ attrs, move: `home = ${by.entity.n.toFixed(1)}; vCol = aCol; vMat = aMat; vInk = aInk; vO = vec3(1.);`, head: LOOK, surface: skin(), uniforms });
  return { tInk, still, moving, coat: lacquer(make, by.soren.n, uniforms, LOOK, skin) };
}
export function objects({ tInk, still, moving, coat }, fig) {
  const ink = (tInk.value = writing());
  const parts = [], swaps = [], group = new THREE.Group(), stand = (kit, id, x, z, s, turnY, into = parts) => { const p = by[id], o = new THREE.Matrix4().compose(place(p, x, 0, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1), turnY), V(s, s, s)); for (const g of kit) { g.applyMatrix4(o); g.setAttribute('aHome', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(p.n), 1)); into.push(g); } return o; };
  const spot = { stele: ['cobol', 0.55, 1.75, 1.25, -0.80], bull: ['vox', 0.62, 1.70, 1.15, 1.28], eye: ['moon', 7.05, 1.70, 1.0, 0.10], jars: ['brain', 5.05, 1.0, 0.80, 0], clock: ['series', 8.65, 1.05, 1.5, 0], shards: ['news', 1.35, 0.72, 1.15, 0.05], rolls: ['core', 5.45, 0.62, 1.30, 0], scales: ['entity', 7.05, 1.65, 1.12, -0.80] };
  for (const k of ['stele', 'clock', 'shards', 'rolls']) stand(kits[k](), ...spot[k]);
  // The sculptures have a second, simpler version for when the camera is far away
  const swap = (near, far, at) => { for (const m of [near, far]) { m.frustumCulled = false; group.add(m); } far.castShadow = true; swaps.push({ near, far, at }); };
  for (const k of ['bull', 'eye', 'jars']) { const [id, x, z] = spot[k]; swap(...[fig.near, fig.far].map((f) => { const list = []; stand(kits[k](f), ...spot[k], list); return new THREE.Mesh(join(list), still); }), place(by[id], x, 1, z)); }
  { const o = GAUGE.o; for (const q of kits.gauge()) { q.applyMatrix4(o); q.setAttribute('aHome', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count), 1)); parts.push(q); } }
  stand([tiers(1.02, 1.06, [[0, 0], [0.10, 0], [0.12, 0.02], [0.12, 0.10], [0.25, 0.115], [0.27, 0.135]], M.granite)], 'soren', 4.1, 2.05, 1, 0.72);
  const base = stand(kits.stand(), ...spot.scales), scale = new THREE.Group(), arm = new THREE.Group(), pans = ['heart', 'feather'].map((k) => new THREE.Mesh(join(kits.pan(k)), moving)), beam = new THREE.Mesh(join(kits.beam()), pans[0].material);
  base.decompose(scale.position, scale.quaternion, scale.scale); arm.position.set(0, 2.47, 0.085); arm.add(beam); scale.add(arm, ...pans); for (const m of [beam, ...pans]) { m.castShadow = true; m.frustumCulled = false; }
  const weigh = (a) => { arm.rotation.z = a; pans.forEach((m, i) => { const s = i ? 1 : -1; m.position.set(s * 0.94 * Math.cos(a) + 0.04 * Math.sin(a), 2.47 + s * 0.94 * Math.sin(a) - 0.04, 0.085); }); }; weigh(0);
  const all = new THREE.Mesh(join(parts), still); all.castShadow = true; all.frustumCulled = false; group.add(all, scale);

  // The painted coffin, standing on a low base before the first temple
  const S = by.soren, box1 = coffin(coat, fig), foot = place(S, 4.1, 0, 2.05), turned = 0.72, tall = 2.9;
  for (const m of [box1.near, box1.far]) { m.position.set(foot.x, foot.y + 0.27, foot.z); m.scale.setScalar(tall); m.rotation.y = turned; } swap(box1.near, box1.far, foot);
  // Shows the full sculptures within 20 m of `eye`; without one, only the simple versions
  const detail = (eye) => { for (const s of swaps) { s.near.visible = !!eye && s.at.distanceTo(eye) < 20; s.far.visible = !s.near.visible; } }; detail(null);
  return { group, weigh, detail, dispose: () => { ink.dispose(); box1.dispose(); } };
}
