// Picks how much of its full size the scene is drawn at. While the view rests it is all of it, as long as the computer still manages the frames of a film.
// On the way between two stops, where nobody looks closely, it gives way sooner. The two are learnt separately and from many frames without the slowest,
// so a hitch, or the busy seconds while the site loads, change nothing.
const MANY = 16;

class Gear {
  constructor(goal, floor) { Object.assign(this, { goal, floor, k: 1, top: 1, wait: 0, skip: 0, hold: 0, vain: 0, from: null, list: [], ms: 0 }); }
  add(ms) {
    if (this.skip-- > 0) return; this.skip = 0; this.list.push(ms); if (this.list.length < MANY) return;
    const mid = this.list.sort((a, b) => a - b).slice(2, -2), now = (this.ms = mid.reduce((s, v) => s + v, 0) / mid.length); this.list = [];
    // A smaller picture that is no faster means that something else holds the rate, a battery saver for one. Then the full picture comes back for good
    if (this.from) { const helped = this.from.ms / now > 1 + ((this.from.k / this.k) ** 2 - 1) * 0.2; this.from = null; if (helped) this.vain = 0; else if (++this.vain > 1) { this.k = this.top = 1; this.vain = 0; this.hold = 1e9; } }
    if (this.hold-- > 0) return; this.hold = 0;
    if (now > this.goal * 1.12 && this.k > this.floor) { this.from = { ms: now, k: this.k }; this.top = this.k; this.wait = 14; this.set(this.k * Math.min(0.95, Math.max(0.8, Math.sqrt(this.goal / now)))); }
    else if (now < this.goal * 0.94 && this.k < 1) { const up = this.k * 1.05; if (up < this.top * 0.99 || --this.wait < 0) { this.set(up); if (this.k >= this.top) this.wait = 14; } }
  }
  set(k) { this.k = Math.min(1, Math.max(this.floor, k)); this.skip = 2; }
}

export class Pace {
  // `rest` and `sail`: milliseconds a frame may take before the picture gets smaller
  constructor({ rest = 36, sail = 19 } = {}) { this.rest = new Gear(rest, 0.5); this.sail = new Gear(sail, 0.7); this.k = 1; this.calm = 9; this.born = 0; this.crawl = 0; this.fixed = false; }
  // Called once a frame. moving: the camera is on its way. Returns the size to draw at
  step(ms, moving, dt) {
    this.crawl = ms > 130 && ms < 1e3 && this.born > 2.5 ? this.crawl + 1 : 0; const was = this.calm; this.calm = moving ? 0 : this.calm + dt; this.born += dt; const gear = this.calm > 0.14 ? this.rest : this.sail;
    if ((was > 0.14) !== (this.calm > 0.14)) gear.skip = Math.max(gear.skip, 2);
    if (this.fixed) return this.k; if (this.born > 2.5 && ms < 250) gear.add(ms);
    const by = gear.k - this.k; this.k = moving || Math.abs(by) < 0.02 ? gear.k : this.k + by * 0.35; return this.k;
  }
  // Twenty frames in a row of more than an eighth of a second, whatever the size: this computer cannot do it
  get stuck() { return this.crawl > 20 && !this.fixed; }
  // Still growing back to its full size
  get settled() { return this.fixed || this.k === (this.calm > 0.14 ? this.rest : this.sail).k; }
}
