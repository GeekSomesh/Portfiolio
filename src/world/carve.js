// The carved walls. Signs are drawn as paths on one large sheet, then the graphics card turns the sheet into sunk relief.
// Sheet units are "piece units": the letters are 8.4 of them high.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import SIGNS from './signs.json';
import { CAP, RING, by, edge } from './plan.js';
import { seeded } from './math.js';

export const SHEET = [21, 18.8];
export const pages = { strip: [0, 0, 2.9], S: [0.15, 7.95], O: [7.0, 7.95], V: [13.2, 7.8], frieze: [0, 16.85] };

// Real formulas. "Words spoken by Thoth: I give you all life, all stability, all dominion, all health."
const THOTH = [['13193', '13303'], ['131CB'], ['13216'], ['1315D'], ['133D9'], ['13216'], ['13216', '133A1'], ['132F9', '1339F'], ['132BD', '1339F'], ['13300', '1339F'], ['132F4', '13216'], ['130C0', '1339F']];
// "King of Upper and Lower Egypt, lord of the two lands ... given life, stability, dominion, like Ra, forever."
const KING = [['131D3', '133CF'], ['131A4', '133CF'], ['1339F'], ['131FF'], ['131FF'], ['132B9', '13124'], ['133D9', '132F9'], ['132BD', '13300'], ['133C7', '131CB'], ['131F3'], ['13193', '133CF'], ['131FE']];
export const NAME = [['132F4', '1336F'], ['13153'], ['131CB'], ['13219']];   // s-o-m-e-sh, spelled by sound as the Ptolemies' names were
const HUE = { blue: 40, red: 105, green: 170, gold: 235 }, hues = Object.values(HUE);

const cache = new Map();
export const path = (code) => { let p = cache.get(code); if (!p) { const s = SIGNS[code]; p = { ...s, mass: new Path2D(s.mass), line: new Path2D(s.line) }; cache.set(code, p); } return p; };

