// The Night Traveler: a falcon-headed figure of dark stone, dressed in grey linen, gold and a long black cape, made for this page after
// Khonsu, the Egyptian moon god. He carries the full moon on his head, stands guard at every stop, and between two stops he goes as silver dust.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { join } from './weld.js';
import { by, place, CAP, RING, EYE } from './plan.js';
import { limb } from './folk.js';
import { AT } from './ink.js';
import { GAUGE, LOOK, skin } from './objects.js';
import { seeded, smooth, lerp, clamp } from './math.js';
import { carry, posed, skeleton, COUNT, HEAD, OFF, DOWN, END } from './bones.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z), T = (id, x, y, z) => place(by[id], x, y, z), DROP = 0.250;
// Where he is at each stop. at: his feet, h: his height up to the top of the head, r: which way he faces (0 is towards the first view), home: whose fires light him.
// wind: where his cape blows, seen from his own side, as sideways (+ is his left), back and how strongly. kneel: down on one knee. lit: how much of the light reaches him.
// across: instead of a fixed x, how far from the middle of the picture to its edge. `slim` replaces some of it in a narrow window (upTo: only up to that width).
export const SEATS = {
  gate: { at: T('montas', 3.55, 0.5 * CAP + Math.sqrt((RING.out * CAP) ** 2 - 0.65 ** 2) - 0.03, -0.08), h: 2.9, r: -0.32, wind: [0.93, -0.36, 0.92], lit: 0.06, glow: 0.012, look: -1.10, home: 'montas' },
  hero: { at: T('moon', 0.5 * CAP + 0.10, (0.5 - RING.in) * CAP + 0.02, -0.9), h: 2.5, r: -0.35, wind: [0.72, -0.69, 0.95], lit: 0.30, home: 'moon' },
  soren: { at: T('soren', 4.75, 0, 0.75), h: 2.05, r: 0.7, wind: [-0.60, -0.80, 0.70], home: 'soren' },
  montas: { at: T('montas', 3.7, (0.5 + RING.out) * CAP - 0.02, -0.08), h: 3.7, r: 0.45, wind: [0.90, -0.44, 1.20], home: 'montas' },
  brain: { at: V(-5.43, 0.24, -63.32), h: 1.42, r: 2.2, wind: [0.20, -0.98, 0.80], home: 'brain' },
  entity: { at: V(6.70, 0.28, -54.71), h: 1.7, r: 1.5, wind: [-0.70, -0.71, 0.70], home: 'entity' },
  cobol: { at: T('cobol', 3.3, 0, 2.4), h: 2.4, r: -0.5, wind: [-0.80, -0.60, 0.80], home: 'cobol', slim: { at: V(18.01, 0.17, -80.23), h: 2.1 } },
  vox: { at: T('vox', 2.4, 0, 2.2), h: 1.75, r: 1.7, wind: [-0.45, -0.89, 0.90], home: 'vox' },
  town: { at: T('entity', 3.4, CAP, -4.2), h: 5.6, r: 0.25, wind: [0.85, -0.53, 1.10], home: 'entity', slim: { at: T('news', 1.5, CAP, -2), h: 8.5, home: 'news', upTo: 560 } },
  sky: { at: T('entity', 4.6, CAP, -1.6).add(V(-2.4, 0, 2.4)), h: 7.4, r: 1.75, wind: [-0.55, -0.83, 0.95], home: 'entity', kneel: true, slim: { h: 4.7 } },
  study: { boat: V(0.80, 0.13, 0), h: 0.80, r: 1.2, wind: [0, -1, 0.22], home: 'moon' },
  marks: { at: V(1.42, 0.02, 0.35).applyMatrix4(GAUGE.o), h: 1.3, r: 1.2, wind: [-0.60, -0.80, 0.70], home: 'soren' },
  last: { at: V(0, 0.055, -2.45), across: 0.66, h: 0.385, r: 2.95, wind: [0.75, -0.66, 0.85], home: 'vox', quay: true }
};

