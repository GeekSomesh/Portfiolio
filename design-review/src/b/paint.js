// Surfaces drawn in code: lathe-turned wood grain and brushed limewash.
import * as THREE from 'three';
import { ShaderChunk } from 'three';
import { seeded } from '../shared/math.js';

const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

export function woodGrain() {
  const c = document.createElement('canvas'), g = c.getContext('2d'), r = seeded(9); c.width = 1024; c.height = 256;
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 150; i++) {
    const y = r() * 256, a = 0.05 + r() * 0.2, w = 0.6 + r() * 2.2, k = Math.floor(1 + r() * 2), ph = r() * 7, amp = 1 + r() * 5;
    g.strokeStyle = `rgba(150,96,40,${a})`; g.lineWidth = w; g.beginPath();
    for (let x = 0; x <= 1024; x += 16) { const yy = y + Math.sin((x / 1024) * Math.PI * 2 * k + ph) * amp; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
    g.stroke();
  }
  return tex(c, true);
}

export function limewash(size = 1024) {
  const c = document.createElement('canvas'), b = document.createElement('canvas'), r = seeded(21);
  c.width = c.height = b.width = b.height = size;
  const g = c.getContext('2d'), h = b.getContext('2d');
  g.fillStyle = '#f1f1f1'; g.fillRect(0, 0, size, size); h.fillStyle = '#808080'; h.fillRect(0, 0, size, size);
  g.lineCap = h.lineCap = 'round';
  // Wide, crossed brush strokes, wrapped at the edges so the wall never shows a seam.
  for (let i = 0; i < 1500; i++) {
    const x = r() * size, y = r() * size, dir = (r() < 0.5 ? 0.55 : -0.7) + (r() - 0.5) * 0.7, len = (0.06 + r() * 0.14) * size, w = (0.012 + r() * 0.04) * size, light = r() < 0.54, a = 0.006 + r() * 0.02, bend = (r() - 0.5) * len * 0.5;
    for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
      if (x + ox < -len * 1.3 || x + ox > size + len * 1.3 || y + oy < -len * 1.3 || y + oy > size + len * 1.3) continue;
      for (const [q, alpha] of [[g, a], [h, a * 1.6]]) { q.strokeStyle = light ? `rgba(255,255,255,${alpha})` : `rgba(70,80,90,${alpha})`; q.lineWidth = w; q.beginPath(); q.moveTo(x + ox - Math.cos(dir) * len, y + oy - Math.sin(dir) * len); q.quadraticCurveTo(x + ox + bend, y + oy - bend, x + ox + Math.cos(dir) * len, y + oy + Math.sin(dir) * len); q.stroke(); }
    }
  }
  // Bristle marks and grit for the raking light to catch.
  for (let i = 0; i < 5200; i++) { const x = r() * size, y = r() * size, d = (r() < 0.5 ? 0.55 : -0.7) + (r() - 0.5) * 0.4, l = 8 + r() * 46; h.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.045)' : 'rgba(0,0,0,.045)'; h.lineWidth = 0.7 + r(); h.beginPath(); h.moveTo(x, y); h.lineTo(x + Math.cos(d) * l, y + Math.sin(d) * l); h.stroke(); }
  for (let i = 0; i < 900; i++) { h.fillStyle = r() < 0.6 ? 'rgba(0,0,0,.16)' : 'rgba(255,255,255,.2)'; h.beginPath(); h.arc(r() * size, r() * size, 0.6 + r() * 1.6, 0, 7); h.fill(); }
  return { map: tex(c, true), bump: tex(b, false) };
}

