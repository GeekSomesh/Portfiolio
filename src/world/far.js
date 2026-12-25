// Everything between the temples and the horizon: the desert shore, pyramids built in courses, ruins, sandbanks, palms, reeds.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seeded, lerp } from './math.js';
import { ground, shore, PYRAMIDS, PAD, vn } from './land.js';

export function desert(make) {
  const near3 = PYRAMIDS.slice(0, 3).map(([x, z, H, turn]) => `sh *= 1. - .92 * lies(L, p - vec3(${x.toFixed(1)}, ${(PAD - 1.5).toFixed(1)}, ${z.toFixed(1)}), ${H.toFixed(1)}, ${Math.sin(turn).toFixed(4)}, ${Math.cos(turn).toFixed(4)});`).join(' ');
  return make({ attrs: 'attribute vec2 aTone; varying vec2 vTone;', move: 'vTone = aTone;', head: /* glsl */`varying vec2 vTone;
    // How much of the way to the moon runs through a pyramid
    float lies(vec3 L, vec3 p, float H, float s, float c){ float B = H / 1.272; vec3 q = vec3(p.x * c - p.z * s, p.y, p.x * s + p.z * c), m = vec3(L.x * c - L.z * s, L.y, L.x * s + L.z * c); float lo = 0., hi = 1e5, k = B / H, a0 = q.y * k - B, b0 = m.y * k; for (int i = 0; i < 4; i++) { float o = i < 2 ? (i == 0 ? q.x : -q.x) : (i == 2 ? q.z : -q.z), d = i < 2 ? (i == 0 ? m.x : -m.x) : (i == 2 ? m.z : -m.z), a = a0 + o, b = b0 + d; if (b > 0.) hi = min(hi, -a / b); else lo = max(lo, a / -b); } return smoothstep(-1., 9., hi - lo); }`,
    surface: /* glsl */`
      vec3 p = vW, V = normalize(cameraPosition - vW), alb; float far = length(cameraPosition - vW), sh = 1.; vec4 n0 = texture2D(uNoise, p.xz * .0065), n1 = texture2D(uNoise, p.xz * vec2(.031, .052) + .2), n2 = texture2D(uNoise, p.xz * vec2(.16, .42));
      // The desert takes its light a little from the side and low, so that every slope shows; close by it is the moon itself
      float wide = smoothstep(120., 220., far); vec3 L = normalize(mix(uMoon, normalize(vec3(uMoon.x * .57 - uMoon.z * .82, uMoon.y * .62 + .07, uMoon.z * .57 + uMoon.x * .82)), wide));
      vec3 cool = uMoonCol * vec3(.91, .95, 1.03), bounce = (cool * vec3(.034, .030, .025) + uHor * .5) * (.55 - .45 * N.y);
      if (vTone.y < .5) {
        alb = vec3(.54, .405, .26) * (.70 + .36 * n0.r + .24 * n1.b); float fine = smoothstep(420., 60., far); N = normalize(N * vec3(1.7, 1., 1.7) + vec3(n1.r - .5, 0., n1.g - .5) * .42 + vec3(n2.r - .5, 0., n2.g - .5) * .70 * fine);
        float wet = smoothstep(.42, .05, p.y + (n1.r - .5) * .35); alb *= mix(1., .30, wet); if (far > 170.) { ${near3} } else sh *= moonlit(vW, vec3(0., 1., 0.));
        c = alb * (dome(N) + bounce + cool * max(dot(N, L), 0.) * .46 * sh + lantern(vW, N) + disc(vW, N)); c += skyBase(reflect(-V, normalize(mix(N, vec3(0., 1., 0.), .85)))) * wet * (.03 + .6 * pow(1. - max(V.y, 0.), 5.));
      } else {
        float s = dot(p.xz, vec2(N.z, -N.x)) * step(N.y, .5) + (p.x + p.z) * step(.5, N.y); vec4 b = texture2D(uNoise, vec2(s * .052, p.y * .085)), f = texture2D(uNoise, vec2(s * .0085, p.y * .013));
        alb = vec3(.50, .395, .27) * vTone.x * (.72 + .12 * b.r + .44 * f.g); if (vTone.y > 1.5) { alb = vec3(.66, .585, .47) * vTone.x * (.82 + .26 * f.r); N = normalize(N + vec3(0., (b.g - .5) * .10, 0.)); } else N = normalize(N + vec3(0., .62, 0.) * step(N.y, .5) + vec3(b.r - .5, b.b - .5, b.g - .5) * .26);
        c = alb * (dome(N) + bounce * 1.6 + cool * max(dot(N, L), 0.) * .62); if (vTone.y > 1.5) c += cool * .10 * pow(max(dot(reflect(-V, N), L), 0.), 14.); }` });
}

