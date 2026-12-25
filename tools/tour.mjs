// Scrolls one page through a list of places and lays the pictures on one sheet.
// Usage: node tools/tour.mjs size columns scale place ...    place: 3 = third section at rest, 3.5 = halfway on the way to the next
// GPU=slow uses the built-in graphics, KEEP=1 only saves the single pictures (shots/t-<place>.png)
import { chromium } from 'playwright-core'; import { execFileSync } from 'node:child_process'; import { SIZE } from './sizes.mjs';
const [size, cols, k, ...places] = process.argv.slice(2), [width, height] = SIZE[size], mobile = size === 'm', slow = process.env.GPU === 'slow', tag = process.env.TAG || 't';
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', slow ? '--force_low_power_gpu' : '--force_high_performance_gpu'] });
const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor: +(process.env.DPR || (mobile ? 2 : 1)), isMobile: mobile, hasTouch: mobile })).newPage(), log = new Set();
p.on('pageerror', (e) => log.add('PAGE ' + String(e.stack).slice(0, 500))); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/404|preloaded using link/.test(m.text()) && log.add(m.text().slice(0, 500))); await p.routeWebSocket(/.*/, () => {});
await p.goto((process.env.BASE || 'http://localhost:5180/') + '?capture' + (process.env.Q || '')); for (let i = 0; i < 100 && !(await p.evaluate(() => !!window.__stage)); i++) { if (log.size) break; await p.waitForTimeout(150); } if (!(await p.evaluate(() => !!window.__stage))) { console.log('did not start\n' + [...log].join('\n')); await b.close(); process.exit(1); } await p.waitForTimeout(900);
const names = []; for (const s of places) {
  await p.evaluate((s) => { const all = [...document.querySelectorAll('section')], i = Math.min(all.length - 1, Math.floor(s)), a = all[i], rest = a.offsetTop + Math.max(0, a.offsetHeight - innerHeight), f = s - i; scrollTo({ top: f ? rest + f * ((all[i + 1]?.offsetTop ?? rest) - rest) : a.offsetTop + (rest - a.offsetTop) * 0.5, behavior: 'instant' }); }, +s);
  await p.waitForTimeout(+(process.env.WAIT || 420)); if (process.env.ACT) await p.evaluate(process.env.ACT); await p.screenshot({ path: `shots/${tag}-${s}.png` }); names.push(`${tag}-${s}`);
}
console.log('sideways', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'height', await p.evaluate(() => document.documentElement.scrollHeight), log.size ? [...log].join('\n') : 'clean');
await b.close(); if (!process.env.KEEP) console.log(execFileSync('python', ['tools/grid.py', cols, k, ...names]).toString().trim());
