// The painting on the coffin: a dark green ground, gold bands of writing, gods facing a central line of text.
// Drawn from scratch after the coffin in Somesh's pictures. The sheet is wrapped round the figure: s runs from the middle of the
// back (0) over one side (0.25), the front (0.5) and the other side (0.75) to the back again; t is the height.
import * as THREE from 'three';
import { path } from './carve.js';
import { AT, uv } from './ink.js';
import { BODY, WIG, row } from './mummy.js';
import { seeded } from './math.js';

const W = 1536, H = 2048, BODY_T = 0.84, U = 1796;                          // U pixels to one height of the coffin; above BODY_T comes the wig
const C = { ground: '#17413d', deep: '#0f2c2c', back: '#173e4a', gold: '#cf9a45', pale: '#e3c184', cream: '#ecd9ae', white: '#f0e6cd', red: '#96371d', rust: '#6f2614', green: '#4d8a5c', mint: '#8fb98a', ink: '#120d0a', skin: '#9a4a2a', blue: '#2b5f78' };
// How far round the coffin one unit of the sheet reaches at height y, so that figures keep their proportions on the narrow legs
const round = (P, y) => { const [, a, f, b] = row(P, y), h = (f - b) / 2; return 2 * (a * 0.76 * 1.02 + h * 0.76 * 1.02) * 1.02; };

// Real signs. GIVE reads roughly "the king, the good god, given life, stability and dominion, like Ra, for ever"; SAY reads "words spoken by Thoth: all life, all dominion, all health".
const GIVE = [['131D3', '133CF'], ['132B9', '13124'], ['133D9', '132F9'], ['132BD', '13300'], ['133C7', '131CB'], ['131F3'], ['13193', '133CF'], ['1339F'], ['131FF']];
const SAY = [['13193', '13303'], ['131CB'], ['13216'], ['1315D'], ['133D9'], ['13216', '133A1'], ['132F9', '1339F'], ['132BD', '1339F'], ['13300', '1339F'], ['130C0', '1339F']];