// One surface with a kind per point: 0 sand, 1 rough stone, 2 polished casing. aTone: brightness, kind.
export function horizon(material) {
  const g = [], add = (pos, nor, tone, idx) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); q.setAttribute('aTone', new THREE.Float32BufferAttribute(tone, 2)); q.setIndex(idx || [...Array(pos.length / 3).keys()]); g.push(q); };
  const sheet = (at, nx, nz, keep, e) => {                                  // a grid laid over the ground
    const pos = [], nor = [], tone = [], idx = []; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const [x, z] = at(i / nx, j / nz), h = ground(x, z), s = e(z), a = ground(x + s, z) - ground(x - s, z), b = ground(x, z + s) - ground(x, z - s), l = Math.hypot(a, 2 * s, b); pos.push(x, h, z); nor.push(-a / l, (2 * s) / l, -b / l); tone.push(1, 0); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (keep([a, b, c, d].map((k) => pos[k * 3 + 1]))) idx.push(a, b, c, b, d, c); } add(pos, nor, tone, idx); };
  // The shore, finest where sand meets water, then the banks among the temples
  sheet((u, v) => { const x = Math.sign(u - 0.5) * Math.pow(Math.abs(u - 0.5) * 2, 1.7) * 1500; return [x, shore(x) + 95 - Math.pow(v, 1.9) * 1500]; }, 170, 92, (h) => Math.max(...h) > -0.4, (z) => (z > -330 ? 1.6 : 4));
  sheet((u, v) => [-108 + 222 * u, -52 - 100 * v], 150, 68, (h) => Math.max(...h) > -0.25, () => 0.5);

  // A pyramid in courses: every course is a row of blocks, each set in a little differently, corners worn away
  const pyramid = (cx, cz, H, turn, cased, seed) => {
    const r = seeded(seed), B = H / 1.272, n = Math.max(9, Math.round(H / (H > 150 ? 3.5 : H > 60 ? 4.0 : 2.4))), hc = H / n, pos = [], nor = [], tone = [], away = Math.atan2(-cx, -cz - 70), quad = (a, b, c, d, m, t, k) => { for (const p of [a, b, c, a, c, d]) { pos.push(...p); nor.push(...m); tone.push(t, k); } };
    for (let q = 0; q < 4; q++) {
      const a = turn + (q * Math.PI) / 2, nx = Math.sin(a), nz = Math.cos(a); if (nx * Math.sin(away) + nz * Math.cos(away) < -0.12) continue; const P = (s, y, d) => [cx + nx * d + nz * s, PAD - 1.5 + y, cz + nz * d - nx * s], sl = Math.hypot(B, H), up = [nx * (H / sl), B / sl, nz * (H / sl)], flat = [nx, 0, nz], back = (1.3 * B) / n;
      quad(P(-B, 0, B - back), P(B, 0, B - back), P(0, H, -back), P(0, H, -back), flat, 0.52, 1);
      for (let k = 0; k < (H > 60 ? 46 : 12); k++) { const x = (r() * 2 - 1) * B * 1.02, d = B + 1 + r() * r() * B * 0.10, w = hc * (0.3 + r() * 0.75), h = hc * (0.2 + r() * 0.6), q0 = P(x - w, 0, d), q1 = P(x + w, 0, d + w * (r() - 0.5)), q2 = P(x + w * 0.8, h + 1.5, d - w * 0.4), q3 = P(x - w * 0.8, h * 0.8 + 1.5, d - w * 0.4); quad(q0, q1, q2, q3, flat, 0.7 + r() * 0.35, 1); quad(q3, q2, P(x + w * 0.7, h + 1.2, d - w * 1.6), P(x - w * 0.7, h + 1.2, d - w * 1.6), [0, 1, 0], 0.85, 1); }
      for (let j = 0; j < n; j++) {
        const y0 = j * hc, y1 = y0 + hc, w0 = B * (1 - y0 / H), w1 = B * (1 - y1 / H), m = Math.max(2, Math.min(32, Math.round((w0 * 2) / (hc * 2.1)))), line = 1 - cased; if (j === n - 1 && !cased) continue;
        for (let k = 0; k < m; k++) {
          const s0 = -w0 + (2 * w0 * k) / m, s1 = -w0 + (2 * w0 * (k + 1)) / m, edge = Math.pow(Math.abs((s0 + s1) / 2 / w0), 7), ragged = line + 0.075 * (vn(k * 0.55 + q * 9, 4.4) - 0.35);
          if (cased && y0 / H > ragged) { const e = 0.22 * hc * r(); quad(P(s0 * (w0 / w0), y0, w0 + 0.45), P(s1, y0, w0 + 0.45), P(s1 * (w1 / w0), y1, w1 + 0.45), P(s0 * (w1 / w0), y1, w1 + 0.45), up, 1.02 + 0.10 * r() - e * 0.01, 2); continue; }
          const scar = q === 0 && Math.abs((s0 + s1) / 2 + w0 * 0.12) < B * 0.07 && Math.abs(y0 / H - 0.13) < 0.05 ? 0.9 : 0, gone = scar || (r() < 0.05 + edge * 0.34 + 0.05 * vn(k * 0.3 + seed, j * 0.3) ? 0.68 : 0), d0 = w0 - (w0 - w1) * (0.02 + 0.40 * r() * r() + gone), t = (0.70 + 0.40 * r()) * (scar ? 0.55 : 1); quad(P(s0, y0 - 0.3, d0), P(s1, y0 - 0.3, d0), P(s1, y1, d0), P(s0, y1, d0), flat, t, 1); quad(P(s0, y1, d0), P(s1, y1, d0), P(s1, y1, w1 * 0.96 - 1), P(s0, y1, w1 * 0.96 - 1), [0, 1, 0], t * 1.05, 1); } } }
    add(pos, nor, tone); };
  PYRAMIDS.forEach((p, i) => pyramid(...p, 50 + i));

  // Tomb blocks in rows, a causeway down to the water, and a broken colonnade where the boats used to land
  { const r = seeded(33), block = (x, z, w, h, d, turn, t = 0.9, y = ground(x, z) - 1) => { const b = new THREE.BoxGeometry(w, h, d).rotateY(turn).translate(x, y + h / 2, z).toNonIndexed(); add([...b.attributes.position.array], [...b.attributes.normal.array], Array.from({ length: b.attributes.position.count * 2 }, (_, i) => (i % 2 ? 1 : t))); };
    for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { if (r() < 0.2) continue; const u = i * 24 - 150, v = j * 17 + 105, c = Math.cos(0.52), s = Math.sin(0.52); block(196 + u * c + v * s, -760 - u * s + v * c, 14 + r() * 5, 5 + r() * 3.5, 8 + r() * 3, 0.52, 0.75 + r() * 0.3); }
    const A = [150, -642], Z = [70, shore(70) + 2], L = Math.hypot(A[0] - Z[0], A[1] - Z[1]), turn = Math.atan2(A[0] - Z[0], A[1] - Z[1]); for (let i = 0; i < 26; i++) { const t = (i + 0.5) / 26, x = lerp(Z[0], A[0], t), z = lerp(Z[1], A[1], t); block(x, z, 5.6, 3.0 + 0.9 * r(), L / 26 + 1.5, turn, 0.8 + r() * 0.2, Math.max(-0.5, ground(x, z) - 1.6)); }
    const cx = 58, cz = shore(62) - 15, tilt = 0.12, put = (u, v) => [cx + u * Math.cos(tilt) + v * Math.sin(tilt), cz - u * Math.sin(tilt) + v * Math.cos(tilt)];
    const drum = (x, z, y, h, r0, r1, t, lay = 0) => { const c = new THREE.CylinderGeometry(r1, r0, h, 12, 1).translate(0, lay ? 0 : h / 2, 0); if (lay) c.rotateZ(Math.PI / 2).rotateY(lay); const q = c.translate(x, y, z).toNonIndexed(); add([...q.attributes.position.array], [...q.attributes.normal.array], Array.from({ length: q.attributes.position.count * 2 }, (_, i) => (i % 2 ? 1 : t))); };
    block(...put(24, 0), 62, 1.6, 21, tilt, 0.9, 0.7); block(...put(24, 11.6), 9, 1.0, 5, tilt, 0.85, 0.2);
    for (const v of [6, -6]) for (let i = 0; i < 8; i++) { const [x, z] = put(i * 7, v), whole = v > 0 ? i < 5 && i !== 2 : i !== 1 && i !== 6, h = whole ? 11 : 2 + r() * 5.5, t = 0.85 + r() * 0.25; drum(x, z, 2.2, h, 1.45, 1.2, t); if (whole) { drum(x, z, 2.2 + h, 1.9, 1.2, 2.0, t * 1.05); block(x, z, 2.5, 0.7, 2.5, tilt, t, 4.1 + h); if (i < 7 && (v > 0 ? i < 1 || i === 3 : i > 1 && i < 5)) block(...put(i * 7 + 3.5, v), 9.4, 1.9, 2.6, tilt, 0.95, 4.8 + h); } }
    for (const [u, v, l] of [[17, 13.5, 0.5], [44, 10.5, -0.3], [9, -12, 1.2]]) { const [x, z] = put(u, v); drum(x, z, ground(x, z) + 0.9, 5 + r() * 3, 1.3, 1.2, 0.95, l); }
    block(...put(24, -13), 58, 8.5, 3.2, tilt, 0.8, 1); block(...put(-9, 0), 6.5, 16, 24, tilt, 0.88, 0.8); block(...put(-9, 0), 7.6, 1.4, 25, tilt, 1, 16.8); }

  const m = new THREE.Mesh(mergeGeometries(g), material); m.frustumCulled = false; return m;
}

