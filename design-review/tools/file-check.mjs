// The one-file version, opened from disk: does everything start, does the comparison page look the same after visiting each preview, does scrolling move the camera?
import { chromium } from 'playwright-core'; import { createHash } from 'node:crypto'; import { pathToFileURL } from 'node:url';
const url = pathToFileURL(process.argv[2] || 'dist-single/index.html').href, md5 = (b) => createHash('md5').update(b).digest('hex').slice(0, 8);
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu'] });
const p = await (await b.newContext({ viewport: { width: 1366, height: 650 } })).newPage(), log = [], net = [];
p.on('pageerror', (e) => log.push('PAGE ' + e)); p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) log.push(m.text().slice(0, 300)); }); p.on('request', (r) => { if (/^https?:/.test(r.url())) net.push(r.url()); });
await p.goto(url); await p.waitForSelector(".compare h1", { timeout: 8000 }); await p.evaluate(async () => { document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }); await Promise.all([...document.images].map((i) => i.decode())); await document.fonts.ready; });
const look = async (name) => { await p.mouse.move(5, 5); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(250); return md5(await p.screenshot({ fullPage: true, path: `shots/${name}.png` })); }, before = await look('tour0');
for (const n of ['A', 'B', 'C']) {
  await p.click(`#bar a:text-is("${n}")`); await p.waitForTimeout(1800); const top = md5(await p.screenshot()); await p.mouse.move(700, 300); for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 240); await p.waitForTimeout(50); } await p.waitForTimeout(900);
  console.log(n, await p.evaluate(() => ({ canvas: document.querySelectorAll('canvas').length, scrolled: Math.round(scrollY), font: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')).filter((v, i, a) => a.indexOf(v) === i).join(', ') })), top === md5(await p.screenshot()) ? 'SAME PICTURE' : 'moved');
}
await p.click('#bar a:text-is("Compare")'); await p.waitForTimeout(700); await p.evaluate(async () => { document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }); await Promise.all([...document.images].map((i) => i.decode())); });
console.log('comparison page after the tour:', before === (await look('tour1')) ? 'identical' : 'CHANGED', '| outside requests:', net.length, '| console:', log.length ? log : 'clean'); await b.close();
