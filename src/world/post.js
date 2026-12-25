// Moonbeams through the haze, bloom round the fires, film response, and a quiet side of the picture for the words.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { AIR } from './sky.js';

const vert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
// Half the memory traffic, for built-in graphics; the materials dither what they write, so its coarser steps do not show
export const LEAN = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat };

// Built-in graphics smooth edges here, along the lines they find in the finished picture (after FXAA 3.11), at a seventh of the cost of multisampling
const EDGES = /* glsl */`
  float eye(vec2 p){ vec3 c = textureLod(tMain, min(p, uTop), 0.).rgb; float l = dot(c, vec3(.299, .587, .114)); return sqrt(l / (.35 + l)); }
  vec3 main_colour(vec2 uv){
    float M = eye(uv), S = eye(uv - vec2(0., uPx.y)), T = eye(uv + vec2(0., uPx.y)), W = eye(uv - vec2(uPx.x, 0.)), E = eye(uv + vec2(uPx.x, 0.)), hi = max(M, max(max(S, T), max(W, E))), lo = min(M, min(min(S, T), min(W, E))), range = hi - lo;
    if (range >= max(.022, hi * .09)) {
    float SW = eye(uv - uPx), TE = eye(uv + uPx), SE = eye(uv + vec2(uPx.x, -uPx.y)), TW = eye(uv + vec2(-uPx.x, uPx.y));
    bool flat_ = abs(TW + TE - 2. * T) + 2. * abs(W + E - 2. * M) + abs(SW + SE - 2. * S) >= abs(TW + SW - 2. * W) + 2. * abs(T + S - 2. * M) + abs(TE + SE - 2. * E);
    float a = flat_ ? S : W, b = flat_ ? T : E, ga = abs(a - M), gb = abs(b - M), g = .25 * max(ga, gb), len = flat_ ? uPx.y : uPx.x, mid = .5 * ((ga >= gb ? a : b) + M); if (ga >= gb) len = -len;
    vec2 cur = uv + (flat_ ? vec2(0., len * .5) : vec2(len * .5, 0.)), o = flat_ ? vec2(uPx.x, 0.) : vec2(0., uPx.y), p1 = cur - o, p2 = cur + o; float e1 = eye(p1) - mid, e2 = eye(p2) - mid; bool r1 = abs(e1) >= g, r2 = abs(e2) >= g;
    for (int i = 0; i < 7; i++) { if (r1 && r2) break; float q = i < 2 ? 1. : i < 5 ? 2. : 5.; if (!r1) { p1 -= o * q; e1 = eye(p1) - mid; r1 = abs(e1) >= g; } if (!r2) { p2 += o * q; e2 = eye(p2) - mid; r2 = abs(e2) >= g; } }
    float d1 = flat_ ? uv.x - p1.x : uv.y - p1.y, d2 = flat_ ? p2.x - uv.x : p2.y - uv.y, k = (((d1 < d2 ? e1 : e2) < 0.) != (M < mid)) ? .5 - min(d1, d2) / (d1 + d2) : 0.;
    float s = smoothstep(0., 1., clamp(abs((2. * (S + T + W + E) + SW + SE + TW + TE) / 12. - M) / range, 0., 1.)); k = max(k, s * s * .55);
    uv += flat_ ? vec2(0., k * len) : vec2(k * len, 0.); }
    return textureLod(tMain, min(uv, uTop), 0.).rgb; }`;

const ONE = new THREE.Vector2(1, 1);

