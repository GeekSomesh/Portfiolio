// Frame times of the real page while he leaps: after the click at the Moon, and on the way round from Contact to the opening.
// Usage: node tools/flight.mjs [slow] [fast]      slow: built-in graphics, fast: the separate card      BASE=http://localhost:5181/      SIZE=1536x730@1.25
import { chromium } from 'playwright-core';
const [, w, h, d] = (process.env.SIZE || '1536x730@1.25').match(/(\d+)x(\d+)@([\d.]+)/).map(Number);
for (const kind of process.argv.slice(2).length ? process.argv.slice(2) : ['slow', 'fast']) {
  const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', kind === 'fast' ? '--force_high_performance_gpu' : '--force_low_power_gpu'] });
  const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: d })).newPage(), log = []; p.on('pageerror', (e) => log.push(String(e).slice(0, 200))); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && log.push(m.text().slice(0, 200)));
  await p.addInitScript(() => { window.__t = []; const f = (t) => { __t.push(t); requestAnimationFrame(f); }; requestAnimationFrame(f); window.__sum = (from, ms) => { const t = __t.filter((x) => x >= from && x < from + ms), g = t.slice(1).map((x, i) => x - t[i]), over = g.map((x, i) => [x, Math.round(t[i] - from)]).filter(([x]) => x > 40).map(([x, at]) => `${x.toFixed(0)} ms at ${at}`), s = [...g].sort((a, b) => a - b), c = document.querySelector('canvas.gl'); return `${(1000 * g.length / (t.at(-1) - t[0])).toFixed(0)} fps, slowest 5% ${s[Math.floor(s.length * 0.95)].toFixed(0)} ms, over 40 ms: ${over.join(', ') || 'none'}, ${c.width}x${c.height}`; }; });
  const t0 = Date.now(); await p.goto(process.env.BASE || 'http://localhost:5181/'); await p.waitForFunction(() => document.querySelector('#app.up') && document.querySelector('.dusk').hidden, null, { timeout: 40000 }); console.log(kind, 'world stands after', Date.now() - t0, 'ms'); await p.waitForTimeout(1500);
  console.log(' waiting ', await p.evaluate(() => __sum(performance.now() - 1200, 1200)));
  const at = await p.evaluate(() => performance.now()); await p.mouse.click(w / 2, h * 0.45); await p.waitForTimeout(4600); console.log(' opening ', await p.evaluate((at) => __sum(at, 4400), at));
  await p.keyboard.press('End'); await p.waitForTimeout(2500); const go = await p.evaluate(() => performance.now()); await p.click('.me'); await p.waitForTimeout(4400); console.log(' round   ', await p.evaluate((at) => __sum(at, 4200), go), '| stands at', await p.evaluate(() => scrollY));
  if (log.length) console.log(log); await b.close();
}
