// The skills as one constellation, from the left edge of the sky to the right: a star for each, and a line between related ones.
// Where they stand comes from tools/map.mjs; here they are only moved apart when a window is too small for their names.
import * as THREE from 'three';
import { skills } from '../content.js';
import { smooth } from './math.js';
import map from './skymap.json';

export const names = skills.groups.flatMap(([, l]) => l);
const N = names.length, spots = names.map((k, i) => map.at[k] || [(i * 0.618) % 1, 0.3 + 0.6 * ((i * 0.382) % 1)]), links = map.links.map((p) => p.map((k) => names.indexOf(k))).filter((p) => p.every((i) => i >= 0)), ties = names.map((_, i) => links.filter((l) => l.includes(i)).length);
const HEAD = [250, 76];                                                     // the corner that belongs to the heading

const LINE = /* glsl */`
  attribute vec3 aA, aB; attribute vec2 aE, aT; attribute float aLit; uniform vec2 uRes; varying vec3 vS;
  void main(){ mat4 m = projectionMatrix * mat4(mat3(viewMatrix)); vec4 a = m * vec4(aA, 1.), b = m * vec4(aB, 1.); vec2 d = normalize((b.xy / b.w - a.xy / a.w) * uRes + 1e-6); vec4 p = aE.x < .5 ? a : b; p.xy += vec2(-d.y, d.x) * aE.y * (1.2 + .7 * aLit) / uRes * p.w; gl_Position = p.xyww; vS = vec3(aE.y, aE.x < .5 ? aT.x : aT.y, aLit); }`;

export function chart() {
  const dirs = names.map(() => new THREE.Vector3(0, 1, 0)), group = new THREE.Group(), uni = { uRes: { value: new THREE.Vector2(1, 1) }, uOn: { value: 0 }, uReach: { value: 0 }, uPx: { value: 1 }, uPick: { value: 0 } }, soft = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uni }, X = new Float32Array(N);
  const g = new THREE.InstancedBufferGeometry(), L = links.length, inst = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(L * s), s); g.setAttribute(k, a); return a; }; g.setAttribute('aE', new THREE.Float32BufferAttribute([0, -1, 1, -1, 1, 1, 0, 1], 2)); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(12), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = L;
  const A = inst('aA', 3), B = inst('aB', 3), T = inst('aT', 2), hot = inst('aLit', 1), web = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...soft, side: THREE.DoubleSide, vertexShader: LINE, fragmentShader: `uniform float uOn, uReach, uPick; varying vec3 vS; void main(){ vec3 c = mix(vec3(.26, .37, .66) * (1. - .55 * uPick), vec3(1.7, 1.0, .36), vS.z); gl_FragColor = vec4(c * uOn * (1. - vS.x * vS.x) * smoothstep(0., .05, uReach - vS.y), 1.); }` }));
  const p = new THREE.BufferGeometry(), at = new THREE.Float32BufferAttribute(new Float32Array(N * 3), 3), ax = new THREE.Float32BufferAttribute(X, 1), lit = new THREE.Float32BufferAttribute(new Float32Array(N), 1); p.setAttribute('position', at); p.setAttribute('aX', ax); p.setAttribute('aLit', lit); p.setAttribute('aTies', new THREE.Float32BufferAttribute(ties, 1));
  const pts = new THREE.Points(p, new THREE.ShaderMaterial({ ...soft,
    vertexShader: 'attribute float aLit, aTies, aX; uniform float uOn, uPx, uReach; varying vec3 vC; void main(){ vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; float s = smoothstep(0., .05, uReach - aX), flare = 1. + 1.6 * s * smoothstep(.35, .05, uReach - aX); gl_PointSize = (12. + 1.7 * aTies + aLit * 5.) * uPx; vC = mix(vec3(1.5, 1.7, 2.1), vec3(2.7, 1.75, .78), aLit) * (.8 + .12 * aTies) * flare * s * uOn; }',
    fragmentShader: 'varying vec3 vC; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * (exp(-r * r * 22.) * 2.4 + .16 * exp(-r * 5.)) * smoothstep(1., .7, r), 1.); }' }));
  for (const m of [web, pts]) { m.frustumCulled = false; m.renderOrder = -1; group.add(m); } let reach = 0, on = 0, dot = 1;

  // Moves stars apart until no two names touch; `size(i)` is the width of a name
  const settle = (P, size, box) => { const R = (i, m) => [P[i][0] - 7 - m, P[i][1] - 12, P[i][0] + 14 + size(i) + m, P[i][1] + 12]; for (let k = 0; k < 160; k++) { let moved = false; for (let i = 0; i < N; i++) { const q = P[i]; for (let j = 0; j < i; j++) { const a = R(i, 3), b = R(j, 3), ox = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), oy = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); if (ox <= 0 || oy <= 0) continue; moved = true; const c = ox < oy * 1.4 ? 0 : 1, s = ((c ? oy : ox) / 2 + 0.5) * (P[i][c] >= P[j][c] ? 1 : -1); P[i][c] += s; P[j][c] -= s; } q[0] = Math.min(Math.max(q[0], box.x + 8), box.x + box.w - size(i) - 14); q[1] = Math.min(Math.max(q[1], box.y + 14), box.y + box.h - 12); if (box.head && q[0] < box.x + HEAD[0] && q[1] < box.y + HEAD[1] + 12) { q[1] = box.y + HEAD[1] + 12; } } if (!moved) break; } return P; };
  return {
    group, dirs, seen: (i) => smooth(0.02, 0.09, reach - X[i]), get reach() { return reach; }, busy: () => on > 0.01 && reach < 1.3,
    // Puts the constellation into a rectangle of the window, as seen by the camera that looks at it
    lay(camera, box, w, h, px, size) {
      const v = new THREE.Vector3(), eye = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld), P = spots.map(([x, y]) => [box.x + x * box.w, box.y + y * box.h]); if (size) settle(P, size, box);
      P.forEach(([x, y], i) => { v.set((x / w) * 2 - 1, 1 - (y / h) * 2, 0.5).unproject(camera).sub(eye).normalize(); dirs[i].copy(v); at.setXYZ(i, v.x, v.y, v.z); X[i] = (x - box.x) / box.w; }); at.needsUpdate = ax.needsUpdate = true;
      links.forEach(([a, b], i) => { dirs[a].toArray(A.array, i * 3); dirs[b].toArray(B.array, i * 3); T.setXY(i, X[a], X[b]); }); A.needsUpdate = B.needsUpdate = T.needsUpdate = true; uni.uRes.value.set(w, h); uni.uPx.value = dot = px;
    },
    scale(k) { uni.uPx.value = dot * k; },
    // Lights one star, its lines and the stars they lead to. Returns those stars.
    light(i) { const near = new Set(i == null ? [] : [i]); links.forEach((l, k) => { const y = l.includes(i); hot.setX(k, y ? 1 : 0); if (y) l.forEach((q) => near.add(q)); }); for (let k = 0; k < N; k++) lit.setX(k, near.has(k) ? 1 : 0); hot.needsUpdate = lit.needsUpdate = true; uni.uPick.value = near.size ? 1 : 0; return near; },
    // It draws itself from left to right each time it comes into view
    step(w, dt, still) { group.visible = w > 0.01; on = w; if (!group.visible) { reach = 0; return; } if (still) reach = 1.3; else if (w > 0.3) reach = Math.min(1.3, reach + dt * 0.62); uni.uOn.value = w; uni.uReach.value = reach; }
  };
}
