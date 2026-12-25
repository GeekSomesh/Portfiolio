import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { seeded, lerp, clamp } from '../shared/math.js';

// Dawn, keyed by the height of the sun in degrees. Linear colour.
const KEYS = [
  { e: -4, zen: [0.008, 0.020, 0.060], hor: [0.030, 0.062, 0.120], glow: [0.52, 0.19, 0.07], sun: [0, 0, 0], fog: 0.0036, h: 2.6, night: 1, hemi: 0.5, dry: 0 },
  { e: -0.4, zen: [0.016, 0.050, 0.140], hor: [0.085, 0.160, 0.250], glow: [2.10, 0.74, 0.20], sun: [1.8, 0.62, 0.18], fog: 0.0034, h: 2.8, night: 1, hemi: 0.62, dry: 0 },
  { e: 5, zen: [0.045, 0.135, 0.320], hor: [0.260, 0.360, 0.460], glow: [2.60, 1.30, 0.50], sun: [8.6, 4.5, 1.9], fog: 0.0030, h: 4, night: 0.45, hemi: 0.8, dry: 0.03 },
  { e: 11, zen: [0.070, 0.200, 0.460], hor: [0.400, 0.540, 0.680], glow: [2.00, 1.36, 0.78], sun: [9.4, 6.4, 3.8], fog: 0.0017, h: 5.5, night: 0.08, hemi: 0.95, dry: 0.1 },
  { e: 24, zen: [0.085, 0.235, 0.540], hor: [0.480, 0.640, 0.820], glow: [1.10, 1.06, 0.96], sun: [10.4, 8.6, 6.4], fog: 0.0009, h: 9, night: 0, hemi: 1.15, dry: 0.3 }
];
export function dawn(e) {
  let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1].e) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = clamp((e - a.e) / (b.e - a.e)), mix = (k) => (Array.isArray(a[k]) ? a[k].map((v, j) => lerp(v, b[k][j], t)) : lerp(a[k], b[k], t));
  return { zen: mix('zen'), hor: mix('hor'), glow: mix('glow'), sun: mix('sun'), fog: mix('fog'), h: mix('h'), night: mix('night'), exp: lerp(1.12, 1.5, clamp((e - 5) / 19)), hemi: mix('hemi'), dry: mix('dry') };
}

// Shared by the sky, the haze on every surface, and the light shafts.
export const AIR = /* glsl */`
  uniform vec3 uSun, uZen, uHor, uGlow, uMid; uniform float uFog, uFogH, uReach;
  vec3 skyBase(vec3 d){
    float y = max(d.y, 0.), az = dot(normalize(d.xz + vec2(1e-5)), normalize(uSun.xz)) * .5 + .5, s = max(dot(d, uSun), 0.);
    float side = pow(az, 7.);                                  // orange at the horizon, straw above it, then clean blue: no mauve
    vec3 low = mix(uHor, uGlow, side * .92), mid = mix(uHor * 1.12, uMid, side), c = mix(low, mid, smoothstep(-.01, .13, y)); c = mix(c, uZen, smoothstep(.05, uReach, y));
    return c + uGlow * (.30 * pow(s, 40.) + .10 * pow(s, 9.) * exp(-y * 7.));
  }
  vec4 air(vec3 cam, vec3 p){
    vec3 v = p - cam; float L = length(v), a = exp(-abs(cam.y) / uFogH), b = exp(-max(p.y, 0.) / uFogH), dy = max(p.y, 0.) - abs(cam.y);
    float T = exp(-uFog * L * (abs(dy) < .02 ? a : uFogH * (a - b) / dy)); vec3 d = v / L;
    return vec4(skyBase(normalize(vec3(d.x, abs(d.y) * .4 + .03, d.z))) * (1. - T), T);
  }`;

export const skyShader = {
  vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
  fragmentShader: /* glsl */`varying vec3 vD; uniform sampler2D uNoise; uniform float uTime, uNight, uStar; uniform vec3 uSunCol; ${AIR}
    float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    void main(){
      vec3 d = normalize(vD); vec3 c = skyBase(d); float y = max(d.y, 0.);
      vec2 q = d.xz / (y + .16); q = vec2(q.x * .055 + uTime * .0006, q.y * .15);
      float n = texture2D(uNoise, q + .13).r * .62 + texture2D(uNoise, q * 2.7 + vec2(.4, uTime * .0009)).g * .38;
      float band = smoothstep(.02, .10, y) * smoothstep(.75, .16, y), cl = smoothstep(.47, .72, n) * band;
      float az = dot(normalize(d.xz + vec2(1e-5)), normalize(uSun.xz)) * .5 + .5;
      vec3 lit = mix(uHor * 1.3, uGlow * vec3(.62, .60, .66), pow(az, 4.) * smoothstep(.6, .05, y));
      c = mix(c, lit, cl * .5);
      vec3 g = d * 210., id = floor(g); float h = hash(id), r = length(fract(g) - .5);
      c += vec3(.8, .9, 1.) * step(.9975, h) * smoothstep(.34, .0, r) * (h - .9975) * 400. * 1.4 * uStar * smoothstep(.12, .5, y);
      float s = dot(d, uSun); c += uSunCol * (smoothstep(.99985, .99993, s) * 9. + .012 / (1.0004 - s) * .012) * smoothstep(-.004, .004, d.y);
      gl_FragColor = vec4(c, 1.); }`
};

