// Points and triangles of everything drawn at a stop. Usage: node tools/count.mjs 1
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_low_power_gpu'] }), p = await b.newPage({ viewport: { width: 1536, height: 730 } }); await p.routeWebSocket(/.*/, () => {});
await p.goto('http://localhost:5180/?capture'); await p.waitForFunction(() => window.__stage, null, { timeout: 30000 });
for (const i of process.argv.slice(2)) { await p.evaluate((i) => scrollTo({ top: document.querySelectorAll('.stop')[i].offsetTop, behavior: 'instant' }), i); await p.waitForTimeout(900);
  console.log(await p.evaluate(() => { const out = []; for (const [k, o] of Object.entries(window.__world.parts)) { let run = 0, tri = 0, n = 0; o.traverseVisible((m) => { if (!m.geometry) return; const g = m.geometry, c = m.count ?? 1, pts = g.attributes.position.count; n++; run += pts * c; tri += ((g.index ? g.index.count : pts) / 3) * c; }); out.push(`${k}: ${n} meshes, ${run} points, ${Math.round(tri)} triangles`); } return out.join('\n'); })); }
await b.close();
