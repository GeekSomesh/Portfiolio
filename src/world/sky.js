// The night: a real sky for the latitude of Giza, a full moon that rises inside the O, and the Milky Way. It stays night to the end.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { seeded, lerp, clamp } from './math.js';
import { moonSeat } from './plan.js';
import { bright } from './stars.js';

// Where things are. The camera's first view looks south-east, so that the point where Sirius rises falls inside the O.
const rad = Math.PI / 180, lat = 30 * rad, SIRIUS = [6.7525 * 15 * rad, -16.716 * rad];
const seat = { alt: Math.asin(moonSeat.y), side: Math.atan2(moonSeat.x, -moonSeat.z) };
const cosAz = (Math.sin(SIRIUS[1]) - Math.sin(lat) * Math.sin(seat.alt)) / (Math.cos(lat) * Math.cos(seat.alt)), FACE = Math.acos(cosAz) - seat.side;   // compass bearing the first view faces
const H0 = -Math.acos((Math.sin(seat.alt) - Math.sin(lat) * Math.sin(SIRIUS[1])) / (Math.cos(lat) * Math.cos(SIRIUS[1])));                             // hour angle of anything on Sirius's track as it passes the O
export const DUSK = 16.1 * 15 * rad, DAWN = SIRIUS[0] + H0 + 2 * Math.PI;                                                                              // sidereal time of the first and last view
const MOON_RA = DUSK - H0;                                                                                                                             // a full moon on the same track, rising as the night begins
export const hourAngle = (t) => lerp(DUSK, DAWN, t);

// Equatorial coordinates to world directions at a sidereal time
export function turn(time, out = new THREE.Matrix3()) {
  const c = Math.cos(time), s = Math.sin(time), sf = Math.sin(lat), cf = Math.cos(lat), sa = Math.sin(FACE), ca = Math.cos(FACE);
  const up = [cf * c, cf * s, sf], north = [-sf * c, -sf * s, cf], east = [-s, c, 0], mix = (a, b) => north.map((n, i) => n * a + east[i] * b);
  const right = mix(-sa, ca), fwd = mix(ca, sa); return out.set(...right, ...up, -fwd[0], -fwd[1], -fwd[2]);
}
const eq = (ra, dec) => new THREE.Vector3(Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec));
const m3 = new THREE.Matrix3(), moonEq = eq(MOON_RA, SIRIUS[1]);
export const moonAt = (t, out = new THREE.Vector3()) => out.copy(moonEq).applyMatrix3(turn(hourAngle(t), m3));
// Where the sky turns around: the Moon's north points there, so it lies on its side as it rises
export const POLE = new THREE.Vector3(-Math.cos(lat) * Math.sin(FACE), Math.sin(lat), -Math.cos(lat) * Math.cos(FACE));
export const SUN = (() => { const a = 66 * rad - FACE; return new THREE.Vector3(Math.sin(a), -0.05, -Math.cos(a)).normalize(); })();   // below the horizon, to the left

// Colour of the night by the hour, from the last of the dusk at 0 to the darkest hour at 1. Linear light.
const KEYS = [
  { t: 0, zen: [0.0009, 0.0021, 0.0078], hor: [0.0060, 0.0118, 0.0270], sun: [0.010, 0.006, 0.008], moon: [1.06, 1.00, 0.88], fog: 0.0044, h: 3.2, star: 1.1, fire: 1, exp: 1.18, amb: 1 },
  { t: 0.35, zen: [0.0008, 0.0019, 0.0070], hor: [0.0044, 0.0092, 0.0215], sun: [0, 0, 0], moon: [0.90, 0.96, 1.06], fog: 0.0030, h: 4, star: 1.25, fire: 1, exp: 1.18, amb: 1 },
  { t: 1, zen: [0.0006, 0.0015, 0.0058], hor: [0.0040, 0.0084, 0.0200], sun: [0, 0, 0], moon: [0.98, 1.00, 1.02], fog: 0.0036, h: 3.4, star: 1.3, fire: 1, exp: 1.18, amb: 1 }
];
export function night(t) {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const a = KEYS[i], b = KEYS[i + 1], f = clamp((t - a.t) / (b.t - a.t)), out = {};
  for (const k in a) out[k] = Array.isArray(a[k]) ? a[k].map((v, j) => lerp(v, b[k][j], f)) : lerp(a[k], b[k], f);
  return out;
}