export class Film {
  constructor(renderer, tier, air) {
    this.r = renderer; this.steps = tier > 1 ? 26 : 10; this.haze = tier > 1 ? 0.3 : 0.25;
    const kind = tier > 1 ? {} : LEAN; this.main = target({ ...kind, depthBuffer: true, samples: tier > 1 ? 4 : 0, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.vol = [target(), target()]; this.down = Array.from({ length: 6 }, () => target(kind)); this.up = Array.from({ length: 5 }, () => target(kind));
    // How far the scene fills its picture: 1 at rest, less on the way on a slower computer
    this.k = 1; this.sub = new THREE.Vector2(1, 1); const sub = { uSub: { value: this.sub } };
    const mat = (uniforms, fragmentShader) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, fragmentShader: 'varying vec2 vUv;' + fragmentShader, vertexShader: vert, depthTest: false, depthWrite: false, toneMapped: false }));
    this.shaft = mat({ ...air, ...sub, tDepth: { value: null }, tShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uBeam: { value: new THREE.Color() }, uNoise: { value: null }, uTime: { value: 0 }, uOn: { value: 0 } }, /* glsl */`
      uniform vec4 uFire[20], uBoat; uniform vec3 uFireCol; uniform float uScale[10]; uniform highp sampler2D tDepth, tShadow; uniform sampler2D uNoise; uniform mat4 uShadowM, uInv; uniform vec2 uSub; uniform vec3 uCam, uBeam; uniform float uTime, uOn; ${AIR}
      void main(){
        vec4 h = uInv * vec4(vUv * 2. - 1., texture2D(tDepth, vUv * uSub).r * 2. - 1., 1.); vec3 v = h.xyz / h.w - uCam; float far = length(v), L = min(far, 210.); vec3 d = v / far;
        float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), sum = 0., prev = 0.;
        for (int i = 0; i < ${this.steps}; i++) {
          float f = (float(i) + j) / float(${this.steps}), t = L * pow(f, 1.35), dt = t - prev; prev = t; vec3 p = uCam + d * t; if (p.y < 0.) break;
          vec4 s = uShadowM * vec4(p, 1.); float lit = 1.;
          if (all(greaterThan(s.xyz, vec3(0.))) && all(lessThan(s.xyz, vec3(1.)))) lit = step(s.z - .0015, textureLod(tShadow, s.xy, 0.).r);
          float wisps = .55 + .9 * textureLod(uNoise, p.xz * .008 + vec2(uTime * .0022, 0.), 0.).r;
          sum += lit * exp(-p.y / (uFogH * 1.5)) * wisps * dt * exp(-uFog * t * .8);
        }
        float c = dot(d, uMoon), g = .74, hg = (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) * .0796;
        float w = 0.;                                                       // the damp air round every flame, as far as the first solid thing
        for (int i = 0; i < 21; i++) { vec4 f = i < 20 ? uFire[i] : uBoat; float k = i < 20 ? uScale[i / 2] : .55; vec3 q = f.xyz - uCam; float b = dot(q, d), h2 = max(dot(q, q) - b * b, 0.); if (h2 > 11.5 * k * k) continue; float h = sqrt(h2 + .012 * k * k); w += min(f.w, 1.6) * k * (atan((far - b) / h) + atan(b / h)) / h * max(exp(-h * 1.5 / k) - .0062, 0.); }
        gl_FragColor = vec4(uBeam * sum * uFog * (hg * .42 + .008) * uOn + uFireCol * w * .0105, 1.); }`);
    this.blur = mat({ t: { value: null }, uDir: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 uDir; void main(){ vec3 c = texture2D(t, vUv).rgb * .2; for (int i = 1; i < 5; i++) { float w = .165 - float(i) * .026; c += (texture2D(t, vUv + uDir * float(i)).rgb + texture2D(t, vUv - uDir * float(i)).rgb) * w; } gl_FragColor = vec4(c / (.2 + 2. * (.139 + .113 + .087 + .061)), 1.); }');
    this.dn = mat({ t: { value: null }, px: { value: new THREE.Vector2() }, uCap: { value: 1e4 }, uSub: { value: ONE } }, 'uniform sampler2D t; uniform vec2 px, uSub; uniform float uCap; vec3 s(float x, float y){ return min(texture2D(t, min(vUv * uSub + px * vec2(x, y), uSub - .5 * px)).rgb, vec3(uCap)); } void main(){ vec3 c = s(0.,0.) * .125; c += (s(-1.,1.) + s(1.,1.) + s(-1.,-1.) + s(1.,-1.)) * .125; c += (s(-2.,0.) + s(2.,0.) + s(0.,2.) + s(0.,-2.)) * .0625; c += (s(-2.,2.) + s(2.,2.) + s(-2.,-2.) + s(2.,-2.)) * .03125; gl_FragColor = vec4(c, 1.); }');
    // The first and largest step is a plain one on built-in graphics
    this.d0 = tier > 1 ? this.dn : mat({ t: { value: null }, px: { value: new THREE.Vector2() }, uCap: { value: 1e4 }, uSub: { value: ONE } }, 'uniform sampler2D t; uniform vec2 px, uSub; uniform float uCap; vec3 s(float x, float y){ return min(texture2D(t, min(vUv * uSub + px * vec2(x, y), uSub - .5 * px)).rgb, vec3(uCap)); } void main(){ gl_FragColor = vec4((s(-.9, -.9) + s(.9, .9) + s(-.9, .9) + s(.9, -.9)) * .25, 1.); }');
    this.uw = mat({ t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } }, 'uniform sampler2D t, b; uniform vec2 px; vec3 s(float x, float y){ return texture2D(t, vUv + px * vec2(x, y)).rgb; } void main(){ vec3 c = s(0.,0.) * 4. + (s(-1.,0.) + s(1.,0.) + s(0.,1.) + s(0.,-1.)) * 2. + s(-1.,1.) + s(1.,1.) + s(-1.,-1.) + s(1.,-1.); gl_FragColor = vec4(mix(texture2D(b, vUv).rgb, c / 16., .62), 1.); }');
    this.out = mat({ ...sub, uTop: { value: new THREE.Vector2(1, 1) }, tMain: { value: null }, tVol: { value: null }, tBloom: { value: null }, uTime: { value: 0 }, uBloom: { value: 0.09 }, uAspect: { value: 1 }, uRim: { value: 0.34 }, uVeil: { value: new THREE.Vector4(1, 0, 0.6, 0.1) }, uVeilOn: { value: 0 }, uDark: { value: 0 }, uPx: { value: new THREE.Vector2() }, uVeilCol: { value: new THREE.Color(0.0016, 0.0040, 0.0125) } }, /* glsl */`
      uniform sampler2D tMain, tVol, tBloom; uniform vec2 uPx, uSub, uTop; ${tier > 1 ? 'vec3 main_colour(vec2 p){ return texture2D(tMain, min(p, uTop)).rgb; }' : EDGES} uniform float uTime, uBloom, uAspect, uRim, uVeilOn, uDark; uniform vec4 uVeil; uniform vec3 uVeilCol;
      void main(){
        vec3 c = main_colour(vUv * uSub) + texture2D(tVol, vUv).rgb; c = mix(c, texture2D(tBloom, vUv).rgb, uBloom);
        { float t = clamp((dot(vUv, uVeil.xy) - uVeil.z) / (uVeil.w - uVeil.z), 0., 1.); t = max(t * t * (3. - 2. * t) * uVeilOn, uDark); c /= 1. + 3. * t * t * max(c.r, max(c.g, c.b)); c = mix(c, uVeilCol, t); }
        vec2 q = (vUv - .5) * vec2(min(uAspect, 1.6), 1.); c *= 1. - uRim * smoothstep(.35, 1.05, length(q));
        float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, 1.10), 0.);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        vec3 k = pow(max(gl_FragColor.rgb, 0.), vec3(1.28)); gl_FragColor.rgb = clamp(mix(vec3(dot(k, vec3(.2126, .7152, .0722))), k, 1.3) * 1.12, 0., 1.);
        #include <colorspace_fragment>
        float g = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5;
        gl_FragColor.rgb += g * .018; }`);
    this.out.material.toneMapped = true;
  }
  resize(w, h) {
    const q = (t, k) => t.setSize(Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k)));
    this.main.setSize(w, h); this.vol.forEach((t) => q(t, this.haze)); this.down.forEach((t, i) => q(t, 0.5 / 2 ** i)); this.up.forEach((t, i) => q(t, 0.5 / 2 ** i)); this.out.material.uniforms.uAspect.value = w / h; this.out.material.uniforms.uPx.value.set(1 / w, 1 / h); this.at(this.k, true);
  }
  // The scene is drawn into a part of its picture and spread over the whole screen by the last step. Changing that part from one frame to the next costs nothing
  at(k, force) {
    if (k === this.k && !force) return; this.k = k; const { width: w, height: h } = this.main, a = Math.max(2, Math.round(w * k)), b = Math.max(2, Math.round(h * k));
    this.main.viewport.set(0, 0, a, b); this.sub.set(a / w, b / h); this.out.material.uniforms.uTop.value.set((a - 0.5) / w, (b - 0.5) / h);
  }
  jobs(camera) { return [[this.shaft, this.vol[0]], [this.blur, this.vol[0]], [this.dn, this.vol[0]], [this.d0, this.vol[0]], [this.uw, this.vol[0]], [this.out, null]].map(([q, t]) => [q._mesh, camera, t]); }
  pass(quad, to) { this.r.setRenderTarget(to); quad.render(this.r); }
  render(scene, camera, sun, { size = 1, time, noise, beam, shafts }) {
    this.at(size); const r = this.r, u = this.shaft.material.uniforms; r.setRenderTarget(this.main); r.render(scene, camera);
    u.tDepth.value = this.main.depthTexture; u.tShadow.value = sun.shadow.map?.depthTexture || null; u.uShadowM.value.copy(sun.shadow.matrix); u.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.uCam.value.setFromMatrixPosition(camera.matrixWorld); u.uBeam.value.fromArray(beam); u.uNoise.value = noise; u.uTime.value = time; u.uOn.value = shafts;
    const b = this.blur.material.uniforms; this.pass(this.shaft, this.vol[0]);
    for (const [i, d] of [[0, [1, 0]], [1, [0, 1]]]) { b.t.value = this.vol[i].texture; b.uDir.value.set(d[0] / this.vol[0].width, d[1] / this.vol[0].height); this.pass(this.blur, this.vol[1 - i]); }
    let src = this.main; this.down.forEach((t, i) => { const step = i ? this.dn : this.d0, dn = step.material.uniforms; dn.t.value = src.texture; dn.px.value.set(1 / src.width, 1 / src.height); dn.uCap.value = i ? 1e4 : 24; dn.uSub.value = i ? ONE : this.sub; this.pass(step, t); src = t; });
    const uw = this.uw.material.uniforms; for (let i = 4; i >= 0; i--) { uw.t.value = src.texture; uw.b.value = this.down[i].texture; uw.px.value.set(1 / src.width, 1 / src.height); this.pass(this.uw, this.up[i]); src = this.up[i]; }
    const o = this.out.material.uniforms; o.tMain.value = this.main.texture; o.tVol.value = this.vol[0].texture; o.tBloom.value = this.up[0].texture; o.uTime.value = time; this.pass(this.out, null);
  }
  // Dims the side of the picture where the words are. On a phone that is everything below their first line.
  quiet({ veil, side, dim, band, dark = 0, words = 0.46 }, thin) { const u = this.out.material.uniforms; u.uDark.value = dark; u.uVeilOn.value = thin ? Math.min(0.93, veil * 6) : veil; if (thin) u.uVeil.value.set(0, 1, 1.13 - words, 0.99 - words); else { const [from, to] = dim || band || [0.5 + side * 0.10, 0.5 + side * 0.38]; u.uVeil.value.set(1, 0, from, to); } }
  dispose() { this.main.depthTexture.dispose(); [this.main, ...this.vol, ...this.down, ...this.up].forEach((t) => t.dispose()); [this.shaft, this.blur, this.dn, this.d0, this.uw, this.out].forEach((q) => { q.material.dispose(); q.dispose(); }); }
}
