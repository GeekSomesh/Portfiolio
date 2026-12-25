// Where the townspeople and the Night Traveler land in the picture. Usage: node tools/folk.mjs size stop temple x,z [x,z ...]
import { chromium } from 'playwright-core'; import { SIZE } from './sizes.mjs';
const [size, stop, temple, ...spots] = process.argv.slice(2), [width, height] = SIZE[size], b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const p = await (await b.newContext({ viewport: { width, height } })).newPage(); await p.routeWebSocket(/.*/, () => {});
await p.goto('http://localhost:5180/?capture'); await p.waitForFunction(() => window.__stage, null, { timeout: 25000 });
await p.evaluate((i) => { const a = document.querySelectorAll('section')[i]; scrollTo({ top: a.offsetTop + Math.max(0, a.offsetHeight - innerHeight) * 0.5, behavior: 'instant' }); }, +stop); await p.waitForTimeout(700);
console.log((await p.evaluate(async ([id, spots, w, h]) => {
  const { by, place } = await import('/src/world/plan.js'), cam = window.__world.camera, who = window.__world.who, px = (v) => { const q = v.clone().project(cam); return [Math.round((q.x + 1) / 2 * w), Math.round((1 - q.y) / 2 * h)].join(','); }, out = [];
  out.push('he stands at ' + who.group.position.toArray().map((n) => n.toFixed(2)).join(' ') + ' feet ' + px(who.group.position));
  for (const s of spots) { const [x, z] = s.split(',').map(Number), a = place(by[id], x, 0, z), top = a.clone(); top.y += 0.43; out.push(`${s} feet ${px(a)} head ${px(top)} world ${a.toArray().map((n) => n.toFixed(2)).join(' ')} from him ${a.distanceTo(who.group.position).toFixed(2)}`); }
  return out;
}, [temple, spots, width, height])).join('\n')); await b.close();
