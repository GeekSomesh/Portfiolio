import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Stage, el, clamp, lerp, damp, smooth, calm, seeded } from '../shared/stage.js';
import { installSoftSun, sunRadius } from '../shared/softsun.js';
import { projects, person } from '../shared/content.js';
import { turned, sweep, trough, pile, faceOut, LAC } from './turn.js';
import { Run } from './run.js';
import { woodGrain, limewash, morning, leafLight, throughLeaves } from './paint.js';
import './style.css';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const R = 0.24, BEAT = 1.6, FRONT = 2.15, BACK = 1.0, SUN = V(-0.62, 0.78, 0.52).normalize(), EYE = [-3.4, 7.5];
const PAINT = ['red', 'yellow', 'blue', 'green', 'orange'], WALL = new URLSearchParams(location.search).get('wall') ? '#' + new URLSearchParams(location.search).get('wall') : '#a2e2ec';

// World units are shared by the toy and the text, so words and wood stay registered.
function arrange(root, w, h) {
  const wide = w > 1000, asp = w / h, W = wide ? Math.max(21.5, 14 * asp) : 10.4, unit = w / W, pad = wide ? 0.95 : 0.55, x0 = -W / 2 + pad;
  const spots = wide ? { nav: [x0, -0.55], title: [x0, -2.2], entity: [x0, -8.7], soren: [-1.6, -18.9], next: [x0, -28.9] } : { nav: [x0, -0.5], title: [x0, -1.7], entity: [x0 + 1.15, -23.6], soren: [x0 + 1.15, -35.6], next: [x0, -67.6] };
  root.style.setProperty('--u', unit + 'px');
  for (const [k, [x, y]] of Object.entries(spots)) { const n = root.querySelector(k === 'nav' ? 'nav' : '.' + k); n.style.left = (x + W / 2) * unit + 'px'; n.style.top = -y * unit + 'px'; }
  const last = root.querySelector('.next');   // the page ends where the text ends, or where the peg board does
  root.style.height = Math.max((wide ? 38 : 68) * unit, last.offsetTop + last.offsetHeight + Math.max(112, 1.3 * unit)) + 'px';
  return { wide, W, H: W / asp, unit };
}

export function page(root) {
  root.classList.add('dir', 'b');
  root.innerHTML = `
    <nav aria-label="Sections"><a href="#b" data-go="entity">Work</a><a href="#b" data-go="next">All stations</a><a href="${person.github}" target="_blank" rel="noopener">GitHub</a></nav>
    <div class="block title"><h1>Somesh Srivastava</h1><p>I build machine learning and LLM systems end to end. Follow a marble through a few of them.</p></div>
    <div class="block entity"></div><div class="block soren"></div>
    <div class="block next"><h2>The rest of the run</h2><div class="stations">
      <div><h3>Montas-AI</h3><p>The peg board. It searches by meaning, so each marble ends up in the closest bin.</p></div>
      <div><h3>LegacyLens</h3><p>A punched-card reader, because what it reads is COBOL.</p></div>
      <div><h3>Leash</h3><p>A gate on a cord. The marble waits until a person lets go.</p></div>
      <div><h3>Brain tumour MRI</h3><p>A ring where four judges have to agree before the marble passes.</p></div></div></div>`;
  const $ = (s) => root.querySelector(s);
  const story = (box, p, note) => {
    const dl = el('dl'); for (const [k, d] of p.facts) { const r = el('div'); r.append(el('dt', '', k), el('dd', '', d)); dl.append(r); }
    const a = el('a', '', 'View the code'); a.href = p.href; a.target = '_blank'; a.rel = 'noopener';
    box.append(el('h2', '', p.name), el('p', '', p.line), el('p', 'how', note), dl, a);
  };
  story($('.entity'), projects.entity, 'The wheel takes one record from each hopper. True pairs ride through together. Look-alikes, same paint but the wrong stripe, get thrown out at the side.');
  story($('.soren'), projects.soren, 'The tower is the loop detector. On the third lap the beads run out and the marble has to leave.');
  for (let i = 0; i < 2; i++) arrange(root, root.clientWidth, innerHeight);   // twice, because the first pass brings in the scrollbar
}

