// The Night Traveler's skeleton. His sculpture stands on guard; these bones lie inside it and let him crouch, leap, fall and land.
// Lengths are in his own height (1 is the top of his head), +x is his left, +z the way he faces.

// Where the joints lie in the sculpture (the same numbers as in tools/sculpt.mjs)
export const GUARD = { drop: 0, L: { arm: [[0.212, 0.644, 0.018], [0.272, 0.662, 0.137]], leg: [[0.076, 0.288, 0.050], [0.096, 0.048, 0.050], [0.122, 0.014, 0.140]] }, R: { arm: [[-0.202, 0.640, -0.026], [-0.230, 0.509, 0.018]], leg: [[-0.080, 0.286, -0.004], [-0.104, 0.048, -0.040], [-0.136, 0.014, 0.044]] } };
const HIPS = [0, 0.52, 0], WAIST = [0, 0.60, 0], NECK = [0, 0.845, -0.002], STAFF = [0.2822, 0.665, 0.1572], shoulder = (s) => [s * 0.134, 0.778, -0.006], hip = (s) => [s * 0.043, 0.500, 0];
export const [HIP, CHEST, HEAD, ARM_L, HAND_L, ARM_R, HAND_R, LEG_L, SHIN_L, FOOT_L, LEG_R, SHIN_R, FOOT_R, ROD] = Array(14).keys(), COUNT = 14;

const { sqrt, sin, cos, min, max, hypot } = Math, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, step = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// A turn as three columns, and a bone as a turn with the point that moves from `from` to `to`
const turn = ([x, y, z]) => { const a = cos(x), b = sin(x), c = cos(y), d = sin(y), e = cos(z), f = sin(z); return [[c * e + d * b * f, a * f, -d * e + c * b * f], [-c * f + d * b * e, a * e, d * f + c * b * e], [d * a, -b, c * a]]; };
const apply = (m, v) => [m[0][0] * v[0] + m[1][0] * v[1] + m[2][0] * v[2], m[0][1] * v[0] + m[1][1] * v[1] + m[2][1] * v[2], m[0][2] * v[0] + m[1][2] * v[1] + m[2][2] * v[2]], times = (m, n) => n.map((c) => apply(m, c)), back = (m) => [[m[0][0], m[1][0], m[2][0]], [m[0][1], m[1][1], m[2][1]], [m[0][2], m[1][2], m[2][2]]];
const bone = (r, from, to) => ({ r, t: sub(to, apply(r, from)) }), move = (b, v) => add(apply(b.r, v), b.t);
// The frame of a limb: along it, and the side it bends to
const frame = (d, side) => { const y = unit(d), z = unit(add(side, y, -dot(side, y))); return [cross(y, z), y, z]; }, bend = (a, j, b) => { const d = unit(sub(b, a)), v = sub(j, a); return unit(add(v, d, -dot(v, d))); };
const limb = (a, j, e, A, J, E) => { const s = bend(a, j, e), S = bend(A, J, E); return [[a, j, A, J], [j, e, J, E]].map(([p, q, P, Q]) => bone(times(frame(sub(Q, P), S), back(frame(sub(q, p), s))), p, P)); };
// The joint in the middle of a limb of lengths l1 and l2 that reaches from A towards E, bent to the side `way`; returns the joint and where the limb really ends
const reach = (A, E, l1, l2, way) => { const v = sub(E, A), d = min(hypot(...v), (l1 + l2) * 0.9985), u = unit(v), end = add(A, u, d), x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = sqrt(max(l1 * l1 - x * x, 1e-9)), s = unit(add(way, u, -dot(way, u))); return [add(add(A, u, x), s, h), end]; };

