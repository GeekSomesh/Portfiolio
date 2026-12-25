// Everything written on the objects: the slab in three scripts, the coffin's eyes, the bull's trappings, the sky on the water clock,
// a ledger, sketches on limestone.
import * as THREE from 'three';
import { path } from './carve.js';
import { seeded } from './math.js';

const N = 2048, SHARD = 8;
export const AT = { stele: [0, 0, 1000, 1480], face: [1012, 0, 480, 250], cloth: [1512, 0, 524, 390], clock: [1012, 420, 1028, 340], gaze: [180, 1500, 440, 364], ledger: [1012, 780, 1030, 430], plume: [0, 1500, 150, 540] };
for (let i = 0; i < SHARD; i++) AT['shard' + i] = [1012 + (i % 4) * 258, 1220 + (i >> 2) * 258, 250, 250];
// s to the right, t up, both 0 to 1 inside the region
export const uv = (name, s, t) => { const [x, y, w, h] = AT[name]; return [(x + s * w) / N, 1 - (y + (1 - t) * h) / N]; };

// One rule from the project's own test program, CRD0001: the COBOL, the plain words, and the lines it was read from
export const RULE = {
  cobol: ['WHEN WS-CSCR >= 740', '     AND WS-DTI < 0.43', "     MOVE 'A' TO DC-CD"],
  words: ['Approve applicants with a credit', 'score of 740 or more and a debt', 'to income ratio below 0.43'],
  proof: ['CRD0001.cob, lines 30 to 31', 'paragraph CREDIT-CUTOFF']
};