// Shared by the sky, the haze on every surface, and the moonbeams.
export const AIR = /* glsl */`
  uniform vec3 uMoon, uMoonCol, uZen, uHor, uSun, uSunCol; uniform float uFog, uFogH, uHalo;
  vec3 skyBase(vec3 d){
    float y = max(d.y, 0.), m = max(dot(d, uMoon), 0.); vec3 c = mix(uHor, uZen, pow(smoothstep(0., .72, y), .62));
    if (uSunCol.r > 0.) { float az = dot(normalize(d.xz + vec2(1e-5)), normalize(uSun.xz)) * .5 + .5, a2 = az * az, side = a2 * a2 * az; c += uSunCol * side * (exp(-y * 9.) + vec3(.34,.62,1.3) * exp(-y * 3.4) * .16); }
    float low = exp(-y * 5.), m2 = m * m, m4 = m2 * m2, m8 = m4 * m4, m15 = m8 * m4 * m2 * m, m30 = m15 * m15, m60 = m30 * m30, m120 = m60 * m60;     // to the powers of 9, 60 and 420
    return c + uMoonCol * (vec3(.0085,.0135,.0230) * m8 * m + vec3(.030,.038,.052) * m60 + .115 * m120 * m120 * m120 * m60) * uHalo * (.65 + .8 * low);
  }
  vec4 air(vec3 cam, vec3 p){
    vec3 v = p - cam; float L = length(v), a = exp(-abs(cam.y) / uFogH), b = exp(-max(p.y, 0.) / uFogH), dy = max(p.y, 0.) - abs(cam.y);
    float T = exp(-uFog * L * (abs(dy) < .02 ? a : uFogH * (a - b) / dy)); vec3 d = v / L;
    return vec4(skyBase(normalize(vec3(d.x, abs(d.y) * .5 + .02, d.z))) * (1. - T), T);
  }`;

const quadVert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const NOISE = /* glsl */`
  float h3(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * n3(p); p = p * 2.03 + 7.1; a *= .52; } return s; }`;

export function bake(w, h, fragment, o = {}) {
  const target = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, ...o });
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: quadVert, fragmentShader: 'varying vec2 vUv;' + NOISE + fragment }));
  return { target, texture: target.texture, mesh: quad._mesh, draw(r) { r.setRenderTarget(target); quad.render(r); r.setRenderTarget(null); }, dispose() { target.dispose(); quad.material.dispose(); quad.dispose(); } };
}
export const dome = (shared, gal, full, tier) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { ...shared, tGal: { value: gal }, uTurn: { value: new THREE.Matrix3() }, uGal: { value: 0.03 }, tFull: { value: full }, uPole: { value: POLE }, uMoonR: { value: 0.0305 }, uMoonLit: { value: new THREE.Vector2(1.55, 1) }, uNear: { value: 0 } },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: /* glsl */`varying vec3 vD; uniform sampler2D tGal, tFull, uNoise; uniform mat3 uTurn; uniform vec3 uPole; uniform vec2 uMoonLit; uniform float uGal, uMoonR, uNear, uTime; ${AIR}
      void main(){
        vec3 d = normalize(vD), c = skyBase(d); float y = max(d.y, 0.);
        vec3 e = transpose(uTurn) * d; vec3 g = textureLod(tGal, vec2(atan(e.y, e.x) / 6.2831853 + .5 + .5, asin(clamp(e.z, -1., 1.)) / 3.14159265 + .5), 0.).rgb; c += g * g * uGal * smoothstep(.0, .22, y);
        // thin cloud, lit by the moon
        vec2 q = d.xz / (y + .14); q = vec2(q.x * .05 + uTime * .0005, q.y * .13); float n = texture2D(uNoise, q + .13).r * .62 + texture2D(uNoise, q * 2.6 + vec2(.4, uTime * .0008)).g * .38;
        float cl = smoothstep(.52, .78, n) * smoothstep(.02, .10, y) * smoothstep(.62, .14, y), near = max(dot(d, uMoon), 0.);
        c = mix(c, uHor * 1.25 + uMoonCol * (.012 + .10 * pow(near, 26.)) + uSunCol * .3 * pow(dot(normalize(d.xz + 1e-5), normalize(uSun.xz)) * .5 + .5, 6.), cl * .42);
        // the moon, its north towards the pole of the sky; close up, thin cloud passes before it
        vec3 r = normalize(cross(uMoon, vec3(0., 1., 0.))), u = cross(r, uMoon); vec2 m = vec2(dot(d, r), dot(d, u)) / uMoonR, n_ = normalize(vec2(dot(uPole, r), dot(uPole, u))); float L = length(m), w_ = max(fwidth(L), .004);
        if (dot(d, uMoon) > 0. && L < 1. + w_) { vec3 t = pow(texture2D(tFull, vec2(dot(m, vec2(n_.y, -n_.x)), dot(m, n_)) * min(1., (1. - w_ * .7) / max(L, .01)) / 1.02 * .5 + .5).rgb, vec3(uMoonLit.y)); c = mix(c, t * uMoonCol * uMoonLit.x, smoothstep(1. + w_ * .5, 1. - w_ * .8, L)); }
        if (uNear > .001) { vec2 k = m * vec2(.085, .30) + vec2(uTime * .0032, 0.); float f = texture2D(uNoise, k).r * .56 + texture2D(uNoise, k * 2.7 + vec2(uTime * .0021, .37)).g * .30 + texture2D(uNoise, k * 7.1 + .11).b * .14, band = smoothstep(.47, .74, f + .10 * (-m.y - .25)) * uNear; c = mix(c, uHor * .5 + uMoonCol * vec3(.70, .88, 1.16) * (.003 + .046 * smoothstep(1.7, .2, L)), band * .55); c += uMoonCol * vec3(.030, .046, .075) * exp(-max(L - 1., 0.) * 4.) * step(1., L) * uNear; }
        ${tier > 1 ? '' : 'c *= .985 + .03 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));'} gl_FragColor = vec4(c, 1.); }` }));
  m.frustumCulled = false; m.renderOrder = 2; return m;                // after everything solid, so covered sky costs nothing
};