export function painting() {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), rnd = seeded(41);
  const sign = (code, x, y, h, col, fat = 0) => { const p = path(code), s = h / p.h; g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.fill(p.line, 'evenodd'); if (fat) { g.strokeStyle = col; g.lineWidth = fat / s; g.lineJoin = 'round'; g.stroke(p.line); } g.restore(); return p.w * s; };
  // Works in coffin units round the point (s, y): x to the right along the surface, y up, both true to size there
  const at = (s, y, fn, P = BODY) => { const k = W / (2 * round(P, y)); g.save(); g.translate(s * W, H - y * U); g.scale(k, -U); fn(k); g.restore(); };
  const poly = (pts, fill, line, w = 0.0011) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); } };
  const blob = (x, y, a, b, fill, line, r = 0, w = 0.0011) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.strokeStyle = line; g.lineWidth = w; g.stroke(); } };
  const seg = (pts, col, w) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
  const bend = (pts, col, w) => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], e = i === pts.length - 2 ? b : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.quadraticCurveTo(...a, ...e); } g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); };
  // Signs in rows down a column (px), or along a band
  const size = (r, w) => { const gap = w * 0.08, t = r.reduce((a, k) => a + path(k).w, 0), m = Math.max(...r.map((k) => path(k).h)), s = Math.min((w * 0.86 - gap * (r.length - 1)) / t, (w * 0.98) / m); return { s, gap, h: m * s, w: t * s + gap * (r.length - 1) }; };
  const place = (r, cx, top, q, col, fat) => { let x = cx - q.w / 2; for (const k of r) { const h = path(k).h * q.s; x += sign(k, x, top + (q.h - h) / 2, h, col, fat) + q.gap; } };
  const down = (cx, top, bottom, w, text, from = 0, col = C.ink) => { let y = top + w * 0.10, i = from; for (;; i++) { const r = text[i % text.length], q = size(r, w); if (y + q.h > bottom) break; place(r, cx, y, q, col, w * 0.028); y += q.h + w * 0.17; } };
  const along = (x0, x1, mid, h, text, from = 0, dir = 1) => { let x = dir > 0 ? x0 : x1, i = from; for (;; i++) { const r = text[i % text.length], q = size(r, h * 0.92), nx = x + dir * q.w; if (dir > 0 ? nx > x1 : nx < x0) break; place(r, x + (dir * q.w) / 2, mid - q.h / 2, q, C.ink, h * 0.030); x = nx + dir * h * 0.16; } };
  const X = (s) => s * W, Y = (y) => H - y * U, bar = (x0, x1, y0, y1, col) => { g.fillStyle = col; g.fillRect(x0, Y(y1), x1 - x0, Y(y0) - Y(y1)); };

  // A standing god, one unit high, looking to the right
  const god = (x, y, h, face, o = {}) => {
    const { flip = 1, skin = C.skin, kilt = C.white, vest = C.green, arms = 'staff', dress = false, hair = C.deep } = o; g.save(); g.translate(x, y); g.scale(h * flip, h); const L = C.ink, w = 0.013;
    if (arms === 'staff') { seg([[0.285, 0], [0.285, 0.86]], C.gold, 0.020); seg([[0.285, 0.86], [0.335, 0.885], [0.30, 0.925], [0.255, 0.90]], C.gold, 0.018); }
    if (dress) { poly([[-0.075, 0.045], [-0.085, 0.42], [-0.050, 0.62], [-0.080, 0.77], [0.080, 0.77], [0.052, 0.62], [0.080, 0.42], [0.070, 0.045]], kilt, L, w); poly([[-0.060, 0.045], [0.140, 0.0], [-0.060, 0.0]], skin, L, w); }
    else {
      poly([[-0.045, 0.44], [-0.150, 0.045], [-0.165, 0.0], [-0.030, 0.0], [-0.045, 0.028], [-0.100, 0.045], [0.030, 0.44]], skin, L, w); poly([[0.000, 0.44], [0.085, 0.20], [0.095, 0.045], [0.085, 0.0], [0.225, 0.0], [0.205, 0.028], [0.145, 0.045], [0.130, 0.24], [0.100, 0.44]], skin, L, w);
      seg([[-0.065, 0.55], [-0.115, 0.22]], C.red, 0.020); poly([[-0.062, 0.60], [-0.092, 0.33], [0.165, 0.30], [0.066, 0.60]], kilt, L, w); poly([[0.012, 0.60], [0.055, 0.315], [0.165, 0.30], [0.066, 0.60]], C.pale, L, w); }
    const arm = (P, q) => { seg(P, L, q + 0.022); seg(P, skin, q); };
    if (arms === 'staff') { arm([[-0.115, 0.765], [-0.150, 0.62], [-0.135, 0.485]], 0.044); blob(-0.133, 0.415, 0.022, 0.030, null, C.gold, 0, 0.014); seg([[-0.133, 0.385], [-0.133, 0.320]], C.gold, 0.015); seg([[-0.165, 0.375], [-0.100, 0.375]], C.gold, 0.015); }
    if (arms === 'praise') { arm([[-0.110, 0.765], [0.050, 0.660], [0.190, 0.800]], 0.042); }
    if (arms === 'offer') { arm([[-0.110, 0.765], [0.040, 0.640], [0.215, 0.665]], 0.042); }
    if (!dress) poly([[-0.130, 0.785], [-0.060, 0.60], [0.064, 0.60], [0.130, 0.785], [0.050, 0.825], [-0.050, 0.825]], vest, L, w); else poly([[-0.120, 0.785], [-0.070, 0.70], [0.070, 0.70], [0.120, 0.785], [0.050, 0.825], [-0.050, 0.825]], skin, L, w);
    if (arms === 'staff') arm([[0.115, 0.765], [0.180, 0.640], [0.285, 0.600]], 0.044); if (arms === 'praise') arm([[0.110, 0.765], [0.160, 0.660], [0.270, 0.815]], 0.042); if (arms === 'offer') { arm([[0.110, 0.765], [0.140, 0.630], [0.265, 0.665]], 0.042); blob(0.265, 0.700, 0.046, 0.030, C.gold, L, 0, w); }
    g.beginPath(); g.arc(0, 0.845, 0.115, Math.PI * 1.06, Math.PI * 1.94); g.strokeStyle = C.cream; g.lineWidth = 0.034; g.stroke(); g.beginPath(); g.arc(0, 0.845, 0.085, Math.PI * 1.04, Math.PI * 1.96); g.strokeStyle = C.red; g.lineWidth = 0.022; g.stroke();
    // Head in profile, over a long wig
    poly([[-0.060, 0.955], [-0.072, 0.90], [-0.088, 0.790], [-0.030, 0.775], [-0.014, 0.850], [0.030, 0.850], [0.034, 0.780], [0.058, 0.790], [0.046, 0.900], [0.030, 0.965]], hair, L, w);
    if (face === 'dog') { poly([[-0.052, 0.955], [-0.050, 1.090], [-0.022, 0.990], [0.000, 1.085], [0.022, 0.980], [0.060, 0.955], [0.150, 0.922], [0.148, 0.900], [0.060, 0.888], [0.015, 0.868], [-0.040, 0.890]], C.ink, L, w); blob(0.035, 0.945, 0.011, 0.008, C.pale); }
    else if (face === 'hawk') { poly([[-0.055, 0.945], [-0.030, 0.992], [0.018, 0.998], [0.052, 0.970], [0.080, 0.940], [0.074, 0.905], [0.058, 0.922], [0.036, 0.900], [0.022, 0.862], [-0.046, 0.885]], C.green, L, w); blob(0.020, 0.954, 0.013, 0.010, C.white, L, 0, 0.007); seg([[0.018, 0.940], [0.012, 0.905]], L, 0.010); poly([[-0.050, 0.985], [-0.062, 1.090], [-0.030, 1.100], [-0.004, 1.035], [0.046, 1.010], [0.048, 0.985]], C.red, L, w); poly([[-0.028, 1.010], [-0.022, 1.110], [0.004, 1.165], [0.026, 1.105], [0.032, 1.010]], C.white, L, w); }
    else if (face === 'ibis') { poly([[-0.045, 0.940], [-0.020, 0.985], [0.030, 0.982], [0.050, 0.955], [0.110, 0.925], [0.150, 0.862], [0.140, 0.858], [0.095, 0.905], [0.040, 0.915], [0.020, 0.862], [-0.040, 0.885]], C.ink, L, w); blob(0.020, 0.952, 0.010, 0.008, C.pale); g.beginPath(); g.arc(0.0, 1.045, 0.050, Math.PI * 1.08, Math.PI * 1.92); g.strokeStyle = C.gold; g.lineWidth = 0.018; g.stroke(); blob(0.0, 1.055, 0.036, 0.036, C.cream, L, 0, w); }
    else { poly([[-0.030, 0.965], [0.034, 0.968], [0.052, 0.945], [0.066, 0.918], [0.050, 0.908], [0.052, 0.884], [0.020, 0.862], [-0.012, 0.880]], skin, L, w); blob(0.034, 0.936, 0.012, 0.007, C.white, L, 0, 0.006); seg([[-0.062, 0.950], [0.044, 0.968]], C.red, 0.014); if (o.crown === 'disc') { blob(-0.004, 1.040, 0.048, 0.048, C.red, L, 0, w); } if (o.crown === 'throne') poly([[-0.030, 0.985], [-0.030, 1.095], [-0.004, 1.095], [-0.004, 1.040], [0.030, 1.040], [0.030, 0.985]], C.gold, L, w); }
    g.restore();
  };
  // Feathers of a wing reaching from the shoulder (0, 0) to the tip, three ranks deep
  const wing = (x, y, len, depth, tilt, flip, cols = [C.pale, C.green, C.red]) => {
    g.save(); g.translate(x, y); g.scale(flip, 1); g.rotate(tilt); const n = 13;
    for (let k = 2; k >= 0; k--) { const a = (k + 1) / 3; for (let i = n - 1; i >= 0; i--) { const t = i / (n - 1), x0 = len * (0.06 + 0.88 * t), d = depth * a * (0.62 + 0.38 * Math.sin(1.0 + t * 1.7)), lean = 0.10 + 0.55 * t, w = len / n; poly([[x0 - w * 0.6, 0], [x0 + w * 0.6, 0], [x0 + w * 0.55 + d * lean, -d * 0.86], [x0 + d * lean, -d], [x0 - w * 0.45 + d * lean, -d * 0.88]], k === 0 ? cols[2] : i % 2 ? cols[k - 1] : k === 2 ? C.cream : C.blue, C.ink, 0.0007); } }
    poly([[-0.004, 0.005], [len * 0.55, 0.008], [len * 1.01, 0.002], [len * 1.02, -0.004], [0, -0.006]], C.gold, C.ink, 0.0008); g.restore(); };
  // The lion bed with the wrapped body on it, and the god who tends it
  const bier = (y, k) => {
    g.save(); g.translate(0, y); g.scale(k, k); const L = C.ink, w = 0.0012;
    for (const [i, x] of [[0, -0.030], [1, -0.010], [2, 0.010], [3, 0.030]]) { poly([[x - 0.006, 0.002], [x - 0.0075, 0.016], [x - 0.004, 0.021], [x + 0.004, 0.021], [x + 0.0075, 0.016], [x + 0.006, 0.002]], C.cream, L, w); blob(x, 0.0245, 0.0045, 0.0045, [C.skin, C.green, C.ink, C.gold][i], L, 0, w); }
    god(0.004, 0.030, 0.080, 'dog', { arms: 'none', vest: C.green, kilt: C.white });
    for (const x of [-0.060, 0.054]) for (const d of [0, 0.010]) poly([[x + d, 0.042], [x + d - 0.0025, 0.012], [x + d - 0.004, 0.0], [x + d + 0.008, 0.0], [x + d + 0.0055, 0.008], [x + d + 0.007, 0.042]], C.gold, L, w);
    poly([[-0.074, 0.040], [-0.074, 0.050], [-0.020, 0.047], [0.050, 0.050], [0.074, 0.054], [0.074, 0.040]], C.gold, L, w); bend([[-0.072, 0.047], [-0.088, 0.052], [-0.086, 0.078], [-0.076, 0.082], [-0.077, 0.072]], C.gold, 0.0042);
    blob(0.078, 0.060, 0.0115, 0.0125, C.gold, L, 0, w); blob(0.080, 0.062, 0.0070, 0.0078, C.pale, L, 0, w); blob(0.082, 0.063, 0.0012, 0.0012, L);
    poly([[-0.060, 0.050], [-0.062, 0.068], [-0.054, 0.066], [-0.045, 0.060], [0.000, 0.066], [0.030, 0.067], [0.034, 0.064], [0.034, 0.051]], C.white, L, w); for (let i = 0; i < 7; i++) seg([[-0.040 + i * 0.011, 0.052], [-0.036 + i * 0.011, 0.0635]], C.red, 0.0017); poly([[0.032, 0.051], [0.032, 0.066], [0.048, 0.067], [0.054, 0.060], [0.050, 0.052]], C.gold, L, w); seg([[0.048, 0.063], [0.053, 0.071]], C.deep, 0.003);
    for (const P of [[[-0.005, 0.091], [-0.026, 0.084], [-0.032, 0.070]], [[0.013, 0.091], [0.027, 0.084], [0.033, 0.072]]]) { seg(P, L, 0.0068); seg(P, C.skin, 0.0046); } g.restore(); };
  const kneel = (x, y, h, flip, crown, dress = C.white) => { g.save(); g.translate(x, y); g.scale(h * flip, h); const L = C.ink, w = 0.020; poly([[-0.24, 0], [-0.26, 0.10], [-0.12, 0.30], [0.16, 0.32], [0.24, 0.20], [0.20, 0.04], [0.30, 0.0]], dress, L, w); poly([[-0.10, 0.28], [-0.12, 0.58], [0.12, 0.58], [0.12, 0.28]], dress, L, w); poly([[-0.16, 0.60], [-0.08, 0.50], [0.08, 0.50], [0.16, 0.60], [0.06, 0.65], [-0.06, 0.65]], C.skin, L, w); poly([[-0.10, 0.82], [-0.13, 0.55], [-0.04, 0.53], [0.03, 0.66], [0.09, 0.55], [0.09, 0.80], [0.04, 0.87], [-0.05, 0.87]], C.deep, L, w); poly([[-0.01, 0.84], [0.08, 0.83], [0.13, 0.74], [0.08, 0.66], [0.0, 0.68]], C.skin, L, w); blob(0.072, 0.775, 0.020, 0.012, C.white, L, 0, 0.010); if (crown === 'disc') blob(0, 0.98, 0.095, 0.095, C.red, L, 0, w); else poly([[-0.05, 0.88], [-0.05, 1.08], [0.0, 1.08], [0.0, 0.98], [0.07, 0.98], [0.07, 0.88]], C.gold, L, w); g.restore(); };

  // ---- the ground ----
  g.fillStyle = C.ground; g.fillRect(0, 0, W, H); { const q = g.createLinearGradient(0, 0, W, 0); for (const [t, k] of [[0, C.back], [0.24, C.deep], [0.36, C.ground], [0.64, C.ground], [0.76, C.deep], [1, C.back]]) q.addColorStop(t, k); g.fillStyle = q; g.fillRect(0, 0, W, H); }
  for (let i = 0; i < 900; i++) { g.globalAlpha = 0.05 + rnd() * 0.07; g.fillStyle = rnd() < 0.5 ? '#000' : '#5a9b86'; const r = 6 + rnd() * 40; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, r, r * (0.4 + rnd()), rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;

  // ---- bands of writing, all the way round ----
  const writ = (y0, y1, from) => { bar(0, W, y0 - 0.0042, y1 + 0.0042, C.ink); bar(0, W, y0 - 0.0028, y1 + 0.0028, C.red); bar(0, W, y0 - 0.0010, y1 + 0.0010, C.ink); bar(0, W, y0, y1, C.gold); const mid = Y((y0 + y1) / 2), h = (y1 - y0) * U; for (const s of [0, 0.5]) { const m = X(s), w = 0.176 * W; along(m + 0.040 * W, m + w, mid, h, s ? GIVE : SAY, from, 1); if (s) along(m - w, m - 0.040 * W, mid, h, GIVE, from, -1); else along(W - w, W - 0.040 * W, mid, h, SAY, from + 3, -1); } };
  const stripes = (y0, y1, cols) => { const d = (y1 - y0) / cols.length; cols.forEach((k, i) => bar(0, W, y0 + i * d, y0 + (i + 1) * d + 0.0004, k)); };
  writ(0.452, 0.484, 0); writ(0.279, 0.309, 4);
  // Petals and buds
  const buds = (y0, y1, n, cols) => { bar(0, W, y0, y1, C.deep); const p = W / n, h = (y1 - y0) * U; for (let i = 0; i < n; i++) { const x = (i + 0.5) * p; g.beginPath(); g.moveTo(x - p * 0.40, Y(y1)); g.quadraticCurveTo(x - p * 0.42, Y(y1) + h * 0.55, x, Y(y0) - 1); g.quadraticCurveTo(x + p * 0.42, Y(y1) + h * 0.55, x + p * 0.40, Y(y1)); g.closePath(); g.fillStyle = cols[i % cols.length]; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1.4; g.stroke(); } };
  stripes(0.2690, 0.2755, [C.ink, C.red, C.cream]); buds(0.2545, 0.2690, 92, [C.cream, C.green, C.red, C.green]); stripes(0.2505, 0.2545, [C.ink, C.gold]); buds(0.2360, 0.2505, 92, [C.green, C.cream, C.green, C.red]); stripes(0.2320, 0.2360, [C.cream, C.ink]);
  bar(0, W, 0.2150, 0.2320, C.gold); for (let i = 0; i < 128; i++) { g.fillStyle = [C.red, C.ground, C.cream, C.ground][i % 4]; g.fillRect((i + 0.12) * 12, Y(0.2292), 9, Y(0.2178) - Y(0.2292)); } stripes(0.2120, 0.2150, [C.ink, C.red]);
  stripes(0.1000, 0.1190, [C.ink, C.red, C.cream, C.ink, C.gold, C.ink, C.cream, C.red, C.ink]);
  // The foot box ends in a row of blocks
  bar(0, W, 0, 0.040, C.ink); for (let i = 0; i < 64; i++) { g.fillStyle = [C.red, C.cream, C.ground, C.cream][i % 4]; g.fillRect((i + 0.08) * 24, Y(0.036), 20, Y(0.008) - Y(0.036)); }

  // ---- front ----
  // Broad collar, falling in rows from the shoulders
  { const cy = 0.835, rows = [[0.058, C.deep], [0.064, C.gold], [0.075, C.red], [0.079, C.cream], [0.090, C.green], [0.094, C.cream], [0.106, C.blue], [0.110, C.gold], [0.122, C.red], [0.126, C.cream], [0.139, C.ground], [0.143, C.cream], [0.156, C.red], [0.160, C.gold], [0.174, C.green], [0.178, C.cream], [0.196, C.deep], [0.200, C.gold]]; 
    at(0.5, 0.70, (k) => { g.save(); g.beginPath(); g.rect(-0.215, -0.13, 0.43, 0.30); g.clip(); g.translate(0, cy - 0.70); g.scale(1.06, 1.12); for (let i = rows.length - 1; i >= 0; i--) { const [r, col] = rows[i]; blob(0, 0, r, r, col, C.ink, 0, 0.0009); } const beads = (r0, r1, n, cols) => { for (let i = 0; i < n; i++) { const a = Math.PI * (1.02 + 0.96 * ((i + 0.5) / n)), m = (r0 + r1) / 2, h = (r1 - r0) * 0.40; g.save(); g.translate(Math.cos(a) * m, Math.sin(a) * m); g.rotate(a + Math.PI / 2); blob(0, 0, ((Math.PI * m) / n) * 0.36, h, cols[i % cols.length], C.ink, 0, 0.0007); g.restore(); } };
      beads(0.079, 0.090, 34, [C.mint, C.cream]); beads(0.094, 0.106, 40, [C.cream, C.blue, C.red]); beads(0.110, 0.122, 46, [C.cream, C.gold]); beads(0.126, 0.139, 50, [C.green, C.red, C.cream]); beads(0.143, 0.156, 54, [C.cream, C.gold]); beads(0.160, 0.174, 58, [C.cream, C.red, C.mint]); beads(0.178, 0.196, 62, [C.green, C.gold, C.red, C.gold]); g.restore();
    }); }
  // The bed scene, with a mourner on either side
  at(0.5, 0.490, () => { bier(0, 1.0); god(-0.122, 0, 0.088, 'man', { arms: 'praise', dress: true, kilt: C.red, crown: 'throne' }); god(0.122, 0, 0.088, 'man', { flip: -1, arms: 'praise', dress: true, kilt: C.pale, crown: 'disc' }); });
  { at(0.5, 0.575, () => { poly([[-0.152, 0], [-0.152, 0.034], [-0.134, 0.034], [-0.134, 0]], C.gold, C.ink); poly([[0.152, 0], [0.152, 0.034], [0.134, 0.034], [0.134, 0]], C.gold, C.ink); }); const k = W / (2 * round(BODY, 0.575)); for (const s of [-1, 1]) down(X(0.5) + s * 0.143 * k, Y(0.608), Y(0.576), 0.016 * k, SAY, 2 + s); }
  // Two gods facing the middle: the jackal and the falcon
  at(0.5, 0.316, () => { god(-0.078, 0, 0.116, 'dog', { vest: C.green, kilt: C.white }); god(0.078, 0, 0.112, 'hawk', { flip: -1, vest: C.green, kilt: C.white }); });
  { const k = W / (2 * round(BODY, 0.42)); for (const [d, i] of [[-0.036, 0], [0.036, 5], [-0.108, 2], [0.108, 7]]) { const x = X(0.5) + d * k; g.fillStyle = C.gold; g.fillRect(x - 0.0075 * k, Y(0.446), 0.015 * k, 0.034 * U); g.strokeStyle = C.ink; g.lineWidth = 1.6; g.strokeRect(x - 0.0075 * k, Y(0.446), 0.015 * k, 0.034 * U); down(x, Y(0.445), Y(0.413), 0.013 * k, GIVE, i); } }
  // Two panels with offerings
  at(0.5, 0.1235, () => { for (const f of [-1, 1]) { poly([[f * 0.020, 0], [f * 0.020, 0.0865], [f * 0.088, 0.0865], [f * 0.088, 0]], C.ground, C.gold, 0.0030); poly([[f * 0.0225, 0.0025], [f * 0.0225, 0.084], [f * 0.0855, 0.084], [f * 0.0855, 0.0025]], null, C.ink, 0.0009); } god(-0.064, 0.003, 0.070, 'man', { arms: 'offer', dress: true, kilt: C.white, crown: 'disc' }); god(0.064, 0.003, 0.066, 'dog', { flip: -1, arms: 'offer', vest: C.red, kilt: C.white });
    for (const x of [-0.034, 0.034]) { poly([[x - 0.003, 0.003], [x - 0.002, 0.026], [x - 0.008, 0.029], [x + 0.008, 0.029], [x + 0.002, 0.026], [x + 0.003, 0.003]], C.gold, C.ink); blob(x, 0.0335, 0.0062, 0.0042, C.red, C.ink); blob(x, 0.041, 0.0045, 0.0045, C.cream, C.ink); blob(x, 0.049, 0.0035, 0.0048, C.green, C.ink); } });
  // Winged goddesses on the foot
  at(0.5, 0.046, () => { for (const f of [-1, 1]) { wing(f * 0.050, 0.030, 0.050, 0.030, -0.10, -f); wing(f * 0.056, 0.030, 0.050, 0.030, 0.25, f); kneel(f * 0.053, 0.006, 0.038, -f, f < 0 ? 'disc' : 'throne'); } });
  // The middle line of text runs over everything
  const middle = (s, y0, y1, text) => { const w = 0.0300, m = X(s); let y = y1; const k = W / (2 * round(BODY, 0.42)), hw = (w / 2) * k; g.fillStyle = C.ink; g.fillRect(m - hw - 5, Y(y1), hw * 2 + 10, Y(y0) - Y(y1)); g.fillStyle = C.red; g.fillRect(m - hw - 3.4, Y(y1), hw * 2 + 6.8, Y(y0) - Y(y1)); g.fillStyle = C.ink; g.fillRect(m - hw - 1.2, Y(y1), hw * 2 + 2.4, Y(y0) - Y(y1)); g.fillStyle = C.gold; g.fillRect(m - hw, Y(y1), hw * 2, Y(y0) - Y(y1)); down(m, Y(y), Y(y0) - 4, hw * 1.85, text); };
  middle(0.5, 0.044, 0.484, GIVE);

  // ---- both sides: one tall line of text between narrow panels ----
  for (const s of [0.262, 0.738]) {
    const k = W / (2 * round(BODY, 0.5)), m = X(s), hw = 0.0165 * k, y0 = 0.121, y1 = 0.775; g.save(); g.beginPath(); g.moveTo(m - hw * 4.4, Y(y0)); g.lineTo(m - hw * 4.4, Y(0.62)); g.lineTo(m - hw * 2.6, Y(0.70)); g.quadraticCurveTo(m, Y(0.86), m + hw * 2.6, Y(0.70)); g.lineTo(m + hw * 4.4, Y(0.62)); g.lineTo(m + hw * 4.4, Y(y0)); g.closePath(); g.clip();
    g.fillStyle = C.ink; g.fillRect(m - hw - 9, Y(y1), hw * 2 + 18, Y(0.044) - Y(y1)); for (const [d, col] of [[7.5, C.gold], [5, C.rust], [2.4, C.pale], [0.8, C.ink]]) { g.fillStyle = col; g.fillRect(m - hw - d, Y(y1), hw * 2 + d * 2, Y(0.044) - Y(y1)); } g.fillStyle = '#b98540'; g.fillRect(m - hw, Y(y1), hw * 2, Y(0.044) - Y(y1)); g.restore(); down(m, Y(y1) + 4, Y(y0), hw * 1.8, s < 0.5 ? SAY : GIVE, 1);
    const back = s < 0.5 ? -1 : 1, card = (x, w, a, b, from, text) => { g.fillStyle = C.gold; g.fillRect(x - w / 2 - 3, Y(b) - 3, w + 6, Y(a) - Y(b) + 6); g.fillStyle = C.ink; g.fillRect(x - w / 2 - 1, Y(b) - 1, w + 2, Y(a) - Y(b) + 2); g.fillStyle = text ? '#b98540' : C.deep; g.fillRect(x - w / 2, Y(b), w, Y(a) - Y(b)); if (text) down(x, Y(b), Y(a), w * 0.88, text, from); };
    card(m - back * hw * 2.35, hw * 1.35, 0.590, 0.668, 2, GIVE); card(m + back * hw * 2.35, hw * 1.35, 0.590, 0.668, 6, SAY); const x = m + back * hw * 2.0, w = hw * 1.25; card(x, w, 0.500, 0.576, 0); sign('130AD', x - w * 0.17, Y(0.572), w * 1.75, C.pale, 2); card(x, w, 0.322, 0.440, 1, GIVE); card(x, w, 0.128, 0.204, 0); sign('1339B', x - w * 0.22, Y(0.198), w * 1.35, C.pale, 2); sign('13219', x - w * 0.36, Y(0.149), 9, C.mint, 1.5); sign('1339F', x - w * 0.36, Y(0.140), 9, C.gold, 1);
  }

  // ---- back ----
  for (const s of [0, 1]) {
    at(s, 0.655, () => { g.save(); g.translate(0, 0.135); g.scale(1.10, 1.0); g.beginPath(); g.rect(-0.2, -0.24, 0.4, 0.24); g.clip(); for (const [r, col] of [[0.168, C.gold], [0.164, C.red], [0.152, C.cream], [0.148, C.blue], [0.136, C.gold], [0.132, C.red], [0.120, C.cream], [0.116, C.deep]]) blob(0, 0, r, r, col, C.ink, 0, 0.0009); g.restore(); });
    // Hanging garlands
    at(s, 0.600, () => { for (let i = -3; i <= 3; i++) { if (i > -3 && i < 3) { bend([[i * 0.040 - 0.020, 0.020], [i * 0.040, -0.006], [i * 0.040 + 0.020, 0.020]], C.cream, 0.0050); bend([[i * 0.040 - 0.020, 0.020], [i * 0.040, -0.006], [i * 0.040 + 0.020, 0.020]], C.red, 0.0022); } if (i > -3) blob(i * 0.040 - 0.020, 0.012, 0.0045, 0.010, C.green, C.ink); } });
    // A table of offerings between two who praise
    at(s, 0.491, () => { poly([[-0.040, 0], [-0.030, 0.034], [-0.050, 0.038], [0.050, 0.038], [0.030, 0.034], [0.040, 0]], C.white, C.ink); for (let i = 0; i < 7; i++) poly([[-0.045 + i * 0.013, 0.038], [-0.044 + i * 0.013, 0.064], [-0.036 + i * 0.013, 0.064], [-0.035 + i * 0.013, 0.038]], i % 2 ? C.gold : C.pale, C.ink); blob(-0.020, 0.071, 0.014, 0.007, C.red, C.ink); blob(0.016, 0.071, 0.012, 0.0085, C.green, C.ink); blob(0, 0.084, 0.008, 0.008, C.gold, C.ink); for (const f of [-1, 1]) { bend([[f * 0.030, 0.030], [f * 0.052, 0.050], [f * 0.048, 0.092]], C.green, 0.0028); blob(f * 0.048, 0.094, 0.0070, 0.0050, C.pale, C.ink); god(f * 0.106, 0, 0.092, 'man', { flip: -f, arms: 'praise', kilt: C.white, vest: C.skin }); } });
    at(s, 0.316, () => { for (const f of [-1, 1]) god(f * 0.078, 0, 0.112, f < 0 ? 'ibis' : 'hawk', { flip: -f, vest: C.green, kilt: C.white }); });
    at(s, 0.1235, () => { for (const f of [-1, 1]) { wing(f * 0.050, 0.050, 0.040, 0.044, -0.9, f, [C.red, C.cream, C.green]); god(f * 0.056, 0.003, 0.070, 'man', { flip: -f, arms: 'praise', dress: true, kilt: C.white, crown: f < 0 ? 'throne' : 'disc' }); } });
    at(s, 0.050, () => { for (const f of [-1, 1]) { for (let i = -2; i <= 2; i++) { g.save(); g.translate(f * 0.052, 0.002); g.rotate(-i * 0.42); poly([[-0.004, 0.006], [0, 0.036], [0.004, 0.006]], i % 2 ? C.green : C.pale, C.ink); g.restore(); } } });
    middle(s, 0.044, 0.484, SAY);
  }

  // ---- the wig: strands, a woven band, and a winged beetle and a goddess on the back ----
  const T = (y) => H - (BODY_T + (y - 0.695)) * U, wide = round(WIG, 0.88); g.fillStyle = '#173f3c'; g.fillRect(0, 0, W, T(0.695) + 2); { const q = g.createLinearGradient(0, 0, W, 0); for (const [t, k] of [[0, '#16394a'], [0.2, '#15393a'], [0.5, '#1c4a42'], [0.8, '#15393a'], [1, '#16394a']]) q.addColorStop(t, k); g.fillStyle = q; g.fillRect(0, 0, W, T(0.695) + 2); }
  g.lineCap = 'butt'; for (let i = 0; i < 260; i++) { const x = (i + rnd() * 0.6) * (W / 260); g.globalAlpha = 0.10 + rnd() * 0.14; g.strokeStyle = i % 2 ? '#0a2020' : '#3f7c69'; g.lineWidth = 1.5 + rnd() * 1.5; g.beginPath(); g.moveTo(x, T(0.70)); g.bezierCurveTo(x + 4, T(0.78), x - 4, T(0.88), x + (rnd() - 0.5) * 8, T(0.93)); g.stroke(); } g.globalAlpha = 1;
  { const b = (a, z, col) => { g.fillStyle = col; g.fillRect(0, T(z), W, T(a) - T(z)); }; b(0.9395, 0.9690, C.ink); b(0.9410, 0.9675, C.red); b(0.9435, 0.9650, C.cream); b(0.9450, 0.9635, C.rust); for (let i = 0; i < 110; i++) { const x = (i + 0.5) * (W / 110); g.fillStyle = i % 3 ? C.gold : C.mint; g.beginPath(); g.moveTo(x - 5.2, T(0.9462)); g.lineTo(x, T(0.9625)); g.lineTo(x + 5.2, T(0.9462)); g.closePath(); g.fill(); } }
  for (const s of [0, 1]) { g.save(); g.translate(s * W, T(0.84)); g.scale(W / (2 * wide), -U);
    wing(-0.006, 0.045, 0.058, 0.026, 0.05, -1); wing(0.006, 0.045, 0.058, 0.026, 0.05, 1); blob(0, 0.040, 0.0135, 0.0175, C.deep, C.gold, 0, 0.0020); seg([[0, 0.055], [0, 0.024]], C.gold, 0.0014); seg([[-0.012, 0.048], [0.012, 0.048]], C.gold, 0.0014); blob(0, 0.067, 0.0085, 0.0085, C.red, C.ink); blob(0, 0.015, 0.0065, 0.0065, null, C.gold, 0, 0.0022);
    wing(-0.010, -0.040, 0.062, 0.034, 0.18, -1, [C.cream, C.pale, C.red]); wing(0.010, -0.040, 0.062, 0.034, 0.18, 1, [C.cream, C.pale, C.red]); kneel(0, -0.092, 0.062, 1, 'disc', C.pale); poly([[-0.0085, -0.145], [-0.0085, -0.098], [0.0085, -0.098], [0.0085, -0.145]], C.gold, C.ink); g.restore(); down(s * W, T(0.742), T(0.696), 0.0145 * (W / (2 * wide)), GIVE); }

  // Age: rubbed edges, a few chips down to the plaster, fine cracks
  for (let i = 0; i < 190; i++) { const x = rnd() * W, y = rnd() * H, r = 1 + rnd() * rnd() * 9; g.globalAlpha = 0.35 + rnd() * 0.5; g.fillStyle = rnd() < 0.6 ? '#b8955f' : '#2a1a10'; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.05, q = r * (0.5 + rnd() * 0.7); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 1.4); } g.fill(); }
  for (let i = 0; i < 46; i++) { let x = rnd() * W, y = rnd() * H; g.globalAlpha = 0.30; g.strokeStyle = '#0b0705'; g.lineWidth = 1 + rnd(); g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (rnd() - 0.5) * 16; y += 8 + rnd() * 18; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1;
  return c;
}

