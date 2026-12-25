// Does his head follow the pointer? Usage: node tools/head.mjs   writes shots/head-l.png and head-r.png (his head at Soren Code)
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const p = await (await b.newContext({ viewport: { width: 1536, height: 730 }, deviceScaleFactor: 1.5 })).newPage(), bad = []; p.on('pageerror', (e) => bad.push(String(e).slice(0, 300))); await p.routeWebSocket(/.*/, () => {});
await p.goto((process.env.BASE || 'http://localhost:5180/')); await p.waitForSelector('#app.live.up', { timeout: 30000 }); await p.evaluate(() => { const a = document.querySelectorAll('section')[1]; scrollTo({ top: a.offsetTop + Math.max(0, a.offsetHeight - innerHeight) * 0.5, behavior: 'instant' }); });
await p.waitForTimeout(3500); const clip = { x: 1040, y: 230, width: 220, height: 200 };
for (const [n, x] of [['l', 60], ['r', 1480]]) { await p.mouse.move(x, 400); await p.waitForTimeout(2200); await p.screenshot({ path: `shots/head-${n}.png`, clip }); }
console.log(bad.length ? bad.join('\n') : 'clean'); await b.close();