const REST = Object.entries({ L: 1, R: -1 }).map(([k, s]) => { const { arm: [e, w], leg: [q, a, t] } = GUARD[k], S = shoulder(s), H = hip(s); return { S, e, w, H, q, a, t, l: [hypot(...sub(e, S)), hypot(...sub(w, e)), hypot(...sub(q, H)), hypot(...sub(a, q))], elbow: bend(S, e, w), knee: bend(H, q, a), toe: sub(t, a) }; });
// One pose: hips: how far the hips are from their place; tilt, chest, head: turns (forward, round, sideways); for each side the wrist, where the elbow
// points, the ankle, where the knee points and where the toes point from the ankle; rod: turn of the staff; cape: sideways, back, how far it bends (below 0: it lies on a bent back and falls from there), where it starts
const pose = (o) => ({ hips: [0, 0, 0], tilt: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], rod: [0, 0, 0], wl: REST[0].w, el: REST[0].elbow, al: REST[0].a, kl: REST[0].knee, tl: REST[0].toe, wr: REST[1].w, er: REST[1].elbow, ar: REST[1].a, kr: REST[1].knee, tr: REST[1].toe, cape: [0.72, -0.69, 0.95, 0], ...o });
const STAND = pose({}), KEYS = [
  [0.00, STAND],
  // down, to gather strength
  [0.34, pose({ hips: [0.004, -0.158, -0.052], tilt: [0.30, 0, 0], chest: [0.36, -0.06, 0], head: [-0.46, 0, 0], wl: [0.300, 0.500, 0.070], el: [0.8, -0.1, -0.7], wr: [-0.262, 0.468, -0.225], er: [-0.6, 0.3, -0.7], kl: [0.32, 0, 1], kr: [-0.34, 0, 1], rod: [0.28, 0, -0.10], cape: [0.56, -0.83, -0.34, 0.84] })],
  // off: the body stretched like a bow, the free arm swung up
  [0.50, pose({ hips: [0, 0.050, 0.020], tilt: [-0.06, 0, 0], chest: [-0.20, 0.05, 0], head: [-0.14, 0, 0], wl: [0.318, 0.742, 0.125], el: [0.7, -0.6, -0.5], wr: [-0.215, 0.900, 0.205], er: [-0.7, -0.1, -0.5], al: [0.080, 0.036, -0.058], tl: [0.010, -0.092, 0.026], kl: [0.12, 0, 1], ar: [-0.074, 0.060, 0.010], tr: [-0.012, -0.086, 0.048], kr: [-0.15, 0, 1], rod: [0.10, 0, -0.30], cape: [0.50, -0.86, 0.34, 0.04] })],
  // highest point: one knee drawn up
  [0.98, pose({ hips: [0, 0.010, 0], tilt: [0.06, 0.10, -0.05], chest: [0.05, 0.10, -0.06], head: [0.02, 0, 0], wl: [0.350, 0.800, 0.060], el: [0.6, -0.8, -0.3], wr: [-0.318, 0.760, 0.105], er: [-0.6, -0.7, -0.4], al: [0.074, 0.122, -0.158], tl: [0.012, -0.074, -0.052], kl: [0.20, 0, 1], ar: [-0.092, 0.262, 0.058], tr: [-0.018, -0.082, 0.050], kr: [-0.24, 0.25, 1], rod: [-0.10, 0, -0.52], cape: [0.62, -0.78, 0.72, 0.55] })],
  // falling: knees bent, the cape drawn up behind him
  [1.62, pose({ hips: [0, 0.010, 0], tilt: [0.16, 0.05, 0.05], chest: [0.14, 0, 0.05], head: [0.20, 0, 0], wl: [0.352, 0.835, 0.030], el: [0.6, -0.8, -0.3], wr: [-0.332, 0.690, 0.060], er: [-0.6, -0.6, -0.5], al: [0.100, 0.170, -0.070], tl: [0.020, -0.066, 0.064], kl: [0.34, 0.1, 1], ar: [-0.108, 0.232, 0.018], tr: [-0.026, -0.060, 0.070], kr: [-0.34, 0.1, 1], rod: [-0.12, 0, -0.46], cape: [0.62, -0.78, 0.92, 1.70] })],
  // reaching for the ground
  [2.16, pose({ hips: [0, 0.000, 0], tilt: [0.08, 0, 0], chest: [0.10, 0, 0], head: [0.24, 0, 0], wl: [0.338, 0.770, 0.080], el: [0.7, -0.7, -0.3], wr: [-0.318, 0.640, 0.080], er: [-0.7, -0.4, -0.6], al: [0.098, 0.066, 0.052], tl: [0.022, -0.052, 0.078], kl: [0.30, 0, 1], ar: [-0.112, 0.082, -0.030], tr: [-0.030, -0.056, 0.074], kr: [-0.30, 0, 1], rod: [0, 0, -0.26], cape: [0.62, -0.78, 0.80, 1.95] })],
  // down: deep in the knees, one hand to the stone
  [2.44, pose({ hips: [0, -0.262, -0.046], tilt: [0.42, 0, 0], chest: [0.44, 0, 0.05], head: [-0.42, 0, 0], wl: [0.292, 0.468, 0.158], el: [0.8, 0.1, -0.6], wr: [-0.176, 0.120, 0.232], er: [-0.9, 0.2, -0.3], al: [0.106, 0.048, 0.076], kl: [0.42, 0, 1], ar: [-0.124, 0.070, -0.112], tr: [-0.026, -0.052, 0.076], kr: [-0.46, 0, 1], rod: [0, 0, 0], cape: [0.66, -0.75, 1.10, 0.95] })],
  [2.74, pose({ hips: [0, -0.206, -0.036], tilt: [0.32, 0, 0], chest: [0.34, 0, 0.04], head: [-0.34, 0, 0], wl: [0.288, 0.520, 0.148], el: [0.8, 0, -0.6], wr: [-0.200, 0.236, 0.196], er: [-0.9, 0.2, -0.4], al: [0.102, 0.048, 0.066], kl: [0.34, 0, 1], ar: [-0.116, 0.058, -0.082], tr: [-0.030, -0.044, 0.080], kr: [-0.38, 0, 1], cape: [0.66, -0.75, -0.30, 0.88] })],
  [3.34, STAND]];
export const OFF = 0.45, DOWN = 2.30, END = KEYS.at(-1)[0];                      // when his feet leave the ground, when they are back, when he stands again

const PARTS = Object.keys(STAND), mixed = {};
// The pose at second t. Speeds carry over from key to key, so he never stops in the air
export function posed(t) {
  let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++; const [t1, b] = KEYS[i], [t2, c] = KEYS[i + 1], [t0, a] = KEYS[i - 1] || [t1 - 1, b], [t3, d] = KEYS[i + 2] || [t2 + 1, c], h = t2 - t1, k = min(1, max(0, (t - t1) / h)), k2 = k * k, k3 = k2 * k, still = [i === 0, i === KEYS.length - 2];
  for (const p of PARTS) mixed[p] = b[p].map((v, n) => { const w = c[p][n], s = still[0] ? 0 : ((w - a[p][n]) / (t2 - t0)) * h, e = still[1] ? 0 : ((d[p][n] - v) / (t3 - t1)) * h; return (2 * k3 - 3 * k2 + 1) * v + (k3 - 2 * k2 + k) * s + (3 * k2 - 2 * k3) * w + (k3 - k2) * e; });
  return mixed;
}
// Writes the bones of a pose as matrices, column by column
export function skeleton(q, out) {
  const h = bone(turn(q.tilt), HIPS, add(HIPS, q.hips)), c = bone(times(h.r, turn(q.chest)), WAIST, move(h, WAIST)), n = bone(times(c.r, turn(q.head)), NECK, move(c, NECK)), all = [h, c, n];
  const sides = [[REST[0], q.wl, q.el], [REST[1], q.wr, q.er]].map(([r, w, e]) => { const S = move(c, r.S), [E, W] = reach(S, w, r.l[0], r.l[1], e); return limb(r.S, r.e, r.w, S, E, W); }), legs = [[REST[0], q.al, q.kl, q.tl], [REST[1], q.ar, q.kr, q.tr]].map(([r, a, k, t]) => { const H = move(h, r.H), [Q, A] = reach(H, a, r.l[2], r.l[3], k), two = limb(r.H, r.q, r.a, H, Q, A), side = [1, 0, 0], R = (v) => { const z = unit(v), x = unit(add(side, z, -dot(side, z))); return [x, cross(z, x), z]; }; return [...two, bone(times(R(t), back(R(r.toe))), r.a, A)]; });
  all.push(...sides[0], ...sides[1], ...legs[0], ...legs[1]); all.push(bone(turn(q.rod), STAFF, move(sides[0][1], STAFF)));
  all.forEach(({ r, t }, i) => out.set([...r[0], 0, ...r[1], 0, ...r[2], 0, ...t, 1], i * 16)); return out;
}