function sheet(R) {
  const c = document.createElement('canvas'); c.width = Math.round(SHEET[0] * R); c.height = Math.round(SHEET[1] * R);
  const g = c.getContext('2d', { willReadFrequently: false }), rnd = seeded(29); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.setTransform(R, 0, 0, -R, 0, SHEET[1] * R);                              // y up, in sheet units
  const LINE = 'rgb(0,255,0)', cut = (w) => { g.lineWidth = w; g.strokeStyle = LINE; g.globalCompositeOperation = 'lighter'; }, plain = () => { g.globalCompositeOperation = 'source-over'; };
  const sign = (code, x, top, s, hue = hues[Math.floor(rnd() * 4)]) => { const p = path(code); g.save(); g.translate(x, top); g.scale(s, -s); g.fillStyle = `rgb(255,0,${hue})`; g.fill(p.mass); g.globalCompositeOperation = 'lighter'; g.fillStyle = LINE; g.fill(p.line); g.restore(); };
  const big = (code, cx, foot, h, hue) => { const p = path(code), s = h / p.h; sign(code, cx - (p.w * s) / 2, foot + h, s, hue); return p.w * s; };
  const line = (x0, y0, x1, y1, w = 0.03) => { cut(w); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); plain(); };
  const disc = (x, y, r, hue = HUE.red) => { g.fillStyle = `rgb(255,0,${hue})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); cut(0.025); g.beginPath(); g.arc(x, y, r - 0.012, 0, 7); g.stroke(); plain(); };
  const size = (row, w) => { let s = (w * 1.12) / 1000, W = row.reduce((a, k) => a + path(k).w * s, 0) + (row.length - 1) * 0.05 * w; if (W > w * 0.88) { s *= (w * 0.88) / W; W = w * 0.88; } return { s, W, h: Math.max(...row.map((k) => path(k).h)) * s }; };
  const set = (row, cx, top, w) => { const { s, W, h } = size(row, w); let x = cx - W / 2; for (const k of row) { const p = path(k); sign(k, x, top - (h - p.h * s) / 2, s); x += p.w * s + 0.05 * w; } return h; };
  const column = (cx, top, bottom, w, text, from = 0) => {
    const rows = []; let y = top, i = from; for (;; i++) { const row = text[i % text.length], h = size(row, w).h; if (y - h < bottom) break; rows.push(row); y -= h + w * 0.13; }
    const spare = rows.length > 1 ? Math.min(w * 0.2, (y + w * 0.13 - bottom) / (rows.length - 1)) : 0; y = top; for (const row of rows) y -= set(row, cx, y, w) + w * 0.13 + spare;
  };
  const cartouche = (cx, top, w, h) => { const r = w / 2; cut(0.045); g.beginPath(); g.roundRect(cx - r, top - h, w, h, r * 0.96); g.stroke(); g.beginPath(); g.roundRect(cx - r + 0.075, top - h + 0.075, w - 0.15, h - 0.15, r * 0.85); g.lineWidth = 0.02; g.stroke(); g.beginPath(); g.moveTo(cx - r - 0.02, top - h - 0.05); g.lineTo(cx + r + 0.02, top - h - 0.05); g.lineWidth = 0.05; g.stroke(); plain(); let inner = w * 0.8; const tall = () => NAME.reduce((a, q) => a + size(q, inner).h + inner * 0.1, -inner * 0.1); inner *= Math.min(1, (h - w * 0.34) / tall()); let y = top - (h - tall()) / 2; for (const q of NAME) y -= set(q, cx, y, inner) + inner * 0.1; };

  // Seven strips for the tower walls
  const W = pages.strip[2], T = 7.05, B = 2.45, m = 0.18;
  for (let i = 0; i < 7; i++) {
    const x = i * W, c = x + W / 2, l = x + m, r = x + W - m, w3 = (r - l) / 3, w2 = (r - l) / 2, cols = (n, top, bottom, texts) => { const w = (r - l) / n; for (let k = 0; k < n; k++) { column(l + w * (k + 0.5), top - 0.12, bottom + 0.08, w * 0.9, texts[k % texts.length], k * 3 + i); if (k) line(l + w * k, bottom, l + w * k, top); } };
    line(l, B, l, T); line(r, B, r, T); line(l, T, r, T, 0.045); line(l, B, r, B, 0.045); line(l, B - 0.1, r, B - 0.1); line(x + 0.05, 0.5, x + W - 0.05, 0.5); line(x + 0.05, 0.42, x + W - 0.05, 0.42);
    if (i === 0) { const w = big('13143', c, 4.95, 1.6, HUE.blue); disc(c - w * 0.22, 6.75, 0.2); line(l, 4.8, r, 4.8); cols(3, 4.8, B, [THOTH, KING]); }
    if (i === 1) cols(3, T, B, [KING, THOTH]);
    if (i === 2) { for (const s of [-1, 1]) { disc(c + s * 0.62, 6.78, 0.15, HUE.gold); cartouche(c + s * 0.62, 6.55, 0.82, 1.95); } line(l, 4.4, r, 4.4); big('1305F', c, 2.55, 1.7, HUE.green); }
    if (i === 3) { big('13062', c, 4.75, 2.05, HUE.blue); line(l, 4.62, r, 4.62); cols(3, 4.62, B, [THOTH, KING]); }
    if (i === 4) cols(4, T, B, [THOTH, KING]);
    if (i === 5) { big('13066', c - 0.1, 4.85, 2.0, HUE.red); line(l, 4.7, r, 4.7); cartouche(l + w3 * 0.5 + 0.02, 4.5, 0.72, 1.8); line(l + w3, B, l + w3, 4.7); for (let k = 1; k < 3; k++) { column(l + w3 * (k + 0.5), 4.58, B + 0.06, w3 * 0.9, k === 1 ? KING : THOTH, k * 4); if (k > 1) line(l + w3 * k, B, l + w3 * k, 4.7); } }
    if (i === 6) { big('131A3', c, 5.2, 1.45, HUE.blue); disc(c, 6.8, 0.18); line(l, 5.05, r, 5.05); big('13080', c, 4.08, 0.8, HUE.green); line(l, 3.95, r, 3.95); cols(4, 3.95, B, [KING, THOTH]); }
  }
  // The two S walls and the wedge of the M: columns that run wherever the outline leaves room
  const fill = (poly, [ox, oy], pitch, y0 = -1) => {
    const X = poly.map((p) => p.x), Y = poly.map((p) => p.y), x0 = Math.min(...X), x1 = Math.max(...X), y1 = Math.max(...Y); g.save(); g.translate(ox, oy);
    const shape = new Path2D(); poly.forEach((p, i) => (i ? shape.lineTo(p.x, p.y) : shape.moveTo(p.x, p.y))); shape.closePath(); g.save(); g.clip(shape); g.lineJoin = 'round'; g.strokeStyle = LINE; g.lineWidth = 0.66; g.stroke(shape); g.strokeStyle = '#000'; g.lineWidth = 0.58; g.stroke(shape); g.strokeStyle = LINE; g.lineWidth = 0.36; g.stroke(shape); g.strokeStyle = '#000'; g.lineWidth = 0.30; g.stroke(shape); g.restore();
    const room = 0.42, inn = (x, y, e = room) => edge(poly, x, y) > e; let n = 0;
    for (let x = x0 + room + pitch * 0.5; x < x1 - room * 0.6; x += pitch) {
      const text = n % 2 ? KING : THOTH; let k = n * 5, y = y1 - room;
      while (y > y0) { const row = text[k % text.length], q = size(row, pitch * 0.9), a = pitch * 0.42; if (y - q.h > y0 && [[-a, 0], [a, 0], [-a, -q.h], [a, -q.h], [-a, -q.h / 2], [a, -q.h / 2]].every(([dx, dy]) => inn(x + dx, y + dy))) { set(row, x, y, pitch * 0.9); y -= q.h + pitch * 0.12; k++; } else y -= 0.06; }
      for (let v = y0 > 0 ? y0 : 0; v < y1; v += 0.05) if (inn(x + pitch / 2, v, room - 0.06) && inn(x + pitch / 2, v + 0.05, room - 0.06)) line(x + pitch / 2, v, x + pitch / 2, v + 0.052, 0.022);
      n++;
    }
    g.restore();
  };
  fill(by.soren.poly, pages.S, 0.62, 1.9); fill(by.brain.poly, pages.V, 0.6, 1.9);
  // The ring as a star clock: thirty-six decans, a god and a star for every ten days of the year
  { const [ox, oy] = pages.O, cx = ox + RING.c * CAP, cy = oy + 0.5 * CAP, r0 = RING.in * CAP, r1 = RING.out * CAP, circle = (r, w) => { cut(w); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); plain(); };
    for (const [r, w] of [[r0 + 0.14, 0.035], [r0 + 0.42, 0.035], [r1 - 0.42, 0.035], [r1 - 0.14, 0.035], [r1 - 0.95, 0.02]]) circle(r, w);
    const rope = (a, b, n) => { cut(0.03); for (let i = 0; i < n; i++) { const t = (i / n) * 6.2832; g.beginPath(); g.moveTo(cx + a * Math.cos(t), cy + a * Math.sin(t)); g.quadraticCurveTo(cx + (a + b) / 2 * Math.cos(t + 0.35 * 6.28 / n * 2), cy + (a + b) / 2 * Math.sin(t + 0.35 * 6.28 / n * 2), cx + b * Math.cos(t + 6.2832 / n), cy + b * Math.sin(t + 6.2832 / n)); g.stroke(); } plain(); }; rope(r0 + 0.14, r0 + 0.42, 108); rope(r1 - 0.42, r1 - 0.14, 180);
    const gods = ['1305F', '13062', '13143', '13065', '13069', '13197', '13066', '13150', '130ED', '13068', '131A3', '1315E'];
    for (let i = 0; i < 36; i++) { const a = (i / 36) * 6.2832; g.save(); g.translate(cx, cy); g.rotate(a - Math.PI / 2 + Math.PI / 36); const k = gods[(i * 5) % 12], p = path(k), h = Math.min(0.62, 0.44 / (p.w / p.h)); big(k, 0, r0 + 0.5, h, hues[i % 4]); big('131FC', 0, r1 - 0.86, 0.34, HUE.gold); line(-Math.sin(Math.PI / 36) * 3, r0 + 0.42, -Math.sin(Math.PI / 36) * 3.9, r1 - 0.42, 0.018); g.restore(); } }
  // Life, stability and dominion on a basket: "all life, all stability, all dominion", for the beams
  { const [ox, oy] = pages.frieze; for (let x = 0; x < SHEET[0]; x += 1.05) { const y = oy + 0.13; big('1339F', x + 0.52, y, 0.15, HUE.green); big('13300', x + 0.17, y + 0.18, 0.56, HUE.gold); big('132F9', x + 0.39, y + 0.18, 0.56, HUE.red); big('132BD', x + 0.65, y + 0.18, 0.56, HUE.blue); big('13300', x + 0.87, y + 0.18, 0.56, HUE.gold); } line(0, oy + 0.06, SHEET[0], oy + 0.06); line(0, oy + 0.94, SHEET[0], oy + 0.94); }
  return c;
}

export function carvings(R) {
  const canvas = sheet(R), src = new THREE.CanvasTexture(canvas); src.colorSpace = THREE.NoColorSpace; src.generateMipmaps = false; src.minFilter = src.magFilter = THREE.LinearFilter;
  const target = new THREE.WebGLRenderTarget(canvas.width, canvas.height, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 8 });
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: src }, px: { value: new THREE.Vector2(1 / canvas.width, 1 / canvas.height) } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: /* glsl */`
    varying vec2 vUv; uniform sampler2D t; uniform vec2 px;
    // Three heights: a crisp wall round each sign, a soft swell inside it, and the incised detail
    void main(){
      vec3 c = texture2D(t, vUv).rgb; vec2 gs = vec2(0.), gl = vec2(0.), gw = vec2(0.); float ms = c.r, ml = 0., wide = 0.; const float R = ${R.toFixed(1)};
      for (int i = 0; i < 16; i++) { float a = float(i) * .7853982 + (i > 7 ? .39 : 0.), r = i > 7 ? 2.3 : 1.15; vec2 o = vec2(cos(a), sin(a)) * r; vec3 s = texture2D(t, vUv + o * px).rgb; gs += o * s.r; gl += o * s.g; ms += s.r; ml += s.g; }
      for (int i = 0; i < 24; i++) { float r = sqrt((float(i) + .5) / 24.) * .085 * R, a = float(i) * 2.39996; vec2 o = vec2(cos(a), sin(a)) * r; float s = texture2D(t, vUv + o * px).r; gw += o * s; wide += s; }
      gs /= 16. * 1.65; gl /= 16. * 1.65; wide /= 24.; gw /= 24. * .5 * .085 * R * .085 * R;                    // slopes per pixel
      vec2 slope = (gs * -.052 + gl * -.026 + gw * .060 * c.r) * R;
      gl_FragColor = vec4(clamp(slope * .25 + .5, 0., 1.), clamp(ms / 17. * .75 + ml / 16. * .5, 0., 1.), c.r > .5 ? c.b : 0.); }` }));
  return { target, texture: target.texture, canvas, mesh: quad._mesh, draw(r) { r.setRenderTarget(target); quad.render(r); r.setRenderTarget(null); src.dispose(); canvas.width = canvas.height = 0; }, dispose() { target.dispose(); quad.material.dispose(); quad.dispose(); } };
}
export { sheet };
