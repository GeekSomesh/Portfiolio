// Confirms the index answers sample questions correctly at the settings the page uses.
import { HNSW } from '../src/a/hnsw.js';
import { items, embed } from '../src/a/items.js';
const h = new HNSW(items.map((x) => x.vec), { seed: 774 }), P = (i) => items[i].kind === 'p';
const want = { 'Vector search': 'montas', 'Medical imaging': 'oral|brain', 'Agents that handle money': 'leash', 'Ten million records': 'entity', COBOL: 'legacylens', 'coding agent': 'soren', 'credit risk': 'credit', news: 'news', react: 'core', fraud: 'credit|leash', 'C++': 'montas', python: 'any', PyTorch: 'any', xgboost: 'any', 'montas-ai': 'montas', leash: 'leash', 'soren code': 'soren', proofs: 'legacylens', docker: 'any', langgraph: 'soren|leash' };
const nonsense = ['asdf', 'zebra', ''];
let bad = 0;
for (const [q, w] of Object.entries(want)) { const v = embed(q); const r = v && h.search(v, { accept: P, k: 5, ef: 5 }); const id = r && items[r.goal.i].id, ok = !!id && P(r.goal.i) && (w === 'any' || w.split('|').includes(id)); if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', q.padEnd(26), String(id).padEnd(12), r ? `${r.route.length} steps, ${r.evals}/${items.length} compared` : 'not understood'); }
for (const q of nonsense) if (embed(q)) { bad++; console.log('BAD  matched nonsense:', q); }
console.log(bad ? bad + ' wrong' : 'all correct');
