// One small lighting model for everything in the scene: moon with soft shadows, sky, and the two nearest fires.
import * as THREE from 'three';
import { AIR } from './sky.js';

export const FIRES = 20;
// Where the soft edge of a shadow is felt for: points spread over a disc, turned a little differently at every pixel
const spread = (n) => Array.from({ length: n }, (_, i) => { const r = Math.sqrt((i + 0.5) / n), a = i * 2.39996; return `vec2(${(r * Math.cos(a)).toFixed(7)}, ${(r * Math.sin(a)).toFixed(7)})`; });
export const LIGHT = (tier) => /* glsl */`
  uniform sampler2D uNoise; uniform float uTime, uAmb; uniform vec3 uFireCol; uniform vec4 uBoat, uKey, uDisc; ${AIR}
  uniform highp sampler2D tShadow; uniform mat4 uShadowM; uniform float uShade;
  float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
  float h1(float n){ return fract(sin(n * 91.3458) * 47453.5453); } float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float moonlit(vec3 p, vec3 n){
    if (uShade < .5) return 1.; bool plain = uShade > 1.5; vec4 s = uShadowM * vec4(p + n * .09, 1.); if (any(lessThan(s.xyz, vec3(0.))) || any(greaterThan(s.xyz, vec3(1.)))) return 1.;
    float phi = ign(gl_FragCoord.xy) * 6.2831853, lit = 0., near = 0.;
    vec2 q = vec2(cos(phi), sin(phi)); for (int i = 0; i < 3; i++) { float d = textureLod(tShadow, s.xy + q * (plain ? .0016 : .0035), 0.).r; near = max(near, s.z - d); lit += step(s.z - .0011, d); q = vec2(-q.x * .5 - q.y * .866, q.x * .866 - q.y * .5); }
    if (plain) return lit / 3.; lit = 0.;                                // in a reflection, which the ripples blur anyway
    float rad = mix(.0007, .0042, clamp(near * 9., 0., 1.));
    mat2 R = mat2(q.x, q.y, -q.y, q.x) * rad; float z = s.z - .0011;
    ${spread(tier > 1 ? 14 : 8).map((v) => `lit += step(z, textureLod(tShadow, s.xy + R * ${v}, 0.).r);`).join(' ')}
    return lit / ${tier > 1 ? 14 : 8}.;
  }
  vec3 dome(vec3 n){ vec3 c = mix(uHor * .55 + uMoonCol * .010, uZen * 1.5 + uHor * 1.1, n.y * .5 + .5) * uAmb; if (uSunCol.r > 0.) { float w = max(dot(n, normalize(vec3(uSun.x, .16, uSun.z))) * .5 + .5, 0.); c += uSunCol * w * w * w * .30; } return c; }
  // wrapped, with a gentler fall-off than nature's so that a brazier reaches the cornice
  vec3 fire(vec4 f, float k, vec3 p, vec3 n){ vec3 l = f.xyz - p; float d = length(l), w = max((dot(n, l / d) + .16) / 1.16, 0.), x = d / (k * 2.5); return uFireCol * f.w * w / (1. + x * sqrt(x) * 1.35); }
  float faces(vec4 f, vec3 p, vec3 g){ return smoothstep(-.10, .22, dot(g, normalize(f.xyz - p))); }
  vec3 lantern(vec3 p, vec3 n){ vec3 l = uBoat.xyz - p; float d2 = dot(l, l); return uFireCol * uBoat.w * max(dot(n, l) / sqrt(d2) * .8 + .2, 0.) / (1. + d2 * .35); }
  // a lamp held up to whatever the camera has come to see
  vec3 lamp(vec3 p, vec3 n){ vec3 l = uKey.xyz - p; float d2 = dot(l, l); return vec3(2.35, 1.42, .86) * uKey.w * max(dot(n, l) / sqrt(d2) * .85 + .15, 0.) / (1. + d2 * .06); }
  // the small moon the Night Traveler carries; w is his height, and the light reaches about as far as he is tall
  vec3 disc(vec3 p, vec3 n){ if (uDisc.w < .01) return vec3(0.); vec3 l = uDisc.xyz - p; float d2 = dot(l, l); return vec3(.62, .80, 1.10) * max(dot(n, l) / sqrt(d2) * .8 + .2, 0.) / (.55 + d2 * 3.2 / (uDisc.w * uDisc.w)); }
  vec3 finish(vec3 c, vec3 p){ vec4 a = air(cameraPosition, p); return (c * a.a + a.rgb)${tier > 1 ? '' : ' * (.985 + .03 * ign(gl_FragCoord.xy))'}; }`;

const vertex = (extra = '', body = '') => /* glsl */`
  uniform vec4 uFire[${FIRES}]; uniform float uScale[10]; varying vec3 vW, vN; varying vec4 vF0, vF1; varying float vK; ${extra}
  #ifdef USE_INSTANCING_COLOR
    varying vec3 vTint;
  #endif
  void main(){
    vec3 p = position, n = normal; float home = 0.; ${body}
    vec4 w = vec4(p, 1.);
    #ifdef USE_INSTANCING
      w = instanceMatrix * w; mat3 im = mat3(instanceMatrix); n = im * (n / vec3(dot(im[0], im[0]), dot(im[1], im[1]), dot(im[2], im[2])));
    #endif
    #ifdef USE_INSTANCING_COLOR
      vTint = instanceColor;
    #endif
    w = modelMatrix * w; vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); int h = int(home + .5); vF0 = uFire[h * 2]; vF1 = uFire[h * 2 + 1]; vK = uScale[h];
    gl_Position = projectionMatrix * viewMatrix * w; }`;

// What casts a shadow only has to say how far away it is. The stock shader for this is so long that first visits waited for it.
export const caster = () => new THREE.ShaderMaterial({ vertexShader: `
  void main(){ vec4 p = vec4(position, 1.);
  #ifdef USE_INSTANCING
    p = instanceMatrix * p;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * p; }`, fragmentShader: 'void main(){ gl_FragColor = vec4(1.); }' });

// Builds the materials. `surface` is GLSL that ends with a linear colour in `vec3 c`; `many` says that instances wear it. `early` gets each one at once.
export const materials = (shared, tier, early) => ({
  make({ head = '', surface, vert = '', move = 'home = aHome;', attrs = 'attribute float aHome;', uniforms = {}, many = false, ...o }) {
    return early(new THREE.ShaderMaterial({ uniforms: { ...shared, ...uniforms }, vertexShader: vertex(attrs + vert, move), fragmentShader: `
      varying vec3 vW, vN; varying vec4 vF0, vF1; varying float vK;
      #ifdef USE_INSTANCING_COLOR
        varying vec3 vTint;
      #endif
      ${LIGHT(tier)}\n${head}\nvoid main(){ vec3 N = normalize(vN), c = vec3(0.); if (!gl_FrontFacing) N = -N;\n${surface}\ngl_FragColor = vec4(finish(c, vW), 1.); }`, ...o }), many);
  }
});
