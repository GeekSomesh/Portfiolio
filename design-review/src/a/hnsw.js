// A small, real HNSW index (Malkov & Yashunin). Same structure Montas-AI implements in C++.
import { seeded } from '../shared/math.js';

const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

export class HNSW {
  constructor(vectors, { M = 4, efBuild = 24, seed = 1 } = {}) {
    this.M = M;
    this.v = vectors.map(norm);
    const rnd = seeded(seed), mL = 1 / Math.log(M);
    this.level = this.v.map(() => Math.min(2, Math.floor(-Math.log(rnd() || 1e-9) * mL)));
    this.links = this.v.map((_, i) => Array.from({ length: this.level[i] + 1 }, () => []));
    this.entry = -1; this.top = -1;
    this.v.forEach((_, i) => this.insert(i, efBuild));
  }
  dist(q, i) { this.touched?.add(i); let d = 0; const v = this.v[i]; for (let k = 0; k < q.length; k++) d += q[k] * v[k]; return 1 - d; }

  // Best-first search on one layer. `from` remembers who led us to each node, so the route can be drawn.
  layer(q, starts, ef, l) {
    const seen = new Set(starts.map((s) => s.i)), from = new Map();
    let open = [...starts], best = [...starts].sort((a, b) => a.d - b.d);
    while (open.length) {
      open.sort((a, b) => a.d - b.d);
      const c = open.shift();
      if (best.length >= ef && c.d > best[best.length - 1].d) break;
      for (const n of this.links[c.i][l] || []) {
        if (seen.has(n)) continue;
        seen.add(n);
        const d = this.dist(q, n);
        if (best.length < ef || d < best[best.length - 1].d) {
          from.set(n, c.i);
          open.push({ i: n, d }); best.push({ i: n, d });
          best.sort((a, b) => a.d - b.d); if (best.length > ef) best.pop();
        }
      }
    }
    return { best, from, seen };
  }
  insert(i, ef) {
    const q = this.v[i], L = this.level[i];
    if (this.entry < 0) { this.entry = i; this.top = L; return; }
    let ep = [{ i: this.entry, d: this.dist(q, this.entry) }];
    for (let l = this.top; l > L; l--) ep = this.layer(q, ep, 1, l).best;
    for (let l = Math.min(L, this.top); l >= 0; l--) {
      ep = this.layer(q, ep, ef, l).best;
      const cap = l === 0 ? this.M * 2 : this.M;
      for (const { i: n } of ep.slice(0, this.M)) {
        this.links[i][l].push(n); this.links[n][l].push(i);
        if (this.links[n][l].length > cap) {
          this.links[n][l] = this.links[n][l].map((m) => ({ m, d: this.dist(this.v[n], m) })).sort((a, b) => a.d - b.d).slice(0, cap).map((x) => x.m);
        }
      }
    }
    if (L > this.top) { this.top = L; this.entry = i; }
  }
  // accept: optional filter, so the thread can end on a project while skills still guide the way.
  search(raw, { k = 6, ef = 14, accept = () => true } = {}) {
    const q = norm(raw), t0 = performance.now();
    this.touched = new Set();
    let ep = [{ i: this.entry, d: this.dist(q, this.entry) }];
    const route = [{ l: this.top, i: this.entry }];
    const walk = (l, from, end, start) => {
      const chain = []; let n = end;
      while (n !== start && from.has(n)) { chain.unshift(n); n = from.get(n); }
      for (const i of chain) route.push({ l, i });
    };
    for (let l = this.top; l > 0; l--) {
      const start = ep[0].i, r = this.layer(q, ep, 1, l);
      ep = r.best; walk(l, r.from, ep[0].i, start);
      route.push({ l: l - 1, i: ep[0].i });
    }
    const start = ep[0].i;
    let r, wide = ef;                                    // widen until something acceptable is in reach
    do { r = this.layer(q, ep, wide, 0); wide *= 2; } while (!r.best.some((h) => accept(h.i)) && wide < this.v.length * 4);
    const hits = r.best.slice(0, k), goal = r.best.find((h) => accept(h.i)) || hits[0];
    walk(0, r.from, goal.i, start);
    return { goal, hits, route, touched: this.touched, evals: this.touched.size, ms: performance.now() - t0 };
  }
  edges(l) {
    const out = [];
    this.links.forEach((L, i) => (L[l] || []).forEach((j) => { if (i < j || !this.links[j][l]?.includes(i)) out.push([i, j]); }));
    return out;
  }
}

// Places the vectors on a sheet: stress majorisation, then a push so no two pins crowd each other.
export function flatten(vectors, { half = 4, gap = 1.05, seed = 5, pinned = 0.75 } = {}) {
  const v = vectors.map(norm), n = v.length, rnd = seeded(seed);
  const D = v.map((a) => v.map((b) => Math.pow(Math.max(0, 1 - a.reduce((s, x, k) => s + x * b[k], 0)), 0.7) * half * 1.9 + 0.25));
  let p = v.map(() => [(rnd() - 0.5) * half * 2, (rnd() - 0.5) * half * 2]);
  for (let it = 0; it < 240; it++) {
    p = p.map((pi, i) => {
      let x = 0, y = 0, w = 0;
      for (let j = 0; j < n; j++) if (j !== i) {
        const dx = pi[0] - p[j][0], dy = pi[1] - p[j][1], d = Math.hypot(dx, dy) || 1e-3, wij = 1 / (D[i][j] * D[i][j]);
        x += wij * (p[j][0] + (D[i][j] * dx) / d); y += wij * (p[j][1] + (D[i][j] * dy) / d); w += wij;
      }
      return [x / w, y / w];
    });
  }
  const m = Math.max(...p.flat().map(Math.abs)) || 1;
  p = p.map(([x, y]) => [(x / m) * half, (y / m) * half]);
  for (let it = 0; it < 260; it++) {
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const dx = p[i][0] - p[j][0], dy = p[i][1] - p[j][1], d = Math.hypot(dx, dy) || 1e-3;
      if (d < gap) { const s = ((gap - d) / d) * 0.32; p[i][0] += dx * s; p[i][1] += dy * s; p[j][0] -= dx * s; p[j][1] -= dy * s; }
    }
    for (const q of p) {
      q[0] = Math.max(-half, Math.min(half, q[0])); q[1] = Math.max(-half, Math.min(half, q[1]));
      const cx = half - Math.abs(q[0]), cy = half - Math.abs(q[1]);        // keep clear of the corner posts
      if (cx + cy < pinned) { q[0] *= 0.93; q[1] *= 0.93; }
    }
  }
  return p;
}
