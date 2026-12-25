import * as THREE from 'three';
import { Stage } from './stage.js';
import { clamp, lerp, smooth, damp, seeded } from './math.js';
import { ground, shore, BANKS } from './land.js';
import { calm } from '../calm.js';
import { CAP, FILL, NARROW, REACH, opening } from './opening.js';
import { pieces, by, place } from './plan.js';
import { build } from './temple.js';
import { carvings, pages } from './carve.js';
import { night, dome, stars, turn, hourAngle, moonAt, SUN } from './sky.js';
import { noiseTexture } from './noise.js';
import { materials, caster, FIRES } from './light.js';
import { stone } from './stone.js';
import { river, swell } from './water.js';
import { braziers } from './fire.js';
import { desert, horizon, palms, papyrus } from './far.js';
import { people, boat } from './folk.js';
import { finishes, objects, GAUGE } from './objects.js';
import { sculptures } from './figures.js';
import { attire, traveler, SEATS } from './traveler.js';
import { chart, names as skillNames } from './chart.js';
import { Pins } from './pins.js';
import { closer, templeAt } from './closer.js';
import { Film, LEAN } from './post.js';
import { STOPS, HOME } from './stops.js';
import { route } from './route.js';
import { START, near as close, fly } from './flight.js';
import { OFF, DOWN, END as LANDED } from './bones.js';
import moonFile from './moon.webp?url';
import galaxyFile from './galaxy.webp?url';
import { projects, more } from '../content.js';

// The Moon, smaller on a phone, and the Milky Way. Both were painted beforehand (tools/moonmap.py, tools/galaxy.mjs)
const picture = async (file, size, set) => { const t = new THREE.Texture(await createImageBitmap(await (await fetch(file)).blob(), { imageOrientation: 'flipY', ...(size && { resizeWidth: size, resizeHeight: size, resizeQuality: 'high' }) })); return Object.assign(t, { flipY: false, needsUpdate: true }, set); };
const full = (size) => picture(moonFile, size, { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 }), milky = () => picture(galaxyFile, 0, { wrapS: THREE.RepeatWrapping, generateMipmaps: false, minFilter: THREE.LinearFilter });
const breath = () => new Promise((done) => setTimeout(done));             // lets the page answer between two long steps
const V = (x, y, z) => new THREE.Vector3(x, y, z), ask = new URLSearchParams(location.search), HOLD = !!window.__capture, STILL = ask.get('still') === 'gate';   // ?capture&still=gate shows the close-up, framed for the still
// Palms where the desert meets the river, and reeds along the sandbanks
const GROVE = (() => { const r = seeded(12), out = []; for (const [x, n, w] of [[-118, 7, 26], [-28, 5, 18], [128, 8, 30], [205, 4, 20], [-230, 4, 24]]) for (let i = 0; i < n; i++) { const a = x + (r() - 0.5) * w * 1.6; out.push([a, shore(a) - 3 - r() * 17, 8 + r() * 7]); } return out; })();
const PALMS = [[-34.5, -62, 5.6, 0], [-37.2, -66, 6.6, 0], [-31.8, -70, 5.0, 1], [31, -62.5, 6.2, 8], [34.2, -66, 7.2, 8], [62, -112, 10, 9], [-46, -84, 7.6, 1], [-10.2, -128, 11, 3], [66, -118, 12, 9], [29.2, -96, 8, 7], ...GROVE].map(([x, z, s, home = 9]) => ({ x, z, s, home, y: ground(x, z) - 0.2 }));
const REEDS = [[-5.2, -9.6, 1.15], [-6.1, -10.6, 1.4], [5.9, -10.2, 1.25], [6.9, -11.4, 1.5], [-7.6, -12.4, 1.3], [8.3, -13, 1.35], ...(() => { const r = seeded(29), out = []; for (const [bx, bz, a, b, , turn] of BANKS) for (let i = 0; i < 4; i++) { const t = r() * 6.2832, u = Math.cos(t) * a * 1.02, v = Math.sin(t) * b * 1.02; out.push([bx + u * Math.cos(turn) - v * Math.sin(turn), bz + u * Math.sin(turn) + v * Math.cos(turn), 1.5 + r() * 1.1]); } return out; })()].map(([x, z, s]) => ({ x, z, s }));
// Who stands where: temple, x and z on its terrace, which way they face
const FOLK = [['soren', 2.2, 1.7, 0.3], ['soren', 2.55, 1.9, -1.2], ['moon', 5.7, 1.4, 0.4], ['montas', 2.5, 1.6, -0.6], ['news', 0.8, 1.9, 0.2], ['news', 2.35, 1.2, 1.4], ['brain', 5.6, 1.7, -0.4], ['series', 8.2, 1.7, 0.7], ['entity', 2.5, 1.6, 0.9], ['entity', 2.85, 1.7, -2.2], ['entity', 4.2, 1.9, 1.0], ['cobol', 2.1, 1.7, 0.4], ['vox', 0.9, 1.9, -0.7], ['vox', 2.2, 1.6, 0.6], ['core', 6.3, 1.7, 0.2], ['core', 7.6, 1.5, -1]];
const FRONT = ['soren', 'moon', 'brain', 'entity', 'vox', 'core'];              // temples whose name goes on the water before them; the others carry it above