// The cape is a sheet of threads: each lies over the shoulder, then hangs and bends with the wind. q.x runs from his right clasp (-1) round
// the back to the left one (1), q.y from the shoulders down to the hem. Parts of the drawing below ask for a point and its two neighbours.
const SHEET = /* glsl */`
  uniform vec4 uWind; uniform float uTime, uLeap; uniform mat4 uBone[COUNT_];
  vec3 cape(vec2 q){
    float u = q.x, v = q.y, a = u * 2.3, m = abs(u), over = m * m * sqrt(m), T = uTime;
    vec3 top = vec3(sin(a) * .114, .816 - .010 * (1. - m), -.012 - cos(a) * .062), mid = vec3(u * .168, .748, -.056 - .018 * cos(u * 1.57)), ctl = mix((top + mid) * .5, vec3(sign(u) * .160, .880, -.024), over); top.y -= uDrop; mid.y -= uDrop; ctl.y -= uDrop; if (uLeap > .5) { top = (uBone[1] * vec4(top, 1.)).xyz; mid = (uBone[1] * vec4(mid, 1.)).xyz; ctl = (uBone[1] * vec4(ctl, 1.)).xyz; }
    float k = clamp(v / .16, 0., 1.), s = max(v - .16, 0.) / .84, len = .715; vec3 p = mix(mix(top, ctl, k), mix(ctl, mid, k), k); if (s <= 0.) return p;
    vec2 d = uWind.xy; float gust = 1. + .10 * sin(T * .83 + 1.) + .06 * sin(T * 2.3 + u * 1.7), th = uWind.z * gust * (.82 + .30 * u * d.x); if (abs(th) < .02) th = .02; float rise = uWind.w * smoothstep(0., .10, s), arc = rise + th * s;
    p += vec3(u * .095 * pow(s, .8), -len * (sin(arc) - sin(rise)) / th, -(.020 + .055 * cos(u * 1.35)) * s) + vec3(d.x, 0., d.y) * (len * (cos(rise) - cos(arc)) / th);
    vec3 n = normalize(vec3(0., -d.y * sin(arc), -cos(arc) - .001)); float w = u * 15. + 1.5 * sin(u * 3.7 + .6) + d.x * s * 1.4, fold = .5 + .5 * cos(w); fold = mix(fold, fold * fold, .6);
    float run = sin(s * 8.5 - T * 3.1 + u * 2.6) * .6 + sin(s * 5.1 - T * 1.9 - u * 4.1) * .4; p += n * (fold * (.010 * smoothstep(0., .12, s) + .066 * s) + run * s * s * (.012 + .034 * max(uWind.z, 0.))); p.x += sin(w) * (.004 + .016 * s) * smoothstep(0., .12, s);
    float low = .010 + .016 * fold; if (p.y < low + .05) { float h = max(.05 - abs(p.y - low), 0.) / .05; p.y = max(p.y, low) + h * h * .0125; } return p;
  }`;

