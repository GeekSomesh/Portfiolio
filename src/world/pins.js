// Page text that stays on a point of the scene: temple names, star names, flood marks.
import * as THREE from 'three';

const v = new THREE.Vector3();
export class Pins {
  // Labels made here repeat what the page already says, so they are hidden from screen readers and the tab order.
  constructor(host, list) { if (host) { this.box = document.createElement('div'); this.box.className = 'pins'; this.box.setAttribute('aria-hidden', 'true'); this.box.style.visibility = 'hidden'; host.append(this.box); } this.list = list.map((p) => { const el = p.el || this.make(p); return { ax: 0, ay: 0.5, dx: 0, dy: 0, on: true, ...p, el }; }); this.a = -1; }
  make({ text, cls = '', click }) { const el = document.createElement(click ? 'button' : 'span'); el.className = 'pin ' + cls; el.textContent = text; if (click) { el.type = 'button'; el.tabIndex = -1; el.onclick = click; } this.box.append(el); return el; }
  measure() { const s = this.box?.style, was = s?.display; if (s) s.display = ''; for (const p of this.list) { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; } if (s) s.display = was; }
  // Hides names that would cover a more important one, or one of the points in `avoid` (the point of the same number is the name's own)
  thin(where, { left = 0, right = innerWidth, keep = () => false, avoid = [] } = {}) { const seen = []; for (const p of [...this.list].sort((a, b) => (keep(b) ? 9 : b.rank || 0) - (keep(a) ? 9 : a.rank || 0))) { const [x, y] = where(p), r = [x + p.dx - p.ax * p.w, y + p.dy - p.ay * p.h, p.w, p.h]; p.on = r[0] >= left && r[0] + r[2] <= right && !seen.some((q) => r[0] < q[0] + q[2] && q[0] < r[0] + r[2] && r[1] + 4 < q[1] + q[3] && q[1] + 4 < r[1] + r[3]) && !avoid.some(([ax, ay], i) => this.list[i] !== p && ax > r[0] - 5 && ax < r[0] + r[2] + 5 && ay > r[1] + 1 && ay < r[1] + r[3] - 1); if (p.on) seen.push(r); } }
  spot(p, camera, w, h) { v.copy(p.at); if (p.far) v.add(camera.position); v.project(camera); return [(v.x * 0.5 + 0.5) * w, (0.5 - v.y * 0.5) * h, v.z < 1]; }
  // The name under a point of the window, as this camera would show it
  under(x, y, camera, w, h) { return this.list.find((p) => { const [a, b, front] = this.spot(p, camera, w, h), l = a + p.dx - p.ax * p.w, t = b + p.dy - p.ay * p.h; return front && p.w && x >= l && x <= l + p.w && y >= t && y <= t + p.h; }); }
  // While the view leans in (a: how far), names other than the chosen one fade before they reach the words, the top bar or the side index
  keep(a, chosen, left, top, right) { if (this.a <= 0) return; for (const p of this.list) { const s = p.id === chosen ? 1 : 1 - a * (1 - Math.max(0, Math.min(1, 1 + Math.min(p.x - left, p.y - top, right - p.x - p.w) / 16))); if (s !== p._s) { p._s = s; p.el.style.opacity = s.toFixed(2); p.el.style.pointerEvents = s < 0.5 ? 'none' : ''; } } }
  // `low`: names further down than this are left out
  draw(camera, w, h, a, low = h) {
    if (a < 0.01) { if (this.a !== 0) { this.a = 0; if (this.box) this.box.style.display = 'none'; } return; }
    if (this.a <= 0 && this.box) { this.box.style.display = ''; this.box.style.visibility = ''; } if (!this.list[0].w) this.measure();
    this.a = a; if (this.box) { this.box.style.opacity = a; this.box.classList.toggle('touch', a > 0.6); }
    for (const p of this.list) { const [x, y, front] = this.spot(p, camera, w, h), ahead = front && y < low; p.x = x + p.dx - p.ax * p.w; p.y = y + p.dy - p.ay * p.h; p.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`; if (p.on !== p._on || ahead !== p._ah) { p._on = p.on; p._ah = ahead; p.el.style.visibility = p.on && ahead ? '' : 'hidden'; } }
  }
}
