// Lathe and joinery helpers: everything in the toy is turned, planed or bent from these.
import * as THREE from 'three';

export const LAC = { red: '#c2182a', yellow: '#f2a900', green: '#0f7a4b', blue: '#1b4aa0', orange: '#e35d14', black: '#1a1210', ivory: '#f0dcb4' };
const col = (c) => new THREE.Color(LAC[c] || c);

function finish(pos, nor, uv, clr, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
  g.setIndex(idx); return g;
}

// Parts run bottom to top along +y. Each part has its own colour, so bands stay crisp.
// line: straight taper | bead: round bulge | ease: S-curve | groove: a thin burnt line
export function turned(parts, { sides = 40, start = 0 } = {}) {
  const pos = [], nor = [], uv = [], clr = [], idx = []; let y = start;
  for (const [kind, h, r0, r1 = r0, c = 'red', bulge = 0] of parts) {
    const n = kind === 'line' || kind === 'groove' ? 1 : 14, k = col(c), base = pos.length / 3;
    const at = (t) => {
      let r = r0 + (r1 - r0) * t;
      if (kind === 'ease') r = r0 + (r1 - r0) * (t * t * (3 - 2 * t));
      if (kind === 'bead') r += bulge * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
      return [Math.max(r, 0.0005), y + h * t];
    };
    for (let i = 0; i <= n; i++) {
      let t = i / n; if (kind === 'bead') t = 0.5 - 0.5 * Math.cos(Math.PI * t);
      const [r, yy] = at(t), a = at(Math.max(0, t - 0.004)), b = at(Math.min(1, t + 0.004));
      let nr = b[1] - a[1], ny = -(b[0] - a[0]); if (h === 0) { nr = 0; ny = r1 < r0 ? 1 : -1; } const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
      for (let j = 0; j <= sides; j++) {
        const f = (j / sides) * Math.PI * 2, cs = Math.cos(f), sn = Math.sin(f);
        pos.push(cs * r, yy, sn * r); nor.push(cs * nr, ny, sn * nr); uv.push((j / sides) * 2, yy * 0.6); clr.push(k.r, k.g, k.b);
      }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const a = base + i * (sides + 1) + j, b = a + sides + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    y += h;
  }
  return finish(pos, nor, uv, clr, idx);
}

// Runs a flat profile along a path of frames { p, n, b }. Profile points are [across, up].
export function sweep(path, profile, colour = 'ivory', caps = true) {
  const pos = [], nor = [], uv = [], clr = [], idx = [], k = col(colour), v = new THREE.Vector3(), q = new THREE.Vector3();
  const put = (f, [x, u]) => v.copy(f.p).addScaledVector(f.b, x).addScaledVector(f.n, u);
  let run = 0; const dist = path.map((f, i) => (run += i ? f.p.distanceTo(path[i - 1].p) : 0));
  profile.forEach((a, j) => {
    const b = profile[(j + 1) % profile.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, base = pos.length / 3;
    path.forEach((f, i) => { for (const [e, w] of [[a, 0], [b, l]]) { put(f, e); pos.push(v.x, v.y, v.z); q.copy(f.b).multiplyScalar(nx).addScaledVector(f.n, ny).normalize(); nor.push(q.x, q.y, q.z); uv.push(dist[i] * 0.22, j * 0.13 + w * 0.6); clr.push(k.r, k.g, k.b); } });
    for (let i = 0; i < path.length - 1; i++) { const s = base + i * 2; idx.push(s, s + 1, s + 2, s + 1, s + 3, s + 2); }
  });
  if (caps) {
    const tri = THREE.ShapeUtils.triangulateShape(profile.map(([x, y]) => new THREE.Vector2(x, y)), []);
    for (const [f, o, dir] of [[path[0], path[1], -1], [path.at(-1), path.at(-2), 1]]) {
      const base = pos.length / 3, t = f.p.clone().sub(o.p).normalize();
      profile.forEach((e) => { put(f, e); pos.push(v.x, v.y, v.z); nor.push(t.x, t.y, t.z); uv.push(e[0] * 0.5, e[1] * 0.5); clr.push(k.r * 0.86, k.g * 0.82, k.b * 0.76); });
      for (const [a, b, c] of tri) idx.push(base + a, base + (dir > 0 ? c : b), base + (dir > 0 ? b : c));
    }
  }
  const g = finish(pos, nor, uv, clr, idx); return faceOut(g);
}

// Makes every triangle wind to match its normals, so nothing is culled by accident.
export function faceOut(g) {
  const p = g.attributes.position, n = g.attributes.normal, ix = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Vector3();
  for (let i = 0; i < ix.length; i += 3) {
    a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]).sub(a); c.fromBufferAttribute(p, ix[i + 2]).sub(a); m.fromBufferAttribute(n, ix[i]);
    if (b.cross(c).dot(m) < 0) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  }
  return g;
}

export const trough = (inner = 0.265, lip = 0.17) => { const o = inner + 0.085, c = 0.025; return [[-o + c, -0.12], [o - c, -0.12], [o, -0.12 + c], [o, lip - c], [o - c, lip], [inner + c, lip], [inner, lip - c], [inner, 0.035], [inner - 0.05, 0], [-inner + 0.05, 0], [-inner, 0.035], [-inner, lip - c], [-inner - c, lip], [-o + c, lip], [-o, lip - c], [-o, -0.12 + c]]; };

// Spheres settled in a bowl, for the hoppers and trays.
export function pile(count, r, radiusAt, rnd, floor) {
  const s = Array.from({ length: count }, (_, i) => new THREE.Vector3((rnd() - 0.5) * 0.8, floor + 0.3 + i * 0.12, (rnd() - 0.5) * 0.8)), d = new THREE.Vector3();
  for (let it = 0; it < 420; it++) {
    for (const a of s) a.y -= 0.022;
    for (let i = 0; i < count; i++) for (let j = i + 1; j < count; j++) { d.subVectors(s[i], s[j]); const l = d.length() || 1e-3; if (l < r * 2.02) { d.multiplyScalar(((r * 2.02 - l) / l) * 0.5); s[i].add(d); s[j].sub(d); } }
    for (const a of s) { if (a.y < floor + r) a.y = floor + r; const lim = Math.max(0.01, radiusAt(a.y) - r * 1.12), q = Math.hypot(a.x, a.z); if (q > lim) { a.x *= lim / q; a.z *= lim / q; a.y += (q - lim) * 0.35; } }
  }
  return s;
}