// Tileable cloud noise in four channels, made once on the CPU.
export function noiseTexture(n = 512) {
  const layer = (seed, freq, oct, sx = 1) => {
    const r = seeded(seed), out = new Float32Array(n * n); let amp = 1, sum = 0;
    for (let o = 0; o < oct; o++) {
      const f = freq << o, fx = Math.max(1, Math.round(f * sx)), g = Float32Array.from({ length: fx * f }, () => r());
      for (let y = 0; y < n; y++) { const v = (y / n) * f, j = v | 0, b = v - j, tb = b * b * (3 - 2 * b), j1 = (j + 1) % f; for (let x = 0; x < n; x++) { const u = (x / n) * fx, i = u | 0, a = u - i, ta = a * a * (3 - 2 * a), i1 = (i + 1) % fx; out[y * n + x] += amp * lerp(lerp(g[j * fx + i], g[j * fx + i1], ta), lerp(g[j1 * fx + i], g[j1 * fx + i1], ta), tb); } }
      sum += amp; amp *= 0.55;
    }
    return out.map((v) => v / sum);
  };
  const a = layer(3, 4, 6), b = layer(8, 5, 6), c = layer(15, 32, 3), d = layer(21, 4, 5, 6), px = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { px[i * 4] = clamp((a[i] - 0.5) * 1.7 + 0.5) * 255; px[i * 4 + 1] = clamp((b[i] - 0.5) * 1.7 + 0.5) * 255; px[i * 4 + 2] = c[i] * 255; px[i * 4 + 3] = d[i] * 255; }
  return repeat(new THREE.DataTexture(px, n, n));
}
// The cracked polygons a salt flat dries into, drawn once by the graphics card.
// Red is distance to the nearest ridge, green a random value per plate.
export function crustTexture(n = 768, cells = 13) {
  const r = seeded(5), warp = seeded(9), W = Array.from({ length: 6 }, () => (warp() * 6.283).toFixed(4)), px = new Float32Array(cells * cells * 4);
  for (let i = 0; i < cells * cells; i++) for (let k = 0; k < 3; k++) px[i * 4 + k] = r();
  const seeds = new THREE.DataTexture(px, cells, cells, THREE.RGBAFormat, THREE.FloatType); seeds.needsUpdate = true;
  const target = new THREE.WebGLRenderTarget(n, n, { depthBuffer: false, generateMipmaps: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8 });
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { tSeed: { value: seeds } }, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: /* glsl */`
    uniform highp sampler2D tSeed;
    void main(){
      vec2 q = (gl_FragCoord.xy - .5) / ${n}., a = q * 6.283;
      vec2 u = q * ${cells}. + vec2(.16 * sin(a.y * 9. + ${W[0]}) + .1 * sin(a.x * 14. + a.y * 5. + ${W[1]}) + .05 * sin(a.y * 31. + a.x * 23. + ${W[4]}), .16 * sin(a.x * 8. + ${W[2]}) + .1 * sin(a.y * 13. - a.x * 6. + ${W[3]}) + .05 * sin(a.x * 29. - a.y * 19. + ${W[5]}));
      vec2 c = floor(u); float d1 = 9., d2 = 9., id = 0.;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 k = c + vec2(i, j); vec3 p = texelFetch(tSeed, ivec2(mod(k, ${cells}.)), 0).xyz; float d = length(k + .12 + p.xy * .76 - u); if (d < d1) { d2 = d1; d1 = d; id = p.z; } else if (d < d2) d2 = d; }
      gl_FragColor = vec4(clamp((d2 - d1) * 1.7, 0., 1.), id, 0., 1.); }` }));
  return { target, texture: target.texture, mesh: quad._mesh, draw(renderer) { renderer.setRenderTarget(target); quad.render(renderer); renderer.setRenderTarget(null); }, dispose() { target.dispose(); seeds.dispose(); quad.material.dispose(); quad.dispose(); } };
}
function repeat(t) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }
