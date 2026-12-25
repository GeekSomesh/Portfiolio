// The way in as a visitor meets it: photographs the page before and after the click. Usage: node tools/gate.mjs 1534x728 390x844t ...  ("t": a phone with touch)
// -> shots/gate-<size>-<moment>.png      env: BASE, EARLY=1 clicks before the world is built, CALM=1 reduced motion, KEY=Enter uses the keyboard
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--disable-features=HardwareMediaKeyHandling', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--force_high_performance_gpu', '--mute-audio'] });
for (const arg of process.argv.slice(2)) {
  const touch = arg.endsWith('t'), size = arg.replace('t', ''), [width, height] = size.split('x').map(Number), c = await b.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1, reducedMotion: process.env.CALM ? 'reduce' : 'no-preference' }), p = await c.newPage(), log = [];
  await p.addInitScript(() => { window.WebSocket = class { addEventListener() {} send() {} close() {} }; }); p.on('pageerror', (e) => log.push(String(e).slice(0, 300))); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && log.push(m.text().slice(0, 300)));
  const shot = (n) => p.screenshot({ path: `shots/gate-${size}-${n}.png` }), state = () => p.evaluate(() => ({ html: document.documentElement.className, app: document.getElementById('app').className, still: !document.querySelector('.dusk').hidden, words: +getComputedStyle(document.querySelector('main')).opacity, sound: document.querySelector('.sound').title, y: scrollY }));
  const press = () => (process.env.KEY ? p.keyboard.press(process.env.KEY) : touch ? p.touchscreen.tap(width / 2, height * 0.4) : p.mouse.click(width / 2, height * 0.4));
  const t0 = Date.now(); await p.goto(process.env.BASE || 'http://localhost:5180/'); await p.waitForSelector('.dusk img.on').catch(() => log.push('no still')); await p.waitForTimeout(500); await shot('a-still');
  if (process.env.EARLY) { await press(); console.log(size, 'clicked early at', Date.now() - t0, 'ms', JSON.stringify(await state())); }
  else { await p.waitForFunction(() => document.querySelector('.dusk').hidden, null, { timeout: 40000 }); await p.waitForTimeout(500); await shot('b-world'); console.log(size, 'ready after', Date.now() - t0, 'ms', JSON.stringify(await state())); await press(); }
  await p.waitForFunction(() => /entering/.test(document.documentElement.className), null, { timeout: 40000 }).catch(() => log.push('never entered')); const t1 = Date.now(); for (const [n, at] of [['c', 900], ['d', 2300], ['e', 3300], ['f', 5600]]) { await p.waitForTimeout(Math.max(0, at - (Date.now() - t1))); await shot(n); }
  console.log(size, 'after', JSON.stringify(await state()), log.length ? log.slice(0, 4).join(' | ') : 'clean'); await c.close();
}
await b.close();