export function mount(root) {
  const $ = (s) => root.querySelector(s);
  const stage = new Stage(root, { tone: THREE.NeutralToneMapping, exposure: 1.18, shadows: THREE.BasicShadowMap, dpr: [1, 1.25, 1.75] });
  installSoftSun(stage.tier > 1 ? { search: 12, taps: 26 } : { search: 7, taps: 12 });
  const { renderer } = stage, scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(20, 1, 5, 80);
  const env = morning(renderer, WALL); scene.environment = env; scene.environmentIntensity = 0.78;
  const grain = woodGrain(), wash = limewash(stage.tier > 1 ? 1024 : 512);

  // Materials
  const wood = new THREE.MeshStandardMaterial({ map: grain, vertexColors: true, roughness: 0.62 });
  const lacquer = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.13 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: 1, roughness: 0.28 });
  wash.map.repeat.set(7, 12); wash.bump.repeat.set(7, 12);
  const wallMat = new THREE.MeshStandardMaterial({ color: WALL, map: wash.map, bumpMap: wash.bump, bumpScale: 1.5, roughness: 0.95, envMapIntensity: 0.9 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(77, 132), wallMat); wall.position.y = -46; wall.receiveShadow = true; scene.add(wall);

  // Sun and the palm that shades the wall
  const sun = new THREE.DirectionalLight(0xffecd2, 4.7); sun.castShadow = true;
  sun.shadow.mapSize.setScalar(stage.tier > 1 ? 4096 : 2048); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);
  const leaf = { uLeaf: { value: null }, uBox: { value: new THREE.Vector4() }, uWind: { value: 0 } };
  for (const [m, k] of [[wood, 'wood'], [lacquer, 'lacquer'], [brass, 'brass'], [wallMat, 'wall']]) throughLeaves(m, leaf, SUN, k);
  const shade = (box, plan) => { leaf.uLeaf.value?.dispose(); leaf.uLeaf.value = leafLight(box, plan); leaf.uBox.value.set(box[0], box[1], 1 / (box[2] - box[0]), 1 / (box[1] - box[3])); };

  // The toy, rebuilt when the layout flips between wide and narrow --------
  let toy = null;
  function build(L) {
    const group = new THREE.Group(), bin = { wood: [], lac: [], brass: [] }, rnd = seeded(4);
    const put = (kind, g, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)), V(1, 1, 1)); bin[kind].push(g.applyMatrix4(m)); };
    const peg = (x, y, z, c1, c2) => {                          // dowel from the wall with a turned finial in front
      put('wood', turned([['line', z + 0.4, 0.1, 0.1, 'ivory']], { sides: 18 }), x, y, 0, Math.PI / 2);
      put('lac', turned([['bead', 0.12, 0.17, 0.17, c2, 0.06], ['groove', 0.03, 0.17, 0.17, 'black'], ['bead', 0.36, 0.1, 0.02, c1, 0.17], ['line', 0, 0.02, 0, c1]], { sides: 28 }), x, y, z + 0.38, Math.PI / 2);
      put('lac', turned([['bead', 0.1, 0.24, 0.2, c1, 0.05], ['line', 0, 0.2, 0, c1]], { sides: 28 }), x, y, 0, Math.PI / 2);
    };
    const ramp = (a, b, z, c1, c2, inner = 0.27) => {
      const d = V(b[0] - a[0], b[1] - a[1]).normalize(), n = V(-d.y, d.x); if (n.y < 0) n.negate(); const bv = V(0, 0, 1), A = V(a[0], a[1], z), B = V(b[0], b[1], z);
      bin.wood.push(sweep([{ p: A, n, b: bv }, { p: B, n, b: bv }], trough(inner)));
      const o = inner + 0.16, at = (t, h) => V().lerpVectors(A, B, t).addScaledVector(n, h);
      const stop = at(0, 0.16).addScaledVector(d, -0.17);       // back stop the marble lands against
      const len = 2 * o - 0.1;                                    // raw wood barrel, lacquered face: gloss on the barrel would only mirror the wall
      put('wood', turned([['line', 0, 0.02, 0.2, 'ivory'], ['bead', 0.1, 0.2, 0.25, 'ivory', 0.02], ['line', len - 0.1, 0.25, 0.25, 'ivory']], { sides: 32 }), stop.x, stop.y, z - o, Math.PI / 2);
      put('lac', turned([['groove', 0.03, 0.262, 0.262, 'black'], ['bead', 0.16, 0.25, 0.19, c1, 0.03], ['line', 0, 0.19, 0.13, c1], ['line', 0, 0.13, 0.115, 'black'], ['bead', 0.06, 0.1, 0.02, c2, 0.02], ['line', 0, 0.02, 0, c2]], { sides: 36 }), stop.x, stop.y, z - o + len, Math.PI / 2);
      for (const t of [0.2, 0.8]) { const p = at(t, -0.24); peg(p.x, p.y, z + inner, t < 0.5 ? c2 : c1, t < 0.5 ? c1 : c2); }
      const up = n.clone().multiplyScalar(R); return { start: A.clone().addScaledVector(d, 0.32).add(up), end: B.clone().add(up) };
    };
    const hopper = (x, y, z, s, c1, c2, c3) => {                // rim at y, spout at y - 2.25 s
      const h = 2.25 * s;
      put('lac', turned([['line', 0.32 * s, 0.33, 0.33, c2], ['groove', 0.04, 0.35, 0.35, 'black'], ['ease', 0.95 * s, 0.38, 1.25 * s, c1], ['groove', 0.04, 1.27 * s, 1.27 * s, 'black'], ['line', 0.3 * s, 1.27 * s, 1.44 * s, c3], ['groove', 0.04, 1.45 * s, 1.45 * s, 'black'], ['bead', 0.42 * s, 1.45 * s, 1.5 * s, c1, 0.1]], { sides: 64 }), x, y - h, z);
      put('wood', turned([['line', 0, 1.5 * s, 1.34 * s, 'ivory'], ['ease', -1.55 * s, 1.34 * s, 0.31, 'ivory'], ['line', -0.6 * s, 0.31, 0.27, 'ivory']], { sides: 64 }), x, y - 0.06, z);
      peg(x, y - h + 0.16 * s, 0.9, c3, c1);
      return { x, y: y - h, z, rim: y, s };
    };
    const { cx, top } = L;

    // Station 1: entity resolution. Two mirrored tracks, one in front of the other, meet at the wheel.
    const hs = [hopper(cx - 3.15, top - 1.25, 1.85, 0.86, 'red', 'yellow', 'ivory'), hopper(cx + 3.15, top - 1.25, 1.85, 0.86, 'blue', 'orange', 'yellow')];
    const y1 = top - 4.15, wy = top - 10.75, RW = 1.98;
    const mirror = (s, z, k) => {
      const r1 = ramp([cx - s * 3.35, y1], [cx + s * 2.5, y1 - 1.62], z, k[0], k[1]), r2 = ramp([cx + s * 3.25, y1 - 2.78], [cx + s * 0.5, y1 - 3.68], z, k[1], k[0]);
      return { r1, r2 };
    };
    const lanes = [mirror(1, FRONT, ['yellow', 'red']), mirror(-1, BACK, ['green', 'orange'])];

    // Wheel: eight pockets, a lacquered face
    const wheel = new THREE.Group(); wheel.position.set(cx, wy, (FRONT + BACK) / 2);
    const gear = new THREE.Shape(), notch = 0.3;
    for (let i = 0; i < 8; i++) { const a = Math.PI / 2 + (i * Math.PI) / 4, half = 0.155, seg = 9; for (let j = 0; j <= seg; j++) { const t = a - Math.PI / 4 + half + ((Math.PI / 4 - 2 * half) * j) / seg; gear[i || j ? 'lineTo' : 'moveTo'](Math.cos(t) * RW, Math.sin(t) * RW); } for (let j = 0; j <= 12; j++) { const t = a - Math.PI / 2 - (Math.PI * j) / 12; gear.lineTo(Math.cos(a) * (RW - 0.02) + Math.cos(t) * notch * 1.02, Math.sin(a) * (RW - 0.02) + Math.sin(t) * notch); } }
    const depth = FRONT - BACK + 0.72, body = new THREE.ExtrudeGeometry(gear, { depth: depth - 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -depth / 2 + 0.04);
    const face = turned([['line', 0.05, 1.5, 1.47, 'red'], ['line', 0, 1.47, 1.2, 'red'], ['groove', 0.012, 1.2, 1.2, 'black'], ['line', 0, 1.2, 1.17, 'black'], ['line', 0.05, 1.17, 1.15, 'yellow'], ['line', 0, 1.15, 0.92, 'yellow'], ['line', 0, 0.92, 0.89, 'black'], ['line', 0.06, 0.89, 0.86, 'green'], ['line', 0, 0.86, 0.66, 'green'], ['line', 0, 0.66, 0.63, 'black'], ['ease', 0.16, 0.63, 0.34, 'ivory'], ['bead', 0.3, 0.3, 0.04, 'red', 0.12], ['line', 0, 0.04, 0, 'red']], { sides: 72 }).rotateX(Math.PI / 2).translate(0, 0, depth / 2);
    const dots = []; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i * Math.PI) / 4; dots.push(turned([['bead', 0.12, 0.12, 0.02, 'blue', 0.03], ['line', 0, 0.02, 0, 'blue']], { sides: 20 }).rotateX(Math.PI / 2).translate(Math.cos(a) * 1.72, Math.sin(a) * 1.72, depth / 2)); }
    const bodyC = body.index ? body.toNonIndexed() : body; { const uv = bodyC.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.3, uv.getY(i) * 0.3); } bodyC.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(bodyC.attributes.position.count * 3).map((_, i) => [0.86, 0.69, 0.42][i % 3]), 3));
    for (const [g, m] of [[bodyC, wood], [mergeGeometries([face, ...dots]), lacquer]]) { const mesh = new THREE.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; wheel.add(mesh); }
    group.add(wheel);
    put('wood', turned([['line', 0.9, 0.2, 0.2, 'ivory']], { sides: 20 }), cx, wy, 0, Math.PI / 2);
    // Guard rail that keeps pairs in their pocket, with a gap where look-alikes leave
    const arc = (a0, a1) => { const pts = []; for (let i = 0; i <= 26; i++) { const t = lerp(a0, a1, i / 26), n = V(Math.cos(t), Math.sin(t)); pts.push({ p: V(cx, wy, wheel.position.z).addScaledVector(n, RW + 0.34), n, b: V(0, 0, 1) }); } bin.wood.push(sweep(pts, [[-0.82, 0], [0.82, 0], [0.82, 0.1], [-0.82, 0.1]])); };
    arc(1.12, 0.3); arc(-0.5, -1.2);
    for (const a of [0.72, -0.86]) peg(cx + Math.cos(a) * (RW + 0.6), wy + Math.sin(a) * (RW + 0.6), 1.9, 'yellow', 'red');
    // Look-alike chute and cup
    const cup = V(cx + 3.72, wy - 1.95, wheel.position.z);
    bin.wood.push(sweep([{ p: V(cx + RW + 0.12, wy - 0.36, cup.z), n: V(0.42, 0.9).normalize(), b: V(0, 0, 1) }, { p: V(cx + 3.25, wy - 0.86, cup.z), n: V(0.42, 0.9).normalize(), b: V(0, 0, 1) }], trough(0.84)));
    put('lac', turned([['line', 0, 0, 0.62, 'black'], ['bead', 0.55, 0.62, 0.86, 'orange', 0.08], ['groove', 0.03, 0.88, 0.88, 'black'], ['line', 0.36, 0.88, 0.95, 'yellow'], ['line', 0, 0.95, 0.85, 'orange']], { sides: 48 }), cup.x, cup.y - 0.5, cup.z);
    put('wood', turned([['line', 0, 0.85, 0.85, 'ivory'], ['line', -0.42, 0.85, 0.76, 'ivory'], ['line', 0, 0.76, 0, 'ivory']], { sides: 48 }), cup.x, cup.y + 0.43, cup.z);
    peg(cup.x, cup.y - 0.72, 1.2, 'green', 'yellow');

    // Timeline: hopper to wheel is shared by both lanes, mirrored
    const runs = lanes.map(({ r1, r2 }, k) => { const h = hs[k], s = k ? -1 : 1, z = k ? BACK : FRONT, pocket = V(cx, wy + RW + 0.02, z); return new Run(V(h.x, h.y + 0.35, h.z)).fall(r1.start).roll(r1.end).fall(r2.start).roll(r2.end).fall(pocket, { bounce: 0.05 }).mark('in'); });
    const tIn = Math.max(...runs.map((r) => r.marks.in));

    // Out of the wheel: pairs roll away together, side by side
    const out = ramp([cx + 0.75, wy - 3.0], L.out, wheel.position.z, 'red', 'blue', 0.84);
    const outRun = [FRONT, BACK].map((z) => { const p = V(cx, wy - RW, z), st = out.start.clone(); st.x = cx - 0.1; st.y = out.start.y - ((out.start.x - st.x) * (out.start.y - out.end.y)) / (out.start.x - out.end.x); st.z = z; const e = out.end.clone(); e.z = z; const r = new Run(p).fall(st).roll(e, { max: 6 }); const side = z > 1.5 ? 0.26 : -0.26; if (L.pipe) r.fall(V(L.pipe[0], L.pipe[1] + 0.1, 0.46), { bounce: 0 }).fall(V(L.pipe[0], L.pipe[2], 0.46), { bounce: 0 }); return r.fall(V(L.tower[0] + side, L.tower[1] - 0.5, 1.85), { bounce: 0 }); });
    if (L.pipe) {
      const [px, p0, p1] = L.pipe, n = 5, h = (p0 - p1) / n, z = 0.46;
      for (let i = 0; i < n; i++) { put('wood', turned([['line', h, 0.31, 0.31, 'ivory']], { sides: 28 }), px, p1 + i * h, z); put('lac', turned([['bead', 0.34, 0.32, 0.32, PAINT[i], 0.07]], { sides: 32 }), px, p1 + i * h - (i ? 0.17 : 0), z); }
      put('lac', turned([['ease', 0.5, 0.33, 0.6, 'red'], ['line', 0, 0.6, 0.53, 'red']], { sides: 36 }), px, p0 - 0.4, z); put('wood', turned([['line', 0, 0.53, 0.28, 'black'], ['line', -0.5, 0.28, 0.28, 'black']], { sides: 28 }), px, p0 + 0.09, z);
    }
    const odd = [FRONT, BACK].map((z) => new Run(V(cx + RW, wy, z)).fall(V(cx + RW + 0.42, wy - 0.24, z), { bounce: 0.03 }).roll(V(cx + 3.2, wy - 0.6, z)).fall(V(cup.x + (z > 1.5 ? 0.12 : -0.2), cup.y + 0.28, cup.z + (z > 1.5 ? 0.3 : -0.3)), { bounce: 0.1 }));

    // Station 2: the loop detector. Three laps around a turned column.
    const [tx, ty] = L.tower, tz = 1.85, HR = 1.22, h3 = hopper(tx, ty, tz, 0.8, 'green', 'red', 'yellow');
    const hy = ty - 2.35, drop = 5.4, a0 = Math.PI * 0.5, laps = 3;
    put('lac', turned([['bead', 0.5, 0.5, 0.62, 'red', 0.12], ['groove', 0.04, 0.6, 0.6, 'black'], ['ease', 0.7, 0.55, 0.36, 'yellow'], ['groove', 0.04, 0.37, 0.37, 'black'], ['line', 0.8, 0.36, 0.36, 'green'], ['groove', 0.04, 0.38, 0.38, 'black'], ['bead', 0.5, 0.36, 0.36, 'red', 0.14], ['groove', 0.04, 0.38, 0.38, 'black'], ['line', 0.9, 0.36, 0.36, 'blue'], ['groove', 0.04, 0.38, 0.38, 'black'], ['bead', 0.5, 0.36, 0.36, 'yellow', 0.14], ['groove', 0.04, 0.38, 0.38, 'black'], ['line', 0.9, 0.36, 0.36, 'red'], ['groove', 0.04, 0.38, 0.38, 'black'], ['bead', 0.45, 0.36, 0.3, 'green', 0.12]], { sides: 48 }), tx, hy - drop - 0.7, tz);
    const coil = []; for (let i = 0; i <= 190; i++) { const f = i / 190, a = a0 + f * laps * Math.PI * 2, tang = V(-Math.sin(a) * HR * laps * 2 * Math.PI, -drop, Math.cos(a) * HR * laps * 2 * Math.PI).normalize(), rad = V(Math.cos(a), 0, Math.sin(a)); coil.push({ p: V(tx + rad.x * HR, hy - drop * f - R, tz + rad.z * HR), n: V().crossVectors(rad, tang).normalize().multiplyScalar(V().crossVectors(rad, tang).y < 0 ? -1 : 1), b: rad }); }
    bin.wood.push(sweep(coil, trough(0.26, 0.13)));
    for (const f of [0.08, 0.41, 0.74]) peg(tx, hy - drop * f - 0.75, 0.95, 'yellow', 'blue');
    const endA = a0 + laps * Math.PI * 2, last = ramp([tx + 0.55, hy - drop - 0.75], L.last, 2.35, 'blue', 'yellow');
    const lap = new Run(V(tx, h3.y + 0.4, tz)).fall(V(tx + Math.cos(a0) * HR, hy, tz + Math.sin(a0) * HR), { bounce: 0.05 }).helix(V(tx, 0, tz), HR, a0, laps, drop).fall(last.start.clone().setX(tx + 0.9).setY(last.start.y - 0.02)).roll(last.end).fall(V(L.board[0], L.board[1] - 0.5, 1.6), { bounce: 0 });
    // Three counting beads on a brass rod
    const rodX = tx + 2.05, beads = [];
    put('brass', turned([['line', 4.6, 0.045, 0.045, 'ivory']], { sides: 12 }), rodX, hy - drop + 0.3, 1.5);
    peg(rodX, hy - drop + 0.35, 1.25, 'red', 'yellow'); peg(rodX, hy - drop + 4.85, 1.25, 'red', 'yellow');
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(turned([['bead', 0.52, 0.16, 0.16, ['red', 'yellow', 'green'][i], 0.22]], { sides: 32 }).translate(0, -0.26, 0), lacquer); m.castShadow = m.receiveShadow = true; m.position.set(rodX, 0, 1.5); group.add(m); beads.push(m); }
    // Station 3: search by meaning. Pegs steer each marble to the bin that matches its paint.
    const [bx, by] = L.board, bz = 1.56, B = 1.12, DY = 1.0, BIN = ['red', 'orange', 'yellow', 'green', 'blue'], h4 = hopper(bx, by, bz, 0.8, 'yellow', 'blue', 'green');
    const bt = h4.y - 0.25, bh = 6.3, bb = bt - bh, pegY = (k) => bt - 0.95 - k * DY, paintAll = (g, c) => { const k = new THREE.Color(LAC[c]), n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).map((_, i) => [k.r, k.g, k.b][i % 3]), 3)); return g; };
    const box = (kind, w, h, d, x, y, z, c, rad = 0.05, turn = 0) => { const g = new RoundedBoxGeometry(w, h, d, 3, rad); const uv = g.attributes.uv, q = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, q.getY(i) * 0.16, q.getX(i) * 0.16 + q.getZ(i) * 0.3); put(kind, paintAll(g, c), x, y, z, 0, turn); };
    for (let i = 0; i < 5; i++) box('wood', 1.19, bh, 0.14, bx + (i - 2) * 1.2, bt - bh / 2, bz - R - 0.09, 'ivory', 0.04);
    for (const q of [-1, 1]) { put('lac', turned([['bead', 0.3, 0.2, 0.2, 'yellow', 0.08], ['line', 1.5, 0.17, 0.17, 'red'], ['groove', 0.04, 0.18, 0.18, 'black'], ['line', bh - 3.4, 0.17, 0.17, 'blue'], ['groove', 0.04, 0.18, 0.18, 'black'], ['line', 1.5, 0.17, 0.17, 'red'], ['bead', 0.44, 0.17, 0.02, 'yellow', 0.16]], { sides: 32 }), bx + q * 3.04, bb - 0.08, bz + 0.02); }
    for (let k = 0; k < 4; k++) for (let j = -3; j <= 3; j++) { const x = (j + (k % 2) / 2) * B; if (Math.abs(x) > 2.6) continue; put('lac', turned([['line', 0.5, 0.07, 0.07, 'ivory'], ['bead', 0.13, 0.07, 0.03, PAINT[(j + k * 2 + 9) % 5], 0.06], ['line', 0, 0.03, 0, PAINT[(j + k * 2 + 9) % 5]]], { sides: 16 }), bx + x, pegY(k), bz - R - 0.03, Math.PI / 2); }
    for (let i = 0; i < 5; i++) box('lac', B - 0.1, 0.26, 0.62, bx + (i - 2) * B, bb + 0.2, bz + 0.02, BIN[i], 0.07);
    for (let i = 1; i < 5; i++) box('wood', 0.08, 1.55, 0.56, bx + (i - 2.5) * B, bb + 0.95, bz, 'ivory', 0.03);
    const seat = (b, n) => V(bx + (b - 2) * B + [-0.245, 0.245, 0, -0.245][n], bb + 0.33 + R + [0, 0, 0.415, 0.83][n], bz);
    const drops = BIN.flatMap((_, b) => [0, 1].map((v) => { const way = Array.from({ length: 4 }, (_, i) => ((i * 3 + v * 2 + b) % 4 < b ? 1 : -1)); let x = bx; const run = new Run(V(bx, h4.y + 0.3, bz)).fall(V(x, pegY(0) + R + 0.09, bz), { bounce: 0 }); way.forEach((d, k) => { x += (d * B) / 2; if (k < 3) run.arc(V(x, pegY(k + 1) + R + 0.09, bz)); }); return run.arc(seat(b, 3), 1.2).fall(seat(b, 3), { bounce: 0.08 }); }));

    for (const [k, m] of [['wood', wood], ['lac', lacquer], ['brass', brass]]) if (bin[k].length) { const mesh = new THREE.Mesh(mergeGeometries(bin[k].map((g) => (g.index ? g.toNonIndexed() : g))), m); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); }

    // Marbles --------------------------------------------------------------
    const inside = (s) => (y) => { const t = clamp((y + 1.61 * s) / (1.55 * s)); return y < -1.61 * s ? 0.29 : 0.31 + (1.34 * s - 0.31) * (t * t * (3 - 2 * t)); };
    const still = [];
    hs.forEach((h, k) => pile(k ? 24 : 20, R, inside(h.s), rnd, -1.5 * h.s).forEach((p) => still.push([V(h.x + p.x, h.rim + p.y, h.z + p.z), k])));
    pile(21, R, inside(0.8), rnd, -1.2).forEach((p) => still.push([V(tx + p.x, ty + p.y, tz + p.z), 2]));
    pile(6, R, () => 0.72, rnd, 0).forEach((p) => still.push([V(cup.x + p.x, cup.y + 0.02 + p.y, cup.z + p.z), 3]));
    pile(21, R, inside(0.8), rnd, -1.2).forEach((p) => still.push([V(bx + p.x, by + p.y, bz + p.z), 1]));
    BIN.forEach((c, b) => { for (let n = 0; n < 3; n++) still.push([seat(b, n), 4, c]); });
    const cap = still.length + 90, paint = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3), band = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
    const ball = new THREE.SphereGeometry(R, 28, 20); ball.setAttribute('aPaint', paint); ball.setAttribute('aBand', band);
    const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aPaint,aBand;varying vec3 vPaint,vBand,vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint=aPaint;vBand=aBand;vObj=position/' + R.toFixed(2) + ';');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPaint,vBand,vObj;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat e=fwidth(vObj.y)+.012;float b=1.-smoothstep(.27-e,.27+e,abs(vObj.y));float k=smoothstep(.30-e,.30+e,abs(vObj.y))*(1.-smoothstep(.36-e,.36+e,abs(vObj.y)));diffuseColor.rgb=mix(mix(vPaint,vBand,b),vec3(.02),k*.85);');
    };
    throughLeaves(mat, leaf, SUN, 'marble');
    const marbles = new THREE.InstancedMesh(ball, mat, cap); marbles.castShadow = marbles.receiveShadow = true; marbles.frustumCulled = false; group.add(marbles);
    const spin = Array.from({ length: cap }, () => new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() * 6, rnd() * 6, rnd() * 6))), was = Array.from({ length: cap }, () => V(1e9, 0, 0));
    const tone = (c) => new THREE.Color(LAC[c]);
    const dress = (i, p, b) => { const a = tone(p), z = tone(b); paint.setXYZ(i, a.r, a.g, a.b); band.setXYZ(i, z.r, z.g, z.b); };
    still.forEach((q, i) => dress(i, q[2] || PAINT[Math.floor(rnd() * 5)], rnd() < 0.75 ? 'ivory' : 'black'));
    scene.add(group);

    const m4 = new THREE.Matrix4(), one = V(1, 1, 1), pos = V(), ax = V(), dq = new THREE.Quaternion(), worn = new Int32Array(cap).fill(-999);
    const place = (i, p, size = 1) => {
      const d = was[i].distanceTo(p);
      if (d > 1e-5 && d < 1) { ax.set(-(p.y - was[i].y) * 0 + (p.z - was[i].z), 0, -(p.x - was[i].x)); if (ax.lengthSq() > 1e-9) spin[i].premultiply(dq.setFromAxisAngle(ax.normalize(), d / R)); }
      was[i].copy(p); m4.compose(p, spin[i], one.setScalar(size)); marbles.setMatrixAt(i, m4);
    };
    const dwell = 0.42, phase = tIn % BEAT;                      // the wheel turns during the first part of each beat, then waits for the next pair
    const turnAt = (t) => { const u = (t - phase) / BEAT - 0.35, k = Math.floor(u), f = clamp((u - k) / dwell); return k + f * f * (3 - 2 * f); };
    const span = 4 * BEAT, tail = Math.max(...outRun.map((r) => r.t)), life = tIn + span + tail + 0.4, slots = Math.ceil(life / BEAT) + 1;
    const LAPS = BEAT * 5, lapSlots = Math.ceil(lap.t / LAPS) + 1;

    return {
      group, height: L.height,
      dispose() { scene.remove(group); group.traverse((o) => o.geometry?.dispose()); mat.dispose(); },
      tick(t) {
        wheel.rotation.z = -turnAt(t) * (Math.PI / 4);
        still.forEach(([p, k], i) => { pos.copy(p); if (k < 2) { const u = (t % BEAT) / BEAT; pos.y -= 0.035 * Math.exp(-7 * u) * Math.abs(Math.sin(u * 24 + i)); } place(i, pos); });
        let i = still.length; const now = Math.floor(t / BEAT);
        for (let s = 0; s < slots; s++) {
          const k = now - s, age = t - k * BEAT, fake = ((k % 3) + 3) % 3 === 1, c = PAINT[((k * 2) % 5 + 5) % 5];
          for (let side = 0; side < 2; side++) {
            const id = still.length + ((((k % slots) + slots) % slots) * 2 + side); i = Math.max(i, id + 1);
            if (worn[id] !== k) { worn[id] = k; dress(id, c, side && fake ? 'black' : 'ivory'); paint.needsUpdate = band.needsUpdate = true; was[id].x = 1e9; }
            if (age < runs[side].marks.in) runs[side].sample(age, pos);
            else {
              const turned8 = turnAt(t) - turnAt(k * BEAT + tIn), leave = fake ? 2 : 4;
              if (turned8 < leave - 0.02) { const a = Math.PI / 2 - turned8 * (Math.PI / 4); pos.set(cx + Math.cos(a) * RW, wy + Math.sin(a) * RW, side ? BACK : FRONT); }
              else { const t0 = k * BEAT + tIn + (leave - 1 + 0.35 + dwell) * BEAT; (fake ? odd : outRun)[side].sample(t - t0, pos); if (t - t0 > (fake ? odd : outRun)[side].t) pos.set(0, 60, -9); }
            }
            place(id, pos);
          }
        }
        const base = still.length + slots * 2, n3 = Math.floor(t / LAPS);
        for (let s = 0; s < lapSlots; s++) { const k = n3 - s, id = base + (((k % lapSlots) + lapSlots) % lapSlots), age = t - k * LAPS; if (worn[id] !== k) { worn[id] = k; dress(id, PAINT[((k % 5) + 5) % 5], 'ivory'); paint.needsUpdate = band.needsUpdate = true; was[id].x = 1e9; } if (age <= lap.t) lap.sample(age, pos); else pos.set(0, 60, -9); place(id, pos); i = Math.max(i, id + 1); }
        const base4 = base + lapSlots, order = [2, 4, 1, 3, 0];
        for (let s = 0; s < 5; s++) { const k = now - s, j = ((k % 5) + 5) % 5, id = base4 + j, b = order[j], run = drops[b * 2 + (((k % 2) + 2) % 2)], age = t - k * BEAT; if (worn[id] !== k) { worn[id] = k; dress(id, BIN[b], 'ivory'); paint.needsUpdate = band.needsUpdate = true; was[id].x = 1e9; } run.sample(age, pos); place(id, pos, 1 - smooth(5 * BEAT - 0.3, 5 * BEAT - 0.02, age)); i = Math.max(i, id + 1); }
        // beads drop one per lap, then reset
        const age = t - n3 * LAPS; beads.forEach((b, j) => { const done = lap.laps[j] ?? 1e9, down = smooth(done, done + 0.22, age) * (1 - smooth(LAPS - 0.7, LAPS - 0.2, age)); b.position.y = lerp(hy - drop + 4.45 - j * 0.56, hy - drop + 0.88 + j * 0.56, down); });
        marbles.count = Math.min(cap, i); marbles.instanceMatrix.needsUpdate = true;
      }
    };
  }

  let W = 22, H = 14, unit = 64, wide = null;
  stage.onResize((w, h) => {
    const now = arrange(root, w, h), asWide = now.wide; ({ W, H, unit } = now);
    if (asWide !== wide) {
      wide = asWide; toy?.dispose();
      toy = build(wide ? { cx: 4.75, top: 0.2, out: [-4.9, -16.4], tower: [-6.55, -17.6], last: [4.5, -27.0], board: [5.5, -27.7], height: 38 }
        : { cx: 0, top: -6.3, out: [-3.2, -21.4], pipe: [-4.35, -22.3, -46.4], tower: [-2.9, -47.2], last: [0.3, -56.9], board: [1.2, -57.7], height: 81 });
      if (wide) shade([-17, 3, 17, -41], { fronds: [{ x: -12.5, y: 2.2, a: -0.3, len: 12, bend: -0.75 }, { x: 14.5, y: -5.5, a: 2.95, len: 9, bend: 0.8 }, { x: -13, y: -13, a: 0.05, len: 9, bend: -0.8 }, { x: 14, y: -17.5, a: 2.85, len: 10, bend: 0.8 }, { x: -13.5, y: -30.5, a: 0.35, len: 8, bend: -0.9 }], boughs: [{ x: 9, y: 0.5, size: 4.2 }, { x: -1, y: -9.5, size: 3.6, n: 34 }, { x: 1.5, y: -25.5, size: 4, n: 40 }, { x: -11, y: -21, size: 4 }, { x: 11.5, y: -31, size: 4.5 }] });
      else shade([-7, 3, 7, -84], { fronds: [{ x: -6.5, y: 1.6, a: -0.3, len: 8, bend: -0.8 }, { x: 7.5, y: -9, a: 2.9, len: 6.5, bend: 0.8 }, { x: 7.5, y: -27, a: 2.8, len: 7, bend: 0.8 }, { x: -7, y: -49, a: 0.1, len: 7, bend: -0.8 }, { x: 7.5, y: -66, a: 2.9, len: 7, bend: 0.8 }], boughs: [{ x: -3, y: -14, size: 3.4, n: 34 }, { x: 4, y: -40, size: 3.6, n: 36 }, { x: -4, y: -62, size: 3.4 }] });
    }
    const s = Math.max(W, H) * 1.22, c = sun.shadow.camera; c.left = c.bottom = -s / 2; c.right = c.top = s / 2; c.near = 8; c.far = 62; c.updateProjectionMatrix(); sun.shadow.radius = sunRadius(sun, 1.15);
  });
  root.querySelectorAll('[data-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); scrollTo({ top: $('.' + a.dataset.go).offsetTop - 90, behavior: calm.matches ? 'auto' : 'smooth' }); }));

  const frame = (dt, time) => {
    const cy = -scrollY / unit - H / 2, D = H / 2 / Math.tan((10 * Math.PI) / 180), ex = EYE[0] + stage.pointer.x * 2.4, ey = EYE[1] + stage.pointer.y * 1.8, n = camera.near / D;
    // A shifted lens: the wall stays square to the screen while we look at the toy from above and to the left.
    camera.position.set(ex, cy + ey, D); camera.projectionMatrix.makePerspective((-W / 2 - ex) * n, (W / 2 - ex) * n, (H / 2 - ey) * n, (-H / 2 - ey) * n, camera.near, 80); camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld();
    sun.target.position.set(0.8, cy + 0.6, 1); sun.position.copy(sun.target.position).addScaledVector(SUN, 34);
    leaf.uWind.value = calm.matches ? 0 : time;
    toy.tick(calm.matches ? 24.2 : time + 24);
    renderer.render(scene, camera);
  };
  camera.updateProjectionMatrix = () => {};                       // the shifted matrix above is the only one
  document.fonts?.ready.then(() => { if (stage.live) arrange(root, stage.w, stage.h); });
  stage.start(frame, { warm: () => [[scene, camera]] });
  return () => { toy.dispose(); env.dispose(); grain.dispose(); wash.map.dispose(); wash.bump.dispose(); stage.dispose(scene); root.className = ''; root.removeAttribute('style'); root.replaceChildren(); };
}
