import * as THREE from 'three';
import { Stage, el, clamp, lerp, smooth, calm, seeded } from '../shared/stage.js';
import { installSoftSun, sunRadius } from '../shared/softsun.js';
import { projects, person } from '../shared/content.js';
import { plan, city, figure, EYE } from './build.js';
import { dawn, AIR, skyShader, noiseTexture, crustTexture } from './sky.js';
import { Film } from './post.js';
import './style.css';

const V = (x, y, z) => new THREE.Vector3(x, y, z), ask = new URLSearchParams(location.search);
// position, look-at, field of view, sun height, sun bearing, picture shift
const STOPS = [
  { at: [0, EYE, 0], to: [0, EYE, -50], fov: 36, e: -1.9, az: 4, sx: 0, sy: -0.2 },
  { at: [-40, 2, -30], to: [-17, 6.4, -90], fov: 34, e: 6, az: -30, sx: 0.2, sy: -0.06 },
  { at: [35, 19, -18], to: [1, -3, -73], fov: 40, e: 12, az: -30, sx: 0.12, sy: 0.12 },
  { at: [0, 66, 22], to: [2, 0, -78], fov: 37, e: 24, az: -36, sx: 0.04, sy: -0.07 }
];

export function page(root) {
  root.classList.add('dir', 'c');
  const s = projects.soren, n = projects.entity, facts = (p) => p.facts.map(([k, d]) => `<div><dt>${k}</dt><dd>${d}</dd></div>`).join('');
  root.innerHTML = `
    <nav aria-label="Sections"><span>Somesh Srivastava</span><a href="#c" data-go="all">Work</a><a href="${person.github}" target="_blank" rel="noopener">GitHub</a></nav>
    <section class="hero"><h1>I build machine learning and LLM systems end to end</h1><p>Ten buildings spell my name, but only from where you are standing. Scroll and they come apart.</p></section>
    <section class="stop left"><div><h2>S for Soren Code</h2><p>${s.line}</p><dl>${facts(s)}</dl><a href="${s.href}" target="_blank" rel="noopener">View the code</a></div></section>
    <section class="stop low"><div><h2>E for entity resolution</h2><p>${n.line}</p><dl>${facts(n)}</dl><a href="${n.href}" target="_blank" rel="noopener">View the code</a></div></section>
    <section class="all"><h2>The whole name</h2></section>
    <ul class="tags" aria-label="Projects by letter">${[['Soren Code', 'Coding agent'], ['Oral cancer triage', 'Computer vision'], ['Montas-AI', 'Vector database'], ['Entity resolution', 'Top 100 of 22,000 teams'], ['Summer School', 'Amazon ML, top 3,000'], ['Hello', 'Write to me']].map(([a, b]) => `<li><span><b>${a}</b>${b}</span></li>`).join('')}</ul>`;
  root.dataset.ink = root.dataset.nav = 'light';
}

export function mount(root) {
  const stage = new Stage(root, { tone: THREE.AgXToneMapping, exposure: 1.12, shadows: THREE.BasicShadowMap, antialias: false, dpr: [1, 1.1, 1.5] });
  installSoftSun(stage.tier > 1 ? { search: 12, taps: 24 } : { search: 7, taps: 12 });
  const { renderer } = stage, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.2, 1600), noise = noiseTexture(), crust = crustTexture(stage.tier > 1 ? 1024 : 640);
  renderer.shadowMap.autoUpdate = false;
  const air = { uSun: { value: V(0, 0, -1) }, uZen: { value: V(0, 0, 0) }, uHor: { value: V(0, 0, 0) }, uGlow: { value: V(0, 0, 0) }, uMid: { value: V(0, 0, 0) }, uFog: { value: 0.01 }, uFogH: { value: 5 }, uReach: { value: 0.4 } };
  const more = { uNoise: { value: noise }, uCrust: { value: crust.texture }, uTime: { value: 0 }, uNight: { value: 1 }, uStar: { value: 1 }, uSunCol: { value: V(0, 0, 0) }, uMirror: { value: null }, uMirrorM: { value: new THREE.Matrix4() }, uDial: { value: new THREE.Vector4() }, uDry: { value: 0 } };

  // Any lit material, plus world position and the shared haze
  const hazy = (m, key, { head = '', color = '', normal = '', end = '' } = {}) => {
    m.onBeforeCompile = (q) => {
      Object.assign(q.uniforms, air, more);
      q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW, vNw;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wq = vec4(transformed, 1.); vNw = objectNormal;\n#ifdef USE_INSTANCING\nwq = instanceMatrix * wq; vNw = mat3(instanceMatrix) * vNw;\n#endif\nvW = (modelMatrix * wq).xyz; vNw = normalize(mat3(modelMatrix) * vNw);');
      q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW, vNw; uniform sampler2D uNoise, uCrust, uMirror; uniform mat4 uMirrorM; uniform float uTime, uNight; uniform vec4 uDial; ${AIR}\n${head}`).replace('#include <color_fragment>', '#include <color_fragment>\n' + color).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + normal)
        .replace('#include <opaque_fragment>', `${end || 'vec4 ar = air(cameraPosition, vW); outgoingLight = outgoingLight * ar.a + ar.rgb;'}\n#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'c-' + key; return m;
  };

  // Buildings: lime plaster over masonry, damp at the foot
  const pieces = plan(), town = city(pieces);
  const plaster = hazy(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.94 }), 'plaster', {
    color: `vec2 f = abs(vNw.x) > .6 ? vW.zy : (abs(vNw.y) > .6 ? vW.xz : vW.xy);
      float big = texture2D(uNoise, f * .021).r, mid = texture2D(uNoise, f * .11 + .3).g, fine = texture2D(uNoise, f * .5).b, run = texture2D(uNoise, vec2(f.x * .12, f.y * .012)).a;
      vec3 base = mix(vec3(.60,.43,.27), vec3(.80,.66,.48), smoothstep(.25,.75, big * .6 + mid * .4)); base = mix(base, vec3(.70,.60,.50), .25 * run);
      base *= .82 + .3 * fine; base *= 1. - .22 * smoothstep(.55,.8, run) * step(abs(vNw.y), .5);
      float c = fract(vW.y / .86), w = fwidth(vW.y / .86) + .012; base *= 1. - .17 * (1. - smoothstep(0., w, min(c, 1. - c))) * step(abs(vNw.y), .5) * smoothstep(.5, .06, w);
      float damp = smoothstep(1.7, 0., vW.y + (mid - .5) * 1.6); base *= mix(vec3(1.), vec3(.52,.50,.50), damp * .85);
      diffuseColor.rgb = base;` });
  const buildings = new THREE.Mesh(town.geometry, plaster); buildings.castShadow = buildings.receiveShadow = true; scene.add(buildings);

  // Arched niches, drawn with a little depth behind the wall. Some still have a lamp in them.
  const arch = new THREE.PlaneGeometry(1, 1), lit = new Float32Array(town.win.length), dummy = new THREE.Object3D();
  const niche = new THREE.ShaderMaterial({ uniforms: { ...air, ...more, uDay: { value: 0 } },
    vertexShader: 'attribute float aLit; varying float vLit; varying vec2 vP; varying vec3 vW, vV; void main(){ vP = position.xy * vec2(1.16, 2.2); vLit = aLit; vec4 w = instanceMatrix * vec4(position, 1.); vW = w.xyz; vec3 e = cameraPosition - w.xyz; mat3 m = mat3(normalize(instanceMatrix[0].xyz), normalize(instanceMatrix[1].xyz), normalize(instanceMatrix[2].xyz)); vV = e * m; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying float vLit; varying vec2 vP; varying vec3 vW, vV; uniform float uNight, uTime, uDay; ${AIR}
      float arch(vec2 p){ float b = max(abs(p.x) - .5, abs(p.y + .3) - .75); vec2 q = vec2(abs(p.x) + .28, p.y - .42); float t = max(length(q) - .78, -q.y); return min(b, t); }
      void main(){ float d = arch(vP), w = fwidth(d); if (d > w) discard; vec3 v = normalize(vV); vec2 q = vP - v.xy / max(v.z, .15) * .42; float back = smoothstep(.03, -.03, arch(q));
        vec3 lamp = vec3(1., .40, .10) * mix(.9, 4.6, smoothstep(.6, -.7, q.y)) * (.92 + .08 * sin(uTime * 2.1 + vW.x * 7.)), dark = skyBase(vec3(0., .5, .85)) * .05;
        vec3 inside = mix(dark, lamp, vLit * uNight), side = skyBase(vec3(0., .4, .9)) * vec3(.28,.20,.13) + lamp * .22 * vLit * uNight; vec3 c = mix(side, inside, back); vec4 a = air(cameraPosition, vW); gl_FragColor = vec4(c * a.a + a.rgb, 1.); }` });
  const niches = new THREE.InstancedMesh(arch, niche, town.win.length); niches.frustumCulled = false;
  town.win.forEach((q, i) => { dummy.position.set(q.x, q.y, q.z); dummy.rotation.set(0, q.ry, 0); const k = q.big ? 1.45 : 0.62; dummy.scale.set(k * 0.58, k * 1.1, 1); dummy.updateMatrix(); niches.setMatrixAt(i, dummy.matrix); lit[i] = q.lit; });
  arch.setAttribute('aLit', new THREE.InstancedBufferAttribute(lit, 1)); scene.add(niches);

  // The flat: a skin of water with salt ridges showing through, and the dial set into it
  const gnomon = town.ramps.find((r) => r.p.i === 3), dial = V(gnomon.xm * 1.35, 0, gnomon.z0 - 4); more.uDial.value.set(dial.x, dial.z, 25, 0);
  const flat = hazy(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 'flat', {
    head: `uniform float uDry; float gDry, gStone; vec2 gRip;
      float line(float x, float w){ float f = fwidth(x) * 1.1; return (1. - smoothstep(w, w + f, abs(x))) * min(1., w / max(f, 1e-4) + .25); }`,
    color: `float dist = length(vW - cameraPosition); vec2 w = vW.xz; vec2 wob = (texture2D(uNoise, w * .017).rg - .5) * 1.6;
      vec4 cr = texture2D(uCrust, (w + wob) * .062), cr2 = texture2D(uCrust, (w + wob) * .021 + .37); float big = texture2D(uNoise, w * .0052 + .2).r, mid = texture2D(uNoise, w * .045).g, fine = texture2D(uNoise, w * .8).b;
      float ridge = max(1. - smoothstep(.0, .13 + .1 * mid, cr.r), .75 * (1. - smoothstep(.0, .06, cr2.r))); ridge *= smoothstep(.25, .6, mid + fine * .35);
      gDry = smoothstep(.47, .66, ridge * .62 + (big - .5) * 1.5 + (mid - .5) * .5 + .06 + uDry * 2.);
      vec2 dd = w - uDial.xy; float rr = length(dd), an = atan(dd.y, dd.x) * 57.29578; gStone = 0.;
      for (int i = 0; i < 3; i++) gStone = max(gStone, line(rr - uDial.z * (.52 + .24 * float(i)), .11));
      if (rr < uDial.z && rr > uDial.z * .52) { float m = rr > uDial.z * .76 ? 3. : 15.; float t = (fract(an / m + .5) - .5) * m * .01745 * rr; gStone = max(gStone, line(t, .05)); }
      vec3 salt = mix(vec3(.72,.70,.67), vec3(.90,.89,.87), mid) * (.80 + .34 * fine), bed = mix(vec3(.13,.30,.33), vec3(.30,.49,.50), mid * .7 + cr.g * .3) * (.8 + .4 * big);
      diffuseColor.rgb = mix(mix(bed, salt, gDry), vec3(.42,.20,.12), gStone * .9); gDry = max(gDry, gStone * .85);`,
    normal: `{ vec2 e = vec2(.05, 0.); vec2 u = (vW.xz + (texture2D(uNoise, vW.xz * .017).rg - .5) * 1.6) * .062; float h0 = texture2D(uCrust, u).r, k = 1. / (1. + length(vW - cameraPosition) * .05);
        vec2 g = vec2(texture2D(uCrust, u + e.xy * .062).r - h0, texture2D(uCrust, u + e.yx * .062).r - h0) * 1.5 * k + (texture2D(uNoise, vW.xz * .8).bg - .5) * .35 * k; vec3 nn = normalize(vec3(g.x * gDry, 1., g.y * gDry)); normal = normalize((viewMatrix * vec4(nn, 0.)).xyz);
        vec2 p = vW.xz; gRip = (texture2D(uNoise, p * vec2(.05,.11) + vec2(uTime * .006, uTime * .011)).rg - .5) + (texture2D(uNoise, p * vec2(.17,.33) - vec2(uTime * .013, uTime * .008)).gr - .5) * .6; }`,
    end: `vec4 ar = air(cameraPosition, vW); outgoingLight = outgoingLight * ar.a + ar.rgb;
      { vec3 v = normalize(cameraPosition - vW); float far = length(cameraPosition - vW); vec2 r = gRip * vec2(.0035, .0085) * (1. + 5. * v.y); float F = .02 + .98 * pow(1. - clamp(v.y + r.y * .6, 0., 1.), 5.);
        vec4 q = uMirrorM * vec4(vW + vec3(r.x, 0., r.y) * far, 1.); vec2 uv = q.xy / q.w; vec3 m = vec3(0.); float tw = 0., sm = .0016 + .0045 * smoothstep(4., 60., far);
        for (int i = -3; i <= 3; i++) { float o = float(i), k = exp(-o * o * .16); m += texture2D(uMirror, clamp(uv + vec2(0., o * sm), .001, .999)).rgb * k; tw += k; } m /= tw;
        outgoingLight = mix(outgoingLight, m * .94, F * (1. - gDry * (.35 + .65 * smoothstep(.0, .12, v.y)))); }` });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200).rotateX(-Math.PI / 2), flat); ground.position.z = -200; ground.receiveShadow = true; scene.add(ground);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ ...skyShader, uniforms: { ...air, ...more }, side: THREE.BackSide, depthWrite: false })); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);

  // People, for scale
  const rnd = seeded(77), cloth = ['#b23a24', '#d9a13a', '#e8dfcf', '#2f4d63', '#7b2f3d', '#c9c2b4', '#3f5b46'], folk = [{ x: 2.3, z: -13.5, r: 2.9, c: '#c43a22' }];
  pieces.forEach((p) => { const low = p.poly.filter((q) => q.y < p.base + 0.5), a = Math.min(...low.map((q) => q.x)), b = Math.max(...low.map((q) => q.x)); for (let i = 0; i < 3; i++) folk.push({ x: lerp(a - 2, b + 2, rnd()), z: -p.d + 2 + rnd() * 5, r: rnd() * 6.3, walk: rnd() < 0.45 ? (rnd() < 0.5 ? 1 : -1) * (0.16 + rnd() * 0.12) : 0 }); });
  for (let i = 0; i < 16; i++) folk.push({ x: (rnd() - 0.5) * 90, z: -34 - rnd() * 70, r: rnd() * 6.3, walk: (rnd() < 0.5 ? 1 : -1) * (0.14 + rnd() * 0.12) });
  // Nobody stands behind the text of the second view
  for (const f of folk.slice(1)) { const edge = -37 + Math.max(0, -f.z - 30) * 0.19; if (f.x - (f.walk ? 8 : 0) < edge) { f.x = edge + (f.walk ? 9 : 1) + rnd() * 6; } }
  const people = new THREE.InstancedMesh(figure(), hazy(new THREE.MeshStandardMaterial({ roughness: 0.9, vertexColors: true }), 'folk', {}), folk.length); people.castShadow = true; people.frustumCulled = false;
  folk.forEach((f, i) => people.setColorAt(i, new THREE.Color(f.c || cloth[Math.floor(rnd() * cloth.length)]).multiplyScalar(0.8))); scene.add(people);
  const stand = (t) => { folk.forEach((f, i) => { const span = 16, x = f.walk ? f.x + (((t * f.walk + span * 0.5) % span) + span) % span - span / 2 : f.x; dummy.position.set(x, f.walk ? Math.abs(Math.sin(t * 3.4 + i)) * 0.01 : 0, f.z); dummy.rotation.set(0, f.walk ? (f.walk > 0 ? 1.57 : -1.57) : f.r, 0); dummy.scale.setScalar(0.43 + (i % 5) * 0.008); dummy.updateMatrix(); people.setMatrixAt(i, dummy.matrix); }); people.instanceMatrix.needsUpdate = true; };

  const sun = new THREE.DirectionalLight(0xffffff, 1), hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1), glow = new THREE.DirectionalLight(0xffffff, 0); sun.castShadow = true; sun.shadow.mapSize.setScalar(stage.tier > 1 ? 4096 : 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.06;
  { const c = sun.shadow.camera, k = 82; c.left = c.bottom = -k; c.right = c.top = k; c.near = 10; c.far = 420; c.updateProjectionMatrix(); sun.shadow.radius = sunRadius(sun, 0.45); sun.target.position.set(6, 4, -84); }
  scene.add(sun, sun.target, hemi, glow, glow.target);

  const film = new Film(renderer, stage.tier, air), mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: stage.tier > 1 ? 4 : 0 }), vcam = new THREE.PerspectiveCamera(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); more.uMirror.value = mirror.texture;
  let aspect = 1; stage.onResize((w, h) => { const p = renderer.getPixelRatio(); aspect = w / h; film.resize(Math.round(w * p), Math.round(h * p)); mirror.setSize(Math.round(w * p * 0.6), Math.round(h * p * 0.6)); });

  // The opening text sits above the letters and the last flags sit below the menu, whatever the window's shape.
  const stops = STOPS.map((q) => ({ ...q })), opening = [...root.querySelectorAll('.hero > *')]; let shrink = 1;
  const settle = () => {
    const { w, h } = stage, end = Math.max(...opening.map((n) => n.getBoundingClientRect().bottom)) + scrollY + 28, cap = 0.163 * w, y = clamp((end + cap) / h, 0.6, 0.7);
    stops[0].sy = 1 - 2 * y; shrink = Math.max(1, cap / Math.max(60, y * h - end)); stops[3].sy = STOPS[3].sy - (2 * Math.max(0, 150 - 0.138 * h)) / h;
  };
  stage.onResize(settle); document.fonts.ready.then(() => stage.live && settle());

  const probe = ask.get('cam')?.split(';').map(Number), now = {}, P = V(0, 0, 0), T = V(0, 0, 0), f = V(0, 0, 0), up = V(0, 0, 0), tags = [...root.querySelectorAll('.tags li')], tagBox = root.querySelector('.tags');
  const pins = [0, 1, 2, 3, 4, 5].map((i) => { const p = pieces.filter((q) => q.i === i).at(i === 1 ? 0 : -1), xs = p.poly.map((q) => q.x); return V((Math.min(...xs) + Math.max(...xs)) / 2 + p.slant * p.L * 0.5, p.top, -p.d - p.L * 0.5); });   // each flag stands on a roof
  const curve = (key) => new THREE.CatmullRomCurve3(STOPS.map((q) => V(...q[key])), false, 'centripetal'), way = curve('at'), aim = curve('to');
  let lastE = 99, lastAz = 99;
  const pose = (u) => {                                          // dwell a little at each stop
    const x = u * (STOPS.length - 1), i = Math.min(STOPS.length - 2, Math.floor(x)), k = smooth(0.08, 0.92, x - i), a = stops[i], b = stops[i + 1], t = (i + k) / (STOPS.length - 1); way.getPoint(t, P); aim.getPoint(t, T);
    for (const q of ['fov', 'e', 'az', 'sx', 'sy']) now[q] = lerp(a[q], b[q], k); now.stop = i + k;
  };
  const frame = (dt, time) => {
    const span = document.documentElement.scrollHeight - innerHeight, u = clamp(span > 0 ? scrollY / span : 0), t = calm.matches ? 30 : time; pose(u);
    if (probe) { P.set(probe[0], probe[1], probe[2]); T.set(probe[3], probe[4], probe[5]); now.fov = probe[6]; now.e = probe[7]; now.az = probe[8] || 0; now.sx = now.sy = 0; now.stop = 1; }
    const rise = calm.matches || probe ? 1 : smooth(0.2, 5.5, time), hero = clamp(1 - now.stop); now.e = lerp(lerp(-4, now.e, rise), now.e, 1 - hero);
    // Sun, sky and haze
    const d = dawn(now.e), az = (now.az * Math.PI) / 180, el0 = (now.e * Math.PI) / 180; air.uSun.value.set(Math.sin(az) * Math.cos(el0), Math.sin(el0), -Math.cos(az) * Math.cos(el0));
    air.uZen.value.fromArray(d.zen); air.uHor.value.fromArray(d.hor); air.uGlow.value.fromArray(d.glow); air.uMid.value.set(d.glow[0] * 0.21, d.glow[1] * 0.5, d.glow[2] * 1.7); air.uReach.value = lerp(0.36, 0.6, smooth(-0.4, 8, now.e)); renderer.toneMappingExposure = d.exp; air.uFog.value = d.fog; air.uFogH.value = d.h; more.uNight.value = d.night; more.uDry.value = d.dry; more.uStar.value = smooth(1, -3.5, now.e) * 0.8 + 0.2 * smooth(6, 0, now.e); more.uSunCol.value.fromArray(d.sun); more.uTime.value = t;
    const up01 = smooth(-0.6, 2.2, now.e); sun.color.setRGB(...d.sun); sun.intensity = 0.62 * up01; hemi.color.setRGB(d.zen[0] * 1.6 + d.hor[0] * 1.1, d.zen[1] * 1.6 + d.hor[1] * 1.1, d.zen[2] * 1.6 + d.hor[2] * 1.1); hemi.groundColor.setRGB(d.hor[0] * 0.5 + d.glow[0] * 0.18, d.hor[1] * 0.5 + d.glow[1] * 0.18, d.hor[2] * 0.5 + d.glow[2] * 0.18); { const b = 0.16 * up01 * Math.sin(Math.max(el0, 0) * 1.5); hemi.groundColor.r += d.sun[0] * b; hemi.groundColor.g += d.sun[1] * b * 0.93; hemi.groundColor.b += d.sun[2] * b * 0.8; } hemi.intensity = d.hemi * 1.7;
    glow.color.setRGB(...d.glow); glow.intensity = 0.9 * (1 - up01); glow.target.position.set(0, 0, -80); glow.position.set(Math.sin(az) * 90, 9, -80 - Math.cos(az) * 90);
    if (Math.abs(now.e - lastE) + Math.abs(now.az - lastAz) > 0.02 || !sun.shadow.map) { lastE = now.e; lastAz = now.az; sun.position.copy(sun.target.position).addScaledVector(V(Math.sin(az) * Math.cos(Math.max(el0, 0.012)), Math.sin(Math.max(el0, 0.012)), -Math.cos(az) * Math.cos(Math.max(el0, 0.012))), 200); }
    renderer.shadowMap.needsUpdate = true; stand(t);
    // Camera. The first view keeps the picture plane square to the letters and shifts the lens instead of tilting.
    const sway = calm.matches || probe ? 0 : 1; P.x += (stage.pointer.x * 0.9 + Math.sin(t * 0.23) * 0.16) * sway * (0.35 + 0.65 * hero); P.y += (stage.pointer.y * 0.16 + 0.02 * Math.sin(t * 0.31)) * sway;
    if (hero > 0.999) T.set(P.x, P.y, P.z - 50);
    camera.position.copy(P); camera.up.set(0, 1, 0); camera.lookAt(T); const wide = 0.438 / 0.85, fit = 2 * Math.atan((wide / aspect) * shrink), other = 2 * Math.atan(Math.tan((now.fov * Math.PI) / 360) * (aspect < 1 ? 1.5 : 1)); camera.fov = (lerp(other, fit, probe ? 0 : hero) * 180) / Math.PI; camera.aspect = aspect; camera.updateProjectionMatrix(); const m = camera.projectionMatrix.elements, thin = aspect < 1; m[8] -= thin ? 0 : now.sx; m[9] -= thin ? lerp(0.28, now.sy, hero) : now.sy; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld();
    // Mirror in the water
    vcam.position.set(P.x, -P.y, P.z); f.set(0, 0, -1).applyQuaternion(camera.quaternion); up.set(0, 1, 0).applyQuaternion(camera.quaternion); vcam.up.set(up.x, -up.y, up.z); vcam.lookAt(P.x + f.x, -P.y - f.y, P.z + f.z); vcam.near = camera.near; vcam.far = camera.far; vcam.projectionMatrix.copy(camera.projectionMatrix); vcam.projectionMatrix.elements[8] *= -1; vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert(); vcam.updateMatrixWorld(); more.uMirrorM.value.copy(bias).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    ground.visible = false; renderer.setRenderTarget(mirror); renderer.render(scene, vcam); ground.visible = true;
    film.render(scene, camera, sun, { time: t, noise, sunCol: d.sun, shafts: up01 });
    // Names pinned to the buildings in the last view
    const show = smooth(2.72, 2.96, now.stop); tagBox.style.opacity = show; tagBox.style.visibility = show > 0.01 ? 'visible' : 'hidden';
    if (show > 0.01 && !thin) pins.forEach((q, i) => { f.copy(q).project(camera); tags[i].style.transform = `translate(${((f.x * 0.5 + 0.5) * stage.w).toFixed(1)}px, ${((0.5 - f.y * 0.5) * stage.h).toFixed(1)}px)`; });
    root.dataset.ink = now.stop < 0.5 || (now.stop > 1.5 && now.stop < 2.5) ? 'light' : 'dark'; root.dataset.nav = now.stop < 0.5 ? 'light' : 'dark';
  };
  root.querySelector('[data-go]').addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: document.documentElement.scrollHeight, behavior: calm.matches ? 'auto' : 'smooth' }); });
  stage.start(frame, { warm: () => [[scene, camera, film.main], ...film.jobs(camera), [crust.mesh, camera, crust.target]], ready: () => crust.draw(renderer) });
  return () => { film.dispose(); mirror.dispose(); noise.dispose(); crust.dispose(); stage.dispose(scene); root.className = ''; delete root.dataset.ink; delete root.dataset.nav; root.replaceChildren(); };
}