// His dress, drawn on the sculpture by where each point lies: vO is the point, Y its height on the standing figure
const PRE = (tier) => /* glsl */`
  int part = int(vT * 5. + .5); float Y = vO.y + uDrop, X = abs(vO.x); vec3 G0 = N, round_ = normalize(cross(vec3(0., 1., .0001), N)); float pxl = length(fwidth(vO)), fine = smoothstep(.0050, .0012, pxl), rows_ = smoothstep(.0150, .0060, pxl), star = 0., pale = 0.; gloss = .5; metal = 0.;
  lod_ = log2(max(pxl, 1e-6)); if (uForm < .999 && part != 6) { float cut = nz(vO.xy * 1.9 + vO.z * .7, 1.).r * .62 + nz(vO.zy * 6.1, 2.6).b * .38, far_ = cut - (1. - uForm) * 1.35 + .12; if (far_ < 0.) discard; seam = smoothstep(.10, .0, far_); }
  if (part == 0) {                                                          // the suit: dull grey-white linen, darker in its creases and dusty towards the feet
    float deep = clamp(vT * 12.5, 0., 1.); vec2 h = abs(N.x) > abs(N.z) ? vO.zy : vO.xy; h.y += uDrop; pale = 1.; gloss = .05;
    vec2 th = h * vec2(2300., 2100.); float near_ = smoothstep(.00095, .00030, pxl), s1 = nz(h * vec2(7.3, .9), 2.2).g, s2 = nz(h.yx * vec2(8.1, 1.1) + .37, 2.3).b, blot = nz(h * .83 + .11, -.2).r, over_ = sin(th.x) * sin(th.y);
    alb = mix(vec3(.272, .270, .262), vec3(.392, .388, .372), s1 * .45 + s2 * .35 + blot * .20); alb *= 1.06 - .60 * smoothstep(.10, 1., deep) * (1. + .20 * over_ * near_); alb *= mix(vec3(.66, .62, .56), vec3(1.), smoothstep(.05, .27, vO.y));
    vec2 d_ = vec2(0.); ${tier > 1 ? 'vec3 e_ = vec3(.011, 0., .0); d_ = vec2(nz((h + e_.xy) * vec2(3.1, 2.2), 1.5).g - nz((h - e_.xy) * vec2(3.1, 2.2), 1.5).g, nz((h + e_.yx) * vec2(3.1, 2.2), 1.5).g - nz((h - e_.yx) * vec2(3.1, 2.2), 1.5).g);' : ''}
    vec3 T_ = normalize(cross(vec3(0., 1., .0001), N)), B_ = cross(N, T_); N = normalize(N - T_ * (d_.x * .55 + cos(th.x) * sin(th.y) * .22 * near_) - B_ * (d_.y * .55 + sin(th.x) * cos(th.y) * .22 * near_));
  } else if (part == 5) {                                                   // himself: polished stone dark like the night, silver stars in it, a falcon's marks in gold round the eye
    alb = vec3(.0200, .0265, .0440); gloss = .74;
    { vec3 g = vO * 34.; g.y += uDrop * 34.; for (int i = 0; i < 2; i++) { vec3 id = floor(g), q = fract(g) - .5, k = fract(sin(vec3(dot(id, vec3(127.1, 311.7, 74.7)), dot(id, vec3(269.5, 183.3, 246.1)), dot(id, vec3(113.5, 271.9, 124.6)))) * 43758.5453); float R = mix(.05, .17, k.x * k.x), d = length(q - (k - .5) * .6), w = max(pxl * 34. * float(i + 1), .02); star = max(star, step(.45, k.y) * smoothstep(R + w, R - w * .4, d) * min(1., R / w) * (.75 + .25 * sin(uTime * (1. + k.z * 2.) + k.x * 40.))); g = g * 2.07 + 5.3; } alb = mix(alb, vec3(.78, .84, .95), star); metal = star; }
    vec2 e = vec2((vO.z - .004) / .84 + .012, (Y - .918) / .84 + .052) / vec2(.112, .0925);
    if (Y > .86 && X > .014 && e.x > 0. && e.x < 1. && e.y > 0. && e.y < 1. && abs(vS) > .42) { float k = textureLod(tInk, vec2(${(AT.gaze[0] / 2048).toFixed(5)} + e.x * ${(AT.gaze[2] / 2048).toFixed(5)}, ${(1 - (AT.gaze[1] + AT.gaze[3]) / 2048).toFixed(5)} + e.y * ${(AT.gaze[3] / 2048).toFixed(5)}), lod_ + ${Math.log2(AT.gaze[2] / 0.094).toFixed(3)}).a; alb = mix(alb, vec3(.90, .56, .17), k); metal = k; }
  } else if (part == 1) {                                                   // gold, and a broad collar set with rows of beads
    alb = vec3(.86, .52, .15); metal = 1.; gloss = .68; float r = length(vec3(vO.x, Y - .850, vO.z)), t = (r - .044) / .091;
    if (Y > .705 && Y < .872 && t > 0. && t < 1.02) { float row_ = t * 6., id = floor(row_), f = fract(row_), n = 22. + id * 9., b = abs(fract(atan(vO.x, vO.z) / 6.2831853 * n + id * .5) - .5) * 2.; float in_ = mix(.86, smoothstep(.96, .80, b), fine) * smoothstep(.0, .16, f) * smoothstep(1., .84, f) * rows_; vec3 bead = id == 1. || id == 4. ? vec3(.045, .300, .360) : id == 3. ? vec3(.420, .070, .028) : id == 5. ? vec3(.62, .58, .50) : vec3(.030, .075, .300); if (id > 0.) { alb = mix(alb, bead, in_ * .92); metal = 1. - in_ * .92; } }
    else if (Y > .55 && Y < .582) { float b = abs(fract(atan(vO.x, vO.z) * 7.) - .5) * 2.; float in_ = smoothstep(.75, .60, b) * smoothstep(.009, .006, abs(Y - .566)) * fine; alb = mix(alb, vec3(.022, .055, .205), in_); metal = 1. - in_; }
  } else if (part == 2) {                                                   // linen in narrow pleats, with a striped apron
    float a0 = atan(vO.x, vO.z), down = clamp((.572 - Y) / .262, 0., 1.), a = a0 + (nz(vec2(a0 * .31, Y * .55), 1.2).r - .5) * .16, s = sin(a * 46.); alb = vec3(.345, .342, .330) * (.82 + .18 * s * fine) * (.84 + .30 * nz(vec2(a0 * 1.9, Y * .7), 3.2).g); gloss = .05; pale = 1.; N = normalize(N + round_ * cos(a * 46.) * .42 * fine);
    if (uDrop < .1) { if (X < mix(.0145, .0415, down) && vO.z > .045) { float w = X / mix(.0145, .0415, down), k = fract(down * 7.); bool au = w > .80 || (k > .34 && k < .44) || k > .90; N = G0; alb = au ? vec3(.80, .49, .15) : k < .40 ? vec3(.022, .050, .180) : vec3(.30, .31, .33); alb *= mix(.8, 1., fine); gloss = .45; metal = au ? .8 : 0.; pale = au ? 0. : .6; } else if (down > .955) { alb = vec3(.80, .49, .15); metal = .8; gloss = .5; N = G0; pale = 0.; } }
  } else if (part == 3) {                                                   // braided hair, all black: only the light on the strands shows the braids
    float a = X > .030 && vO.z > -.01 && Y < .885 ? vO.x * 560. : atan(vO.x, -vO.z + .004) * 34., s = sin(a); alb = uCape * (.90 + .50 * s * fine); gloss = .36; N = normalize(N + round_ * cos(a) * .60 * fine + vec3(0., sin(Y * 900. + a) * .14 * fine, 0.));
  }
  else if (part == 7) { alb = uCape; gloss = .24; }                         // the cape: plain black cloth, nothing on it
  else if (part == 6) { alb = vec3(.44, .36, .255) * (.7 + .5 * nz(vO.xz * .9 + vO.y, 0.).r) * smoothstep(-.17, -.02, vO.y + .06); gloss = .22; }`;
