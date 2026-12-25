// Braziers: bronze bowls on tall stands, a flame in each, and the glow it leaves in the damp air.
import * as THREE from 'three';

export function braziers(make, shared, fires) {
  const bowl = new THREE.LatheGeometry([[0.001, 0.02], [0.13, 0.02], [0.14, 0.05], [0.05, 0.08], [0.032, 0.16], [0.03, 0.36], [0.05, 0.40], [0.03, 0.44], [0.034, 0.54], [0.09, 0.575], [0.17, 0.62], [0.215, 0.69], [0.225, 0.72], [0.205, 0.72], [0.16, 0.66], [0.001, 0.63]].map(([x, y]) => new THREE.Vector2(x, y)), 18);
  bowl.setAttribute('aHome', new THREE.InstancedBufferAttribute(Float32Array.from(fires, (f) => f.home), 1));
  const m = new THREE.InstancedMesh(bowl, make({ many: true, surface: /* glsl */`
      vec3 V = normalize(cameraPosition - vW), alb = vec3(.13,.075,.035), H = normalize(V + uMoon); float in01 = smoothstep(.60, .70, fract(0.)) ;
      vec3 E = dome(N) + uMoonCol * max(dot(N, uMoon), 0.) * .5 + fire(vF0, vK * .5, vW, N) * .7 + fire(vF1, vK * .5, vW, N) * .7; float rim = pow(1. - max(dot(N, V), 0.), 3.);
      c = alb * E * 1.6 + uMoonCol * (pow(max(dot(N, H), 0.), 60.) * .5 + rim * .02);` }), fires.length);
  const o = new THREE.Object3D(); fires.forEach((f, i) => { o.position.copy(f.foot); o.scale.setScalar(f.k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = true; m.frustumCulled = false;

  // Flame and halo share one quad per fire
  const q = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1); q.index = plane.index; q.setAttribute('position', plane.attributes.position); q.instanceCount = fires.length;
  q.setAttribute('aAt', new THREE.InstancedBufferAttribute(Float32Array.from(fires.flatMap((f) => [f.at.x, f.at.y, f.at.z, f.k])), 4)); q.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from(fires, (_, i) => (i * 0.377) % 1), 1)); q.setAttribute('aId', new THREE.InstancedBufferAttribute(Float32Array.from(fires, (_, i) => i), 1));
  const flame = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: shared,
    vertexShader: `attribute vec4 aAt; attribute float aSeed, aId; uniform vec4 uFire[${fires.length}]; varying vec2 vP; varying float vSeed, vOn; varying vec3 vW; void main(){ vP = vec2(position.x * 1.5, position.y * 1.7 + .36); vSeed = aSeed; vOn = uFire[int(aId + .5)].w; vec3 c = aAt.xyz, f = normalize(vec3(cameraPosition.x - c.x, 0., cameraPosition.z - c.z)), r = vec3(f.z, 0., -f.x); vec3 w = c + (r * vP.x + vec3(0., 1., 0.) * (vP.y + .05)) * aAt.w + f * .12 * aAt.w; vW = w; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
    fragmentShader: /* glsl */`varying vec2 vP; varying float vSeed, vOn; varying vec3 vW; uniform sampler2D uNoise; uniform float uTime; uniform vec3 uFireCol;
      void main(){ float t = uTime * .9 + vSeed * 40.; vec2 p = vec2(vP.x / .30, (vP.y + .34) / 1.05); vec3 c = vec3(0.);
        if (p.y > 0. && p.y < 1.2 && abs(p.x) < 1.6) { float a = texture2D(uNoise, vec2(p.x * .10 + vSeed, p.y * .16 - t * .36)).g - .5, b = texture2D(uNoise, vec2(p.x * .24 - vSeed, p.y * .34 - t * .68)).r - .5; float y = clamp(p.y, 0., 1.), x = p.x + (a * 1.9 + b * 1.1) * y * 1.5; float w = .78 * pow(1. - y, .75) * smoothstep(-.05, .16, y) + .02; float f = smoothstep(w, w * .1, abs(x)) * smoothstep(1.02, .55, y + b * .5), core = smoothstep(w * .62, 0., abs(x)) * smoothstep(.72, .05, y); c = mix(vec3(1.4,.30,.035), vec3(3.4,1.55,.42), core) * f * 2.6; }
        gl_FragColor = vec4(c * vOn * step(0., vW.y), 1.); }` }));
  flame.frustumCulled = false; flame.renderOrder = 5; return { bowls: m, flame };
}