// Colours the figure from the sheet. `vHull` is the half width, front and back at this height; `vT` says which part it is.
const PRE = /* glsl */`
  int part = int(vT * 5. + .5); vec2 at = vec2(vO.x / vHull.x, (vO.z * 2. - vHull.y - vHull.z) / (vHull.y - vHull.z)); float th = atan(at.x, at.y) / 3.14159265, q2 = abs(th) * 2., k2 = q2 < 1. ? q2 : 2. - q2; k2 += .36 * k2 * (1. - k2);
  vec2 su = vec2(.5 + .5 * sign(th) * (q2 < 1. ? k2 * .5 : 1. - k2 * .5), (part == 1 ? vO.y - .695 + ${BODY_T.toFixed(3)} : part == 5 ? .009 + vO.y * .92 : vO.y) * ${(U / H).toFixed(5)}), dx = dFdx(su), dy = dFdy(su); dx.x -= floor(dx.x + .5); dy.x -= floor(dy.x + .5);
  vec3 paint = textureGrad(tCoat, su, dx, dy).rgb; gloss = .46; metal = 0.;
  if (part == 2) { alb = vec3(.86, .52, .15); gloss = .62; metal = 1.; if (vO.z > .045 && abs(vO.x) < .062 && vO.y > .8705 && vO.y < .9350) { vec4 k = textureLod(tInk, vec2((${uv('face', 0, 0)[0].toFixed(5)} + (vO.x / .124 + .5) * ${(AT.face[2] / 2048).toFixed(5)}), ${uv('face', 0, 0)[1].toFixed(5)} + (vO.y - .8705) / .0645 * ${(AT.face[3] / 2048).toFixed(5)}), log2(max(px / 2.9 * ${(AT.face[2] / 0.124).toFixed(1)}, 1.))); alb = alb * (1. - k.a) + k.rgb; metal *= 1. - k.a; } }
  else if (part == 3) { alb = vec3(.070, .098, .078); gloss = .25; }
  else if (part == 4) { alb = vO.y > .9 ? vec3(.60, .31, .095) : vec3(.72, .56, .32); gloss = .4; metal = vO.y > .9 ? .7 : 0.; }
  else { alb = paint; float au = smoothstep(.16, .06, abs(alb.g / max(alb.r, .01) - .53)) * smoothstep(.26, .14, alb.b / max(alb.r, .01)) * smoothstep(.22, .40, alb.r); gloss = mix(gloss, .58, au); metal = au * .55; alb *= mix(1., 1.12, au); }`;

