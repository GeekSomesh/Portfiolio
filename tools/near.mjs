// close-ups of him: node tools/near.mjs tag stop ...     CAPE=r,g,b
import { chromium } from 'playwright-core';
const [tag, ...stops] = process.argv.slice(2), cape = process.env.CAPE?.split(',').map(Number), wide = +(process.env.WIDE || 0.72), b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
await Promise.all(stops.map(async (stop) => {
  const p = await (await b.newContext({ viewport: { width: 1536, height: 730 }, deviceScaleFactor: 1.8 })).newPage(); await p.routeWebSocket(/.*/, () => {}); p.on('pageerror', (e) => console.log('PAGE', String(e).slice(0, 300))); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 600)));
  await p.goto('http://localhost:5180/?capture'); await p.waitForFunction(() => window.__stage, null, { timeout: 40000 });
  await p.evaluate((i) => { const a = document.querySelectorAll('section')[i]; scrollTo({ top: a.offsetTop + Math.max(0, a.offsetHeight - innerHeight) * 0.5, behavior: 'instant' }); }, +stop); if (cape) await p.evaluate((c) => window.__world.who.own.uCape.value.set(...c), cape); await p.waitForTimeout(1500);
  const [f, t] = await p.evaluate(() => { const { who, camera } = window.__world, P = (y) => { const v = who.group.position.clone(); v.y += y * who.group.scale.y; const q = v.project(camera); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight]; }; return [P(-0.03), P(1.24)]; });
  await p.addStyleTag({ content: 'main, header, nav, .rail, .pins { visibility: hidden !important; }' });
  const h = f[1] - t[1], w = h * wide, x = Math.max(0, f[0] - w / 2), y = Math.max(0, t[1]); await p.screenshot({ path: `shots/${tag}-${stop}.png`, clip: { x, y, width: Math.min(w, 1536 - x), height: Math.min(h, 730 - y) } });
}));
await b.close();
