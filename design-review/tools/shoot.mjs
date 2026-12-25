// Photographs states of the previews in parallel. Usage: node tools/shoot.mjs name=hash,size,scroll,wait ...  (hash can carry a query: b~wall:f2b5a7)
import { chromium } from 'playwright-core';
const SIZE = { d: [1440, 900], w: [1920, 1080], m: [390, 844], t: [820, 1180], s: [1100, 760], x: [1600, 1000], l: [1366, 650], n: [1536, 730], p: [884, 1014], i: [1024, 768] };
const jobs = process.argv.slice(2).map((a) => { const [name, spec] = a.split(/=(.*)/s); const [hash, size = 'd', scroll = '0', wait = '3200', act = ''] = spec.split(','); return { name, hash, size, scroll: +scroll, wait: +wait, act }; });
const browser = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const t0 = Date.now();
await Promise.all(jobs.map(async (j) => {
  const [width, height] = SIZE[j.size], mobile = j.size === 'm';
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile });
  const page = await ctx.newPage(), log = [];
  await page.routeWebSocket(/.*/, () => {});   // the dev server must not reload a page that is being photographed
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.push(m.text().slice(0, 400)); });
  page.on('pageerror', (e) => log.push('PAGE ' + String(e.stack || e).slice(0, 500)));
  await page.goto(`http://127.0.0.1:5190/?capture${j.hash.includes('~') ? '&' + j.hash.split('~')[1].replaceAll(':', '=') : ''}#${j.hash.split('~')[0]}`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__stage || window.__ready, null, { timeout: 20000 }).catch(() => log.push('PAGE never became ready'));
  await page.waitForTimeout(500);
  if (j.act) await page.evaluate(j.act);
  if (j.scroll) await page.evaluate((s) => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) * s), j.scroll);
  await page.waitForTimeout(j.wait);
  const info = await page.evaluate(() => { const s = window.__stage; const over = document.documentElement.scrollWidth - innerWidth; return { gpu: s && s.renderer.getContext().getParameter(s.renderer.getContext().getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL).slice(0, 60), ms: s && +s.slow?.toFixed(1), calls: s?.renderer.info.render.calls, tris: s?.renderer.info.render.triangles, over }; });
  await page.evaluate(() => document.fonts.ready); await page.screenshot(j.name.includes('.jpg') ? { path: j.name.replace('@', 'src/compare/'), type: 'jpeg', quality: 84 } : { path: `shots/${j.name}.png` });
  console.log(j.name, JSON.stringify(info), log.length ? '\n  ' + [...new Set(log)].join('\n  ') : 'no console errors');
  await ctx.close();
}));
await browser.close();
console.log('done in', ((Date.now() - t0) / 1000).toFixed(1) + 's');
