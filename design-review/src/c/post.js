// Light shafts through the haze, a little bloom, film response.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { AIR } from './sky.js';

const vert = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o });

export class Film {
  constructor(renderer, tier, air) {
    this.r = renderer; this.steps = tier > 1 ? 30 : 14;
    this.main = target({ depthBuffer: true, samples: tier > 0 ? 4 : 0, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) });
    this.vol = [target(), target()]; this.down = Array.from({ length: 6 }, () => target()); this.up = Array.from({ length: 5 }, () => target());
    const mat = (uniforms, fragmentShader) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, fragmentShader: 'varying vec2 vUv;' + fragmentShader, vertexShader: vert, depthTest: false, depthWrite: false, toneMapped: false }));
    this.shaft = mat({ ...air, tDepth: { value: null }, tShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() }, uNoise: { value: null }, uTime: { value: 0 }, uOn: { value: 0 } }, /* glsl */`
      uniform highp sampler2D tDepth, tShadow; uniform sampler2D uNoise; uniform mat4 uShadowM, uInv; uniform vec3 uCam, uSunCol; uniform float uTime, uOn; ${AIR}
      void main(){
        vec4 h = uInv * vec4(vUv * 2. - 1., texture2D(tDepth, vUv).r * 2. - 1., 1.); vec3 v = h.xyz / h.w - uCam; float far = length(v), L = min(far, 210.); vec3 d = v / far;
        float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), sum = 0., prev = 0.;
        for (int i = 0; i < ${this.steps}; i++) {
          float f = (float(i) + j) / float(${this.steps}), t = L * pow(f, 1.35), dt = t - prev; prev = t; vec3 p = uCam + d * t; if (p.y < 0.) break;
          vec4 s = uShadowM * vec4(p, 1.); float lit = 1.;
          if (all(greaterThan(s.xyz, vec3(0.))) && all(lessThan(s.xyz, vec3(1.)))) lit = step(s.z - .0015, texture2D(tShadow, s.xy).r);
          float wisps = .55 + .9 * texture2D(uNoise, p.xz * .008 + vec2(uTime * .0022, 0.)).r;
          sum += lit * exp(-p.y / (uFogH * 1.5)) * wisps * dt * exp(-uFog * t * .8);
        }
        float c = dot(d, uSun), g = .74, hg = (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) * .0796;
        gl_FragColor = vec4(uSunCol * sum * uFog * (hg * .42 + .008) * uOn, 1.); }`);
    this.blur = mat({ t: { value: null }, uDir: { value: new THREE.Vector2() } }, 'uniform sampler2D t; uniform vec2 uDir; void main(){ vec3 c = texture2D(t, vUv).rgb * .2; for (int i = 1; i < 5; i++) { float w = .165 - float(i) * .026; c += (texture2D(t, vUv + uDir * float(i)).rgb + texture2D(t, vUv - uDir * float(i)).rgb) * w; } gl_FragColor = vec4(c / (.2 + 2. * (.139 + .113 + .087 + .061)), 1.); }');
    this.dn = mat({ t: { value: null }, px: { value: new THREE.Vector2() }, uCap: { value: 1e4 } }, 'uniform sampler2D t; uniform vec2 px; uniform float uCap; vec3 s(float x, float y){ return min(texture2D(t, vUv + px * vec2(x, y)).rgb, vec3(uCap)); } void main(){ vec3 c = s(0.,0.) * .125; c += (s(-1.,1.) + s(1.,1.) + s(-1.,-1.) + s(1.,-1.)) * .125; c += (s(-2.,0.) + s(2.,0.) + s(0.,2.) + s(0.,-2.)) * .0625; c += (s(-2.,2.) + s(2.,2.) + s(-2.,-2.) + s(2.,-2.)) * .03125; gl_FragColor = vec4(c, 1.); }');
    this.uw = mat({ t: { value: null }, b: { value: null }, px: { value: new THREE.Vector2() } }, 'uniform sampler2D t, b; uniform vec2 px; vec3 s(float x, float y){ return texture2D(t, vUv + px * vec2(x, y)).rgb; } void main(){ vec3 c = s(0.,0.) * 4. + (s(-1.,0.) + s(1.,0.) + s(0.,1.) + s(0.,-1.)) * 2. + s(-1.,1.) + s(1.,1.) + s(-1.,-1.) + s(1.,-1.); gl_FragColor = vec4(mix(texture2D(b, vUv).rgb, c / 16., .62), 1.); }');
    this.out = mat({ tMain: { value: null }, tVol: { value: null }, tBloom: { value: null }, uTime: { value: 0 }, uBloom: { value: 0.09 }, uAspect: { value: 1 } }, /* glsl */`
      uniform sampler2D tMain, tVol, tBloom; uniform float uTime, uBloom, uAspect;
      void main(){
        vec3 c = texture2D(tMain, vUv).rgb + texture2D(tVol, vUv).rgb; c = mix(c, texture2D(tBloom, vUv).rgb, uBloom);
        vec2 q = (vUv - .5) * vec2(min(uAspect, 1.6), 1.); c *= 1. - .34 * smoothstep(.35, 1.05, length(q));
        float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, 1.16), 0.);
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
    this.main.setSize(w, h); this.vol.forEach((t) => q(t, 0.3)); this.down.forEach((t, i) => q(t, 0.5 / 2 ** i)); this.up.forEach((t, i) => q(t, 0.5 / 2 ** i)); this.out.material.uniforms.uAspect.value = w / h;
  }
  jobs(camera) { return [[this.shaft, this.vol[0]], [this.blur, this.vol[0]], [this.dn, this.vol[0]], [this.uw, this.vol[0]], [this.out, null]].map(([q, t]) => [q._mesh, camera, t]); }
  pass(quad, to) { this.r.setRenderTarget(to); quad.render(this.r); }
  render(scene, camera, sun, { time, noise, sunCol, shafts }) {
    const r = this.r, u = this.shaft.material.uniforms; r.setRenderTarget(this.main); r.render(scene, camera);
    u.tDepth.value = this.main.depthTexture; u.tShadow.value = sun.shadow.map?.depthTexture || null; u.uShadowM.value.copy(sun.shadow.matrix); u.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse); u.uCam.value.setFromMatrixPosition(camera.matrixWorld); u.uSunCol.value.fromArray(sunCol); u.uNoise.value = noise; u.uTime.value = time; u.uOn.value = shafts;
    this.pass(this.shaft, this.vol[0]);
    const b = this.blur.material.uniforms; for (const [i, d] of [[0, [1, 0]], [1, [0, 1]]]) { b.t.value = this.vol[i].texture; b.uDir.value.set(d[0] / this.vol[0].width, d[1] / this.vol[0].height); this.pass(this.blur, this.vol[1 - i]); }
    let src = this.main; const dn = this.dn.material.uniforms; this.down.forEach((t, i) => { dn.t.value = src.texture; dn.px.value.set(1 / src.width, 1 / src.height); dn.uCap.value = i ? 1e4 : 24; this.pass(this.dn, t); src = t; });
    const uw = this.uw.material.uniforms; for (let i = 4; i >= 0; i--) { uw.t.value = src.texture; uw.b.value = this.down[i].texture; uw.px.value.set(1 / src.width, 1 / src.height); this.pass(this.uw, this.up[i]); src = this.up[i]; }
    const o = this.out.material.uniforms; o.tMain.value = this.main.texture; o.tVol.value = this.vol[0].texture; o.tBloom.value = this.up[0].texture; o.uTime.value = time; this.pass(this.out, null);
  }
  dispose() { this.main.depthTexture.dispose(); [this.main, ...this.vol, ...this.down, ...this.up].forEach((t) => t.dispose()); [this.shaft, this.blur, this.dn, this.uw, this.out].forEach((q) => { q.material.dispose(); q.dispose(); }); }
}
