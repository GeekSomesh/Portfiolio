// Prints world positions of points given in temple units. Usage: node tools/where.mjs temple:x:y:z ...
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'msedge', headless: true }), p = await b.newPage(); await p.goto('http://localhost:5180/tools/look.html');
console.log((await p.evaluate(async (list) => { const { by, place } = await import('/src/world/plan.js'); return list.map((s) => { const [id, ...v] = s.split(':'); return s + ' -> ' + place(by[id], ...v.map(Number)).toArray().map((n) => n.toFixed(2)).join(', ') + ' k ' + by[id].k; }); }, process.argv.slice(2))).join('\n')); await b.close();
