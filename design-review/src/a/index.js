import * as THREE from 'three';
import { Stage, el, lerp, clamp, smooth, damp, calm } from '../shared/stage.js';
import { projects, person } from '../shared/content.js';
import { HNSW, flatten } from './hnsw.js';
import { items, embed } from './items.js';
import './style.css';

const HALF = 5, THICK = 0.24, SEED = 774;
const REST = [1.3, 4.75, 8.2];                                     // sheet heights: base layer, middle, top
const TINT = [[0.05, 0.70, 0.93], [0.95, 0.13, 0.52], [1.0, 0.86, 0.05]];   // process cyan, magenta, yellow
const EDGE = [[0.0, 0.52, 0.84], [0.84, 0.0, 0.40], [0.98, 0.72, 0.0]];
const HEAD = { p: 0.23, f: 0.13, s: 0.1 };
const nameOf = (it) => (it.kind === 'p' ? projects[it.id].name : it.id);

const ASKS = ['Vector search', 'Medical imaging', 'Agents that handle money', 'Ten million records', 'COBOL'];

export function page(root) {
  root.classList.add('dir', 'a');
  root.innerHTML = `
    <div class="view">
      <div class="pins" aria-hidden="true"></div>
      <header><nav aria-label="Sections"><a href="#a" data-to="all">Work</a><a href="#a" data-to="all">Skills</a><a href="${person.github}" target="_blank" rel="noopener">GitHub</a></nav></header>
      <section class="hero"><div class="panel">
        <h1>${person.name} builds search, agents and models</h1>
        <form><label for="a-q">What are you looking for?</label><div class="field"><input id="a-q" type="text" autocomplete="off" spellcheck="false" maxlength="60" placeholder="Try “fraud” or “C++”"><button type="submit">Search</button></div></form>
        <div class="asks" role="group" aria-label="Example searches"></div>
        <div class="found" aria-live="polite"></div>
      </div></section>
    </div>
    <section class="all"><div class="inner"><h2>Everything on the base sheet</h2><p>Ten projects, twenty-six tools and five milestones, placed by how closely they relate. <span class="mouse">Point at a name to find its pin.</span></p><div class="lists"></div></div></section>`;
  for (const q of ASKS) { const b = el('button', '', q); b.type = 'button'; root.querySelector('.asks').append(b); }
}

export function mount(root) {
  const $ = (s) => root.querySelector(s);
  const stage = new Stage(root, { tone: THREE.NoToneMapping, dpr: [1, 1.5, 2] });
  const { renderer } = stage;
  renderer.setClearColor(0xffffff, 1);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(19, 1, 8, 160);

  // Index and layout -------------------------------------------------------
  const vecs = items.map((x) => x.vec), index = new HNSW(vecs, { seed: SEED });
  const spot = flatten(vecs, { half: 4.05, gap: 1.18 });
  const isProject = (i) => items[i].kind === 'p';

  // Studio reflections for the steel and the black heads -------------------
  const env = (() => {
    const room = new THREE.Scene(); room.background = new THREE.Color(0.2, 0.2, 0.21);
    const panel = (w, h, x, y, z, v) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    panel(5, 8, -9, 7, 4, 9); panel(2.4, 9, 9, 4, 5, 6); panel(18, 6, 0, 1, -11, 0.05); panel(14, 5, 1, 0, 12, 0.03); panel(22, 22, 0, -9, 0, 0.75); panel(9, 9, 0, 11, 0, 1.2);
    const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(room, 0.015).texture; p.dispose(); return t;
  })();
  scene.environment = env;

  // Shadow direction: light comes from screen left and slightly behind.
  const AZ = 0.6, sun = { x: Math.cos(AZ) * 0.8 + Math.sin(AZ) * 0.34, z: -Math.sin(AZ) * 0.8 + Math.cos(AZ) * 0.34 };
  const uSun = { value: new THREE.Vector2(sun.x, sun.z) }, uY = { value: new THREE.Vector3(...REST) };
  const uFade = { value: new THREE.Vector3(1, 1, 1) };
  const tintVec = TINT.map((c) => new THREE.Vector3(...c));

  // Needle shadows never change shape on the floor, so they are drawn once into a texture.
  const FLOOR = 34, fx = 7, fz = 1.5;
  const needleTop = items.map((it, i) => REST[index.level[i]] + THICK + (it.kind === 'p' ? 0.95 : 0.6));
  const baked = (() => {
    const c = document.createElement('canvas'), N = (c.width = c.height = stage.tier > 1 ? 2048 : 1024), g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, N, N);
    const px = (x, z) => [((x - fx) / FLOOR + 0.5) * N, ((z - fz) / FLOOR + 0.5) * N], u = N / FLOOR;
    const sl = Math.hypot(sun.x, sun.z), nx = -sun.z / sl, nz = sun.x / sl;
    const streak = (x, z, top, w, headR) => {
      const ex = x + sun.x * top, ez = z + sun.z * top, p0 = px(x, z), p1 = px(ex, ez);
      for (let k = 0; k < 6; k++) {                               // six nested strips: narrow and dark at the foot, wide and faint at the tip
        const w0 = w * (0.55 + k * 0.12), w1 = w * 0.5 + top * 0.006 + k * top * 0.0055, gr = g.createLinearGradient(...p0, ...p1);
        gr.addColorStop(0, 'rgba(16,18,24,.17)'); gr.addColorStop(1, 'rgba(16,18,24,.055)'); g.fillStyle = gr; g.beginPath();
        g.moveTo(...px(x + nx * w0, z + nz * w0)); g.lineTo(...px(ex + nx * w1, ez + nz * w1)); g.lineTo(...px(ex - nx * w1, ez - nz * w1)); g.lineTo(...px(x - nx * w0, z - nz * w0)); g.fill();
      }
      const r = (headR + top * 0.02) * u, q = g.createRadialGradient(...p1, r * 0.3, ...p1, r * 1.5);
      q.addColorStop(0, 'rgba(16,18,24,.34)'); q.addColorStop(1, 'rgba(16,18,24,0)'); g.fillStyle = q; g.beginPath(); g.arc(...p1, r * 1.5, 0, 7); g.fill();
    };
    items.forEach((it, i) => streak(spot[i][0], spot[i][1], needleTop[i], 0.05, HEAD[it.kind]));
    for (const x of [-1, 1]) for (const z of [-1, 1]) streak(x * 4.55, z * 4.55, REST[2] + 0.75, 0.15, 0.2);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  })();

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { uSun, uY, uFade, uTint: { value: tintVec }, uBaked: { value: baked }, uFloor: { value: new THREE.Vector4(fx, fz, FLOOR, HALF) }, uInk: { value: 1 } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: /* glsl */`
      uniform vec2 uSun; uniform vec3 uY,uFade; uniform vec3 uTint[3]; uniform sampler2D uBaked; uniform vec4 uFloor; uniform float uInk; varying vec3 w;
      float box(vec2 p,float b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
      void main(){
        vec3 c=vec3(1.);
        for(int i=0;i<3;i++){
          float y=uY[i],d=box(w.xz-uSun*y,uFloor.w,.42),pen=.02+.028*y;
          float s=smoothstep(pen,-pen,d)*uFade[i];
          c*=mix(vec3(1.),mix(uTint[i],vec3(1.),.20+.014*y),s);
          c*=1.-.16*uFade[i]*smoothstep(pen*1.6+.05,0.,abs(d+.06));       // the cut edge throws a thin darker line
          c+=.10*uFade[i]*smoothstep(pen*1.4+.05,0.,abs(d-.12-pen));      // and a thin bright one beside it
        }
        vec2 uv=(w.xz-uFloor.xy)/uFloor.z+.5; uv.y=1.-uv.y;
        if(all(greaterThan(uv,vec2(0.)))&&all(lessThan(uv,vec2(1.)))) c*=mix(vec3(1.),texture2D(uBaked,uv).rgb,uInk);
        c=mix(c,vec3(1.),.13*(1.-min(c.r,min(c.g,c.b))));          // light bouncing around a white studio
        c*=1.-.07*exp(-dot(w.xz,w.xz)/42.);
        gl_FragColor=vec4(c,1.);
      }`
  }));
  scene.add(floor);

  // Sheets -----------------------------------------------------------------
  const outline = (h, r) => { const s = new THREE.Shape(); s.moveTo(-h + r, -h); s.lineTo(h - r, -h); s.absarc(h - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(h, h - r); s.absarc(h - r, h - r, r, 0, Math.PI / 2); s.lineTo(-h + r, h); s.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-h, -h + r); s.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5); return s; };
  const slab = new THREE.ExtrudeGeometry(outline(HALF, 0.42), { depth: THICK, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2);
  const rimShape = outline(HALF, 0.42); rimShape.holes.push(new THREE.Path(outline(HALF - 0.045, 0.38).getPoints(10)));
  const rimGeo = new THREE.ShapeGeometry(rimShape, 10).rotateX(-Math.PI / 2);
  const vert = 'varying vec3 w,n;varying vec3 o;void main(){o=position;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}';
  const uCam = { value: new THREE.Vector3() };
  const ribbon = (edges, W) => {
    const pos = [];
    for (const [i, j] of edges) {
      const [ax, az] = spot[i], [bx, bz] = spot[j], d = Math.hypot(bx - ax, bz - az), nx = (-(bz - az) / d) * W, nz = ((bx - ax) / d) * W;
      pos.push(ax + nx, 0, az + nz, bx + nx, 0, bz + nz, ax - nx, 0, az - nz, bx + nx, 0, bz + nz, bx - nx, 0, bz - nz, ax - nx, 0, az - nz);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g;
  };
  const sheets = REST.map((y, l) => {
    const g = new THREE.Group(); g.position.y = y;
    const uFadeOne = { value: 1 }, common = { transparent: true, depthWrite: false, vertexShader: vert };
    const pass = new THREE.ShaderMaterial({ ...common, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendEquation: THREE.AddEquation,
      uniforms: { t: { value: tintVec[l] }, f: uFadeOne },
      fragmentShader: 'uniform vec3 t;uniform float f;varying vec3 w,n;void main(){vec3 v=normalize(cameraPosition-w);float c=max(dot(v,n),.12);float k=1./sqrt(1.-(1.-c*c)/2.22);vec3 T=pow(t,vec3(.78*k));gl_FragColor=vec4(mix(vec3(1.),T,f),1.);}' });
    const side = new THREE.ShaderMaterial({ ...common, uniforms: { t: { value: new THREE.Vector3(...EDGE[l]) }, f: uFadeOne },
      fragmentShader: 'uniform vec3 t;uniform float f;varying vec3 w,n,o;void main(){float h=o.y/.24;vec3 v=normalize(cameraPosition-w);vec3 r=reflect(-v,n);float s=pow(max(dot(r,normalize(vec3(-.5,.25,.8))),0.),14.);vec3 c=t*(.72+.42*h)+vec3(.16)*smoothstep(.82,1.,h)+vec3(.22)*s;gl_FragColor=vec4(c,.94*f);}' });
    const shine = new THREE.ShaderMaterial({ ...common, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      uniforms: { f: uFadeOne, uCam },
      fragmentShader: /* glsl */`uniform float f;uniform vec3 uCam;varying vec3 w,n;
        float band(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*smoothstep(b+s,b-s,x);}
        void main(){vec3 v=normalize(cameraPosition-w);vec3 r=reflect(-v,n);float F=.04+.96*pow(1.-max(dot(v,n),0.),5.);
          vec2 hit=w.xz+r.xz*((19.-w.y)/max(r.y,.08));vec2 fw=-normalize(uCam.xz),rt=vec2(-fw.y,fw.x);vec2 q=vec2(dot(hit,rt),dot(hit,fw));
          float a=band(q.x,-9.5,-2.6,.35)*band(q.y,17.,38.,.8),b=band(q.x,-1.9,.6,.3)*band(q.y,17.,38.,.8);
          gl_FragColor=vec4(vec3(F*(2.3*a+1.7*b)+F*.35)*f,1.);}` });
    const cap = new THREE.Mesh(slab, [pass, side]), gloss = new THREE.Mesh(slab, [shine, new THREE.MeshBasicMaterial({ visible: false })]);
    const rim = new THREE.Mesh(rimGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false })); rim.position.y = THICK + 0.004;
    // Engraved links: the real edges of this layer of the index.
    const lines = new THREE.Mesh(ribbon(index.edges(l), l ? 0.017 : 0.013), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })); lines.position.y = THICK + 0.006;
    const hot = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, depthWrite: false })); hot.position.y = THICK + 0.008; hot.renderOrder = 10 * l + 4; hot.frustumCulled = false;
    cap.renderOrder = 10 * l + 1; gloss.renderOrder = 10 * l + 2; rim.renderOrder = 10 * l + 3; lines.renderOrder = 10 * l + 3;
    g.add(cap, gloss, rim, lines, hot); scene.add(g);
    return { g, fade: uFadeOne, rim, lines, hot };
  });

  // Steel and pins ---------------------------------------------------------
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9bdc2, metalness: 1, roughness: 0.22 });
  const black = new THREE.MeshPhysicalMaterial({ color: 0x0b0b0d, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06 });
  const white = new THREE.MeshPhysicalMaterial({ color: 0xf4f4f2, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.15 });
  const mtx = new THREE.Matrix4(), q0 = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3();
  const needles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8).translate(0, 0.5, 0), steel, items.length); needles.frustumCulled = false; scene.add(needles);
  const headGeo = new THREE.SphereGeometry(1, 28, 20), heads = {};
  for (const [k, m] of [['p', black], ['s', steel], ['f', white]]) { const ids = items.map((it, i) => (it.kind === k ? i : -1)).filter((i) => i >= 0); const mesh = new THREE.InstancedMesh(headGeo, m, ids.length); mesh.frustumCulled = false; heads[k] = { mesh, ids }; scene.add(mesh); }
  const collars = sheets.map((s, l) => { const ids = items.map((_, i) => i).filter((i) => index.level[i] >= l); const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.085, 0.045, 14), steel, ids.length); ids.forEach((i, k) => { mtx.makeTranslation(spot[i][0], THICK + 0.022, spot[i][1]); mesh.setMatrixAt(k, mtx); }); s.g.add(mesh); return mesh; });
  const posts = new THREE.Group(); scene.add(posts);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 14).translate(0, 0.5, 0), steel); r.position.set(x * 4.55, 0, z * 4.55); posts.add(r); }
  sheets.forEach((s) => { for (const x of [-1, 1]) for (const z of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.13, 20), steel); c.position.set(x * 4.55, THICK + 0.065, z * 4.55); s.g.add(c); } });

  // Thread -----------------------------------------------------------------
  const cotton = new THREE.MeshBasicMaterial({ color: 0x0b0b0d });
  const cord = new THREE.CylinderGeometry(0.043, 0.043, 1, 8).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  const strands = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(cord, cotton); m.visible = false; scene.add(m); return m; });
  const knots = Array.from({ length: 24 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.036, 8, 18).rotateX(Math.PI / 2), cotton); m.visible = false; scene.add(m); return m; });
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), cotton); bead.visible = false; scene.add(bead);
  const span = (m, a, b, t = 1) => { m.visible = t > 0.001; if (!m.visible) return; m.position.copy(a); m.lookAt(b); m.scale.set(1, 1, a.distanceTo(b) * t); };

  // Labels -----------------------------------------------------------------
  const pins = $('.pins'), tags = items.map((it) => { const n = el('span', 'tag ' + it.kind, nameOf(it)); pins.append(n); return n; });

  const rank = { p: 0, f: 1, s: 2 }, order = items.map((_, i) => i).sort((a, b) => rank[items[a].kind] - rank[items[b].kind] || index.level[b] - index.level[a]);
  let size = [];
  const measure = () => { size = tags.map((t) => [t.offsetWidth, t.offsetHeight]); };
  measure(); document.fonts.ready.then(measure);

  // Search -----------------------------------------------------------------
  let walk = null, hover = -1;
  const pinY = (i, l) => uY.value.getComponent(l) + THICK + 0.3;
  function ask(text) {
    const v = embed(text), found = $('.found');
    root.querySelectorAll('.asks button').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent.toLowerCase() === text.toLowerCase())));
    if (!v) {
      walk = null; tags.forEach((t) => t.classList.remove('on', 'goal'));
      found.replaceChildren(el('p', 'miss', `Nothing here matches “${text}”. Try agents, vision, payments, SQL or proofs.`)); return;
    }
    const r = index.search(v, { accept: isProject, k: 5, ef: 5 });
    const legs = []; let t = 0.42;
    for (let k = 1; k < r.route.length; k++) { const a = r.route[k - 1], b = r.route[k], drop = a.i === b.i, d = drop ? 0.24 : 0.16 + 0.05 * Math.hypot(spot[a.i][0] - spot[b.i][0], spot[a.i][1] - spot[b.i][1]); legs.push({ a, b, t0: t, t1: t + d }); t += d + 0.05; }
    walk = { ...r, legs, start: stage.time, end: t };
    sheets.forEach((sh, l) => { sh.hot.geometry.dispose(); sh.hot.geometry = ribbon(index.edges(l).filter(([i, j]) => r.route.some((n) => n.l === l && (n.i === i || n.i === j))), 0.024); });
    tags.forEach((tag) => tag.classList.remove('on', 'goal'));
    const p = projects[items[r.goal.i].id], near = r.hits.filter((h) => h.i !== r.goal.i).slice(0, 4).map((h) => nameOf(items[h.i]));
    const facts = el('dl'); for (const [k, d] of p.facts) { const row = el('div'); row.append(el('dt', '', k), el('dd', '', d)); facts.append(row); }
    const foot = el('p', 'foot', `Compared ${r.evals} of ${items.length} items in ${r.ms < 0.1 ? 'under 0.1' : r.ms.toFixed(1)} ms. Also near: ${near.join(', ')}.`);
    const body = [el('h2', '', p.name), el('p', 'line', p.line), facts];
    if (p.href.includes('GeekSomesh/')) { const a = el('a', 'more', 'View the code'); a.href = p.href; a.target = '_blank'; a.rel = 'noopener'; body.push(a); }
    found.replaceChildren(...body, foot);
    found.style.animation = 'none'; void found.offsetWidth; found.style.animation = '';
  }
  root.querySelectorAll('.asks button').forEach((b) => { b.onclick = () => { $('#a-q').value = b.textContent; ask(b.textContent); }; });
  $('form').addEventListener('submit', (e) => { e.preventDefault(); const v = $('#a-q').value.trim(); if (v) ask(v); });

  // Second screen: every item, grouped -------------------------------------
  for (const [k, title] of [['p', 'Projects'], ['s', 'Tools'], ['f', 'Milestones']]) {
    const box = el('div', 'list ' + k); box.append(el('h3', '', title)); const ul = el('ul');
    items.forEach((it, i) => { if (it.kind !== k) return; const li = el('li'), b = el('button', '', nameOf(it)); b.type = 'button'; b.onmouseenter = b.onfocus = () => { hover = i; }; b.onmouseleave = b.onblur = () => { if (hover === i) hover = -1; }; li.append(b); ul.append(li); });
    box.append(ul); $('.lists').append(box);
  }
  root.querySelectorAll('[data-to]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); $('.' + a.dataset.to).scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); }));

  // Frame ------------------------------------------------------------------
  const target = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Vector3();
  let drag = 0, spin = 0, held = null, s = 0;
  stage.on(stage.canvas, 'pointerdown', (e) => { held = e.clientX; stage.canvas.setPointerCapture(e.pointerId); });
  stage.on(stage.canvas, 'pointermove', (e) => { if (held !== null) { drag -= (e.clientX - held) * 0.005; held = e.clientX; } });
  stage.on(stage.canvas, 'pointerup', () => { held = null; });

  let wide = true, left = 0;                                    // the object starts where the text column ends
  stage.onResize((w) => { wide = w > 860; left = Math.max(w * 0.385, $('.hero').getBoundingClientRect().right + 28); });
  const above = (x, y, height, out) => { N.set((x / stage.w) * 2 - 1, 1 - (y / stage.h) * 2, 0.5).unproject(camera).sub(camera.position).normalize(); return out.copy(camera.position).addScaledVector(N, (height - camera.position.y) / N.y); };

  function frame(dt, time) {
    const goalS = clamp(scrollY / Math.max(1, root.scrollHeight - innerHeight));
    s = calm.matches ? goalS : damp(s, goalS, 6, dt);
    const open = smooth(0.05, 0.95, s);
    drag = held === null ? damp(drag, 0, 1.4, dt) : drag; spin = damp(spin, drag, 8, dt);

    // Sheets part on scroll: the upper two lift away and leave the base sheet readable.
    uY.value.set(lerp(REST[0], 0.7, open), lerp(REST[1], 13, open), lerp(REST[2], 26, open));
    const f1 = 1 - smooth(0.45, 0.85, s), f2 = 1 - smooth(0.25, 0.6, s); uFade.value.set(1, f1, f2);
    sheets.forEach((sh, l) => { sh.g.position.y = uY.value.getComponent(l); const f = uFade.value.getComponent(l); sh.fade.value = f; sh.rim.material.opacity = 0.8 * f; sh.lines.material.opacity = lerp(l ? 0.62 : 0.42, 0.5, open) * f; sh.hot.material.opacity = walk ? 0.95 * f * (calm.matches ? 1 : smooth(0.2, 1.1, stage.time - walk.start)) * (1 - open) : 0; sh.g.visible = f > 0.01; });
    floor.material.uniforms.uInk.value = 1 - open * 0.75;

    // Camera
    const az = AZ + spin + stage.pointer.x * 0.1 * (1 - open * 0.6), elv = lerp(0.5, 1.12, open) - stage.pointer.y * 0.035;
    const R = wide ? { x: left, y: 20, w: stage.w * 0.985 - left, h: stage.h - 40 } : { x: 0, y: 60, w: stage.w, h: stage.h * 0.42 - 20 };
    const upp = Math.max(lerp(14.4, 14.2, open) / R.w, lerp(15.6, 13.6, open) / R.h), dist = (upp * stage.h) / 2 / Math.tan((camera.fov * Math.PI) / 360);
    target.set(0, lerp(4.35, 0.7, open), 0);
    camera.position.set(Math.sin(az) * Math.cos(elv), Math.sin(elv), Math.cos(az) * Math.cos(elv)).multiplyScalar(dist).add(target); camera.lookAt(target);
    uCam.value.copy(camera.position).sub(target);
    camera.aspect = stage.w / stage.h;
    const ox = stage.w / 2 - (R.x + R.w / 2), oy = stage.h / 2 - (R.y + R.h / 2);
    camera.setViewOffset(stage.w, stage.h, ox, oy, stage.w, stage.h); camera.updateProjectionMatrix(); camera.updateMatrixWorld();

    // Pins
    items.forEach((it, i) => {
      const l = index.level[i], up = hover === i ? 0.7 : 0, rise = (it.kind === 'p' ? 0.95 : 0.6) + (it.up = damp(it.up || 0, up, 10, dt));
      const h = lerp(REST[l], 0.7, open) + THICK + rise; it.h = h;
      mtx.compose(P.set(spot[i][0], 0, spot[i][1]), q0, S.set(1, h, 1)); needles.setMatrixAt(i, mtx);
    });
    needles.instanceMatrix.needsUpdate = true;
    for (const { mesh, ids } of Object.values(heads)) { ids.forEach((i, k) => { const r = HEAD[items[i].kind] * (1 + (items[i].up || 0) * 0.5); mtx.compose(P.set(spot[i][0], items[i].h, spot[i][1]), q0, S.setScalar(r)); mesh.setMatrixAt(k, mtx); }); mesh.instanceMatrix.needsUpdate = true; }
    posts.children.forEach((p) => { p.scale.y = lerp(REST[2] + 0.75, 1.3, open); });

    // Thread: from the search box, pin to pin, down through the sheets.
    let used = 0, knot = 0; const vis = 1 - smooth(0.0, 0.16, s);
    if (walk && vis > 0.02) {
      const now = calm.matches ? 99 : stage.time - walk.start, first = walk.route[0];
      const r = $('.field').getBoundingClientRect(), box = root.getBoundingClientRect(), y0 = pinY(first.i, first.l);
      if (wide) { B.set(spot[first.i][0], y0, spot[first.i][1]); above(r.right - box.left + 1, r.top + r.height / 2, y0 + 1.2, A); span(strands[used++], A, B, clamp(now / 0.42)); }
      if (now > 0.4) { knots[knot].visible = true; knots[knot++].position.set(spot[first.i][0], y0, spot[first.i][1]); tags[first.i].classList.add('on'); }
      bead.visible = now < walk.end;
      for (const g of walk.legs) {
        const t = clamp((now - g.t0) / (g.t1 - g.t0)), e = t * t * (3 - 2 * t); if (t <= 0) break;
        A.set(spot[g.a.i][0], pinY(g.a.i, g.a.l), spot[g.a.i][1]); B.set(spot[g.b.i][0], pinY(g.b.i, g.b.l), spot[g.b.i][1]);
        if (g.a.i === g.b.i) { A.x += 0.05; B.x += 0.05; }
        span(strands[used++], A, B, e); bead.position.lerpVectors(A, B, e);
        if (t >= 1) { knots[knot].visible = true; knots[knot++].position.copy(B); tags[g.b.i].classList.add('on'); }
      }
      if (now > walk.end - 0.1) tags[walk.goal.i].classList.add('goal');
    } else bead.visible = false;
    for (let k = used; k < strands.length; k++) strands[k].visible = false;
    for (let k = knot; k < knots.length; k++) knots[k].visible = false;

    // Labels follow the pin heads. The more important label wins when two would collide.
    const kept = [], topEdge = wide ? 8 : 60, floorEdge = wide ? stage.h : stage.h * 0.42 + 40;
    order.forEach((i) => {
      const it = items[i], t = tags[i], on = t.classList.contains('on'), goal = t.classList.contains('goal');
      let show = hover === i || (open > 0.55 ? true : on || goal || index.level[i] === 2);
      if (show) {
        N.set(spot[i][0], it.h + HEAD[it.kind] + 0.12, spot[i][1]).project(camera);
        const w = size[i][0] * (goal ? 1.18 : 1), h = size[i][1] + (goal ? 6 : 0);
        const x = clamp(((N.x + 1) / 2) * stage.w, w / 2 + 8, stage.w - w / 2 - 8), y = ((1 - N.y) / 2) * stage.h;
        if (y - h < topEdge || y > floorEdge) show = false;
        else if (hover !== i && !goal && kept.some((k) => Math.abs(k[0] - x) < (k[2] + w) / 2 + 3 && Math.abs(k[1] - y) < (k[3] + h) / 2 + 2)) show = false;
        else { kept.push([x, y, w, h]); t.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; }
      }
      const pause = open <= 0.55 ? 1 - smooth(0.02, 0.2, s) : 1;
      t.style.opacity = show ? pause : 0; t.classList.toggle('hot', hover === i);
    });
    renderer.render(scene, camera);
  }
  stage.start(frame, { warm: () => [[scene, camera]] });
  ask('Vector search'); $('#a-q').value = 'Vector search';
  return () => { env.dispose(); baked.dispose(); stage.dispose(scene); root.className = ''; root.replaceChildren(); };
}
