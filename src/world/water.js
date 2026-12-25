// The Nile at night. Low down it is a near-mirror with slow ripples; from above you see the waves themselves, the lanes the wind
// makes, the sand under the shallows, and the moon and the fires broken up on it.
import * as THREE from 'three';
import { seeded, clamp } from './math.js';
import { ground } from './land.js';
import { bake } from './sky.js';

// One square of waves that repeats without a seam: many small sines, most of them running with the wind. Red and green hold the slope.
export const swell = (n = 512) => {
  const r = seeded(77), list = []; for (let i = 0; i < 64; i++) { const k = 3.2 * Math.pow(15, Math.pow((i + 0.5) / 64, 0.85)), a = 0.6 + (r() + r() + r() - 1.5) * (0.75 + 0.55 * (i / 64)), x = Math.round(Math.cos(a) * k), y = Math.round(Math.sin(a) * k), l = Math.hypot(x, y) || 1; list.push([x, y, r() * 6.2832, Math.exp(-l * l / 2600) * (0.75 + 0.5 * r()), l]); }
  const power = Math.sqrt(list.reduce((s, w) => s + (w[3] * w[3]) / 2, 0));
  return bake(n, n, `void main(){ vec2 s = vec2(0.); float c;\n${list.map(([x, y, f, b, l]) => `c = cos(dot(vUv, vec2(${x}., ${y}.)) * 6.2831853 + ${f.toFixed(3)}) * ${(b / power).toFixed(4)}; s += c * vec2(${(x / l).toFixed(4)}, ${(y / l).toFixed(4)});`).join('\n')}\ngl_FragColor = vec4(s / 7. + .5, 0., 1.); }`, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 4 });
};
// How deep the river is around the town, from the same ground the sand is made of
const BED = [-180, -330, 380, 310];
function depths(n = 224) { const px = new Uint8Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) px[j * n + i] = clamp((ground(BED[0] + ((i + 0.5) / n) * BED[2], BED[1] + ((j + 0.5) / n) * BED[3]) + 2.5) / 3.5) * 255; const t = new THREE.DataTexture(px, n, n, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }

export function river(make, mirror, waves, tier) {
  const m = make({
    attrs: '', move: '', uniforms: { tMirror: { value: mirror.texture }, tWave: { value: waves }, tBed: { value: depths() }, uMirrorM: { value: new THREE.Matrix4() }, uPart: { value: new THREE.Vector2(1, 1) }, uReach: { value: 0.998 }, uRough: { value: 1 } },
    head: `uniform sampler2D tMirror, tWave, tBed; uniform mat4 uMirrorM; uniform vec2 uPart; uniform float uRough, uReach; vec2 dx_, dy_; vec2 wave(vec2 q, mat2 m, float k){ return (textureGrad(tWave, q, m * dx_ * k, m * dy_ * k).rg - .5) * 7.; }`,
    surface: /* glsl */`
      vec3 V = cameraPosition - vW; float far = length(V); vec3 v = V / far; vec2 p = vW.xz; float t = uTime, near = smoothstep(90., 6., far), above = smoothstep(2.2, 10., cameraPosition.y);
      dx_ = dFdx(p); dy_ = dFdy(p); vec4 a = texture2D(uNoise, p * vec2(.045, .10) + vec2(t * .0050, t * .0085)), b = texture2D(uNoise, p * vec2(.16, .31) - vec2(t * .012, t * .007)), d = vec4(.5); if (near > 0.) d = textureGrad(uNoise, p * vec2(.55, .9) + vec2(-t * .021, t * .026), dx_ * vec2(.55, .9), dy_ * vec2(.55, .9));
      vec2 r = ((a.rg - .5) + (b.gr - .5) * .62 + (d.rg - .5) * .34 * near) * uRough;
      // the waves, three sizes of them, each running its own way; the wind leaves lanes of smooth water between. Low down they do not show and are left out
      const mat2 A = mat2(.819, .574, -.574, .819), B = mat2(.643, -.766, .766, .643); float lane = 0.; vec2 s = vec2(0.); if (above > .001) { lane = smoothstep(.30, .70, textureGrad(uNoise, p * vec2(.0036, .0094) + vec2(t * .0007, 0.), dx_ * vec2(.0036, .0094), dy_ * vec2(.0036, .0094)).r * .72 + a.g * .28); s = wave(p / 37. - vec2(t * .010, t * .016), mat2(1.), 1. / 37.) * .58 + wave(A * p / 14.6 - vec2(t * .021, t * .012), A, 1. / 14.6) * A * .66 + wave(B * p / 5.7 - vec2(t * .026, -t * .031), B, 1. / 5.7) * B * .50; s *= mix(.042, .118, lane) * uRough; }
      float F = mix(.02 + .98 * pow(1. - clamp(v.y + r.y * .10, 0., 1.), 5.), .035 + .965 * pow(1. - clamp(dot(v, normalize(vec3(-s.x, 1., -s.y))), 0., 1.), 4.4), above);
      vec2 off = mix(r * vec2(.0042, .0115) * (1. + 5. * v.y) * far, s * min(far * .20, 15.), above); vec4 q = uMirrorM * vec4(vW + vec3(off.x, 0., off.y), 1.); vec2 uv = q.xy / q.w; vec3 m = vec3(0.); float tw = 0., sm = (.0020 + .0062 * smoothstep(3., 60., far)) * uRough * (1. - .45 * above), j = ign(gl_FragCoord.xy) - .5;
      const int K = ${tier > 1 ? 5 : 3}; for (int i = -K; i <= K; i++) { float o = (float(i) + j) * ${tier > 1 ? '.75' : '1.2'}, k = exp(-o * o * .13); m += min(textureLod(tMirror, clamp(uv + vec2(0., o * sm), vec2(.002), vec2(.998, uReach)) * uPart, 0.).rgb, vec3(9.)) * k; tw += k; } m /= tw;
      // what shows through it: silt further out, sand in the shallows
      float depth = 2.5 - texture2D(tBed, (p - vec2(${BED[0]}., ${BED[1]}.)) / vec2(${BED[2]}., ${BED[3]}.)).r * 3.5 + (b.r - .5) * .22; vec3 moonIn = uMoonCol * max(uMoon.y, .06) * .46 + uZen * 1.5 + uHor;
      vec3 deep = uHor * .10 + uZen * .4 + (vec3(.0075, .0092, .0080) + vec3(.34, .26, .165) * exp(-max(depth, 0.) * vec3(2.3, 1.45, 1.75))) * moonIn * mix(.35, .62, above);
      // slopes turned to the moon are a little lighter, so the water never goes flat
      deep += moonIn * vec3(.0052, .0076, .0098) * above * max(0., .55 + 5.5 * dot(s, -normalize(uMoon.xz))) * mix(.6, 1.25, lane);
      // the moon's path: many small mirrors, only some of them turned the right way
      vec2 h = normalize(uMoon.xz); float side = dot(normalize(-v.xz), vec2(-h.y, h.x)), ahead = step(0., dot(-v.xz, h)), wide = .035 + .10 * (1. - smoothstep(.0, .30, abs(v.y - uMoon.y))); float path = exp(-side * side / (wide * wide)) * ahead * (1. - above);
      // spark size follows the distance, so the path stays made of points of light all the way out
      float glint = 0.; if (path > 2e-5) { float lod = log2(max(far, 1.)), l0 = floor(lod), s1 = exp2(l0), s2 = s1 * 2.; vec2 k1 = vec2(3.2 / s1, 11. / (s1 * s1)), k2 = vec2(3.2 / s2, 11. / (s2 * s2)), ta = vec2(t * .011, t * .046), tb = vec2(t * .017, -t * .037);
        #define SPARK(k, u, o) textureGrad(uNoise, p * k * u + o, dx_ * k * u, dy_ * k * u).b
        float g1 = SPARK(k1, 1., ta) + SPARK(k1, 1.31, tb), g2 = SPARK(k2, 1., ta) + SPARK(k2, 1.31, tb); glint = clamp((mix(g1, g2, lod - l0) + (b.r - .5) * .35 - 1.10) * 3.2, 0., 1.); glint *= glint; }
      c = mix(deep, m * .95, min(F * (1. + .7 * above), 1.)); c += uMoonCol * path * (glint * 1.5 + .012) * smoothstep(-.02, .10, uMoon.y) * smoothstep(.75, .10, uMoon.y) * (.25 + .75 * F);
      if (above > .01) {                                                    // from above every wave is judged by its own slope
        vec3 H = normalize(v + uMoon); vec2 want = -H.xz / H.y, miss = s - want; float w = .017 + .030 * smoothstep(30., 170., far), hit = exp(-dot(miss, miss) / (2. * w * w)), glow = exp(-dot(want, want) / .034);
        vec4 z = uShadowM * vec4(vW + vec3(s.x, 0., s.y) * 14., 1.); float open = uShade < .5 || any(greaterThan(abs(z.xyz - .5), vec3(.5))) ? 1. : step(z.z - .0015, textureLod(tShadow, z.xy, 0.).r); c += uMoonCol * above * (mix(.10, 1., open) * hit * 1.15 + glow * .010);
      }
      c += uMoonCol * .035 * smoothstep(.11, .02, abs(depth - .06 + .05 * sin(t * .8 + p.x * .35))) * smoothstep(.35, .62, b.b) * above;
      vec3 L = uBoat.xyz - vW; float l2 = dot(L, L); c += uFireCol * uBoat.w * .035 / (1. + l2 * .5);`
  });
  // Many pieces, small around the town and large far out. On two huge triangles built-in graphics work out the place of a pixel a little differently
  // in every frame, and the reflections tremble
  const sheet = new THREE.PlaneGeometry(2, 2, 40, 40).rotateX(-Math.PI / 2), at = sheet.attributes.position; for (let i = 0; i < at.count; i++) { const x = at.getX(i), z = at.getZ(i); at.setXYZ(i, x * Math.abs(x) * 1800, 0, z * Math.abs(z) * (z < 0 ? 2065 : 1535) - 35); }
  const mesh = new THREE.Mesh(sheet, m); mesh.frustumCulled = false; mesh.renderOrder = 1; return mesh;
}