export async function mount(root, { go, lost, shut = () => false, landed }) {
  const wide = matchMedia('(pointer: coarse)').matches ? 1024 : 2048, figures = sculptures(), pictures = Promise.all([full(wide), milky()]); await Promise.all([document.fonts.load('400 40px Marcellus'), document.fonts.ready]);
  const stage = new Stage(root, { tone: THREE.AgXToneMapping, exposure: 1.12, shadows: THREE.BasicShadowMap, antialias: false, small: wide < 2048 }), { renderer, tier } = stage; stage.lost = lost; await breath();
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.2, 2400);
  renderer.shadowMap.autoUpdate = false;
  const val = (value) => ({ value }), shared = {
    uMoon: val(V(0, 0, -1)), uMoonCol: val(V(1, 1, 1)), uZen: val(V(0, 0, 0)), uHor: val(V(0, 0, 0)), uSun: val(SUN), uSunCol: val(V(0, 0, 0)), uHalo: val(1), uFog: val(0.004), uFogH: val(4), uNoise: val(null), uTime: val(0), uAmb: val(1),
    uFireCol: val(V(3.5, 1.52, 0.50)), uFire: val(Array.from({ length: FIRES }, () => new THREE.Vector4())), uBoat: val(new THREE.Vector4(0, -50, 0, 0)), uKey: val(new THREE.Vector4(0, 5, 0, 0)), uDisc: val(new THREE.Vector4(0, 0, 0, 0)), uScale: val(pieces.map((p) => p.k)), tShadow: val(null), uShadowM: val(new THREE.Matrix4()), uShade: val(0)
  };
  // Only casts the shadow map; the materials do their own lighting
  const lamp = new THREE.DirectionalLight(0xffffff, 1); lamp.castShadow = true; lamp.shadow.mapSize.setScalar(tier > 1 ? 4096 : 2048); { const c = lamp.shadow.camera, k = 84; c.left = c.bottom = -k; c.right = c.top = k; c.near = 10; c.far = 460; c.updateProjectionMatrix(); lamp.target.position.set(8, 6, -84); } scene.add(lamp, lamp.target);

  // Every material goes to the graphics driver the moment it is written, so its shaders are built while the shapes are still being made
  const film = new Film(renderer, tier, shared), bit = new THREE.PlaneGeometry(), ahead = (what, to, world) => { renderer.setRenderTarget(to); renderer.compile(what, camera, world); renderer.setRenderTarget(null); };
  const early = (m, many) => { ahead(many ? new THREE.InstancedMesh(bit, m, 1) : new THREE.Mesh(bit, m), film.main, scene); return m; }, { make } = materials(shared, tier, early);
  const kit = finishes(make), dress = attire(make, kit.tInk, wide, tier), waves = swell(512), mirror = new THREE.WebGLRenderTarget(4, 4, tier > 1 ? { type: THREE.HalfFloatType, samples: 4 } : LEAN), water = river(make, mirror, waves.texture, tier), sand = desert(make);
  for (const [what, , to] of film.jobs(camera)) ahead(what, to); ahead(waves.mesh, waves.target); const shade = caster(); shade.side = THREE.BackSide; early(shade); early(shade, true); const outline = caster(); Object.assign(outline, { colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }); early(outline); await breath();
  const carve = carvings(wide > 1024 ? 150 : 104), rock = stone(make, carve.texture), sky = dome(shared, null, null, tier), field = stars(shared), map = chart(); ahead(carve.mesh, carve.target); early(sky.material); scene.add(water, sky, field, map.group); await breath();
  const noise = (shared.uNoise.value = noiseTexture(512, tier > 1 ? 8 : 4)); await breath();

  const temples = build(pages), walls = new THREE.Mesh(temples.geometry, rock); walls.castShadow = true; walls.frustumCulled = false; scene.add(walls);
  // The temples' distances go down first, a hair further off than they are, then whatever stands before them, and their stone last. So nothing is worked out that something else hides
  const depths = new THREE.Mesh(temples.geometry, outline); depths.frustumCulled = false; depths.renderOrder = -2; walls.renderOrder = 0.5; scene.add(depths);
  const fire = braziers(make, shared, temples.fires); scene.add(fire.bowls, fire.flame);
  const land = horizon(sand); land.renderOrder = 0.6; scene.add(land, ...palms(make, PALMS), papyrus(make, REEDS));
  scene.add(people(make, FOLK.map(([id, x, z, r]) => ({ at: place(by[id], x, 0, z), r, s: 0.43 * (1 + (Math.abs(x * 7.3) % 1) * 0.06), home: by[id].n }))));
  const forms = await figures, [luna, gal] = await pictures; sky.material.uniforms.tFull.value = luna; sky.material.uniforms.tGal.value = gal; await breath(); const things = objects(kit, forms); scene.add(things.group); await breath(); const who = traveler(dress, forms, shared, luna); scene.add(who.group, who.quay); await breath();
  const barque = boat(make, shared); scene.add(barque.group, barque.glow);
  scene.traverse((o) => { if (o.isMesh && o.castShadow) o.customDepthMaterial = shade; });

  const vcam = new THREE.PerspectiveCamera(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); let aspect = 1, thin = false, glint = 1, turnOf = 0;
  const up = V(0, 1, 0), u2 = V(0, 0, 0), sections = [...root.querySelectorAll('.stop:not(.again)')], again = root.querySelector('.again'), words = [...sections, again].map((s) => s?.querySelector('.words')), stops = STOPS.map((q) => ({ sx: 0, sy: 0, side: 'l', veil: 0, ...q })), way = route(stops, HOME), END = stops.length - 1, stopOf = (id) => stops.findIndex((s) => s.id === id), TOWN = stopOf('town'), SKY = stopOf('sky'), WEIGH = stopOf('entity'), MARKS = stopOf('marks');

  // The lens of every stop for this window: field of view lf and picture shift lx, ly
  const deg = (t) => (Math.atan(t) * 360) / Math.PI;
  // Where the picture ends in a narrow window: a little above the first line, as it stands when the words hold still
  const above = (n, h) => { const start = n.offsetTop + Math.min(0, innerHeight - n.parentElement.offsetHeight); return (start > h * 0.24 ? start : h * 0.46) - 16; };
  const compose = () => {
    const { w, h } = stage, a = V(0, 0, 0), r = V(0, 0, 0), u = V(0, 0, 0), d = V(0, 0, 0);
    stops.forEach((s, i) => {
      s.lf = s.fov; s.lx = s.sx; s.ly = s.sy; s.snug = false; s.veil = STOPS[i].veil; s.band = null; const n = words[i], pane = n?.parentElement; let far = 1, X = 0, Y = 0, rx = 1, ry = 1;
      if (!thin && pane && i && i !== END && s.side === 'l' && !s.dim) { const e = (pane.offsetLeft + pane.offsetWidth) / w; s.band = [Math.max(0.4, e + 0.05), Math.max(0.4, e + 0.05) - 0.28]; s.veil += clamp((e - 0.36) * 3.5, 0, 0.3); }      // the dim side reaches as far as the words, and is darker where they take up much of the window
      if (s.see) { const [x, y, z, p, q] = (thin && s.slim) || s.see; a.fromArray(s.to).sub(d.fromArray(s.at)).normalize(); r.crossVectors(a, up.set(0, 1, 0)).normalize(); u.crossVectors(r, a); d.set(x, y, z).sub(u2.fromArray(s.at)); far = d.dot(a); X = d.dot(r) / far; Y = d.dot(u) / far; rx = p / far; ry = q / far; }
      if (n && (i === 0 || i === END)) {                                  // first and last view: the words sit above the letters
        const { y, k } = opening(w, h, Math.max(...[words[0], words[END]].map((q) => q.offsetTop + q.offsetHeight)) + 24);
        s.lf = deg((FILL / aspect) * k); s.lx = 0; s.ly = 1 - 2 * y;
      } else if (thin && s.see) {                                         // narrow window: fit the subject into the space above the words
        const top = 68, low = above(n, h), tv = clamp(Math.max(rx / (aspect * 0.94), ry / ((low - top) / h)), 0.2, 0.95); s.lf = deg(tv); s.lx = -X / (tv * aspect); s.ly = 1 - (top + low) / h - Y / tv;
      } else if (thin) {                                                  // the sky on a phone: the roofs just above the words, all stars over them, the pyramids out of their way
        const low = above(n, h), tilt = (s.to[1] - s.at[1]) / Math.hypot(s.to[0] - s.at[0], s.to[2] - s.at[2]), tv = Math.tan((s.fov * Math.PI) / 360) * 1.25; s.lf = deg(tv); s.lx = 0.32; s.ly = 1 - 2 * (low / h - 0.068) + tilt / tv;
      } else if (s.span) {                                                // wide window: all of the terrace, from its corner to the last fire, finds room beside the words. If not, he comes closer (`snug`) and the fire may go
        const t0 = Math.tan((s.fov * Math.PI) / 360) * aspect, at = (x) => (x / w) * 2 - 1, lo = at(pane.offsetLeft + pane.offsetWidth + 8), [xl, xr, xs] = s.span.map((p) => { d.fromArray(p).sub(u2.fromArray(s.at)); return d.dot(r) / d.dot(a); });
        const fit = (x, edge) => { const hi = at(w - edge), t1 = Math.max(t0, (x - xl) / (hi - lo)); return [t1, clamp(s.sx, lo - xl / t1, hi - x / t1)]; }; let [t1, lx] = fit(xr, 104); s.snug = xs !== undefined && t1 > t0 * 1.06; if (s.snug) [t1, lx] = fit(xs, 72); s.lf = deg(t1 / aspect); s.lx = lx; if (s.deep) s.veil = Math.min(0.86, s.veil + Math.max(0, lx - s.sx) * s.deep);
      } else if (s.see) {                                                 // wide window: only when the subject would reach the words, move it over and step back
        const x0 = ((s.side === 'r' ? 24 : pane.offsetLeft + pane.offsetWidth + 24) / w) * 2 - 1, x1 = ((s.side === 'r' ? pane.offsetLeft - 24 : w - 48) / w) * 2 - 1, t0 = Math.tan((s.fov * Math.PI) / 360) * aspect, c = X / t0 + s.sx;
        if (s.side === 'r' ? c + rx / t0 > x1 : c - rx / t0 < x0) { const t1 = Math.max(t0, (2 * rx) / (x1 - x0)); s.lf = deg(t1 / aspect); s.lx = (x0 + x1) / 2 - X / t1; }
        if (s.low) { d.fromArray(s.low).sub(u2.fromArray(s.at)); s.ly = Math.min(s.ly, 1 - (2 * (n.offsetTop + n.offsetHeight + 16)) / h - d.dot(u) / d.dot(a) / Math.tan((s.lf * Math.PI) / 360)); }      // a roof below the words stays below them
      }
    });
  };
  const lens = (cam, now) => { cam.fov = now.lf; cam.aspect = aspect; cam.updateProjectionMatrix(); const m = cam.projectionMatrix.elements; m[8] -= now.lx; m[9] -= now.ly; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld(); };

  // Names over the picture
  const anchor = (p) => { const x = (p.body[0] + p.body[1]) / 2; return FRONT.includes(p.id) ? { at: place(p, x, 0, 3.1), ax: 0.5, ay: 0 } : { at: place(p, x, CAP, -p.deep), ax: 0.5, ay: 1.1 }; };
  const all = [...projects, ...more], flood = [...root.querySelectorAll('.floods li')], entry = (id) => root.querySelector(`[data-temple="${id}"]`);
  const names = new Pins(root, pieces.map((p) => { const q = all.find((x) => x.id === p.id); return q ? { text: q.short || q.name, cls: 'p', ...anchor(p), id: p.id, click: () => visit(p.id) } : { text: 'The moon’s temple', cls: 'm', ...anchor(p), id: p.id }; }));
  const signs = new Pins(root, skillNames.map((text, i) => ({ text, cls: 's', at: map.dirs[i], far: true, dx: 5 })));
  signs.list.forEach((p, i) => { const show = (k) => { const near = map.light(k); signs.list.forEach((q, j) => q.el.classList.toggle('lit', near.has(j))); wake(); }; p.el.onpointerenter = () => show(i); p.el.onpointerleave = () => show(null); });
  const levels = new Pins(null, flood.map((el, i) => ({ el, at: V(0.70, GAUGE.marks[i] ?? 0, 0.33).applyMatrix4(GAUGE.o), dx: 16 })));

  // The skills reach across the whole sky at their stop. On a phone only the names that find room are shown; the words below have them all.
  const rest = {}, seat = new THREE.PerspectiveCamera(36, 1, 0.2, 2400);
  const chartSky = () => {
    const { w, h } = stage, pane = sections[SKY]?.querySelector('.pane'); if (!pane) return; way(SKY, rest); seat.position.copy(rest.at); seat.lookAt(V(0, 0, 0).copy(rest.at).add(rest.look)); lens(seat, rest); if (!signs.list[0].w) signs.measure();
    const x = pane.offsetLeft, box = thin ? { x: 20, y: 84, w: w - 40, h: above(words[SKY], h) - 84 - h * 0.10 } : { x, y: 88, w: w - x - 60, h: Math.min(h * 0.68, 620) - 60, head: true }; map.lay(seat, box, w, h, Math.max(1, stage.dpr * Math.min(1.25, h / 800)), thin ? null : (i) => signs.list[i].w - 11);
    if (thin) signs.thin((p) => signs.spot(p, seat, w, h), { left: 8, right: w - 8, avoid: signs.list.map((p) => signs.spot(p, seat, w, h)) }); else signs.list.forEach((p) => (p.on = true));
    if (signs.list.filter((p) => p.on).length < 8) signs.list.forEach((p) => (p.on = false));      // one or two names alone would look like a mistake
  };
  stage.onResize((w, h) => {
    if (goal && (w !== size[0] || h !== size[1])) focus(null); size = [w, h];
    const { W, H } = stage, part = tier > 1 ? 0.6 : 0.45; aspect = w / h; thin = w < NARROW; film.resize(W, H); mirror.setSize(Math.round(W * part), Math.round(H * part)); glint = Math.max(1, H / 900);
    if (thin) flood.forEach((n) => { n.style.transform = n.style.visibility = ''; }); [names, signs, levels].forEach((q) => { q.list.forEach((n) => (n.w = 0)); q.a = -1; }); compose(); chartSky(); wake();
  });

  // A closer look at one temple of the town, from the list, from its name or from the temple itself
  const off = new AbortController(), base = { at: V(0, 0, 0), look: V(0, 0, -1), lf: 36, lx: 0, ly: 0 }, look = closer(base, lens), hear = (n, e, fn) => n.addEventListener(e, fn, { signal: off.signal });
  let goal = null, held = false, want = null, wait = 0, there = 0, finger = false, size = [];
  const room = (id) => {
    const { w, h } = stage, q = words[TOWN].getBoundingClientRect(), low = FRONT.includes(id), [l, r, t, b] = thin ? [8, w - 8, 60, q.top - 8] : [q.right + 24, w - 68, low ? 80 : 108, h - (low ? 48 : 16)];
    return [(l / w) * 2 - 1, (r / w) * 2 - 1, 1 - (b / h) * 2, 1 - (t / h) * 2];
  };
  const focus = (id, { here = false, hold = false } = {}) => {
    clearTimeout(wait); want = id; entry(goal)?.classList.remove('lit'); entry(id)?.classList.add('lit'); names.list.forEach((n) => n.el.classList.toggle('lit', n.id === id));
    goal = id; held = hold; if (!id) root.style.cursor = ''; look.aim(calm.matches && !hold ? null : id, here, id && room(id)); wake();
  };
  const mean = (id, opt) => { if (id === want) return; want = id; clearTimeout(wait); wait = setTimeout(focus, id ? 60 : 160, id, opt); };          // a pointer that only passes by moves nothing
  root.querySelectorAll('[data-temple]').forEach((n) => { const id = n.dataset.temple; hear(n, 'pointerenter', (e) => e.pointerType !== 'touch' && mean(id)); hear(n, 'pointerleave', () => !held && mean(null)); hear(n, 'focusin', () => !finger && focus(id)); hear(n, 'focusout', () => !held && focus(null)); });
  // A temple keeps the closer look while the pointer stays on it. Otherwise the resting view says which one is meant, so the two never take turns.
  const seen_ = (x, y, cam) => { const { w, h } = stage; return (!thin && names.under(x, y, cam, w, h)?.id) || templeAt((x / w) * 2 - 1, 1 - (y / h) * 2, cam); };
  const under = (x, y) => { if (there < 0.6) return null; if (goal && seen_(x, y, camera) === goal) return goal; seat.position.copy(base.at); seat.lookAt(V(0, 0, 0).copy(base.at).add(base.look)); lens(seat, base); return seen_(x, y, seat); };
  // A click on a temple or its name does what its link in the list does. A finger cannot hover, so its first tap on one without a stop of its own looks closer.
  const visit = (id) => { if (projects.some((q) => q.id === id)) go(id); else if (finger && goal !== id) focus(id, { hold: true }); else entry(id)?.querySelector('a').click(); };
  { let x = -1, y = -1; const free = (on) => !on.closest?.('.words, a, button:not(.pin)'); hear(window, 'pointerdown', (e) => { finger = e.pointerType === 'touch'; });
    hear(window, 'pointermove', (e) => { if (e.pointerType === 'touch' || (e.clientX === x && e.clientY === y)) return; x = e.clientX; y = e.clientY; const on = e.target; if (on.closest?.('[data-temple]')) return; const id = free(on) ? under(x, y) : null; root.style.cursor = id && entry(id) ? 'pointer' : ''; if (id || !held) mean(id, { here: true }); });
    hear(document.documentElement, 'pointerleave', () => !held && mean(null));
    hear(window, 'click', (e) => { if (!free(e.target) || e.target.closest?.('.pin')) return; const id = there < 0.6 ? null : seen_(e.clientX, e.clientY, camera); if (id && entry(id)) visit(id); else if (held) focus(null); }); }

  // Each section holds its view while its words are pinned; the boat sails in the stretch of scroll between two sections
  const where = () => {
    const y = scrollY, h = innerHeight; let i = 0; for (let k = 0; k < Math.min(sections.length, stops.length); k++) if (sections[k].offsetTop <= y + 1) i = k;
    const a = sections[i]; if (!a) return i; const from = a.offsetTop + Math.max(0, a.offsetHeight - h), to = (sections[i + 1] || again)?.offsetTop ?? from; return to > from ? i + clamp((y - from) / (to - from)) : i;
  };

  // The way round, from the last view on to the first: he leaps from the quay into the O as soon as the visitor goes on, and back again when they turn
  // round. It takes its own time, so he never hangs in the air. Returns how far the night has turned over: 0 its end, 1 its beginning
  let hop = null, inO = null, course = 1;
  const circle = (u, was, real, still) => {
    const by = u - was, k = u - END; if (inO === null) inO = k > 0.5 || u < 0.5; if (Math.abs(by) > 0.5) { if (!(was > END && u < 0.5)) hop = null; if (!hop) inO = k > 0.5 || u < 0.5; } else if (by) course = Math.sign(by);
    if (u > 0.5 && k < -0.5) { hop = null; inO = false; } else if (hop) { hop.t = (HOLD && window.__hop) || hop.t + real; if (hop.t >= LANDED || still) { inO = !hop.back; hop = null; } }
    if (!hop && k > -0.5) { const back = inO; if (inO ? k < 0.02 || (course < 0 && k < 0.78) : k > 0.98 || (course > 0 && k > 0.22)) { if (still) inO = !inO; else hop = { t: 0, back }; } }
    const s = hop ? smooth(OFF, DOWN, hop.t) : 0; return hop ? (hop.back ? 1 - s : s) : inO ? 1 : 0;
  };

  let came = 99, cut = 9, probe = ask.get('cam')?.split(';').map(Number), paused = calm.matches, clock = paused ? 30 : 0, awake = 8, seen = '', swing = 0, drawn = -1; const now = {}, P = V(0, 0, 0), T = V(0, 0, 0), f = V(0, 0, 0), T2 = V(0, 0, 0), last = V(0, 0, 0), wake = () => { awake = 8; };
  const frame = (dt, time, real) => {
    if (window.__probe) probe = window.__probe; let u = where(); if (shut()) came = cut = 0; else if (came < 9 && !calm.matches) { const was = came; came += real; if (was < DOWN + 0.15 && came >= DOWN + 0.15) landed?.(); } else if (cut < 1) { cut += real; if (came < 9 && cut > 0.35) { came = 99; landed?.(); } wake(); } const was_ = frame.u ?? u; if (Math.abs(u - was_) > 0.02 && held) focus(null); frame.u = u;
    // Nothing is drawn while nothing changes
    const state = `${u.toFixed(4)} ${thin ? scrollY : 0} ${probe}`; if (state !== seen || !paused || map.busy() || look.moving() || swing > 0 || hop || !stage.pace.settled) wake(); seen = state; if (paused && --awake < 0) return; if (!paused && !STILL) clock += dt;
    // With reduced motion the view changes by a fade, not by sailing there
    let dark = 0; if (calm.matches) { const d = Math.abs(u - Math.round(u)); dark = Math.max(smooth(0.12, 0.46, d), smooth(0, 0.3, cut) * smooth(0.95, 0.42, cut)); u = Math.round(u); }
    const t = clock, over = circle(u, was_, real, calm.matches || paused); way(u, now); const round = hop || u > END; if (round) now.t = 1 - over; now.dark = dark; P.copy(now.at); T.copy(P).add(now.look);
    if (probe) { P.set(probe[0], probe[1], probe[2]); T.set(probe[3], probe[4], probe[5]); now.fov = probe[6]; now.t = now.m = probe[7] || 0; if (probe.length > 9) now.boat = [probe[8], probe[9], probe[10] || 0, probe[11] || 1]; now.lf = now.fov; now.lx = now.ly = 0; now.stop = 1; }
    // The moon waits below the O and the fires stay dark until the visitor has come in
    const tau = STILL ? 0 : HOLD ? window.__intro ?? 99 : came, k = smooth(0.35, 3.05, tau), up_ = tau < 4 && !probe ? close(stage.w, stage.h, who.gate, STILL && REACH) : null;
    const hero = clamp(1 - now.stop), flat = Math.max(hero, clamp(now.stop - END + 1)), n = night(now.t), since = STILL ? 0 : HOLD && window.__intro == null ? 99 : Math.max(0, tau - DOWN);
    // Sky, moon and haze
    moonAt(now.m, shared.uMoon.value); if (up_) shared.uMoon.value.lerp(up_.moon, 1 - k).normalize(); { const q = sky.material.uniforms; const far_ = up_ ? k : 1; q.uNear.value = 1 - far_; q.uMoonLit.value.set(lerp(1.30, 1.55, far_), lerp(1.35, 1, far_)); shared.uHalo.value = lerp(0.05, 1, far_ * far_); if (far_ < 1) n.sun = n.sun.map((v) => v * lerp(0.2, 1, far_)); }
    shared.uZen.value.fromArray(n.zen); shared.uHor.value.fromArray(n.hor); shared.uSunCol.value.fromArray(n.sun); shared.uMoonCol.value.fromArray(n.moon); shared.uFog.value = n.fog; shared.uFogH.value = n.h; shared.uAmb.value = n.amb; shared.uTime.value = t; renderer.toneMappingExposure = n.exp;
    const near = (i, a = 0.55, b = 0.12) => (probe ? 0 : smooth(a, b, Math.abs(now.stop - i))), charted = near(SKY);
    const dip = round ? smooth(0, 0.42, Math.abs(over - 0.5)) : 1; turn(hourAngle(round ? (over < 0.5 ? 1 : 0) : now.t), sky.material.uniforms.uTurn.value); field.material.uniforms.uTurn.value.copy(sky.material.uniforms.uTurn.value); field.material.uniforms.uStar.value = n.star * (1 - 0.72 * charted) * dip; sky.material.uniforms.uGal.value = 0.03 * dip; map.step(charted, dt, paused);
    temples.fires.forEach((q, i) => { const lit = smooth(0.5 + q.home * 0.24, 1.3 + q.home * 0.24, since), flick = 1 + 0.10 * Math.sin(t * 7.3 + i * 2.1) * Math.sin(t * 4.1 + i) + 0.05 * Math.sin(t * 13.7 + i * 5.3), leads = goal ? (by[goal].n === q.home ? 0.45 : -0.40) : 0; q.glow = damp(q.glow || 0, leads, 5, calm.matches ? 1 : dt); shared.uFire.value[i].set(q.at.x, q.at.y, q.at.z, n.fire * lit * flick * (1 + q.glow * there)); });
    // Its shadows move with it; on the way every other frame does for built-in graphics
    if ((last.distanceToSquared(shared.uMoon.value) > 1e-6 && (tier > 1 || stage.pace.calm > 0 || turnOf)) || !lamp.shadow.map) { last.copy(shared.uMoon.value); f.copy(last); f.y = Math.max(f.y, 0.035); lamp.position.copy(lamp.target.position).addScaledVector(f.normalize(), 210); renderer.shadowMap.needsUpdate = true; }
    // The scales come to rest while you watch: the two records are the same
    { const d = Math.abs(now.stop - WEIGH); if (d > 0.9) swing = 0; else if (d < 0.5) swing = Math.min(9, swing + dt); const a = paused || HOLD ? 0 : 0.30 * Math.exp(-swing * 0.75) * Math.cos(swing * 2.3); things.weigh(swing >= 9 ? 0 : a); }
    // The night boat, always a little ahead
    { const g = barque.group, b = now.boat; g.position.set(b[0], 0.02 + 0.012 * Math.sin(t * 0.9), b[1]); g.rotation.set(0.018 * Math.sin(t * 0.7), b[2], 0.010 * Math.sin(t * 1.1)); g.updateMatrixWorld(); f.copy(barque.lamp).applyMatrix4(g.matrixWorld); shared.uBoat.value.set(f.x, f.y, f.z, (b[3] || 1) * (1 + 0.06 * Math.sin(t * 9.1) * Math.sin(t * 5.3))); }
    // The Night Traveler: whole while you stay, dust on the way
    { const q = ask.has('who') ? +ask.get('who') : now.stop, i = Math.round(q), form = 1 - smooth(0.14, 0.36, Math.abs(q - i)), view = { still: calm.matches || (paused && !!up_), boat: barque.group, thin: thin || !!stops[i]?.snug, w: stage.w, h: stage.H, half: Math.tan((stops[END].lf * Math.PI) / 360) * aspect }; if (up_ && i === 0 && tau <= 0) who.be('gate', form, view); else if (up_ && i === 0 && tau < LANDED) who.leap('gate', 'hero', tau, form, view); else if (hop) who.leap(hop.back ? 'hero' : 'last', hop.back ? 'last' : 'hero', hop.t, 1, view); else if (q > END) who.be(inO ? 'hero' : 'last', 1, view); else who.be(stops[i]?.id, form, view); who.land(q > END - 0.5 || !!hop, round ? over : 0, view); }
    { const k = probe ? probe.slice(12) : now.key; if (k?.length) shared.uKey.value.set(k[0], k[1], k[2], k[3]); }
    // Camera. The first and last view keep the picture plane square to the letters and shift the lens instead of tilting.
    const sway = calm.matches || probe ? 0 : 1; P.x += (stage.pointer.x * 0.55 + Math.sin(t * 0.23) * 0.06) * sway * (0.5 + 0.5 * flat); P.y += stage.pointer.y * 0.12 * sway;
    { const was = there, q = look.now; there = near(TOWN); if (goal && was > 0.3 && there <= 0.3) focus(null);
      base.at.copy(P); base.look.copy(T).sub(P).normalize(); base.lf = now.lf; base.lx = now.lx; base.ly = now.ly; look.step(dt, calm.matches); const a = q.a * there; if (a > 0.0005) { P.addScaledVector(q.move, there); T.copy(base.look).addScaledVector(q.turn, there).normalize().multiplyScalar(20).add(P); now.lx += q.x * there; now.ly += q.y * there; if (!thin && now.dim) { const e = words[TOWN].getBoundingClientRect().right; now.veil = lerp(now.veil, 0.95, a); now.dim = [lerp(now.dim[0], (e + 92) / stage.w, a), lerp(now.dim[1], (e - 56) / stage.w, a)]; } } }
    if (flat > 0.999 && !probe) T.set(P.x, P.y, P.z - 50); if (up_) { P.lerp(f.copy(START).addScaledVector(T.set(stage.pointer.x * 0.5, stage.pointer.y * 0.2, 0), sway), 1 - k); T.set(P.x, P.y, P.z - 50); fly(k, up_, now, aspect, (Math.max(0, who.group.position.y - who.gate.y) / (P.z - who.group.position.z)) * 0.7 * (1 - k), now); } camera.position.copy(P); camera.up.set(0, 1, 0); camera.lookAt(T); lens(camera, now); if (sway && !paused) who.watch(camera, stage.pointer.x, dt);
    // How large to draw this frame. Reflections and haze are drawn anew every time: when they took turns, the water moved in jerks
    const moving = !calm.matches && (Math.abs(u - was_) > 1e-5 || !!hop || (tau > 0 && tau < LANDED) || look.moving()), size = stage.size(moving, real); field.material.uniforms.uPx.value = glint * size; map.scale(size); turnOf ^= 1;
    // Mirror in the water. Seen from high above, the pyramids' reflections would hang over the town, so they sink away.
    vcam.position.set(P.x, -P.y, P.z); f.set(0, 0, -1).applyQuaternion(camera.quaternion); up.set(0, 1, 0).applyQuaternion(camera.quaternion); vcam.up.set(up.x, -up.y, up.z); vcam.lookAt(P.x + f.x, -P.y - f.y, P.z + f.z); vcam.near = camera.near; vcam.far = camera.far; vcam.projectionMatrix.copy(camera.projectionMatrix); vcam.projectionMatrix.elements[8] *= -1; vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert(); vcam.updateMatrixWorld(); shared.uShade.value *= 2; water.material.uniforms.uMirrorM.value.copy(bias).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);
    // Only water looks into it, so what lies above the horizon, and a little more for the ripples, is not drawn at all
    { const a = Math.max(2, Math.round(mirror.width * size)), b = Math.max(2, Math.round(mirror.height * size)), q = water.material.uniforms, flat_ = Math.hypot(f.x, f.z), line = flat_ > 0.05 ? T2.set(P.x + (f.x / flat_) * 1e4, P.y, P.z + (f.z / flat_) * 1e4).project(camera).y : 1, c = Math.min(b, Math.max(2, Math.ceil(b * (line * 0.5 + 0.56)))), k = b / c, e = vcam.projectionMatrix.elements;
      mirror.viewport.set(0, 0, a, c); q.uPart.value.set(a / mirror.width, b / mirror.height); q.uReach.value = Math.min(0.998, (c - 1) / b); if (c < b) { for (let i = 0; i < 16; i += 4) e[i + 1] = e[i + 1] * k + e[i + 3] * (k - 1); vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert(); } }
    water.visible = field.visible = map.group.visible = false; land.scale.y = Math.max(0.001, 1 - smooth(9, 24, P.y)); land.visible = land.scale.y > 0.01; things.detail(null); who.detail(null); renderer.setRenderTarget(mirror); renderer.render(scene, vcam); things.detail(P); who.detail(P, Math.tan((camera.fov * Math.PI) / 360) / 0.325); water.visible = field.visible = land.visible = true; map.group.visible = charted > 0.01; land.scale.y = 1;
    shared.tShadow.value = lamp.shadow.map?.depthTexture || null; shared.uShadowM.value.copy(lamp.shadow.matrix); shared.uShade.value = shared.tShadow.value ? 1 : 0;
    if (thin) now.words = clamp((words[Math.round(now.stop)]?.getBoundingClientRect().top ?? 0) / stage.h, 0.02, 0.8);
    film.quiet(now, thin); if (STILL) film.out.material.uniforms.uRim.value = 0; film.render(scene, camera, lamp, { size, time: t, noise, beam: [n.moon[0] * 0.62, n.moon[1] * 0.80, n.moon[2] * 1.15], shafts: 0.6 * shared.uHalo.value });
    // Names follow the picture
    const { w, h } = stage; signs.draw(camera, w, h, charted * (1 - dark), thin ? now.words * h - 16 : h); if (charted > 0.01 && map.reach !== drawn) { drawn = map.reach; signs.list.forEach((p, i) => (p.el.style.opacity = map.seen(i).toFixed(2))); } if (!thin) { names.draw(camera, w, h, near(TOWN, 0.42, 0.1) * (1 - dark)); names.keep(look.now.a, goal, words[TOWN].getBoundingClientRect().right + 12, 64, w - 62); if (near(MARKS, 0.9, 0.8) > 0) levels.draw(camera, w, h, 1); } else names.draw(camera, w, h, 0);
  };
  if (HOLD) window.__world = { camera, SEATS, who, stops, scene, film, mirror, shared, parts: { who: who.group, walls, water, sky, field, land, fire: fire.flame, bowls: fire.bowls, things: things.group, boat: barque.group, glow: barque.glow } };
  const view = {
    still(on) { paused = on; stage.hold = on; if (on && !clock) clock = 30; wake(); },

    dispose() { clearTimeout(wait); entry(goal)?.classList.remove('lit'); root.style.cursor = ''; off.abort(); for (const q of [names, signs]) q.box.replaceWith(); flood.forEach((n) => { n.style.transform = n.style.visibility = ''; }); for (const q of [mirror, carve.target, waves.target, water.material.uniforms.tBed.value, film, things, who, shade]) q.dispose(); stage.dispose(scene); }
  };
  document.fonts.ready.then(() => stage.live && stage.resize(true));
  // The first picture, prepared piece by piece in a tiny target: each solid object goes to the graphics chip on its own
  function* first() {
    const tiny = new THREE.WebGLRenderTarget(8, 8), kids = scene.children.filter((o) => !o.isLight && o !== lamp.target), was = kids.map((o) => o.visible);
    yield () => kids.forEach((o) => (o.visible = false));
    for (const [i, o] of kids.entries()) yield () => { o.visible = true; renderer.setRenderTarget(tiny); renderer.render(scene, camera); renderer.setRenderTarget(null); o.visible = false; if (i === kids.length - 1) { kids.forEach((q, j) => (q.visible = was[j])); tiny.dispose(); } };
  }
  await stage.start(frame, { warm: () => [[scene, camera, film.main], ...film.jobs(camera), [carve.mesh, camera, carve.target], [waves.mesh, camera, waves.target]], ready: [() => carve.draw(renderer), () => waves.draw(renderer), ...first()] });
  return view;
}