// The full moon on his head shines by itself; while he forms, the edge of what is there glows
const POST = /* glsl */`
  if (part == 4) { vec2 q = vec2(vO.x * (G0z > 0. ? 1. : -1.), Y - 1.1115) / .0665; vec3 m = pow(textureLod(tMoon, q / 1.02 * .49 + .5, lod_ + MOON).rgb, vec3(.72)) * 1.1; c = mix(vec3(.62), m, smoothstep(1., .86, length(q))) * vec3(1.02, 1.08, 1.20) * 1.75 * uForm * uGlow; }
  if (part != 4) c *= uLit;
  if (pale > 0.) { float l = dot(c, vec3(.30, .52, .18)); c = mix(c, l / (1. + .85 * l) * vec3(1.06, 1.05, 1.02), .76 * pale); }      // the linen stays a dull grey, even close to a fire
  float turn_ = length(fwidth(N)); bool dark_ = part == 3 || part == 7; if (dark_) { float l = dot(c, vec3(.34, .48, .18)); c = mix(c, vec3(.96, .98, 1.06) * l / (1. + 2.2 * l), .88); }      // black stays black beside a fire, it does not turn brown
  c += uMoonCol * vec3(.72, .90, 1.2) * (seam * 2.4 + star * .16);
  if (part == 5 || part == 3) { float e = length(vec3(X, Y, vO.z) - vec3(.0307, .9344, .0578)), r = .0113 + pxl * .55, lid = smoothstep(.0, .0016 + pxl, .9345 + (X - .020) * .62 + pxl - Y), on = smoothstep(.80, 1., uForm) * (.93 + .07 * sin(uTime * 1.7)); vec3 au = vec3(1., .60, .16); c = mix(c, mix(au * 5.2, vec3(1., .90, .62) * 7.5, smoothstep(r * .9, r * .2, e)), smoothstep(r, r * .72, e) * lid * on); c += au * (part == 3 ? .06 : .55) * exp(-e * e / (r * r * 4.2)) * on * step(.0, vO.z); }
  if (part != 6 && part != 4) { float to_ = smoothstep(-.35, .55, dot(N, normalize(vec3(uMoon.x + .9, .55, uMoon.z)))); c += dark_ ? vec3(.94, .97, 1.03) * dot(uMoonCol, vec3(.26, .46, .28)) * min((1. - nv) * (1. - nv), .7) * (.30 + .70 * to_) * (part == 3 ? .07 : .13 * (1. - .85 * abs(N.y)) * smoothstep(.75, .20, turn_)) : uMoonCol * vec3(.70, .88, 1.2) * pow(1. - nv, 3.) * to_ * .16 * smoothstep(-.02, .30, uLit); }`;

// Linen lets light through and scatters it, so its folds never go black: the side towards you catches a little of everything
const SOFT = 'if (pale > 0.) { N = normalize(N + V * .46); soft = 1.; }';

