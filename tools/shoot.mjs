// Photographs states of the site in parallel. Usage: node tools/shoot.mjs name=query,size,scroll,wait,act ...   e.g. hero=,n   top=cam:0;60;20;0;0;-80;40;0.3,d
// Default: the NVIDIA card. GPU=slow uses the built-in graphics.
import { chromium } from 'playwright-core';
import { SIZE } from './sizes.mjs';
const jobs = process.argv.slice(2).map((a) => { const [name, spec] = a.split(/=(.*)/s); const [q, size = 'n', scroll = '0', wait = '1800', act = ''] = spec.split(','); return { name, q, size: size || 'n', scroll: +scroll || 0, wait: +wait || 1800, act }; });
const slow = process.env.GPU === 'slow', base = process.env.BASE || 'http://localhost:5180/', scale = +(process.env.DPR || 1);
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', slow ? '--force_low_power_gpu' : '--force_high_performance_gpu'] }), t0 = Date.now();
await Promise.all(jobs.map(async (j) => {
  const [width, height] = SIZE[j.size], mobile = j.size === 'm', ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: mobile ? 2 : scale, isMobile: mobile, hasTouch: mobile }), page = await ctx.newPage(), log = [];
  await page.routeWebSocket(/.*/, () => {});
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/favicon|404/.test(m.text())) log.push(m.text().slice(0, 700)); }); page.on('pageerror', (e) => log.push('PAGE ' + String(e.stack || e).slice(0, 700)));
  await page.goto(`${base}?capture${j.q ? '&' + j.q.replaceAll(':', '=') : ''}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__stage, null, { timeout: 25000 }).catch(() => log.push('PAGE never became ready'));
  if (j.act) await page.evaluate(j.act);
  if (j.scroll) await page.evaluate((s) => scrollTo(0, s > 1 ? document.querySelectorAll('section')[s].offsetTop : (document.documentElement.scrollHeight - innerHeight) * s), j.scroll);
  await page.waitForTimeout(j.wait);
  const info = await page.evaluate(() => { const s = window.__stage; return { ms: s && +s.slow?.toFixed(1), scale: s?.scale, calls: s?.renderer.info.render.calls, over: document.documentElement.scrollWidth - innerWidth }; });
  await page.screenshot({ path: `shots/${j.name}.png` }); console.log(j.name, JSON.stringify(info), log.length ? '\n  ' + [...new Set(log)].join('\n  ') : 'clean'); await ctx.close();
}));
await browser.close(); console.log('done in', ((Date.now() - t0) / 1000).toFixed(1) + 's');