// A date palm: a ringed trunk with a slight lean, and arching fronds cut into leaflets.
function palm(seed) {
  const r = seeded(seed), g = [], bend = 0.10 + r() * 0.16, H = 1, at = (t) => new THREE.Vector3(bend * t * t, H * t, 0.03 * Math.sin(t * 5 + seed));
  const push = (pos, nor, tone) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (nor) q.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); else q.computeVertexNormals(); q.setAttribute('aTone', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(tone), 1)); g.push(q); };
  { const pos = [], n = 22, s = 7; for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) { const ring = (k, a) => { const c = at(k / n), R = 0.026 * (1.25 - 0.45 * k / n) * (1 + 0.16 * (k % 2)); return [c.x + R * Math.cos(a), c.y, c.z + R * Math.sin(a)]; }, a = (j / s) * 6.2832, b = ((j + 1) / s) * 6.2832; pos.push(...ring(i, a), ...ring(i + 1, a), ...ring(i + 1, b), ...ring(i, a), ...ring(i + 1, b), ...ring(i, b)); } push(pos, null, 0); }
  const top = at(1); for (let f = 0; f < 30; f++) {
    const az = f * 2.39996 + r() * 0.4, tier = f / 30, el = lerp(1.35, -0.35, tier) + (r() - 0.5) * 0.2, L = 0.44 * lerp(0.75, 1.05, Math.sin(tier * 3.1)) * (0.9 + r() * 0.2), dir = new THREE.Vector3(Math.cos(az), 0, Math.sin(az)), side = new THREE.Vector3(-dir.z, 0, dir.x), pos = [], N = 17; let p = top.clone(), a = el; const spine = [p.clone()], ang = [a];
    for (let i = 0; i < N; i++) { a -= (0.10 + 0.05 * tier) * (1 + i * 0.05); p = p.clone().addScaledVector(dir, Math.cos(a) * L / N).add(new THREE.Vector3(0, Math.sin(a) * L / N, 0)); spine.push(p); ang.push(a); }
    for (let i = 1; i < N; i++) { const q = spine[i], fwd = spine[i + 1].clone().sub(spine[i - 1]).normalize(), w = 0.105 * Math.sin(Math.min(1, (i + 1.5) / N) * 2.75) * (0.85 + r() * 0.3), th = L / N * 0.36; for (const s of [-1, 1]) { const tip = q.clone().addScaledVector(side, s * w).addScaledVector(fwd, w * 0.62).add(new THREE.Vector3(0, -w * 0.42, 0)), a0 = q.clone().addScaledVector(fwd, -th), a1 = q.clone().addScaledVector(fwd, th); pos.push(...a0.toArray(), ...a1.toArray(), ...tip.toArray()); } }
    push(pos, null, 1);
  }
  return mergeGeometries(g);
}
const greens = (make, spots, geometry, extra) => { const m = new THREE.InstancedMesh(geometry, make({ many: true, attrs: 'attribute float aTone, aNear; varying float vTone;', vert: 'uniform float uTime;', move: 'home = aNear; vTone = aTone; { float s = sin(uTime * .7 + instanceMatrix[3].x * 1.7 + p.y * 3.) * .006 * p.y * p.y; p.x += s; p.z += s * .6; }', head: 'varying float vTone;', side: THREE.DoubleSide,
    surface: `float n = texture2D(uNoise, vW.xy * .6).b; vec3 V = normalize(cameraPosition - vW), alb = mix(vec3(.13,.095,.065), vec3(.034,.047,.026), vTone) * (.7 + .6 * n); float back = pow(max(dot(-V, uMoon), 0.), 6.);
      c = alb * (dome(N) + uMoonCol * (max(dot(N, uMoon), 0.) * .5 + vTone * back * .5) + (fire(vF0, vK * .8, vW, N) + fire(vF1, vK * .8, vW, N)) * .55 + lantern(vW, N));`, ...extra }), spots.length);
  geometry.setAttribute('aNear', new THREE.InstancedBufferAttribute(Float32Array.from(spots, (s) => s.home || 0), 1)); const o = new THREE.Object3D(); spots.forEach((s, i) => { o.position.set(s.x, s.y ?? -0.15, s.z); o.rotation.set(0, s.r ?? i * 2.1, 0); o.scale.setScalar(s.s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.frustumCulled = false; return m; };

export function palms(make, spots) { const half = Math.ceil(spots.length / 2); return [greens(make, spots.slice(0, half), palm(3)), greens(make, spots.slice(half), palm(11))]; }

// A clump of papyrus: bare stems, each ending in a burst of threads
export function papyrus(make, spots) {
  const r = seeded(19), pos = [], tone = []; const tri = (a, b, c, t) => { pos.push(...a.toArray(), ...b.toArray(), ...c.toArray()); tone.push(t, t, t); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (let i = 0; i < 34; i++) { const a = r() * 6.2832, d = Math.sqrt(r()) * 0.34, base = V(Math.cos(a) * d, 0, Math.sin(a) * d), h = 0.55 + r() * 0.6, lean = V(Math.cos(a) * (0.12 + r() * 0.16), h, Math.sin(a) * (0.12 + r() * 0.16)), top = base.clone().add(lean), w = V(-Math.sin(a + 0.8), 0, Math.cos(a + 0.8)).multiplyScalar(0.0065); tri(base.clone().sub(w), base.clone().add(w), top.clone().add(w.clone().multiplyScalar(0.5)), 0.8); tri(base.clone().sub(w), top.clone().add(w.clone().multiplyScalar(0.5)), top.clone().sub(w.clone().multiplyScalar(0.5)), 0.8);
    if (r() < 0.8) for (let j = 0; j < 26; j++) { const b = r() * 6.2832, e = 0.15 + r() * 1.15, l = 0.10 + r() * 0.05, q = top.clone().add(V(Math.cos(b) * Math.cos(e) * l, Math.sin(e) * l - 0.02, Math.sin(b) * Math.cos(e) * l)), s = V(-Math.sin(b), 0, Math.cos(b)).multiplyScalar(0.0022); tri(top, q.clone().add(s), q.clone().sub(s), 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aTone', new THREE.Float32BufferAttribute(tone, 1)); g.computeVertexNormals(); return greens(make, spots, g);
}
