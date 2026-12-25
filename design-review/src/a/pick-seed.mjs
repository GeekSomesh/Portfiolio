// Dev helper: which random seeds put recognisable projects on the upper sheets, and does search behave?
import { HNSW } from './hnsw.js';
import { items, embed } from './items.js';
const vecs = items.map((x) => x.vec), P = (i) => items[i].kind === 'p';
const asks = { 'vector search': 'montas', 'medical imaging': ['oral', 'brain'], 'agents that handle money': 'leash', 'COBOL': 'legacylens', 'ten million records': 'entity', 'coding agent': 'soren', 'credit risk': 'credit', 'news text': 'news', 'react app': 'core' };
const out = [];
for (let seed = 1; seed < 4000; seed++) {
  const h = new HNSW(vecs, { seed });
  const L2 = h.level.map((l, i) => [l, i]).filter((x) => x[0] === 2).map((x) => x[1]), L1 = h.level.filter((l) => l >= 1).length;
  if (h.top !== 2 || L2.length < 3 || L2.length > 4 || L1 < 10 || L1 > 14 || !L2.every(P)) continue;
  let ok = 0, hops = 0, lens = [];
  for (const [q, want] of Object.entries(asks)) { const r = h.search(embed(q), { accept: P }); if ([want].flat().includes(items[r.goal.i].id)) ok++; hops += r.route.length; lens.push(r.route.length); }
  out.push({ seed, ok, hops, lens: lens.join(), top: L2.map((i) => items[i].id).join('+'), L1 });
}
out.sort((a, b) => b.ok - a.ok || b.hops - a.hops);
console.log(out.length, 'candidates'); console.table(out.slice(0, 8));
