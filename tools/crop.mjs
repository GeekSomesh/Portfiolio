// Close-ups at high resolution. Usage: node tools/crop.mjs "query" scroll size name:x,y,w,h ...   (DPR=2 by default)
import { chromium } from 'playwright-core'; import { SIZE } from './sizes.mjs';
const [q, scroll, size, ...crops] = process.argv.slice(2), [width, height] = SIZE[size || 'n'], slow = process.env.GPU === 'slow';
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', slow ? '--force_low_power_gpu' : '--force_high_performance_gpu'] });
const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor: +(process.env.DPR || 2) })).newPage(); p.on('pageerror', (e) => console.log('PAGE', String(e).slice(0, 300)));
await p.routeWebSocket(/.*/, () => {}); await p.goto(`http://localhost:5180/?capture&${q.replaceAll(':', '=')}`); await p.waitForFunction(() => window.__stage); if (+scroll) await p.evaluate((s) => scrollTo(0, s > 1 ? document.querySelectorAll('section')[s].offsetTop : (document.documentElement.scrollHeight - innerHeight) * s), +scroll);
await p.waitForTimeout(1500); for (const c of crops) { const [name, r] = c.split(/=/), [x, y, w, h] = r.split(',').map(Number); await p.screenshot({ path: `shots/${name}.png`, clip: { x, y, width: w, height: h } }); } await b.close();
