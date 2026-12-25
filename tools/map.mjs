// Finds a place in the sky for every skill in src/content.js, so that joined ones stand close, no two names touch
// and as few lines as possible cross. Writes src/world/skymap.json. Usage: node tools/map.mjs [seed]
// Run it after adding or renaming a skill; new names may also be joined to others in LINES below.
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
import { skills } from '../src/content.js';

const LINES = `Python/SQL Python/C/C++ C/C++/Java Java/JavaScript JavaScript/HTML5 HTML5/CSS3 Python/NumPy NumPy/Pandas Pandas/Scikit-learn Scikit-learn/XGBoost XGBoost/LightGBM NumPy/PyTorch
PyTorch/TensorFlow PyTorch/Hugging_Face Hugging_Face/spaCy Hugging_Face/Ollama Ollama/LangChain LangChain/LangGraph LangChain/LlamaIndex LlamaIndex/RAG RAG/ChromaDB LangGraph/Agentic_AI Agentic_AI/MCP
Agentic_AI/Function_calling Function_calling/OpenAI_APIs OpenAI_APIs/Prompt_engineering MCP/Claude Claude/Cursor Cursor/OpenAI_Codex SQL/Pandas spaCy/Prompt_engineering
ChromaDB/HNSW HNSW/KD-tree ChromaDB/PostgreSQL PostgreSQL/FastAPI FastAPI/Pydantic FastAPI/Flask Flask/Streamlit KD-tree/cpp-httplib FastAPI/Docker Docker/Linux Linux/Git Docker/AWS_SageMaker cpp-httplib/FastAPI`;
const names = skills.groups.flatMap(([, l]) => l), group = skills.groups.flatMap(([, l], g) => l.map(() => g)), n = names.length;
// A line is two names with a slash between them; the slash in "C/C++" belongs to the name
const links = LINES.split(/\s+/).map((t) => { const s = t.replaceAll('_', ' '); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (names[i] + '/' + names[j] === s) return [i, j]; throw new Error('unknown name in ' + t); });
const b = await chromium.launch({ channel: 'msedge', headless: true }), p = await b.newPage(); await p.goto('http://localhost:5180/tools/ink.html'); const wide = await p.evaluate(async (names) => { await document.fonts.load('400 17px Marcellus'); const c = document.createElement('canvas').getContext('2d'); c.font = '400 17px Marcellus'; return names.map((t) => Math.ceil(c.measureText(t).width)); }, names); await b.close();

const W = 1420, H = 440, HEAD = [300, 84], GX = [0.13, 0.37, 0.62, 0.87]; let s = +(process.argv[2] || 5) >>> 0;
const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const X = names.map((_, i) => W * (GX[group[i]] + (rnd() - 0.5) * 0.2)), Y = names.map(() => 30 + rnd() * (H - 60)), near = names.map((_, i) => links.flatMap((l, k) => (l.includes(i) ? [k] : [])));
const rect = (i, m = 0) => [X[i] - 7 - m, Y[i] - 12 - m, X[i] + 12 + wide[i] + m, Y[i] + 12 + m];
const over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const side = (ax, ay, bx, by, cx, cy) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
const cross = ([a, b], [c, d]) => a !== c && a !== d && b !== c && b !== d && side(X[a], Y[a], X[b], Y[b], X[c], Y[c]) * side(X[a], Y[a], X[b], Y[b], X[d], Y[d]) < 0 && side(X[c], Y[c], X[d], Y[d], X[a], Y[a]) * side(X[c], Y[c], X[d], Y[d], X[b], Y[b]) < 0;
// How much of a line runs through a rectangle, 0 to 1
const through = ([a, b], [x0, y0, x1, y1]) => { let t0 = 0, t1 = 1; const dx = X[b] - X[a], dy = Y[b] - Y[a]; for (const [q, r] of [[-dx, X[a] - x0], [dx, x1 - X[a]], [-dy, Y[a] - y0], [dy, y1 - Y[a]]]) { if (!q) { if (r < 0) return 0; } else { const t = r / q; if (q < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); } } return t1 > t0 ? (t1 - t0) * Math.hypot(dx, dy) : 0; };
// What star i costs where it stands now
function cost(i) {
  const r = rect(i, 7); let e = 0;
  if (r[0] < 0 || r[2] > W || r[1] < 0 || r[3] > H || (r[0] < HEAD[0] && r[1] < HEAD[1])) return 1e6;
  for (let j = 0; j < n; j++) { if (j === i) continue; e += over(r, rect(j)) * 0.4; const dx = (X[i] + wide[i] / 2 - X[j] - wide[j] / 2) / 1.7, dy = (Y[i] - Y[j]) * 1.5, d = Math.hypot(dx, dy); e += 26 * Math.exp(-d / 42) + 900 / (d * d + 900); }
  for (const k of near[i]) { const [a, c] = links[k], L = Math.hypot(X[a] - X[c], Y[a] - Y[c]); e += ((L - 105) / 70) ** 2 * (L < 105 ? 1.4 : 1); links.forEach((q, m) => { if (m !== k && cross(links[k], q)) e += 11; }); for (let j = 0; j < n; j++) e += Math.min(40, through(links[k], [X[j] + 9, Y[j] - 9, X[j] + 10 + wide[j], Y[j] + 9])) * 0.16; }
  links.forEach((q) => { if (!q.includes(i)) e += Math.min(40, through(q, [X[i] - 5, Y[i] - 10, X[i] + 10 + wide[i], Y[i] + 10])) * 0.2; });
  return e + ((X[i] / W - GX[group[i]]) / 0.13) ** 2 * 1.4;
}
const steps = 260000; let bad = 0; for (let t = 0; t < steps; t++) { const i = (rnd() * n) | 0, T = 9 * Math.pow(0.0025, t / steps), x = X[i], y = Y[i], a = cost(i), reach = 10 + 260 * (1 - t / steps) ** 2; X[i] += (rnd() - 0.5) * 2 * reach; Y[i] += (rnd() - 0.5) * 1.2 * reach; const c = cost(i); if (c > a && rnd() >= Math.exp((a - c) / T)) { X[i] = x; Y[i] = y; } }
let touch = 0; for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) if (over(rect(i), rect(j))) touch++; let xs = 0; links.forEach((a, i) => links.forEach((c, j) => { if (j < i && cross(a, c)) xs++; }));
writeFileSync('src/world/skymap.json', JSON.stringify({ at: Object.fromEntries(names.map((k, i) => [k, [+(X[i] / W).toFixed(4), +(Y[i] / H).toFixed(4)]])), links: links.map(([a, c]) => [names[a], names[c]]) }).replace(/\],"/g, '],\n"') + '\n');
console.log(n, 'skills,', links.length, 'lines, names touching', touch, ', lines crossing', xs, ', energy', names.reduce((e, _, i) => e + cost(i), 0).toFixed(0));