// Which bones carry a point of the sculpture, and how much each: up to four of them, 255 in all
const over = (p, a, j, b, soft) => { const n = unit(add(unit(sub(j, a)), unit(sub(b, j)))); return step(-soft, soft, dot(sub(p, j), n)); }, far = (p, a, b) => { const v = sub(b, a), t = min(1, max(0, dot(sub(p, a), v) / dot(v, v))); return hypot(...sub(p, add(a, v, t))); };
export function carry(P, tone) {
  const N = tone.length, ids = new Uint8Array(N * 4), ws = new Uint8Array(N * 4);
  for (let i = 0; i < N; i++) {
    const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], [x, y, z] = p, X = Math.abs(x), part = Math.round(tone[i] * 5), w = new Float32Array(COUNT), L = x > 0, r = REST[L ? 0 : 1], [arm, hand] = L ? [ARM_L, HAND_L] : [ARM_R, HAND_R], legs = (o) => { const l = step(-0.016, 0.016, x) * o; w[LEG_L] += l; w[LEG_R] += o - l; };
    if (hypot(x - STAFF[0], z - STAFF[2]) < 0.030 && part === 1 && !(y > 0.60 && y < 0.72 && z < 0.13) || (x > 0.24 && part === 1 && y > 0.98)) w[ROD] = 1;
    else if (part === 1 && x < -0.19 && y < 0.56) w[HAND_R] = 1;
    else if (part === 4 || part === 3 || (y > 0.845 && X < 0.13)) { const k = part === 3 ? step(0.755, 0.875, y) : step(0.835, 0.880, y); w[HEAD] = k; w[CHEST] = 1 - k; }
    else if (part === 2) { const down = step(0.565, 0.40, y), l = step(-0.075, 0.075, x); w[HIP] = 1 - down * 0.92; w[LEG_L] = down * 0.92 * l; w[LEG_R] = down * 0.92 * (1 - l); }
    else {
      const upper = far(p, r.S, r.e), lower = far(p, r.e, add(r.w, sub(r.w, r.e), 0.55)), a = min(upper, lower), inArm = part !== 1 || y < 0.70 || X > 0.142 ? step(0.066, 0.046, a) * step(0.098, 0.128, X + (y > 0.70 ? 0 : 0.012)) : 0;
      if (inArm > 0) { const out = step(-0.012, 0.050, dot(sub(p, r.S), unit(sub(r.e, r.S)))), k = over(p, r.S, r.e, r.w, 0.026); w[arm] = inArm * out * (1 - k); w[hand] = inArm * out * k; w[CHEST] = 1 - inArm * out; }
      else if (y < 0.52) { const k = over(p, r.H, r.q, r.a, 0.034), f = step(0.066, 0.034, y), t = step(0.515, 0.415, y), [leg, shin, foot] = L ? [LEG_L, SHIN_L, FOOT_L] : [LEG_R, SHIN_R, FOOT_R]; w[HIP] = 1 - t; if (y > 0.36) legs(t); else { w[leg] = t * (1 - k); w[shin] = t * k * (1 - f); w[foot] = t * k * f; } }
      else { const k = step(0.560, 0.665, y); w[CHEST] = k; w[HIP] = 1 - k; }
    }
    const top = [...w.keys()].sort((a, b) => w[b] - w[a]).slice(0, 4), sum = top.reduce((s, k) => s + w[k], 0) || 1; let left = 255; for (let n = 3; n >= 0; n--) { const v = n ? Math.round((w[top[n]] / sum) * 255) : left; ids[i * 4 + n] = top[n]; ws[i * 4 + n] = v; left -= v; }
  }
  return { ids, ws };
}
