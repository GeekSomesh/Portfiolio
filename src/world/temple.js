// Builds the ten temples: battered walls, torus rolls and cavetto cornices, doors, terraces and steps.
import * as THREE from 'three';
import { CAP, RING, TOWER, pieces, place } from './plan.js';

// What a face carries, for the stone shader. aFace: carving page u, v, kind, home temple. aWall: distance along the wall and height, for the courses.
export const KIND = { plain: 0, carved: 1, ribs: 2, rope: 3, inside: 4, paved: 5 };

class Mason {
  constructor() { this.pos = []; this.nor = []; this.wall = []; this.face = []; }
  begin(p) { this.p = p; this.nm = new THREE.Matrix3().getNormalMatrix(p.m); }
  tri(a, b, c) { for (const q of [a, b, c]) { const v = q.v.clone().applyMatrix4(this.p.m), n = q.n.clone().applyMatrix3(this.nm).normalize(); this.pos.push(v.x, v.y, v.z); this.nor.push(n.x, n.y, n.z); this.wall.push(...q.w); this.face.push(q.f[0], q.f[1], q.f[2], this.p.n); } }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  done() { const g = new THREE.BufferGeometry(); for (const [k, d, n] of [['position', this.pos, 3], ['normal', this.nor, 3], ['aWall', this.wall, 2], ['aFace', this.face, 4]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, n)); return g; }
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// A block made of rectangular cross-sections stacked along a profile of [height, inset, kind of the band above it].
// `paint(side, t, y, along)` returns the carving page position for a point, or nothing for plain stone.
function loft(b, [x0, x1], [z0, z1], prof, { sides = 'frbl', div = {}, paint, top = 'flat' } = {}) {
  const seg = prof.slice(1).map((q, i) => { const p = prof[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; });
  const at = (i, j) => { const s = seg[i], o = seg[j]; if (!o) return s; const d = s[0] * o[0] + s[1] * o[1]; if (d < 0.62) return s; const l = Math.hypot(s[0] + o[0], s[1] + o[1]); return [(s[0] + o[0]) / l, (s[1] + o[1]) / l]; };
  const side = { f: [V(0, 0, 1), (t, i) => V(x0 + i + (x1 - x0 - 2 * i) * t, 0, z1 - i), x1 - x0], r: [V(1, 0, 0), (t, i) => V(x1 - i, 0, z1 - i - (z1 - z0 - 2 * i) * t), z1 - z0], b: [V(0, 0, -1), (t, i) => V(x1 - i - (x1 - x0 - 2 * i) * t, 0, z0 + i), x1 - x0], l: [V(-1, 0, 0), (t, i) => V(x0 + i, 0, z0 + i + (z1 - z0 - 2 * i) * t), z1 - z0] };
  for (const s of sides) {
    const [h, p, w] = side[s], n = div[s] || 1;
    for (let j = 0; j < seg.length; j++) for (let c = 0; c < n; c++) {
      const [lo, hi] = [prof[j], prof[j + 1]], kind = lo[2] ?? KIND.carved, nl = at(j, j - 1), nh = at(j, j + 1), cum = [0, 1];
      const mk = (e, r, m) => { const t = (c + e) / n, q = r ? hi : lo, v = p(t, q[1]); v.y = q[0]; const f = kind === KIND.ribs ? [t * w, (q[0] - (prof.find((z) => z[2] === KIND.ribs)?.[0] ?? 0)), kind] : kind === KIND.rope ? [t * w, cum[r], kind] : kind === KIND.plain ? [0, 0, kind] : (paint?.(s, e, q[0], c) ?? [0, 0, KIND.plain]); return { v, n: V(h.x * m[0], m[1], h.z * m[0]), w: [t * w, q[0]], f }; };
      b.quad(mk(0, 0, nl), mk(1, 0, nl), mk(1, 1, nh), mk(0, 1, nh));
    }
  }
  const [y, i] = prof.at(-1), up = V(0, 1, 0), flat = (a, c, d, e, h, n = up, k = KIND.plain) => { const f = [0, 0, k], q = [V(a, h, e), V(c, h, e), V(c, h, d), V(a, h, d)].map((v) => ({ v, n, w: [v.x, v.z], f })); b.quad(...q); };
  if (top === 'flat') flat(x0 + i, x1 - i, z0 + i, z1 - i, y);
  if (top === 'roof') {                                                     // a parapet round a sunken roof
    const e = 0.22, d = 0.42, X0 = x0 + i, X1 = x1 - i, Z0 = z0 + i, Z1 = z1 - i;
    flat(X0, X1, Z1 - e, Z1, y); flat(X0, X1, Z0, Z0 + e, y); flat(X0, X0 + e, Z0 + e, Z1 - e, y); flat(X1 - e, X1, Z0 + e, Z1 - e, y); flat(X0 + e, X1 - e, Z0 + e, Z1 - e, y - d);
    const wall = (a, c, n) => b.quad(...[[a, y - d], [c, y - d], [c, y], [a, y]].map(([q, h]) => ({ v: V(q.x, h, q.z), n, w: [q.x + q.z, h], f: [0, 0, 0] })));
    const A = V(X0 + e, 0, Z0 + e), B = V(X1 - e, 0, Z0 + e), C = V(X1 - e, 0, Z1 - e), D = V(X0 + e, 0, Z1 - e); wall(A, B, V(0, 0, 1)); wall(B, C, V(-1, 0, 0)); wall(C, D, V(0, 0, -1)); wall(D, A, V(1, 0, 0));
  }
}
// Batter, torus roll, cavetto cornice and fillet, measured from the shape of real pylons.
const crown = (y0, y1, { batter = 0, roll = 0.075, cav = 0.62, fil = 0.3, out = 0.36, base = 0 } = {}) => {
  const t = base + batter, yw = y1 - fil - cav - roll * 2, P = [[y0, base, KIND.carved], [yw, t, KIND.rope]];
  for (let i = 1; i <= 5; i++) { const a = (i / 6) * Math.PI; P.push([yw + roll * (1 - Math.cos(a)), t - roll * Math.sin(a), KIND.rope]); }
  P.push([yw + 2 * roll, t, KIND.ribs]);
  for (let i = 1; i <= 6; i++) { const a = (i / 6) * Math.PI * 0.5; P.push([yw + 2 * roll + cav * Math.sin(a) , t - out * (1 - Math.cos(a)), KIND.ribs]); }
  P.at(-1)[2] = KIND.plain; P.push([y1 - fil, t - out - 0.03, KIND.plain], [y1, t - out - 0.03]);
  return P;
};
const strips = 7;                                                           // carved strips available on the wall page

// An outline pushed back into a solid, with a rounded edge. The front carries its own carving page.
function solid(b, p, page) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(p.poly), { depth: p.deep - 0.16, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelOffset: -0.08, bevelSegments: 2, curveSegments: 1 }).translate(0, 0, -p.deep + 0.08);
  const P = g.attributes.position, N = g.attributes.normal, at = (i) => V(P.getX(i), P.getY(i), P.getZ(i)); let run = 0;
  // Walls get smooth normals where the outline curves gently
  const key = (v) => `${v.x.toFixed(2)},${v.y.toFixed(2)},${v.z.toFixed(2)}`, sum = new Map();
  for (let i = 0; i < P.count; i++) { const q = key(at(i)), n = V(N.getX(i), N.getY(i), N.getZ(i)); if (!sum.has(q)) sum.set(q, []); sum.get(q).push(n); }
  const smooth = (v, n) => { const s = V(0, 0, 0); for (const m of sum.get(key(v))) if (m.dot(n) > 0.82) s.add(m); return s.normalize(); };
  for (let i = 0; i < P.count; i += 3) {
    const tri = [0, 1, 2].map((j) => { const v = at(i + j), n = V(N.getX(i + j), N.getY(i + j), N.getZ(i + j)), front = n.z > 0.9, flat = Math.abs(n.y) > 0.7; return { v, n: front || n.z < -0.9 ? n : smooth(v, n), w: front || n.z < -0.9 ? [v.x, v.y] : flat ? [v.x, v.z] : [-v.z + run, v.y], f: front ? [page[0] + v.x, page[1] + v.y, KIND.carved] : [0, 0, KIND.plain] }; });
    b.tri(...tri);
  }
}
const block = (b, x0, x1, y0, y1, z0, z1, kind = 0, sides = 'frbl') => loft(b, [x0, x1], [z0, z1], [[y0, 0], [y1, 0]], { sides, paint: () => [0, 0, kind], top: 'flat' });