// Morning outdoors, for reflections in the lacquer: sky, a bright sun, warm ground, a dark roofline.
export function morning(renderer, wall) {
  const w = new THREE.Color(wall);
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide,
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=mix(vec3(.95,.86,.72),vec3(.30,.52,.86),smoothstep(-.02,.7,n.y));
      c=mix(vec3(.34,.24,.17),c,smoothstep(-.06,.02,n.y));
      float roof=step(n.y,.16+.05*step(.0,sin(atan(n.x,n.z)*9.)))*smoothstep(-.2,.3,n.z);c=mix(c,vec3(.10,.08,.08),roof*.8);
      c=mix(c,vec3(${w.r.toFixed(3)},${w.g.toFixed(3)},${w.b.toFixed(3)})*.8,smoothstep(.02,-.3,n.z));
      float sun=max(dot(n,normalize(vec3(-.62,.78,.52))),0.);c+=vec3(1.,.88,.66)*(28.*smoothstep(.986,.996,sun)+.9*pow(sun,14.));gl_FragColor=vec4(c,1.);}` })));
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.01).texture; p.dispose(); return t;
}

// Leaf light. The palm and mango outside are drawn flat, then averaged across the sun's disc,
// which is what softens a real leaf shadow. Red is the near palm, green the tree behind it.
export function leafLight(box, plan) {
  const [x0, y0, x1, y1] = box, w = x1 - x0, h = y0 - y1, k = Math.min(34, 1600 / h, 1400 / w), W = Math.round(w * k), H = Math.round(h * k), r = seeded(33);
  const sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const pt = (x, y) => [(x - x0) * k, (y0 - y) * k];
  const blade = (g, x, y, a, len, wide, droop) => { const c = Math.cos(a), s = Math.sin(a), tx = x + c * len, ty = y + s * len - droop * len, mx = x + c * len * 0.45, my = y + s * len * 0.45 - droop * len * 0.18; g.beginPath(); g.moveTo(...pt(x, y)); g.quadraticCurveTo(...pt(mx - s * wide, my + c * wide), ...pt(tx, ty)); g.quadraticCurveTo(...pt(mx + s * wide, my - c * wide), ...pt(x, y)); g.fill(); };
  const frond = (g, { x, y, a, len, bend }) => {
    const n = 34; let px = x, py = y, ang = a; g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const t = i / n, st = len / n; ang += bend / n; const nx = px + Math.cos(ang) * st, ny = py + Math.sin(ang) * st; g.lineWidth = (0.2 * (1 - t) + 0.05) * k; g.beginPath(); g.moveTo(...pt(px, py)); g.lineTo(...pt(nx, ny)); g.stroke(); px = nx; py = ny;
      if (t > 0.1) for (const side of [-1, 1]) blade(g, px, py, ang + side * (1.2 - 0.75 * t) + (r() - 0.5) * 0.1, len * (0.13 + 0.3 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.86))), 0.2, 0.1 + r() * 0.08); }
  };
  const bough = (g, { x, y, size, n = 60 }) => { for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * size; blade(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, -Math.PI / 2 + (r() - 0.5) * 1.9, 1.1 + r() * 0.9, 0.26, 0); } };
  const soften = (src, radius, taps) => { const c = sheet(), g = c.getContext('2d'); for (let i = 0; i < taps; i++) { const q = Math.sqrt((i + 0.5) / taps) * radius * k, t = i * 2.39996; g.globalAlpha = 1 / (i + 1); g.globalCompositeOperation = 'source-over'; g.drawImage(src, Math.cos(t) * q, Math.sin(t) * q); } return g.getImageData(0, 0, W, H).data; };
  const a = sheet(), b = sheet(), ga = a.getContext('2d'), gb = b.getContext('2d');
  for (const [c, g] of [[a, ga], [b, gb]]) { g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = g.strokeStyle = '#fff'; }
  plan.fronds.forEach((f) => frond(ga, f)); plan.boughs.forEach((f) => bough(gb, f));
  const near = soften(a, 0.13, 40), far = soften(b, 0.36, 56), out = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { out[i * 4] = near[i * 4]; out[i * 4 + 1] = far[i * 4]; out[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(out, W, H); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.flipY = false; t.needsUpdate = true;
  return t;
}

// Lets the leaf light fall on any material: each point is carried along the sun's ray to the wall and looked up there.
export function throughLeaves(material, uniforms, sun, key) {
  const before = material.onBeforeCompile, hook = 'getDirectionalLightInfo( directionalLight, directLight );';
  material.onBeforeCompile = (s, r) => {
    before?.call(material, s, r); Object.assign(s.uniforms, uniforms);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uLeaf; uniform vec4 uBox; uniform float uWind;
      float leaves(){
        vec3 p = cameraPosition - vViewPosition; vec2 q = p.xy - vec2(${(sun.x / sun.z).toFixed(4)}, ${(sun.y / sun.z).toFixed(4)}) * p.z;
        vec2 n = q + vec2(.13*sin(uWind*.8+q.y*.13)+.05*sin(uWind*1.9+q.y*.5), .07*sin(uWind*1.1+q.x*.21));
        vec2 f = q + vec2(.2*sin(uWind*.5+q.y*.09+2.)+.06*sin(uWind*1.3+q.x*.4), .1*sin(uWind*.7+q.x*.15));
        float a = texture2D(uLeaf, vec2((n.x-uBox.x)*uBox.z, (uBox.y-n.y)*uBox.w)).r, b = texture2D(uLeaf, vec2((f.x-uBox.x)*uBox.z, (uBox.y-f.y)*uBox.w)).g;
        return (1.-.9*a)*(1.-.72*b);
      }`).replace('#include <lights_fragment_begin>', ShaderChunk.lights_fragment_begin.replace(hook, hook + ' directLight.color *= leaves();'));
  };
  material.customProgramCacheKey = () => 'leaf-' + key;
}