// Real bright stars, then a few thousand faint ones, thicker toward the Milky Way.
export function stars(shared, count = 2600) {
  const r = seeded(41), pos = [], mag = [], col = [], tint = (bv) => { const t = clamp((bv + 0.3) / 2); return [lerp(0.72, 1, Math.min(1, t * 1.7)), lerp(0.83, 0.80, t), lerp(1.08, 0.52, t)]; };
  for (const [ra, dec, m, bv] of bright) { const v = eq(ra * 15 * rad, dec * rad); pos.push(v.x, v.y, v.z); mag.push(m); col.push(...tint(bv)); }
  const pole = new THREE.Vector3(-0.8676661, -0.1980764, 0.4559838);
  for (let i = 0; i < count;) { const z = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - z * z), v = new THREE.Vector3(s * Math.cos(a), s * Math.sin(a), z), b = Math.abs(v.dot(pole)); if (r() > 0.32 + 0.68 * Math.exp(-b * 5)) continue; pos.push(v.x, v.y, v.z); mag.push(6.4 - 3.2 * Math.pow(r(), 2.4) ); col.push(...tint(r() * 1.5 - 0.2)); i++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aMag', new THREE.Float32BufferAttribute(mag, 1)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uTurn: { value: new THREE.Matrix3() }, uPx: { value: 1 }, uStar: { value: 1 }, uFlat: { value: 1 } },
    vertexShader: /* glsl */`attribute float aMag; attribute vec3 aCol; uniform mat3 uTurn; uniform float uPx, uStar, uTime, uFlat; uniform vec3 uMoon; varying vec3 vC; varying float vS;
      void main(){ vec3 d = uTurn * position; vec4 q = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(d, 1.); gl_Position = q.xyww; float lum = pow(2.512, 1.6 - aMag);
        float ext = smoothstep(.0, .16, d.y) * (1. - .75 * pow(max(dot(d, uMoon), 0.), 14.)), tw = 1. + .22 * sin(uTime * (1.7 + fract(aMag * 7.31) * 2.) + aMag * 91.) * smoothstep(.5, .06, d.y);
        float size = clamp(1.25 + .66 * log2(1. + lum * 2.2), 1.25, 5.) * uPx; gl_PointSize = max(size * 2.2, 2.); vS = size / gl_PointSize; vC = aCol * min(lum * 1.9 + .30, 9.) * ext * tw * uStar * (d.y > -.01 ? 1. : 0.); }`,
    fragmentShader: 'varying vec3 vC; varying float vS; void main(){ float r = length(gl_PointCoord - .5) * 2.; float a = exp(-r * r * 5.5) + .10 * exp(-r * 4.); gl_FragColor = vec4(vC * a * smoothstep(1., .75, r), 1.); }' }));
  p.frustumCulled = false; p.renderOrder = -2; return p;
}
export { eq };
