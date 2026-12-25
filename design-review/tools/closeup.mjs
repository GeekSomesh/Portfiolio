// Close-ups at 2x. Usage: node tools/closeup.mjs hash scroll waitMs name:x,y,w,h ...
import { chromium } from 'playwright-core';
const [hash, scroll, wait, ...crops] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage();
await p.routeWebSocket(/.*/, () => {});
await p.goto(`http://127.0.0.1:5190/?capture#${hash}`); await p.waitForFunction(() => window.__stage); await p.waitForTimeout(400);
await p.evaluate((s) => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * s), +scroll); await p.waitForTimeout(+wait);
for (const c of crops) { const [name, r] = c.split(':'), [x, y, width, height] = r.split(',').map(Number); await p.screenshot({ path: `shots/${name}.png`, clip: { x, y, width, height } }); }
await b.close();