// The staff with the animal head, and the sign of life in his other hand; both in gold
function gear({ staff: [x, z], sign, clasp }) {
  const g = [], at = (q, tone) => { const s = q.index ? q.toNonIndexed() : q; s.deleteAttribute('uv'); s.setAttribute('aTone', new THREE.BufferAttribute(new Float32Array(s.attributes.position.count).fill(tone), 1)); g.push(s); }, rod = (a, b, r0, r1 = r0, n = 10) => at(limb(r0, r1, V(...a), V(...b), n), 0.2);
  rod([x, 0.050, z], [x, 1.030, z], 0.0074, 0.0066); rod([x, 0.052, z], [x, 0.006, z + 0.017], 0.0056, 0.0040); rod([x, 0.052, z], [x, 0.006, z - 0.017], 0.0056, 0.0040);
  rod([x, 1.026, z - 0.006], [x, 1.052, z + 0.026], 0.0125, 0.0105); rod([x, 1.052, z + 0.026], [x, 1.028, z + 0.072], 0.0098, 0.0052); rod([x, 1.050, z + 0.010], [x, 1.092, z - 0.020], 0.0066, 0.0030); for (const y of [0.60, 0.705]) at(new THREE.CylinderGeometry(0.0100, 0.0100, 0.010, 12).translate(x, y, z), 0.2);
  for (const e of [-1, 1]) { at(new THREE.CylinderGeometry(0.0165, 0.0185, 0.010, 20).rotateX(1.05).rotateZ(-0.35 * e).translate(e * 0.0880, clasp, 0.0345), 0.2); at(new THREE.SphereGeometry(0.0085, 10, 8).translate(e * 0.0895, clasp + 0.0035, 0.0395), 0.2); }
  if (sign) { const a = sign; at(new THREE.TorusGeometry(0.0215, 0.0058, 8, 22).scale(1, 1.42, 1).rotateY(Math.PI / 2).translate(...a), 0.2); rod([a[0], a[1] - 0.034, a[2]], [a[0], a[1] - 0.112, a[2]], 0.0056, 0.0078); rod([a[0], a[1] - 0.039, a[2] - 0.036], [a[0], a[1] - 0.039, a[2] + 0.036], 0.0072, 0.0072); }
  return mergeGeometries(g);
}
// The sheet the shader shapes. The points here are only a plain stand-in: for the shadow, the dust and the way he comes apart
function cloth(nx, ny, drop) {
  const pos = [], uv = [], idx = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = (i / nx) * 2 - 1, v = j / ny; pos.push(u * 0.2, 0.815 - v * 0.78, 0); uv.push(u, v, 0); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(uv, 3)); g.setIndex(idx); const q = g.toNonIndexed(), P = q.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i), Math.max(P.getY(i) - drop, 0.01), -0.08 - 0.08 * q.attributes.normal.getY(i) - (drop ? 0.2 * q.attributes.normal.getY(i) : 0)); q.setAttribute('aTone', new THREE.BufferAttribute(new Float32Array(P.count).fill(1.4), 1)); return q;
}

// A landing stone in the river, for the last view
function stone() { const g = mergeGeometries([new THREE.BoxGeometry(1.30, 1.2, 1.0).translate(0, -0.6, 0), new THREE.BoxGeometry(1.10, 1.2, 0.34).translate(0, -0.69, -0.62), new THREE.BoxGeometry(1.42, 0.05, 1.12).translate(0, -0.115, 0)]).toNonIndexed(); g.deleteAttribute('uv'); g.setAttribute('aTone', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(1.2), 1)); return g; }

// Bends the sculpture along its bones while he leaps
const BEND = /* glsl */`if (uLeap > .5 && aTone < 1.1) { mat4 B = uBone[int(aBone.x + .5)] * aHold.x + uBone[int(aBone.y + .5)] * aHold.y + uBone[int(aBone.z + .5)] * aHold.z + uBone[int(aBone.w + .5)] * aHold.w; p = (B * vec4(p, 1.)).xyz; n = mat3(B) * n; }`;

// What he wears, before there is anyone to wear it. `size` is the width of the Moon picture in pixels
export function attire(make, tInk, size, tier = 2) {
  const own = { tMoon: { value: null }, tInk, uForm: { value: 1 }, uDrop: { value: 0 }, uLit: { value: 1 }, uGlow: { value: 1 }, uCape: { value: new THREE.Vector3(0.0100, 0.0100, 0.0108) }, uHome: { value: 0 }, uLook: { value: 0 }, uFace: { value: 0 }, uWind: { value: new THREE.Vector4(0.8, -0.6, 0.7, 0) }, uLeap: { value: 0 }, uBone: { value: Array.from({ length: COUNT }, () => new THREE.Matrix4()) } };
  const material = make({ attrs: SHEET.replace('uniform vec4', 'attribute float aTone; attribute vec4 aBone, aHold; uniform float uHome, uLook, uFace, uDrop; uniform vec4').replace('COUNT_', COUNT) + 'varying vec3 vCol, vInk, vO; varying vec2 vMat; varying float vT, vZ, vS;', move: 'home = uHome; { float a = mix(uLook * smoothstep(.845, .905, p.y + uDrop), uFace, smoothstep(.985, 1.012, p.y + uDrop)) * step(length(p.xz), .13), k = cos(a), s = sin(a); p.xz = vec2(k * p.x + s * p.z, k * p.z - s * p.x); n.xz = vec2(k * n.x + s * n.z, k * n.z - s * n.x); } ' + BEND + ' vO = position; vT = aTone; vZ = normal.z; vS = normal.x; if (aTone > 1.3) { vec2 q = normal.xy; p = cape(q); vO = vec3(q.x * .2, .815 - q.y * .78, 0.); n = normalize(cross(cape(q + vec2(.012, 0.)) - p, cape(q + vec2(0., .012)) - p)); } vCol = vec3(.5); vMat = vec2(.5, 0.); vInk = vec3(0.);', side: THREE.DoubleSide,
    head: 'uniform sampler2D tMoon; uniform vec3 uCape; uniform float uForm, uDrop, uLit, uGlow; varying float vT, vZ, vS; float lod_; vec4 nz(vec2 p, float k){ return textureLod(uNoise, p, lod_ + 9. + k); }' + LOOK, surface: 'float seam = 0., G0z = vZ;' + skin(PRE(tier), SOFT).replace('float mode = floor(vInk.z + .5);', 'const float mode = 0.;') + POST.replace('MOON', Math.log2((size * 0.48) / 0.0665).toFixed(3)), uniforms: own });
  return { own, material };
}

export function traveler({ own, material }, fig, shared, moon) {
  const group = new THREE.Group(); own.tMoon.value = moon;
  const flat = (g) => { const q = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'aTone'].includes(k)) q.deleteAttribute(k); return q; };
  // What he holds, and where: found from the hands of the two sculptures in tools/sculpt.mjs
  const pose = (name, holds, drop) => ['near', 'far'].map((d) => { const m = new THREE.Mesh(join([flat(fig[d][name]), gear(holds), d === 'near' ? cloth(60, 44, drop) : cloth(26, 18, drop)]), material); if (name === 'guard') { const g = m.geometry, { ids, ws } = carry(g.attributes.position.array, g.attributes.aTone.array); g.setAttribute('aBone', new THREE.BufferAttribute(ids, 4)); g.setAttribute('aHold', new THREE.BufferAttribute(ws, 4, true)); } m.frustumCulled = false; m.visible = false; group.add(m); return m; }), stand = pose('guard', { staff: [0.2822, 0.1572], sign: [-0.2348, 0.4527, 0.0255], clasp: 0.8130 }, 0), sit = pose('kneel', { staff: [-0.2705, 0.1549], clasp: 0.8130 - DROP }, DROP); stand[1].castShadow = sit[1].castShadow = true; const quay = new THREE.Mesh(stone(), material); quay.frustumCulled = false; quay.visible = false; quay.geometry.computeBoundingBox(); const deep = -quay.geometry.boundingBox.min.y, slab = { y: 0, k: 1, on: false };

  // Silver dust: points of the figure, carried off by the wind and brought back
  const grains = (g, n = 1500) => { const r = seeded(5), P = g.attributes.position, pos = new Float32Array(n * 3), rnd = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const k = Math.floor(r() * P.count); pos.set([P.getX(k), P.getY(k), P.getZ(k)], i * 3); rnd.set([r(), r(), r()], i * 3); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(pos, 3)); q.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 3)); return q; };
  const dustMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, ...own, uTall: { value: 1 }, uView: { value: 800 } },
    vertexShader: 'attribute vec3 aRnd; uniform float uForm, uTall, uView, uTime; varying float vA; void main(){ float gone = 1. - uForm, q = clamp(gone * 1.7 - aRnd.x * .7 * smoothstep(1.2, 0., position.y), 0., 1.); vec4 w = modelMatrix * vec4(position, 1.); float s = q * q; w.xyz += uTall * (vec3(.75, .42, .10) * s * (.5 + aRnd.y) + vec3(sin(aRnd.z * 40. + q * 5.), cos(aRnd.y * 40. + q * 4.), sin(aRnd.x * 40. - q * 5.)) * .10 * s); vec4 v = viewMatrix * w; gl_Position = projectionMatrix * v; vA = smoothstep(.0, .10, q) * (1. - smoothstep(.55, 1., q)); gl_PointSize = clamp((.35 + .65 * aRnd.z) * uTall * uView * .0085 / max(-v.z, .1), 1., 7.); }',
    fragmentShader: 'uniform vec3 uMoonCol; varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(uMoonCol * vec3(.80, .95, 1.2) * vA * smoothstep(1., .1, r) * 1.5, 1.); }' });
  const dust = [grains(stand[1].geometry, 2200), grains(sit[1].geometry, 2200)].map((g) => { const p = new THREE.Points(g, dustMat); p.frustumCulled = false; p.visible = false; p.renderOrder = 7; group.add(p); return p; });

  // Dust thrown up where he lands
  const N = 420, r_ = seeded(31), ring = new THREE.BufferGeometry(); ring.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); ring.setAttribute('aRnd', new THREE.BufferAttribute(Float32Array.from({ length: N * 3 }, r_), 3));
  const puff = new THREE.Points(ring, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uAge: { value: -1 }, uView: dustMat.uniforms.uView },
    vertexShader: 'attribute vec3 aRnd; uniform float uAge, uView; varying float vA; void main(){ float a = aRnd.x * 6.2831853, k = fract(aRnd.x * 57.31), haze = step(.86, k), out_ = 1. - exp(-uAge * (2.0 + 2.2 * aRnd.z)); vec3 p = vec3(cos(a), 0., sin(a) * .55) * (.10 + mix(.80, .46, haze) * aRnd.y * out_); p.y = .012 + (.03 + mix(.30, .10, haze) * aRnd.z * aRnd.z) * out_ - .05 * uAge * uAge * (1. - haze); vec4 v = viewMatrix * modelMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; vA = smoothstep(0., .05, uAge) * exp(-uAge * (1.5 + 1.8 * k)) * step(0., p.y) * mix(.75, .13, haze); gl_PointSize = clamp(length(modelMatrix[1].xyz) * uView * mix(.0055 + .0075 * aRnd.y, .13 + .12 * aRnd.y, haze) / max(-v.z, .1), 1., 110.); }',
    fragmentShader: 'uniform vec3 uMoonCol; varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(uMoonCol * vec3(.86, .94, 1.08) * vA * smoothstep(1., .0, r) * .42, 1.); }' })); puff.frustumCulled = false; puff.visible = false; puff.renderOrder = 7; group.add(puff);

  const lift = V(0, 0), to = V(0, 0); let now = null, last = 0;
  // Turns his head to where the pointer is, as far as a neck goes; with his back to you he keeps looking ahead
  const watch = (camera, x, dt) => { let want = 0; if (now?.leaps) want = now.look; else if (now?.s.look) want = now.s.look + x * 0.35; else if (now && !now.s.kneel) { to.set(x, 0, 0).applyQuaternion(camera.quaternion).multiplyScalar(camera.position.distanceTo(group.position) * 0.9).add(camera.position).sub(group.position); let a = Math.atan2(to.x, to.z) - now.turn; a = Math.atan2(Math.sin(a), Math.cos(a)); want = Math.abs(a) > 2.1 ? 0 : Math.max(-0.95, Math.min(0.95, a)); } own.uLook.value += (want - own.uLook.value) * (1 - Math.exp((now?.leaps ? -7 : -2.6) * dt)); own.uFace.value = now?.face ?? own.uLook.value; };
  // Where and how he stands at a stop, in this window
  const seat = (id, { boat, thin, w: W, half }) => {
    const slim = thin && SEATS[id]?.slim, s = slim && !(W > slim.upTo) ? { ...SEATS[id], ...slim } : SEATS[id]; if (!s) return null;
    const at = s.boat ? s.boat.clone().applyMatrix4(boat.matrixWorld) : s.at.clone(); if (s.across) at.x = s.across * half * -s.at.z; return { ...s, pos: at, turn: s.r + (s.boat ? boat.rotation.y : 0), breeze: [...(s.wind || [0.8, -0.6, 0.7]), 0] };
  };
  const stands = (s, pos, tall, turn, form, wind, H) => {
    group.position.copy(pos); group.quaternion.setFromAxisAngle(lift.set(0, 1, 0), turn); group.scale.set(tall * 0.95, tall, tall * 0.95); group.updateMatrixWorld(true); own.uForm.value = form; own.uDrop.value = s.kneel ? DROP : 0; own.uHome.value = by[s.home].n; own.uWind.value.fromArray(wind);
    dustMat.uniforms.uTall.value = tall; dustMat.uniforms.uView.value = H; group.visible = form > 0.001 || last > 0.001; last = form;
    lift.set(0, 1.1115 - own.uDrop.value, 0); if (own.uLeap.value) lift.applyMatrix4(own.uBone.value[HEAD]); lift.applyMatrix4(group.matrixWorld); shared.uDisc.value.set(lift.x, lift.y, lift.z, tall * smooth(0.2, 1, form) * own.uGlow.value);
  };
  // Puts him at the seat of stop `id`, `form` of the way there: 0 all dust, 1 all stone
  const be = (id, form, view) => {
    const s = seat(id, view); own.uLeap.value = 0; puff.visible = false; if (!s) { group.visible = false; shared.uDisc.value.w = 0; return; }
    own.uLit.value = s.lit ?? 1; own.uGlow.value = s.glow ?? 1; now = { s, form, turn: s.turn, face: s.look ? -s.turn : null }; stands(s, s.pos, s.h, s.turn, form, s.breeze, view.h);
    if (view.still) { own.uLook.value = s.look || 0; own.uFace.value = now.face ?? own.uLook.value; }      // without motion nothing turns his head
  };
  // The leap from one seat to another, t seconds after it began: down in the knees, through the air, down again, and up. From the top of
  // the O he drops into its opening; from the quay he crosses the river, and that way is drawn in the picture, since one end is so near
  const from = V(0, 0), eye = V(0, EYE, 0), wind = [0, 0, 0, 0], flat_ = new Float32Array(16 * COUNT);
  const leap = (idA, idB, t, form, view) => {
    const A = seat(idA, view), B = seat(idB, view), s = clamp((t - OFF) / (DOWN - OFF)), over = !!(A.across || B.across), q = posed(t); let tall, turn;
    // up and down again as things fall: `top` is the highest point, reached after the share m of the flight
    const arc = (y0, y1, high) => { const top = Math.max(y0, y1) + high, U = Math.sqrt(top - y0), D = Math.sqrt(top - y1), m = U / (U + D); return top - (top - y0) * (s / m - 1) ** 2; };
    if (over) {
      const a = A.pos.clone().sub(eye), b = B.pos.clone().sub(eye), da = -a.z, db = -b.z, d = Math.exp(lerp(Math.log(da), Math.log(db), s)); from.set(lerp(a.x / da, b.x / db, s) * d, arc(a.y / da, b.y / db, 0.075) * d, -d).add(eye); tall = lerp(A.h / da, B.h / db, s) * d;
      const way = Math.atan2(b.x - a.x, b.z - a.z), near = (x, y) => { while (y - x > Math.PI) y -= 2 * Math.PI; while (x - y > Math.PI) y += 2 * Math.PI; return y; }, go = near(A.turn, way), end = near(go, B.turn); turn = lerp(lerp(A.turn, go, smooth(0.05, 0.42, t)), end, smooth(0.30, 0.98, s));
    } else { from.lerpVectors(A.pos, B.pos, s); from.y = arc(A.pos.y, B.pos.y, A.h * 0.50); tall = lerp(A.h, B.h, s); turn = lerp(A.turn, B.turn, smooth(0, 1, s)); }
    own.uLeap.value = 1; puff.visible = t > DOWN; puff.material.uniforms.uAge.value = t - DOWN; skeleton(q, flat_); own.uBone.value.forEach((m, i) => m.fromArray(flat_, i * 16));
    const on = smooth(0, 0.28, t), off = smooth(DOWN + 0.35, END, t); for (let i = 0; i < 4; i++) wind[i] = lerp(lerp(A.breeze[i], q.cape[i], on), B.breeze[i], off);
    own.uLit.value = lerp(A.lit ?? 1, B.lit ?? 1, smooth(0.3, 1, s)); own.uGlow.value = lerp(A.glow ?? 1, B.glow ?? 1, smooth(DOWN - 0.12, DOWN + 0.5, t));
    now = { s: s < 0.5 ? A : B, form, turn, leaps: true, look: (A.look || 0) * (1 - smooth(0.62, 0.98, s)), face: A.look ? -turn * (1 - off) : null }; stands(now.s, from, tall, turn, form, wind, view.h);
  };
  // The full sculpture near by, the light one far away and in the water
  // The landing stone lies in the river as long as he is there; `sunk` from 0 to 1 takes it under
  const land = (on, sunk, view) => { slab.on = on && sunk < 0.99; if (!on) return; const s = seat('last', view); quay.position.copy(s.pos); quay.position.y -= 0.12 * sunk; quay.rotation.y = s.turn; quay.scale.set(s.h * 0.95, s.h, s.h * 0.95); slab.y = quay.position.y; slab.k = s.h; };
  const detail = (eye, zoom = 1) => { quay.visible = slab.on && (!!eye || slab.y > 0); quay.scale.y = eye ? slab.k : Math.max(1e-4, slab.y / deep); const sitting = !!now?.s.kneel, whole = now && now.form > 0.02, close = !!eye && now && group.position.distanceTo(eye) * zoom < 13 * now.s.h; [stand, sit].forEach((p, i) => { const on = whole && !!i === sitting; p[0].visible = on && close; p[1].visible = on && !close; p[1].castShadow = on && now.form > 0.6 && !now.leaps; }); dust.forEach((d, i) => (d.visible = !!eye && !!now && !!i === sitting && now.form > 0.001 && now.form < 0.999)); };
  return { group, quay, gate: SEATS.gate.at, be, leap, land, watch, detail, own, tall: () => 1.18 - own.uDrop.value, dispose: () => { dustMat.dispose(); puff.material.dispose(); } };
}