function door(b, p, x, w, h) {
  const j = w * 0.2, z = 0.2;
  block(b, x - w / 2 - j, x - w / 2, 0, h, -0.3, z); block(b, x + w / 2, x + w / 2 + j, 0, h, -0.3, z);
  loft(b, [x - w / 2 - j - 0.03, x + w / 2 + j + 0.03], [-0.3, z + 0.03], crown(h, h + w * 0.72, { roll: 0.035, cav: w * 0.24, fil: w * 0.1, out: 0.13 }).map((q, i) => (i ? q : [q[0], q[1], KIND.plain])));
  const n = V(0, 0, 1); b.quad(...[[0, 0], [1, 0], [1, 1], [0, 1]].map(([s, t]) => ({ v: V(x + (s - 0.5) * w, t * h, 0.015), n, w: [s * w, t * h], f: [s - 0.5, t, KIND.inside] })));
}

export function build(pages) {
  const b = new Mason(), fires = [], doors = [];
  for (const p of pieces) {
    b.begin(p); const t = CAP * 0.034, floor = (-0.35 - p.base) / p.k, [bx0, bx1] = p.body, [fx0, fx1] = p.foot;
    const wall = (first) => ({ paint: (s, e, y, c) => { const i = (first + c + { f: 0, r: 1, b: 3, l: 4 }[s]) % strips; return [pages.strip[0] + (i + 0.02 + e * 0.96) * pages.strip[2], pages.strip[1] + y, KIND.carved]; }, div: { r: Math.max(1, Math.round(p.deep / 2.8)), l: Math.max(1, Math.round(p.deep / 2.8)) }, top: 'roof' });
    const beam = (x0, x1, y0, y1, sides) => loft(b, [x0, x1], [-p.deep, 0.06], crown(y0, y1, { cav: 0.42, fil: 0.2, out: 0.24, roll: 0.055 }), { sides, paint: (s, e, y) => [pages.frieze[0] + e * (s === 'f' ? x1 - x0 : p.deep), pages.frieze[1] + y - y0, KIND.carved] }, y0 > 0.5 && under(x0, x1, y0));
    const under = (x0, x1, y) => b.quad(...[[x0, -p.deep], [x1, -p.deep], [x1, 0.06], [x0, 0.06]].map(([x, z]) => ({ v: V(x, y, z), n: V(0, -1, 0), w: [x, z], f: [0, 0, KIND.plain] })));
    if (p.shape === 'S') solid(b, p, pages.S);
    else if (p.shape === 'O') solid(b, p, pages.O);
    else if (p.shape === 'V') solid(b, p, pages.V);
    else if (p.shape === 'tower') loft(b, [bx0, bx1], [-p.deep, 0], crown(0, CAP, { batter: t }), wall({ news: 0, series: 2, core: 5 }[p.id]));
    else if (p.shape === 'E') {
      const X = CAP * 0.8, s = TOWER.E * CAP; loft(b, [0, s], [-p.deep, 0], crown(0, CAP, { batter: t }), wall(3));
      beam(s - 0.5, X, -0.01, 0.215 * CAP, 'frb'); beam(s - 0.5, X - 0.1 * CAP, 0.4 * CAP, 0.605 * CAP, 'frb'); beam(s - 0.5, X - 0.015 * CAP, 0.785 * CAP, CAP, 'frb');
    } else if (p.shape === 'H') {
      const s = TOWER.H * CAP, X = (1 - TOWER.H + 0.13) * CAP; loft(b, [0, s], [-p.deep, 0], crown(0, CAP, { batter: t }), wall(6));
      beam(s - 0.4, X, 0.36 * CAP, 0.62 * CAP, 'frb');
    }
    // Terrace, with steps going down into the flood
    const tx0 = fx0 - 1.3, tx1 = fx1 + 1.3, tz = 2.7;
    loft(b, [tx0, tx1], [-p.deep - 0.9, tz], [[floor, 0], [0, 0]], { paint: () => [0, 0, KIND.paved], top: 'none' });
    { const n = V(0, 1, 0); b.quad(...[[tx0, tz], [tx1, tz], [tx1, -p.deep - 0.9], [tx0, -p.deep - 0.9]].map(([x, z]) => ({ v: V(x, 0, z), n, w: [x, z], f: [0, 0, KIND.paved] }))); }
    // Doors, and a brazier on each side
    const w = { S: 1.05, O: 0.95, V: 0.72, tower: 1.0, E: 0.95, H: 1.15 }[p.shape], h = { S: 1.28, O: 1.12, V: 1.35, tower: 1.9, E: 1.35, H: 2.1 }[p.shape], x = { S: (bx0 + bx1) / 2 + 0.25, O: p.id === 'montas' ? 3.35 : 5.05, V: (fx0 + fx1) / 2, tower: (bx0 + bx1) / 2, E: 1.3, H: (TOWER.H * CAP) / 2 }[p.shape];
    door(b, p, x, w, h); doors.push({ p, x, w, h });
    const spots = { S: [0.75, 5.75], O: p.id === 'montas' ? [1.55, 4.2] : [4.2, 5.95], V: [fx0 - 0.75, fx1 + 0.75], tower: [bx0 + 0.12, bx1 - 0.12], E: [0.1, 5.9], H: [0.1, TOWER.H * CAP + 0.35] }[p.shape];
    spots.forEach((q, i) => { const z = p.shape === 'H' && i ? -0.6 : 1.55; fires.push({ p, home: p.n, slot: i, at: place(p, q, 0.86, z), foot: place(p, q, 0, z), k: p.k }); });
  }
  return { geometry: b.done(), fires, doors };
}