export function sheet() {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), rnd = seeded(77);
  const inside = (name, fn) => { const [x, y, w, h] = AT[name]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); fn(w, h); g.restore(); };
  const sign = (code, x, y, h, col, fat = 0, solid = false) => { const p = path(code), s = h / p.h; g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.fill(solid ? p.mass : p.line, 'evenodd'); if (fat) { g.strokeStyle = col; g.lineWidth = fat / s; g.lineJoin = 'round'; g.stroke(p.line); } g.restore(); return p.w * s; };

  inside('stele', (w) => {
    const pale = '#d8cbb2', x = 84, mono = 'Consolas, Menlo, "DejaVu Sans Mono", monospace'; g.fillStyle = pale; g.textBaseline = 'alphabetic';
    const block = (lines, y, font, gap) => { g.font = font; lines.forEach((t, i) => g.fillText(t, x, y + i * gap)); }, rule = (y) => { g.globalAlpha = 0.5; g.fillRect(56, y, w - 112, 3); g.globalAlpha = 1; };
    block(RULE.cobol, 272, `600 52px ${mono}`, 84); rule(540);
    block(RULE.words, 668, '400 54px Marcellus', 88); rule(948);
    block(RULE.proof, 1066, `600 46px ${mono}`, 82);
    // A line of real signs closes the text: "given life, stability, dominion, forever"
    rule(1262); let q = 84; for (const k of ['131CB', '132F9', '132BD', '13300', '131F3', '1339F']) q += sign(k, q, 1302 + (k === '1339F' ? 40 : 0), k === '1339F' ? 34 : 92, pale, 3) + 34;
  });
  // Eyes and brows for the coffin's gold face, true to the sculpted ones: 124 by 64.5 thousandths of its height
  inside('face', (w, h) => { const k = w / 124, y = (v) => h - (v - 870.5) * k; g.lineCap = g.lineJoin = 'round'; for (const s of [-1, 1]) { const x = (v) => w / 2 + s * v * k; const almond = () => { g.beginPath(); g.moveTo(x(10.6), y(899.6)); g.quadraticCurveTo(x(21), y(910.5), x(34.5), y(901.4)); g.quadraticCurveTo(x(22), y(894.6), x(10.6), y(899.6)); g.closePath(); };
    almond(); g.fillStyle = '#efe6d2'; g.fill(); g.save(); almond(); g.clip(); g.fillStyle = '#140c08'; g.beginPath(); g.arc(x(22.6), y(902.3), 5.6 * k, 0, 7); g.fill(); g.restore(); g.fillStyle = '#fff6df'; g.beginPath(); g.arc(x(22.6) - 1.7 * k, y(904.2), 1.0 * k, 0, 7); g.fill();
    g.strokeStyle = '#0a0705'; g.lineWidth = 2.5 * k; almond(); g.stroke(); g.lineWidth = 3.0 * k; g.beginPath(); g.moveTo(x(33.5), y(901.6)); g.quadraticCurveTo(x(43), y(901.0), x(53), y(898.0)); g.stroke(); g.lineWidth = 3.8 * k; g.beginPath(); g.moveTo(x(9.5), y(913.6)); g.quadraticCurveTo(x(28), y(924), x(51), y(911.4)); g.stroke(); } });
  // The bull's trappings, seen flat: tail end at the left, spine along the middle. A net of beads, and two pairs of wings.
  inside('cloth', (w, h) => { const c = h / 2; g.strokeStyle = g.fillStyle = '#c8913c'; g.lineCap = 'round'; const wing = (x, dir) => { for (const s of [-1, 1]) for (let r = 0; r < 3; r++) { const L = (h * 0.47) * (0.45 + r * 0.275), n = 11; for (let i = 0; i < n; i++) { const a = (0.10 + 0.80 * (i / (n - 1))) * 1.35; g.lineWidth = r === 2 ? 7 : 5; g.beginPath(); g.moveTo(x + dir * Math.sin(a) * L * 0.55 * 0.68, c + s * Math.cos(a) * L * 0.70); g.lineTo(x + dir * Math.sin(a) * L * 0.55, c + s * Math.cos(a) * L); g.stroke(); } g.lineWidth = 3.5; g.beginPath(); for (let i = 0; i <= 20; i++) { const a = (i / 20) * 1.5; g.lineTo(x + dir * Math.sin(a) * L * 0.55 * 0.66, c + s * Math.cos(a) * L * 0.67); } g.stroke(); } };
    wing(w - 128, 1); g.beginPath(); g.ellipse(w - 122, c, 30, 20, 0, 0, 7); g.fill(); g.beginPath(); g.arc(w - 78, c, 13, 0, 7); g.fill(); wing(112, -1); g.beginPath(); g.ellipse(108, c, 27, 23, 0, 0, 7); g.fill(); g.lineWidth = 6; g.beginPath(); g.arc(62, c, 14, 0, 7); g.stroke();
    const x0 = 158, x1 = w - 176; g.save(); g.beginPath(); g.rect(x0, 6, x1 - x0, h - 12); g.clip(); g.lineWidth = 4; for (let k = -h; k < w; k += 27) { g.beginPath(); g.moveTo(x0 + k, 0); g.lineTo(x0 + k + h, h); g.moveTo(x0 + k + h, 0); g.lineTo(x0 + k, h); g.stroke(); } g.restore(); for (const i of [0, 11]) { g.lineWidth = i ? 3.5 : 6; g.strokeRect(x0 + i, 6 + i, x1 - x0 - i * 2, h - 12 - i * 2); } });
  // Round the water clock: stars, the gods of the hours and the months, a ribbon of water
  inside('clock', (w, h) => { const col = '#1d3f63', red = '#7c2f18'; g.strokeStyle = g.fillStyle = col; for (const [y, t] of [[6, 6], [92, 3], [246, 3], [h - 10, 6]]) g.fillRect(0, y, w, t); const n = 12, p = w / n, gods = ['1305F', '13062', '13143', '13065', '13069', '13197', '13066', '13150', '130ED', '13068', '131A3', '1315E']; for (let i = 0; i < n * 2; i++) sign('131FC', (i + 0.5) * (p / 2) - 17, 26, 34, i % 2 ? red : col, 2); for (let i = 0; i < n; i++) { const q = path(gods[i]), H = Math.min(126, 70 / (q.w / q.h)); sign(gods[i], (i + 0.5) * p - ((q.w / q.h) * H) / 2, 236 - H, H, i % 3 === 1 ? red : col, 3.5); g.fillRect(i * p - 1.5, 95, 3, 151); } for (let r = 0; r < 3; r++) { g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= n * 8; i++) g.lineTo((i * p) / 8, 268 + r * 19 + (i % 2 ? 9 : 0)); g.stroke(); } });
  // The marks round a falcon's eye, looking to the right
  inside('gaze', (w, h) => { const p = path('13080'), H = Math.min(h - 24, ((w - 24) * p.h) / p.w); g.translate(w, 0); g.scale(-1, 1); sign('13080', (w - (p.w / p.h) * H) / 2, (h - H) / 2, H, '#d99a3a', 9); });
  // Barbs of an ostrich feather, for the scales
  inside('plume', (w, h) => { g.strokeStyle = '#000'; g.lineWidth = 9; g.beginPath(); g.moveTo(14, h); g.lineTo(14, 70); g.quadraticCurveTo(20, 18, 66, 16); g.stroke(); g.lineWidth = 3; for (let y = 40; y < h + 60; y += 11) { g.beginPath(); g.moveTo(16, y); g.quadraticCurveTo(70, y - 20, w, y - 66); g.stroke(); } });
  // A duty table, ruled in red and written in black, like the ones from Abusir
  inside('ledger', (w, h) => { const cols = 11, rows = 7, cw = (w - 60) / cols, rh = (h - 50) / rows; g.strokeStyle = '#8e2f16'; for (let i = 0; i <= rows; i++) { g.lineWidth = i === 1 || i === 0 ? 4 : 2; g.beginPath(); g.moveTo(30, 25 + i * rh); g.lineTo(w - 30, 25 + i * rh + rnd() * 3); g.stroke(); } for (let i = 0; i <= cols; i++) { g.lineWidth = 2; g.beginPath(); g.moveTo(30 + i * cw, 25); g.lineTo(30 + i * cw + rnd() * 3, h - 25); g.stroke(); } const s = ['13153', '1308B', '133CF', '131CB', '13216', '13191', '1339F', '131EF', '13250', '1337F', '133E4', '13000', '1309D']; g.lineWidth = 3.4; g.strokeStyle = '#17110c'; for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) { const red = r === 0 || rnd() < 0.08, col = red ? '#9a3216' : '#17110c', x = 30 + k * cw, y = 25 + r * rh; if (k === 0 || r === 0) { let q = x + 8; for (let tries = 0; tries < 12; tries++) { const k = s[Math.floor(rnd() * s.length)], W = (path(k).w / path(k).h) * rh * 0.46; if (W > cw * 0.7 || q + W > x + cw - 6) continue; q += sign(k, q, y + rh * 0.27, rh * 0.46, col, 2.4) + 5; } } else if (rnd() < 0.72) { g.strokeStyle = col; const n = 1 + Math.floor(rnd() * 5); for (let i = 0; i < n; i++) { const q = x + 16 + i * 12; g.beginPath(); g.moveTo(q + 4, y + rh * 0.3); g.lineTo(q, y + rh * 0.72); g.stroke(); } } } });
  // Sketches and jottings on flakes of limestone
  const art = [['13153', 150], ['130E0', 170], ['1313F', 130], ['130ED', 84], ['1310E', 110], ['13066', 180], ['13000', 150], ['130E2', 120]];
  art.forEach(([code, H], i) => inside('shard' + i, (w, h) => { const red = i % 3 === 1, p = path(code), W = (p.w / p.h) * H; g.translate(w / 2, h / 2); g.rotate((rnd() - 0.5) * 0.25); sign(code, -W / 2 + (i % 2 ? 26 : -6), -H / 2 - 14, H, red ? '#8b2c14' : '#18120d', 5); const s = ['13153', '1308B', '133CF', '131CB', '13216', '13191', '131EF', '13000']; for (let r = 0; r < 2; r++) { let q = -92; while (q < 70) q += sign(s[Math.floor(rnd() * 8)], q, H / 2 - 6 + r * 30, 21, r && !red ? '#8b2c14' : '#18120d', 2) + 6; } }));
  return c;
}
export function writing() { const t = new THREE.CanvasTexture(sheet()); t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }
