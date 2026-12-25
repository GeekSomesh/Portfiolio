// A marble's whole journey as positions over time. Built once, then every marble replays it with an offset.
import * as THREE from 'three';

export class Run {
  constructor(p, step = 1 / 90) { this.step = step; this.at = [p.clone()]; this.marks = {}; this.v = 0; }
  get end() { return this.at[this.at.length - 1]; }
  get t() { return (this.at.length - 1) * this.step; }
  mark(name) { this.marks[name] = this.t; return this; }
  push(p) { this.at.push(p.clone()); }
  roll(to, { g = 15, from = 0.5, max = 7.5 } = {}) {
    const a = this.end.clone(), L = a.distanceTo(to), acc = Math.max(0.9, (5 / 7) * g * ((a.y - to.y) / L)), p = new THREE.Vector3(); let s = 0, v = from;
    while (s < L) { v = Math.min(max, v + acc * this.step); s += v * this.step; this.push(p.lerpVectors(a, to, Math.min(1, s / L))); }
    this.v = v; return this;
  }
  // Leaves the end of a ramp, lands on the next one, with one small bounce.
  fall(to, { g = 30, bounce = 0.13 } = {}) {
    const a = this.end.clone(), h = Math.max(0.05, a.y - to.y), T = Math.sqrt((2 * h) / g), n = Math.max(2, Math.round(T / this.step)), p = new THREE.Vector3();
    for (let i = 1; i <= n; i++) { const t = i / n; p.set(a.x + (to.x - a.x) * t, a.y - h * t * t, a.z + (to.z - a.z) * Math.min(1, t * 1.3)); this.push(p); }
    if (bounce) { const m = Math.round(0.17 / this.step); for (let i = 1; i <= m; i++) { const t = i / m; p.copy(to); p.y += bounce * 4 * t * (1 - t); this.push(p); } }
    return this;
  }
  arc(to, up = 1.5, g = 15) {                                    // a hop: leaves with a little upward speed, comes down on `to`
    const a = this.end.clone(), h = a.y - to.y, T = (up + Math.sqrt(up * up + 2 * g * h)) / g, n = Math.max(2, Math.round(T / this.step)), p = new THREE.Vector3();
    for (let i = 1; i <= n; i++) { const t = (i / n) * T; p.lerpVectors(a, to, i / n); p.y = a.y + up * t - (g * t * t) / 2; this.push(p); }
    return this;
  }
  helix(c, R, a0, laps, drop, { from = 1.2, max = 5.2, acc = 1.6 } = {}) {
    const y0 = this.end.y, L = Math.hypot(2 * Math.PI * R * laps, drop), p = new THREE.Vector3(); let s = 0, v = from; this.laps = [];
    while (s < L) { v = Math.min(max, v + acc * this.step); s += v * this.step; const t = Math.min(1, s / L), f = a0 + t * laps * Math.PI * 2; if (Math.floor(t * laps + 1e-6) > this.laps.length) this.laps.push(this.t); this.push(p.set(c.x + Math.cos(f) * R, y0 - drop * t, c.z + Math.sin(f) * R)); }
    this.v = v; return this;
  }
  sample(t, out) { const x = Math.min(Math.max(t / this.step, 0), this.at.length - 1.001), i = Math.floor(x); return out.lerpVectors(this.at[i], this.at[i + 1], x - i); }
}