export const lacquer = (make, n, uniforms, look, skin) => make({ attrs: 'attribute float aTone; attribute vec3 aHull; varying vec3 vCol, vInk, vO, vHull; varying vec2 vMat; varying float vT;', move: `home = ${n.toFixed(1)}; vO = position; vT = aTone; vHull = aHull; vCol = vec3(.5); vMat = vec2(.5, 0.); vInk = vec3(0.);`, head: 'uniform sampler2D tCoat; varying vec3 vHull; varying float vT;' + look, surface: skin(PRE), uniforms: { ...uniforms, tCoat: { value: null } } });

// Near and far version of the figure, one unit high, standing on y = 0 and looking along +z
export function coffin(material, fig) {
  const sheet = new THREE.CanvasTexture(painting()); sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 8; sheet.wrapS = THREE.RepeatWrapping; sheet.minFilter = THREE.LinearMipmapLinearFilter; material.uniforms.tCoat.value = sheet;
  const wrap = (g) => { g = g.clone(); const P = g.attributes.position, T = g.attributes.aTone, a = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) a.set(row(Math.round(T.getX(i) * 5) === 1 ? WIG : BODY, P.getY(i)).slice(1), i * 3); g.setAttribute('aHull', new THREE.BufferAttribute(a, 3)); return new THREE.Mesh(g, material); };
  return { near: wrap(fig.near.coffin), far: wrap(fig.far.coffin), dispose: () => sheet.dispose() };
}
